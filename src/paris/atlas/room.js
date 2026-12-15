import {west,east,depth,pass,tables,columns,seats,stoves,benches,fireplace,northGlass,southGlass,walls,serving} from '../house/layout.js'
import {X,Z,W,D} from '../house/trolley.js'
import {lift} from '../house/lift.js'
import {counters,byGlass} from '../house/mise.js'
import {marquise} from '../marquise.js'
import {ink,claret,paper,umber,ocean,pen,worldPen} from './engraving.js'

const wash='#f1d9ab',light='#fff0ca',brass='#c19153',graphite='#784832'

export function room(c,plan){
 const {line,box,dot,hatch,scale}=worldPen(c,plan)
 const len=east-west,mid=(east+west)*.5
 box(mid-.15,.155,len+.13,2*depth+.13,'#86512950')
 box(mid,0,len,2*depth,wash)
 // The dining carpet and border, then the pale checkerboard of the kitchen.
 const d=pass-west,Dx=(pass+west)/2
 box(Dx,0,d-.71,2*depth-.55,'#f6e3bf',brass,.84)
 box(Dx,0,d-1.09,2*depth-.92,null,brass,.62)
 box(Dx,0,d-.398,1.53,'#e0a184b2',umber,.49)
 for(const s of [-1,1])line([[west+.38,s*.623],[pass-.35,s*.623]],paper,.7)
 const u=(east-pass)/24,v=depth/10
 for(let i=0;i<24;i++)for(let j=0;j<20;j++)
   if((i+j)%2)box(pass+(i+.5)*u,(j-9.5)*v,u,v,'#ffeece8c')

 // Awnings appear striped on the original handbill.
 const {z0,z1,r}=marquise
 box(0,(z0+z1)/2,2*r,z0-z1,'#f2ddaf',umber,.89)
 for(let i=0;i<15;i++){
   const x=r*(i-7)/7.5,fill=i%2?light:'#b25143'
   box(x,(z0+z1)/2,r/7.5,z0-z1,fill)
   dot(x,z0,r/15,fill,umber,.53)
 }
 for(const s of [-1,1])line([[s*r,z0],[s*r,z1],[0,z1]],ink,.85)
 // Wall thickness and openings follow the collision walls, including the
 // gap under the service sill and the opening over the draining board.
 function wall(x,z,w,d){
   box(x,z,w,d,ink)
   hatch(x,z,w,d,3.6/scale,'#edc58c',.61)
 }
 wall(east,0,.256,depth*2+.204);wall(west,0,.256,depth*2+.204)
 for(const [z,a,b] of [[-depth,west,3.51],[-depth,5.73,east],[depth,west,-.37],[depth,.37,east]])
   wall((a+b)*.5,z,b-a,.239)
 for(const s of [-1,1]){
    wall(pass,s*4.04,.249,5.58)
    for(const x of [...walls,...(s<0?northGlass:southGlass)]){
       if(s<0&&x===4.62)continue
       const w=x<pass?2.43:1.843
       box(x,s*depth,w,.108,light,ink,.59)
       line([[x,s*(depth-.13)],[x,s*(depth+.13)]],ink,.74)
    }
    box(pass-.683,s*1.186,1.296,.101,light,ink,.86)
    c.beginPath()
    c.moveTo(pass,s*.08)
    c.quadraticCurveTo(pass-1.137,s*.112,pass-1.276,s*1.18)
    c.strokeStyle=umber;c.lineWidth=.56/scale;c.stroke()
 }
 for(const table of tables){
   const {x,z,r,angle,count}=table
   for(const a of seats(table)){
     c.save();c.translate(a.x,a.z);c.rotate(-a.a)
     box(0,0,.427,.425,'#be6a53',graphite,.58,.103)
     line([[-.202,.172],[0,.242],[.202,.172]],ink,1.1)
     c.restore()
   }
   dot(x-.052,z+.057,r+.071,'#663d2127')
   dot(x,z,r,light,graphite,1.02)
   dot(x,z,r*.852,null,brass,.57)
   for(const a of seats(table))dot(x+a.dx*(r-.193),z+a.dz*(r-.193),.104,light,graphite,.54)
   dot(x,z,.102,umber)
 }
 for(const {x,z} of columns){
   box(x,z,.524,.524,ink)
   dot(x,z,.217,brass,light,.78)
 }
 for(const [x,z,w,d] of counters){
    box(x,z,w,d,'#d5c2a5',graphite,.94)
    if(z<-6)for(let i=-3;i<=3;i++)line([[x+w*i/7,z-d/2],[x+w*i/7,z+d/2]],umber,.5)
    else hatch(x,z,w,d,4.36/scale,umber,.42)
 }
 const fp=fireplace
 box(east-.85,fp.z,1.71,fp.d,'#934936',ink,.89)
 box(east-1.007,fp.z,.845,fp.d-1.12,'#6a352b',paper,.72)
 hatch(east-1.007,fp.z,.845,fp.d-1.12,.283,brass,.65)
 for(const {x,z,w,d} of stoves){
    box(x,z,w+.124,d+.124,'#b98956',ink,.98,.068)
    box(x,z,w-.16,d-.16,graphite,paper,.71)
    for(const i of [-1,0,1])for(const s of [-1,1]){
       dot(x+i*.969,z+s*.412,.268,brass,light,.68)
       dot(x+i*.969,z+s*.412,.193,graphite)
    }
 }
 for(const {x,z,w,d} of benches){
   box(x-.069,z+.073,w,d,'#85533360')
   box(x,z,w,d,light,graphite,.98)
   box(x,z,w-.232,d-.222,null,brass,.65)
   for(const i of [-1,1])box(x+i*w*.318,z,.527,.492,wash,graphite,.5,.017)
 }
 for(const {x,z,s} of [serving,byGlass])dot(x,z,s*1.46,paper,claret,.78)
 box(X,Z,W,D,'#8f5237',ink,.8)
 for(let i=-1;i<=1;i++)dot(X+i*.414,Z,.157,light,brass,.53)
 box(lift.x,lift.z,lift.hx*2,lift.hz*2,brass,ink,1.16)
 box(lift.x,lift.z,lift.hx*1.64,lift.hz*1.64,'#75452e',light,.64)
 for(const s of [-1,1])
   line([[lift.x+.289,lift.z+s*.273],[lift.x,lift.z+s*.532],[lift.x-.289,lift.z+s*.273]],paper,1.2)
 c.restore()
 const {project,w}=plan,p=pen(c)
 const small=w<406
 // Notes for the exits point to operating openings, never to the glass.
 for(const [x,z,direction,caption] of [[lift.x,lift.z+lift.hz,1,w<329?'Lift':'Lift to street'],[4.62,-depth,-1,small?'Sill exit':'Open window']]){
    const [a,b]=project(x,z)
    const long=small?6:11
    p.line([[a,b],[a+direction*long,b]],ocean,1.16)
    p.dot(a,b,1.87,ocean)
    p.word(caption,a+direction*(long+3),b,small?10.5:12.8,'#315f58','italic',direction<0?'right':'left')
 }
}

