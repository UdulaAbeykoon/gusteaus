import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {Explorer} from '../src/paris/movement.js'
import {createMap} from '../src/paris/map.js'
import {base} from '../src/paris/house/layout.js'
import {block,burners,rotationGoal} from '../src/paris/cuisine/stations.js'
import {manualWork} from '../src/paris/cuisine/workMotion.js'
import {catchSpoon,moveSpoon,atSurface} from '../src/paris/cuisine/kitchenHands.js'
const r=new Explorer(createMap()),{cooking:c,chef:q}=r
const {sin,cos,abs,PI}=Math
let hz=60
function tick(n,input={}){
 for(let j=0;j<n;j++)r.step(1/hz,input)
}
function cook(i=1){
 r.warp('kitchen')
 q.board(r);tick(Math.ceil(2.87*hz))
 const site=burners[i]
 Object.assign(q,site.stand);q.place(q)
 tick(Math.ceil(.184*hz));c.open(r);tick(Math.ceil(.79*hz))
 assert.equal(c.state,'stir')
 assert.equal(c.current,c.pans[i])
 return site
}
test('The cooking camera maps a pointer onto the same board and pot from either side, at any zoom',()=>{
 const loc=new Vector3()
 for(const site of [block,...burners])for(const aspect of [.42,.8,1.61,2.17]){
    const y=base+site.y+(site===block?.029:0)
    const camera=new PerspectiveCamera(42,aspect,.01,60)
    camera.position.set(site.x+.34,y+.772,site.z+(site.stand.a?.512:-.512))
    camera.lookAt(site.x,y,site.z);camera.updateMatrixWorld()
    for(const zoom of [.76,1,1.4]){
       camera.zoom=zoom;camera.updateProjectionMatrix()
       for(let j=0;j<32;j++){
          const a=j*PI/16,x=sin(a)*.096,z=cos(a)*.096
          loc.set(site.x+x,y,site.z+z).project(camera)
          const p=atSurface(.5+.5*loc.x,.5-.5*loc.y,camera,site)
          assert.ok(Math.hypot(x-p.x,z-p.z)<1e-9)
       }
    }
 }
})
test('Two complete hand circles in either direction cook the soup. Reaching for the spoon never plates it',()=>{
 for(hz of [24,30,48,60,72,90,120,144])for(const dir of [-1,1]){
    const site=cook(dir>0?1:2)
    const g=catchSpoon(c,c.angle,.5*site.radius)
    tick(hz)
    assert.equal(c.progress,0)
    const frames=Math.round(2.25*hz)
    let last=0
    for(let j=1;j<=frames;j++){
       const a=dir*rotationGoal*j/frames
       moveSpoon(c,Math.atan2(sin(a),cos(a)),site.radius*(.496+.085*cos(a*2)))
       tick(1)
       assert.ok(dir*c.angle>=last-.0001)
       assert.ok(c.progress<=j/frames+.0002)
       assert.ok(c.stirRadius>=.41&&c.stirRadius<=.59)
       last=dir*c.angle
    }
    g.done=true
    tick(Math.round(hz*.409))
    assert.equal(c.motion,0)
    assert.equal(c.gesture,null)
    assert.equal(c.progress,1)
    assert.equal(c.state,'stir')
    assert.ok(abs(c.angle-dir*rotationGoal)<1e-4)
    assert.equal(c.current.seasoning,null)
 }
})
test('Pausing a stroke, crossing through the centre or tasting a sample cannot add a half turn',()=>{
 hz=60
 const site=cook()
 catchSpoon(c,0,site.radius*.4)
 moveSpoon(c,0,0)
 moveSpoon(c,PI,site.radius*.4)
 tick(65);assert.equal(c.progress,0)
 moveSpoon(c,PI+.419,site.radius*.4)
 tick(65)
 const done=c.current.stir
 assert.ok(abs(done-.419)<.001)
 tick(107)
 assert.equal(c.current.stir,done)
 assert.ok(c.taste(r))
 assert.equal(c.gesture,null)
 tick(374)
 assert.equal(c.current.stir,done)
 assert.equal(c.state,'stir')
 catchSpoon(c,.8,.09)
 tick(2,{dive:true})
 assert.equal(c.active,null)
 assert.equal(c.gesture,null)
})
test('In every pot the wooden handle clears the copper lip even at maximum reach',()=>{
 hz=60
 const v=new Vector3()
 for(const site of burners){
    cook(site.i)
    catchSpoon(c,0,site.radius*.99)
    tick(42)
    assert.ok(c.stirRadius<=.604)
    for(let j=0;j<144;j++){
       c.angle=j*PI/72
       const {tool}=manualWork(q,c,0)
       v.set(0,1,0).applyQuaternion(tool.q)
       const y=site.rim-tool.pos.y,d=site.radius*c.stirRadius
       const tip=Math.hypot(d*sin(c.angle)+v.x*y/v.y,d*cos(c.angle)+v.z*y/v.y)
       assert.ok(tip+.011<site.radius*.974)
    }
 }
})

