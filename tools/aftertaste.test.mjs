import test from 'node:test'
import assert from 'node:assert/strict'
import {Orders,patron,pace} from '../src/paris/cuisine/orders.js'
import {tableside} from '../src/paris/house/reservations.js'
import {firstTaste,gesture} from '../src/paris/house/conversation.js'
import {listen,flavoursOf} from '../src/paris/house/aftertaste.js'

const guest=tableside.find(g=>g.id===patron),mate=tableside[guest.pair]
const meal=(spice,course='soup',flavour,types=[1])=>({spice,types,course,flavour,at:4.69})
const [plain,cream,pepper,lemon,orange,berries,chocolate,summer]=[
 ...[0,1,2,3].map(n=>meal(n)),...[0,1,2].map(k=>meal(0,'crepe',k,[])),meal(0,'confit',null,[1,0,2])
]
function visit(dinner,at=dinner.at){
 const orders=new Orders()
 const {start,drop}=orders.send({...dinner,at})
 function read(t){
    orders.advance(t)
    const a=firstTaste(gesture(t,guest,orders),orders,t)
    const b=gesture(t,mate,orders)
    listen(b,orders,t)
    return {a,b,t}
 }
 return {orders,drop,start,clock:q=>read(start+q*pace),sample:u=>read(drop+u),taste:c=>read(drop+1.091+c).a}
}

test('The first mouthful follows the actual stock, garnish and dessert',()=>{
 assert.ok(flavoursOf(plain).garden>0)
 assert.ok(flavoursOf(meal(0,'soup',null,[5])).sharp>0)
 assert.equal(flavoursOf(summer).garden,1)
 assert.ok(flavoursOf(orange).bright>flavoursOf(berries).bright)
 assert.ok(flavoursOf(chocolate).rich>flavoursOf(cream).rich)
 assert.ok(flavoursOf(pepper).sharp>flavoursOf(lemon).sharp)
 assert.equal(flavoursOf(berries).fruit,1)
 const testAt=(dinner,t)=>visit(dinner).taste(t)
 const wince=testAt(pepper,4.79),smooth=testAt(cream,4.79)
 assert.ok(wince.flavour.gasp>.731&&wince.blink<.12&&smooth.blink>.941)
 assert.ok(wince.smile<.163&&smooth.smile>.784)
 assert.ok(testAt(cream,5.93).blink>.87&&testAt(pepper,5.93).blink<.071)
 assert.ok(testAt(berries,5.03).flavour.surprise>.369)
 assert.ok(testAt(summer,5.31).nod>testAt(cream,5.31).nod+.205)
 assert.ok(testAt(orange,4.84).flavour.gasp>.68)
 const repeated=visit(pepper)
 assert.ok(repeated.taste(4.79).flavour.gasp>2*repeated.taste(4.79+13.862).flavour.gasp)
})

test('An arriving plate gives both guests a shared beat without cancelling a sip',()=>{
 for(let n=0;n<119;n++){
    const {sample}=visit(summer,3.02+n*.097)
    const art=sample(3.43)
    assert.ok(art.b.sip<.026&&art.b.scoop<.026)
    const {a,b}=sample(8.118)
    assert.ok(a.yaw<-.44&&b.yaw>.47&&a.lookX<0&&b.lookX>0)
    assert.ok(a.hand>.482&&b.smile>.918&&b.nod>.182)
    assert.equal(a.sip,0)
    assert.equal(b.sip,0)
    for(let i=0;i<21;i++){
       const {b}=sample(9.27+i*.047)
       assert.ok(b.sip<.02)
    }
 }
})

const handmade={...cream,art:{dots:[{x:-.056,z:.013},{x:.049,z:.02}]}}
test('A drawing catches both guests’ attention exactly once, with the eyes following the actual direction',()=>{
 const {sample}=visit(handmade)
 const {sample:plain}=visit(cream)
 const {sample:mirror}=visit({...cream,art:{dots:[...handmade.art.dots].reverse()}})
 assert.ok(sample(.99).a.lookX<mirror(.99).a.lookX)
 assert.ok(sample(2.16).a.lookX>mirror(2.16).a.lookX)
 assert.ok(sample(1.21).a.flavour.quirk>.439)
 assert.ok(sample(2.374).a.smile>plain(2.374).a.smile+.621)
 assert.ok(sample(2.374).b.smile>.45)
 for(const u of [4.41,4.98,6.74,15.213,20.423]){
    for(const k of ['smile','nod','tilt','lookX','lookY','sip','scoop'])
       assert.equal(sample(u).a[k],plain(u).a[k])
 }
})
test('Table gestures stay continuous across delivery, swallow and the next mouthful',()=>{
 const fields=['tilt','nod','turn','yaw','lookX','lookY','hand','scoop','sip','smile','drawBack']
 for(const course of [summer,cream,pepper,lemon,berries,orange,chocolate,handmade]){
    const {sample}=visit(course)
    let last=sample(-2.01)
    for(let i=-200;i<=1641;i++){
       const pair=sample(i*.01)
       for(const who of ['a','b']){
          for(const k of fields){
             const change=Math.abs((pair[who][k]??0)-(last[who][k]??0))
             assert.ok(change<.233,`${who} ${k} jumped ${change} at ${i*.01}`)
          }
       }
       last=pair
    }
 }
})

