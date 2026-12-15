// Follow the real dish and waiter clock. Evaluate lip, spoon and jacket
// geometry at each requested time independently of the camera choice.
import {play} from './kitchen-live.mjs'
import {pace,drop} from '../src/paris/cuisine/orders.js'
import {passBell} from '../src/paris/cuisine/stations.js'
import {recipes} from '../src/paris/cuisine/crepes.js'
import {base} from '../src/paris/house/layout.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [id='palate',choices='pepper,cream,zest,berries,chocolate,butter,summer',times='38.7,39.8,40.9,41.7,42.3,43,43.8,44.9,46.5',...args]=process.argv.slice(2)
const sweet=flavour=>({title:recipes[flavour].name,flavour,types:[],course:'crepe',spice:0,catch:'clean'})
const orders={
 pepper:{title:'Tomate',types:[1],spice:2},
 cream:{title:'Potage du jour',types:[0,1],spice:1},
 soup:{title:'Potage du jour',types:[],spice:0},
 zest:{title:'Aubergine',types:[2],spice:3},
 butter:sweet(0),berries:sweet(1),chocolate:sweet(2),
 summer:{title:'Ratatouille',course:'confit',types:[1,0,2],fan:Array.from({length:28},(_,i)=>[1,0,2][i%3]),spice:0}
}
const all=choices.split(',').map(k=>[k,orders[k]])
const marks=times.split(',').map(Number)
const tall=args.includes('tall')
const guest=args.find(s=>s.startsWith('guest='))?.slice(6)||'judge'
const later=args.includes('later')

await play(id,async(page,shoot,dir)=>{
 await page.evaluate(({base,pace,passBell,drop,guest,later})=>{
    const {engine:e,run:r}=paris
    r.warp('kitchen');r.clock=0
    const c=r.cooking,q=r.chef
    q.board(r)
    for(let i=0;i<172;i++)r.step(1/60,{})
    Object.assign(q,passBell.stand);q.place(q)
    Object.assign(r.pos,{x:q.x,y:base+1.834,z:q.z})
    const guests=e.guestPose().company,patron=guests.find(g=>g.id===guest)
    const {rig,acting}=patron
    const lips=acting.head.getObjectByName('Bouche'),skin=acting.head.getObjectByName('Visage')
    const spoon=rig.spoon,v=spoon.position.clone(),m=spoon.matrixWorld.clone()
    const hand=rig.arms[1].hand.children[0]
    let when=0
    window.plater=meal=>{
       c.orders.reset()
       c.last={...meal,at:3.2+when++*.000343,type:'meal'}
       c.orders.send(c.last)
       c.following={yaw:r.yaw,pitch:r.pitch,zoom:r.zoom,ticket:c.orders.trip}
    }
    const point=(mesh,i)=>mesh.getVertexPosition(i,v).applyMatrix4(m)
    const gap=(mesh)=>{
       // Signed offset to the near side of the spoon. The mid-height
       // edge ring has unit radius. Its inside is empty up to the meniscus.
       m.copy(spoon.matrixWorld).invert().multiply(mesh.matrixWorld)
       let min=1e4,target=null
       const n=mesh.geometry.attributes.position.count
       for(let j=0;j<n;j++){
          point(mesh,j)
          if(v.y>.022||v.y<-.031||Math.abs(v.z)>.057||Math.abs(v.x)>.043)continue
          const radius=Math.hypot(v.x/(.0176*(1+.046*v.z/.0277)),v.z/.0277)
          const norm=Math.hypot(radius,Math.max(0,-v.y-.00053)/.01041)
          const d=v.y>0?Math.hypot(Math.max(0,radius-1)*.0176,v.y):norm<1?(norm-1)*.01041:(norm-1)*.0176
          if(d<min){min=d;target=[j,...v.toArray()]}
       }
       return {d:Math.round(1000000*min)*.001,target}
    }
    window.serve=(number,options)=>{
       r.clock=c.last.at+number*pace+(later?13.862:0)
       if(guest!=='judge')r.clock=(number-drop)*pace-1.091+11.4-1.62-(guest==='marin'?6.37:guest==='celestin'?3.74:0)
       c.advance(r.clock)
       r.inspection=null
       if(options.inspection){
          const {eye,at,field}=options.inspection
          r.inspection={eye:[eye[0],base+eye[1],eye[2]],at:[at[0],base+at[1],at[2]],field,hide:true}
       }
       if(options.render)paris.still(1/60,true)
       const a=patron.sample(r.clock)
       if(!options.render)acting.set(a.blink,a.lookX,a.lookY,a.talk,a.notice,a.smile,a.flavour)
       const lipsGap=gap(lips),jawGap=gap(skin)
       const pose=rig.arms.map(arm=>rig.point(arm.n+'Hand').distanceTo(arm.sample.target))
       const camera=e.subject().cam
       const project=point=>point.clone().project(camera).toArray()
       const face=acting.head.localToWorld(v.set(0,104,44)).clone()
       return {q:number,cycle:a.cycle,sip:a.sip,blink:a.blink,h:a.hand||0,flavour:a.flavour,
          view:c.following.view,lip:lipsGap.d,jaw:jawGap.d,target:lipsGap.target,arms:pose,hand:project(hand.localToWorld(v.set(0,.067,.007))),face:project(face),
          eye:camera.position.toArray(),orientation:camera.quaternion.toArray(),f:camera.fov}
    }
 },{pace,base,passBell,drop,guest,later})
 const data=[]
 const views=args.find(s=>s.startsWith('views='))?.slice(6)
 const list=views?JSON.parse(fs.readFileSync('checks/'+views+'.json')):null
 for(const [key,meal] of all){
    await page.evaluate(meal=>plater(meal),meal)
    const t=[]
    if(args.includes('dense')){
       const result=await page.evaluate(()=>{
          const a=[]
          for(let j=0;j<=177;j++)a.push(serve(37.0417+j/24,{}))
          return a
       })
       t.push(...result)
    }
    for(const q of marks){
       const shots=list?Object.entries(list):[['',null]]
       for(const [label,inspection] of shots){
          const record=await page.evaluate(({q,inspection})=>serve(q,{render:true,inspection}),{q,inspection})
          t.push(record)
          if(!args.includes('quiet'))await shoot(key+label+q)
       }
    }
    data.push({key,t})
    const mouth=t.filter(e=>e.sip>.899)
    const small=k=>Math.min(...mouth.map(e=>e[k]))
    const bad=t.filter(e=>e.lip<0||e.jaw<0)
    const near=t.filter(e=>e.sip>.999999)
    const worst=Math.max(...near.map(e=>e.lip))
    fs.writeFileSync(dir+'/measures.json',JSON.stringify(data))
    console.log(key,'closest lip / cheek',small('lip'),small('jaw'),'gap',worst,'deep',bad.length,'max wrist',Math.max(...t.flatMap(e=>e.arms)))
    if(args.includes('strict')){
       assert.ok(t.every(e=>[e.sip,...e.face,...e.hand,e.f].every(Number.isFinite)),key)
       assert.ok(small('lip')<.89)
       assert.ok(Math.max(...t.flatMap(e=>e.arms))<.00008)
       if(args.includes('dense'))assert.ok(near.length>40&&worst<.89,key+' '+worst)
       assert.equal(bad.length,0)
    }
 }
},{width:tall?714:1472,height:tall?1253:920,safari:args.includes('webkit')})

