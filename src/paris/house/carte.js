import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {carteGrip} from './grasp.js'
import {rot} from './posture.js'

const tau=Math.PI*2
const cherry='#832431',stamp='#c79451',cocoa='#4f2e22'
function print(outside,side){
 const art=document.createElement('canvas'),w=672,h=1092
 art.width=w;art.height=h
 const c=art.getContext('2d')
 const fill=c.createLinearGradient(0,h*.21,w,h*.73)
 fill.addColorStop(0,outside?'#672127':'#edcda1')
 fill.addColorStop(.42,outside?'#94293b':'#fff5d2')
 fill.addColorStop(1,outside?'#65121d':'#f8e4c4')
 c.fillStyle=fill;c.fillRect(0,0,w,h)
 // Pigment and linen slubs at the resolution of a close look.
 let seed=13
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 for(let i=0;i<35637;i++){
    c.fillStyle=random()<.37?'rgba(93,33,10,.124)':'rgba(239,202,152,.17)'
    c.fillRect(random()*w,random()*h,random()*4+1,random()*2+.6)
 }
 const gold=outside?'#ffd58a':stamp
 c.lineJoin=c.lineCap='round'
 for(const d of [27,36,53]){
    c.strokeStyle=gold;c.lineWidth=d===36?4:1.7
    c.strokeRect(d,d,w-2*d,h-2*d)
 }
 for(let i of [-1,1])for(let j of [-1,1]){
    c.save();c.translate(i<0?47:w-47,j<0?47:h-47)
    c.scale(-i,-j)
    c.beginPath();c.moveTo(0,88);c.quadraticCurveTo(4,8,94,0);c.arc(0,0,25,0,Math.PI/2);c.closePath();c.stroke()
    c.beginPath();c.arc(0,0,8,0,tau);c.fillStyle=gold;c.fill()
    c.restore()
 }
 function text(s,y,px,color=cocoa,mode='normal'){
   c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
   c.font=mode+' '+px+'px Georgia,serif';c.fillText(s,w/2,y,w-128)
 }
 function divider(y){
   c.save();c.translate(w/2,y);c.strokeStyle=gold;c.fillStyle=gold;c.lineWidth=2.6
   for(let i of [-1,1]){
     c.scale(-1,1);c.beginPath();c.moveTo(18,0);c.lineTo(132,0);c.bezierCurveTo(195,0,148,28,158,0);c.stroke()
   }
   c.rotate(Math.PI/4);c.fillRect(-7,-7,14,14);c.restore()
 }
 const trim=()=>{
   c.save();c.translate(w/2,0)
   c.beginPath()
   for(let i=0;i<5;i++){
      const r=13,dx=(i-2)*48,dy=215+8*Math.abs(i-2)
      for(let k=0;k<10;k++){
         const a=k*Math.PI/5,radius=k%2?r*.463:r
         const x=dx+Math.sin(a)*radius,y=dy-Math.cos(a)*radius
         if(!k)c.moveTo(x,y);else c.lineTo(x,y)
      }
      c.closePath()
   }
   c.fillStyle=gold;c.fill();c.restore()
 }
 if(outside){
   trim()
   c.save();c.translate(w/2,381);c.strokeStyle=gold;c.lineWidth=5
   c.beginPath();c.ellipse(0,0,101,116,0,0,tau);c.stroke()
   c.lineWidth=2;c.beginPath();c.ellipse(0,0,111,127,0,0,tau);c.stroke()
   c.lineWidth=5
   const hat=new Path2D('M-45 30 Q-107 -13 -46 -31 C-48 -83 48 -83 46 -31 Q107 -13 45 30 L40 57 Q0 73 -40 57Z M-43 30Q0 46 43 30M-27 34L-34 -8M-11 37L-14 -6M11 37L14 -6M27 34L34 -8')
   c.stroke(hat)
   for(let j=0;j<2;j++){
     c.scale(-1,1);c.lineWidth=3
     c.beginPath();c.moveTo(14,144);c.quadraticCurveTo(142,104,144,0);c.stroke()
     for(let i=0;i<9;i++){
        const a=.054+i*.145,x=144*Math.cos(a),y=144*Math.sin(a)
        c.beginPath();c.ellipse(x+10,y,7,19,a+.542,0,tau);c.fillStyle=gold;c.fill()
     }
   }
   c.restore()
   text('Gusteau’s',619,109,gold,'italic')
   divider(710);text('P  A  R  I  S',801,36,gold);text('La carte du soir',879,35,gold,'italic')
 }else{
   text('Gusteau’s',144,65,cherry,'italic');divider(210)
   const menu=side>0?[
     ['Les entrées','Velouté de potimarron','Crème de noisette','Pâté en croûte','Cornichons et moutarde'],
     ['Les poissons','Filet de sole meunière','Pommes vapeur','Bar en croûte de sel','Fenouil confit']
   ]:[
     ['Les plats','Confit de canard','Pommes sarladaises','Légumes du soleil','Coulis de poivrons'],
     ['Les douceurs','Tartelette au citron','Meringue dorée','Soufflé au chocolat','Glace à la vanille']
   ]
   for(let j=0;j<2;j++){
      const [title,a,b,d,e]=menu[j],y=284+j*348
      text(title,y,48,cherry,'italic')
      text(a,y+74,33);text(b,y+112,25,cocoa,'italic')
      text(d,y+184,33);text(e,y+221,25,cocoa,'italic')
      divider(y+294)
   }
   text('P  A  R  I  S',992,25,cherry)
 }
 const texture=new T.CanvasTexture(art)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
 return texture
}
export function carte(parent,m,scale){
 const root=new T.Group()
 root.name='La carte'
 parent.add(root)
 const half=.129,h=.209,yaw=.12,gap=scale*carteGrip.half
 const board=new RoundedBoxGeometry(half,h,gap*2,2,.00124)
 const plane=new T.PlaneGeometry(half-.002,h-.002)
 const back=m.light(new T.MeshStandardMaterial({map:print(true),roughness:.514,metalness:.165}),'guest')
 const leather=m.light(new T.MeshStandardMaterial({color:0x67202b,roughness:.59}),'guest')
 for(const s of [-1,1]){
    const side=new T.Group()
    side.rotation.y=s*yaw;root.add(side)
    const leaf=new T.Mesh(board,leather)
    leaf.position.x=s*half*.5;leaf.castShadow=true;side.add(leaf)
    for(const z of [1,-1]){
       const paper=z>0?back:m.light(new T.MeshStandardMaterial({map:print(false,s),roughness:.851}),'guest')
       const piece=new T.Mesh(plane,paper)
       piece.position.set(s*half*.5,0,z*(gap+.00013));piece.receiveShadow=true
       if(z<0)piece.rotation.y=Math.PI
       side.add(piece)
    }
 }
 const binding=new T.Mesh(new T.CylinderGeometry(.00362,.00362,h,12),leather)
 root.add(binding)
 return {root,half,turn:s=>rot(0,yaw*s)}
}
