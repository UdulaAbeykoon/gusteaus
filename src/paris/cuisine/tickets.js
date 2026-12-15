import {ease,mix} from '../../run.js'
import {covers} from './tableside.js'
import {aisles} from './aisle.js'
import {topBatches,atStation,passBell,garnish,mushroom,block,closestPan,closestStove,griddles,burners,casseroles} from './stations.js'
import {stoves,pass,fungus} from '../house/layout.js'

// Each check refers to the actual place setting. The dish may be
// prepared before or after reading it. There is no service deadline.
export const specials=[
 {id:'judge',food:1,spice:1,art:'tomato',dish:'Tomato velouté',
    lines:['Ripe tomatoes, please.','A swirl of cream on top.'],prep:'Tomato · Crème fraîche'},
 {id:'man',course:'confit',spice:0,art:'fan',dish:'Ratatouille',
    lines:['Thin rounds, neatly layered.','Finish with chives.'],prep:'Shallow pan · Chives'},
 {id:'lucien',course:'crepe',flavour:0,art:'orange',dish:'Crêpe Suzette',
    lines:['Orange butter, please.','I love the little flame.'],prep:'Crêpe pan · Orange butter'},
 {id:'oscar',food:mushroom,spice:2,art:'cap',dish:'Mushroom velouté',
    lines:['Colette’s mushrooms','and a twist of pepper.'],prep:'Mushroom · Cracked pepper'}
].map((p,index)=>{
 const seat=covers.find(k=>k.guest===p.id)
 return {...p,index,seat,name:seat.name,table:seat.seat.guest.table+1}
})
export function matches(check,meal){
 if(!meal||meal.type!=='meal'||!check)return false
 if((meal.course||'soup')!==(check.course||'soup'))return false
 if(check.course==='crepe')return meal.flavour===check.flavour
 if(check.spice!==meal.spice)return false
 return check.food===undefined||meal.types.includes(check.food)
}
const inRestaurant=r=>r.room==='kitchen'||r.room==='dining'
export function canRead(r){
 const {interaction:h,chef:q,cooking:c}=r
 if(c.active||c.following||r.walling||r.broth.dive||r.broth.inside||h.current||h.balance||h.reprimand)return false
 if(!inRestaurant(r))return false
 if(r.supportBlock?.carrier||r.ride||r.rope)return false
 return q.mounted?q.inControl:!!r.ground
}
export const atRail=(r,secondary=false)=>{
 if(!canRead(r))return false
 const q=r.chef,c=r.cooking
 if(q.inControl)return !secondary&&!c.canFollow&&!c.plating&&atStation(q)===passBell
 const p=r.interaction.prompt
 return secondary&&!!p&&(p.type==='bell'||p.type==='rack'&&p.kind!=='pan'&&Math.abs(p.z-stoves[0].z)<.1)&&!p.extra
}
export class TicketBook{
 constructor(){this.reset()}
 reset(){
    this.open=false
    this.thanks=null
    this.index=0;this.from=0;this.start=0
    this.pin=null;this.previous=null;this.memory=new Map()
 }
 get selected(){return specials[this.index]}
 read(r){
    if(!canRead(r))return false
    if(this.pin)this.index=this.pin.index
    this.open=true;this.from=this.index;this.start=r.clock
    r.emit('paper',false)
    return true
 }
 offset(clock){
    return mix(this.from,this.index,ease(.007,.416,clock-this.start))
 }
 turn(r,dir){
    if(!this.open||!dir)return
    this.from=this.offset(r.clock)
    this.start=r.clock
    this.index=(this.index+specials.length+Math.sign(dir))%specials.length
    r.emit('paper',true)
 }
 close(r,choose=false){
    if(!this.open)return
    this.open=false
    if(choose){
       this.pin=this.selected===this.pin?null:this.selected
       this.previous=this.pin?r.cooking.orders.atSeat(this.pin.id)?.served:null
       r.emit('ticket',this.pin)
    }else r.emit('paper',false)
 }
 dispatch(c){
    const check=matches(this.pin,c.last)?this.pin:null
    const trip=c.orders.send(c.last,check?.seat)
    // Keep the slip with the plate if another order is pinned on the way.
    trip.check=check
    return trip
 }
 update(r){
    if(this.open&&!canRead(r))this.close(r)
    if(this.thanks&&r.clock>=this.thanks.at){
       if(!this.open&&inRestaurant(r))r.emit('favourite',this.thanks.choice)
       this.thanks=null
    }
    const orders=r.cooking.orders,trip=orders.trip
    const sent=trip?.check&&orders.atSeat(trip.id)?.served===trip.order
    const choice=sent?trip.check:this.pin
    if(!choice)return
    const meal=orders.atSeat(choice.id)?.served
    if(!meal||meal===this.previous||!matches(choice,meal))return
    if(sent)trip.check=null
    meal.favourite=true
    this.memory.set(choice.id,meal)
    if(choice===this.pin){this.previous=null;this.pin=null}
    this.thanks={choice,at:r.clock+5.41}
 }
}
// A prepared soup stays in the copper pot when the player steps away.
// Look for that pot again before sending them back to the cutting board.
function hasFood(pan,id){
 return pan.types.includes(id)||pan.pieces.some(p=>p.food===id)
}
function prepared(c,q,t){
 if(t.food===undefined)return
 let best=null,dist=Infinity
 for(const p of burners){
    if(!hasFood(c.pans[p.i],t.food))continue
    const d=Math.hypot(q.x-p.stand.x,q.z-p.stand.z)
    if(d<dist){best=p;dist=d}
 }
 return best
}
function panFor(c,q){
 const near=closestPan(q),far=casseroles[1-near.i]
 const available=p=>!!c.carry!==!!c.braisers[p.i].dish
 return available(near)?near:available(far)?far:null
}
function onTheWay(c,t){
 return c.orders.queue.some(trip=>trip.id===t.id&&matches(t,trip.order)&&trip.order!==c.orders.atSeat(t.id)?.served)
}
export function servingHint(c){
 const t=c.tickets.pin
 if(!matches(t,c.carry))return 'Serve a guest in the dining room or ring the bell by the doors.'
 if(!c.orders.counter)return 'Take it to '+t.name+' at table '+t.table+' or ring the bell by the doors.'
 return 'Carry it through the doors to '+t.name+' at table '+t.table+'.'
}
export function nextAction(r,t){
 const c=r.cooking,q=r.chef,h=r.interaction
 if(!t||!inRestaurant(r))return ''
 const dish=c.carry,prep=dish?.type==='ingredients'
 const slice=h.provision?.food
 if(!q.mounted){
    if(onTheWay(c,t))return 'The waiter is on his way'
    if(t.food===mushroom&&slice!==mushroom&&!c.plating&&!prepared(c,q,t)){
       if(slice!==undefined)return 'Use your slice first'
       if(h.prompt?.cap!==undefined)return 'Carry a mushroom slice'
       if(h.prompt?.extra?.type==='space'||h.prompt?.type==='space')return 'Move Linguini aside'
       return h.mushrooms.ready?'Go to Colette’s board':h.mushrooms.active?'Slice with Colette':'Visit Colette by the plates'
    }
    if(slice===mushroom||dish)return 'Find Linguini and climb in'
    return 'Climb into Linguini’s hat'
 }
 if(c.plating){
    if(!matches(t,dish))return 'Serve this dish first'
    return !c.orders.counter&&r.room==='kitchen'?'Ring the bell or serve in person':r.room==='kitchen'?'Carry it through the doors':'Serve '+t.name+' at table '+t.table
 }
 if(onTheWay(c,t))return 'The waiter is on his way'
 if(r.room==='dining')return 'Back through the kitchen doors'
 if(c.griddle)return t.course==='crepe'?'Orange butter':t.prep
 if(c.current){
    if(t.food===undefined)return t.prep
    if(!hasFood(c.current,t.food)&&slice!==t.food&&!dish?.types.includes(t.food))return t.prep
    return 'Finish with '+garnish[t.spice].toLowerCase()
 }
 if(c.braising)return t.course==='confit'?'Finish with chives':t.prep
 if(t.course==='crepe')return prep?'Cook your vegetables first':'Crêpe pan · Orange butter'
 if(t.course==='confit')return panFor(c,q)?'Shallow pan · Chives':prep?'Cook your vegetables first':'Chop a vegetable'
 if(dish?.types.includes(t.food)||slice===t.food||prepared(c,q,t))return 'Soup pot · '+garnish[t.spice]
 if(t.food===mushroom)return 'Jump down by the board'
 if(prep&&dish.types.length>=topBatches)return 'Cook your vegetables first'
 return 'Chop a tomato'
}


