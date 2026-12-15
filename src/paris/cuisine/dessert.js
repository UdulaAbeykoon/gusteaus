import * as T from 'three'
import {lathe,grid,half,tau} from '../house/workshop.js'
import {pancake} from './pate.js'
import {recipes,isCrepe} from './crepes.js'
import {ease,clamp} from '../../run.js'
const {max,min,PI,sin,cos,sqrt,abs,pow}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const onChina=.01396

export function dessertPlate(k){
 const {m,put,ring}=k
 const rim=lathe([[0,.007],[.062,.006],[.069,.003],[.071,0],[.075,0],[.076,.004],
    [.091,.007],[.108,.013],[.126,.019],[.128,.021],[.128,.024],[.126,.025],
    [.113,.022],[.104,.017],[.092,.013],[.084,.011],[.076,.011],[0,.011]],68)
 put(rim,0xfff2da,0,0,0,1,1,1,m.china)
 ring(0xfeb964,0,.0243,0,.126,.126,m.gold,undefined,0)
 ring(0x345952,0,.01982,0,.1085,.1085,m.china,undefined,0)
 ring(0xd6a053,0,.0161,0,.1001,.1001,m.gold,undefined,0)
}
const tissue=new WeakMap()
function fresh(m){
 if(!tissue.has(m)){
    const glaze=m.light(new T.MeshStandardMaterial({roughness:.216,metalness:.016}),'actor')
    const cream=m.light(new T.MeshStandardMaterial({roughness:.499}),'actor')
    tissue.set(m,{glaze,cream})
 }
 return tissue.get(m)
}
let fruit,cream,flake
function wedges(){
 if(fruit)return
 // An orange quarter is curved across the cut and along its length.
 fruit=grid(19,27,(u,t)=>{
    const r=pow(max(.0003,sin(PI*t)),.46)
    const a=-tau*u
    const pore=1+.023*sin(41*t+cos(8*a))
    const x=.0098*sin(a)*r*pore,y=.0091*cos(a)*r+.0027*r
    return [x*(1+.329*cos(a)),y+.0041*sin(PI*t),.064*(t-.5)]
 })
 cream=grid(30,54,(s,t)=>{
    const a=-s*tau+.891*t*PI
    const ridge=.8+.167*cos(6*(a-t*3.37))+.083*cos(4.8*t*PI)
    const r=.0233*(1-.677*t)*ridge*pow(max(0,sin(PI*t)),.426)
    return [cos(a)*r+.0095*t**3,.043*t,sin(a)*r+.004*sin(t*6.716)]
 })
 flake=grid(19,17,(s,t)=>{
    const u=sin(t*PI),v=cos(t*PI)
    return [.0043*cos(tau*s)*u,.00061*sin(-tau*s)*u+.0022*v*v,.0114*v]
 })
}
function orange(k){
 wedges()
 const {m,put,orb,lump,curve}=k
 const {glaze}=fresh(m)
 for(let j=0;j<3;j++){
    const a=.932-.406*j
    const x=-.017+.015*j,z=-.014-.008*j,y=.024+.0027*j
    const q=new T.Quaternion().setFromEuler(new T.Euler(-.126+.128*j,a,-.396-.146*j,'YXZ'))
    put(fruit,[0xfd9036,0xff8722,0xf69a2d][j],x,y,z,1,1,1,glaze,q)
    for(let i=0;i<57;i++){
       const t=((i+.317)*.381966)%1,d=i*2.39996
       const r=pow(sin(t*PI),.556)
       const X=.0096*sin(d)*r*(1+.32*cos(d))
       const Y=.0094*cos(d)*r+.0027*r+.0041*sin(PI*t)
       const v=V(X,Y,(t-.5)*.062).applyQuaternion(q)
       lump([0xffc83f,0xef8224,0xffaa46][i%3],x+v.x,y+v.y,z+v.z,.00091,.00067,.00226,glaze,q)
    }
    const strand=[]
    for(let i=0;i<=13;i++){
       const t=i/13,r=sin(PI*t)
       const point=V(-.0029,.0165*sqrt(r)-.0007,(t-.5)*.061).applyQuaternion(q)
       strand.push([x+point.x,y+point.y,z+point.z])
    }
    curve(strand,.00058,0xffcd70,0,0,0,m.china,1,null,22)
 }
 for(let i=0;i<4;i++){
    const strand=[]
    for(let j=0;j<=28;j++){
       const u=j/28,a=1.88*PI*u+i*2.3
       strand.push([-.024+.016*i+.009*sin(a),.039+.002*i+.012*sin(u*PI),-.013+.016*cos(a)])
    }
    curve(strand,.00084,i%2?0xffac11:0xfc7711,0,0,0,m.china,1,null,32)
 }
}
function berries(k){
 wedges()
 const {put,orb,lump,m}=k
 const {glaze,cream:icing}=fresh(m)
 put(cream,0xffefd6,-.016,.018,-.016,1,1,1,icing)
 for(let j=0;j<3;j++){
    const x=[.011,.016,-.012][j],z=[-.027,-.004,.016][j]
    const y=.033+.002*j
    const q=new T.Quaternion().setFromEuler(new T.Euler(.947+j*.421,2.41*j,.273))
    const centre=V(x,y,z)
    for(let i=0;i<77;i++){
       const s=(i+.5)/77
       const b=1.92*s-.96,a=i*2.39996
       const w=sqrt(1-b*b),r=.0143*w*(1-.29*b)
       const v=V(r*sin(a),b*.018,r*cos(a)).applyQuaternion(q).add(centre)
       lump([0xffbe55,0xffdf96,0xffc56f][i%3],v.x,v.y,v.z,.00046,.00082,.00048,icing,q)
    }
    put(strawberry(),[0xd31227,0xc80f1c,0xd72827][j],x,y,z,1,1,1,glaze,q)
 }
}
let fraise
function strawberry(){
 return fraise??=grid(36,22,(s,t)=>{
    const y=cos(t*PI),a=-tau*s,r=.01442*sin(t*PI)*(1-.289*y)
    return [sin(a)*r,y*.018+.00053*cos(7*a)*r,cos(a)*r]
 })
}
function chocolate(k){
 wedges()
 const {glaze,cream:creamMat}=fresh(k.m)
 k.put(cream,0xebc697,.014,.018,-.024,.872,.912,.882,creamMat)
 for(let i=0;i<29;i++){
    const a=i*2.39996,r=.042*sqrt(i/29)
    k.put(flake,[0xffcf89,0xf6c685,0xd6873d,0xffdc91][i%4],-.012+r*sin(a),.023+.004*sin(a*4)**2,-.013+r*cos(a),1,1,1,creamMat,[.173*sin(i),i,.29*cos(i)])
 }
 for(let i=0;i<3;i++){
    const p=[]
    for(let j=0;j<=21;j++){
       const a=j*.287
       p.push([-.028+.016*i+.011*cos(a),.032+.013*sin(a*.56),-.023+.021*sin(a)])
    }
    k.curve(p,.00148,0x572413,0,0,0,glaze,1,null,32)
 }
}

