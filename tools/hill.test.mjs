import test from 'node:test'
import assert from 'node:assert/strict'
import {Explorer} from '../src/paris/movement.js'
import {approachHill,overlook,createMap,roofY,district} from '../src/paris/map.js'
import {butte,elevation,cupolaR,risers,stairZ,stairHeight,stepHeight} from '../src/paris/hill.js'
const map=createMap(),e=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<=eps,a+' ≠ '+b)
test('The two skyline destinations start on solid ground, clear of the church walls',()=>{
   for(const [p,q] of [[approachHill,'Montmartre'],[overlook,'Sacré-Cœur']]){
      const r=new Explorer(map);r.reset(p)
      for(let i=0;i<120;i++)r.step(1/60,{})
      const {x,y,z}=r.pos
      assert.equal(district(x,z,y),q)
      assert.ok(r.ground)
      e(y,p.y);e(x,p.x);e(z,p.z)
   }
})
test('Pavements and avenues meet the hill at a consistent grade',()=>{
   let n=0
   for(const s of map.suburbs.streets)if(s.pavement){
      for(const t of [0,.5,1]){
        const x=s.l+s.w*t,z=s.s-s.d*t
        e(roofY(s,x,z)-elevation(x,z),.119)
      }
      n++
   }
   assert.ok(n>18)
   for(const a of [...map.parks.lanterns,...map.parks.trees])e(a.y,elevation(a.x,a.z))
})
test('Riser tops, landings, the bell tower and all the dome profiles agree with their meshes',()=>{
   for(let i=1;i<=risers;i++)e(stairHeight(stairZ(i)),butte.shoulder+i*stepHeight)
   e(map.hill.belfry.tip-butte.terrace,84)
   for(const d of map.hill.drums){
      for(let i=1;i<d.section.length;i++){
         const p=d.section[i-1],q=d.section[i],x=(p[0]+q[0])*.5,h=(p[1]+q[1])*.5
         e(roofY(d.body,d.x+x,d.z),h)
         e(cupolaR(d.body,h),x)
      }
   }
})
test('Climbing reaches the main dome and the bell tower at multiple simulation rates',()=>{
  for(const rate of [30,60,75,120])for(const main of [true,false]){
     const p=main?approachHill:{...approachHill,x:map.hill.bell.x}
     const r=new Explorer(map);r.reset(p)
     let peak=p.y,crest=false,contacts=0
     for(let i=0;i<rate*30;i++){
        r.step(1/rate,{z:1,sprint:true})
        peak=Math.max(r.pos.y,peak)
        if(r.pos.z< -691.6&&r.pos.z> -717&&main){
           assert.ok(r.ground&&r.surface==='steps')
           e(r.pos.y,stairHeight(r.pos.z));contacts++
        }
        if(r.surface==='dome'&&r.ground){
           e(r.pos.y,roofY(r.supportBlock,r.pos.x,r.pos.z),.002)
           if(r.pos.y>butte.terrace+(main?62.92:83.75))crest=true
        }
     }
     assert.ok(crest,'Maximum height '+peak+' at '+rate+' Hz')
     if(main)assert.ok(contacts>2*rate)
  }
})
