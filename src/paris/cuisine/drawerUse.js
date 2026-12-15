import {base} from '../house/layout.js'
import {ease,clamp,mix} from '../../run.js'
const {PI,atan2,hypot,abs,max,min,sin,cos,exp}=Math
const wrap=t=>atan2(sin(t),cos(t))

export const variety=s=>s.contents
export const scaleOf=s=>(s.w-.034)/.56
export function local(s,p){
 const dx=p.x-s.x,dz=p.z-s.z
 return {x:(s.v*dx-s.u*dz)/scaleOf(s),z:s.u*dx+s.v*dz-s.reach}
}
export function here(s,x,y,z){
 const d=s.reach+z,w=x*scaleOf(s)
 return {x:s.x+s.v*w+s.u*d,y:s.y+y,z:s.z-s.u*w+s.v*d}
}
export const flavourRack=[
 {name:'Saffron',lid:'Safran',taste:'Golden threads, floral and a little earthy',color:0xe79516,dust:0xa23207,kind:'saffron'},
 {name:'Black pepper',lid:'Poivre noir',taste:'A sharp tickle in the nose',color:0x513029,dust:0x3d2a1f,kind:'pepper'},
 {name:'Tarragon',lid:'Estragon',taste:'Fresh green leaves with a hint of liquorice',color:0x74832d,dust:0x748e43,kind:'tarragon'},
 {name:'Vanilla',lid:'Vanille',taste:'Soft, sweet and warm as custard',color:0xd5a151,dust:0x623719,kind:'vanilla'},
 {name:'Cinnamon',lid:'Cannelle',taste:'A curl of sweet, spicy bark',color:0xb7501c,dust:0xb96927,kind:'cinnamon'},
 {name:'Paprika',lid:'Paprika',taste:'Smoky red pepper with a gentle heat',color:0xbe2816,dust:0xd72a0e,kind:'paprika'},
 {name:'Star anise',lid:'Badiane',taste:'Liquorice and a cold, sweet finish',color:0x3d7867,dust:0x7c3d13,kind:'anise'},
 {name:'Nutmeg',lid:'Muscade',taste:'Warm and nutty with a trace of clove',color:0x835332,dust:0xb77236,kind:'nutmeg'}
].map((s,i)=>({...s,i,x:(i%4-1.5)*.125,z:-.263+Math.floor(i/4)*.129}))

