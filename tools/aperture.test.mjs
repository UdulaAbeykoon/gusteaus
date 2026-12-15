import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {opening,aimWindow} from '../src/paris/aperture.js'
const {width:w,height:h,center:y}=opening
test('Window projections stay registered through climbs, orbits and distant views',()=>{
 const camera=new PerspectiveCamera()
 for(const x of [-6,-1.35,-.181,0,.759,8])for(const k of [.04,.8,1.38,3,7.1]){
   for(const z of [.008,.077,.648,1.6,4.11,17.85,93.]){
     const eye=new Vector3(x,k,z)
     aimWindow(camera,eye)
     for(const s of [-1,-.571,0,.831,1])for(const t of [-1,.63,1]){
        const point=new Vector3(s*w*.5,y+t*h*.5,0)
        const pixel=point.clone().project(camera)
        assert.ok(Math.hypot(pixel.x-s,pixel.y-t)<1e-8)
        const ray=point.sub(eye)
        const wall=eye.clone().addScaledVector(ray,1+2.35/z).project(camera)
        assert.ok(Math.hypot(wall.x-s,wall.y-t)<1e-8)
        assert.ok(wall.z<1&&wall.z>pixel.z)
     }
   }
 }
})
