import assert from 'node:assert/strict'
import test from 'node:test'
import {stationCamera} from '../src/paris/compose.js'
const eps=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} differs from ${b}`)
test('Free look preserves aim, focus and subject size across the station lens change',()=>{
 for(const portrait of [0,.58,1])for(const opening of [true,false]){
   for(const t of [.12,.39,.87,1])for(const bend of [0,.51,1]){
     const compose=stationCamera(),wide=1-portrait,fov=51.66+7.22*portrait
     const r={yaw:opening?.044:Math.PI*.5,pitch:.037,zoom:1,manual:0,opening:opening?t:0,atWindow:opening?0:t}
     const update=hard=>compose(r,r.opening,r.atWindow,bend,portrait,wide,fov,1/60,hard)
     const frames=update(true)
     const yaw=r.yaw+frames.angle,pitch=r.pitch+frames.tilt
     const half=a=>r.zoom*a.boom*Math.tan((fov+a.extra)*Math.PI/360)
     const width=half(frames)
     r.manual=3;r.yaw+=.012;r.pitch-=.004
     const hand=update(false)
     eps(r.yaw,yaw+.012);eps(r.pitch,pitch-.004)
     eps(frames.x,hand.x);eps(frames.z,hand.z);eps(frames.focus,hand.focus)
     eps(frames.y,hand.y+(r.zoom-1)*.077)
     eps(width,half(hand));eps(frames.extra,hand.extra)
     let end
     for(let i=0;i<32;i++){end=update(false);eps(width,half(end))}
     eps(end.extra,0);eps(end.boom,1);eps(end.x,0);eps(end.z,0);eps(end.focus,1)
   }
 }
})
test('The trajectory from the saucers hands off projection, distance and orbit together',()=>{
 for(const tall of [0,.4,1])for(const pose of [{},{fromCart:true,fallTime:.17},{fromCart:true,fallTime:.35},{onPass:true}])for(const counter of [0,.37,.79]){
    const compose=stationCamera(),fov=51.66+7.22*tall
    const r={yaw:.104,pitch:.006,zoom:1,manual:0,trolleyView:1,pos:{z:-5.982},stand:.746,atWindow:counter,...pose}
    const update=hard=>compose(r,0,r.atWindow,.873,tall,1-tall,fov,1/60,hard)
    const original=update(true),yaw=r.yaw+original.angle,pitch=r.pitch+original.tilt
    const span=a=>r.zoom*a.boom*Math.tan((fov+a.extra)*Math.PI/360),size=span(original)
    r.yaw-=.004;r.pitch+=.008;r.manual=3
    const drag=update(false)
    eps(yaw-.004,r.yaw);eps(pitch+.008,r.pitch)
    for(const key of ['shiftX','shiftY','x','z','focus','extra'])eps(original[key],drag[key])
    eps(original.y,drag.y+(r.zoom-1)*.077);eps(size,span(drag))
    let end
    for(let i=0;i<36;i++){end=update(false);eps(size,span(end))}
    eps(end.shiftX,0);eps(end.shiftY,0);eps(end.focus,1);eps(end.boom,1);eps(end.extra,0)
 }
})

test('A fresh spawn clears the previous bite before manual look is applied',()=>{
 const compose=stationCamera((aim,r)=>{
   if(!r.tasting)return
   aim.angle=.47;aim.tilt=.22;aim.boom=.68;aim.extra=-4
   return 'taste'
 })
 const r={tasting:true,pos:{},yaw:.1,pitch:.2,manual:0,zoom:1}
 const frame=()=>compose(r,0,0,0,0,1,52,1/60,false)
 frame()
 Object.assign(r,{tasting:false,pos:{},manual:3})
 const view=frame()
 assert.deepEqual([r.yaw,r.pitch,r.zoom],[.1,.2,1])
 assert.deepEqual([view.angle,view.tilt,view.boom,view.extra],[0,0,1,0])
})
