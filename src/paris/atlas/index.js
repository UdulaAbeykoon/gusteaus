import cameos from '../../../art/staff/brigade.webp'
import {brigade} from './brigade.js'
import {district} from '../map.js'
import {west,east,depth,base} from '../house/layout.js'
import {breadcrumb,layout,playerPin,pageFor,stops} from './plan.js'
import {compass,scaleBar,ink,claret,pen,paper} from './engraving.js'
import {room} from './room.js'
import {town} from './town.js'

const $=id=>document.getElementById(id)
const titles=['Gusteau’s','Les rues','Paris']
const ordinal=['I','II','III']
function trail(c,plan,pts){
 let prev=null
 c.save()
 const path=new Path2D()
 for(const p of [...pts,plan.player]){
   const {x,y,z,segment}=p
   if(!plan.page&&(x<west-.34||x>east+.34||Math.abs(z)>depth+.36&&Math.abs(x)>2.86||y<base-1.3||y>base+6.18)){
      prev=null;continue
   }
   const [a,b]=plan.project(x,z)
   if(!prev||prev.segment!==segment&&p!==plan.player)path.moveTo(a,b)
   else path.lineTo(a,b)
   prev=p
 }
 c.setLineDash([.49,4.22]);c.lineCap='round'
 c.strokeStyle=paper;c.lineWidth=3.86;c.stroke(path)
 c.strokeStyle='#124f49';c.lineWidth=2.26;c.stroke(path)
 c.restore()
}
function mark(c,pt){
 const {line,dot}=pen(c)
 c.save();c.translate(pt.x,pt.y);c.rotate(pt.angle)
 dot(0,0,12.11,'#f8e8bece','#18594d',.94)
 dot(0,0,10.76,null,paper,.66)
 const arr=[[0,-10.51],[7.41,7.28],[0,3.79],[-7.41,7.28],[0,-10.51]]
 line(arr,paper,2.67,'#216351')
 line(arr,'#164035',1.11,'#206652')
 line([[0,-9.84],[0,3.37],[6.6,6.57]],'#153e36',.28,'#153e36')
 c.restore()
}
function leaders(c,plan,holders,hover){
 const {line,dot}=pen(c)
 for(const q of plan.pins){
   const {id,side,x,y,cy}=q,active=hover===id,n=holders.get(id)
   const at=side<0?n.offsetLeft+n.offsetWidth:n.offsetLeft
   const k=at-side*Math.min(16,Math.abs(x-at)*.32),a=(x+k)*.5
   const points=[[x,y],[a,y],[k,cy],[at,cy]],color=active?claret:ink
   line(points,'#fff1d2dd',active?3.1:2.78)
   line(points,color,active?1.53:.86)
   dot(x,y,active?5:3.51,paper,color,active?1.65:.98)
   dot(x,y,active?3.51:1.93,claret)
 }
}
export function atlas(map,run,travel,visit){
 const book=$('atlas'),sheet=$('plate'),canvas=$('atlasArt'),c=canvas.getContext('2d')
 const labels=$('locations'),buttons=new Map(),track=breadcrumb(),leaves=Array.from($('leaves').children)
 const list=$('brigade'),guide=$('atlasGuide'),caption=guide.textContent,crew=[]
 let page=0,hover='',spot='',layoutNow
 list.style.setProperty('--cameos','url("'+cameos+'")')
 for(const [name,chef] of Object.entries(brigade)){
    const n=document.createElement('button'),title=document.createElement('strong'),job=document.createElement('span')
    n.id='meet-'+name;n.title=chef.hint;n.setAttribute('aria-label',chef.label+' · '+chef.hint)
    n.style.setProperty('--u',crew.length*100/3+'%')
    title.textContent=chef.label;job.textContent=chef.job
    n.append(title,job)
    n.onpointerenter=n.onfocus=()=>{hover=name;paint()}
    n.onpointerleave=n.onblur=()=>{if(hover===name){hover='';paint()}}
    n.onclick=()=>visit(name)
    list.append(n);crew.push(n)
 }
 function paint(){
    if(!layoutNow||!sheet.clientWidth)return
    const plan=layoutNow,{w,h,player}=plan
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    c.clearRect(0,0,w,h);c.lineJoin='round';c.lineCap='round'
    c.save()
    c.beginPath();c.rect(2,2,w-4,h-4);c.clip()
    if(page)town(c,plan,map)
    else room(c,plan)
    trail(c,plan,track.pts)
    c.restore()
    const {dot,box}=pen(c)
    box(w/2,h/2,w-3.5,h-3.5,null,'#946036ad',.64)
    const R=w<354?16:21
    const top=!page||plan.pins.some(p=>p.side===-1&&p.cy<73)
    const compassY=top?h-38:37
    const span=plan.scale*plan.span
    const scaleY=plan.pins.some(p=>p.side===1&&p.cy>h-41)?26:h-14
    const scaleX=w-span-14
    if(page===1){
      dot(R+18,compassY,R+10,'#faedcbbf')
      box(scaleX+span*.5,scaleY-5,span+14,25,'#faedcbe0',null,0,4)
    }
    compass(c,R+18,compassY,R,plan.angle)
    scaleBar(c,scaleX,scaleY,plan)
    leaders(c,plan,buttons,hover)
    const pt=playerPin(plan)
    mark(c,pt)
    const chef=!page&&brigade[hover]
    guide.textContent=chef?chef.hint:caption
    if(chef){
       const actor=chef.actor||run.chef,[x,y]=plan.project(actor.x,actor.z)
       dot(x,y,9.7,'#fff4d8dc',claret,1.29)
       dot(x,y,6.95,'#832f3d')
       dot(x,y,3.59,paper)
    }
    const place=district(player.x,player.z,player.y)
    $('here').textContent=(pt.at?'':'Off map · ')+place
    canvas.setAttribute('aria-label',titles[page]+'. You are '+(pt.at?'in ':'outside this map in ')+place+'.')
 }
 function turn(n,focus='',scroll=false){
    const prev=page
    page=(n+3)%3;spot=hover=focus
    book.dataset.leaf=String(page)
    if(page&&list.contains(document.activeElement))$('resume').focus({preventScroll:true})
    const w=sheet.clientWidth,h=sheet.clientHeight
    if(!w||!h)return
    const pixel=Math.min(3,Math.max(1.75,devicePixelRatio||1))
    if(canvas.width!==Math.round(w*pixel))canvas.width=Math.round(w*pixel)
    if(canvas.height!==Math.round(h*pixel))canvas.height=Math.round(h*pixel)
    $('leafTitle').textContent=titles[page];$('leafNumber').textContent='Plan nº '+ordinal[page]
    for(const [i,btn] of leaves.entries())btn.setAttribute('aria-pressed',String(page===i))
    const plan=layoutNow=layout(w,h,page,{...run.pos,yaw:run.yaw},focus)
    for(const [id,n] of buttons)if(!plan.pins.some(p=>p.id===id)){
       n.remove();buttons.delete(id)
    }
    for(const p of plan.pins){
       let n=buttons.get(p.id)
       if(!n){
         n=document.createElement('button')
         n.className='pin';n.dataset.place=p.id
         n.onclick=()=>travel(p.id)
         n.onfocus=n.onpointerenter=()=>{hover=p.id;paint()}
         n.onblur=n.onpointerleave=()=>{hover='';paint()}
         labels.append(n);buttons.set(p.id,n)
       }
       n.setAttribute('aria-label','Travel to '+p.text)
       n.dataset.side=p.side<0?'left':'right'
       n.textContent=p.text
       n.style.top=p.cy+'px'
       n.classList.toggle('pointed',p.id===focus)
    }
    paint()
    if(scroll&&prev!==page&&$('menu').scrollTop>10)book.scrollIntoView({block:'start'})
 }
 for(const [i,b] of leaves.entries())b.onclick=()=>turn(i)
 for(const id in stops){
    const b=$(id)
    const preview=()=>{if(!book.offsetWidth)return;turn(pageFor(id),id)}
    b.onpointerenter=e=>{if(e.pointerType==='mouse')preview()}
    b.onfocus=preview
    b.onpointerleave=b.onblur=()=>{
       if(spot!==id)return
       buttons.get(id)?.classList.remove('pointed')
       hover='';paint()
    }
 }
 new ResizeObserver(()=>{if(book.offsetWidth)turn(page,spot)}).observe(sheet)
 return {
    track,
    // The portraits sit to the left of Resume. Keep the two-column
    // shortcuts on the facing page in their original order.
    steer(line,across){
       if(page)return false
       const now=document.activeElement,index=crew.indexOf(now)
       if(index<0&&(now!==$('resume')||across>=0))return false
       const next=index<0?crew.length-1:line?crew.length:(index+across<0?crew.length-1:index+across)
       const n=crew[next]||$('resume')
       n.focus({preventScroll:true})
       if(crew[next])n.scrollIntoView({block:'nearest'})
       else $('menu').scrollTop=0
       return true
    },
    open(){track.visit(run.pos);turn(run.room&&run.room!=='lobby'?0:1)},
    flip(delta){turn(page+delta,'',true)}
 }
}
