import assert from 'node:assert/strict'
import test from 'node:test'
import {Matrix4,Raycaster,Vector3} from 'three'
import {makeRat,pose,bounds} from './avatar-lab.mjs'
import {heroSize} from '../src/mouse.js'
import {footPhase,gaitRate} from '../src/hero/gait.js'
const rat=await makeRat()
test('Bounds come from the exported mesh, live coat and solved tail',()=>{
 rat.drive(pose(0),1)
 const {box,parts}=bounds(rat)
 const find=n=>parts.find(x=>x.name===n)
 const body=find('Groom Coat').hi.z-find('Nose').lo.z
 assert.ok(body>.212&&body<.25)
 assert.ok(box.max.y>.114&&box.max.y<.135)
 assert.ok(box.min.y>-.0003)
 assert.ok(parts.filter(q=>q.name.startsWith('Groom ')).length>=13)
 assert.equal(rat.tail.length,27)
})
test('Rising to full height clears the ground and keeps both feet planted',()=>{
 let last=0
 for(let j=0;j<=10;j++){
   const s=j/10
   rat.drive(pose(s),1)
   const {box,parts}=bounds(rat)
   assert.ok(box.min.y>-.00027,parts[0].name+' penetrates by '+box.min.y)
   assert.ok(box.max.y>last)
   last=box.max.y
   const {BackPawL,BackPawR}=rat.joints()
   for(const foot of [BackPawL,BackPawR])assert.ok(Math.abs(foot[1]-.00424)<.00023)
 }
 assert.ok(last>.19&&last<.231)
})
test('Paw contacts follow the load phase at a walk, bound and sprint',()=>{
 for(const speed of [.427,1.58,3.28,9.47]){
   let hits=0,air=0
   const samples=105,rest=new Map()
   for(let i=0;i<samples;i++){
     const g=i*2*Math.PI/samples,t=g/gaitRate(speed)
     const p=pose(0,{gait:g,d:t*speed,speed,trot:1,pitch:.041*Math.sin(g)})
     p.y+=heroSize*(.025*Math.sin(g*2-1.066)+.013*Math.cos(g+.136))
     rat.drive(p,t)
     for(const [key,pos] of Object.entries(rat.joints())){
       if(!key.includes('Paw'))continue
       const foot=footPhase(speed,g,key.startsWith('Front'),key.endsWith('R')?1:-1)
       if(foot.contact){
          assert.ok(pos[1]>.0034&&pos[1]<.0048)
          const id=key+foot.index
          if(rest.has(id))assert.ok(Math.abs(rest.get(id)-pos[2])<.00014,
             'Foot slides '+Math.abs(rest.get(id)-pos[2])+' m at '+speed+' m/s on '+key)
          else rest.set(id,pos[2])
          hits++
       }
       else if(pos[1]>.009)air++
     }
   }
   const stance=footPhase(speed,0,false,1).stance
   assert.ok(Math.abs(hits-4*samples*stance)<=4)
   assert.ok(hits>=23&&air>120)
 }
})
test('The 26 tail constraints hold length during turns and on a moving lift',()=>{
 const segment=heroSize*1.589/26
 for(const carry of [false,true]){
    for(let i=0;i<90;i++){
       const t=i/60,h=carry?t*8:0
       const opt=pose(1,{floor:h,carry,surfaceAt:()=>h,yaw:Math.sin(2*t),turn:Math.cos(2*t),hard:!i})
       opt.y+=h;rat.drive(opt,t)
       for(let j=1;j<rat.tail.length;j++){
         const a=rat.tail[j-1],b=rat.tail[j]
         assert.ok(b.y>=h+.001&&b.y<h+.056)
         assert.ok(Math.abs(b.distanceTo(a)-segment)<.00002)
       }
    }
 }
})
test('Climbing brings all four paws to the façade plane',()=>{
 const p=pose(0,{climbing:1,speed:0,pitch:Math.PI/2,floor:null})
 rat.drive(p,2)
 const feet=Object.entries(rat.joints()).filter(([k])=>k.includes('Paw'))
 for(const [,v] of feet)assert.ok(Math.abs(v[2]+.044)<.0015)
})
test('The ears, eyelids and nose animate while the hind feet stay grounded',()=>{
 const marker=rat.root.getObjectByName('EarR'),gaze=rat.root.getObjectByName('GazeR')
 rat.drive(pose(1),1.282)
 const ear=marker.quaternion.clone(),first=rat.joints()
 assert.ok(gaze.visible)
 rat.drive(pose(1,{sniff:1}),1.282)
 assert.ok(!gaze.visible)
 const end=rat.joints()
 assert.ok(marker.quaternion.angleTo(ear)>.041)
 const delta=k=>new Vector3(...first[k]).distanceTo(new Vector3(...end[k]))
 assert.ok(delta('Snout')>.011&&delta('BackPawR')<.0001)
})

test('Takeoff extends the rear feet, then the forepaws unfold and prepare for contact',()=>{
 const sample=flight=>{
    const vy=8.116-22.7*flight
    rat.drive(pose(0,{airborne:1,flight,glide:1,vertical:vy,clearance:8.116*flight-11.35*flight**2,floor:null}),flight)
    const q=rat.joints()
    return Object.fromEntries(Object.entries(q).map(([name,v])=>[name,new Vector3(...v).sub(rat.root.position)]))
 }
 const depart=sample(.082),peak=sample(.35),fall=sample(.639),landing=sample(.695)
 for(const side of ['L','R']){
    const hind='BackPaw'+side,front='FrontPaw'+side
    assert.ok(depart[hind].z>peak[hind].z+.017)
    assert.ok(fall[front].z<depart[front].z-.033)
    assert.ok(landing[front].y<fall[front].y-.013)
    assert.ok(landing[hind].z<fall[hind].z-.014)
 }
})

