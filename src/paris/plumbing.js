import * as T from 'three'
import {oldCopper} from '../surfaces.js'
import {random} from './map.js'
import {pipes,pipeProfile} from './roofplan.js'
const half=Math.PI*.5
export function plumbing(k,scans){
 const metal=oldCopper(new T.MeshStandardMaterial({metalness:.742,envMapIntensity:1.839}))
 metal.userData.localProbe='roofs'
 const {put,box,oval}=k
 const cylinder=new T.CylinderGeometry(1,1,1,48),nut=new T.CylinderGeometry(1,1,1,6)
 const bead=new T.TorusGeometry(1,.036,7,39)
 const rand=random(75155)
 const ice=new T.MeshStandardMaterial({color:0xe4ebfd,metalness:.171,roughness:.123})
 for(const p of pipes){
    const {a,b,c,y,r,base,saddles}=p,across=p.along==='x'
    const pitch=p.slope||0,tilt=Math.atan(pitch)
    const along=across?[0,0,-half]:[half-tilt,0,0]
    const facing=across?[0,half,0]:[-tilt,0,0]
    const xyz=(v,h=y,d=0)=>across?[v,h,c+d]:[c+d,h+pitch*(v-a),v]
    const ring=(t,width,girth,color)=>put(cylinder,color,...xyz(t),girth,width*Math.hypot(pitch,1),girth,metal,along)
    const rim=(t,radius,color)=>put(bead,color,...xyz(t),radius,radius,radius,metal,facing)
    const tint=across?0xa7795a:0x998782
    ring(.5*(a+b),b-a,r,tint)
    // Raised joints and rolled caps. The collar sits on a short cast shoe,
    // with a washer and hex head on either side of the tube.
    for(const u of [a,b]){
       ring(u,.067,r+.014,0x785343)
       rim(u,r+.014,0xa3784f)
       ring(u+(u===a?1:-1)*.013,.061,r*.879,0x3c3034)
    }
    for(const u of saddles){
       ring(u,.081,r+.018,0x633c33)
       rim(u,r+.018,0xaa7447)
       for(let side of [-1,1]){
          rim(u+side*.037,r+.017,0xb78055)
          rim(u+side*.048,r+.003,0x403031)
          const offset=side*(r+.033)
          put(cylinder,0x3a2926,...xyz(u,base+.021,offset),.02,.004,.02,metal)
          put(nut,0xad7750,...xyz(u,base+.031,offset),.014,.015,.014,metal)
          put(cylinder,0x75523f,...xyz(u,base+.038,offset),.007,.004,.007,metal)
          const gap=y-base-r-.03
          if(gap>.04){
             box(0x463331,...xyz(u,base+.046+gap*.5,side*r*.818),.056,gap+.061,.034,metal)
             box(0x785433,...xyz(u,base+.106,side*r*.818),.061,.025,.043,metal)
          }
          const s=side*(r+.021)
          box(0x553734,...xyz(u,y+.006,s),across?.071:.038,.031,across?.038:.071,metal)
          put(nut,0x9a6239,...xyz(u,y+.026,s),.012,.011,.012,metal)
       }
       const span=2*r+.129
       box(0x604135,...xyz(u,base+.007),across?.121:span,.022,across?span:.121,metal)
       box(0x684331,...xyz(u,base+.041),across?.084:r*1.89,.067,across?r*1.89:.084,metal)
    }
    // A swept ridge of settled snow. Coverage breaks away around the exposed
    // centre and thickens on the sides where wind has pushed it up the metal.
    const count=Math.ceil((b-a)*59),width=18,points=[],uv=[],index=[]
    for(let i=0;i<=count;i++){
       const t=i/count,v=a+(b-a)*t
       for(let j=0;j<=width;j++){
          const s=(j*2/width-1)*.976
          points.push(...xyz(v,y+pipeProfile(p,v,s,true),r*s))
          uv.push(v*.638,j/width*.299)
          if(i&&j){
             const e=i*(width+1)+j
             if(!across)index.push(e-width-2,e-1,e-width-1,e-1,e,e-width-1)
             else index.push(e-width-2,e-width-1,e-1,e-1,e-width-1,e)
          }
       }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(index);g.computeVertexNormals()
    // A single instance keeps the snow cap in the same spatial culler.
    const snow=scans.snow.clone();snow.side=T.DoubleSide
    put(g,0xf1f5ff,0,0,0,1,1,1,snow)
    for(let j=0;j<95;j++){
       const v=a+(b-a)*rand(),s=rand()<.5?-1:1,q=.437+rand()*.928,size=.0011+rand()**3*.006
       oval(0xb5c1cb,...xyz(v,y+r*Math.cos(q),s*r*Math.sin(q)),size,size*1.17,size,ice)
    }
 }
}
