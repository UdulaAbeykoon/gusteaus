import assert from 'node:assert/strict'
import test from 'node:test'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {aisles} from '../src/paris/cuisine/aisle.js'
import {matches,canRead,servingHint,nextAction,suggestion,orderMarker,atRail,specials} from '../src/paris/cuisine/tickets.js'
import {covers,coverFor} from '../src/paris/cuisine/tableside.js'
import {passBell,block,burners,casseroles,griddles} from '../src/paris/cuisine/stations.js'
import {firstTaste,gesture} from '../src/paris/house/conversation.js'

const map=createMap(),events=[],r=new Explorer(map,(kind,payload)=>events.push([kind,payload]))
const q=r.chef,c=r.cooking,book=c.tickets
const dishes=[
 {types:[1],spice:1},
 {types:[0,1,2],spice:0,course:'confit',fan:Array.from({length:28},(_,i)=>i%3)},
 {types:[],course:'crepe',flavour:0},
 {types:[6],spice:2}
].map((d,i)=>({...d,title:specials[i].dish,type:'meal'}))
function start(chef=false){
 r.warp('kitchen');r.clock=0
 if(chef){assert.ok(q.board(r));tick(164)}
 events.length=0
}
function tick(n,input={},hz=60){for(let i=0;i<n;i++)r.step(1/hz,input)}
function pin(index){
 assert.ok(book.read(r))
 for(let i=0;i<4&&book.index!==index;i++)book.turn(r,1)
 book.close(r,true)
 assert.equal(book.pin,specials[index])
}
test('Each kitchen check uses an occupied place and a distinct recipe and finish',()=>{
 assert.equal(specials.length,4)
 for(const [i,t] of specials.entries()){
    assert.equal(t.name,covers[i].name)
    assert.equal(t.table,covers[i].seat.guest.table+1)
    for(const [j,d] of dishes.entries())assert.equal(matches(t,d),i===j)
    assert.equal(matches(t,{...dishes[i],flavour:1,spice:3}),false)
    assert.equal(matches(t,{...dishes[i],type:'ingredients'}),false)
    if(t.food!==undefined)assert.equal(matches(t,{...dishes[i],types:[0]}),false)
 }
})
test('Reading, changing and removing a pin never takes away the bowl or the carried slice',()=>{
 start(true)
 const veg={type:'ingredients',types:[1,2]},slice={food:1,piece:1}
 c.carry=veg;r.interaction.provision=slice
 pin(0)
 assert.equal(suggestion(r,book.pin).type,'pot')
 assert.ok(book.read(r))
 book.turn(r,-1);tick(25,{x:1,use:true})
 assert.equal(book.selected.name,'Oscar')
 assert.equal(book.offset(r.clock),3)
 book.close(r)
 assert.equal(book.pin,specials[0])
 pin(1)
 assert.equal(suggestion(r,book.pin),casseroles[0])
 assert.ok(book.read(r));book.close(r,true)
 assert.equal(book.pin,null)
 assert.equal(c.carry,veg);assert.equal(r.interaction.provision,slice)
 assert.equal(c.active,null)
 pin(2);assert.equal(suggestion(r,book.pin).type,'pot')
 r.warp('dining');assert.equal(book.pin,specials[2])
 start();assert.equal(book.pin,null)
 assert.equal(book.open,false)
})
test('During the hat transfer, cooking and tasting the existing actions keep priority',()=>{
 start()
 assert.ok(canRead(r))
 tick(4)
 assert.ok(r.interaction.use(r))
 assert.equal(book.read(r),false)
 start();q.board(r);tick(34)
 assert.equal(canRead(r),false)
 tick(142)
 assert.ok(c.open(r));tick(43)
 assert.equal(book.read(r),false)
 c.cancel()
 Object.assign(q,passBell.stand)
 assert.equal(atRail(r),true)
 c.carry=dishes[0];assert.equal(atRail(r),false)
 r.warp('home');assert.equal(canRead(r),false)
})
test('The waiter gets the same recognition as a personal delivery only after the bowl touches linen',()=>{
 start();pin(0)
 const meal={...dishes[0],at:r.clock}
 const ticket=c.orders.send(meal)
 tick(Math.floor(ticket.drop*60)-1)
 assert.equal(book.pin,specials[0]);assert.equal(book.memory.size,0)
 tick(4);assert.equal(book.pin,null)
 assert.equal(book.memory.get('judge'),meal)
 assert.equal(meal.favourite,true)
 for(let j=0;j<2;j++)tick(413)
 assert.equal(events.filter(([k])=>k==='favourite').length,1)
 pin(0);tick(120)
 assert.equal(book.pin,specials[0])
 assert.ok(c.orders.place('judge',{...dishes[3],at:r.clock}));tick(30)
 assert.equal(book.pin,specials[0])
 start();assert.equal(book.memory.size,0)
})
test('Guests still enjoy other meals and can request the favourite again',()=>{
 start()
 for(const [i,t] of specials.entries()){
    const id=t.id
    pin(i)
    const other={...dishes[(i+1)%4],at:r.clock}
    assert.ok(c.orders.place(id,other));tick(11)
    assert.equal(book.pin,t);assert.equal(other.favourite,undefined)
    const meal={...dishes[i],at:r.clock,guest:id}
    assert.ok(c.orders.place(id,meal));tick(2)
    assert.ok(meal.favourite)
    const seat=t.seat.seat.guest
    const look=(t,elapsed)=>{
       const order={served:t,arrival:t.at}
       const now=t.at+1.091+elapsed
       return firstTaste(gesture(now,seat,order),order,now)
    }
    const plain={...meal,favourite:false}
    assert.deepEqual(look(plain,3.7),{...look(meal,3.7),course:plain})
    assert.ok(look(meal,5.94).yaw<look(plain,5.94).yaw-.19)
    assert.equal(look(meal,5.94).hand,1)
    assert.equal(book.pin,null)
 }
 assert.equal(book.memory.size,4)
})
test('Directions cover both stoves, Colette and all four dining tables without moving the player',()=>{
 start();pin(3);assert.equal(suggestion(r,book.pin).label,'Colette')
 const queries=aisles(map)
 for(const k of [...covers,passBell,block,...griddles,...casseroles]){
    const path=queries.path(burners[1].stand,k.stand)
    assert.ok(path.length>0)
    assert.deepEqual(path.at(-1),{x:k.stand.x,z:k.stand.z})
 }
 for(const hz of [30,60,144])for(const [i,t] of specials.entries()){
    start(true);pin(i)
    Object.assign(q,(i===2?griddles[0]:burners[1]).stand)
    c.carry={...dishes[i]}
    let move,found
    for(let k=0;k<18*hz;k++){
       if(coverFor(q,c)?.guest===t.id){found=true;break}
       if(k%4===0){
          // Walk past the optional bell, then use the pinned marker.
          const marker=r.room==='kitchen'?queries.guide(q,t.seat):orderMarker(r,null)
          const to=marker.stand
          const x=to.x-q.x,z=q.z-to.z,f=1/Math.max(.18,Math.hypot(x,z))
          move={x:x*f,z:z*f}
       }
       r.step(1/hz,move)
    }
    assert.ok(found,t.name+' '+hz)
    assert.equal(book.pin,t);assert.equal(c.count,0)
    assert.equal(suggestion(r,t),t.seat)
 }
})

