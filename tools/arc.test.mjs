// Regression coverage for the descending copper route, the suspended
// letter and the two passages through the south service window.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Explorer,height} from '../src/paris/movement.js'
import {home,createMap,roofY} from '../src/paris/map.js'
import {panelTravel,base,depth,hatch} from '../src/paris/house/layout.js'
import {clothHeight,gutterTurn,trackAt,sheetAt,bendMetric,drainX,runnel,hookPoint,apron,rails,sailX,sailSlope,sailHeading,returnHeading,returnX,lipZ,laneX,lipAngle} from '../src/paris/track.js'
import {deflection,marquise,fascia,relieveCornice,stripes} from '../src/paris/marquise.js'
import {strokes} from '../src/paris/letter.js'
const map=createMap()
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<t,`${a} should be close to ${b}`)
const grad=(f,z)=>(f(z-.0001)-f(z+.0001))/.0002

test('A projected gutter row keeps the physical radius through the S bend',()=>{
  near(gutterTurn(52),0)
  near(gutterTurn(40),drainX)
  near(laneX(hookPoint.z),hookPoint.x)
  near(laneX(hookPoint.z+.1),hookPoint.x)
  let steep=0
  for(let j=0;j<=2207;j++){
     const z=52-j*.005
     const slope=grad(gutterTurn,z)
     assert.ok(slope>=-1e-8)
     const metric=Math.sqrt(1+slope*slope)
     near(bendMetric(z),metric)
     const {x,y,width,broad,radius,bank}=trackAt(rails[1],z)
     near(width/(1+(metric-1)*(1-broad)),radius)
     if(broad===0){
        steep+=Number(metric>1.8)
        // Independently evaluate the circular profile in a plane normal
        // to the centre of the channel, across both inside and outside.
        for(const q of [-.748,-.477,.04,.479,.748]){
           const R=radius/Math.sin(lipAngle)
           const rise=sheetAt(rails[1],x+radius*q*metric,z)-y
           near(Math.hypot(R-rise+bank*q**3,radius*q),R)
        }
     }
  }
  assert.ok(steep>150)
})
test('The slate apron and its broad inlet meet continuously',()=>{
  for(let i=0;i<260;i++){
     const z=apron.z0-(apron.z0-apron.z1)*i/259
     const {x,width,lip}=trackAt(apron,z)
     const g=trackAt(rails[1],z)
     near(x-width,apron.wall)
     near(x+width,g.x-g.width)
     near(sheetAt(apron,x+width,z),lip)
     near(sheetAt(apron,x-width,z),lip+2*width*(.292+.386*i/259))
  }
})
test('The canopy seam is tangent to the release heading and straight at the threshold',()=>{
   near(sailX(hookPoint.z-.108),hookPoint.x)
   near(sailHeading(hookPoint.z),-Math.atan(sailSlope))
   for(let i=0;i<=1120;i++){
      const z=7.62+.012*i
      near(grad(sailX,z),Math.tan(sailHeading(z)))
      near(grad(returnX,z),Math.tan(returnHeading(z)))
   }
   near(sailX(7.72),0);near(sailHeading(7.72),0)
   near(returnX(7.72),0);near(returnHeading(7.72),0)
   near(laneX(lipZ+1e-7),returnX(lipZ))
   near(returnX(lipZ),.457-marquise.r)
})
test('The loaded awning stays pinned and the feet ride the first rebound',()=>{
   const {r,z0,z1}=marquise
   const x=returnX(lipZ),z=lipZ
   const hit={age:.04,amount:1,x,z}
   for(const [u,v] of [[-r,z],[r,z],[x,z0],[x,z1]])near(deflection(hit,u,v),0)
   const e=new Explorer(map)
   e.reset({x,z,y:sheetAt(marquise,x,z)+.19,yaw:0,pitch:0})
   e.ground=false;e.vel.y=-9
   let dip=0,rise=0
   for(let i=0;i<180;i++){
      e.step(1/165)
      if(!e.ground)continue
      const delta=deflection(e.impact,x,z)
      near(e.pos.y,sheetAt(marquise,x,z)+delta)
      rise=Math.max(rise,delta);dip=Math.min(dip,delta)
   }
   assert.ok(dip<-.02&&rise>.001)
   assert.equal(e.impact,null)
})
test('The current crosses both banks consistently and fades before the jump',()=>{
   const chute=rails[1]
   for(const z of [32.836,48.514]){
      near(runnel(z),0)
      near(grad(runnel,z),0,.00002)
   }
   for(let z=32;z<=49;z+=.01){
      const {width}=trackAt(chute,z)
      assert.ok(Math.abs(runnel(z)/width)<.61)
   }
   for(const hz of [15,20,24,30,36,42,48,50,60,72,75,90,100,120,144,165,180]){
     const r=new Explorer(map);r.reset(home);r.jump()
     let first=0,second=0,third=0
     while(r.clock<6.4){
       r.step(1/hz,{z:1,vault:true})
       const {x,z}=r.pos
       if(z>48.4||z<32.69)continue
       assert.ok(r.sliding&&r.rail===chute)
       const mid=trackAt(chute,z),bank=(x-mid.x)/mid.width
       if(z>43)first=Math.max(first,bank)
       else if(z>38)second=Math.max(second,-bank)
       else third=Math.max(third,bank)
       assert.ok(Math.abs(bank)<.413)
     }
     near(first,.4,.01);near(second,.33,.01);near(third,.32,.01)
   }
})
test('A player can steer off either side of the curve',()=>{
   for(const hz of [30,60,90,144])for(const side of [-1,1]){
      const r=new Explorer(map);r.reset(home);r.jump()
      let leave
      for(let i=0;i<6.4*hz;i++){
         const steer=r.pos.z<45.9
         r.step(1/hz,{z:1,x:steer?side:0,vault:true})
         if(steer&&!r.sliding){leave=r.pos.z;break}
      }
      assert.ok(leave>41&&leave<45.91,'free lateral input')
      assert.ok(!r.rope&&!r.ground)
      const section=trackAt(rails[1],leave)
      assert.ok(side*(r.pos.x-section.x)>section.width*.9)
   }
})
test('Land on the letter once, push off over the valance and clear the open transom',()=>{
 const letter=map.colliders.filter(o=>o.kind==='letter')
 const sample=strokes.flatMap(o=>o.getSpacedPoints(Math.ceil(o.getLength()*12)))
 assert.ok(letter.length>72)
 for(const point of sample){
    assert.ok(letter.some(b=>Math.hypot(b.x-point.x,b.z-point.z,b.top-.188-point.y)<.091))
 }
 for(const hz of [15,21,30,45,60,73,144,180]){
    const hits=[],corners=[]
    const r=new Explorer(map,e=>{
       if(e==='spring'){
          assert.equal(r.surface,'letter')
          hits.push({...r.pos})
       }
       if(e==='land'&&r.surface==='canvas')corners.push({...r.pos})
    })
    r.reset(home);r.jump()
    let nearest=Infinity,low=Infinity,high=0
    for(let i=0;i<hz*11;i++){
       r.step(1/hz,{z:1,vault:true})
       const p=r.pos
       if(p.z<19&&p.z>14)for(const q of sample){
         nearest=Math.min(nearest,Math.hypot(q.x-p.x,q.y-p.y-.08,q.z-p.z))
       }
       if(Math.abs(p.z-hatch.z)<hatch.d*.5+.089){
          assert.ok(Math.abs(p.x)<hatch.half-.09)
          assert.equal(panelTravel(p,p,r.fromAwning),0)
          low=Math.min(low,p.y-base);high=Math.max(high,p.y-base+height)
       }
       if(r.room&&r.ground)break
    }
    assert.equal(hits.length,1)
    assert.ok(nearest>=.265)
    const p=hits[0]
    const radius=Math.min(...sample.map(q=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)))
    assert.ok(radius>=.184&&radius<.222,'spring from brass at '+radius)
    assert.equal(corners.length,1)
    assert.ok(corners[0].x< -1.96&&corners[0].x> -2.91)
    assert.ok(corners[0].z>rails[2].z0-.627&&corners[0].z<rails[2].z0-.016)
    assert.ok(low>hatch.edge+.08&&high<hatch.head-.12)
    assert.equal(r.room,'kitchen');assert.equal(r.surface,'prep')
 }
})
test('Releasing forward on the sign leaves the player free to stand or jump',()=>{
   for(const hz of [30,44,60,90,144]){
      const events=[],r=new Explorer(map,e=>events.push(e))
      r.reset(home);r.jump()
      for(let i=0;i<hz*9&&!r.takeoff;i++)r.step(1/hz,{z:1,vault:true})
      assert.ok(r.ground&&r.surface==='letter')
      const q={...r.pos}
      for(let i=0;i<hz*2;i++)r.step(1/hz,{})
      assert.ok(!r.toWindow&&!r.takeoff&&r.ground&&r.surface==='letter')
      assert.ok(!events.includes('spring')&&Math.hypot(q.x-r.pos.x,q.z-r.pos.z)<.033)
      r.jump();r.step(.071,{x:1})
      assert.ok(!r.ground&&r.vel.y>4&&r.pos.x>q.x+.01)
   }
})
test('The hatch stays open for the tail and for a trailing lens in either direction',()=>{
  for(const s of [-1,1]){
    const pt=z=>({x:.069,y:base+.075,z:depth+s*z})
    for(let i=-156;i<=218;i++){
       const a=i*.01
       const p=pt(a),eye=pt(a-.575)
       if(Math.abs(a)<.339||Math.abs(a-.575)<.171)assert.ok(panelTravel(p,eye,false)>=.373)
       if(a<-1.09||a>1.71)assert.equal(panelTravel(p,eye,false),0)
       assert.equal(panelTravel(p,eye,true),0)
    }
  }
})
test('The new garret leaves the rooflight open and keeps five window ledges',()=>{
   const b=map.garret.body
   const panes=map.colliders.filter(o=>o.kind==='skylight'&&Math.abs(o.z)<7)
   assert.equal(panes.length,16)
   for(const o of panes)assert.ok(o.s<b.n)
   near(roofY(b,b.x,b.z),map.garret.top)
   near(roofY(b,b.l,b.z),b.top)
   assert.equal(map.colliders.filter(o=>o.kind==='flowerbox'&&Math.abs(o.z-7.6)<.1&&o.top>22).length,5)
})

