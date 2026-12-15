import test from 'node:test'
import assert from 'node:assert/strict'
import {fan,coulis} from '../src/paris/house/plating.js'
import {roundSlice} from '../src/paris/house/cuts.js'
const pieces=fan(),support=coulis(pieces)
test('The two plated servings share a stable, separated stack above the pepper base',()=>{
  assert.equal(pieces.length,28)
  const gap=pieces.map(()=>Infinity)
  let highest=0,hits=0
  for(let i=-220;i<=220;i++)for(let j=-220;j<=220;j++){
     const x=.005*i,z=.005*j
     const pile=[]
     for(let k=0;k<pieces.length;k++){
        const p=pieces[k]
        if(p.inside(x,z))pile.push({k,y:p.y(x,z),thick:p.thick})
     }
     if(!pile.length)continue
     let low=support(x,z)
     for(const {k,y,thick} of pile.sort((a,b)=>a.y-b.y)){
        hits++
        gap[k]=Math.min(gap[k],y-thick-low)
        low=y
        highest=Math.max(highest,y)
     }
  }
  assert.ok(hits>280000)
  assert.ok(highest<.47)
  for(const [n,g] of gap.entries()){
     assert.ok(g>=-1e-6,'slice '+n+' intersects the one below by '+(-g))
     assert.ok(g<.007,'slice '+n+' is unsupported')
  }
})
test('Top, curved skin and underside meet around the edge of every cut',()=>{
  for(const p of pieces){
     const {surf,shell}=roundSlice(p)
     const a=surf.attributes.position,b=shell.attributes.position
     const distance=(i,j)=>Math.hypot(a.getX(i)-b.getX(j),a.getY(i)-b.getY(j),a.getZ(i)-b.getZ(j))
     for(let i=0;i<=64;i++)assert.ok(distance((i+1)*18-1,i*7)<1e-5)
     assert.ok(surf.attributes.normal.array.every(Number.isFinite))
     assert.ok(shell.attributes.normal.array.every(Number.isFinite))
     surf.dispose();shell.dispose()
  }
})

