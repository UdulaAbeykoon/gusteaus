import {test} from 'node:test'
import assert from 'node:assert/strict'
import {crunch} from '../src/paris/cuisine/crunch.js'
import {flavours} from '../src/paris/cuisine/stations.js'
import {random} from '../src/paris/map.js'

function chew(sample){
 const calls=[]
 const puff=(hz,gain,len,t,pan,ratio,q,attack)=>calls.push({hz,gain,len,t,pan,ratio,q,attack})
 const ring=(hz,gain,len,_,t,pan,ratio)=>calls.push({hz,gain,len,t,pan,ratio})
 const heard=crunch(sample,puff,ring,[],random(773))
 return {heard,calls}
}

test('Each of the seven ingredients has three distinct, jaw-synchronised bites',()=>{
 const sounds=new Set()
 for(const f of flavours){
    const {heard,calls}=chew(f)
    assert.equal(heard,true)
    assert.deepEqual(chew({...f,shape:'cut'}).calls,calls)
    for(const c of calls){
       assert.ok(Object.values(c).every(Number.isFinite))
       assert.ok(c.t>=0&&c.t+c.len<.722&&c.len>0)
       assert.ok(c.hz>=300&&c.hz*c.ratio<11100&&c.ratio>0)
       assert.ok(c.gain>0&&c.gain<.193&&Math.abs(c.pan)<.15)
    }
    const strokes=[0,.214,.428].map(t=>calls.find(c=>Math.abs(c.t-t)<.0001))
    assert.ok(strokes[0].gain>strokes[1].gain&&strokes[1].gain>strokes[2].gain)
    sounds.add(strokes[0].hz)
 }
 assert.equal(sounds.size,7)
 assert.ok(chew(flavours[3]).calls[0].gain>4*chew(flavours[1]).calls[0].gain)
})
test('A ladleful of soup and the pastry counter keep their own sound',()=>{
 for(const f of [{...flavours[3],shape:'broth'},{name:'Tomato',shape:'cream'},{name:'Croissant',shape:'flaky'}])
    assert.deepEqual(chew(f),{heard:false,calls:[]})
})
