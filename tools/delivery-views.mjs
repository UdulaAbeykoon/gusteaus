// A single pass through the dining room for checking the blocking at
// each service table. Use kitchen-order for full keyboard playthroughs.
import {play} from './kitchen-live.mjs'
import {specials} from '../src/paris/cuisine/tickets.js'
import {passBell} from '../src/paris/cuisine/stations.js'
import {pace} from '../src/paris/cuisine/orders.js'
import assert from 'node:assert/strict'
const [id='service',range='0123',cues='5,12,15,17,20,21,23,25,27,28,30,32.4,34,36,38,40,43,45,46,48,49',...args]=process.argv.slice(2)
const meals=[
 {types:[1],spice:1},
 {types:[1,2,0],spice:0,course:'confit',fan:Array.from({length:28},(_,i)=>i%3)},
 {types:[],course:'crepe',flavour:0,catch:'clean'},
 {types:[6],spice:2}
].map((d,i)=>({...d,type:'meal',title:specials[i].dish}))
const portrait=args.includes('portrait'),hud=args.includes('hud')
await play(id,async (p,shoot)=>{
 for(const k of [...range].map(Number)){
    const guest=specials[k].id
    const run=await p.evaluate(({k,stand,dish})=>{
       const {run:r}=paris,c=r.cooking,q=r.chef,b=c.tickets
       r.warp('kitchen');r.clock=0
       q.board(r)
       for(let j=0;j<165;j++)r.step(1/60,{})
       Object.assign(q,stand)
       if(!b.read(r))throw Error('Cannot pin')
       for(let n=0;n<4&&b.index!==k;n++)b.turn(r,1)
       b.close(r,true)
       c.carry=dish
       c.open(r)
       for(let j=0;j<141;j++)r.step(1/60,{})
       c.open(r)
       paris.still(1/60,true)
       return c.following?.ticket.id
    },{k,stand:passBell.stand,dish:meals[k]})
    assert.equal(run,guest)
    for(const mark of cues.split(',').map(Number)){
       const state=await p.evaluate(({mark,pace})=>{
          const {run:r,engine:e}=paris,c=r.cooking
          const trip=c.following.ticket
          const target=trip.start+pace*(trip.road?.stepFor(mark)??mark)
          while(r.clock+1/60<=target+.00001)r.step(1/60,{})
          paris.still(1/60,true)
          const {cam}=e.subject()
          return [c.orders.q,c.following.view,...cam.position.toArray(),...cam.quaternion.toArray()]
       },{mark,pace})
       assert.ok(state[1]&&Math.abs(mark-state[0])<.048&&state.slice(2).every(Number.isFinite))
       await shoot(guest+mark,hud)
    }
    console.log(guest,'checked')
 }
},{...(portrait?{width:706,height:1231}:{width:1264,height:790}),safari:args.includes('webkit'),query:hud?'?test':'?test&clean'})
