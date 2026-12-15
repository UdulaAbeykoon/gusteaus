import * as T from 'three'
import {specials} from '../cuisine/tickets.js'
import {texture} from '../materials.js'
import {base} from './layout.js'
import {random} from '../map.js'
import {grid} from './workshop.js'
const {sin,cos,PI,sqrt,min,max}=Math
const tau=2*PI
const ink='#3f2021',seal='#8f2327',leaf='#4d5938',gold='#a56b37'
const W=576,H=936

// The four live checks are printed on a single sheet. Draw the little
// dish studies in local coordinates so the glaze, plate and drop shadow
// share a perspective, including when the paper moves in the draught.
function foodStudy(c,art,rng){
 const oval=(x,y,w,h,color,stroke=ink,l=1.75,a=0)=>{
    c.beginPath();c.ellipse(x,y,w,h,a,0,tau)
    if(color){c.fillStyle=color;c.fill()}
    if(stroke){c.lineWidth=l;c.strokeStyle=stroke;c.stroke()}
 }
 const draw=(p,color,line=ink,w=1.8)=>{
    const path=new Path2D(p)
    if(color){c.fillStyle=color;c.fill(path)}
    if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke(path)}
 }
 const fresh=(x,y,a,size)=>{
    c.save();c.translate(x,y);c.rotate(a);c.scale(size,size)
    draw('M0 0Q13 -22 35 -3Q28 13 0 0Z','#7a8036','#53552a')
    draw('M-3 0L30 -3M8 -1L15 -6M16 -2L21 2',null,'#485027',1.4)
    c.restore()
 }
 c.lineCap='round'
 for(let i=0;i<11;i++){
    const x=64+55*rng(),y=64+41*rng()
    oval(-15,y,x,1.7,'rgba(90,46,38,.12)',null,0,-.049)
 }
 oval(0,32,205,73,'#dfb97d')
 oval(0,25,207,73,'#fff4d7')
 oval(0,25,198,69,null,gold,3)
 oval(0,26,191,65,null,gold,1.2)
 oval(0,23,153,52,'#efd095','#ab7943')
 oval(0,24,145,48,'#ffe9bf','#bc914d',.8)
 if(art==='fan'){
    oval(3,25,143,55,'#98321c')
    const colors=[['#94211e','#eb5940'],['#273e22','#c5c55a'],['#482435','#deb352'],['#d9901d','#fcc94a']]
    // Overlapping rounds with a lighter brush stroke around the flesh.
    for(const [R,n] of [[116,28],[74,18],[35,10],[0,1]])for(let j=0;j<n;j++){
       const a=tau*(j+.41)/n,t=.51*a+.91*j
       const [skin,core]=colors[(j+Math.floor(R*.24))%4]
       c.save()
       c.translate(R*cos(a),R*.472*sin(a)-5+.12*(R-110));c.rotate(.419*sin(a*2)-.276)
       oval(0,.6,32,24,skin,'#682416',1.6)
       oval(-1,-4.1,29,19,core,'#6a3230',1)
       draw('M-22 3Q-30 -16 -3 -19',null,'#fff0a7aa',2.4)
       for(const side of [-1,1])oval(8*side,-7,5.5,2.6,'#fff49977',null,0,side*.32)
       c.restore()
    }
    fresh(-11,-38,-1.04,1.3);fresh(-13,-38,-2.38,1.17);fresh(-6,-38,-.2,1.05)
 }else if(art==='orange'){
    oval(1,31,148,51,'#d97722','#ad5223')
    for(const [x,y,a] of [[4,-38,.796],[-19,-12,-.237],[32,48,-1.04]]){
       c.save();c.translate(x,y);c.rotate(a)
       for(let k=2;k>=0;k--){
          c.translate(0,-5)
          draw('M-101 17Q-52 -34 42 -78Q97 -27 98 63Q19 50 -101 17Z',k?'#c96c28':'#ffc261','#89411e')
       }
       for(let j=0;j<38;j++){
          const X=rng()*137-74,Y=10+(.5-rng())*(84+X)
          oval(X,Y,2+rng()*3.4,1.7,'#ae4b16a1',null)
       }
       draw('M-95 16 Q30 40 92 52',null,'#ffe68f',3.5)
       c.restore()
    }
    c.save();c.translate(-29,2);c.scale(1,.762)
    for(let i=0;i<2;i++){
       oval(0,0,57,57,'#ff9023','#ad421b')
       oval(0,0,51,51,'#ffa834','#fff0bd',6)
       for(let k=0;k<10;k++){
          c.rotate(tau/10)
          draw('M0 0 L49 0 M31 7 L42 4 M32 12 L40 11',null,'#fff1bd',2.7)
       }
       c.translate(72,-41)
    }
    c.restore()
    fresh(41,-44,-.857,.88);fresh(42,-44,-2.28,.88)
 }else{
    const cream=art==='cap'
    draw('M-172 -26C-158 108 158 108 172 -26Z','#f5ce8b')
    draw('M-159 -13C-139 81 103 76 137 -9Q-17 40 -159 -13Z','#fff2d4',null)
    for(let i=-15;i<=15;i++){
       const x=10*i
       oval(x,48-35*(i/15)**2,1,.7+rng()*4,'#9f5e34a6',null,0,-i*.041)
    }
    draw('M-166 -13C-152 85 152 85 166 -13',null,gold,3.7)
    oval(0,-25,173,62,'#fff4da')
    oval(0,-25,164,56,null,gold,2)
    oval(0,-22,153,47,cream?'#a67641':'#941f0a',ink,1.45)
    oval(-1,-16,149,41,cream?'#d7ad6c':'#d24622',null)
    for(let i=0;i<78;i++){
       const a=tau*rng(),d=142*sqrt(rng())
       oval(d*cos(a),-17+d*.26*sin(a),2.2+rng(),1+rng(),rng()>.5?'#68281299':'#ffdc7299',null)
    }
    draw('M-108 -24C-147 13 106 34 111 -13C116 -48 -85 -52 -81 -15C-78 8 72 10 64 -17Q52 -35 0 -28',null,'#ffeec3',5.7)
    if(cream){
       for(const [x,a] of [[-26,-.71],[22,.477]]){
          c.save();c.translate(x,-25);c.rotate(a)
          draw('M-40 0 C-42 -50 45 -54 41 1 Q28 6 13 -3 L16 23L-14 23L-11 -2Q-29 8 -40 0Z','#7b452c')
          draw('M-34 -7 C-30 -41 26 -44 34 -9 Q21 -6 12 -11L6 -2L11 20 L-9 20 L-6 -4L-14 -11Z','#fff1ca','#b98456',1.6)
          c.restore()
       }
    }else{fresh(-8,-19,-.624,1.476);fresh(-11,-18,-2.657,1.114);fresh(-6,-15,.283,.92)}
 }
 // Broken hatching softens the enamel around the two gilded borders.
 for(let j=0;j<54;j++){
    const a=tau*rng()
    oval(178*cos(a),29+56*Math.abs(sin(a)),1+rng()*3,.74,'#81401461',null,0,.76*cos(a))
 }
}


