import {drawingLimit} from './rosette.js'
import {ingredient} from './accords.js'
import {atRail,orderMarker,matches} from './tickets.js'
import {coverFor} from './tableside.js'
import {settings} from './flames.js'
import {canDive} from './plunge.js'
import {recipes,chooseSauce,isCrepe,windTime,flightTime} from './crepes.js'
import {phaseName,isConfit,canStart} from './ratatouille.js'
import {griddles,topBatches,atStation,closestPan,block,passBell,garnish,flavours,closestStove} from './stations.js'
import {base,pass} from '../house/layout.js'
const kitchenDoor={x:pass,y:1.42,z:0,stand:{x:pass,z:0},label:'Kitchen'}
const toDinner={...kitchenDoor,label:'Dining room'}
import {clamp} from '../../run.js'
const $=id=>document.getElementById(id)
const {hypot,min,max,atan2,PI}=Math
export function promptFor(c,s){
 if(s?.type==='table')return 'Serve '+s.name
 if(s===passBell&&c.canFollow)return isCrepe(c.last)?'Follow the crêpe':isConfit(c.last)?'Follow the dish':'Follow the bowl'
 if(!s||c.plating&&s!==passBell||s===passBell&&!c.plating)return ''
 if(s===block)return c.carry?.types.length>=topBatches?'':c.carry?'Chop another':'Chop vegetables'
 if(s===passBell&&c.tickets.pin&&!c.orders.counter)return 'Send to '+(matches(c.tickets.pin,c.carry)?c.tickets.pin.name:'Mathilde')
 if(s===passBell)return c.orders.counter?'Wait for the waiter':isCrepe(c.carry)?'Serve the crêpe':isConfit(c.carry)?'Serve ratatouille':'Serve the soup'
 if(s.type==='crepe')return c.carry?'':c.skillets[s.i].dish?'Finish your crêpe':'Make a crêpe'
 if(s.type==='braise')return canStart(c,s)?c.braisers[s.i].dish?'Finish ratatouille':'Make ratatouille':''
 return c.carry?'Add to pot':'Stir the pot'
}
function nextStop(c,q){
 if(c.plating)return passBell
 if(c.carry)return closestStove(q)
 return block
}
export function cueBoard(){
 const panel=$('service'),orders=$('orders'),title=$('course'),sign=$('station')
 const extra=sign.cloneNode(true)
 extra.id='alternative';sign.after(extra)
 const choice=$('choices'),meter=$('portions').firstElementChild
 const vault=$('vault'),hat=$('toque'),act=$('use'),snack=$('sample')
 let key=''
 function mark(site,e,q,r,sign,label){
    const p=e.screen({x:site.x,y:base+site.y+.129,z:site.z})
    let {x,y}=p
    const off=p.behind||x<.093||x>.907||y<.17||y>.78
    if(off){
       const dx=site.stand.x-q.x,dz=site.stand.z-q.z
       const a=atan2(dx,-dz)-r.yaw
       const u=Math.sin(a),v=-Math.cos(a)
       const f=1/max(.001,Math.abs(u),Math.abs(v))
       x=.5+.385*u*f;y=.462+.257*v*f
       sign.firstElementChild.style.setProperty('--a',(a-PI*.25)+'rad')
    }else sign.firstElementChild.style.removeProperty('--a')
    if(q.cutaway>.42){
       // Keep the directions legible beside the hat, including on phones.
       const hat=e.screen(e.crew.hands.bonnet)
       const space=min(.438,.266*innerHeight/innerWidth+39/innerWidth)
       if(Math.abs(x-hat.x)<space&&y>.109){
          const left=hat.x-space,right=hat.x+space
          x=x<hat.x&&left>.064||right>.932?max(.079,left):min(.914,right)
       }
       if(document.body.classList.contains('touch')&&y>.473)y=.473
    }
    sign.classList.toggle('edge',off)
    sign.style.left=(x*100).toFixed(2)+'%'
    sign.style.top=(y*100).toFixed(2)+'%'
    label??=site.label??(site===block?'Board':site===passBell?'Pass':site.type==='braise'?'Ratatouille':site.type==='crepe'?'Crêpes':'Soup')
    if(sign.lastElementChild.textContent!==label)sign.lastElementChild.textContent=label
    sign.hidden=false
    return {x,y}
 }
 return function update(r,e,pad,touch,welcome=false,pressedHat=false,pointed=null){
    const slice=r.interaction?.provision
    const q=r.chef,c=r.cooking,inside=r.room==='kitchen',inHat=q.inControl
    const near=q.near(r),hand=pad?'A':touch?'':'E',enter=pad?'↑':touch?'':'Enter'
    const jump=pad?'A':touch?'':'Space',choose=pad?'← →':touch?'':'A D',back=pad?'B':touch?'':'Q'
    const action=[],mode=pad?'pad':touch?'finger':'keys'
    let name='',recipe='',work='',use='',point=null,alternative=null,nearSite=null
    const add=(control,text)=>action.push([control,text])
    const touchButton=touch&&!pad
    document.body.classList.toggle('at-counter',inside&&!q.mounted&&!r.broth.dive)
    document.body.classList.toggle('aboard',inHat)
    document.body.classList.toggle('close-hat',inHat&&(q.look>.036||q.inside||q.cutaway>.051))
    snack.hidden=true
    const visiting=q.visit?.hold
    const waiting=q.mode==='lift'&&!c.carry&&pressedHat&&(q.age<.734||visiting)
    document.body.classList.toggle('palm-visit',!!visiting&&q.visit.weight>.737)
    document.body.classList.toggle('wait-for-ride',!!waiting)
    hat.hidden=!!c.following||!(near||waiting||inHat&&!c.active)
    if(!hat.hidden){
       const label=inHat?'Exit':'Hat'
       if(hat.textContent!==label)hat.textContent=label
    }
    if(inHat){
       if(c.following){
          work='Return'
          add(hand,touchButton?'Tap Return':'Back to Linguini')
          if(!touchButton)add(pad?'R':'Drag','Look around')
       }else if(c.active?.type==='table'){
          const thanks=c.state==='thanks'
          if(!thanks){
             name=c.active.name
             add(back,touchButton?'Tap Back':'Step back')
          }else{
             work='Leave'
             add(hand,touchButton?'Tap Leave':'Walk away')
          }
       }else if(c.piping){
          const full=c.piping.art.dots.length>=drawingLimit
          if(!c.piping.done){
             if(full)name='Garnish complete'
             else name=garnish[c.spice]
             work='Done'
             if(!full)add(pad?'L':touchButton?'':'WASD',pad?'Draw':touchButton?'Draw on the soup':'Draw · Drag on the soup')
             if(c.piping.art.dots.length){
                snack.textContent='Clear'
                snack.hidden=false
                add(touchButton?'':'X',touchButton?'Tap Clear':'Clear')
             }
             add(hand,touchButton?'Tap Done':'Finish')
             if(!touchButton)add(back,'Classic garnish')
          }
       }else if(c.sample){
          name=c.sample.time<3.48?c.sample.name+'  ·  '+c.sample.garnish:c.sample.description
          work='Return'
          add(hand,touchButton?'Tap Return':'Back to stirring')
          if(!touchButton)add(choose,'Look around')
       }else if(c.griddle){
          const state=c.state
          const filling=recipes[c.flavour]
          if(chooseSauce(c))add(choose,touchButton?'Swipe for filling':'Filling')
          const tell=(verb,caption)=>{
             work=verb
             add(hand,caption)
          }
          switch(state){
          case 'batter':case 'ladleful':case 'round':
             recipe=filling.short
             tell('Swirl',touchButton?'Hold the pan or Swirl':pad?'Hold to pour & swirl':'Hold to swirl · Hold the pan')
             break
          case 'readyFlip':
             recipe=filling.short
             tell('Flip',touchButton?'Flick up or tap Flip':pad?'Flip the crêpe':'Flip · Flick the pan up')
             break
          case 'toss':
             recipe=c.age<windTime?'Crêpe':c.tossed.caught?'Catching…':c.age<windTime+flightTime*.47?'Watch the pan':'Catch!'
             if(!c.tossed.caught)tell('Catch',touchButton?'Tap crêpe or Catch':pad?'Catch on the way down':'Catch · Tap the falling crêpe')
             break
          case 'settle':
             name=c.griddle.rim?'On the rim':c.griddle.catch==='clean'?'Perfect catch':'Caught'
             break
          case 'rim':
             name='On the rim'
             tell('Shake',touchButton?'Tap pan or Shake':'Shake it loose')
             break
          case 'filling':
             name=filling.short
             tell('Finish',touchButton?'Tap pan or Finish':pad?'Fold & finish':'Fold & finish · Tap the pan')
             break
          case 'flambe':
             name='Crêpe Suzette'
             add(choose,pad?'Tilt the pan':'Drag to tilt the pan')
             break
          case 'rescue':case 'fold':case 'glaze':case 'finishCrepe':
             name=filling.name
             break
          }
          if(!touchButton&&work)add(back,'Step back')
       }else if(c.active){
          const active=c.state
          const slicing=c.cutting
          const layering=active==='fan'||active==='lay'
          const selectable=slicing?c.chops===0&&active==='select':layering||active==='stir'||active==='baste'
          const ready=!slicing&&c.progress===1
          if(slicing)recipe=c.food.name
          if(active==='stir'||active==='baste')recipe=garnish[c.spice]
          if(layering){recipe=phaseName(c);work='Layer'}
          if(active==='baste')work=ready?'Finish':'Baste'
          if(active==='dress')name=garnish[c.spice]
          if(active==='liftPan')name='Ratatouille'
          if(active==='gather')name='Into the bowl'
          if(active==='pour')name='Into the pot'
          if(c.offering)name=slice?flavours[slice.food].name:'Into the pot'
          if(active==='season')name=c.custom?'Decorate the soup':garnish[c.spice]
          if(active==='ladle')name=c.custom?'Ready to decorate':'Ladling the soup'
          if(active==='serve')name='Service'
          if(active==='select'||active==='slice')work='Chop'
          if(active==='stir')work=ready?'Finish':'Stir'
          if(selectable)add(choose,touchButton?(slicing?'Swipe for vegetables':layering?'Swipe for layers':active==='baste'&&ready?'Swipe for garnish':'Stick ← →'):slicing?'Vegetable':layering?'Next layer':'Garnish')
          if(active==='stir'){
             const stirring=touchButton?'Stir in circles or hold Stir':'Hold to stir · Drag the spoon'
             add(hand,ready?(touchButton?'Tap to plate · Hold Finish to decorate':'Tap to plate · Hold to decorate'):pad?'Hold to stir':stirring)
          }else if(!pad&&slicing&&work){
             add(hand,touchButton?'Tap or hold the board':'Hold to chop · Tap the board')
          }else if(!pad&&layering){
             add(hand,touchButton?'Drag to pan or hold Layer':'Hold to layer · Drag from bowl')
          }else if(!pad&&active==='baste'){
             add(hand,ready?(touchButton?'Tap pan or Finish':'Season & plate · Tap pan'):(touchButton?'Hold pan or Baste':'Hold to baste · Hold the pan'))
          }else if(work)add(hand,touchButton?(ready?'Tap Finish':'Hold '+work):ready?'Season & plate':'Hold to '+work.toLowerCase())
          if(active==='stir'){
             snack.textContent='Taste'
             snack.hidden=false
             add(touchButton?'':'X',touchButton?'Tap Taste':'Taste')
          }
          if(!touchButton&&['select','slice','stir','fan','lay','baste'].includes(active))add(back,'Step back')
       }else{
          const site=nearSite=coverFor(q,c)||atStation(q)
          work=atRail(r)?'Read orders':promptFor(c,site)
          if(c.carry)name=c.plating?c.carry.title:c.carry.types.map(id=>flavours[id].name).join(' · ')
          if(slice&&!c.plating){
             if(!name)name=flavours[slice.food].name
             if(site?.type==='pot')work='Add '+flavours[slice.food].name.toLowerCase()
          }
          const follow=site===passBell&&c.canFollow
          if(follow)name=c.orders.trip.order.title
          if(touchButton&&q.look>.64)add('','Stick ← → to steer')
          if(site?.type==='braise'&&!c.carry&&!c.braisers[site.i].dish)name='Chop vegetables for ratatouille'
          if(work&&q.look<.46){
             if(touchButton&&!name&&!follow)name=work
             add(hand,touchButton?(follow?'Tap Follow':work==='Read orders'?'Tap Orders':name===work?'Tap Cook':site?.type==='table'?'Serve '+site.name:work):work)
          }
          if(q.look<.46){
             snack.textContent=q.inside?'Wide':'Inside'
             snack.hidden=false
             add(back,touchButton?'Tap '+snack.textContent:q.inside?'Wide view':'Inside the hat')
             if(q.inside&&!pad&&q.speed<.117)add('','Drag a curl to walk')
             if(!touchButton)add('X','Peek')
          }
          if(q.look>=.46&&!touchButton)add(pad?'L':'WASD','Pull his curls')
          if(!touchButton)add(enter,'Jump down')
          if(!inside&&q.look<.131){
             if(c.plating){
                if(site?.type!=='table')point=coverFor(q,c,true)
             }else if(q.x<pass-.919)point=kitchenDoor
          }else if(!follow&&q.look<.131){
             const next=slice&&!c.plating?closestStove(q):nextStop(c,q)
             const raw=c.carry?.type==='ingredients',pan=closestPan(q)
             if(site!==next&&!(next.type==='pot'&&site?.type==='pot')&&!(site?.type==='braise'&&work))point=next
             if(c.plating&&q.x>pass+.27)alternative=toDinner
             if(raw&&site!==pan&&canStart(c,pan))alternative=pan
             if(!c.carry&&!slice){
                const stand=griddles[Number(q.x>0)]
                // Indicate dessert as the second route out of prep.
                if(site!==stand&&(q.z<1.787||site===block||c.skillets[stand.i].dish))alternative=stand
             }
          }
       }
    }else if(visiting&&q.visit.weight>.737){
       if(!touchButton)add(hand,'Squeak')
       add(pad?'L ↑':touchButton?'':'W',touchButton?'Stick ↑ to nuzzle':'Nuzzle')
       add(enter,touchButton?'Release Hat to climb':'Release to climb')
    }else if(!q.mounted){
       const target=pointed||r.interaction?.prompt
       if(r.interaction?.current?.type==='nap'){
          use='Wake'
          add(pad?'↓':hand,touchButton?'Tap Wake':'Get up')
          add(touchButton?'':'X',touchButton?'Hold Peek':'Peek')
       }else if(ingredient(r.interaction.current)!==undefined){
          const n=r.interaction.current.notes
          if(!n?.held||n.holding)add(touchButton?'':'X',n?.holding?'Release to finish':touchButton?'Hold Sniff to savour':'Hold to savour')
       }else if(r.interaction?.current?.type==='puff'){
          const c=r.interaction.current
          if(!c.done)add(choose,touchButton?'Stick to aim':c.pepper?'Aim the sneeze':'Aim')
       }else if(r.interaction?.current?.type==='menu'){
          use='Close'
          add(choose,touchButton?'Swipe to read':'Pages')
          add(pad?'↓':hand,touchButton?'Tap Close':'Back to table')
       }else if(target?.type==='sliceSignal'){
          name='Colette  ·  Champignons'
          use=target.button;snack.hidden=false;snack.textContent='Leave'
          if(!r.interaction.mushrooms.finish)add(pad?'↓':hand,touchButton?'Hold Slice or the board':pad?target.label:'Hold to slice or click the board')
          add(touchButton?'':back,touchButton?'Tap Leave':'Step away')
       }else if(target?.type==='heat'){
          name='Heat  ·  '+target.level
          use=target.button;snack.hidden=false;snack.textContent='Down'
          add(choose,pad?'Turn dial':touchButton?'Tap a number':'Turn or drag dial')
          add(pad?'↓':hand,touchButton?'Hop up':target.label)
          add(touchButton?'':back,touchButton?'Drop':'Jump down')
       }else if(target?.type==='bubble'){
          use=target.button
          if(use==='Blow')add(choose,touchButton?'Stick to aim':'Aim')
          add(pad?'↓':hand,touchButton?(use==='Wash'?'Washing up':'Hold Blow'):target.label)
          snack.hidden=false;snack.textContent='Leave'
          add(touchButton?'':back,touchButton?'Tap Leave':'Step away')
       }else if(pointed?.approaching){
          add('',pointed.label)
          add(touchButton?'':pad?'L':'WASD',touchButton?'Move to cancel':'Cancel')
       }else if(touchButton&&target?.side&&target?.extra?.collect){
          use=target.button
          snack.hidden=false;snack.textContent=target.extra.button
          add('',pointed?target.label:'Tap a slice to taste')
          add('','Hold to carry')
       }else if(pointed){
          const {label,extra,button}=target
          use=button
          add(touchButton?'':'Click',touchButton?'Tap to '+label.toLowerCase():label)
          if(extra){
             snack.hidden=false;snack.textContent=extra.button
             add(touchButton?'':'Hold',touchButton?'Hold to '+extra.label.toLowerCase():extra.label)
          }
       }else if(target){
          use=target.button
          const riding=r.interaction.balance&&!r.interaction.balance.release
          const pulling=target.type==='pull'
          if(pulling)add(touchButton?'':choose,pad?'Lean':touchButton?'Drag the chives':'Lean or drag the chives')
          else if(riding)add(pad?'L':touch?'':'WASD',pad?'Balance':touchButton?'Drag to balance':'Balance or drag')
          const gesture=target.type==='chives'?'Pull the chives':target.type==='lesson'?'Hold the mushroom to slice':target.type==='ladle'?'Tap the ladle':null
          add(pad?'↓':hand,touchButton?(gesture||(pulling?'Hold ':'Tap ')+use):target.label)
          if(gesture&&!pad&&!touchButton&&target.type==='lesson')add('','Hold the mushroom')
          if(atRail(r,true)){
             snack.hidden=false;snack.textContent='Orders'
             add(touchButton?'':back,touchButton?'Tap Orders':'Read orders')
          }else if(target.extra){
             snack.hidden=false
             snack.textContent=target.extra.button
             add(touchButton?'':back,touchButton?(target.extra.type==='lesson'?'Prep with Colette':'Tap '+target.extra.button):target.extra.label)
          }
       }
       if(r.broth.dive||canDive(r))add(touchButton?'':'X',r.broth.dive?'Surface':'Dive')
       if(near&&!pointed?.approaching&&!r.broth.dive&&!r.interaction?.current){
          if(touchButton){
             add('',c.carry?'Tap his hat to climb':'Tap his hat to climb · Hold to stay in his palm')
          }else{
             add(pad?enter:'Enter / Click','Climb into Linguini’s hat')
             if(!c.carry)add('','Hold to stay in his palm')
          }
       }
    }
    if(inHat&&c.active&&c.fire?.altered&&recipe&&['round','stir','baste'].includes(c.state))
       recipe+='  ·  '+settings[c.fire.n]
    act.hidden=!use
    if(use&&act.textContent!==use)act.textContent=use
    const vaultLabel=visiting?'Squeak':c.following?'Return':inHat?(work?(c.active?work:work.startsWith('Follow')?'Follow':work.startsWith('Serve')||work.startsWith('Send')?'Serve':work==='Read orders'?'Orders':'Cook'):c.active?'Cook':'Use'):'Jump'
    if(vault.textContent!==vaultLabel)vault.textContent=vaultLabel
    // During hands-free motions the player can still break away. Keep
    // captured pointers alive, even if there is no new command to give.
    document.body.classList.toggle('at-work',inHat&&!!c.active)
    document.body.classList.toggle('sampling',!!c.sample)
    document.body.classList.toggle('hands-on',inHat&&!c.sample&&(c.cutting||!!c.braising||!!c.griddle||!!c.current&&!c.offering))
    vault.classList.toggle('rest',inHat&&!work&&!c.following)
    document.body.classList.toggle('in-transit',q.mounted&&!inHat)
    document.body.classList.toggle('reading',r.interaction?.current?.type==='menu')
    const strip=mode+'|'+name+'|'+recipe+'|'+action.flat().join('|')
    if(strip!==key){
       key=strip
       title.hidden=!name;title.textContent=name
       choice.hidden=!recipe;$('recipe').textContent=recipe
       orders.replaceChildren()
       for(const [button,label] of action){
          const holder=document.createElement('span')
          if(button){
             const cap=document.createElement('kbd')
             cap.textContent=button;holder.append(cap)
          }
          holder.append(label);orders.append(holder)
       }
       panel.hidden=!(name||recipe||action.length)
    }
    if(recipe)meter.style.transform='scaleX('+c.progress.toFixed(4)+')'
    const primary=r.interaction?.prompt
    panel.classList.toggle('with-colette',!q.mounted&&!!primary&&(primary.type==='lesson'||primary.extra?.type==='lesson'||
       primary.type==='sliceSignal'||primary.cap!==undefined&&!primary.fromMouth))
    panel.classList.toggle('welcome',welcome&&!touchButton)
    if(c.tickets.pin){
       point=orderMarker(r,nearSite)
       alternative=null
    }
    const p=point?mark(point,e,q.mounted?q:r.pos,r,sign):null
    if(!p)sign.hidden=true
    if(alternative){
       const a=mark(alternative,e,q,r,extra)
       const close=p&&Math.abs(a.x-p.x)*window.innerWidth<126&&Math.abs(a.y-p.y)*window.innerHeight<64
       if(close){
          const y=a.y+(a.y<.53?.108:-.108)
          extra.style.top=(100*y).toFixed(2)+'%'
       }
    }else extra.hidden=true
 }
}
