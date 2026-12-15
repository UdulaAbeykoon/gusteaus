import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Group,InstancedMesh,Color,Matrix4,MeshStandardMaterial,SphereGeometry,PerspectiveCamera,DirectionalLight} from 'three'
import {base} from '../src/paris/house/layout.js'
import {visibility} from '../src/paris/visibility.js'

// The source colours are tags. They must stay with their models after
// a roll across the counter and when the visible row count shrinks.
function bench(pos,cast=false){
 const room=new Scene(),k=new Group(),cam=new PerspectiveCamera(32,1,.009,400)
 k.name='Cuisine';k.position.y=base;room.add(k)
 const mesh=new InstancedMesh(new SphereGeometry(.091,56,47),new MeshStandardMaterial(),pos.length)
 mesh.userData.architecture=true
 mesh.userData.props=new Set(pos.map((_,i)=>i))
 mesh.castShadow=cast
 k.add(mesh)
 for(const [i,[x,y,z]] of pos.entries()){
    mesh.setMatrixAt(i,new Matrix4().makeTranslation(x,y,z))
    mesh.setColorAt(i,new Color(i+1,0,0))
 }
 mesh.computeBoundingSphere()
 const sun=new DirectionalLight()
 const {camera}=sun.shadow
 Object.assign(camera,{left:-.35,right:.35,top:.35,bottom:-.35,near:.1,far:9})
 camera.updateProjectionMatrix()
 sun.position.set(3,base+4,0)
 sun.target.position.set(3,base+1,0)
 room.add(sun,sun.target)
 const cull=visibility(room,cam,sun)
 const read=()=>{
    const rows=[]
    for(let i=0;i<mesh.count;i++){
       const col=new Color(),m=new Matrix4()
       mesh.getMatrixAt(i,m)
       mesh.getColorAt(i,col)
       rows.push([col.r,m.elements[12]])
    }
    return rows
 }
 const draw=(eye,at,pane=null,probe=false)=>{
    cam.position.set(eye[0],base+eye[1],eye[2])
    cam.lookAt(at[0],base+at[1],at[2])
    cam.updateMatrixWorld()
    cull(cam.position,'kitchen',probe,pane)
    const packed=read()
    const view=c=>{
       mesh.onBeforeRender(null,room,c)
       const ids=read().map(row=>row[0])
       mesh.onAfterRender(null,room,c)
       return ids
    }
    const direct=view(cam)
    const image=mesh.layers.mask&1&&pane?view({}):[]
    let depth=[]
    if(mesh.castShadow){
       mesh.onBeforeShadow()
       depth=read().map(row=>row[0])
       mesh.onAfterShadow()
    }
    assert.deepEqual(packed,read())
    return {packed,direct,image,depth}
 }
 return {draw,move:(i,x,y,z)=>mesh.userData.movePart(i,new Matrix4().makeTranslation(x,y,z))}
}

test('Three baskets stay independent when moving, looking away and baking the full room',()=>{
 const {draw,move}=bench([[-4,1,0],[0,1,0],[4,1,0]])
 const look=(x,probe=false)=>draw([x,1,2],[x,1,0],null,probe)
 assert.deepEqual(look(0).packed,[[2,0]])
 assert.deepEqual(look(-4).packed,[[1,-4]])
 move(2,0,1,-.3)
 assert.deepEqual(look(0).packed,[[2,0],[3,0]])
 move(1,1,2,0)
 assert.deepEqual(look(0).packed,[[3,0]])
 assert.deepEqual(look(0,true).packed,[[1,-4],[2,1],[3,0]])
 assert.deepEqual(look(4).packed,[])
 move(0,4,1,0)
 assert.deepEqual(look(4).packed,[[1,4]])
})
test('A basket only in the shadow map survives after the last visible row',()=>{
 const {draw}=bench([[0,1,0],[3,1,0],[6,1,0]],true)
 const s=draw([0,1,2],[0,1,0])
 assert.deepEqual(s.packed,[[1,0],[2,3]])
 assert.ok(s.depth.includes(2))
 assert.deepEqual(s.direct,[1])
})
test('A high vessel seen only below the reflected horizon stays in the mirror',()=>{
 const glass=new Group()
 glass.position.set(0,base+.9,1)
 glass.rotation.x=-Math.PI*.5
 glass.scale.set(4,3.7,1)
 const {draw}=bench([[0,1.1,1],[0,2.5,-.5],[5,2.5,-.5]])
 const look=pane=>draw([0,1.6,2.5],[0,.9,1.5],pane)
 const a=look(null),b=look(glass)
 assert.ok(!a.direct.includes(2))
 assert.ok(b.image.includes(2))
 assert.ok(!b.direct.includes(2))
 assert.ok(!b.image.includes(3))
 assert.deepEqual(look(null).packed,a.packed)
})
test('A long worktop retains the nearby vessel as it travels between the original clusters',()=>{
 const {draw,move}=bench(Array.from({length:12},(_,i)=>[i*.0625-5,1,-1]))
 for(let i=0;i<12;i++){
    move(i,0,1,0)
    const pick=draw([0,1,1],[0,1,0])
    assert.deepEqual(pick.packed,[[i+1,0]])
    move(i,i*.0625-5,1,-1)
 }
})
