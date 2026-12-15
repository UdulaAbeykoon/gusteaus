import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,BufferGeometry,Float32BufferAttribute,Group,Mesh,Vector3} from 'three'
import {cordRadius,gripWidth,offset,reach} from '../src/paris/trapeze.js'
import {makeRat,pose} from './avatar-lab.mjs'
import {plateSurface} from '../src/paris/house/courses.js'
const rat=await makeRat()
const get=n=>rat.root.getObjectByName(n)

test('Four front digits and five rear toes each share a closed paw and a flexible nail bed',()=>{
  for(const s of ['L','R'])for(const tag of ['Front','Back']){
    const palm=get(tag+'Paw'+s),mesh=get('Pad'+tag+s)
    const fore=tag==='Front',count=fore?4:5
    const fingers=palm.children.filter(o=>o.userData.span)
    assert.equal(fingers.length,count)
    for(const f of fingers){
       assert.ok(f.children[0].name.startsWith(tag+'Tip'))
       assert.ok(f.children[0].children[0].name.startsWith('Nail'))
    }
    const g=mesh.geometry,ix=g.index.array
    const uses=new Map()
    for(let i=0;i<ix.length;i+=3){
       for(let j=0;j<3;j++){
          const a=ix[i+j],b=ix[i+(j+1)%3]
          const code=Math.min(a,b)*65536+Math.max(a,b)
          uses.set(code,1+(uses.get(code)||0))
       }
    }
    assert.equal(g.attributes.position.count-uses.size+ix.length/3,2,mesh.name+' webbing')
    assert.ok(Array.from(uses.values()).every(n=>n===2),mesh.name+' must have two faces at each edge')
    const len=new Box3().setFromBufferAttribute(g.attributes.position).getSize(new Vector3()).z*.125
    assert.ok(fore?len>.017&&len<.023:len>.032&&len<.038)
  }
})

test('Digits flex in two places, return to the same footprint and carry the nail along',()=>{
  rat.drive(pose(0),0)
  const skin=get('PadFrontR'),prox=get('FrontDigitR2'),tip=prox.children[0]
  const geo=skin.geometry.attributes.position
  const flat=geo.array.slice()
  const min=()=>new Box3().setFromBufferAttribute(geo).min
  assert.ok(min().y>-.0316&&min().y<-.03)
  rat.drive(pose(0,{wire:1,held:true,anchor:new Vector3(0,.131,0),gripWidth:.024}),.7)
  assert.ok(min().y<-.081)
  assert.ok(prox.rotation.x<-.65&&tip.rotation.x<-.9)
  assert.ok(prox.rotation.x+tip.rotation.x< -1.58)
  assert.ok(geo.array.every(Number.isFinite))
  const nail=tip.children[0]
  const pivot=skin.worldToLocal(nail.getWorldPosition(new Vector3()))
  let nearest=1
  const v=new Vector3()
  for(let i=0;i<geo.count;i++)nearest=Math.min(nearest,pivot.distanceTo(v.fromBufferAttribute(geo,i)))
  assert.ok(nearest<.0052,'nail separated from fingertip')
  rat.drive(pose(0),0)
  assert.deepEqual(geo.array,flat)
})

test('A fingertip can cross a sharp rotated slice edge without floating above the lower surface',()=>{
  const plate=new Group()
  const tri=(points)=>{
     const g=new BufferGeometry()
     g.setAttribute('position',new Float32BufferAttribute(points,3))
     plate.add(new Mesh(g))
  }
  tri([-.4,.1,-.4, .4,.1,-.4, 0,.1,.4])
  tri([.001,.181,-.18, .001,.221,.18, .34,.181,-.18])
  const sampler=plateSurface(plate)
  for(const angle of [0,1.311,-.729]){
     plate.position.set(.413,1.143,-6.214)
     plate.scale.set(.092,.116,.094)
     plate.rotation.y=angle
     plate.updateMatrixWorld()
     const h=sampler(plate,16)
     for(const [x,desired] of [[.0004,.1],[.0016,.201]]){
       const p=plate.localToWorld(new Vector3(x,desired,0))
       const top=h(p.x,p.z)
       assert.ok(Math.abs(top-16-p.y)<1e-6)
       assert.ok(h(p.x,p.z,top-.002)>top-.00001)
     }
  }
})


test('The pads, forearms, nose and ears clear the insulated wire at both ends of the swing',()=>{
 const target=new Vector3(),u=new Vector3()
 const hands=['L','R'].map(s=>{
   const palm=get('FrontPaw'+s),pad=get('PadFront'+s)
   const digits=palm.children.filter(o=>o.userData.span)
   const metric=pad.geometry.attributes.position
   rat.drive(pose(0),0)
   const fronts=[]
   for(let i=0;i<metric.count;i++){
     // Assign the distal pads while the hand is still open.
     if(metric.getZ(i)>-.081)fronts.push(4)
     else{
        const dx=metric.getX(i)*(s==='L'?-1:1)
        fronts.push(Math.max(0,Math.min(3,Math.round(1.5+dx/.028))))
     }
   }
   return {pad,digits,fronts,metric}
 })
 for(let i=0;i<=60;i++){
    const a=-.973+2.103*i/60
    target.set(0,offset+reach*Math.cos(a),reach*Math.sin(a))
    rat.drive(pose(0,{x:-.038,y:offset,pitch:Math.PI*.5+a,wire:1,airborne:1,held:true,anchor:target,gripWidth,floor:null}),3.78+.3*i/60)
    rat.root.updateMatrixWorld(true)
    for(const {pad,digits,fronts,metric} of hands){
       const min=[1,1,1,1,1]
       for(let j=0;j<metric.count;j++){
          u.fromBufferAttribute(metric,j).applyMatrix4(pad.matrixWorld).sub(target)
          const gap=Math.hypot(u.y,u.z)-cordRadius
          min[fronts[j]]=Math.min(min[fronts[j]],gap)
       }
       assert.ok(min.every(v=>v>=0&&v<.00015),pad.name+' at '+a+' gaps '+min)
       for(const digit of digits){
          const claw=digit.children[0].children[0]
          const p=claw.geometry.attributes.position
          for(let j=0;j<p.count;j++){
             u.fromBufferAttribute(p,j).applyMatrix4(claw.matrixWorld).sub(target)
             assert.ok(Math.hypot(u.y,u.z)>cordRadius+.0005)
          }
       }
    }
    for(const n of ['FrontSleeveL','FrontSleeveR','FrontArmL','FrontArmR','Cheeks','Coat','PinnaL','PinnaR','Nose']){
       const part=get(n),p=part.geometry.attributes.position
       for(let j=0;j<p.count;j+=2){
          u.fromBufferAttribute(p,j).applyMatrix4(part.matrixWorld).sub(target)
          assert.ok(Math.hypot(u.y,u.z)>cordRadius,n+' at '+a)
       }
    }
 }
})

