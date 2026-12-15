// Interior spaces contain many table-sized objects per metre. Give the
// near-body physics and the much longer camera rays their own lookup grids.
import {edge,north} from './geography.js'
const none=Object.freeze([])
function index(width,margin,bounds){
 const cells=new Map(),cell=v=>Math.floor(v/width)
 const [left,north,right,south]=bounds
 const change=(b,rect,remove=false)=>{
   const {l,r,n,s}=rect
   if(l>right+margin||r<left-margin||n>south+margin||s<north-margin)return
   const x0=cell(Math.max(left,l-margin)),x1=cell(Math.min(right,r+margin))
   const z0=cell(Math.max(north,n-margin)),z1=cell(Math.min(south,s+margin))
   for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
     const key=j*2048+i
     let bucket=cells.get(key)
     if(remove){
        const index=bucket?.indexOf(b)??-1
        if(index>=0)bucket.splice(index,1)
        continue
     }
     if(!bucket)cells.set(key,bucket=[])
     bucket.push(b)
   }
 }
 function move(b,prev){
   if(cell(b.l-margin)===cell(prev.l-margin)&&cell(b.n-margin)===cell(prev.n-margin)&&
      cell(b.r+margin)===cell(prev.r+margin)&&cell(b.s+margin)===cell(prev.s+margin))return
   change(b,prev,true);change(b,b)
 }
 return {add:b=>change(b,b),move,at:(x,z)=>cells.get(cell(z)*2048+cell(x))||none}
}
export function grid(){
 const city=index(6,3.45,[-edge-29,north-29,edge+29,edge+29])
 const footprint=[-34,-14,14,14]
 const close=index(.68,.192,footprint)
 const dolly=index(1.54,1.073,footprint)
 const indoors=(x,z)=>x>=-34&&x<=14&&z>=-14&&z<=14
 return {
   insert(b){city.add(b);close.add(b);dolly.add(b)},
   move(b,prev){city.move(b,prev);close.move(b,prev);dolly.move(b,prev)},
   near:(x,z)=>indoors(x,z)?close.at(x,z):city.at(x,z),
   camera:(x,z,len)=>indoors(x,z)&&len<=1?dolly.at(x,z):city.at(x,z)
 }
}
