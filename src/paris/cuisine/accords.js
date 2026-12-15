import {flavours} from './stations.js'
import {clamp,ease} from '../../run.js'

// Triangular table in the same order as the chopping board, with
// Colette's mushrooms last. Descriptions apply in either tasting order.
const pairs=[
 ['A cool green crunch in sweet tomato juice',
  'Fresh courgette lifts the smoky aubergine',
  'Two different crunches, one grassy and one sweet',
  'Cool courgette gives way to buttery squash',
  'Sharp onion against a cool, nutty finish',
  'Tender mushroom with a fresh green snap'],
 ['The tomato cuts through a soft, smoky bite',
  'A sweet crunch with a tangy finish',
  'Mellow squash soaks up the tomato juice',
  'Juicy tomato takes the edge off the onion',
  'A bright start and a deep, savoury finish'],
 ['Honeyed carrot crunches through the soft aubergine',
  'Velvety squash with a hint of smoke',
  'Smoky aubergine softens the onion’s bite',
  'Soft, woodsy and just a little smoky'],
 ['Honeyed carrot and a buttery finish',
  'A sharp little sting after the sweet crunch',
  'A sweet snap against the soft mushroom cap'],
 ['A flash of onion through the mellow squash',
  'Buttery squash brings out a toasted, nutty note'],
 ['Earthy mushroom with a bright onion kick']
]
export const memory=12
export function pairing(left,right){
 const i=Math.min(left,right),j=Math.max(left,right)
 return pairs[i]?.[j-i-1]
}
export function ingredient(c){
 if(!c||c.type!=='taste'||c.collect||c.course||c.site||c.seat||!flavours[c.food])return
 if(c.key==='block'||c.fromMouth||c.round||c.cap!=null||c.side||c.crumb?.shape==='cut')return c.food
}

// Only count a swallowed bite. Carrying a slice, cancelling the reach or
// picking the same ingredient twice must never invent a pairing.
export function rememberBite(r,c,input){
 const h=r.interaction,prior=h.lastTaste,id=ingredient(c)
 h.lastTaste=null
 if(id===undefined)return
 h.lastTaste={food:id,at:h.elapsed}
 const other=prior&&h.elapsed-prior.at<=memory&&prior.food!==id?prior.food:id
 const both=id!==other
 const flavour=both?pairing(other,id):flavours[id].flavour
 const name=both?flavours[other].name+' & '+flavours[id].name.toLowerCase():flavours[id].name
 c.notes={name,flavour,id,other,both,age:0,held:0,level:0,heard:false}
 if(both||input.sniff)sound(r,c.notes)
}
function sound(r,n){
 n.heard=true
 r.emit('accord',{name:n.name,flavour:n.flavour,first:n.other,last:n.id,both:n.both})
}
export function tasteTime(c,r,input,dt){
 const n=c.notes
 if(!n)return
 n.age+=dt
 n.holding=false
 if(input.sniff&&c.t<1.513){
    if(!n.heard)sound(r,n)
    // Three chews have already completed. Hold the breath, never the
    // moving hands or the ingredient on the way to the mouth.
    if(c.t>=1.463&&n.held<2.614){
       const linger=Math.min(dt,c.t-1.462,2.614-n.held)
       c.t-=linger;n.held+=linger;n.holding=true
    }
 }
 if(n.heard){
    n.level=clamp(n.level+dt*4.89)
    n.glow=ease(0,1,n.level)*(1-ease(1.492,1.882,c.t))
 }
}

// Small, distinct cells in D minor over the existing waltz. A second
// ingredient answers from the other side of the stereo field.
const notes=[[74,81,79],[77,81,86],[62,69,72],[84,81,86],[69,72,77],[91,89,84],[65,69,74]]
const spectra=[[1,2.009,3.013,5.004],[1,2.001,3.996],[1,1.998,3.012],[1,2.021,5.054],[1,2.002,4.006,6.033],[1,2.21,4.12],[1,2.002,3.022,4.014]]
export function playAccord({first,last,both},ring){
 const voice=(id,start,side,gain,lead=false)=>{
    const air=[.32,.358,.545,.196,.41,.237,.389][id]
    for(let i=0;i<3;i++){
       const midi=notes[id][i]
       const hz=440*2**((midi-69)/12)
       // Leave space for the other voice, especially when a low,
       // resonant ingredient is followed by a short, high one.
       const interval=[.108,.113,.142,.081,.134,.103,.127][id]
       const t=start+i*(lead?Math.min(.102,interval*.874):interval)
       const tail=lead?Math.min(.608,air*1.79):air*(i===2?3.18:1.798)
       const amplitude=gain*(1-i*.129)*Math.min(1,Math.sqrt(818/hz))
       ring(hz,amplitude,tail,spectra[id],t,side*(1-.18*i),1.001)
    }
 }
 if(both)voice(first,.018,-.406,.045,true)
 voice(last,both?.291:.048,both?.394:.103,.054)
}
