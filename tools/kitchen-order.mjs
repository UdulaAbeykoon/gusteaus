// Drive the real keyboard bindings from the counter to the pass.
// Gaps between renders still advance fixed-step movement and cooking.
import {createMap} from '../src/paris/map.js'
import {aisles} from '../src/paris/cuisine/aisle.js'
import {specials} from '../src/paris/cuisine/tickets.js'
import {play} from './kitchen-live.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [id='first-course',...args]=process.argv.slice(2),live=args.includes('live')
const sweet=args.includes('crepe'),alternate=args.includes('right'),miss=args.includes('miss')
const braise=args.includes('confit'),portrait=args.includes('portrait'),hud=args.includes('hud')
const forest=args.includes('mushroom'),guest=args.includes('personal')
const pinned=args.includes('ticket'),check=specials[sweet?2:braise?1:forest?3:0]
const marks=Number(args.find(n=>n.startsWith('dish='))?.slice(5)??(sweet?0:1))
await play(id,async(p,shoot,dir)=>{
 const rows=[]
 const rest=async (n,shot)=>{
    const result=await p.evaluate(({n,live,shot})=>{
       const {engine:e,run:r}=paris,c=r.cooking,q=r.chef
       const list=[]
       for(let i=0;i<Math.max(1,n);i++){
          if(n)paris.sample(1/60)
          if(!live&&i<n-1)continue
          paris.still(1/60,!live)
          const {cam}=e.subject(),crew=e.crew
          const ends=[crew.linguini.left,crew.linguini.right].map(h=>h.state.error)
          const {work}=crew.hands
          list.push({s:shot,n:r.clock,x:q.x,z:q.z,a:q.a,mode:q.mode,inside:q.inside,cut:q.cutaway,state:c.state,view:c.following?.view,q:c.orders.q,foot:c.orders.foot,age:c.age,holding:c.carry?.type,
             pan:c.current?.id,fan:c.fan?.length,lead:c.lead,steps:c.chops,portion:c.progress,selected:c.selection,seasoning:c.spice,served:c.count,
             lens:cam.position.toArray(),heading:cam.quaternion.toArray(),f:e.stats().focus,ends,target:work?.point?.toArray(),palm:work?.left?.hand?.toArray(),grip:work?.right?.hand?.toArray(),
             hand:work?.bowl?.pos?.toArray(),item:work?.tool?.pos?.toArray(),title:document.querySelector('#orders').textContent})
       }
       return list
    },{n,live,shot})
    rows.push(...result)
    if(shot)await shoot(shot,hud)
 }
 const press=code=>p.keyboard.press(code)
 const down=code=>p.keyboard.down(code)
 const up=code=>p.keyboard.up(code)
 await p.evaluate(()=>{paris.run.warp('kitchen');paris.run.clock=0})
 await rest(0,'start')
 if(pinned){
    await press('Tab')
    await rest(9)
    for(let i=0;i<check.index;i++){await press('d');await rest(28)}
    await rest(21,'order')
    assert.ok(await p.locator('#checkReader').isVisible())
    await press('e');await rest(15,'pinned')
    assert.equal(await p.evaluate(()=>paris.run.cooking.tickets.pin?.id),check.id)
 }
 if(forest){
    await down('d');await rest(83);await up('d');await rest(20,'plates')
    assert.match(rows.at(-1).title,/Colette/)
    await press('q');await rest(45,'step');await rest(20,'notice');await rest(53,'guard')
    await down('e');await rest(12,'cut');await rest(40,'open');await rest(35,'middle')
    await rest(27,'last');await up('e');await rest(33,'offer')
    await rest(97,'taste')
    assert.equal(await p.evaluate(()=>paris.run.interaction.prompt?.food),6)
    await press('q');await rest(49,'cap');await rest(36)
    await down('a');await rest(59);await up('a');await rest(14,'hello')
    assert.equal(await p.evaluate(()=>paris.run.interaction.provision?.food),6)
 }
 // Use continuous keyboard input to follow the course indicated by the
 // game. The actual server can still make the player slow or sidestep.
 async function carryByHand(){
    const plan=aisles(createMap()),pressed=new Set()
    for(let n=0;n<1500;n+=5){
       const q=rows.at(-1)
       if(q.title.includes('Serve '+check.name))break
       const goal=plan.guide(q,check.seat).stand
       const angle=Math.atan2(goal.x-q.x,q.z-goal.z)
       const x=Math.sin(angle),z=Math.cos(angle)
       const want=new Set()
       if(Math.abs(x)>.3827)want.add(x>0?'d':'a')
       if(Math.abs(z)>.3827)want.add(z>0?'w':'s')
       for(const key of pressed)if(!want.has(key)){await up(key);pressed.delete(key)}
       for(const key of want)if(!pressed.has(key)){await down(key);pressed.add(key)}
       await rest(5,n%110===0?'route'+n:undefined)
    }
    for(const key of pressed)await up(key)
    await rest(9,'guest')
    const q=rows.at(-1)
    assert.ok(q.title.includes('Serve '+check.name),JSON.stringify([q.x,q.z,q.title,check.name]))
 }
 async function atTable(){
    if(pinned)await carryByHand()
    else{
    await down('a')
    await rest(sweet?41:braise?89:123,'carryOut')
    await rest(71,'doors')
    await rest(sweet?62:97,'carpet')
    await rest(sweet?160:braise?97:126,'hall')
    await up('a');await rest(13,'guest')
    assert.match(rows.at(-1).title,/Serve Mathilde/)
    }
    await press('e')
    await rest(17,'approachTable');await rest(26,'present');await rest(37,'lower')
    await rest(29,'place');await rest(25,'thankYou');await rest(29,'back')
    await rest(53,'waiting');await rest(43,'scoop')
    await rest(62,'liftSpoon');await rest(42,'firstBite');await rest(55,'taste')
    await rest(53,'like');await rest(61,'reply')
    assert.equal(rows.at(-1).state,'thanks')
    assert.equal(rows.at(-1).served,1)
    assert.equal(await p.evaluate(id=>paris.run.cooking.orders.atSeat(id)?.served===paris.run.cooking.last,pinned?check.id:'judge'),true)
    await down('d');await rest(60,'leave');await up('d');await rest(19,'returning')
    assert.equal(rows.at(-1).state,'free')
    assert.equal(rows.at(-1).holding,undefined)
 }
 await press('Enter');await rest(177,'hat')
 if(args.includes('inside')){
   await press('q');await rest(38,'bonnet')
   assert.equal(rows.at(-1).cut,1)
 }
 if(sweet){
    const dir=alternate?'d':'a'
    await down('w');await rest(146,'ranges');await up('w')
    await down(dir);await rest(alternate?94:67,'find');await up(dir);await rest(15,'there')
    await press('e');await rest(12,'close');await rest(31,'pan')
    for(let i=0;i<marks;i++){await press('d');await rest(8,'pick'+i)}
    await down('e');await rest(35,'cream');await rest(21,'wet');await rest(72,'bend');await rest(81,'golden')
    await up('e');await rest(20,'ready')
    await press('e');await rest(20,'toss');await rest(14,'lift');await rest(20,'air')
    if(!miss)await press('e')
    await rest(7,'side');await rest(16,'land');await rest(50,'settle')
    if(miss){await press('e');await rest(21,'rescue');await rest(36,'recover')}
    await press('e');await rest(21,'fold');await rest(26,'corner');await rest(32,'twice');await rest(25,'final')
    await rest(46,'glaze');await rest(33,'zest');await rest(17,'recipe')
    if(marks%3===0){
       await rest(21,'flash');await rest(13,'peak')
       await down('a');await rest(27,'leanLeft');await up('a')
       await down('d');await rest(18,'leanRight');await up('d')
       await rest(22,'fade');await rest(21,'blue')
    }
    await rest(24,'raise')
    await rest(19,'begin');await rest(24,'slide');await rest(15,'transfer')
    await rest(11,'serve');await rest(15,'return');await rest(37,'dish')
    await down('a');await rest(32,'move');await rest(alternate?198:41,'leftEnd');await up('a')
    if(guest){
       await down('s');await rest(86,'approach');await up('s')
       await atTable()
    }else{
    await down('s');await rest(113,'approach');await up('s')
    await down('a');await rest(92,'walk');await up('a');await rest(13,'pass')
    await down('s');await rest(25);await up('s');await rest(13,'bell')
    }
 }else{
 if(!forest){
 await press('e');await rest(10,'lean');await rest(26,'block')
 for(let i=0;i<marks;i++){await press('d');await rest(8,'pick'+i)}
 await down('e')
 await rest(9,'slice1');await rest(6,'slice2')
 await rest(32,'slice3');await rest(25,'slice4');await rest(40,'slice5')
 await rest(30,'sweep');await rest(20,'gather');await rest(26,'caught')
 await rest(46,'bowl');await up('e')
 }
 if(braise){
    await down('w');await down('a');await rest(45,'carry');await rest(26);await up('w')
    await rest(54,'arrive');await up('a');await rest(18,'pan')
    await press('e');await rest(35,'mise')
    await down('e');await rest(6,'in');await rest(7,'lift');await rest(5,'touch')
    await rest(7,'touch2');await rest(8,'down');await rest(6,'lift2')
    await rest(14,'ring1');await press('d');await rest(48,'ring2')
    await rest(65,'ring4');await press('a');await rest(79,'ring6')
    await rest(39,'flower');await rest(22,'sear');await rest(56,'sear1')
    await rest(31,'sear2');await rest(49,'glaze')
    await rest(55,'golden')
    await up('e');await rest(9);if(!pinned)await press('d');await rest(16,'ready')
    await press('e');await rest(18,'salt');await rest(21,'salt2')
    await rest(19,'finish');await rest(22,'grip');await rest(24,'lifted');await rest(23,'high')
    await rest(48,'dish')
    if(guest)await atTable()
    else{
    await down('s');await rest(29,'move');await up('s')
    await down('a');await rest(62,'walk');await rest(55);await up('a');await rest(13,'pass')
    await down('s');await rest(33);await up('s');await rest(13,'bell')
    }
 }else{
 await down('w');await down('a')
 await rest(28,'carry');await rest(29,'arrive')
 await up('a');await rest(25);await up('w')
 await rest(17,'pot');await down('e')
 await rest(17,'stand');await rest(33,'pour');await rest(14,'rain')
 await rest(21,'empty');await rest(16,'spoon')
 if(forest)await rest(73,'infuse')
 await rest(36,'stir1');await rest(34,'stir2');await rest(89,'simmer')
 await up('e');await rest(16);await press('d');if(forest&&pinned)await press('d');await rest(16,'ready')
 if(args.includes('taste')){
    const before=await p.evaluate(()=>paris.run.cooking.progress)
    await press('x')
    await rest(27,'liftTaste');await rest(39,'pinch')
    await rest(59,'cool')
    await rest(45,'lip')
    assert.equal(await p.evaluate(()=>paris.run.cooking.state),'sample')
    await rest(57,'opinion')
    if(pinned)assert.equal(await p.evaluate(()=>paris.run.cooking.sample.exact),true)
    await rest(30,'nod');await rest(53,'dip');await rest(25,'stirAgain')
    assert.equal(await p.evaluate(()=>paris.run.cooking.state),'stir')
    assert.equal(await p.evaluate(()=>paris.run.cooking.progress),before)
 }
 await press('e')
 await rest(12,'salt');await rest(18,'salt2');await rest(20,'done')
 await rest(21,'ladle');await rest(25,'ladle2');await rest(21,'cream')
 await rest(19,'ladle3');await rest(39,'soup')
 if(forest)assert.equal(await p.evaluate(()=>paris.run.cooking.carry?.title),'Velouté de champignons')
 if(guest)await atTable()
 else{
 await down('s');await rest(28,'move');await up('s')
 await down('a');await rest(83,'walk');await rest(92);await up('a');await rest(13,'pass')
 await down('s');await rest(33);await up('s');await rest(13,'bell')
 }
 }
 }
 if(!guest){await press('e');await rest(27,'plate');await rest(20,'plate2');await rest(33,'ring');await rest(48,'served')}
 if(args.includes('service')){
    await press('e')
    const steps=[1.4,2,3,4,5,6,7.3,7.5,8.6,10,12,15,18,20,21.5,21.7,23.4,25,26.9,27.2,28,29,30.3,31,32.1,32.4,33.5,34.5,35.5,36.5,37.5,38.5,39.6,41,42.23,43,45,46,47,48,49.6,50.3]
    const feet=await p.evaluate(points=>points.map(q=>paris.run.cooking.orders.trip?.road?.stepFor(q)??q),steps)
    for(const [i,mark] of steps.entries()){
       await rest(Math.max(1,Math.round(60*.424*(feet[i]-rows.at(-1).foot))),'q'+mark)
    }
    const shots=new Set(rows.map(r=>r.view))
    for(const f of ['pass','aisle','table','bowl','taste','friends'])assert.ok(shots.has(f),'No '+f+' view')
    assert.equal(rows.at(-1).view,undefined)
    assert.ok(await p.evaluate(id=>paris.run.cooking.orders.atSeat(id)?.served===paris.run.cooking.last,pinned?check.id:'judge'))
 }
 if(pinned&&(guest||args.includes('service'))){
    assert.ok(await p.evaluate(()=>paris.run.cooking.last.favourite))
    assert.equal(await p.evaluate(()=>paris.run.cooking.tickets.pin?.id),undefined)
    await press('Tab');await rest(28,'delivered')
    assert.ok(await p.locator('#checkReader').isVisible())
    await press('q');await rest(7)
 }
 await press('Enter');await rest(126,'exit')
 assert.equal(rows.at(-1).cut,0)
 fs.writeFileSync(dir+'/order.json',JSON.stringify(rows))
 console.log(rows.filter((e,i,a)=>!i||a[i-1].state!==e.state).map(v=>v.state+'@'+v.n.toFixed(2)).join(' '),
  'served',rows.at(-1).served,'Wrist error',Math.max(...rows.flatMap(q=>q.ends)))
 if(sweet){
    const result=await p.evaluate(()=>paris.run.cooking.last)
    assert.equal(result?.course,'crepe')
    assert.equal(result.flavour,marks%3)
    assert.equal(result.catch,miss?'rim':'clean')
 }
 assert.equal(rows.at(-1).served,1)
 assert.equal(rows.at(-1).mode,'rat')
 assert.ok(rows.every(row=>row.lens.every(Number.isFinite)))
},{...(portrait?{width:714,height:1253}:{}),safari:args.includes('webkit'),query:'?test'})

