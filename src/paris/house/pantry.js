import {etiquette} from './etiquette.js'
import {liquidName} from '../cuisine/physics.js'
import * as T from 'three'
import {pastry} from './croissant.js'
import {texture} from '../materials.js'
import {hue} from './palette.js'
import {grid,mesh,tau,half} from './workshop.js'

export function cruets(k,glass,shape){
 const {m,drum,put,shade}=k
 const label=mesh('papeterie',()=>new T.CylinderGeometry(1,1,1,64,1,true))
 const paper=[etiquette(m,false),etiquette(m,true)]
 return (x,y,z,H=.269,color=0x43521e)=>{
   const red=liquidName({kind:'cruet',x,z,args:[x,y,z,H,color]})==='wine',r=.147*H
   put(shape,red?0x350f17:color,x,y,z,r,H,r,glass)
   drum(0x491606,x,y+.903*H,z,r*.203,H*.032,m.satin)
   k.ring(red?0x741928:0x3e4f1a,x,y+H*.987,z,r*.281,r*.281,m.gold)
   k.ring(red?0xa85539:0xb98c47,x,y+H*.846,z,r*.316,r*.316,m.gold,undefined,0)
   k.ring(red?0x230e11:0x26351c,x,y+H*.036,z,r*.932,r*.932,glass,undefined,2)
   drum(red?0x6e1c1b:0x892a1a,x,y+H*.864,z,r*.312,H*.12,m.satin)
   drum(0xc99c51,x,y+H*.912,z,r*.337,H*.008,m.gold)
   put(label,0xffffff,x,y+H*.328,z,r*1.019,H*.324,r*1.019,paper[+red],[0,Math.PI+(x===-1.226?2.689:x===-1.326?.977:x>0?-.337:.344),0])
   // Contact shadows follow the base while the bottle moves.
 }
}
export function linen(k){
 const {m,put,shade,pillow}=k
 const map=texture(1024,682,(ctx,w,h)=>{
    ctx.fillStyle='#fff3e2';ctx.fillRect(0,0,w,h)
    for(let axis=0;axis<2;axis++){
       for(let j=0;j<17;j++){
          ctx.fillStyle='#be1321a1';ctx.fillRect(j*68,0,34,w)
          ctx.fillStyle='#80132044';ctx.fillRect(j*68+3,0,2,w)
       }
       ctx.transform(0,1,1,0,0,0)
    }
    for(let j=0;j<1024;j+=3){
       ctx.fillStyle='#59232027';ctx.fillRect(0,j,w,1);ctx.fillRect(j,0,1,h)
       ctx.fillStyle='#fffada39';ctx.fillRect(0,j+1,w,1);ctx.fillRect(j+1,0,1,h)
    }
    ctx.strokeStyle='#fffde4';ctx.lineWidth=4;ctx.setLineDash([8,5])
    ctx.strokeRect(8,8,1008,666)
 })
 const gingham=m.light(new T.MeshStandardMaterial({map,bumpMap:m.linen.bumpMap,bumpScale:.0012,roughness:.91,side:T.DoubleSide}))
 const folded=mesh('serviette',()=>grid(47,37,(u,v)=>{
    const border=Math.pow(Math.abs(2*u-1),9)
    const roll=(.5+.5*Math.cos(4.4*u+1.4*v))*.024*Math.pow(1-v,6)
    const lift=.0039*Math.sin(26*u+4.1*v)+.0016*Math.cos(52*u-8*v)
    const ripple=lift*(.371+.824*border)+roll
    return [(u-.5)*.318+.004*Math.cos(v*11),ripple-.0067*border-.0059*(2*v-1)**10,(.5-v)*.214+.006*Math.sin(u*8)]
 }))
 // Three runs of the same cloth are joined around rolled ends. Continuous
 // weave coordinates follow both folds instead of starting again per layer.
 const teaMap=texture(1120,2016,(c,w,h)=>{
    c.fillStyle='#fff1d2';c.fillRect(0,0,w,h)
    for(let i=0;i<2;i++){
       for(let j=0;j<13;j++){
          const x=253*j-79
          c.fillStyle='#a40019a3';c.fillRect(x,0,126,h)
          for(const v of [0,3,121,124]){
             c.fillStyle=v%2?'#fff4c131':'#76101765'
             c.fillRect(x+v,0,1.7,h)
          }
       }
       for(let j=0;j<=h;j+=3){
          c.fillStyle=j%2?'#57141120':'#ffe8c834'
          c.fillRect(j,0,1,h)
       }
       c.transform(0,1,1,0,0,0)
    }
    // Overlap of a red warp and red weft creates a dense red square.
    for(let i=0;i<5;i++)for(let j=0;j<9;j++){
       c.fillStyle='#94001d9c';c.fillRect(253*i-79,253*j-79,126,126)
    }
    c.setLineDash([13,7]);c.lineWidth=3.1;c.strokeStyle='#ffebc790';c.strokeRect(16,16,w-32,h-32)
 })
 const cotton=m.light(new T.MeshStandardMaterial({map:teaMap,bumpMap:m.linen.bumpMap,bumpScale:.00083,side:T.DoubleSide,roughness:.863}))
 const towel=mesh('folded cloth',()=>{
    const g=grid(57,91,(u,v)=>{
       const t=v*91
       let z,h
       if(t<=25){z=-.094+.191*t/25;h=.0028}
       else if(t<=33){
          const a=(t-25)*Math.PI/8
          z=.097+.0072*Math.sin(a);h=.00715-.00435*Math.cos(a)
       }else if(t<=58){z=.097-.188*(t-33)/25;h=.0115}
       else if(t<=66){
          const a=(t-58)*Math.PI/8
          z=-.091-.0076*Math.sin(a);h=.01585-.00435*Math.cos(a)
       }else{z=-.091+.186*(t-66)/25;h=.0202}
       const q=2*u-1
       const hem=Math.exp(-((Math.abs(q)-.967)**2)*1700)
       const wave=.0026*Math.sin(18*u+6*z)+.0017*Math.sin(37*u-17*z)+.0019*Math.sin(11*u+12*z)
       const kick=(.5+.5*Math.cos(19*u+5.71*z))*(.0031+.0088*q**8)
       // A pressed doubled hem rises over the rolled corner then falls
       // back toward the worktop. Keep the lower ply on the bench.
       const lip=Math.max(0,(z+.095)*5.26)
       const flip=.0208*(.67+u**5)*lip**4*Math.sin(.088+2.963*lip)*v*v
                    +.012*Math.exp(-((u-.887)**2)*164)*Math.max(0,v-.6)*2.5
       return [.314*(u-.5)+.0031*Math.sin(z*29-1.67*v)+.004*v,
          Math.max(.00004,h+(.395+v)*wave+kick+.00121*hem+flip),
          z+.0032*Math.cos(11*u+1.321*v)-.0054*q**4]
    })
    // Lay out the yarn by distance, reserving the tight arcs only the
    // small amount of fabric that actually wraps around the radius.
    const uv=g.attributes.uv
    g.computeBoundingBox()
    g.translate(0,-g.boundingBox.min.y-.000014,0)
    for(let j=0;j<=91;j++){
       const arc=j<=25?j:j<=33?25+.278*(j-25):j<=58?27.224+j-33:j<=66?52.224+.278*(j-58):54.448+j-66
       for(let i=0;i<58;i++)uv.setY(j*58+i,arc/79.448)
    }
    return g
 })
 return (x,y,z,angle=.11,w=1,d=1)=>{
    if(d<.8){
       put(towel,0xfffcf8,x,y,z,w,1,d,cotton,[0,angle,0])
       shade(x,y,z,.537*w,.377*d,true,0x261613,angle)
       return
    }
    for(let i=0;i<3;i++){
      pillow(i%2?0xd74747:0xffe6c9,x+.0006*i,y+.0037+i*.007,z,(.309-.002*i)*w,.0078,.205*d,m.linen,[0,angle+i*.002,0])
      put(folded,0xfff9f4,x-.0016*i,y+.009+i*.0078,z,w,1,d,gingham,[0,angle+.017*i,0])
    }
    shade(x,y,z,.537*w,.377*d,true,0x261613,angle)
 }
}
function baton(){
 const g=grid(112,24,(u,v)=>{
    const t=u*2-1,a=tau*v,s=Math.sin(a),c=Math.cos(a)
    const size=Math.max(0,1-t**6)**.47
    const cut=Math.min(1,Math.abs(2*((u+.045*s)*6%1)-1))
    const slash=c>.56&&Math.abs(t)<.886?Math.exp(-21*cut*cut)*(c-.56)*.467:0
    return [t,size*(c*.989+.051*Math.cos(3*a+t*4))*(1-slash)+.077*t*t,size*(-s+.051*Math.sin(a*4+u*39))]
 })
 return g
}
export function bakery(k,food){
 const {put,shade}=k
 const loaf=mesh('flûte',baton),roll=mesh('feuilletage',pastry)
 const long=(x,y,z,angle=0)=>{
    put(loaf,0xffe2a1,x,y+.041379,z,.261,.039,.044,food.crust,[.021,angle,.03])
    shade(x,y,z,.687,.16,false,0x3f140c,angle)
 }
 const crescent=(x,y,z,angle=0,s=1)=>{
    put(roll,0xffefd5,x,y,z,.091*s,.034*s,.086*s,food.pastry,[0,angle,0])
    shade(x,y,z,.211*s,.126*s,false,0x431c11,angle)
 }
 return {long,crescent}
}