test('Instructions respond to the food in hand, mixtures on the stove and the correct diner',()=>{
 start(true);pin(0)
 const tomato=specials[0],ratatouille=specials[1],oscar=specials[3]
 c.carry={type:'ingredients',types:[0,3]}
 assert.equal(suggestion(r,tomato),block)
 assert.match(nextAction(r,tomato),/tomato/i)
 const site=burners.at(-1),pan=c.pans[site.i]
 pan.pieces.push({food:1})
 assert.equal(suggestion(r,tomato),site)
 assert.equal(orderMarker(r,site),undefined)
 assert.ok(orderMarker(r,burners[0]))
 assert.match(nextAction(r,tomato),/Crème fraîche/)
 c.carry=null
 assert.equal(suggestion(r,tomato),site)
 c.braisers[1].dish=dishes[1];pin(1)
 assert.equal(suggestion(r,ratatouille),casseroles[1])
 c.carry={type:'ingredients',types:[0]}
 assert.equal(suggestion(r,ratatouille),casseroles[0])
 pin(3);c.carry=null;pan.types=[6]
 assert.equal(suggestion(r,oscar),site)
 assert.match(nextAction(r,oscar),/Cracked pepper/)
 for(const [i,t] of specials.entries()){
    pin(i);c.carry={...dishes[i]}
    assert.ok(servingHint(c).includes(t.name))
    assert.ok(servingHint(c).includes('table '+t.table))
    assert.ok(servingHint(c).includes('bell'))
    assert.equal(suggestion(r,t),passBell)
    assert.match(nextAction(r,t),/bell/)
 }
})
test('The optional direction and acknowledgement stay in the restaurant',()=>{
 start();pin(0)
 const ticket=c.orders.send({...dishes[0],at:r.clock})
 tick(Math.ceil(ticket.drop*60)+2)
 assert.ok(book.thanks)
 pin(1)
 r.warp('home')
 tick(365)
 assert.equal(events.some(([type])=>type==='favourite'),false)
 assert.equal(suggestion(r,book.pin),undefined)
 assert.equal(nextAction(r,book.pin),'')
 assert.equal(orderMarker(r),undefined)
 r.warp('dining')
 assert.equal(book.pin,specials[1])
 assert.ok(suggestion(r,book.pin))
})
