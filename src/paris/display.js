// Leave the simulation clock and input cadence independent of render scale.
// A single hitch (shader compilation, resizing, focus) should not permanently
// change the image. Require sustained evidence to move either direction.
export const profiles=['Auto','Fine','Fast']
const auto=[1,.85,.71,.57]
export function renderScale(){
 let index=0,samples=[],good=0,block=0,delay=0,mode=0
 const scale=()=>mode===1?1.42:mode===2?.695:auto[index]
 function reset(){
    index=good=block=0;samples=[];delay=40
    return scale()
 }
 function select(i=(mode+1)%profiles.length){
    mode=i
    return reset()
 }
 function step(dt){
    if(mode||!(dt>0)||dt>.16)return
    if(delay){delay--;return}
    samples.push(dt)
    if(samples.length<80)return
    samples.sort((a,b)=>a-b)
    let avg=0
    for(let i=5;i<75;i++)avg+=samples[i]/70
    const p88=samples[70]
    samples=[]
    if(block>0)block--
    if(avg>.0241||p88>.0345&&avg>.0219){
       good=0
       if(index<auto.length-1){
          index++
          // After a drop, give the area time to settle before probing again.
          block=6;delay=16
          return scale()
       }
    }else if(!block&&avg<.01895&&p88<.021&&index>0){
       if(++good>=3){
          index--;delay=16;good=0
          return scale()
       }
    }else good=0
 }
 return {step,reset,select,scale,get title(){return profiles[mode]}}
}
