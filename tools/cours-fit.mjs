// Track both feet, each hand and the prop in the real animated rig.
import {play} from './kitchen-live.mjs'
import {work,fungus,chefs,base} from '../src/paris/house/layout.js'
import {capX,capZ} from '../src/paris/cuisine/champignons.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [id='cours',...options]=process.argv.slice(2)
const dense=options.includes('dense'),strict=options.includes('strict')
await play(id,async(p,shoot,dir)=>{
 const {frames,info}=await p.evaluate(({base,X,Z,Y,baker,dense})=>{
    const {run:r,engine:e}=paris
    const {root}=e.subject()
    let scene=root
    while(scene.parent)scene=scene.parent
    const actor=scene.getObjectByName('Pâtissière'),prop=scene.getObjectByName('Office')
    const point=root.position.clone()
    const grip=actor.getObjectByName('LeftHand').children.find(o=>o.children.some(c=>c.name==='repos'))
    const knife=actor.getObjectByName('RightHand').getObjectByName('manche')
    const wrist=actor.getObjectByName('RightHand')
    const l=actor.getObjectByName('LeftFoot'),j=actor.getObjectByName('RightFoot')
    const v=()=>point.clone().set(0,0,0),pos=o=>o.getWorldPosition(v())
    const frames=[],origin=[pos(l),pos(j)]
    const coord=o=>pos(o).sub(v().set(X,base+Y,Z)).multiplyScalar(1000).toArray()
    const round=n=>Math.round(n*100)/100
    const info={feet:origin.map(v=>v.toArray()),space:grip.children.map(c=>[c.name,c.geometry?.attributes.position.count]),knife:knife.geometry.attributes.position.count}
    const n=dense?120:60
    const h=r.interaction
    r.warp('kitchen')
    r.clock=0
    const step=(i,input)=>{while(i--)r.step(1/60,input)}
    step(75,{x:1,z:.26});step(13,{})
    if(!h.use(r)||h.current?.type!=='lesson')throw Error('Missed board')
    const m=h.mushrooms
    const blade=v(),vertex=v(),b=v().set(X,base+Y,Z)
    for(let f=0;f<7.5*n;f++){
       r.step(1/n,{use:true})
       const states=e.staffPose(r.clock,undefined,r.pos,r.chef,r.cooking,r.broth,h.fixtures,[],h.balance,h.reprimand,m)
       const p=m.position
       const e1=states[2],e2=states[3]
       const off=(o,i,t)=>Math.round(1e5*pos(o).sub(origin[i]).sub(t||{x:0,y:0,z:0}).length())/100
       const footL=off(l,0,p?.left),footR=off(j,1,p?.right)
       const record={t:round(f/n),a:round(p?.hand||0),w:round(p?.pressing||0),e:round(Math.max(e1.error,e2.error)*1000),
          mr:round(e1.margin*1000),ml:round(e2.margin*1000),footL,footR,lt:coord(l).map(round),rt:coord(j).map(round)}
       if(p&&p.reach>.69){
          const hand=grip.children.find(c=>c.isMesh&&c.visible)
          hand.updateWorldMatrix(true,false)
          prop.updateWorldMatrix(true,false)
          blade.set(0,0,0).applyMatrix4(prop.matrixWorld)
          let near=100,top=2,front=100,lat=2,gap=100,cx=0,cy=0,cz=0
          const a=hand.geometry.attributes.position
          for(let i=0;i<a.count;i+=dense?1:3){
             vertex.fromBufferAttribute(a,i).applyMatrix4(hand.matrixWorld)
             top=Math.min(top,vertex.y-b.y)
             const u=vertex.x-blade.x,v=vertex.z-blade.z,y=vertex.y-blade.y
             lat=Math.min(lat,u)
             if(v>-.089&&v<.096&&y<.048)front=Math.min(front,u)
             const dist=Math.hypot(vertex.x-X,vertex.z-Z)
             const dy=vertex.y-b.y
             const diff=Math.hypot(dist*25/36,dy-.024)-.025
             if(diff<near){
                near=diff;cx=vertex.x-X;cy=dy;cz=vertex.z-Z
             }
          }
          Object.assign(record,{near:round(near*1000),low:round(top*1000),front:round(front*1000),lat:round(lat*1000),c:[cx,cy,cz].map(a=>round(a*1000)),blade:coord(prop).map(round),at:coord(wrist).map(round)})
       }
       frames.push(record)
       if(!m.active&&m.ready)break
    }
    return {frames,info}
 },{base,X:capX,Z:capZ,Y:fungus.y,baker:chefs.baker,dense})
 writeFileSync(dir+'/fit.json',JSON.stringify({frames,info}))
 const extreme=(name,w=1,list=frames)=>{
    const arr=list.filter(a=>Number.isFinite(a[name]))
    const edge=arr.sort((a,b)=>w*(a[name]-b[name]))[0]
    return [edge[name],edge.t]
 }
 const score={}
 for(const name of ['e','footL','footR','mr','ml','near','low','front','lat'])score[name]=extreme(name,['e','footL','footR'].includes(name)?-1:1)
 console.log(JSON.stringify({n:frames.length,score,info}))
 if(strict){
    assert.ok(score.e[0]<.34,'Unreachable grip')
    assert.ok(score.front[0]>=3.2,'Blade contact')
    assert.ok(score.footL[0]<1&&score.footR[0]<1,'Foot slide')
    assert.ok(score.low[0]>=-.55,'Hand under board')
 }
})

