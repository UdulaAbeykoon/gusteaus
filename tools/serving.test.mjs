import assert from 'node:assert/strict'
import test from 'node:test'
import {tastedPlates,onServing} from '../src/paris/cuisine/plateBites.js'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {roundSlice} from '../src/paris/house/cuts.js'
import {fan} from '../src/paris/house/plating.js'
const layers=Array.from({length:8},()=>[])
for(const [i,p] of fan().entries()){
 const {surf,shell}=roundSlice(p)
 for(const [j,g] of [surf,shell].entries()){
   g.userData.id=i; layers[4*j+p.id].push(g)
 }
}
const meshes=layers.map(list=>{
 const part=new T.Mesh(mergeGeometries(list),new T.MeshBasicMaterial())
 let offset=0
 part.userData.sections=list.map(g=>{
    const count=g.attributes.position.count
    const {X,Z,w}=fan()[g.userData.id]
    const m={id:g.userData.id,count,offset,X,Z,w}
    offset+=count;return m
 })
 return part
})
const ray=new T.Raycaster()
const centre=i=>{const {X,Z,y}=fan()[i%28];return new T.Vector3(X,y(X,Z),Z)}
const origins=[new T.Vector3(.3,7.2,5),new T.Vector3(.6,2.01,7.1),new T.Vector3(.5,9,.05)]

const main=new T.Group(),north=new T.Group()
main.add(...meshes)
for(const obj of meshes)north.add(obj.clone())
main.position.set(.106,.914,3.687)
north.position.set(-5.748,.94,-5.994)
main.scale.setScalar(.092);north.scale.setScalar(.1165)
main.rotation.y=.173;north.rotation.y=.011
for(const plate of [main,north])plate.updateMatrixWorld()
const change=tastedPlates(main,north)
function check(plate,i,eye){
 const matrix=plate.matrixWorld
 ray.ray.origin.copy(eye).applyMatrix4(matrix)
 ray.ray.direction.copy(centre(i)).applyMatrix4(matrix).sub(ray.ray.origin).normalize()
 const reference=ray.intersectObjects(plate.children,false)[0]
 const best=onServing(ray,plate.children)
 if(!reference){assert.equal(best,null);return}
 const a=reference.face.a
 const expected=reference.object.userData.sections.find(m=>a>=m.offset&&a<m.offset+m.count)
 assert.equal(best.index,expected.id)
 assert.ok(Math.abs(best.distance-reference.distance)<.000001)
 return best.index
}
test('Direct hits match the foremost skin or cut surface from three viewing angles',()=>{
 for(const eye of origins)for(let i=0;i<28;i++)check(main,i,eye)
})
test('Removing whole rounds and biting through the skin invalidates only its own batch',()=>{
 const order=[19,27,24,23]
 const eye=origins[2]
 const saved=order.map(i=>check(north,i,eye))
 change(order.map(index=>({index,side:'main',key:'main-'+index,removed:true})))
 for(const i of order)assert.ok(!order.includes(check(main,i,eye)))
 assert.deepEqual(order.map(i=>check(north,i,eye)),saved)
 change([{index:27,side:'main',key:'main-27',angle:1.318}])
 for(const i of order)assert.equal(check(main,i,eye),saved[order.indexOf(i)])
 change([])
})
