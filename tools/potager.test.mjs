import {test} from 'node:test'
import assert from 'node:assert/strict'
import {indent,flat} from '../src/paris/cuisine/meniscus.js'
import {potager} from '../src/paris/cuisine/potager.js'
import {simmering} from '../src/paris/cuisine/stock.js'
import {flavours} from '../src/paris/cuisine/stations.js'

test('Each vessel has garnishes tied to a dish and a clean contact texture',()=>{
   assert.equal(flat.image.data[0],0)
   for(const site of simmering){
      const p=potager(site.i)
      assert.ok(p.cuts.length&&p.cuts.every(i=>flavours[i]))
      assert.ok(p.cream>=0&&p.cream<=1&&p.vegetables.length===8)
      const field=indent(site.radius)
      field.clear()
      const t=field.finish()
      assert.ok(!t.image.data.some(Boolean))
      const {width:n,data:d}=t.image
      field.stamp(.21*site.radius,-.45*site.radius,.013,.85)
      const old=t.version
      assert.equal(field.finish(),t)
      assert.ok(t.version>old)
      const k=d.indexOf(Math.max(...d))
      assert.ok(Math.abs((k%n+.5)/n-.5-.21/(2*.975))<.01)
      assert.ok(Math.abs((Math.floor(k/n)+.5)/n-.5+.45/(2*.975))<.01)
      assert.ok(d[k]>194)
      field.clear()
      assert.ok(!d.some(Boolean))
      field.stamp(site.radius,0,.013)
      assert.ok(d.some(Boolean))
      for(let j=0;j<n;j++)assert.equal(d[j*n],0)
   }
})

