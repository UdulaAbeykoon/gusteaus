// Rig coordinates remain in source metres. Both levels share the same joint
// palette, material and textures, so a change in distance keeps the pose.
import {Vector3} from 'three'
import {handScale} from '../src/paris/house/grasp.js'
import {NodeIO,Logger} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {weld,simplifyPrimitive,prune,meshopt} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
const hashes={
 "teacher": "c4af74d248629be783bd3a28500f4ac693cbfbe1e71934dbbb6805d564bf772a",
 "judge": "3353d4b183da553d36b6a09c5b349aaf0ac1703ddd664211e7cd7f5d0210d01a",
 "business-woman": "56b7f7e3917760cb7b86aa8ef4011940431fd8d379264472955f47b45d2cff0a",
 "businessman": "f50a22d464f1a5a4d72422d5db5edd82b6f709c59d94789fc560e31c1bdff19b",
 "elderly-man": "b81dc0c7ca87e38fafdfaa1a0493b3ab0aa644f330652560bee59127e2bb9842",
 "elderly-woman": "62345960beb594398aaaf2cb970076e88796fd39da00eb8de92b98965e6e7843",
 "man": "c41f2bfc62b03a8dd8fbae37d201d4c73bba3806678984c6895f59a7cbf22c4f"
}
const folder='art/guests',source='checks/reference/assets'
mkdirSync(source,{recursive:true});mkdirSync(folder,{recursive:true})
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder})
function turnBackSleeves(root,id){
 const joints=root.listSkins()[0].listJoints(),node=n=>joints.find(o=>o.getName()===n)
 const p=root.listMeshes()[0].listPrimitives()[0],attr=k=>p.getAttribute(k).getArray()
 const pos=attr('POSITION'),indices=p.getIndices(),ix=indices.getArray(),skin=attr('JOINTS_0'),weights=attr('WEIGHTS_0')
 const point=new Vector3(),discard=new Uint8Array(pos.length/3)
 let j=0
 for(const side of ['Left','Right']){
    const fore=node(side+'ForeArm'),k=joints.indexOf(fore)
    const start=new Vector3(...fore.getWorldTranslation())
    const end=new Vector3(...node(side+'Hand').getWorldTranslation())
    const u=end.clone().sub(start).normalize()
    const size=handScale[id]
    for(let i=0;i<discard.length;i++){
       point.fromArray(pos,3*i).sub(end)
       if(point.lengthSq()>.081)continue
       let arm=0
       for(let j=0;j<4;j++){
          const name=joints[skin[i*4+j]].getName()
          if(name===side+'ForeArm'||name.startsWith(side+'Hand'))arm+=weights[4*i+j]
       }
       if(arm<.774)continue
       const d=point.dot(u)
       if(d<-.136)continue
       if(d>-.023*size){discard[i]=1;continue}
       const w=Math.min(1,Math.max(0,(d+.122)/.068))
       if(w>.99){
         skin[4*i]=k;weights[4*i]=1
         for(let j=1;j<4;j++)weights[4*i+j]=0
       }
       // Turn the raw cut inward behind the ribbed cuff.
       point.addScaledVector(u,-d)
       if(point.length()<.00001)continue
       const taper=Math.min(1,Math.max(0,(d+.091*size)/(.046*size)))
       const radial=1-w+w*(.043-.009*taper)*size/point.length()
       point.multiplyScalar(radial).addScaledVector(u,d).add(end).toArray(pos,3*i)
    }
 }
 for(let i=0;i<ix.length;i+=3)if(!discard[ix[i]]&&!discard[ix[i+1]]&&!discard[ix[i+2]]){
    ix[j++]=ix[i];ix[j++]=ix[i+1];ix[j++]=ix[i+2]
 }
 indices.setArray(ix.slice(0,j))
}
function openLenses(root){
 // Carve away the two painted-over glasses. Keep the brow, temples, nose
 // and moustache intact. Replacement lenses and sockets follow the head.
 const p=root.listMeshes()[0].listPrimitives()[0],position=p.getAttribute('POSITION').getArray()
 const indices=p.getIndices(),a=indices.getArray()
 let remaining=0
 for(let i=0;i<a.length;i+=3){
   const avg=axis=>(position[3*a[i]+axis]+position[3*a[i+1]+axis]+position[3*a[i+2]+axis])/3
   const x=avg(0),y=avg(1),z=avg(2)
   const radius=Math.hypot(Math.abs(x)-.0565,y-1.585+.041*x)
   const behind=z+.048*(y-1.585)
   if(behind>.115&&behind<.143&&(radius<.0437||Math.abs(x)<.026&&y>1.576&&y<1.604))continue
   a[remaining++]=a[i];a[remaining++]=a[i+1];a[remaining++]=a[i+2]
 }
 indices.setArray(a.slice(0,remaining))
}
function shoeSoles(root){
 const names=root.listSkins()[0].listJoints().map(n=>n.getName())
 const prim=root.listMeshes()[0].listPrimitives()[0],attr=k=>prim.getAttribute(k).getArray()
 const pos=attr('POSITION'),joints=attr('JOINTS_0'),weights=attr('WEIGHTS_0')
 // The auto-rig gives some heel vertices up to 71% shin influence. Keep
 // the outsole rigid and recover the shin weights above the ankle.
 for(let i=0;i<pos.length/3;i++){
    const y=pos[3*i+1]
    if(y>.191)continue
    const side=pos[3*i]>0?'Left':'Right',foot=names.indexOf(side+'Foot')
    const t=Math.min(1,Math.max(0,(y-.069)/.122)),s=t*t*(3-2*t)
    const combined=new Map()
    for(let j=i*4;j<i*4+4;j++){
       const k=joints[j],w=weights[j]
       const key=k===foot||names[k]===side+'ToeBase'
       combined.set(k,(combined.get(k)||0)+w*(key?1:s))
       if(!key)combined.set(foot,(combined.get(foot)||0)+w*(1-s))
    }
    const values=Array.from(combined).sort((a,b)=>b[1]-a[1]).slice(0,4)
    const sum=values.reduce((v,w)=>v+w[1],0)
    for(let j=0;j<4;j++){
       joints[i*4+j]=values[j]?.[0]??foot
       weights[i*4+j]=(values[j]?.[1]||0)/sum
    }
 }
}
const index=[]
for(const [id,sha256] of Object.entries(hashes)){
 const slug=id+'-rigged',name=slug+'.glb',file=source+'/'+name,url='https://grab3d.com/dl/'+slug+'/'+name
 if(!existsSync(file)){
   const r=await fetch(url)
   if(!r.ok)throw Error('Missing '+url)
   writeFileSync(file,new Uint8Array(await r.arrayBuffer()))
 }
 if(createHash('sha256').update(readFileSync(file)).digest('hex')!==sha256)throw Error('Unexpected contents at '+file)
 const doc=await io.read(file),root=doc.getRoot()
 doc.setLogger(new Logger(Logger.Verbosity.WARN))
 const meta=root.listNodes().find(n=>n.getName()==='Armature').getExtras()
 if(meta.license!=='CC0-1.0')throw Error('Check license at '+url)
 for(const anim of root.listAnimations())anim.dispose()
 turnBackSleeves(root,id)
 if(id==='elderly-man')openLenses(root)
 shoeSoles(root)
 await doc.transform(prune(),weld())
 const mesh=root.listMeshes()[0],prim=mesh.listPrimitives()[0],far=prim.clone()
 mesh.addPrimitive(far)
 const reduce=(p,target,error)=>simplifyPrimitive(p,{simplifier:MeshoptSimplifier,ratio:target*3/p.getIndices().getCount(),error})
 reduce(prim,id==='businessman'?54500:41600,.0028)
 // The light from the dining room can be seen through the swinging doors.
 // Lock chart boundaries, even where a seam would exceed the target count.
 const uv=far.getAttribute('TEXCOORD_0').getArray(),normal=far.getAttribute('NORMAL').getArray()
 const attributes=new Float32Array(uv.length*2.5)
 for(let i=0;i<uv.length/2;i++){
   attributes.set([normal[3*i],normal[3*i+1],normal[3*i+2],uv[2*i],uv[2*i+1]],i*5)
 }
 simplifyPrimitive(far,{ratio:14888*3/far.getIndices().getCount(),error:.0039,simplifier:{simplify(ix,p,s,n,error){
    return MeshoptSimplifier.simplifyWithAttributes(ix,p,s,attributes,5,[.021,.021,.021,.059,.059],null,n,error,[])
 }}})
 const sourceMat=prim.getMaterial().getBaseColorTexture()
 if(!sourceMat)throw Error('Missing texture')
 await doc.transform(prune(),meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:15,quantizeTexcoord:14,quantizeWeight:10}))
 const a=await io.writeBinary(doc)
 writeFileSync(folder+'/'+id+'.glb',a)
 const [nearby,distant]=mesh.listPrimitives().map(p=>p.getIndices().getCount()/3)
 console.log(id,nearby,distant,a.length)
 index.push({id,license:meta.license,asset:'https://grab3d.com/models/characters/'+id+'/',download:url,sha256,original:meta.triangles,nearby,distant})
}
writeFileSync(folder+'/sources.json',JSON.stringify(index,null,2)+'\n')
