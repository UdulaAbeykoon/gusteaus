import * as T from 'three'
import {kitchenChecks} from './bons.js'
import {passDishes,tagProp} from './mise.js'
import {texture} from '../materials.js'
import {random} from '../map.js'
import {hue as h} from './palette.js'
import {half,grid,lathe} from './workshop.js'

// Handwritten carbon checks hang from springs in the hot pass. A single
// atlas feeds every ticket and its slightly curling paper silhouette.
function tickets(time){
 const dishes=['Consommé','Tarte aux poires','Vol-au-vent','Ratatouille','Sole meunière','Confit de canard','Pommes Anna','Crème brûlée']
 const rng=random(8602)
 const image=texture(1536,512,(c,w,h)=>{
    c.fillStyle='#ffefd2';c.fillRect(0,0,w,h)
    for(let i=0;i<6;i++){
      c.save();c.translate(256*i,0)
      c.fillStyle='#9d4942';c.textAlign='center';c.font='italic bold 38px Georgia';c.fillText('Gusteau’s',128,70)
      c.strokeStyle='#c8937d';c.lineWidth=2
      for(let j=0;j<10;j++){c.beginPath();c.moveTo(11,87+j*43);c.lineTo(244,87+j*43);c.stroke()}
      c.textAlign='left';c.font='19px Georgia';c.fillText('Nº '+(1637+i),12,115);c.fillText('Table '+(i*3+4),122,115)
      c.fillStyle='#302335';c.font='italic bold 23px Georgia'
      for(let j=0;j<4+i%3;j++){
        c.save()
        c.translate(11,166+43*j);c.rotate(-rng()*.048)
        c.fillText((1+(j*i)%4)+'   '+dishes[(i*3+j*5)%8],0,0,224)
        c.restore()
      }
      c.strokeStyle='#4c373a';c.beginPath()
      c.moveTo(113,456);c.bezierCurveTo(229,394,96,489,154,462);c.lineTo(225,439);c.lineTo(179,447);c.stroke()
      c.restore()
    }
 })
 const paper=new T.MeshStandardMaterial({map:image,roughness:.857,side:T.DoubleSide})
 // The spring holds the top edge. A draught from the range lifts the
 // free corner before it travels across each successive paper check.
 paper.userData.noShadow=true
 paper.onBeforeCompile=sh=>{
    sh.uniforms.draughtClock=time
    sh.vertexShader='uniform float draughtClock;\n'+sh.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    float freeEdge=.5-position.y;
    float xpos=instanceMatrix[3].x;
    float wave=draughtClock*.78-1.68*xpos;
    float lift=sin(wave)*.5+.5;
    float pulse=.27+.65*lift*lift*lift;
    float frequency=4.173+.35*cos(7.8*xpos);
    float t=draughtClock*frequency+10.48*xpos;
    float curl=sin(t-1.83*freeEdge+position.x*1.24);
    float force=pulse*(.084+.175*curl+.041*sin(2.03*t-.962*position.x-2.723*freeEdge));
    float swing=force*freeEdge*freeEdge;
    objectNormal.y+=freeEdge*force*1.714;
    objectNormal.x-=swing*.426;
    `).replace('#include <begin_vertex>',`#include <begin_vertex>
    transformed.z+=swing;
    transformed.y+=freeEdge*swing*(.068+.041*force);
    transformed.x+=.007*freeEdge*sin(.418*t);
    `)
 }
 const shapes=Array.from({length:6},(_,i)=>{
    const g=grid(7,9,(u,v)=>[(u-.5)*(1+.064*Math.sin(v*6.24)),v-.5,.313*(1-v)**2+.021*Math.cos(5*u+i+v*6)])
    const tex=g.attributes.uv
    for(let j=0;j<tex.count;j++)tex.setX(j,(i+tex.getX(j))/6)
    return g
 })
 return {shapes,paper}
}
const bowl=lathe([[0,0],[.56,0],[.682,.047],[.728,.147],[.875,.486],[.972,.893],[1,.97],[.982,1],[.954,.997],[.913,.872],[.817,.416],[.692,.162],[.476,.071],[0,.073]],26)
export function passRack(k){
 const {m,put,edge,bar,plate,drum,orb,ring,curve}=k
 const {shapes,paper}=tickets(m.time);m.light(paper)
 const rng=random(9804)
 const metal=0x737786,cheque=kitchenChecks(k)
 return ({x,z,side,h:height})=>{
   const X=x+side*.354
   for(const s of [-1,1]){
      const b=X+s*.907
      drum(metal,b,1.346,z,.028,.836,m.inox)
      for(const H of [height+.053,1.173,1.468,1.707])drum(h.brass,b,H,z,.037,.052,m.gold)
      orb(h.or,b,1.776,z,.032,.041,.032,m.gold)
   }
   for(const [i,y] of [1.211,1.511].entries()){
      edge(0xa39276,X,y,z,1.967,.039,.399,m.satin)
      for(const s of [-1,1]){
         edge(h.tin,X,y-.018,z+s*.187,1.976,.044,.027,m.inox)
         bar(h.old,[X+s*.907,y-.18,z],[X+s*.905,y-.019,z+.147],.013,m.gold)
         bar(h.old,[X+s*.907,y-.18,z],[X+s*.905,y-.019,z-.147],.013,m.gold)
      }
      if(i===0)for(const p of passDishes({x,z,side}))k.assembly(tagProp('plates',p.x,p.y,z),()=>{
         if(!p.bowl){
            rng() // Preserve the stream used for utensils and tickets.
            plate(p.x,p.y,z,p.r,p.n,false)
         }else for(let t=0;t<p.n;t++)put(bowl,0xf4eadc,p.x,p.y+t*.022,z,p.r,.071,p.r,m.china)
      })
   }
   for(let s of [-1,1]){
     const Z=z+.212*s
     for(const level of [1.612,1.743])bar(h.brass,[X-.912,level,Z],[X+.912,level,Z],.009,m.gold)
     for(let e of [-1,1])bar(h.old,[X+.907*e,1.748,Z],[X+.907*e,1.748,z],.011,m.gold)
   }
   for(let j=-3;j<=3;j++){
      const a=X+j*.223
      k.assembly(tagProp('tools',a,1.534,z),()=>{
      if(Math.abs(j)<2){
        put(bowl,j===-1?0xffe7b6:h.copper,a,1.534,z,.103,.126,j===1?.104:.124,j===-1?m.china:m.copper)
        for(let f=-2;f<=2;f++){
           const lean=.2*f+.14*rng(),H=1.835+.123*rng()
           bar(f%2?metal:0xb45e2d,[a,1.579,z],[a+lean*.289,H,z+.024*f],.0083,f%2?m.inox:m.wood)
           if(f%2)orb(h.steel,a+lean*.285,H,z+.024*f,.026,.039,.012,m.inox,[.31,f,0])
        }
      }else{
        put(bowl,h.copper,a,1.532,z,.088,.141,.088,m.copper)
        ring(h.brass,a,1.674,z,.089,.089,m.gold)
        bar(h.iron,[a-.081,1.654,z],[a-.194,1.701,z],.012,m.coal)
      }
      })
   }
   for(let i=0;i<8;i++){
      if(i===5&&side<0||i===1&&side>0)continue
      const n=(Math.abs(i+3*side)+3)%6,Q=X+(i-3.5)*.216+rng()*.038
      drum(h.old,Q,1.739,z+.219,.019,.033,m.gold)
      const turn=rng()-.5
      if(side===1&&i>=3&&i<=6)cheque(i-3,Q,z+.237,.057*turn)
      else put(shapes[n],n%2?0xffe1bd:0xfff9f4,Q,1.645,z+.237,.126,.204,.097,paper,[.024,.044,.126*turn])
   }
   const q=X+side*.821
   for(let i=0;i<3;i++){
      const a=q+side*.138,Z=z+(i-1)*.112
      curve([[0,-.049,0],[.007,.011,0],[.019,.016,0],[.044,-.041,0],[.027,-.082,0]],.006,h.brass,a,1.476,Z,m.gold)
      bar(h.old,[a+.024,1.412,Z],[a+.029,1.198,Z],.009,m.inox)
      orb(h.steel,a+.032,1.18,Z,.015,.059,.038,m.inox)
   }
 }
}
