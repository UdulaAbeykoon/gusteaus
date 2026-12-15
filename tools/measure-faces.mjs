import {NodeIO} from '@gltf-transform/core'
import sharp from 'sharp'
for(const [d,y0] of [['chef',1.49],['chef-woman',1.276]]){
 const doc=await new NodeIO().read('checks/reference/assets/'+d+'-rigged.glb'),root=doc.getRoot()
 const prim=root.listMeshes()[0].listPrimitives()[0]
 const p=prim.getAttribute('POSITION'),uv=prim.getAttribute('TEXCOORD_0')
 const map=prim.getMaterial().getBaseColorTexture()
 const data=await sharp(map.getImage()).removeAlpha().raw().toBuffer()
 const [w,h]=map.getSize()
 const points=[]
 for(let i=0;i<p.getCount();i++){
   const [x,y,z]=p.getElement(i,[])
   if(y<y0||y>y0+.32||z<.011)continue
   const [u,v]=uv.getElement(i,[])
   const id=(Math.floor(u*w)+Math.floor(v*h)*w)*3
   points.push([Math.abs(x),y,z,Array.from(data.subarray(id,id+3)).map(x=>x.toString(16).padStart(2,'0')).join('')])
 }
 console.log(d,p.getMaxNormalized([]),p.getMinNormalized([]))
 for(let j=0;j<26;j++){
   const y=y0+j*.01
   const slice=points.filter(p=>Math.abs(p[1]-y)<.0055)
   console.log(Math.round(y*1000),...[.003,.036,.072].map(q=>{
     const [x,v,z,c]=slice.filter(p=>Math.abs(p[0]-q)<.0095).sort((a,b)=>b[2]-a[2])[0]||[0,0,0,'']
     return Math.round(z*1000)+' '+c
   }))
 }
}
