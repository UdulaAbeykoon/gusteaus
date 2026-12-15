import * as T from 'three'
import {horloge} from './horloge.js'
import {texture} from '../materials.js'
import {random} from '../map.js'
import {base,east,west,pass,depth,sky,vault,northGlass,southGlass} from './layout.js'
import {ledge,reveal} from './mise.js'
import {frenchDoors} from './casement.js'
import {aroundWell} from './lift.js'
import {pendants} from './lights.js'
import {hue as h} from './palette.js'
import {tau,half,mesh,grid,lathe} from './workshop.js'
const oak=0xcda67a,wood=0xebc79b
function signCanvas(label){
  return texture(1536,360,(c,w,height)=>{
    c.fillStyle='#35171d';c.fillRect(0,0,w,height)
    const cor=c.createLinearGradient(0,0,0,height)
    cor.addColorStop(0,'#491927');cor.addColorStop(.48,'#822633');cor.addColorStop(1,'#411521')
    c.fillStyle=cor;c.fillRect(8,8,w-16,height-16)
    c.strokeStyle='#e6b365'
    for(const k of [20,29]){
      c.lineWidth=k===20?4:1.5
      c.strokeRect(k,k,w-k*2,height-k*2)
    }
    c.textAlign='center'
    c.font='italic bold 196px Georgia, serif'
    c.fillStyle='#250f19';c.fillText(label,w/2+4,234,w*.838)
    const gilt=c.createLinearGradient(0,61,0,252)
    gilt.addColorStop(0,'#f9c87b');gilt.addColorStop(.56,'#fff3be');gilt.addColorStop(1,'#e6a04f')
    c.fillStyle=gilt;c.fillText(label,w/2,226,w*.838)
    c.font='30px Georgia';c.fillText('P    A    R    I    S',w*.5,302)
    for(const s of [-1,1]){
      c.beginPath();c.moveTo(w*.5+s*152,292);c.lineTo(w*.5+s*433,292);c.stroke()
      c.save();c.translate(w*.5+s*619,167);c.rotate(.786);c.fillRect(-13,-13,26,26);c.restore()
    }
  })
}
function opening(w,z0,y0){
 return mesh('spandrel'+[w,z0,y0],()=>{
    const s=new T.Shape();s.moveTo(-w,0);s.lineTo(-w,y0);s.lineTo(w,y0);s.lineTo(w,0)
    for(let j=0;j<=38;j++)s.lineTo(w*Math.cos(j*Math.PI/38),z0*Math.sin(j*Math.PI/38))
    return new T.ExtrudeGeometry(s,{depth:.239,bevelEnabled:false})
 })
}
// The preparation casement can be seen just above the steel splashback.
// Give the lower pane its own arched ventilation light and pivot catches.
function transom(k,x0,Z){
 const {box,bar,edge,arc,m,orb,ring,flat,put}=k
 const y=1.414,z=Z+.023,width=.6095
 const frame=0x9a6651
 // A central casement is twice as wide and clear down to the ledge.
 const mid=x0+2*width
 flat(0x7793e2,mid-.178,1.538,z-.021,1.525*width,.962,m.coolPane)
 for(const sign of [-1,1]){
   edge(frame,mid+sign*width,1.356,z,.028,.604,.063,m.cherry)
   edge(h.old,mid+sign*(width-.013),1.36,z,.006,.597,.056,m.gold)
 }
 // Low arched light over the pastry ledge. A tiled reveal hides the
 // wall anchors for the pan rail and provides room for the moving sash.
 const left=x0+.092,right=x0+width,midX=(left+right)/2
 const bottom=ledge-.005,top=bottom+(3.48-bottom)/4
 const c=1.411,r=(right-left)*.5,archRise=.055
 // Extruding a single footprint keeps the corner closed where the
 // timber and the two faces of the tiled backing meet.
 const {x:X,z:F,run,fall,top:cap}=reveal
 const cheek=mesh('pastry return',()=>{
    const frame=new T.Shape()
    frame.moveTo(X-run,6.682);frame.lineTo(left,6.682)
    frame.lineTo(left,-F);frame.lineTo(X,-F)
    frame.lineTo(X-run,-F-fall);frame.closePath()
    return new T.ExtrudeGeometry(frame,{depth:cap-.939,bevelEnabled:false})
 })
 put(cheek,0xfffcf1,0,.939,0,1,1,1,m.tile,[-half,0,0])
 edge(0xf7e3c9,X-run,(cap+.939)/2,F+fall,.016,cap-.939,.016,m.marble)
 bar(h.old,[X-run,cap,F+fall],[X,cap,F],.006,m.gold)
 bar(h.old,[X,cap,F],[left,cap,F],.006,m.gold)
 edge(0xcd8f6e,left-.013,(bottom+top)/2,z,.046,top-bottom,.08,m.cherry)
 const arch=mesh('lowTransom',()=>{
    const outline=new T.Shape()
    outline.moveTo(-r,0);outline.lineTo(-r,top-c)
    outline.lineTo(r,top-c);outline.lineTo(r,0)
    for(let j=0;j<=48;j++)outline.lineTo(r*Math.cos(j*tau/96),archRise*Math.sin(j*tau/96))
    return new T.ExtrudeGeometry(outline,{depth:.046,bevelEnabled:false})
 })
 put(arch,0xfdf9ed,midX,c,z-.023,1,1,1,m.tile)
 // A jamb between the small pastry window and the tall central lights.
 const jamb=right+.083
 box(0xfffdf8,jamb,(top+bottom)/2,z-.014,.121,top-bottom,.112,m.tile)
 for(const s of [-1,1]){
    const x=jamb+s*.062
    edge(0xe9c498,x,(top+bottom)/2,z+.042,.013,top-bottom,.024,m.marble)
    edge(0xa37455,x+s*.006,(top+bottom)/2,z+.048,.0036,top-bottom,.018,m.gold)
 }
 arc(midX,c,z+.02,r,archRise,.012,0xe1b38b,m.cherry)
 arc(midX,c,z+.026,r-.002,archRise-.007,.0017,h.old,m.gold)
 const cross=1.408
 edge(0xe6b288,midX,cross,z,r*2,.008,.023,m.cherry)
 edge(h.old,midX,cross-.003,z+.011,r*2,.0011,.006,m.gold)
 for(const [u,wide] of [[0,.022],[.419,.0096],[.821,.011]]){
    const x=left+2*r*u,ceiling=c+archRise*Math.sqrt(Math.max(0,1-(2*u-1)**2))
    edge(0xd29e7b,x,(ceiling+bottom)*.5,z,wide,ceiling-bottom,.031,m.cherry)
    box(0xc69872,x-.003,(ceiling+bottom)*.5,z+.016,.003,ceiling-bottom,.006,m.cherry)
 }
 flat(0x456fd6,midX,(bottom+top)*.5,z-.021,r*2,top-bottom,m.coolPane)
 for(let j of [3]){
    const X=x0+width*(j+.5)
    arc(X,y,z,width*.473,.074,.0091,frame,m.cherry)
    arc(X,y,z-.003,width*.472,.085,.0022,h.brass,m.gold)
    for(const s of [-1,1]){
      const x=X+s*(j===0&&s<0?.087:.129)
      edge(frame,x,1.277,z,.012,.399,.023,m.cherry)
      box(0xb1773f,x+s*.008,1.277,z+.002,.0025,.344,.018,m.gold)
      edge(h.old,x,1.137,z+.012,.023,.031,.006,m.gold)
      orb(0xe9ba65,x,1.14,z+.019,.006,.008,.005,m.gold)
      bar(h.old,[x,1.14,z+.023],[x+s*.024,1.141,z+.027],.003,m.gold)
      bar(h.old,[x+s*.024,1.14,z+.027],[x+s*.029,1.127,z+.027],.0046,m.gold)
    }
    edge(frame,X,y,z,width,.012,.021,m.cherry)
    edge(wood,X,1.491,z-.005,width,.026,.033,m.cherry)
    edge(h.old,X,y-.011,z+.007,width,.0037,.011,m.gold)
    flat(0x476693,X,1.296,z-.011,width-.046,.368,m.coolPane)
 }
}
function windowWall(k,sign){
 const {box,edge,bar,put,flat,drum,orb,arc,m}=k
 const north=sign<0,z=depth*sign,Z=z-sign*.155,face=north?0:Math.PI
 const mid=3.48,a=.665,r=north?1.219:1.065
 const windows=north?northGlass:southGlass
 const gaps=windows.map(x=>[x-r,x+r])
 if(!north)gaps.splice(2,0,[-1.269,1.269])
 let from=pass
 for(let [left,right] of [...gaps,[east,east]]){
   const w=left-from
   if(w>0)box(0xffffff,(from+left)/2,sky/2,z,w,sky,.245,m.tile)
   from=right
 }
 if(!north)box(0xffffff,0,(sky+2.855)/2,z,2.54,sky-2.855,.245,m.tile)
 for(const x of windows){
   const y0=north&&x< -4?ledge-.005:1.076
   box(0xffffff,x,y0/2,z,2*r,y0,.25,m.tile)
   put(opening(r,a,sky-mid),0xffffff,x,mid,z-.119,1,1,1,m.tile)
   arc(x,mid,Z,r,a,.073,oak,m.cherry)
   arc(x,mid,Z-sign*.016,r+.112,a+.135,.045,0xdfc797,m.flat)
   arc(x,mid,Z+sign*.008,r-.091,a-.071,.027,h.old,m.gold)
   const open=north&&x>4
   const casement=north&&x< -4
   if(casement)transom(k,x-r,Z)
   for(const s of [-1,1]){
      const xx=x+s*r,fillet=casement&&s<0?.316:1
      const heel=casement&&s<0?y0+(mid-y0)/4:y0
      edge(wood,xx,(mid+heel)*.5,Z,.136*fillet,mid-heel+.03,.211,m.cherry)
      box(oak,xx-s*.089*fillet,(mid+heel)*.5,Z,.031,mid-heel+.044,.168,m.cherry)
      box(h.old,xx-s*.118*fillet,(mid+heel)*.5,Z-sign*.006,.012,mid-heel+.044,.128,m.gold)
      edge(0xe5cfa1,xx+s*.037,mid,Z,.237,.128,.283,m.marble)
      edge(0xe5cfa1,xx+s*.037,mid+.053,Z,.253,.036,.302,m.marble)
   }
   edge(wood,x,mid,Z,2*r+.106,.103,.193,m.cherry)
   // The shallow bottom rail of the guard sash sits behind the pastry shelf.
   edge(wood,x,y0+.014,Z,2*r+.112,.052,casement?.087:.231,m.cherry)
   edge(0xfff3e1,x+(casement?.106:0),y0-.031,Z-sign*(north?.012:.1),2*r+(casement?.268:.48),.069,north?.221:.499,m.marble)
   edge(h.brass,x+(casement?.103:0),y0-.059,Z-sign*(north?.119:.336),2*r+(casement?.208:.414),.018,.038,m.gold)
   for(let n=1;n<6;n++){
      const q=n*Math.PI/6
      bar(oak,[x,mid,Z],[x+Math.cos(q)*r,mid+Math.sin(q)*a,Z],.028,m.cherry)
   }
   arc(x,mid,Z-sign*.018,.296,.183,.029,h.brass)
   for(const s of [-1,1]){
      const X=open?x+s*(r+.33):x+s*r/2,ZZ=open?Z-.466:Z,rot=open?[0,s*1.019,0]:null
      const dx=open?Math.cos(1.019):1,dz=open?-s*Math.sin(1.019):0
      for(const n of [-1,0,1]){
         if(casement&&s<0&&n<0)continue
         const offset=n*(r/2-.041)
         const bot=casement&&n!==s?n===0?y0+(mid-y0)/4:2.03:y0
         box(wood,X+dx*offset,(bot+mid)/2,ZZ+dz*offset,n?.079:.047,mid-bot,.098,m.cherry,rot)
      }
      for(let n=0;n<=4;n++){
         if(casement&&n===1){
            box(wood,X+s*r/4,y0+(mid-y0)*n/4,ZZ,r*.5,.052,.093,m.cherry)
            box(wood,X-s*r/4,2.031,ZZ,r*.5,.044,.068,m.cherry)
         }else box(wood,X,y0+(mid-y0)*n/4,ZZ,r,.052,.093,m.cherry,rot)
      }
      flat(0xa4c3ec,X,(mid+y0)*.5,ZZ,r-.074,mid-y0,m.pane,rot||[0,face,0])
      for(const y of [1.583,2.62])drum(h.brass,x+s*(r-.046),y,Z-.005*sign,.038,.18,m.gold)
   }
   if(!open)orb(h.brass,x,2.176,Z-sign*.084,.037,.088,.037,m.gold)
 }
 if(north){
   // A tiled splashback protects the lower lights behind the sauce stove.
   // The upper panes and transoms remain open to the winter light.
   const l=-4.229,r=-.221,X=.5*(l+r),W=r-l
   box(0xb18c76,X,1.524,-6.588,W,1.232,.031,m.marble)
   box(0xffffff,X,1.504,-6.538,W,1.209,.077,m.tile)
   edge(0xe1bc95,X,2.107,-6.528,W+.038,.082,.148,m.marble)
   edge(h.old,X,2.069,-6.487,W+.053,.012,.081,m.gold)
   edge(0xefdbc2,l,1.489,-6.537,.041,1.241,.118,m.marble)
   edge(0x66332c,X,1.123,-6.494,W,.054,.017,m.silk)
   for(let j=0;j<31;j++)edge(j%4?0xbc1628:0xa71224,l+(j+.5)*W/31,1.123,-6.483,W/31-.0017,.052,.011,m.china)
   for(let y of [.953,.972])edge(h.steel,X,y,-6.483,W,.018,.034,m.inox)
 }
}
export function shell(k,scans){
 const {box,put,edge,orb,bar,flat,drum,ring,arc,curve,shaped,sparkle,pillow,m}=k
 const enamel=h.blue,centre=(east+pass)/2,length=east-pass
 // A little condensation collects on the cold side of the sash.
 m.coolPane=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;
    float hash(vec2 p){vec3 h=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));h+=dot(h,h.yzx+19.19);return fract((h.x+h.y)*h.z);}
    void main(){
       vec2 g=st*vec2(118.,68.);
       vec2 id=floor(g);
       vec2 offset=.179+.672*vec2(hash(id),hash(id.yx+.97));
       vec2 xy=fract(g)-offset;
       float wet=hash(id*1.71);
       float border=min(st.y,1.41*min(st.x,1.-st.x));
       float frost=exp(-border*11.)*(1.-smoothstep(.89,1.,st.y));
       float mist=.069+frost*.284;
       float silver=pow(max(0.,1.-st.y),2.786);
       float drop=(1.-smoothstep(.094,.16,length(xy)))*smoothstep(.771,.931,wet);
       gl_FragColor=vec4(mix(vec3(.007,.087,.602)+vec3(.009,.041,.198)*silver,vec3(.741,.832,1.),drop),mist+drop*(.394*frost+.083));
    }`})
 m.pane=m.glass.clone();m.pane.opacity=.089;m.pane.side=T.DoubleSide;m.light(m.pane)
 box(0xffffff,centre,-.074,0,length,.148,13.72,m.floor)
 aroundWell(west,pass,-6.842,6.842,(x,z,w,d)=>box(0x463538,x,-.077,z,w,.145,d,m.parquet))
 for(let sign of [-1,1]){
    windowWall(k,sign)
    const x=sign>0?east:pass
    if(sign>0)box(0xffffff,x,sky/2,0,.25,sky,depth*2,m.tile)
    else{
      for(let s of [-1,1])box(0xffffff,x,vault/2,4.044*s,.25,vault,5.58,m.tile)
      box(0xffffff,x,(vault+2.52)/2,0,.251,vault-2.52,2.533,m.tile)
    }
    edge(0xe8d2b0,x-sign*.123,4.638,0,.197,.14,13.6,m.marble)
    edge(0xad8868,x-sign*.143,4.755,0,.279,.104,13.6,m.marble)
    for(let j=0;j<3;j++)edge([0xb19b7e,0xe9d9b3,0x6d4c3c][j],centre,4.614+j*.091,sign*6.609,length,.096,.229+j*.068,m.marble)
    edge(0x342b34,centre,4.462,sign*6.536,length,.047,.041,m.coal)
    box(0x685243,centre,sky+.13,sign*4.717,length+.27,.27,4.57,m.flat)
    box(0xf1e4cd,centre,sky-.016,sign*4.717,length+.17,.05,4.59,m.flat)
    box(0xc2cfef,centre,sky+.293,sign*4.717,length+.37,.078,4.625,m.silk)
    edge(0x80604e,centre,sky-.095,sign*2.451,length+.08,.256,.23,m.satin)
    edge(h.old,centre,sky-.201,sign*2.451,length+.12,.102,.302,m.gold)
    for(const x of [-2.29,2.29])edge(0x714236,x,1.341,6.548,.099,2.66,.08,m.cherry)
 }
 // Higher glass lantern over the central bank of ranges.
 for(const sign of [-1,1]){
   box(0xe7cfac,centre+sign*5.762,sky+.113,0,length/2-3.55,.282,4.87,m.flat)
   for(let i=0;i<4;i++){
     const z=sign*(.3+i*.609)
     box(0x9fb6dd,centre,sky+.677-Math.abs(z)*.228,z,7.59,.038,.627,m.pane,[.226*sign,0,0])
     box(0x423738,centre,sky+.737-i*.139,z-.297*sign,7.624,.076,.057,m.satin)
   }
   for(let n=-5;n<=5;n++){
     const x=centre+n*.756
     bar(0x453b37,[x,sky+.721,0],[x,sky+.137,sign*2.45],.044,m.coal,'box')
     if(n%2)bar(0x3f3430,[x,sky-.15,0],[x,sky+.137,sign*2.45],.036,m.coal)
   }
   for(let n=-1;n<=1;n++){
     const z=sign*(3.56+n*.875)
     edge(0x564541,centre,sky-.084,z,length,.146,.106,m.satin)
   }
 }
 for(let i=-2;i<=2;i++){
   const x=centre+i*3.361
   edge(0x665044,x,sky-.123,0,.154,.271,13.523,m.satin)
   edge(0x453a39,x,sky-.263,0,.249,.047,13.55,m.satin)
   for(let s of [-1,1])bar(h.old,[x,4.182,s*6.52],[x,4.679,s*5.9],.078,m.satin,'box')
 }
 // Open, brass-bound swing doors, with a fanlight and a kitchen clock above.
 const face=pass+.177
 for(const sign of [-1,1]){
   const z=sign*1.284
   for(let n=0;n<3;n++)edge(n===1?h.brass:wood,pass,1.293,z+sign*n*.084,.46+n*.068,2.634,n===1?.027:.163,n===1?m.gold:m.cherry)
   edge(0x633321,pass-.683,1.23,sign*1.186,1.297,2.46,.097,m.cherry)
   for(const t of [-1,1]){
     const zz=sign*1.186+t*.059
     edge(h.teal,pass-.683,.837,zz,1.04,1.283,.043,m.enamel)
     for(let j=-1;j<=1;j++)edge(0x385057,pass-.683+j*.294,.835,zz+t*.017,.237,1.149,.045,m.enamel)
     edge(h.brass,pass-.683,.198,zz,1.151,.244,.058,m.gold)
     edge(h.old,pass-1.178,1.046,zz,.124,.391,.063,m.gold)
     drum(0x27475a,pass-.683,1.922,zz,.309,.021,m.inox,[half,0,0])
     ring(h.brass,pass-.683,1.922,zz+t*.031,.325,.325,m.gold,[0,0,0],2)
     ring(h.or,pass-.683,1.922,zz+t*.044,.277,.277,m.gold,[0,0,0],0)
     for(let j=0;j<10;j++)orb(h.or,pass-.683+.33*Math.cos(j*tau/10),1.922+.33*Math.sin(j*tau/10),zz+t*.063,.014,.014,.008,m.gold)
   }
 }
 for(const s of [-1,1]){
    const x=pass+.15*s
    edge(oak,x,2.568,0,.225,.169,2.923,m.cherry)
    arc(x,2.616,0,1.351,.658,.091,wood,m.cherry,true)
    arc(x+s*.042,2.616,0,1.242,.551,.039,h.brass,m.gold,true)
    for(let n=1;n<=8;n++)bar(h.brass,[x,2.594,0],[x,2.618+.567*Math.sin(n*Math.PI/9),1.273*Math.cos(n*Math.PI/9)],.027,m.gold)
 }
 const tick=horloge(k,face)
 // Opening to the awning is wide enough to walk, jump or land from the cable.
 for(const s of [-1,1]){
    edge(wood,s*1.287,1.421,depth,.194,2.873,.45,m.cherry)
    edge(h.brass,s*1.189,1.417,depth,.052,2.851,.368,m.gold)
    // Ashlar reveals and a slim oiled timber stop. The jamb ends
    // before the planting box so the outside pane gets the lamp light.
    for(let j=0;j<6;j++){
       edge(j%2?0xe7bd94:0xf7d1aa,s*1.379,.24+.474*j,depth+.205,.361,.469,.364,m.marble)
       edge(0xc59775,s*1.207,.24+.474*j,depth+.38,.049,.467,.051,m.marble)
    }
    edge(wood,s*1.174,1.43,depth+.177,.064,2.821,.135,m.cherry)
    for(let j=0;j<3;j++){
       const y=.317+j*1.095
       drum(h.old,s*1.175,y,depth+.25,.019,.186,m.gold)
       for(const t of [-1,1])orb(h.brass,s*1.175,y+t*.094,depth+.25,.02,.023,.02,m.gold)
    }
    // Exterior sconces.
    bar(h.old,[s*1.66,2.89,depth],[s*1.66,3.19,depth+.528],.041,m.gold)
    orb(0xfff2db,s*1.66,2.996,depth+.532,.128,.212,.128,m.lit)
    sparkle(s*1.66,2.989,depth+.543,1.79,1.22)
 }
 edge(wood,0,2.813,depth,2.791,.157,.428,m.cherry)
 frenchDoors(k,scans)
 const logo=signCanvas('Gusteau’s')
 const sign=new T.MeshStandardMaterial({map:logo,emissiveMap:logo,emissive:0xffd689,emissiveIntensity:1.13,metalness:.241,roughness:.337})
 for(const f of [-1,1]){
    const z=depth+f*.209
    edge(h.old,0,3.431,z,3.314,.893,.169,m.gold)
    flat(0xffffff,0,3.43,z+f*.088,3.243,.791,sign,[0,f===1?0:Math.PI,0])
 }
 for(const [x,y,z,scale=1] of pendants){
    if(scale===1||z>0){
       const cord=sky-y-.41*scale
       drum(h.coal,x,y+.374*scale+cord/2,z,.011,cord,m.coal)
    }else{
       const mount=-6.652
       // Hooked brass wall fitting over the marble sink.
       edge(0x51351e,x,y+.264,mount,.139,.263,.042,m.gold)
       edge(h.old,x,y+.264,mount+.012,.114,.224,.039,m.gold)
       for(const s of [-1,1])for(const t of [-1,1])
         orb(0xeeb57e,x+.043*s,y+.264+.096*t,mount+.032,.007,.007,.003,m.gold)
       bar(h.brass,[x,y+.334,mount],[x,y+.334,z-.037],.018,m.gold)
       curve([[0,.334,-.061],[0,.334,-.034],[0,.323,-.009],[0,.306,0],[0,.39*scale,0]],.017,h.brass,x,y,z,m.gold)
       const reach=z-mount-.043
       curve([[0,.193,0],[0,.183,reach*.337],[0,.211,reach*.498],[0,.304,reach*.828],[0,.333,reach]],.01,h.old,x,y,mount,m.gold)
       for(let j=0;j<4;j++)ring(h.old,x,y+.237+j*.012,z,.019,.019,m.gold,undefined,2)
    }
    bowlLamp(k,x,y,z,scale)
 }
 return tick
}
function bowlLamp(k,x,y,z,s){
 const {m,shaped,ring,drum,orb,sparkle}=k
 drum(h.iron,x,y+.392*s,z,.058*s,.193*s,m.coal)
 for(let j=0;j<3;j++)drum(h.brass,x,y+(.342+j*.047)*s,z,(j===2?.066:.079)*s,.029*s,m.gold)
 shaped([[1,0],[.955,.11],[.736,.27],[.416,.731],[.288,.971],[.29,1],[0,1]],0x263935,x,y,z,.36*s,.329*s,m.enamel,undefined,36)
 ring(h.brass,x,y+.015*s,z,.357*s,.357*s,m.gold)
 orb(0xfff7e9,x,y-.008*s,z,.338*s,.097*s,.338*s,m.lit)
 sparkle(x,y-.123*s,z,2.33*s,.693,0xffab53)
}
