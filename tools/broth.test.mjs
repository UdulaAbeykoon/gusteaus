import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Color} from 'three'
import {simmering} from '../src/paris/cuisine/stock.js'
import {jets,returnDrops} from '../src/paris/cuisine/splash.js'
import {sprayPool,splashEdge} from '../src/paris/cuisine/pourOver.js'
import {Ripples,surfaceLookup} from '../src/paris/cuisine/waves.js'
const simulate=(s,x=0,z=0,force=1.269)=>{
 const q={waves:new Ripples(s.radius),splash:1.575,x,z,amplitude:force}
 q.waves.strike(x,z,force)
 q.spray=jets(s,q)
 return q
}
test('Ripples reflect at the wall, conserve the mean level and die away',()=>{
 for(const s of simmering)for(const x of [0,s.radius-.042]){
    const q=simulate(s,x)
    const {waves:w,spray}=q
    let edge=0
    for(const drop of spray.drops){
       assert.ok(Math.hypot(drop.x,drop.z)<s.radius*.93)
       assert.ok(drop.fall>drop.start&&drop.fall<.6)
    }
    for(let i=0;i<120;i++){
       returnDrops(q,q.splash+i/120)
       w.step(1/120)
       const h=w.at(s.radius*.893,0)
       if(h>edge)edge=h
       if(i%9===8){
          let high=0,mean=0
          for(const y of w.height){mean+=y;high=Math.max(high,Math.abs(y))}
          assert.ok(Math.abs(mean)<.0001&&high<.052)
       }
    }
    assert.ok(edge>.0004)
    assert.equal(q.spray,null)
    assert.equal(spray.drops.length,spray.landed)
    for(let i=0;i<241;i++)w.step(1/120)
    assert.ok(w.life<=0)
    assert.equal(w.at(0,0),0)
 }
})
test('A floating ingredient and the water vertex below it move together',()=>{
 const pts=[-.61,0,.245,.77,0,.31,.24,0,.147,0,0,.17]
 const lookup=surfaceLookup(pts),output=new Float32Array(pts.length)
 for(const radius of [.121,.18,.232]){
    const w=new Ripples(radius)
    w.strike(.031,.023,1)
    for(let i=0;i<88;i++){
       w.step(1/144)
       w.transfer(lookup,output)
       for(let j=0;j<pts.length;j+=3){
          const x=pts[j]*radius*.975,z=pts[j+2]*radius*.975
          assert.ok(Math.abs(w.at(x,z)-output[j])<.000001)
          assert.ok(Number.isFinite(output[j+1]+output[j+2]))
       }
    }
 }
})
test('The spray geometry stays inside its allocation and is reused after the splash',()=>{
 const g=new Group(),pool=sprayPool({light:m=>m}),dye=new Color(0xed6e15)
 let mesh
 for(const s of [simmering[0],simmering[2],simmering[7]]){
    const update=splashEdge(g,pool,s)
    for(const offset of [0,s.radius-.042]){
       const q=simulate(s,offset)
       for(let j=1;j<=43;j++){
          const t=j/144
          returnDrops(q,t+q.splash)
          q.waves.step(1/144)
          update(q,t,dye)
          const [obj]=g.children
          mesh??=obj
          assert.equal(obj,mesh)
          assert.ok(obj.count<=obj.geometry.attributes.position.count)
          if(j===17)assert.ok(obj.count>300)
       }
       update(q,.48,dye)
       assert.equal(g.children.length,0)
    }
 }
})

