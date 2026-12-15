import * as T from 'three'
import {random} from './map.js'
const loader=new T.TextureLoader()
// Three texture clones reference the same image source. Assign that
// source to materials immediately and wait only at the first render.
export function textureBatch(){
 const pending=[]
 let failure
 function load(url){
    let map
    pending.push(new Promise(resolve=>{
       map=loader.load(url,texture=>{
          texture.image.decode?.().catch(()=>{})
          resolve()
       },undefined,()=>{
          failure??=new Error('Unable to load a texture')
          resolve()
       })
    }))
    return map
 }
 async function ready(){
    await Promise.all(pending)
    if(failure)throw failure
 }
 return {load,ready}
}
export async function loadMap(url){
 const map=await loader.loadAsync(url)
 // Image load can precede decoding. Start the latter while the meshes
 // are being built, leaving WebGL's normal upload path as the fallback.
 map.image.decode?.().catch(()=>{})
 return map
}
export function texture(w,h,fn,repeat=false){
 const c=document.createElement('canvas')
 c.width=w;c.height=h;fn(c.getContext('2d'),w,h)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}
function line(ctx,x,y,u,v,color,width=1){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
}
function rect(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function wash(ctx,x,y,w,h,a,b){
 const f=ctx.createLinearGradient(x,y,x,y+h);f.addColorStop(0,a);f.addColorStop(1,b);rect(ctx,x,y,w,h,f)
}
function arc(ctx,x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
function flecks(ctx,w,h,n,rng){
 for(let i=0;i<n;i++){
  rect(ctx,rng()*w,rng()*h,.8+1.8*rng(),.5+1.2*rng(),rng()<.5?'#11092616':'#fff3d91d')
 }
}
const names=['FLEURS','BRASSERIE','LE BON PAIN','LA LUNE','CHOCOLAT','ÉPICERIE','CAFÉ DES ARTS','LIBRAIRIE','ATELIER','MAISON BLANCHE','LE BISTROT','PATISSERIE']
// The same deterministic paint instructions also generate the emissive layer.
// Thin ledges and projecting balconies are added as real geometry in the city.
export function elevation(emission=false){
 const rng=random(788)
 return texture(2048,1920,(c,w,h)=>{
  const wall=['#d8b397','#ead2b2','#c8bcae','#c79177','#c7a691','#ddd2c5']
  for(let n=0;n<12;n++){
    c.save();c.translate(n%4*512,(n/4|0)*640)
    const col=wall[n%6],dark=['#524938','#614543','#464054','#492a33','#3b4744','#53424f'][n%6]
    const store=['#39544c','#8a3937','#635246','#40536a','#743636','#515036'][n%6]
    rect(c,0,0,512,640,emission?'#000':col)
    if(!emission){
      for(let j=0;j<25;j++){
        const y=j*26
        for(let i=-1;i<8;i++){
          const x=i*72+(j%2)*36
          rect(c,x,y,71.4,25.4,(j*81+i*51+n)%5===0?'#3423210b':'#fffacf0f')
          rect(c,x,y,1,26,'#70463958')
        }
        rect(c,0,y,512,1.25,'#77514582');rect(c,0,y+1.5,512,1.1,'#fffbff5d')
      }
      wash(c,0,2,512,50,'#332032b1','#46263500')
      for(const x of [2,496])for(let j=0;j<21;j++)rect(c,x,j*26,15,24,'#ffffff2f')
    }
    const columns=n%3===0?4:n%3===1?5:6,dx=476/columns
    const rows=n%4===0?4:5,dy=510/rows
    for(let j=0;j<rows;j++){
      let y=6+j*dy
      if(!emission){
        wash(c,0,y+dy-3,512,10,'#3319259e','#55333100')
        rect(c,0,y+dy-6,512,4,'#dfcab3')
      }
      for(let i=0;i<columns;i++){
        const cx=18+(i+.5)*dx,x=cx-dx*.252,wy=y+dy*.154,bw=dx*.504,bh=dy*.684
        const lit=rng()>.49,glow=rng(),curtain=rng(),plants=rng(),r=rng()
        const wood=emission?'#000':dark
        if(!emission){
          wash(c,x-8,wy-8,bw+16,bh+20,'#402b39a9','#75453722')
          rect(c,x-5,wy-5,bw+10,bh+10,'#f0dbc2');rect(c,x-2,wy-2,bw+4,bh+5,dark)
          if(j===1||n===2||j===3&&n%2===0){
           rect(c,x-7,wy-9,bw+14,3.5,'#fff1ce');rect(c,x-7,wy-6,bw+14,2.7,'#816253')
           rect(c,cx-3,wy-9,6,8,'#edcead')
          }
        }
        if(lit){
          wash(c,x+1,wy+1,bw-2,bh-2,glow>.5?'#ffb363':'#d58b46',glow>.66?'#fff2ba':glow>.28?'#ffd28b':'#f08b41')
          rect(c,x+2,wy,bw-3,4,'#4d272746')
          if(curtain>.25){
           for(const s of [-1,1]){
            c.beginPath();c.moveTo(cx+s*bw/2,wy);c.lineTo(cx+s*bw*.15,wy)
            c.quadraticCurveTo(cx+s*bw*.21,wy+bh*.36,cx+s*bw*.417,wy+bh*.59);c.lineTo(cx+s*bw*.31,wy+bh);c.lineTo(cx+s*bw/2,wy+bh)
            c.closePath();c.fillStyle=curtain>.68?'#8f271b8e':'#ffcc7968';c.fill()
           }
          }
          if(r>.61){rect(c,cx-1,wy,2,.26*bh,'#73433373');arc(c,cx,wy+.27*bh,4,'#fff3ce')}
          if(plants>.67)rect(c,x,wy+bh*.8,bw*.53,bh*.2,'#663a2e75')
        }else if(!emission){
          wash(c,x,wy,bw,bh,'#292740','#506782')
          rect(c,x+3,wy+3,3,bh-4,'#aeabb752')
        }
        for(let k=1;k<3;k++)rect(c,x,wy+bh*k/3,bw,1.8,wood)
        rect(c,cx-1.6,wy,3.2,bh,wood)
        rect(c,x-5,wy+bh,bw+10,6,emission?'#000':'#eee1ca')
        if((j+n)%2===1||j===2||n%3===0){
         const y1=wy+bh*.79
         const col=emission?'#000':'#392e39'
         rect(c,x-5,y1,bw+10,2.6,col);rect(c,x-5,wy+bh-4,bw+10,2,col)
         for(let k=-1;k<=7;k++){
           const bx=x+k*bw/7
           line(c,bx,y1,bx,wy+bh,col,1.26)
           if(!(k%2))arc(c,bx,y1+7,1.83,col)
         }
         if(!emission)rect(c,x-6,y1-1.8,bw+12,1.9,'#e9f3ff')
        }
      }
    }
    rect(c,0,516,512,124,emission?'#000':store)
    for(let j=0;j<5;j++){
      const x=16+j*98
      wash(c,x,548,81,76,'#ffae64','#a95236')
      rect(c,x,603,81,20,'#2d152493')
      rect(c,x+39,548,4,76,emission?'#000':dark)
      rect(c,x,562,81,4,emission?'#000':dark)
      for(let k=0;k<4;k++)arc(c,x+9+19*k,601,5+k%3,'#613e31b3')
    }
    c.font='bold 20px Georgia';c.textAlign='center';c.fillStyle=emission?'#8e5018':'#ffdd9e'
    c.fillText(names[n].split('').join('  '),256,538)
    if(!emission){
     rect(c,0,514,512,4,'#332630');rect(c,0,627,512,13,dark)
     rect(c,0,3,512,4,'#f7f8ff');rect(c,0,546,512,3,'#af8959')
     const r=random(4167+n);flecks(c,512,640,8500,r)
    }
    c.restore()
  }
 })
}
export function roofMap(){
 return texture(1024,1024,(c,w,h)=>{
  const rng=random(372),cols=['#536480','#525876','#4e6083','#485b72','#516486']
  rect(c,0,0,w,h,'#1a2138')
  for(let j=0;j<12;j++)for(let i=-1;i<10;i++){
    const x=i*102.4+(j%2)*51.2,y=j*1024/12
    rect(c,x+1,y+1,101,83,cols[Math.floor(rng()*5)])
    wash(c,x+2,y+1,100,38,'#18142869','#06183100');rect(c,x+2,y+82,99.5,1.2,'#9aabca')
    line(c,x+2,y+2,x+2,y+81,'#bccced57',2)
    for(let k=0;k<27;k++)rect(c,x+1+95*rng(),y+2+80*rng(),1+rng()*5,1.55,'#d9e6ff22')
  }
  flecks(c,w,h,52000,rng)
 },true)
}
export function pavement(){
 return texture(512,512,(c,w,h)=>{
  const rng=random(18)
  rect(c,0,0,w,h,'#212333')
  for(let j=0;j<24;j++)for(let i=-1;i<16;i++){
    const x=i*32+(j%2)*16,y=j*512/24
    rect(c,x+.8,y+1.5,30.5,19.2,['#514957','#625465','#494554','#565667','#484452'][Math.floor(5*rng())])
    rect(c,x+.8,y+1,29.4,1.15,'#c5ccd34a')
  }
  flecks(c,w,h,22039,rng)
 },true)
}
export function halo(){
 return texture(96,96,(c,w,h)=>{
  const g=c.createRadialGradient(48,48,0,48,48,48)
  for(const [k,a] of [[0,1],[.12,.65],[.29,.32],[.57,.095],[1,0]])g.addColorStop(k,'rgba(255,255,255,'+a+')')
  rect(c,0,0,w,h,g)
 })
}
export function signMap(str){
 return texture(1024,176,(c,w,h)=>{
   rect(c,0,0,w,h,'#541f27')
   c.lineWidth=3;c.strokeStyle='#c79047';c.strokeRect(10,8,1004,160);c.strokeRect(16,14,992,148)
   c.font='italic bold 88px Georgia';c.textAlign='center';c.fillStyle='#ffdfa2'
   c.fillText(str,w/2,117,w-80)
 })
}
