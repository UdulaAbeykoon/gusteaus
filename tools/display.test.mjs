import {test} from 'node:test'
import assert from 'node:assert/strict'
import {renderScale} from '../src/paris/display.js'
import {cursor} from '../src/paris/controls.js'
const sample=(controller,fps,n=80)=>{
 const changes=[]
 for(let i=0;i<n;i++){
   const v=controller.step(1/fps)
   if(v)changes.push(v)
 }
 return changes
}
test('Resolution ignores stutters and has separate decrease and recovery thresholds',()=>{
 const c=renderScale()
 for(let i=0;i<80;i++)c.step(i%20===0?.06:.0167)
 assert.equal(c.scale(),1)
 assert.deepEqual(sample(c,33),[.85])
 assert.deepEqual(sample(c,43,320),[])
 assert.deepEqual(sample(c,60,531),[1])
 assert.equal(c.scale(),1)
})
test('Fixed detail overrides adaptive resolution across resize and low frame rates',()=>{
 const c=renderScale()
 assert.deepEqual(sample(c,22,800),[.85,.71,.57])
 assert.deepEqual(sample(c,60,1600),[.71,.85,1])
 assert.equal(c.select(),1.42)
 assert.equal(c.title,'Fine')
 assert.deepEqual(sample(c,13,210),[])
 assert.equal(c.reset(),1.42)
 assert.equal(c.select(),.695)
 assert.equal(c.title,'Fast')
 assert.deepEqual(sample(c,120,800),[])
 assert.equal(c.select(),1)
 assert.equal(c.title,'Auto')
})
test('Directional navigation visits every button, including an unpaired last destination',()=>{
 for(const count of [19,20,21]){
    const reached=new Set()
    for(let i=0;i<count;i++)for(const [a,b] of [[0,-1],[0,1],[1,0],[-1,0]]){
       const next=cursor(i,count,a,b)
       assert.ok(next>=0&&next<count)
       reached.add(next)
    }
    assert.equal(reached.size,count)
 }
})