test('Shoulders stay within the rib cage through a reach, a stride and a held swing',()=>{
 const right=rat.root.getObjectByName('FrontR')
 const left=rat.root.getObjectByName('FrontL')
 for(let i=0;i<=24;i++){
    const u=i/24
    for(const p of [
       pose(1-.69*u,{bend:u,dishAt:()=>.012,yaw:-2.4}),
       pose(0,{trot:1,speed:4.26,gait:u*Math.PI*2}),
       pose(0,{airborne:1,wire:u,held:true,anchor:new Vector3(0,.149,.002),gripWidth:.032,floor:null})
    ]){
       rat.drive(p,.468+u*.26)
       for(const joint of [right,left]){
         const {x,y,z}=joint.position
         assert.ok(Math.hypot(x/.23,(y-.039)/.255)<1.001)
         assert.ok(z>=-.332&&z<-.06)
       }
    }
 }
})


test('The moving ear roots remain seated inside the sculpt in every pose',()=>{
 const get=name=>rat.root.getObjectByName(name)
 const head=get('Head'),skull=get('Cheeks'),ear=['L','R'].map(s=>get('Pinna'+s))
 const matrix=new Matrix4(),inverse=new Matrix4(),centre=new Vector3(),tip=new Vector3(),v=new Vector3(),ray=new Raycaster()
 const inside=(shell,label)=>{
    const pos=shell.geometry.attributes.position
    matrix.multiplyMatrices(inverse,shell.matrixWorld)
    let d=Infinity
    // Find a candidate at the root, then test against the actual triangles.
    for(let i=0;i<pos.count;i++){
       if(pos.getY(i)>.093)continue
       v.fromBufferAttribute(pos,i).applyMatrix4(matrix)
       const distance=(v.x/.242)**2+((v.y-.039)/.218)**2+((v.z+.096)/.217)**2
       if(distance<d){d=distance;tip.copy(v)}
    }
    assert.ok(Number.isFinite(d),label+' has a nonfinite transform')
    tip.applyMatrix4(head.matrixWorld)
    v.subVectors(centre,tip).normalize()
    ray.ray.origin.copy(tip).addScaledVector(v,-.081)
    ray.ray.direction.copy(v)
    const hit=ray.intersectObject(skull,false)[0]
    assert.ok(hit&&hit.distance<.081,label+' has a detached root ('+((hit?.distance-.081)*1000).toFixed(2)+' mm)')
 }
 const shapes={
    idle:{stand:1},listen:{stand:1,beat:{listen:1}},lean:{stand:.31,sniff:1,bend:1,crouch:1},
    sniff:{stand:1,sniff:1,taste:1},run:{trot:1,racing:1},
    sprint:{racing:1,trot:1,burst:1},slide:{slide:1,wind:1},
    turn:{slide:1,bank:1,spray:1},dive:{wind:1,airborne:1},wire:{wire:1,airborne:1},
    fly:{hunt:1,airborne:1},sill:{sill:1,airborne:1}
 }
 for(const [name,extra] of Object.entries(shapes)){
    for(let j=0;j<39;j++){
       const t=j*.0981
       rat.drive(pose(0,{...extra,gait:t*16.9}),t)
       head.updateWorldMatrix(true,true)
       inverse.copy(head.matrixWorld).invert()
       centre.set(0,.039,-.096).applyMatrix4(head.matrixWorld)
       for(const shell of ear)inside(shell,name+' '+shell.name+' @'+t.toFixed(3))
    }
 }
})


import {pinPose,pinMotion} from '../src/paris/cuisine/utensils.js'
import {pelvisY} from '../src/mouse.js'
test('Articulated toes and hocks follow the rotating pin even during the flour puff',()=>{
 const v=new Vector3()
 function contacts(step,side,sway,bend=0){
    const t=1.21+.1294*step
    const ride={kind:'rolling',age:1,returning:0,release:0,stride:step,pace:.973,hx:side,hz:-sway,swing:sway}
    const m=ride.motion=pinMotion(t,bend>0?.342:8,0,ride)
    const x=m.seat.x,z=m.seat.z,floor=m.seat.y,yaw=m.yaw-.168*side+.414*bend
    const roller=pinPose({interaction:{balance:ride},pos:m.seat,ground:true})
    const stand=1-.69*bend
    const y=floor+heroSize*(pelvisY(stand)+.008*Math.sin(t*3.6))+.0078
    rat.drive(pose(stand,{...roller,turn:.39*side,bend,x,d:-z,y,yaw,footY:floor}),t)
    rat.root.updateMatrixWorld(true)
    const clearance=[]
    for(const part of ['BackPawL','BackPawR','BackArmL','BackArmR','Coat']){
       let minimum=1
       rat.root.getObjectByName(part).traverse(o=>{
          if(!o.isMesh)return
          const pos=o.geometry.attributes.position
          for(let i=0;i<pos.count;i++){
             v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld)
             minimum=Math.min(minimum,v.y-roller.surfaceAt(v.x,v.z))
          }
       })
       clearance.push(minimum)
    }
    return clearance
 }
 for(let i=0;i<128;i++){
   const s=i*.387
   const gaps=contacts(s,Math.sign(Math.sin(s*3)),Math.sign(Math.cos(5*s)),i%4*.526/3)
   assert.ok(gaps.every(g=>Number.isFinite(g)&&g>=0),'Pin clearance '+gaps)
   assert.ok(Math.min(gaps[0],gaps[1])<.00025)
 }
})
