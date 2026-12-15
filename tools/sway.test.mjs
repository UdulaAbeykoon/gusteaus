import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {hairMotion,comb} from '../src/paris/cast/sway.js'

function turn(fps,bob=true){
 const state=hairMotion(bob),g=new Group()
 g.scale.setScalar(.001)
 let previous,peak=0,tip
 for(let f=0;f<=2*fps;f++){
    const t=f/fps,p=Math.min(t*2,1),v=p*p*(3-2*p)
    g.position.set(-.143*v,1.43,.062*v)
    g.rotation.set(.49+.23*v,.34-.73*v,.03*v)
    state.step(g,t)
    for(const x of state.pair.value){
       assert.ok(x.length()<(bob?22.601:5.811))
       peak=Math.max(peak,x.length())
    }
    if(f===fps/2)tip=state.pair.value[1].clone()
    if(f===fps*1.5)previous=state.pair.value[1].clone()
 }
 assert.ok(peak>1)
 assert.ok(state.pair.value[1].distanceTo(previous)<.05)
 return {state,g,tip}
}
test('At different frame rates a turn has a consistent follow-through and settles under gravity',()=>{
 for(const bob of [false,true]){
    const ref=turn(240,bob)
    for(const rate of [24,30,60,90,120,144]){
       const r=turn(rate,bob)
       assert.ok(r.tip.distanceTo(ref.tip)<.47)
       const tip=r.state.pair.value[1]
       assert.ok(tip.distanceTo(ref.state.pair.value[1])<.001)
    }
 }
})
test('A pause or warp cannot kick hair outward or store a previous movement',()=>{
 const {state,g}=turn(60)
 const rest=state.pair.value[1].clone()
 for(const [t,x] of [[2,0],[2.016,195],[2.031,195],[9,-2],[.04,7]]){
    g.position.x=x
    state.step(g,t)
    assert.ok(state.pair.value[1].distanceTo(rest)<.001)
 }
})
test('The hair guides have even sampling while preserving both endpoints',()=>{
 const guide=[[0,0,0,.1],[0,10,1,5],[2,27,-7,4],[11,87,0,1]]
 const points=comb(guide)
 const lengths=points.slice(1).map((b,i)=>Math.hypot(...b.slice(0,3).map((x,k)=>x-points[i][k])))
 assert.ok(Math.max(...lengths)<Math.min(...lengths)*1.031)
 for(const i of [0,-1])assert.deepEqual(points.at(i).slice(0,4),guide.at(i))
})