// A broad leaf with a sunken midrib, five branches on each side and a
// rolled outer margin. Follow the same curves in geometry and pigment.
function leafMaterial(m){
 const material=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.377})
 material.customProgramCacheKey=()=>'sweet-leaf'
 material.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 leafST;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    leafST=uv;`)
    s.fragmentShader='varying vec2 leafST;\n'+s.fragmentShader.replace('#include <map_fragment>',`
       float side=leafST.x*2.-1.;
       float vein=abs(side),t=leafST.y;
       float path=5.31*t-1.081*vein*vein-.351*vein+.13*side;
       float line=abs(fract(path+.5)-.5);
       float antialias=max(.017,fwidth(path));
       float branch=(1.-smoothstep(.008,.029+antialias,line))*(1.-smoothstep(.51,.92,vein));
       float mid=(1.-smoothstep(.007,.032+fwidth(side),vein))*(1.-smoothstep(.54,.97,t));
       float margin=smoothstep(.912,1.,vein);
       float fleck=sin(81.*t+21.*side)*sin(56.*side-17.*t);
       float fold=.667+.142*smoothstep(.02,.331,line)+.271*sin(t*3.14);
       vec3 chlorophyll=diffuseColor.rgb*(fold+.058*fleck)*vec3(.89,1.028,.707);
       diffuseColor.rgb=mix(chlorophyll,vec3(.52,.699,.107),.22*branch+.411*mid+.09*margin);
    `).replace('#include <opaque_fragment>',`
       // Thin margins transmit the warm room light. Grazing reflections
       // on the waxy skin pick out the curved shoulders beside each vein.
       vec3 lambert=inverseTransformDirection(normal,viewMatrix);
       vec3 key=normalize(vec3(.418,.797,.297));
       vec3 H=normalize(mat3(viewMatrix)*key+normalize(vViewPosition));
       float broad=pow(max(.0,dot(normal,H)),11.);
       float hot=pow(max(.0,dot(normal,H)),71.);
       float facing=.43+.57*abs(dot(lambert,key));
       outgoingLight+=diffuseColor.rgb*(.367+.771*facing)*(.38+.62*fold);
       outgoingLight+=vec3(.548,.649,.149)*(.071*margin+.182*mid+.117*branch+.136*max(.0,-dot(lambert,key)));
       outgoingLight+=vec3(.962,.974,.611)*(.158*broad+.332*hot)*(.648+.352*fold);
       #include <opaque_fragment>`)
 }
 return m.light(material)
}