function caramel(k,id){
 const {m,orb,curve}=k
 const {glaze}=fresh(m)
 const {sauce,light}=recipes[id]
 // A shallow pool collects beneath the overlapping quarters.
 for(let i=0;i<9;i++){
    const a=i*2.39993
    orb(sauce,-.012+.032*sin(a),-.0006,-.009+.03*cos(a),.053,.00164,.035,glaze,[0,a,0])
 }
 for(let i=0;i<42;i++){
    const a=i*2.39996,d=.084+.008*sin(13.11*i),s=.0034*(.61+.58*sin(i*1.941)**2)
    orb(i%5===2?light:sauce,d*sin(a),.0005,d*cos(a),s,.0013,s*.867,glaze)
 }
 for(let i=0;i<6;i++){
    const v=-.044+i*.014
    const pts=[]
    const edge=.035+.005*sin(i)
    for(let j=0;j<=19;j++){
       const u=j/19,adj=.0031*sin(7.316*u+i)
       const x=-.049+u*(.083-.0065*i)
       const z=v-.016*x+adj
       pts.push([x,.0206+.0012*sin(3*u+i),z])
    }
    curve(pts,.00156,sauce,0,0,0,glaze,1,null,19)
 }
}
export function toppings(parent,m,build){
 const set=[]
 let last
 return (meal,amount=1)=>{
    const i=meal?.flavour
    if(last&&last!==set[i])last.top.visible=last.pool.visible=false
    if(!isCrepe(meal))return
    if(!set[i]){
       const group=build(parent,m,'Compotée',k=>[orange,berries,chocolate][i](k))
       const pool=build(parent,m,'Caramel',k=>caramel(k,i))
       set[i]={top:group,pool}
    }
    const {top,pool}=last=set[i]
    const spread=ease(.033,.58,amount)
    pool.visible=spread>.01
    if(pool.visible)pool.scale.set(spread,1,spread)
    const s=ease(.416,.916,amount)
    top.visible=s>.008
    if(top.visible){
       top.scale.setScalar(s)
       top.position.y=.081*(1-s)
       top.rotation.y=(1-s)*-.451
    }
 }
}
// The platter uses one geometry from the pass to the diner's place.
// This avoids changing the garnish when the waiter takes possession.
export function platedCrepe(bowl,m,build){
 const plate=build(bowl,m,'Assiette à dessert',dessertPlate)
 const centre=new T.Group();plate.add(centre)
 centre.position.y=onChina
 const cake=pancake(centre,m,true)
 const dress=toppings(centre,m,build)
 plate.visible=false
 let old=null,eaten=0
 return {
   set(order,empty=false){
      plate.visible=!!empty||isCrepe(order)
      centre.visible=isCrepe(order)
      if(!centre.visible)return
      if(old!==order){old=order;eaten=0}
      dress(order)
      centre.scale.setScalar(1-eaten*.074-Number(!!order.sampled)*.047)
   },
   taste(){eaten=1},plate
 }
}
