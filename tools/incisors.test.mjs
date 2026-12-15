import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Matrix4,SphereGeometry,BoxGeometry,Mesh,Group,InstancedMesh,MeshStandardMaterial} from 'three'
import {contactSurface,carveBite} from '../src/paris/cuisine/incisors.js'
import {tastedFood} from '../src/paris/cuisine/refreshment.js'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {base} from '../src/paris/house/layout.js'

const v=(...a)=>new Vector3(...a)
const map=createMap(),r=new Explorer(map),h=r.interaction,d=h.dynamics
const tick=(n,input={})=>{for(let i=0;i<n;i++)r.step(1/60,input)}
const loose=Array.from(d.items.values()).find(item=>item.spec.x===.532)
const key=loose.spec.key
function kitchen(){
 r.warp('kitchen')
 r.reset({x:.533,y:base+.91,z:3.809,yaw:0,pitch:.344,facing:0},true)
 tick(22)
}
test('Biting and pushing select the same tomato. A cancelled taste leaves the skin intact',()=>{
 kitchen()
 assert.equal(h.prompt?.extra?.sourceKey,key)
 assert.ok(h.use(r,true))
 tick(19);tick(14,{x:1})
 assert.equal(d.tasted.size,0)
 kitchen()
 assert.ok(h.use(r,true));tick(24)
 assert.equal(d.tasted.size,0)
 tick(1)
 assert.equal(d.tasted.size,1)
 const mark=d.tasted.get(key)
 assert.ok(mark.direction.z>.5)
 assert.ok(Math.abs(mark.direction.length()-1)<1e-7)
 tick(101)
 assert.ok(h.use(r));tick(116)
 assert.ok(loose.changed)
 assert.equal(d.tasted.get(key),mark)
 assert.ok(v().copy(d.transform(loose,mark.p.x,mark.p.y,mark.p.z)).distanceTo(mark.p)>.045)
 r.warp('kitchen')
 assert.equal(d.tasted.size,0)
})
test('The mark is stored in the fruit’s frame, including when the first bite follows a tumble',()=>{
 kitchen();d.init()
 const p=v(.563,.977,3.627),target=v(-1.34,.264,-6.17)
 const {body,origin}=loose
 body.quaternion.setFromEuler(.347,1.196,.943)
 body.position.copy(target);loose.changed=true
 const location=d.transform(loose,p.x,p.y,p.z)
 d.bite({...location,sourceKey:key},target)
 const mark=d.tasted.get(key)
 assert.ok(v().copy(mark.p).distanceTo(p)<1e-8)
 assert.ok(v().copy(mark.up).applyQuaternion(body.quaternion).distanceTo(v(0,1,0))<1e-8)
 assert.ok(origin.distanceTo(body.position)>1)
 r.warp('kitchen')
})
test('A hollow is cut into closed fruit and flat cheese surfaces without changing the batched original',()=>{
 for(const [i,g] of [new SphereGeometry(1,32,21),new BoxGeometry()].entries()){
    const orig=g.attributes.position.array.slice()
    const scale=i?.074:.042
    const start=new Matrix4().makeScale(scale,scale*.86,scale).setPosition(-.39,.953,3.47)
    const part={mesh:new Mesh(g),start}
    for(let j=0;j<11;j++){
       const direction=v(Math.sin(j),.433,Math.cos(j)).normalize()
       const seed=v().setFromMatrixPosition(start).addScaledVector(direction,.032)
       const touch=contactSurface(i?'cheese':'tomato',[part],{direction,up:v(0,1,0),p:seed})
       const {skin,pulp}=carveBite(touch)
       for(const b of [skin,pulp]){
          assert.ok(b.index.count>48)
          assert.ok(b.index.count<144000)
          for(const a of Object.values(b.attributes))assert.ok(a.array.every(Number.isFinite))
          assert.ok(b.index.array.every(k=>k<b.attributes.position.count))
       }
       const p=pulp.attributes.position,n=pulp.attributes.normal,grain=pulp.attributes.crumb
       let bound=0,deep=0
       for(let i=0;i<p.count;i++){
          const x=v().fromBufferAttribute(p,i)
          const y=v().fromBufferAttribute(n,i)
          assert.ok(Math.abs(y.length()-1)<.0001)
          if(grain.getX(i)<1e-7)bound++
          deep=Math.max(deep,-x.sub(touch.point).dot(touch.n))
       }
       assert.ok(deep>.007&&deep<.014)
       assert.ok(bound>=12)
    }
    assert.deepEqual(g.attributes.position.array,orig)
 }
})
test('An untouched batch is re-used after reset and the cut surfaces are released',()=>{
 const mat=new MeshStandardMaterial(),mesh=new InstancedMesh(new SphereGeometry(1,20,16),mat,1)
 const start=new Matrix4().makeScale(.038,.036,.038)
 mesh.setMatrixAt(0,start);mesh.setColorAt(0,mat.color)
 const p={mesh,id:0,start,material:mat}
 const pieces=new Map([[key,{kind:'tomato',list:[p],free:true}]])
 const group=new Group(),changes=new Map()
 const update=tastedFood({group,m:{light:m=>m},pieces},(part,delta)=>mesh.setMatrixAt(0,delta.clone().multiply(start)),changes)
 const mark={p:v(0,.028,.011),direction:v(0,.6,.8),up:v(0,1,0)}
 const sampled={tasted:new Map([[key,mark]])}
 update(sampled);update(sampled)
 assert.equal(group.children.length,1)
 assert.equal(changes.get(key),-1)
 let disposed=0
 for(const c of group.children[0].children)c.geometry.addEventListener('dispose',()=>disposed++)
 update({tasted:new Map()})
 assert.equal(disposed,2)
 assert.equal(p.replacement,null)
 assert.equal(group.children.length,0)
 assert.ok(Math.abs(mesh.instanceMatrix.array[0]-.038)<1e-7)
})
