// Source licences and SHA-256 digests are checked before processing.
// Keep the cuffs on the forearms. Individually sculpted grips from hands.mjs
// are attached to the animated wrist bones by the realtime solver.
import {NodeIO,Logger} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {simplify,prune,meshopt} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
import {Vector3,Quaternion} from 'three'
import {restHand} from '../src/paris/house/grip.js'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
const targets={
 'chef':'a3bfa8fe563daaf706d0b0296fa442ddee0b470484ecabf878f70c8a9590b665',
 'chef-woman':'e3ddd591521f15f6f3ab4c131176ba1a956e6f13a6914b6a85f9bc44a98a1b08'
}
const source='checks/reference/assets'
mkdirSync(source,{recursive:true});mkdirSync('art/staff',{recursive:true})
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder})
function cuffs(doc,woman){
 const root=doc.getRoot(),skin=root.listSkins()[0],node=name=>root.listNodes().find(n=>n.getName()===name)
 const prim=root.listMeshes()[0].listPrimitives()[0]
 const attr=k=>prim.getAttribute(k).getArray()
 const p=attr('POSITION'),bones=attr('JOINTS_0'),weights=attr('WEIGHTS_0')
 const point=new Vector3(),indices=prim.getIndices(),ix=indices.getArray(),trim=new Uint8Array(p.length/3)
 const origin=new Vector3().fromArray(node('char1').getWorldTranslation())
 for(const s of [-1,1]){
   const side=s>0?'Left':'Right',hand=node(side+'Hand')
   const joint=skin.listJoints().indexOf(hand)
   const fore=skin.listJoints().indexOf(node(side+'ForeArm'))
   const q=new Quaternion().fromArray(hand.getWorldRotation())
   const {along,across,normal}=restHand(q,woman,s)
   const pivot=new Vector3().fromArray(hand.getWorldTranslation()).sub(origin)
   for(let i=0;i<p.length/3;i++){
      let w=0
      for(let j=0;j<4;j++)if(bones[4*i+j]===joint)w+=weights[4*i+j]
      if(!w)continue
      point.fromArray(p,i*3).sub(pivot)
      const d=point.dot(along),x=point.dot(across),h=point.dot(normal)
      if(d>(woman?.012:-.013)&&w>.162){trim[i]=1;continue}
      if(d<-.104)continue
      // The scanned cuffs were blended to the palm, distorting them at
      // full extension. Pin these rings and taper the opening.
      for(let j=0;j<4;j++)if(bones[4*i+j]===joint)bones[4*i+j]=fore
      const a=Math.min(1,Math.max(0,(d+.083)/.058))
      point.addScaledVector(across,(woman?-.035:-.16)*x*a)
      point.addScaledVector(normal,-a*(woman?.003+h*.053:h*.115))
      point.add(pivot).toArray(p,i*3)
   }
 }
 let k=0
 for(let i=0;i<ix.length;i+=3){
   const a=ix[i],b=ix[i+1],c=ix[i+2]
   if(trim[a]||trim[b]||trim[c])continue
   ix[k++]=a;ix[k++]=b;ix[k++]=c
 }
 indices.setArray(ix.slice(0,k))
}
const results=[]
for(const [id,hash] of Object.entries(targets)){
 const file=id+'-rigged.glb',path=source+'/'+file,url='https://grab3d.com/dl/'+id+'-rigged/'+file
 if(!existsSync(path)){
    const res=await fetch(url)
    if(!res.ok)throw Error('Unable to obtain '+url)
    writeFileSync(path,new Uint8Array(await res.arrayBuffer()))
 }
 if(createHash('sha256').update(readFileSync(path)).digest('hex')!==hash)throw Error('Unexpected file at '+path)
 const doc=await io.read(path)
 doc.setLogger(new Logger(Logger.Verbosity.WARN))
 const root=doc.getRoot()
 const tag=root.listNodes().find(n=>n.getName()==='Armature').getExtras()
 if(tag.license!=='CC0-1.0')throw Error('Check asset terms')
 for(const animation of root.listAnimations())animation.dispose()
 cuffs(doc,id==='chef-woman')
 await doc.transform(prune(),simplify({simplifier:MeshoptSimplifier,ratio:id==='chef-woman'?.233:.287,error:.00165}),
 meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:15,quantizeTexcoord:14,quantizeWeight:10}))
 const a=await io.writeBinary(doc)
 writeFileSync('art/staff/'+file,a)
 const triangles=root.listMeshes()[0].listPrimitives()[0].getIndices().getCount()/3
 console.log(id,triangles,'triangles',a.length,'bytes')
 results.push({id,license:tag.license,asset:'https://grab3d.com/models/characters/'+id+'/',download:url,sha256:hash,original:tag.triangles,triangles})
}
writeFileSync('art/staff/sources.json',JSON.stringify(results,null,2)+'\n')
