import {clamp,ease,mix} from '../../run.js'
import {isCrepe} from './crepes.js'
import {flavours,casseroles,passBell} from './stations.js'
import {base} from '../house/layout.js'

// Seven strokes of a palette spoon make two rings, a smaller coil and
// a centre. Four overlapping rounds settle on the sauce with each stroke.
export const strokes=7,each=4,layTime=.713,basteTime=2.648,liftTime=1.461
export const onBurner=(c,site,t)=>site===c.active?!['liftPan','release'].includes(c.state):t-c.braisers[site.i].lifted>1.747
export const newPan=id=>({id,dish:null,basted:0,angle:0,lifted:-12})
const house=[1,0,2,4]
export function ingredients(types){
 const cuts=[...new Set(types)]
 // The saucier supplies complementary rounds for a single vegetable.
 for(const n of house)if(!cuts.includes(n)&&cuts.length<3)cuts.push(n)
 return cuts
}
export function arrange(types,index,lead){
 const n=types.length,a=types[lead],b=types[(lead+1)%n],c=types[(lead+2)%n]
 return index===strokes-1?[a,b,c,a]:index%2?[b,a,c,a]:[a,c,a,b]
}
// Pick a stack by where it sits in the bowl. The other stacks keep
// their colours and positions until the player chooses new vegetables.
const stackId=(c,k)=>c.slots?.[k]??k
export function pickStack(c,index){
 const next=c.fan.length/each
 if(index===next||index<next||index>=strokes)return
 const previous=c.slots[next]
 c.slots[next]=c.slots[index]
 c.slots[index]=previous
}
// Compose the remaining stack order as well as the ones on the fire.
// A change of rhythm never changes a fan that has already been set.
export function layers(c){
 const fan=c.fan.slice()
 if(c.state==='lay')fan.push(...c.next)
 for(let k=fan.length/each;k<strokes;k++)fan.push(...arrange(c.produce,stackId(c,k),c.lead))
 return fan
}
export const isConfit=meal=>meal?.course==='confit'
export const canStart=(c,p)=>c.braisers[p.i].dish?!c.carry:c.carry?.type==='ingredients'

export function layerPose(c){
 const progress=c.state==='lay'?clamp(c.age/layTime):0
 const lifted=ease(.132,.289,progress)-ease(.607,.91,progress)
 const toPan=ease(.204,.569,progress)
 const drop=ease(.572,.717,progress)
 return {progress,lifted,toPan,drop}
}
export function beginBraise(c){
 const pan=c.braising
 if(pan.dish){
    c.spice=pan.dish.spice
    c.phase('baste')
    return
 }
 c.lead=0;c.fan=[];c.slots=Array.from({length:strokes},(_,i)=>i);c.produce=ingredients(c.carry.types)
 c.phase('fan')
}
export function cookBraise(c,r,dt,input,use,previous){
 const pan=c.braising
 const stack=c.gesture?.kind==='stack'?c.gesture:null
 if(c.state==='fan'&&(use||stack)){
    c.phase('lay');c.pressed=false
    c.next=arrange(c.produce,stackId(c,c.fan.length/each),c.lead)
 }
 if(c.state==='lay'){
    // Keep the spoon in the hand until the stack is released. All
    // contacts and the food follow the same reversible wrist pose.
    if(stack){
       const aim=stack.returning?0:layTime*(.137+.426*stack.u)
       const old=c.age-dt
       c.age=old+clamp(aim-old,-dt*1.874,dt*1.685)
       if(stack.returning&&c.age<=1e-7){
          pickStack(c,stack.index)
          c.pressed=false;c.phase('fan')
       }
       return
    }
    if(c.age>=.573*layTime&&c.age-dt<.573*layTime)r.emit('layer',c.fan.length/each)
    if(c.age<layTime)return
    c.fan.push(...c.next)
    if(c.fan.length<strokes*each){c.phase('fan');return}
    pan.dish={type:'meal',title:'Ratatouille',course:'confit',types:c.carry.types.slice(),fan:c.fan.slice(),spice:c.spice}
    pan.basted=pan.angle=0
    c.carry=null;c.motion=0;c.pressed=false
    c.phase('baste');r.emit('sear')
 }else if(c.state==='baste'){
    const progress=c.progress
    const axis=input.z||c.gesture?.axis||0
    const stirring=use||Math.abs(axis)>.21
    c.motion=mix(c.motion,stirring?axis<-.21?-1:1:0,1-Math.exp(-dt*12.2))
    const arc=c.motion*dt
    pan.angle+=arc*6.49
    const beat=Math.floor(pan.basted*4)
    pan.basted=Math.min(basteTime,pan.basted+Math.abs(arc)*c.rate)
    if(Math.floor(pan.basted*4)!==beat)r.emit('baste',pan.basted)
    pan.dish.spice=c.spice
    if(progress<1&&c.progress===1)r.emit('simmer')
    if((c.pressed||c.held&&!previous&&c.gesture?.kind!=='pan')&&progress===1){
       r.emit('season',c.spice)
       c.phase('dress')
    }
    c.pressed=false
 }else if(c.state==='dress'&&c.age>=.828){
    c.phase('liftPan')
 }else if(c.state==='liftPan'&&c.age>=liftTime){
    c.carry=pan.dish
    pan.lifted=r.clock;pan.dish=null;pan.basted=pan.angle=0
    c.stow=0;r.emit('plate',c.carry.title)
    c.finish()
 }
}
export function phaseName(c){
 if(c.state==='fan'||c.state==='lay')return flavours[c.produce[c.lead]].name
 return ''
}


// Transfer the contact patch on the simulation clock. An unattended
// dish can be explored before pickup even when the camera is elsewhere.
export function cookware(map){
 const {x,z,y}=passBell
 const counter=map.house.meal??=map.slab(x,z,.212,.212,base+y+.0001,base+y,'soup')
 counter.moving=true;counter.round=.106;counter.precise=true
 const pans=casseroles.map(site=>{
    const b=map.near(site.x,site.z).find(b=>b.casserole===site.i)
    b.heightAt=(x,z)=>{
       if(!b.on)return b.y0
       const w=Math.hypot(x-site.x,z-site.z)
       // The sauce is below the rim. The inner coil of the cooked
       // vegetables rises above it.
       const mound=b.full?.022*ease(.094,0,w):-.025*ease(.096,.064,w)
       return b.y0+.068+mound
    }
    return b
 })
 return (c,t)=>{
    const order=c.orders.counter
    counter.top=counter.y0+(order?isCrepe(order)?.058:isConfit(order)?.082:.089:.0001)
    for(const p of casseroles){
       const b=pans[p.i]
       b.on=onBurner(c,p,t);b.full=!!c.braisers[p.i].dish
       b.top=b.y0+(b.on?b.full?.089:.068:.0003)
    }
 }
}
