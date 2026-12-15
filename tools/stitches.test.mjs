import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Mesh,BufferGeometry,Float32BufferAttribute,Vector3} from 'three'
import {Surface} from '../src/paris/cast/atelier.js'
import {pattern,crown} from '../src/paris/cast/armhole.js'
import {tailoring} from '../src/paris/cast/pleating.js'
import {landingPad} from '../src/paris/cuisine/epaulette.js'

test('The hand contact bound always contains the exact surface as the palm moves',()=>{
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute([
    -.07,-.03,-.03,-.04,.021,.065,.061,.007,-.06,.046,-.005,.04
 ],3))
 g.setIndex([0,1,2,2,1,3])
 const mesh=new Mesh(g),project=landingPad(mesh,true)
 for(const turn of [0,.26,1,2.6,3.38,5.4]){
    mesh.position.set(-4.76+turn,16+turn,1.3)
    mesh.rotation.set(.14,turn,-.06)
    const {x,z}=mesh.position,top=project(mesh.position.clone())
    let exact=Infinity,fast=Infinity
    for(let i=-63;i<63;i++)for(let j=-57;j<57;j++){
       const u=x+i*.0018,v=z+j*.0018,y=16+turn+.04*Math.sin(.27*i+.195*j)
       const limit=top.ceiling(u,v),surface=top(u,v)
       assert.ok(surface<=limit)
       exact=Math.min(exact,y-surface)
       if(y-fast<limit)fast=Math.min(fast,y-top(u,v))
    }
    assert.equal(fast,exact)
 }
})

test('Indexed portrait patches match Three.js normals for the bind pose and every expression',()=>{
 const patch=new Surface()
 patch.egg(3,4,-2,7,2,5,[.8,.7,.5])
 patch.patch(4,5,(x,y)=>[x,y,x*y,[.1,.2,.3]],true)
 const a=patch.geometry(),b=patch.geometry(true)
 // Compare before seam welding on a second copy of the same topology.
 patch.seams=[]
 const raw=patch.geometry(),expected=raw.clone()
 expected.computeVertexNormals()
 assert.deepEqual(raw.attributes.normal.array,expected.attributes.normal.array)
 assert.deepEqual(b.attributes.normal.array,a.attributes.normal.array)
 assert.deepEqual(b.attributes.position.array,a.attributes.position.array)
 assert.deepEqual(Object.keys(b.attributes).sort(),['normal','position'])
})

test('A planted heel follows an actual low sleeve rather than the edge of the height map',()=>{
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute([
    .14,1.46,-.05,.14,1.46,.05,.22,1.37,-.05,.22,1.37,.05
 ],3))
 g.setIndex([0,1,2,2,1,3])
 const mesh=new Mesh(g)
 const project=landingPad(mesh)
 const centre=new Vector3(.17,1.44,0)
 const at=project(centre)
 for(const x of [.141,.167,.191,.209,.213,.219]){
    const actual=at(x,.021)
    const expected=1.46-(x-.14)*1.125
    assert.ok(Math.abs(actual-expected)<1.e-6,String(actual))
 }
 mesh.position.set(7,16.14,-2)
 const other=new Vector3(7.17,17.58,-2)
 const above=project(other)
 assert.ok(Math.abs(above(7.219,-1.979)-17.511125)<1.e-6)
})

test('Both sleeves in all four sizes fit the same boundary as the bodice',()=>{
 const ring=[237,1264,39],arm=new Vector3(171,1377,34)
 const upper=new Vector3(.53,-.81,-.18).normalize()
 const panel=(a,y)=>[Math.sin(a)*168,y,Math.cos(a)*105+36]
 const key=p=>p.map(x=>Math.round(x*10000)).join(',')
 for(let cut=0;cut<4;cut++){
    const body=new Surface()
    const make=(a,y)=>[...panel(a,y),[.7,.7,.7],a,y]
    const {edge,around}=pattern(body,cut,535,1487,panel,make)
    const panels=new Set()
    for(let i=0;i<body.p.length;i+=3)panels.add(key(body.p.slice(i,i+3)))
    for(const side of [-1,1]){
       const onEdge=new Set()
       for(let j=0;j<around;j++){
          const angle=j*2*Math.PI/around
          const at=t=>crown(edge,side,arm,upper,63,125,angle,t,ring)
          assert.ok(panels.has(key(at(0))))
          onEdge.add(key(at(0)))
          assert.equal(key(at(1)),key(ring))
       }
       assert.equal(onEdge.size,around)
    }
 }
})

test('Bending the elbow keeps the first row of sleeve vertices on the seam',()=>{
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(new Float32Array(9),3))
 const cloth=tailoring()
 const start=.583
 for(const [i,t] of [start,start+.092,.97].entries())cloth.sleeve(i,t,.45,317,246,new Vector3(0,-1,0),start)
 cloth.bind(g)
 const load=g.attributes.seamAxis
 assert.equal(load.getW(0),0)
 assert.ok(load.getW(1)>0&&load.getW(1)<1)
 assert.ok(load.getW(2)>.95)
})

