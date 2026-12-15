import test from 'node:test'
import assert from 'node:assert/strict'
import {Explorer} from '../src/paris/movement.js'
import {createMap} from '../src/paris/map.js'
import {base} from '../src/paris/house/layout.js'
import {extent,poolSize,atSpill,rays} from '../src/paris/cuisine/residue.js'
import {lip} from '../src/paris/cuisine/decant.js'

const cues=[]
const r=new Explorer(createMap(),(type,detail)=>cues.push({type,detail}))
const h=r.interaction,d=h.dynamics
const {sin,cos,hypot,PI,abs}=Math
let hz=60
function tick(seconds,input={}){
 for(let k=0;k<Math.round(hz*seconds);k++)r.step(1/hz,input)
}
function start(x,y,z,a,rate=60){
 hz=rate
 r.reset({x,y:base+y,z,facing:a,yaw:a,pitch:.124})
 r.clock=0;cues.length=0
 tick(.18)
 const o=h.prompt?.item
 assert.equal(o?.spec.kind,'cruet')
 assert.ok(h.use(r))
 assert.equal(h.current?.push.hit,false)
 return o
}
function oil(a,i=1,rate=60){
 const {spec:s}=[...d.items.values()].filter(o=>o.liquid)[i]
 return start(s.x-.176*sin(a),s.y,s.z+.176*cos(a),a,rate)
}
function verify(item){
 const s=poolSize(item,d,r.clock)
 assert.ok(s.volume>0&&s.load>0)
 assert.ok(atSpill(s.x,s.y,s.z,s))
 const c=cos(s.a),h=sin(s.a)
 for(let i=0;i<rays;i++){
    const a=i*PI*2/rays,len=extent(s,a)
    const x=.654*cos(a)*len,z=sin(a)*(sin(a)<0?.601:1.346)*len
    assert.ok(Number.isFinite(x+z))
    const px=s.x+c*x+h*z,pz=s.z+c*z-h*x
    assert.ok(abs(s.y-d.below(px,s.y+.007,pz,item))<.012)
    assert.ok(atSpill(px,s.y,pz,s,.00001))
 }
 assert.ok(s.beads.every(b=>Number.isFinite(b.r+b.height+b.x+b.z+b.vy)&&b.life>0))
}

test('A shove needs a planted stance. Jumping away early leaves the glass standing',()=>{
 const o=start(-.961,.91,3.39,-1.31)
 tick(.364)
 assert.equal(o.moves,0)
 assert.ok(h.current.push)
 r.jump();tick(.151)
 assert.equal(o.moves,0)
 assert.equal(h.focus,null)
 assert.equal(o.spill,null)
 assert.ok(!r.ground)
})
test('Two bottles tip, the wine falls from the moving neck and breaks up before it settles',()=>{
 for(const fps of [24,48,60,90,120,144]){
    const o=start(-.961,.91,3.39,-1.31,fps)
    tick(.411)
    assert.equal(o.moves,0)
    tick(.158)
    assert.ok(o.moves&&o.motion)
    let stream=false,taper=false,flight=false
    for(let j=0;j<2.47*hz;j++){
       tick(1/hz)
       const f=o.stream
       if(!f||f.ended)continue
       if(!o.spill.load&&f.drops.length)flight=true
       if(f.drops.length>5){
          const p=f.drops.at(-1)
          if(r.clock-p.at<.01){
             const u=lip(o,d)
             assert.ok(hypot(p.x-u.x,p.y-u.y,p.z-u.z)<.025)
          }
          if(f.drops.some(p=>p.vy<-.21))stream=true
       }
       if(f.drops.some(p=>p.idx>95&&p.r<.004))taper=true
    }
    assert.ok(stream&&flight&&taper)
    assert.equal(d.pouring.size,0)
    assert.equal(d.puddles.length,2)
    assert.equal(cues.filter(v=>v.type==='spill'&&v.detail==='wine').length,2)
    for(const b of d.puddles){
       verify(b)
       assert.ok(b.stream.ended)
       assert.equal(b.stream.drops.length,0)
       assert.ok(b.spill.volume>.16&&b.spill.beads.length>12)
    }
 }
})
test('Oil can pour over a worktop edge or pool on it, depending on the shove',()=>{
 for(const rate of [24,60,144]){
    let o=oil(PI/2,1,rate)
    tick(3.83)
    assert.equal(d.puddles.length,1)
    assert.equal(o.spill.liquid,'oil')
    assert.ok(o.stream.span>1)
    assert.ok(abs(o.spill.y-o.spec.y)<.002)
    verify(o)
    o=oil(0,1,rate)
    tick(3.83)
    assert.ok(o.b.y0>base+.9)
    assert.ok(d.puddles.some(v=>v.secondary))
    for(const b of d.puddles){assert.equal(b.spill.y,0);verify(b)}
    assert.equal(cues.filter(v=>v.type==='spill'&&v.detail==='oil').length,1)
 }
})
test('A tumble from the high shelf can leave deposits at several heights and reset in mid-pour',()=>{
 const o=oil(PI/4,7)
 tick(3.1)
 assert.ok(d.puddles.length>=3)
 assert.ok(d.puddles.some(o=>o.spill.y>.9))
 assert.ok(d.puddles.some(o=>o.spill.y===0))
 for(const p of d.puddles)verify(p)
 assert.equal(o.stream.ended,true)
 const next=oil(0)
 tick(1.52)
 assert.ok(d.pouring.size)
 r.warp('kitchen')
 assert.equal(next.spill,null)
 assert.equal(next.stream,null)
 assert.equal(d.pouring.size,0)
 assert.equal(d.puddles.length,0)
 assert.equal(d.world,null)
 assert.equal(o.b.x,o.spec.x)
})

