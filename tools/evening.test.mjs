import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {tableside} from '../src/paris/house/reservations.js'
import {eveningWear,dressEvening} from '../src/paris/house/evening.js'
import {ensemble} from '../src/paris/house/haberdashery.js'
import {regular} from '../src/paris/cast/regulars.js'
const jackets=tableside.filter(seat=>seat.model==='man')
test('Each chair has its own evening fabrics, waiter uniforms stay separate',()=>{
 const dyes=tableside.map(({id})=>{
    const dress=ensemble(id)
    assert.ok(dress.style>0)
    assert.ok(Number.isInteger(dress.colour)&&dress.colour>0)
    return [dress.style,dress.colour,dress.pattern,regular(id).coat].join('/')
 })
 assert.equal(new Set(dyes).size,tableside.length)
 for(const id of ['charles','businessman'])assert.equal(ensemble(id).style,0)
 assert.equal(jackets.length,5)
 const guests=jackets.filter(seat=>seat.service).map(s=>eveningWear(s.id).style)
 assert.deepEqual(guests,['stock','bow','ascot'])
})
test('The waistcoat and lapels share the seated skeleton and remain visible when body resolution changes',()=>{
 const bones=['Spine','Spine01','Spine02','LeftShoulder','RightShoulder'].map(name=>Object.assign(new T.Bone(),{name}))
 const m={light:x=>x}
 for(const {id} of jackets){
    const root=new T.Group(),body=new T.SkinnedMesh(new T.BufferGeometry())
    root.add(body);root.add(...bones)
    body.bind(new T.Skeleton(bones))
    const jacket=dressEvening(m,id,[body])
    assert.equal(jacket.skeleton,body.skeleton)
    assert.ok(jacket.bindMatrix.equals(body.bindMatrix))
    assert.equal(jacket.parent,body.parent)
    const g=jacket.geometry,a=g.attributes
    for(const attr of Object.values(a))assert.ok(attr.array.every(Number.isFinite),attr.name)
    assert.ok(g.index.count/3<22000)
    for(let i=0;i<a.position.count;i++){
       let sum=0
       for(let j=0;j<4;j++){
          assert.ok(a.skinIndex.getComponent(i,j)<bones.length)
          const value=a.skinWeight.getComponent(i,j)
          assert.ok(value>=0);sum+=value
       }
       assert.ok(Math.abs(1-sum)<.000001)
    }
    body.visible=false
    assert.equal(jacket.visible,true)
    const before=jacket.getVertexPosition(0,new T.Vector3())
    bones[0].rotation.z=.113
    root.updateMatrixWorld(true)
    const pt=jacket.getVertexPosition(0,new T.Vector3())
    assert.ok(pt.distanceTo(before)>.017)
    bones[0].rotation.z=0
    root.updateMatrixWorld(true)
 }
})