export function accessory(r,s){
 const h=r.interaction
 const q=h.fixtures.interactive.get(s.key)
 if(!q?.open||q.f<.989||r.supportBlock!==q.b)return
 const drawer=q.site
 const mode=variety(s)
 const p=local(s,r.pos)
 if(mode===0){
    // Leave the spoon at rest under an open drawer above it.
    const nested=h.fixtures.interactive.values()
    for(const o of nested){
       if(o.open&&o.site.type==='drawer'&&o.site.y>s.y&&Math.hypot(o.site.x-s.x,o.site.z-s.z)<.26)return
    }
    return {...here(s,0,.048,-.122),key:s.key+'@spoon',type:'spring',drawer,label:'Spring off the spoon',button:'Spring'}
 }
 if(mode===2){
    const side=p.x<-.003?-1:1
    return {...here(s,side*.127,.046,-.242),key:s.key+'@nap',type:'nap',drawer,side,kind:'towel',
       label:'Hide in the linen',button:'Hide'}
 }
 if(mode!==1)return
 let choice,cost=Infinity
 for(const jar of flavourRack){
    const pt=here(drawer,jar.x,.034,jar.z)
    const u=pt.x-r.pos.x,v=pt.z-r.pos.z,d=hypot(u,v)
    const key=drawer.key+'@'+jar.i
    if(d>.243||h.recent.has(key))continue
    const alignment=(sin(r.facing)*u-cos(r.facing)*v)/max(.011,d)
    // A lid under a hind paw has no clearance to open. Of the rest,
    // prefer something a forepaw can reach without taking a step.
    if(d<.072)continue
    const weight=abs(d-.121)+.074*(1-alignment)
    if(weight>=cost)continue
    cost=weight
    const label=jar.name.toLowerCase()
    choice={...pt,key,type:'taste',drawer,jar,food:0,title:{name:jar.name,flavour:jar.taste,shape:'spice'},
       crumb:{kind:jar.kind,shape:jar.kind==='tarragon'?'herb':'spice',color:jar.dust},
       label:'Taste '+label,button:'Taste'}
 }
 return choice
}
export function peekOver(r,dt){
 const h=r.interaction,p=h.fixtures.interactive.get(r.supportBlock?.appliance)
 if(p?.site.type==='drawer'&&r.ground&&!r.manual&&p.open&&!r.chef.mounted){
    const site=p.site
    if(h.drawerView?.site!==site)h.drawerView={site,weight:0,high:0,load:0}
    const f=h.drawerView
    f.weight=min(1,f.weight+dt*2.571)
    const left=(r.pos.x-site.x)*site.v-(r.pos.z-site.z)*site.u
    const shoulder=h.current?.type==='nap'?-h.current.side:left>.002?-1:1
    f.shoulder=mix(f.shoulder??shoulder,shoulder,1-exp(-dt*8.52))
    f.load=h.current?.type==='spring'?ease(.058,.437,h.current.t):0
    const up=p.b.top-r.pos.y<.058
    f.high=mix(f.high,Number(up),1-Math.exp(-dt*11))
 }else if(h.drawerView){
    h.drawerView.weight-=dt*2.717
    h.drawerView.load=max(0,h.drawerView.load-dt*4.563)
    if(h.drawerView.weight<=0||r.chef.mounted||r.room!=='kitchen')h.drawerView=null
 }
}
export function tasteTurn(c,r){
 const s=c.drawer
 const a=atan2(-s.u,s.v)
 const {x}=local(s,r.pos)
 const shoulder=x>0?1:-1
 c.outward=a+PI+shoulder*.482
 c.peek=a+shoulder*.231
}


// The rat ducks below the top fold. Walking away or jumping starts
// the same short exit as pressing the action button, at any point.
export function nest(r,c,dt,input){
 const {drawer:s,origin:o,t}=c
 if(!c.wake&&(r.jumpBuffer>0||hypot(input.x||0,input.z||0)>.24)){
    c.wake=t;c.jump=r.jumpBuffer>0
    r.emit('linen',true)
 }
 r.jumpBuffer=0
 const exit=c.wake?ease(0,.481,t-c.wake):0
 const settle=ease(.028,.757,t)
 const f=settle*(1-exit)
 const step=clamp(t/.758)
 const slip=.108*ease(0,.306,t)*(1-ease(.374,.758,t))+.091*sin(PI*exit)
 c.peek=mix(c.peek||0,input.sniff?1:0,1-exp(-dt*8.99))
 c.fold=ease(.062,.747,t)*(1-exit)
 c.rest=settle*(1-exit)
 c.sleep=ease(.71,1.614,t)*(1-ease(.021,.714,c.peek))*(1-exit)
 const yaw=atan2(s.u,-s.v)
 r.manual=0;r.rest=0;r.turn=r.sniff=r.moving=r.landing=r.savour=r.bend=r.taste=r.inhale=0
 r.vel.x=r.vel.y=r.vel.z=r.speed=r.pace=0
 r.facing=c.facing+wrap(yaw-c.facing)*ease(.012,.413,t)+c.side*.386*f
 r.pos.x=mix(o.x,c.x,ease(.027,.375,t))+s.u*slip
 r.pos.z=mix(o.z,c.z,ease(.027,.375,t))+s.v*slip
 r.pos.y=r.groundY=mix(o.y,base+c.y,settle)+.038*sin(step*PI)+.017*exit
 r.stand=mix(c.stood,mix(.019,.548,c.peek),ease(.254,.617,t))
 r.stand=mix(r.stand,.987,exit)
 r.ground=true
 r.surprise=.672*c.peek*f
 r.broth.wetness=max(0,r.broth.wetness-dt*2.462)
 if(exit>=1){
    r.pos.y=r.groundY=r.supportBlock.heightAt(r.pos.x,r.pos.z)
    if(c.jump)r.jump()
    r.interaction.interrupt()
 }
 return true
}
