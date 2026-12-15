import {work,fungus} from './layout.js'
import {board,counters,maple,trivet,warmer} from './mise.js'

// Rectangles on the steel and the four wooden boards. Local Y is measured
// from the kitchen floor. The two window panels overlap by 4 cm to keep
// mips away from the atlas edge at the join.
export const resolution=[3584,2688]
const [x,z,w,d,h]=counters[0]
export const benchZones=[
 {id:'main',...work,viewport:[0,0,3584,1152]},
 {id:'left',x:x-w/4+.01,z,w:w*.5+.056,d:d+.04,h:h+.0005,viewport:[0,1152,3584,448]},
 {id:'right',x:x+w/4-.01,z,w:w*.5+.056,d:d+.04,h:h+.0005,viewport:[0,1600,3584,448]},
 {id:'maple',...maple,h:warmer.h+maple.h,viewport:[0,2048,1216,640]},
 {id:'board',...board,h:work.h+board.h,viewport:[1216,2048,640,448]},
 {id:'trivet',...trivet,h:warmer.h+trivet.h,viewport:[1856,2048,640,384]},
 {id:'champignons',...fungus,h:fungus.y,viewport:[2496,2048,704,576]}
]
export const onBench=(x,y,z)=>benchZones.some(r=>
      Math.abs(y-r.h)<.001251&&Math.abs(x-r.x)<=r.w*.5&&Math.abs(z-r.z)<=r.d*.5)