function print(c,t,rng){
 const face="Georgia, Palatino, 'Times New Roman', serif"
 const text=(s,y,size,colour=ink,style='',w=W-73)=>{
    c.fillStyle=colour;c.font=style+' '+size+'px '+face
    c.fillText(s,W/2,y,w)
 }
 const line=(x,y,w,height=1,color=gold)=>{
    c.fillStyle=color;c.fillRect(x,y,w,height)
 }
 c.textAlign='center'
 const paper=c.createLinearGradient(0,0,W,H)
 paper.addColorStop(0,'#e9bd8d');paper.addColorStop(.16,'#fff1cb')
 paper.addColorStop(.76,'#ffedc7');paper.addColorStop(1,'#efca94')
 c.fillStyle=paper;c.fillRect(0,0,W,H)
 c.save();c.translate(W/2,0)
 for(const s of [-1,1]){
    c.save();c.scale(s,1);c.strokeStyle=seal;c.lineWidth=1.7
    c.stroke(new Path2D('M62 89 Q185 68 216 133Q187 116 174 132M67 888 Q215 899 230 856Q204 881 177 871'))
    c.restore()
 }
 c.restore()
 c.strokeStyle='#a95636';c.lineWidth=2.3;c.strokeRect(16,19,W-32,H-38)
 c.strokeStyle='#c08b4d';c.lineWidth=1.7;c.strokeRect(23,26,W-46,H-52)
 for(let i=0;i<5;i++){
    const n=i-2
    c.save()
    c.translate(W/2+30*n,102+2*n*n)
    c.beginPath()
    for(let j=0;j<10;j++){
       const a=tau*j/10,d=j%2?5.35:12.4
       c.lineTo(Math.sin(a)*d,-Math.cos(a)*d)
    }
    c.fillStyle=seal;c.fill()
    c.restore()
 }
 text('Gusteau’s',185,77,seal,'italic bold')
 text('B O N   D E   C U I S I N E',227,21,seal,'bold')
 line(41,246,W-82,2);line(41,304,W-82,2)
 line(W/2,246,1.4,58)
 c.font='bold 30px '+face;c.fillStyle=seal
 c.fillText('Nº   '+(1704+t.index),W*.295,285)
 c.fillText('Table   '+t.table,W*.702,285)
 c.save();c.translate(W/2,440)
 foodStudy(c,t.art,rng)
 c.restore()
 text(t.dish,617,50,ink,'bold')
 line(104,645,W-208,1.6)
 for(const [j,s] of t.lines.entries())text(s,714+48*j,37,ink,'italic')
 c.save();c.translate(W/2,0);c.rotate(-.042);c.translate(-W/2,0)
 text(t.name,848,54,seal,'italic bold')
 c.restore()
 for(let i=0;i<16024;i++){
    c.fillStyle=i%2?'#6c391518':'#fffffa30'
    c.fillRect(W*rng(),H*rng(),.76+1.97*rng(),.574+.928*rng())
 }
}
function stamp(c){
 c.save();c.translate(441,421);c.rotate(-.375)
 c.globalAlpha=.938;c.strokeStyle=seal;c.lineWidth=4.3
 for(const r of [86,77]){
    c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
 }
 c.fillStyle=seal;c.font='bold 23px Georgia'
 c.textAlign='center';c.fillText('★',0,-41);c.fillText('MERCI',0,56)
 c.fillStyle='#ffe9c1';c.fillRect(-95,-26,190,52)
 c.strokeRect(-95,-26,190,52);c.fillStyle=seal
 c.font='bold 37px Georgia'
 c.fillText('S E R V I',0,13)
 c.restore()
}
export function kitchenChecks(k){
 const {m,put,drum,orb,bar}=k
 const S=1.421
 const image=texture(Math.round(S*W)*specials.length,Math.round(S*H),c=>{
    c.scale(Math.round(S*W)/W,Math.round(S*H)/H)
    for(const t of specials){
       c.save();c.translate(t.index*W,0);print(c,t,random(6472+t.index));c.restore()
    }
 })
 const slip=new T.MeshStandardMaterial({map:image,roughness:.824,side:T.DoubleSide,emissiveMap:image,emissiveIntensity:.132,emissive:0xffead9})
 slip.userData.noShadow=true
 slip.customProgramCacheKey=()=>'bon-v1'
 slip.onBeforeCompile=s=>{
    s.uniforms.draught=m.time
    s.vertexShader='uniform float draught;\n'+s.vertexShader
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    float a=instanceMatrix[3].x,t=draught*3.6+a*6.23;
    float freeEdge=.5-position.y;
    float bend=.089*sin(1.717*t+.993*freeEdge)+.046*sin(.762*t+3.141*position.x);
    float sway=freeEdge*freeEdge*bend;
    objectNormal.y+=bend*freeEdge*.626;
    objectNormal.x-=sway*.18;
    `).replace('#include <begin_vertex>',`#include <begin_vertex>
    transformed.z+=sway;
    transformed.x+=.0037*freeEdge*sin(.713*t);
    transformed.y+=.017*sway;
    `)
 }
 m.light(slip)
 const stops=k.checkRail=[]
 let marked=0
 stops.print=book=>{
    let mask=0
    for(const t of specials)if(book.memory.has(t.id)&&book.pin!==t)mask|=1<<t.index
    if(marked===mask)return
    const c=image.image.getContext('2d')
    for(const t of specials)if((mask^marked)&(1<<t.index)){
       c.save();c.translate(t.index*W,0)
       if(mask&(1<<t.index))stamp(c)
       else print(c,t,random(6472+t.index))
       c.restore()
    }
    marked=mask;image.needsUpdate=true
 }
 return (index,x,z,tilt)=>{
    const y=1.643
    const geometry=grid(23,37,(u,v)=>[u-.5+.004*cos(7*v+index),v-.5,
       .071*(1-v)**2+.0094*sin(8*u+index+6*v)+.0067*cos(12*v+u*3+index)])
    const uv=geometry.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setX(i,(index+uv.getX(i))/specials.length)
    put(geometry,0xffffff,x,y,z,.131,.213,.082,slip,[.019,-.011,tilt])
    // A bent brass wire and a jaw grip the receipt on the rail.
    for(const sign of [-1,1]){
       const at=x+sign*.0103
       bar(0xc99349,[at,y+.124,z-.027],[at,y+.097,z+.005],.0029,m.gold)
       drum(0xd9aa62,at,y+.097,z+.006,.0053,.0142,m.gold)
    }
    bar(0xe0aa5e,[x-.017,y+.091,z+.007],[x+.017,y+.091,z+.007],.0036,m.gold)
    orb(0xb47336,x,y+.095,z+.008,.009,.006,.0035,m.gold)
    stops[index]={x,y:y+base,z}
 }
}
export function checksLens(stops){
 let previous=false
 return (r,cam)=>{
    const book=r.cooking.tickets,cut=book.open!==previous
    previous=book.open
    stops.print(book)
    if(!book.open)return cut?{cut}:null
    const i=book.offset(r.clock),j=Math.floor(i),w=i-j
    const first=stops[j],second=stops[min(j+1,stops.length-1)]
    const x=first.x+w*(second.x-first.x)
    const s=min(1,max(.46,cam.aspect/.683))
    const high=.302/s
    const y=first.y-.012/s
    const distance=.247+(.091*(1-s))
    cam.position.set(x+.0016,y+.011,first.z+distance)
    cam.lookAt(x,y,first.z+.003)
    cam.fov=Math.atan2(.5*high,distance-.003)*360/PI
    cam.clearViewOffset()
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    return {cut,focus:distance-.003}
 }
}

