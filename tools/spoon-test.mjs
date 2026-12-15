// Inspect the tasting action at the working stoves. Animation is solved
// by the same chef, spoon, cooking controls and cameras that are in play.
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {base} from '../src/paris/house/layout.js'
import {burners} from '../src/paris/cuisine/stations.js'
import {scoopLength as L,scoopWidth as W,scoopHeight as H} from '../src/paris/cuisine/gouter.js'
import {play} from './kitchen-live.mjs'
const [id='spoon',...args]=process.argv.slice(2)
const get=(name,def)=>args.find(a=>a.startsWith(name+'='))?.slice(name.length+1)||def
const marks=get('shots','0,27,51,67,85,109,132,152,169,177,201,226,248,278,306,333').split(',').map(Number)
const strict=args.includes('strict'),live=args.includes('live'),sweep=args.includes('dense')
const touch=args.includes('touch'),tall=args.includes('portrait')
const [width,height]=touch?tall?[390,844]:[844,390]:tall?[768,1230]:[1456,910]
const trials=get('range','1').split(',').map(Number)
const inputs=get('spice','0,1,2,3').split(',').map(Number)
const quiet=args.includes('quiet')
await play(id,async(p,shoot,dir)=>{
 await p.evaluate(({live,sweep,W,L,H,base,inside,look})=>{
    const {run:r,engine:e}=paris,c=r.cooking,q=r.chef,crew=e.crew,actor=crew.linguini
    const lip=actor.face.root.getObjectByName('Bouche'),skin=actor.face.root.getObjectByName('Visage')
    const spoon=crew.tools.motion.getObjectByName('Remuer')
    const hand=actor.right.aligned.children[0]
    const v=lip.position.clone(),m=lip.matrixWorld.clone(),local=v.clone(),vec=()=>v.clone().set(0,0,0)
    let frame=0,last,prev
    window.pot=(site,spice,food,angle)=>{
       r.warp('kitchen');r.clock=.71+spice*.416
       q.board(r)
       for(let i=0;i<168;i++)r.step(1/60)
       if(inside)q.toggleInside(r)
       Object.assign(q,site.stand);q.place(q)
       Object.assign(r.pos,{x:q.x,z:q.z,y:base+1.86})
       for(let i=0;i<52;i++)r.step(1/60)
       if(!c.open(r)||c.current!==c.pans[site.i])throw Error('Cannot approach stove')
       for(let i=0;i<71;i++)r.step(1/60,{use:i>24})
       r.step(1/60)
       if(food>=0)c.current.types.push(food)
       c.angle=angle;c.spice=spice
       paris.still(1/60,true)
       frame=-1;last=prev=null
       return [c.active.i,c.state,c.progress]
    }
    const mm=n=>Math.round(n*1e6)/1e3
    function gap(mesh,grip=false){
       let d=.99
       m.copy(spoon.matrixWorld).invert().multiply(mesh.matrixWorld)
       const n=mesh.geometry.attributes.position.count
       for(let j=0;j<n;j++){
          if(grip)v.fromBufferAttribute(mesh.geometry.attributes.position,j)
          else mesh.getVertexPosition(j,v)
          v.applyMatrix4(m)
          const {x,y,z}=v
          if(grip){
             if(y<.291||y>.388)continue
             d=Math.min(d,Math.hypot(x,z)-.014)
          }else{
             if(y<-.065||y>.058||Math.abs(z-H)>.038||Math.abs(x)>.043)continue
             const rad=Math.hypot(x/W,y/L)
             // Offset against the curved, finite-thickness outer lip.
             const dz=z-(H-.00231)
             const norm=Math.hypot(rad,Math.min(0,dz)/.01844)
             const side=Math.hypot(x,y)
             const fac=side/Math.max(.0001,rad)
             const outer=dz>0?Math.hypot(Math.max(0,rad-1)*fac,Math.max(0,z-H)): (norm-1)*Math.min(fac||W,.01844+Math.max(0,.01844+dz)*.973)
             d=Math.min(d,outer)
          }
       }
       return mm(d)
    }
    const project=p=>p.clone().project(e.subject().cam).toArray().map(n=>Math.round(1000*n)*.001)
    window.advanceTaste=(n,draw=true)=>{
       const rows=[]
       while(frame<n){
          ++frame
          if(frame)paris.sample(1/60)
          if(c.sample&&look)c.sample.turn=look
          const render=live||draw&&frame===n
          if(!render&&!sweep)continue
          if(render)paris.still(1/60,!live)
          else{
             crew.update(r)
             spoon.updateWorldMatrix(true,true)
          }
          const act=crew.hands.work,b=act?.tasting
          spoon.updateWorldMatrix(true,true)
          const pos=spoon.getWorldPosition(vec()),rot=spoon.getWorldQuaternion(spoon.quaternion.clone())
          const wrist=actor.right.hand.getWorldQuaternion(rot.clone())
          const centre=actor.face.root.localToWorld(vec().set(0,117,100))
          const record={frame,stage:c.state,g:b?.sip||0,height:mm(pos.y-base),
             e:mm(Math.max(actor.right.state.error,actor.left.state.error)),margin:mm(Math.min(actor.right.state.margin,actor.left.state.margin)),
             palm:mm(actor.left.state.margin),stem:mm(actor.right.state.margin),face:render?project(centre):null,spoon:render?project(pos):null,
             gap:b?.sip>.65?gap(lip):null,skin:b?.sip>.65?gap(skin):null,
             grip:sweep||render?gap(hand,true):null}
          if(last){
             record.jump=mm(last.pos.distanceTo(pos))
             record.spin=rot.angleTo(last.rot);record.twist=wrist.angleTo(last.wrist)
          }
          last={rot,pos,wrist}
          if(render){
             const {cam}=e.subject()
             record.rail=mm((cam.position.z-q.z)*Math.cos(c.active.stand.a))
             if(prev){
                record.eye=mm(cam.position.distanceTo(prev.eye));record.turn=prev.turn.angleTo(cam.quaternion)
             }
             prev={eye:cam.position.clone(),turn:cam.quaternion.clone()}
          }
          rows.push(record)
       }
       return {rows,state:c.state,age:c.age,t:r.clock,progress:c.progress}
    }
 },{live,sweep,W,L,H,base,inside:args.includes('inside'),look:+get('look','0')})
 const all=[]
 for(const i of trials)for(const spice of inputs){
    const site=burners[i],angle=+get('angle',String(spice*1.681+i*.739))
    const [key,st,progress]=await p.evaluate(a=>pot(...a),[site,spice,+get('food',String([0,1,6,3][spice])),angle])
    assert.equal(st,'stir')
    if(touch)await p.locator('#sample').tap()
    else await p.keyboard.press('x')
    const results=[]
    for(const n of marks){
       const {rows,state,progress:next}=await p.evaluate(data=>advanceTaste(...data),[n,!quiet])
       results.push(...rows)
       if(n<324)assert.equal(state,'sample')
       if(n>326)assert.equal(state,'stir')
       assert.equal(progress,next)
       if(!quiet)await shoot('s'+key+spice+'-'+n,args.includes('hud'))
    }
    all.push({key,spice,angle,results})
    writeFileSync(dir+'/spoons.json',JSON.stringify(all))
    const lip=results.filter(t=>t.g>.99999)
    const values=(k,r=results)=>r.map(t=>t[k]).filter(x=>x!==null&&x!==undefined)
    const low=(k,r)=>Math.min(...values(k,r)),high=(k,r)=>Math.max(...values(k,r))
    console.log(key,spice,results.length,'contact',low('gap'),high('gap',lip),'chin',low('skin'),'grip',low('grip'),high('grip'),'reach',high('e'),low('margin'),'deltas',high('jump'),high('twist').toFixed(2),high('eye'))
    if(strict){
       assert.ok(low('grip')>=.061&&high('grip')<=.628)
       assert.ok(lip.length>0&&low('gap')>=-.16&&high('gap',lip)<1.3)
       assert.ok(low('skin')>-.2)
       assert.ok(high('e')<.01)
       if(live)assert.ok(high('rail')<=931)
       if(live)assert.ok(high('eye')<61&&high('turn')<.124)
       if(sweep||live){
          assert.ok(high('jump')<60)
          assert.ok(high('twist')<.55)
       }
    }
 }
},{width,height,query:'?test',safari:args.includes('webkit'),options:touch?{deviceScaleFactor:2,hasTouch:true,isMobile:true}:{}})

