import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,BufferGeometry,Float32BufferAttribute,MeshStandardMaterial} from 'three'
import {refreshNormals} from '../src/paris/house/smoothing.js'
import {puffSheet} from '../src/paris/house/pate.js'
import {crepeShape} from '../src/paris/cuisine/crepeShape.js'
import {lining} from '../src/paris/cast/lining.js'

function check(g){
 const {position,normal}=g.attributes
 assert.equal(position.count,normal.count)
 const control=new BufferGeometry()
 control.setAttribute('position',position)
 if(g.index)control.setIndex(g.index)
 control.computeVertexNormals()
 const original=normal.array,expected=control.attributes.normal.array
 // Compare all bytes, including the signs of zero and the last mantissa bit.
 assert.ok(Buffer.from(original.buffer,original.byteOffset,original.byteLength)
    .equals(Buffer.from(expected.buffer,expected.byteOffset,expected.byteLength)))
 const version=normal.version
 refreshNormals(g)
 assert.equal(g.attributes.normal.array,original)
 assert.ok(normal.version>version)
}
test('The lining of the moving toque gives the reference normals at all opening angles',()=>{
 const hat=new Group(),cam=new PerspectiveCamera()
 const draw=lining(hat,new MeshStandardMaterial(),h=>[72+.07*h,2.14])
 for(let i=1;i<=22;i++){
    cam.position.set(520*Math.cos(i),371+294*Math.cos(i*1.201),520*Math.sin(i))
    draw(cam,i/22)
    check(hat.children[0].geometry)
 }
})
test('Pressing and releasing the dough keeps the normals of all 7,553 vertices',()=>{
 const {geometry:g,press}=puffSheet(.037,.016)
 assert.equal(g.attributes.position.count,7553)
 for(let i=0;i<21;i++){
    press(.146*Math.sin(i*.73),.39*Math.cos(i*.39))
    check(g)
 }
})
test('The wet batter, curled rim, airborne crêpe and both folds match Three.js shading',()=>{
 const {g,form}=crepeShape()
 for(const setup of [{fill:.074,flow:.93,sear:.022},{sear:.634},{rim:.997},
    {air:1,flip:.42},{flip:1,fold:.18},{flip:1,fold:.732},{flip:1,fold:1,droop:.57}]){
    form(setup)
    check(g)
 }
})
test('Non-indexed faces, unused points and collapsed edges keep their normal values',()=>{
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute([3,1,2,1,4,3,-7,3,0,4,3,6,2,3,1,2,3,1],3))
 refreshNormals(g);check(g)
 g.setIndex([0,1,2,1,4,4,2,2,5])
 refreshNormals(g);check(g)
})