export function herbs(k,rng){
 const {m,put,ring,shade,bar,drum}=k
 const leaves=Array.from({length:4},(_,i)=>mesh('basil leaf '+i,()=>grid(16,25,(u,v)=>{
   const side=2*u-1,vein=Math.abs(side),s=Math.max(.0001,Math.sin(v*Math.PI))
   const path=5.31*v-1.081*vein*vein-.351*vein+.13*side
   const swell=.5-.5*Math.cos(path*tau)
   const w=(.293+.035*Math.cos(i))*s**.819*(1.113-.266*v)
   const curl=.19*Math.sin(3.47*v+.798*i)*v+.04*side*Math.sin(tau*v+.673*i)
   const fold=.113*Math.sin(Math.PI*vein**.617)-.129*vein*vein+.032*swell
   const ripple=.012*Math.sin(36*v+.923*i)*vein**2
   const shoulder=.424*Math.sin(v*2.854)-.341*v*v+.035*i*v
   return [side*w*(.981+.042*swell)+.06*s*Math.sin(3*v+i),shoulder+s*(fold+ripple)+curl,v]
 })))
 const plant=leafMaterial(m)
 const pot=mesh('herb pot',()=>new T.CylinderGeometry(.084,.059,.117,48))
 return (x,y,z,n=16,H=.193,scale=1)=>{
    put(pot,0xf59b73,x,y+.0586*scale,z,scale,scale,scale,z< -6?m.lowCopper:m.copper)
    for(const Y of [.008,.108,.12])ring(hue.old,x,y+Y*scale,z,scale*(Y<.02?.062:.084),scale*(Y<.02?.062:.084),m.gold)
    drum(0x302014,x,y+.117*scale,z,.079*scale,.007,m.flat)
    const N=Math.ceil(n*.481)
    for(let i=0;i<N;i++){
       const a=i*2.39996+rng()*.182,sin=Math.sin(a),cos=Math.cos(a)
       const radius=.076*scale*Math.sqrt((i+.25)/N)
       const h=H*(.79-.357*i/N+.156*rng()),X=x+sin*radius,Z=z+cos*radius,Y=y+.116*scale+h
       bar(0x567426,[x+.287*radius*sin,y+.116*scale,z+.287*radius*cos],[X,Y,Z],.0019,m.flat)
       for(let j=0;j<4;j++){
         const l=(.071+rng()*.04)*Math.sqrt(scale)
         const theta=a+(j===0?.056:j===1?1.277:j===2?-1.169:2.869)+rng()*.426
         const b=j===0?.651:.987-.219*j
         const pitch=j===0?.072:-.098-rng()*.611
         const dx=x+radius*sin*(.29+.71*b),dz=z+radius*cos*(.29+.71*b),dy=y+.116*scale+h*b
         const rot=[pitch,theta,rng()*.962-.48,'YXZ']
         put(leaves[(i+j)%4],[0x416128,0x3e6919,0x446521,0x537620,0x2f5118][(i*3+j)%5],dx,dy,dz,l,l*.738,l,plant,rot)
       }
    }
    shade(x,y,z,.289*scale)
 }
}
