// Compare the outer ridge and the orientation of each ear to the 
// kitchen close-ups. No output from this tool is read by the game.
import fs from 'node:fs'
import {Matrix4,Vector3,Object3D} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const file=fs.readFileSync('art/Pip.glb')
const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
const frames=JSON.parse(fs.readFileSync('checks/'+(process.argv[2]||'aroma-p')+'/keys.json'))
const want={
 42:{R:[[152,363,202,418],[164,363],[184,384],[203,396],[170,394]],
     L:[[223,348,256,403],[234,348]]},
 106:{R:[[69,250,122,302],[76,251],[101,261],[120,271],[93,279]],
     L:[[155,231,181,288],[172,230]]}
}
for(const [k,goals] of Object.entries(want))for(const s in goals){
 const [bounds,peak,mid,edge,interior]=goals[s],{projection,parts}=frames[k],near=s==='R'
 const obj=new Object3D(),{e,p}=parts['Ear'+s]
 const eye=new Matrix4().fromArray(projection)
 const camera=new Vector3(0,0,-1).applyMatrix4(eye.clone().invert())
 const head=new Matrix4().fromArray(parts.Head.m),mat=new Matrix4(),mvp=new Matrix4(),v=new Vector3()
 const geom=scene.getObjectByName('Pinna'+s).geometry
 const f=geom.attributes.position,uv=geom.attributes.uv
 const outline=[],point=(x,y,z)=>new Vector3(x*(near?1:-1),y,z)
 for(let i=0;i<f.count;i++){
   if(uv.getX(i)>.998)outline.push(new Vector3().fromBufferAttribute(f,i))
 }
 const apex=point(.168,.301,-.033),helix=point(.03,.208,-.087),tragus=point(-.068,.154,-.045),centre=point(.055,.105,.033)
 const toScreen=v0=>{
   v.copy(v0).applyMatrix4(mvp)
   return [(1+v.x)*257,(1-v.y)*451]
 }
 const norm=(a,b)=>a.reduce((q,x,i)=>q+(x-b[i])**2,0)
 const s0=[...e.slice(0,3),...p],radius=[.84,.85,.89,.073,.081,.083]
 const loss=(state,log=false)=>{
   obj.rotation.set(...state.slice(0,3),e[3])
   obj.position.fromArray(state,3)
   obj.scale.fromArray(parts['Ear'+s].s)
   obj.updateMatrix()
   mat.multiplyMatrices(head,obj.matrix)
   mvp.multiplyMatrices(eye,mat)
   const dot=new Vector3(near?-.093:.093,.138,-1).transformDirection(mat)
       .dot(camera.clone().sub(centre.clone().applyMatrix4(mat)).normalize())
   let x=1e3,y=1e3,r=0,b=0
   for(const pt of outline){
     const [u,w]=toScreen(pt)
     x=Math.min(x,u);y=Math.min(y,w);r=Math.max(r,u);b=Math.max(b,w)
   }
   const coords=[x,y,r,b]
   const [tip,ridge,fold,membrane]=[apex,helix,tragus,centre].map(toScreen)
   if(log)console.log(log,'angle',dot.toFixed(2),'| box | tip | helix | edge | bowl',... [coords,tip,ridge,fold,membrane].map(p=>p.map(Math.round).join(',')))
   const ratio=near?.84:k==='42'?.55:.314
   const base=state.slice(3)
   const length=Math.hypot(base[0],base[1],base[2])
   return norm(bounds,coords)*1.21+norm(peak,tip)*(near?1.77:.91)+
      (near?.852*norm(ridge,mid)+.68*norm(fold,edge)+1.1*norm(membrane,interior):0)
       +Math.max(0,dot-ratio)**2*376+Math.min(0,dot-ratio)**2*1736+
       (length-.278)**2*6584+norm(base,[near?.189:-.189,.182,-.022])*1541+
       state.reduce((q,x,i)=>q+2.33*((x-s0[i])/radius[i])**2,0)
 }
 let state=s0,best=loss(s0,k+s)
 for(let i=0;i<16;i++){
   let cur=s0.map((x,j)=>x+(i===0?0:radius[j]*.931*Math.sin(i*41.533+j*18.911+i*j*4.421)))
   let val=loss(cur)
   for(let a=0;a<98;a++)for(let j=0;j<cur.length;j++){
      const q=cur[j],d=radius[j]*.314*Math.pow(.948,a)
      for(const sign of [-1,1]){
        const n=cur.slice();n[j]=q+d*sign
        const b=loss(n)
        if(b<val){cur=n;val=b}
      }
   }
   if(val<best){best=val;state=cur}
 }
 loss(state,' ')
 console.log('  ',state.map(x=>x.toFixed(3)).join(' '),'delta',state.map((x,i)=>(x-s0[i]).toFixed(3)).join(' '))
}
