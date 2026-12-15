import {strokes} from './actions.mjs'
import assert from 'node:assert/strict'
// The cut and the music share a clock. Each bar = 3 beats at 150 BPM.
// Source frames count from one, master timecode counts from zero.
export const rate=60,bar=72
export function program(splash=false,extra=false){
 let t=0
 const take=(label,reel,first,bars)=>{
   const length=bars*bar,last=first+length-1,start=t
   assert(last<=strokes(reel).n)
   t+=length
   return {label,reel,first,last,start,length}
 }
 if(extra){
   const clips=[take('flame','crepe',1033,1),take('stock','dive',139,1)]
   return {clips,total:t}
 }
 const clips=[
   take('aroma','jump',10,2),
   take('run','bridge',23,17),
   take('fire','cook',943,2),
   splash?take('below','dive',160,1):take('serve','cook',1264,1),
   take('heart','cook',1380,2)
 ]
 assert.equal(t,1728)
 return {clips,total:t}
}

// The vertical teaser is exactly 12 bars. Reuse the full-quality portrait
// chase and its synchronous sound cues, then play two new kitchen actions.
export function shortCut(){
  const original=program().clips.find(c=>c.label==='run')
  const extra=program(false,true).clips
  let total=0
  const shot=(label,source,k,length)=>{
    assert(k>=source.first&&k+length-1<=source.last)
    const row={label,reel:source.label,first:k,last:k+length-1,offset:k-source.first,start:total,length,
       sound:source.start+k-source.first}
    total+=length
    return row
  }
  const clips=[shot('chase',original,239,432),shot('palm',original,787,57),
    shot('climb',original,903,76),shot('steer',original,1010,83),
    shot('cut',original,1175,72),...extra.map(c=>shot(c.label,c,c.first,c.length))]
  assert.equal(total,864)
  return {clips,total,rate}
}
