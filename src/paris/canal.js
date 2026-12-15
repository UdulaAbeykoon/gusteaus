import {canal} from './seine.js'

// Six pedestrian crossings, two stone road bridges and two pivot spans.
// The centre lines follow the gaps between buildings in this street plan.
export const footways=[-310,-170,-10,70,210,330]
export const fixed=[-250,150],pivots=[-110,290]
export const crown=4.08,going=14.36,steps=24,footWidth=2.592
const curve=1.788,step=crown/steps
export const treadEdge=i=>going*(Math.max(0,1-i/steps))**(1/curve)
export const arc=z=>crown*(1-Math.min(1,Math.abs(z)/going)**curve)
export const tread=z=>step*Math.max(1,Math.ceil(arc(z)/step-.000001))
export const lowerArc=z=>arc(z)-.296-.251*Math.min(Math.abs(z)/going,1)**2
export const roadway=(x,z)=>.021+.181*(1-(Math.min(11.329,Math.abs(z))/11.329)**2)
export const canalArrival={x:-10,y:crown,z:canal,yaw:1.168,pitch:.056}
export function walkHeight(b,z){
   const v=z-canal
   return b.canal==='foot'?tread(v):b.canal==='coping'?arc(v)+1.196:roadway(b.x,v)+b.lip
}
export function walkBelow(b,z){
   const v=z-canal
   return b.canal==='foot'?lowerArc(v):b.canal==='coping'?arc(v)-.127:b.lip?roadway(b.x,v)-.037:b.y0
}
export function crossingsAtCanal(slab,anchor){
 const spans=[],lamps=[]
 const bollards=[],shores=[]
 for(const x of [...footways,...fixed,...pivots]){
    const high=footways.includes(x),pivot=pivots.includes(x)
    const length=high?going:11.329
    const width=high?footWidth:pivot?5.632:7.481
    const body=slab(x,canal,width,length*2,.001,high?-.63:-.398,'bridge')
    body.canal=high?'foot':pivot?'pivot':'stone'
    body.steps=true;body.lip=0
    body.rise=high?crown:.202
    spans.push(body)
    for(const s of [-1,1]){
       const u=x+s*(width*.5-.047)
       const side=slab(u,canal,.081,length*2,.001,-.074,'baluster')
       side.canal=high?'coping':body.canal
       side.rise=high?crown+1.221:1.314
       side.lip=high?1.196:1.079
       for(const d of high?[-going+.237,-3.313,3.313,going-.237]:[-10.27,0,10.27]){
          const y=high?arc(d):roadway(x,d),h=d===0?3.859:3.144
          const px=u+s*(high?.045:.106)
          const lamp=slab(px,canal+d,.237,.237,y+h,y+.04,'lamp')
          lamp.round=.104
          lamps.push({x:px,z:canal+d,y,h,s,high})
          anchor(px,y+h+.164,canal+d,'post')
       }
       if(high){
          const q=slab(x,canal+s*9.892,footWidth+.573,.587,arc(9.827)-.357,-1.181,'pier')
          shores.push(q)
       }
    }
    if(pivot){
       const u=slab(x,canal+7.786,4.873,4.873,-.192,-2,'pier')
       u.round=2.4365
    }
 }
 for(const s of [-1,1]){
    const z=canal+s*10.32
    slab(0,z,819,.668,.019,-1,'towpath')
    for(let i=-28;i<=28;i++){
       const x=i*13.352+2.738
       if(spans.some(b=>Math.abs(b.x-x)<b.w*.5+.834))continue
       const b=slab(x,z,.209,.209,.385,.018,'bollard')
       b.round=.105;b.side=s;bollards.push(b)
    }
 }
 return {spans,lamps,bollards,shores}
}
