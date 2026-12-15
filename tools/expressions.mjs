// Compare the projected eye, pinna, lip and nose landmarks to the two held
// poses in the user's local recording. Offsets are suggestions for an animator,
// not per-frame pose data. The game has no dependency on this script.
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Matrix4,Vector3} from 'three'
const file=readFileSync('art/Pip.glb')
const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
const frames=JSON.parse(readFileSync('checks/aroma-p/keys.json'))
const goals={
 42:{nose:[297,490],eyeR:[237,421],eyeL:[268,415],gazeR:[245,428],gazeL:[272,421],
     near:[152,363,200,420],far:[222,348,257,401],jaw:[224,456],back:[167,428]},
 106:{nose:[204,337],eyeR:[149,284],eyeL:[180,274],gazeR:[152,286],gazeL:[183,276],
     near:[70,250,122,302],far:[155,230,181,285],jaw:[152,338],back:[109,327]}
}
const round=a=>a.map(v=>+v.toFixed(4)),find=name=>scene.getObjectByName(name),matrix=new Matrix4()
const pv=new Vector3()
for(const [key,want] of Object.entries(goals)){
 const {parts,projection}=frames[key],proj=new Matrix4().fromArray(projection)
 function set(name){
   const {e,p,s}=parts[name],o=find(name)
   o.rotation.fromArray(e);o.position.fromArray(p);o.scale.fromArray(s)
   return o
 }
 for(const name of Object.keys(parts))if(!name.startsWith('Front')&&!name.startsWith('Back'))set(name)
 const root=find('Pip')
 root.updateWorldMatrix(true,true)
 function point(o,xyz=[0,0,0]){
    pv.fromArray(xyz).applyMatrix4(o.matrixWorld).applyMatrix4(proj)
    return [(pv.x+1)*257,(1-pv.y)*451]
 }
 function pinna(side){
    const o=find('Pinna'+side),p=o.geometry.attributes.position
    matrix.multiplyMatrices(proj,o.matrixWorld)
    let x=1e3,y=1e3,r=0,b=0
    for(let i=0;i<p.count;i+=3){
       pv.fromBufferAttribute(p,i).applyMatrix4(matrix)
       const u=(pv.x+1)*257,v=(1-pv.y)*451
       x=Math.min(x,u);y=Math.min(y,v);r=Math.max(r,u);b=Math.max(b,v)
    }
    return [x,y,r,b]
 }
 const see=()=>({
    nose:point(find('Nose')),eyeR:point(find('EyeR'),[0,0,-.051]),eyeL:point(find('EyeL'),[0,0,-.051]),
    gazeR:point(find('GazeR')),gazeL:point(find('GazeL')),near:pinna('R'),far:pinna('L'),
    jaw:point(find('Jaw'),[0,-.014,-.11]),back:point(find('Head'),[.129,-.013,.094])
 })
 let base=see()
 const damp=[.195,.293,.392,.139,.108,.174,.438,.68,.553,.419,.881,.524,.043,.053]
 const loss=(v,log=false)=>{
   const h=set('Head'),l=set('EarL'),r=set('EarR')
   h.rotation.x+=v[0];h.rotation.y+=v[1];h.rotation.z+=v[2]
   h.position.x+=v[3];h.position.y+=v[4];h.position.z+=v[5]
   r.rotation.x+=v[6];r.rotation.y+=v[7];r.rotation.z+=v[8]
   l.rotation.x+=v[9];l.rotation.y+=v[10];l.rotation.z+=v[11]
   r.position.x+=v[12];l.position.x+=v[13]
   h.updateWorldMatrix(false,true)
   const dots=see()
   let sum=0
   for(const [ear,goal] of [[r,.771],[l,+key===42?.449:.212]]){
     const forward=new Vector3(ear===r?-.066:.066,.231,-1).transformDirection(ear.matrixWorld)
     const dot=forward.dot(new Vector3(.047,.273,.96))
     const diff=dot-goal
     sum+=(diff<0?1415:177)*diff**2
     if(log)console.log(ear.name,dot.toFixed(2))
   }
   const R=log?{}:null
   for(const [name,coords] of Object.entries(want)){
      const weight=name.startsWith('gaze')?(+key===42?.41:.062):name==='nose'?1.81:name==='back'?.337:name==='jaw'?.211:name==='near'||name==='far'?.678:1.261
      for(const [i,c] of coords.entries()){
         const err=(dots[name][i]-c)
         sum+=weight*err*err
      }
      if(log)R[name]=[base[name].map(Math.round).join(' '),dots[name].map(Math.round).join(' '),coords.join(' ')].join(' → ')
   }
   if(log)console.log(key,round(v),R)
   return sum+v.reduce((s,x,j)=>s+13.2*(x/damp[j])**2,0)
 }
 const state=damp.map(()=>0)
 let best=loss(state)
 for(let k=0;k<92;k++){
   for(let j=0;j<state.length;j++){
     const a=state[j],d=damp[j]*.391*Math.pow(.938,k)
     for(const sign of [-1,1]){
        const v=state.slice()
        v[j]=a+d*sign
        const e=loss(v)
        if(e<best){best=e;state[j]=v[j]}
     }
   }
 }
 loss(state,true)
}