const plates={x:1.837,y:1.086,z:3.47,label:'Colette',stand:{x:1.837,z:3.47}}
const cap={...fungus,label:'Mushrooms',stand:fungus}
const aisle={x:pass,y:1.361,z:.492,stand:{x:pass,z:.492},label:'Kitchen'}
// Choose a physical location without changing the selected ingredient
// or taking over any of the movement and seasoning controls.
export function suggestion(r,t){
 const c=r.cooking,q=r.chef,h=r.interaction,slice=h.provision?.food
 if(!t||!inRestaurant(r)||c.active||c.following||q.look>.14||h.current||h.balance||r.broth.dive)return
 if(onTheWay(c,t)&&!c.carry)return
 if(!q.mounted){
    if(t.food===mushroom&&slice===undefined&&!c.plating&&!h.mushrooms.active&&!prepared(c,q,t)){
       if(r.room!=='kitchen')return aisle
       if(h.prompt?.type==='lesson'||h.prompt?.extra?.type==='lesson'||h.prompt?.cap!==undefined)return
       return h.mushrooms.ready?cap:plates
    }
    if(q.near(r))return
    return {x:q.x,y:1.912,z:q.z,stand:q,label:'Linguini'}
 }
 if(!q.inControl)return
 if(c.plating){
    if(matches(t,c.carry)){
       if(r.room==='kitchen'&&q.x>pass+1.311&&!c.orders.counter)return passBell
       return t.seat
    }
    return r.room==='kitchen'?passBell:null
 }
 if(r.room==='dining')return aisle
 if(t.course==='crepe'&&!c.carry)return griddles[Number(q.x>0)]
 if(t.course==='confit')return panFor(c,q)||(c.carry?closestStove(q):block)
 if(t.course==='crepe')return closestStove(q)
 if(c.carry?.types.includes(t.food)||slice===t.food)return closestStove(q)
 const ready=prepared(c,q,t)
 if(ready)return ready
 if(t.food!==mushroom&&c.carry?.types.length>=topBatches)return closestStove(q)
 return block
}
export function orderMarker(r,site){
 const q=r.chef,t=r.cooking.tickets.pin
 const goal=suggestion(r,t)
 if(!goal||site===goal||goal.type==='pot'&&site?.type==='pot'&&
 (r.cooking.carry?.types.includes(t.food)||r.interaction.provision?.food===t.food||hasFood(r.cooking.pans[site.i],t.food))||goal.type==='crepe'&&site?.type==='crepe')return
 if(!q.inControl)return goal
 const destination=aisles(q.map).guide(q,goal)
 if(destination.via){
    if(goal.type==='prep')destination.label='Board'
    if(goal.type==='pot')destination.label='Soup'
    if(goal.type==='crepe')destination.label='Crêpes'
    if(goal.type==='pass')destination.label='Bell'
 }
 return destination
}

