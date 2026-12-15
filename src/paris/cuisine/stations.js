import {block} from '../house/layout.js'
import {stoves,heating,work,casseroles,griddles} from '../house/layout.js'
// The six market vegetables live on Linguini's board. Colette prepares
// the seventh ingredient at her own station beside the pastry board.
export const mushroom=6,boardFoods=mushroom
export const flavours=[
 {name:'Courgette',title:'Courgette',skin:0x49762b,flesh:0xe6ebae,seed:0xfdf0c3,r:.035,length:.158,flavour:'Cool, grassy and a little nutty',soup:0x9b9835},
 {name:'Tomato',title:'Tomato',skin:0xbc2514,flesh:0xf84921,seed:0xf9c168,r:.041,length:.094,flavour:'Sweet juice with a bright finish',soup:0xbc3715},
 {name:'Aubergine',title:'Aubergine',skin:0x452137,flesh:0xf3d9a3,seed:0xaf8450,r:.043,length:.145,flavour:'Smoky and soft in the middle',soup:0x98512e},
 {name:'Carrot',title:'Carrot',skin:0xe47a1a,flesh:0xff9e29,seed:0xffbe4c,r:.024,length:.164,flavour:'A crisp bite and a honeyed finish',soup:0xd66616},
 {name:'Yellow squash',title:'Summer squash',skin:0xefaa1d,flesh:0xffdc6b,seed:0xffec9f,r:.036,length:.148,flavour:'Buttery, mellow and sweet',soup:0xc68622},
 {name:'Red onion',title:'Red onion',skin:0x90324d,flesh:0xf4dbed,seed:0xb76590,r:.037,length:.082,flavour:'Sweet at first, then a sharp little sting',soup:0xa36255},
 {name:'Mushroom',title:'Champignon',skin:0xac6939,flesh:0xf4dfba,seed:0x774429,r:.036,length:.072,flavour:'A tender cap with a nutty, woodsy finish',soup:0xb79064}
]
export const garnish=['Chives','Crème fraîche','Cracked pepper','Lemon zest']
export {block,casseroles,griddles}
export const passBell={type:'pass',name:'The pass',x:-7.576,z:1.912,y:.92,bellX:-7.341,bellZ:1.729,
   stand:{x:-6.929,z:1.952,a:-Math.PI/2},r:1.22}
export const slices=6,topBatches=3,pieceRadius=.024
export const burners=[]
for(const {x,z,h,side} of stoves)for(const j of [-1,0,1])for(const s of [1,-1]){
   if(j*side===1&&s===1||!j&&s<0||!heating(side,j,s))continue
   const height=j===0?.37:j===-side?.254:.173
   const radius=j===0?.232:.18,X=x+.969*j,Z=z+.451*s
   const i=burners.length
   const stand={x:X+s*.02,z:z+s*1.303,a:s>0?Math.PI:0}
   burners.push({i,type:'pot',name:j?'Copper pot':'Stockpot',x:X,z:Z,y:h+.016+height*.883,stand,
      rim:h+.016+height,radius,height,r:1.317,side,j,s})
}
export function closestStove(q){
 let k,range=1e3
 for(const p of burners){
   const d=Math.hypot(q.x-p.stand.x,q.z-p.stand.z)
   if(d<range){range=d;k=p}
 }
 return k
}
export function closestPan(q){
 return casseroles[Number(q.x>0)]
}
export function atStation(q){
 let chosen=null,best=Infinity
 for(const p of [block,...burners,...casseroles,...griddles,passBell]){
   const {x,z,a}=p.stand,dx=q.x-x,dz=q.z-z
   // Use the open side of a counter. A player in the central gap
   // cannot step through a range or reach for a pot on its far side.
   const lateral=Math.abs(dx*Math.cos(a)-dz*Math.sin(a))
   const ahead=dx*Math.sin(a)+dz*Math.cos(a)
   const range=Math.hypot(dx,dz)
   if(ahead>.17||lateral>(p===block?.846:p===passBell?.701:.828)||range>p.r||range>=best)continue
   chosen=p;best=range
 }
 return chosen
}
export function dishName(types){
 const list=[...new Set(types)]
 if(list.length===0)return 'Potage du jour'
 if(list.includes(mushroom))return list.length===1?'Velouté de champignons':'Velouté forestier'
 if(list.includes(1)&&list.includes(0)&&list.includes(2))return 'Potage provençal'
 if(list.length>2)return 'Soupe du marché'
 const [first,second]=list.map(n=>flavours[n].title)
 return first+(second?' & '+second.toLowerCase():'')+' velouté'
}
export const rotationGoal=Math.PI*4
export const beat=.326
export const saltTime=.842,finishTime=1.49,pourTime=1.273
export const ready=.355
