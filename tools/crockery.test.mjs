import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Box3} from 'three'
import {guideLink,guideDirection,routing} from '../src/hero/tail-contact.js'
import {createMap,windowSide} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {plateStride} from '../src/paris/house/steps.js'
import {pastry} from '../src/paris/house/croissant.js'
import {well,reducers} from '../src/paris/house/trolley.js'
import {ledge,windowProps} from '../src/paris/house/mise.js'
const map=createMap()
test('The feet descend both steps of the window platter in one continuous gait',()=>{
 for(const hz of [24,30,45,48,60,72,75,90,100,120,144])for(const action of [{},{walk:true},{sprint:true}]){
    const r=new Explorer(map);r.reset(windowSide)
    let prev=windowSide.y,peak=prev
    for(let i=0;i<2*hz&&r.pos.x< -5.43;i++){
       r.step(1/hz,{z:1,...action})
       assert.ok(r.ground,'lost contact at '+r.pos.x+' on '+hz+' Hz')
       const path=plateStride(r,r.facing,()=>0)
       if(path){
          assert.ok(Math.abs(path.height-prev)*hz<1.41,'abrupt change in body height')
          peak=Math.max(peak,path.height)
          prev=path.height
       }
    }
    assert.ok(r.pos.x>=-5.43&&peak-windowSide.y>.006)
 }
})
test('A near head-on approach does not change the chosen route around a plate',()=>{
 const route=routing(),b={x:0,z:0,round:.129,y0:0,top:.12},root=new Vector3(0,.05,.201)
 const walls=[b],p={yaw:Math.PI+.003,stand:0,crockery:walls}
 for(let i=0;i<201;i++){
    const angle=.37*Math.sin(i*.073)
    p.yaw=Math.PI+angle
    const state=route(p,root,false)
    assert.equal(state[0].side,1)
    const point=new Vector3(0,.026,.139)
    const v=new Vector3(Math.sin(p.yaw),-.1,Math.cos(p.yaw)).normalize()
    guideDirection(state,point,v,.34)
    assert.ok(v.x<-.851)
    const next=v.clone().multiplyScalar(.00764).add(point)
    guideLink(state,point,next,.005)
    assert.ok(Math.hypot(next.x,next.z)>=b.round+.005)
    assert.ok(Math.abs(next.distanceTo(point)-.00764)<1e-10)
 }
 assert.equal(route({...p,crockery:null},root,false),null)
 assert.equal(route({...p,yaw:Math.PI-.2},root,false)[0].side,-1)
})
test('A link descending onto the top plate clears it without changing length',()=>{
 const b={x:0,z:0,round:.12,y0:.739,top:.812}
 const a=new Vector3(.03,.819,.048),q=new Vector3(.033,.813,.052)
 const length=a.distanceTo(q)
 guideLink([{b,side:1}],a,q,.003)
 assert.ok(q.y>=b.top+.003)
 assert.ok(Math.abs(q.distanceTo(a)-length)<1e-10)
})
test('The pastry base rests on the saucer and both saucepans clear the shelf',()=>{
 const roll=pastry()
 const box=new Box3().setFromBufferAttribute(roll.attributes.position)
 assert.equal(box.min.y,0)
 const pieces=[]
 windowProps(new Proxy({},{get:(_,name)=>(...args)=>pieces.push({name,args})}))
 const serving=pieces.find(p=>p.name==='plate'&&p.args[1]===ledge)
 const [x,h,z,r,n]=serving.args
 const rolls=pieces.filter(p=>p.name==='crescent'&&Math.abs(p.args[0]-x)<.03)
 assert.equal(rolls.length,2)
 for(const {args:[X,y,Z,angle,s]} of rolls){
    assert.ok(Math.abs(y-h-r*(.056+.061*(n-1)))<1e-7)
    const p=roll.attributes.position
    for(let i=0;i<p.count;i++){
       const u=.091*s*p.getX(i),v=.086*s*p.getZ(i)
       const dx=X-x+u*Math.cos(angle)+v*Math.sin(angle)
       const dz=Z-z-u*Math.sin(angle)+v*Math.cos(angle)
       assert.ok(Math.hypot(dx,dz)<r)
    }
 }
 for(const q of reducers){
    assert.ok(q.z-q.r> -6.433)
    assert.ok(Math.abs(q.x-well.x)+1.37*q.r<well.w*.5)
    assert.ok(Math.abs(q.z-well.z)+1.37*q.r<well.d*.5)
 }
})

