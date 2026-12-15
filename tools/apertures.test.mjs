import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Frustum,Matrix4,PerspectiveCamera,Quaternion,Sphere,Vector3} from 'three'
import {base,pass,west,east,depth,sky,walls,northGlass,southGlass} from '../src/paris/house/layout.js'
import {apertures} from '../src/paris/apertures.js'

const v=(x,y,z)=>new Vector3(x,base+y,z)
function frustum(eye,p){
 const camera=new PerspectiveCamera(74,1.56,.018,1462)
 camera.position.copy(eye)
 camera.lookAt(p)
 camera.updateMatrixWorld()
 return new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
}
function openings(room){
 const kitchen=room==='kitchen'
 const list=[v(pass,.941,1.191),v(pass,.547,-1.24)]
 if(kitchen)list.push(v(-3.76,sky,-2.33),v(0,.147,depth),v(2.66,sky,2.39))
 for(const side of [-1,1])for(const x of kitchen?(side>0?southGlass:northGlass):walls.filter((_,i)=>i%2)){
    for(const corner of [-1,1])for(const y of [.99,3.661]){
       list.push(v(x+1.032*corner,y,side*depth))
    }
 }
 return list
}
for(const room of ['kitchen','dining']){
 test(room+' keeps buildings and props just visible through the actual openings',()=>{
   const test=apertures()
   for(const x of room==='kitchen'?[-6.1,-.5,5.1]:[-25,-18,-10])for(const y of [.244,2.4])for(const z of [-5.7,0,5.7]){
      const eye=v(x,y,z)
      for(const p of openings(room)){
         const direct=frustum(eye,p)
         assert.ok(test.prepare(room,{direct},eye))
         for(const span of [.1,14,170]){
           const point=p.clone().addScaledVector(p.clone().sub(eye).normalize(),span)
           assert.ok(test.through(new Sphere(point,.019)),[room,x,y,z,p.toArray(),span].join(' '))
         }
      }
   }
 })
}
test('Architecture behind a closed wall is skipped, including between flanking windows',()=>{
 const test=apertures(),eye=v(2,1.56,-4)
 const direct=frustum(eye,v(east,1.56,-4))
 assert.ok(test.prepare('kitchen',{direct},eye))
 assert.equal(test.through(new Sphere(v(32,1.56,-4),1.04)),false)
 assert.equal(test.through(new Sphere(v(0,2,-18),36)),true)
})
test('The planar view uses the eye below the steel and clips rays to the countertop',()=>{
 const test=apertures(),eye=v(0,1.371,3.95),virtual=v(0,.449,3.95)
 const surface={position:v(0,.91,3.48),scale:new Vector3(4.54,1.44,1),quaternion:new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-Math.PI/2)}
 const reflection=frustum(virtual,v(1.54,2.877,-depth)),direct=frustum(eye,v(0,2,-depth))
 assert.ok(test.prepare('kitchen',{direct,reflection},eye,surface))
 const ray=(pt,n)=>new Sphere(virtual.clone().lerp(pt,n),.01)
 for(const x of [-1.99,0,1.99])for(const z of [2.97,3.85])assert.ok(test.onSurface(ray(v(x,.91,z),7)))
 assert.ok(!test.onSurface(ray(v(0,.91,8.1),3)))
 for(const p of northGlass)assert.ok(test.reflected(ray(v(p,2.87,-depth),4)))
 assert.ok(test.prepare('kitchen',{direct},eye))
 assert.ok(test.onSurface(ray(v(0,.91,8.1),3)))
})
test('Crossing thresholds or climbing above the ceiling disables portal clipping',()=>{
 const test=apertures(),eye=v(0,1,0),direct=frustum(eye,v(-1,1,0))
 for(const p of [v(pass,1,0),v(west,1,0),v(0,1,depth),v(0,sky+1,0),v(0,-1,0)]){
    assert.ok(!test.prepare('kitchen',{direct},p))
 }
 assert.ok(!test.prepare('',{direct},eye))
})