test('Stone returns and snow under the awning clear the moving fabric',()=>{
  let cut=0
  for(const [z,y0,y1,d] of [[0,15.88,15.9875,16.842],[0,15.9875,16.0045,16.133],[8.117,15.71,15.981,.334]]){
     relieveCornice(-10,z,36.842,d,y0,y1,(x,Z,w,D)=>{
        assert.ok(Z+D/2<=fascia.front+1e-6||x+w/2<=-marquise.r||x-w/2>=marquise.r)
        cut++
     })
  }
  assert.equal(cut,9)
  let closest=Infinity
  const dz=(marquise.z0-marquise.z1)/123
  for(let i=0;i<=123;i++){
    const z=marquise.z1+i*dz
    if(z>fascia.front+dz)continue
    for(let j=0;j<=stripes*22;j++){
       const x=marquise.r*(j*2/(stripes*22)-1)
       const y=clothHeight(marquise,x,z)
       if(z<=fascia.front)assert.equal(deflection({x,z,age:.047,amount:1},x,z),0)
       // The first free vertex also belongs to a triangle over the stone.
       // Conservative bound on both terms of the downward deflection,
       // including the wider support of the bilinear tension grid.
       const u=Math.max(0,(z-fascia.front+(marquise.z0-marquise.z1)/205)/.327)
       const bound=.077*u*u*(3-2*u)
       closest=Math.min(closest,y-bound-fascia.y)
    }
  }
  assert.ok(closest>.006,'loaded canopy gap '+closest)
})


test('The projecting balconies support a landing and can be climbed from below',()=>{
   assert.equal(map.balconies.length,23)
   const r=new Explorer(map)
   for(const hz of [15,24,30,48,60,90,120,144,165]){
      for(const {b,s,z,front,deck} of map.balconies){
         const x=b.edge-s*.524
         r.reset({x,z,y:deck.top+.35,yaw:0,pitch:0})
         r.ground=false;r.vel.y=-1.1
         for(let i=0;i<hz*.32;i++)r.step(1/hz,{})
         assert.equal(r.supportBlock,deck)
         near(r.pos.y,roofY(deck,x,z))
         r.reset({x:b.edge-s*.263,z,y:deck.y0-1.84,yaw:0,pitch:0})
         r.ground=false;r.vel.y=-.03
         let max=0
         for(let i=0;i<hz*1.15;i++){
            r.step(1/hz,{x:s})
            max=Math.max(max,r.pos.y)
         }
         assert.ok(max>front.top+.03,'cannot climb at '+z+' at '+hz+' Hz')
      }
   }
})

