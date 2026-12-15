import {ease,clamp,mix} from '../../run.js'
import {griddles} from './stations.js'

const {PI,sin,cos,max,min,exp,abs}=Math
export const recipes=[
 {name:'Crêpe Suzette',short:'Orange butter',flavour:'Caramelised orange, browned butter and a trace of bitter zest',sauce:0xe87914,light:0xffc03e,fruit:0xff861b},
 {name:'Crêpe aux fraises',short:'Strawberries & cream',flavour:'Warm strawberries, cool Chantilly and a crisp, lacy edge',sauce:0xb51b2f,light:0xff6673,fruit:0xbb1d25},
 {name:'Crêpe au chocolat',short:'Chocolate & almond',flavour:'Dark chocolate with the snap of toasted almonds',sauce:0x572518,light:0xac5841,fruit:0xf2bc72}
]
export const isCrepe=order=>order?.course==='crepe'
export const emptySkillet=id=>({id,dish:null,mix:0,brown:0,turned:false,folded:false,rim:false,catch:null,side:0,at:-11})
export const chooseSauce=c=>['batter','readyFlip','filling'].includes(c.state)
export const batterTime=1.418,cookTime=1.927,windTime=.491,flightTime=.768,catchTime=.691,foldTime=1.811,serveTime=1.611
export const burnTime=2.024
export function flambé(age){
 return ease(.023,.27,age)*(1-ease(1.019,burnTime-.058,age))*(.853+.116*sin(17*age)+.031*sin(39.414*age))
}
export const topY=.012,griddleHeight=.041
export function crepeProgress(c){
 const pan=c.griddle
 if(c.state==='toss')return clamp((c.age-windTime)/flightTime)
 if(c.state==='fold')return clamp(c.age/foldTime)
 if(c.state==='finishCrepe')return clamp(c.age/serveTime)
 if(pan.turned||c.state==='settle')return 1
 return clamp(.43*pan.mix+.57*pan.brown)
}
export function crepeBite(meal,dressed=true){
 if(!dressed)return {food:0,title:{name:'Crêpe nature',flavour:'Lacy, buttery edges with a tender middle',shape:'crepe'},
      crumb:{kind:'crepe',color:0xffbc51,shape:'crepe'}}
 const {flavour,sauce}=recipes[meal.flavour]
 return {food:0,title:{name:meal.title,flavour,shape:'crepe'},crumb:{kind:'crepe',color:sauce,shape:'crepe'}}
}
export function panFloors(map){
 const pans=griddles.map(s=>map.near(s.x,s.z).find(q=>q.griddle===s.i))
 for(const [i,site] of griddles.entries()){
    const b=pans[i]
    b.heightAt=(x,z)=>{
       const w=Math.hypot(x-site.x,z-site.z)
       const edge=ease(site.radius-.038,site.radius-.01,w)
       return b.y0+mix(b.bed,griddleHeight,edge)
    }
 }
 return c=>{
    for(const [i,b] of pans.entries()){
       const pan=c.skillets[i]
       b.bed=topY+(pan.folded?.021:pan.mix>.12?.004:0)
       b.top=b.y0+griddleHeight
    }
 }
}
export function newBatch(c){
 const pan=c.griddle
 if(pan.dish)c.flavour=pan.dish.flavour
 c.tossed=null;c.swirl=0;c.tip=0
 c.phase(pan.folded?'filling':pan.rim?'rim':pan.turned?'filling':pan.brown===1?'readyFlip':pan.mix===1?'round':pan.mix>0?'ladleful':'batter')
 if(pan.mix&&pan.mix<1)c.age=pan.mix*batterTime
}
export function chooseFilling(c,dir){
 if(!chooseSauce(c))return false
 c.flavour=(c.flavour+recipes.length+dir)%recipes.length
 const dish=c.griddle.dish
 if(dish)Object.assign(dish,{flavour:c.flavour,title:recipes[c.flavour].name})
 return true
}
// The flip is played in slight slow motion. In the pan's horizontal
// plane the two velocities remain constant. Gravity supplies the arc.
export function trajectory(u,s){
 const t=clamp(u),duration=.589
 const x=.017+t*s*.073
 const z=-.065-t*.128
 const y=mix(.163,.101,t)+4.905*duration*duration*t*(1-t)
 return {x,y,z,angle:PI*t,velocity:(.101-.163)/duration+4.905*duration*(1-2*t)}
}
export function makeCrepe(c,r,dt,input,use,previous){
 const pan=c.griddle
 const tap=c.pressed||c.held&&!previous
 const move=clamp(input.x||c.gesture?.axis||0,-1,1)
 const mark=(s)=>{c.phase(s);c.pressed=false}
 const t=c.age
 switch(c.state){
 case 'batter':
    if(use){
       pan.dish={type:'meal',course:'crepe',flavour:c.flavour,title:recipes[c.flavour].name,types:[],spice:0}
       mark('ladleful')
    }
    break
 case 'ladleful':{
    pan.mix=clamp(t/batterTime)
    if(t>=.371&&t-dt<.371)r.emit('batter')
    if(t>=batterTime)mark('round')
    break
 }
 case 'round':{
    if(use||abs(move)>.218){
       const sign=move<-.172?-1:1
       c.swirl+=sign*dt*4.417
       c.tip=mix(c.tip,sign,1-exp(-dt*11))
       const last=Math.floor(pan.brown*6)
       pan.brown=clamp(pan.brown+dt*c.rate*(1+.276*abs(move))/cookTime)
       if(last<Math.floor(pan.brown*6))r.emit('crackle',pan.brown)
       if(pan.brown===1)mark('readyFlip')
    }else c.tip*=exp(-dt*8.231)
    break
 }
 case 'readyFlip':
    c.tip*=exp(-dt*8.231)
    if(tap){
       pan.side=pan.id?1:-1
       c.tossed={caught:false,aim:0,when:0}
       mark('toss')
       r.emit('flip','wind')
    }
    break
 case 'toss':{
    const u=(t-windTime)/flightTime
    const toss=c.tossed
    if(t>=windTime&&t-dt<windTime)r.emit('flip','air')
    toss.aim=mix(toss.aim,move,1-exp(-dt*9.13))
    const request=tap&&u>.097||use&&u>=.619
    if(!toss.caught&&request){
       toss.caught=true;toss.when=clamp(u)
    }
    if(u>=1){
       const caught=toss.caught||toss.aim*pan.side>.627
       const style=caught?(toss.when>.479&&toss.when<.834?'clean':'caught'):'rim'
       pan.turned=true;pan.catch=style;pan.rim=!caught
       pan.dish.catch=style
       mark('settle')
       r.emit('flip',style)
    }
    break
 }
 case 'settle':
    if(t>catchTime)mark(pan.rim?'rim':'filling')
    break
 case 'rim':
    if(use){mark('rescue');r.emit('flip','rescue')}
    break
 case 'rescue':
    if(t>.809){pan.rim=false;mark('filling')}
    break
 case 'filling':
    if(tap){
       if(pan.folded){mark('finishCrepe');break}
       mark('fold');r.emit('fold',c.flavour)
    }
    break
 case 'fold':
    if(t>=.982&&t-dt<.982)r.emit('fold',c.flavour)
    if(t>=foldTime){pan.folded=true;mark('glaze');r.emit('glaze',c.flavour)}
    break
 case 'glaze':
    if(t>1.819){
       if(c.flavour===0){c.tip=0;mark('flambe');r.emit('flambe')}
       else mark('finishCrepe')
    }
    break
 case 'flambe':
    c.tip=mix(c.tip,move,1-exp(-dt*8.16))
    if(t>=burnTime){c.tip=0;mark('finishCrepe')}
    break
 case 'finishCrepe':
    if(t>=serveTime){
       c.carry={...pan.dish}
       Object.assign(pan,emptySkillet(pan.id))
       c.stow=0
       r.emit('plate',c.carry.title)
       c.finish()
    }
    break
 }
 c.pressed=false
}
