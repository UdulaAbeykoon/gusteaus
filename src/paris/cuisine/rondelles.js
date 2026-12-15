import {Euler,Quaternion} from 'three'
import {board} from '../house/mise.js'
import {base,work} from '../house/layout.js'
import {flavours,slices} from './stations.js'
import {ease} from '../../run.js'
const {sin,cos,abs,PI,hypot}=Math
const food=3,section=flavours[food]
// Seven cuts on the small board, taking account of the knife kerf.
// The last two have tipped onto their faces. Reuse each cut's actual
// thickness, diameter and pose all the way from the board to the soup.
export const rounds=[
 [-.024,.066,.0116,1.611,1.591,.01439],[-.04,.068,.0111,1.555,1.481,.01425],
 [-.059,.068,.0119,1.624,1.388,.01411],[-.08,.071,.0107,1.678,1.327,.01391],
 [-.101,.075,.012,1.63,1.213,.01388],[-.137,.081,.0118,1.53,.03,.01356],
 [-.166,.103,.0102,1.72,-.023,.01349]
].map(([u,v,thickness,yaw,lean,r],index)=>{
 const floor=work.h+board.h+.00003
 const y=floor+r*abs(sin(lean))+.5*thickness*abs(cos(lean))
 const pose=new Quaternion().setFromEuler(new Euler(lean,yaw,PI*.5,'YXZ'))
 const scale=r/(section.r*(.344+.652*.5**.68)),width=thickness*slices/section.length
 return {x:board.x+u,y,z:board.z+v,r,index,thickness,pose,scale,width,reach:abs(lean)<.1?.077:.086,food,key:'carotte-'+index}
})
export function offerCarrots(r,consider){
 const p=r.pos,h=r.interaction
 if(abs(p.y-base-work.h-board.h)>.067||abs(p.x-board.x)>.442||abs(p.z-board.z)>.371)return
 for(const round of rounds){
    const {x,y,z,key}=round
    const d=hypot(p.x-x,p.z-z)
    if(d>.229||h.recent.has(key))continue
    consider({x,y,z,type:'taste',key,round,food,label:'Taste a carrot slice',button:'Taste'},d-.048)
 }
}
// Match the first visible frame to the cut that has just left the wood.
export function liftCarrot(round,t,position,orientation){
 const amount=1-ease(.412,.553,t)
 if(amount<=0)return
 position.x+=(round.x-position.x)*amount
 position.y+=(base+round.y-position.y)*amount
 position.z+=(round.z-position.z)*amount
 orientation.slerp(round.pose,amount)
}

// A round can be tapped on the far side of the row. Take a short step
// before reaching for it. Search to either side if tomatoes block a foot.
export function besideBoard(r,c){
 const {origin:o,x,z,angle}=c
 const floor=base+work.h+board.h
 const {reach}=c.round
 for(const offset of [0,.29,-.29,.591,-.591,.921,-.921,1.236,-1.236,1.586,-1.586]){
    const a=angle+offset
    const u=x-reach*sin(a),v=z+reach*cos(a)
    const stance=r.support(u,floor+.003,v)
    if(abs(stance.floor-floor)>.003||stance.solid?.prop?.free)continue
    if(hypot(u-o.x,v-o.z)>.191)continue
    c.angle=a
    c.step={x:u,y:stance.floor,z:v,stance}
    c.travel=true
    r.vel.x=r.vel.y=r.vel.z=r.speed=r.jumpBuffer=r.turn=0
    r.opening=r.atWindow=r.sniff=r.noseTurn=0
    return
 }
}
export function stepToRound(r,c,dt){
 const {origin:o,step:p,t}=c
 const progress=ease(.012,.324,t)
 const x=o.x+(p.x-o.x)*progress,z=o.z+(p.z-o.z)*progress
 const d=hypot(x-r.pos.x,z-r.pos.z)
 r.stride+=d*PI/.077
 r.speed=r.pace=Math.min(1.34,d/dt)
 r.moving=Math.min(1,r.speed/.626)
 r.pos.x=x;r.pos.z=z
 r.groundY=r.pos.y=o.y+(p.y-o.y)*progress
 r.rest=1.49
 if(progress===1){r.supportBlock=p.stance.solid;r.surface=p.stance.kind}
}
