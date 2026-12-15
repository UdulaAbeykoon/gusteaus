import {clamp,ease} from '../../run.js'
import {dishName,garnish} from './stations.js'
import {ingredients} from './stock.js'
import {broth} from './samples.js'

// Taste a spoonful with the proposed garnish. The pot keeps its original
// recipe, heat and stirring progress until the player chooses to plate.
export const tastingTime=5.41
const flavours=[
  'Garden-fresh courgette','Sweet tomato','Smoky aubergine','Honeyed carrot',
  'Buttery squash','Sweet red onion','Earthy mushroom'
]
const notes=['a fresh chive finish','a silky finish','a peppery kick','a bright lemon finish']
export function spoonful(c,r){
 const types=[...new Set(ingredients(c.current))],spice=c.spice
 const food=types.includes(6)?6:types.at(-1)
 const stock=food===undefined?broth[c.current.id]:flavours[food]
 const check=c.tickets.pin
 const exact=!!check&&check.food!==undefined&&types.includes(check.food)&&spice===check.spice
 const name=types.length?dishName(types):stock
 return {
    types,food,spice,name,garnish:garnish[spice],
    description:exact?'Just the way '+check.name+' likes it':stock+' with '+notes[spice],
    kick:Number(spice===2),sharp:Number(spice===3),mild:Number(spice===1),exact,
    yaw:r.yaw,pitch:r.pitch,
    time:0,leave:0,turn:0,events:0
 }
}
export function trySoup(c,r){
 if(c.state!=='stir'||!c.current||c.following||!r.chef.inControl)return false
 c.sample=spoonful(c,r)
 c.phase('sample')
 c.pressed=false
 r.emit('sample','dip')
 return true
}
const sounds=[[.409,'lift'],[1.079,'pinch'],[1.974,'blow'],[2.712,'sip'],[3.222,'swallow'],[3.729,'finish'],[5.194,'replace']]
export function savour(c,r,dt,input,pressed){
 const s=c.sample
 const t=c.age
 const turn=clamp(input.x||0,-1,1)
 if(!s.leave&&pressed&&t>.091)s.leave=dt
 if(s.leave){
    s.leave+=dt
 }else{
    s.time=t
    s.turn=clamp(s.turn+turn*dt*1.54,-1,1)
    while(s.events<sounds.length&&t>=sounds[s.events][0]){
       const event=sounds[s.events++][1]
       r.emit('sample',event==='finish'?s:event)
    }
 }
 if(s.leave>=.694||t>=tastingTime){
    c.sample=null
    c.motion=0;c.direction=Math.sign(turn)
    c.phase('stir')
 }
 c.pressed=false
}
export function sampleCues(s){
 const t=s.time
 const swing=(a,b,c,d)=>ease(a,b,t)*(1-ease(c,d,t))
 const leave=1-ease(0,.683,s.leave)
 const w=swing(.034,.573,4.753,5.392)*leave
 const hand=swing(.316,1.053,4.396,5.156)*leave
 const eye=swing(.308,1.173,4.357,5.138)*leave
 const taste=swing(1.196,1.976,3.114,3.8)*leave
 const spice=swing(.366,.971,1.207,1.626)*leave
 const blow=swing(1.669,1.993,2.219,2.478)*leave
 const sip=swing(2.287,2.711,3.039,3.462)*leave
 const tip=swing(2.676,2.938,3.016,3.303)*leave
 const assess=swing(2.892,3.244,3.498,3.873)*leave
 const swallow=swing(3.007,3.34,3.433,3.673)*leave
 const flavour=swing(3.283,3.637,4.13,4.523)*leave
 const nod=swing(3.881,4.049,4.135,4.349)*leave
 const wink=swing(3.371,3.518,3.861,4.147)*leave
 const load=swing(.147,.42,2.674,3.067)*leave
 const high=swing(.414,1.367,4.119,5.301)*leave
 const lens=swing(.041,1.15,4.304,5.362)*leave
 return {t,w,leave,hand,high,spice,blow,sip,tip,assess,swallow,flavour,nod,wink,load,lens,taste,eye,
    kick:s.kick*flavour,mild:s.mild*flavour,sharp:s.sharp*flavour}
}
