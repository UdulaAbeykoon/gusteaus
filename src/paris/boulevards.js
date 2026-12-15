import * as T from 'three'
import {kit} from './kit.js'
import {elevation} from './hill.js'
import {pavements} from './relief.js'
import {tower} from './geography.js'
import {random} from './map.js'
const V=(x,y,z)=>[x,y,z],half=Math.PI*.5
const frontTints=[[.937,.913,1.126],[.917,.795,.73],[1.046,.819,.718],[.86,.793,1.161],[.987,.931,.816],[.769,.845,.965]]

// Long vistas use a handful of indexed meshes. Details are grouped by street,
// then culled and compacted by the same instancer that handles the old centre.
export function boulevards(scene,map,scans,panels,facade,shop){
 const local=new T.Group()
 local.name='Boulevards';scene.add(local)
 const k=kit(local),{box,bar,tube,sparkle}=k
 const walls=panels(),roof=panels(),snow=panels(),pavement=panels(),shops=panels()
 const skyline=panels(),peak=panels(),lite=panels()
 const rng=random(83927)
 function aspect(A,B){
    const dx=B[0]-A[0],dz=B[1]-A[1],w=Math.hypot(dx,dz)
    return {w,point:(t,y,dr=0)=>V(A[0]+dx*t-dz*dr/w,y,A[1]+dz*t+dx*dr/w)}
 }
 for(const b of map.suburbs.buildings){
    const {x,z,r,s,l,n,top:h,style,cap,pot}=b
    const y0=b.grade||0
    const cp=[[l,s],[r,s],[r,n],[l,n]]
    const up=([a,c])=>cap?V(x+Math.sign(a-x)*cap.x,h+cap.rise,z+Math.sign(c-z)*cap.z):V(a,h,c)
    const cover=cap?.snow?snow:roof
    const height=h-.13,H=h-(style%4?.741:1.162)
    cover.add(...cp.map(up),0,0,b.w/9,b.d/10)
    const q=pot
    box(0x743b2e,q.x,(q.top+q.y0)*.5,q.z,q.w,q.top-q.y0,q.d,scans.brick)
    box(0xeadfcf,q.x,q.top-.027,q.z,q.w+.183,.165,q.d+.22)
    for(let j=-1;j<=1;j++){
       if(Math.abs(j)>0&&style%4===0)continue
       tube(j?0x954932:0x683033,q.x+j*.401,q.top+.264,q.z,.155,.536)
    }
    for(let side=0;side<4;side++){
       const p=cp[side],q=cp[(side+1)%4],{w,point}=aspect(p,q),odd=side%2
       if(cap)cover.add(point(0,h),point(1,h),up(q),up(p),0,0,w/9,.583)
       const inside=[b.b<0,b.a<0,b.b>0,b.a>0][side],band=side<2?1:-1
       const id=(style*3+side)%4,u=(id%2)*.5,v=.5-.5*Math.floor(id/2)
       const color=frontTints[(style+side)%6],clad=[0x3c473e,0x61202b,0x213247][style%3]
       const trim=(c,t,h,f,W,Y,D,m,tilt=0)=>{
          const [x,y,z]=point(t,h,f)
          box(c,x,y,z,odd?D:W,Y,odd?W:D,m,tilt?[odd?0:tilt*band,0,odd?-tilt*band:0]:null)
       }
       if(inside){
          // A taller neighbour still needs its party wall.
          walls.add(point(0,y0-9.19),point(1,y0-9.19),point(1,h),point(0,h),u+.026,v+.119,u+.452,v+.495,color)
          continue
       }
       const floors=Math.max(3,Math.min(6,Math.round((H-y0-3.09)/3.118)))
       const bays=Math.max(1,Math.round(w/15.476))
       const gradeY=(elevation(p[0],p[1])+elevation(q[0],q[1]))*.5
       const ground=gradeY+3.443+.18*(style%3),pitch=(H-ground)/floors
       for(let a=0;a<bays;a++){
          const t0=a/bays,t1=(a+1)/bays
          for(let j=0;j<floors;j+=4){
             const count=Math.min(4,floors-j),low=ground+pitch*j,high=low+pitch*count
             walls.add(point(t0,low),point(t1,low),point(t1,high),point(t0,high),
                 u+.0019,v+.497-.0968*count,u+.4981,v+.497,color)
          }
          const offset=1-(1+(style+side+a)%3)/3
          const a0=point(t0,0),a1=point(t1,0)
          const y1=elevation(a0[0],a0[2]),y2=elevation(a1[0],a1[2])
          if(Math.abs(y2-y1)>1.27||Math.abs(y1-gradeY)>1.23){
             // Shops step down the hill. A continuous dado seals the triangular
             // gap where the paving falls away between adjoining storefronts.
             const level=Math.min(y1,y2)-.172
             walls.add(point(t0,level),point(t1,level),point(t1,ground),point(t0,ground),u+.002,v+.0015,u+.498,v+.208,color)
          }
          shops.add(point(t0,.108+gradeY,.016),point(t1,.108+gradeY,.016),point(t1,ground,.016),point(t0,ground,.016),.001,offset+.0012,.998,offset+.3321)
          const mid=(a+.5)/bays
          for(const f of [.025,.403,.585,.975])trim(clad,(a+f)/bays,gradeY+(ground-gradeY)*.516,.042,.187,ground-gradeY-.144,.199)
          trim(0x835e4e,mid,ground-.122,.126,w/bays,.153,.173)
          if((style+side+a)%3===0){
             trim(clad,mid,ground-.214,.517,w/bays-.058,.063,1.195,null,.231)
             for(let i=0;i<6;i++)trim(0xffe6c3,(a+(i+.5)/6)/bays,ground-.176,.517,w/bays/12,.04,1.184,null,.231)
          }
       }
       trim(0xb4a394,.5,(h+H)*.5,0,w,h-H,.227,scans.brick)
       trim(0xe4d4c3,.5,height,.036,w+.134,.217,.569)
       trim(0xc9ac89,.5,ground,.092,w,.179,.524)
       trim(0xdcbda4,.5,H-.037,.123,w+.185,.178,.446)
       if(floors>=4){
          const y=ground+(floors-1)*pitch
          trim(0xc2a78e,.5,y,.328,w-.327,.171,.821)
          trim(0x3c3134,.5,y+.808,.666,w-.376,.081,.078)
          trim(0x403646,.5,y+.187,.628,w-.316,.079,.085)
          for(let j=0;j<12;j++)trim(0x42363a,(j+.5)/12,y+.473,.655,.047,.746,.063)
       }
       if(cap&&cap.rise>2.68&&style%2===1){
          const total=Math.max(2,Math.round(w/6.332))
          for(let z=0;z<total;z++){
             const t=(z+.5)/total
             trim(0x584641,t,h+.837,-.187,1.681,1.773,.711)
             trim(0xffffff,t,h+.801,.186,1.22,1.29,.069,scans.windows[(style+z+side)%6])
             trim(0x313441,t,h+.817,.226,.058,1.323,.049)
             trim(0x39485b,t,h+1.678,-.096,1.93,.178,1.277)
             trim(0xdce3ef,t,h+1.817,-.096,2.02,.117,1.397)
          }
       }
    }
 }
 for(const b of map.suburbs.streets)pavements(b,pavement,k,aspect)
 for(const {a,top} of map.suburbs.gates){
    const {x,y,z}=a
    bar(0x544138,[x,top-2.419,z],[x,y,z],.05)
    box(0xffb856,x,y,z,.163,.353,.161,'lit')
    sparkle(x,y,z,1.71,.514)
 }
 walls.finish(scene,facade);roof.finish(scene,scans.slate);snow.finish(scene,scans.snow)
 shops.finish(scene,shop);pavement.finish(scene,scans.walkway)
 // An inexpensive skyline beyond the last playable block. Irregular roof
 // orientation and height break up repeating lines in the observation view.
 const far=()=>Math.max(0,Math.min(1,rng()))
 for(let j=-87;j<=32;j++)for(let i=-46;i<=46;i++){
    if(Math.abs(i)<=12&&j>=-55&&j<=12)continue
    if(j===-1)continue
    const x=i*32+(far()-.5)*6.1,z=j*32+(far()-.5)*5.92
    const y=8.3+14.76*far()+4.235*(1+Math.cos(.51*i-.61*j))+18.48*far()**13
    const cap=y+2.379+3.318*far(),w=10.23+4.31*far(),d=10.7+4.263*far()
    const r=far(),X=(r<.5?.68:.12)*w,Z=(r<.5?.097:.57)*d
    const n=Math.floor(far()*4),u=(n%2)*.5,v=.5-.5*Math.floor(n/2)
    const color=frontTints[(i+j+144)%6],coat=far()>.733?lite:peak
    const outline=[[-1,1],[1,1],[1,-1],[-1,-1]]
    for(let k=0;k<4;k++){
       const [a,b]=outline[k],[c,e]=outline[(k+1)%4]
       skyline.add(V(x+w*a,0,z+d*b),V(x+w*c,0,z+d*e),V(x+w*c,y,z+d*e),V(x+w*a,y,z+d*b),
         u+.001,v+.001,u+.499,v+.499,color)
       coat.add(V(x+w*a,y,z+d*b),V(x+w*c,y,z+d*e),V(x+X*c,cap,z+Z*e),V(x+X*a,cap,z+Z*b))
    }
    coat.add(...outline.map(([a,b])=>V(x+a*X,cap,z+b*Z)))
 }
 const active=k.close()
 const outer=[skyline.finish(scene,facade),peak.finish(scene,scans.slate),lite.finish(scene,scans.snow)]
 for(const m of outer)m.castShadow=m.receiveShadow=false
 return (p,night)=>{
   local.visible=p.y<176&&(Math.abs(p.x)>82||Math.abs(p.z)>82)
   if(local.visible)active(p,night)
   const show=p.y>45||Math.abs(p.x)>101||p.z< -1319||p.z>112
   for(const m of outer)m.visible=show
 }
}
