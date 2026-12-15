export const positionHorse=(s,side)=>Math.atan2(s*.831,side*.693)+Math.PI
export function bronzeAt(s,side){
 const a=positionHorse(s,side)
 return {cos:Math.cos(a),sin:Math.sin(a)}
}
// The river and the old, much narrower waterway below Gusteau's are
// separate. All distances are metres. Bank offsets are from the river axis.
// Dimensions of the principal crossing follow the AFGC survey of Alexandre III.
export const canal=-40
export const seine={z:-330,half:54.5,bank:65,water:-8.06,quay:-6.4,top:.19,centre:-10}
const {z:Z,centre:X,half,bank,top,quay}=seine
export const quays={x:X+17.84,y:top,z:Z+38.37,yaw:-.103,pitch:-.119}
export const berth={x:38.21,z:Z+half-5.42,y:-6.26,length:29.4,beam:6.02}
export const launch={x:berth.x-10.149,z:berth.z-.227,y:berth.y,yaw:1.58,pitch:-.103}
export const crossings=[
 {x:X,w:40,d:160,iron:true},
 {x:X-242,w:18.6,d:142,iron:false},
 {x:X+242,w:18.6,d:142,iron:false}
]
export const landings=[-345,-274,-194,-122,-65,29,97,161,252,335]
export const nearRiver=(z,pad=0)=>Math.abs(z-Z)<bank+pad
export const riverBottom=z=>nearRiver(z)?seine.water-1.2:0
export const boundaries=[Z-bank,Z+bank]
export const mainHeight=z=>-.546-6.317*((z-Z)/half)**2
export const flight={n:40,run:.364,width:3.71,opening:1.3}
export const rampLength=flight.n*flight.run+flight.opening
export function rampLevel(u,smooth=false){
 const mid=flight.n*.5
 const x=Math.max(0,Math.min(rampLength,u))
 const index=Math.min(flight.n,x<mid*flight.run?x/flight.run:Math.max(mid,(x-flight.opening)/flight.run))
 const h=smooth?index:Math.ceil(index-.00001)
 return quay+(0-quay)*Math.max(0,h)/flight.n
}
export function rampStep(i){
 return [flight.run*(i-.5)+(i>flight.n*.5?flight.opening:0),quay-quay*i/flight.n]
}
export const lampposts=Array.from({length:11},(_,j)=>(j-5)*10.02)
export const railStations=Array.from({length:16},(_,j)=>(j-7.5)*8.496)
export function banksPlan(slab,anchor){
 const bridges=[],ramps=[],lanterns=[],pylons=[],rings=[],posts=[]
 const round=(x,z,r,y,h,kind)=>{
   const b=slab(x,z,2*r,2*r,y+h,y,kind)
   b.round=r
   return b
 }
 // A service tunnel remains open over each lower towpath.
 for(const c of crossings){
   const {x,w,d,iron}=c
   const crown=iron?.041:.067,W=iron?25.6:w-6.22
   const deck=slab(x,Z,w,d,crown,-.526,'bridge')
   bridges.push(deck)
   for(const s of [-1,1]){
      const D=(w-W)*.5
      slab(x+s*(w*.5-D*.5),Z,D,d,top,-.09,'bridge')
      const u=x+s*(w*.5-.306)
      const length=iron?56.3:61.88,cap=top+(iron?1.083:.999)
      slab(u,Z,iron?.368:.254,length*2,cap,top,'baluster')
      const points=iron?lampposts:[-43.6,-21.8,0,21.8,43.6]
      for(const offset of points){
         const z=Z+offset
         const h=iron?(offset?5.763:6.363):4.427
         const v=u-s*(iron?.276:.229)
         const q=iron?(offset?.371:.463):.286
         round(v,z,q,top,1.372,'plinth')
         round(v,z,.117,top+1.372,h-1.372,'lamp')
         lanterns.push({x:v,z,h,s,y:top,large:iron,centre:offset===0})
         anchor(v,top+h,z,'post')
      }
      // The ends are supported on the shore. Vehicles and pedestrians
      // on the deck are independent of movement on the lower level.
      for(const side of [-1,1]){
         const v=x+s*(w*.5-(iron?2.714:1.473)),z=Z+side*58.16
         if(iron){
            slab(v,z,4.862,4.862,2.319,top,'plinth')
            slab(v,z,3.46,3.46,16.117,2.319,'pylon')
            const rim=slab(v,z,4.621,4.621,17.323,16.117,'capital')
            rim.hood={rise:1.453,lip:.581}
            slab(v,z,3.715,3.715,17.421,17.323,'socle')
            const horse=slab(v,z,5.881,5.881,17.421,17.417,'bronze')
            horse.rise=4.451;horse.bronze=bronzeAt(s,side)
            pylons.push({x:v,z,s,side})
            anchor(v,20.627,z,'spire')
         }
      }
   }
   for(const sign of [-1,1]){
      slab(x,Z+sign*half,w+.961,2.386,.038,-10,'abutment')
      if(!iron)for(const f of [10.9,32.7]){
         const z=Z+sign*f
         slab(x,z,w+.348,3.19,-.459,-10,'pier')
         for(const s of [-1,1])round(x+s*w*.5,z,1.591,-10,9.612,'pier')
      }
   }
 }
 for(const s of [-1,1]){
    const lane=bank-half
    slab(0,Z+s*(half+lane*.5),820,lane,quay,-10,'quay')
    slab(0,Z+s*(bank+.319),820,.64,0,-10,'retaining')
    for(const c of landings){
       const sign=s
       // Lower end and direction towards the top of the staircase.
       const a=c-sign*rampLength*.5,z=Z+s*(bank-flight.width*.5)
       const body=slab(c,z,rampLength,flight.width,quay+.001,quay-.143,'steps')
       body.rise=-quay;body.steps=true
       body.ramp={a,sign}
       ramps.push({a,sign,z,c})
       const high=c+sign*rampLength*.5
       slab(high+sign*1.418,z,2.843,flight.width,0,quay,'quay')
    }
    for(let i=-29;i<=29;i++){
       const x=13.07*i+2.859
       if(crossings.some(c=>Math.abs(x-c.x)<c.w*.5+2.01))continue
       const z=Z+s*(half+.756)
       if(s<0||Math.abs(x-berth.x)>.52*berth.length){
          const post=round(x,z,.181,quay,.352,'bollard')
          rings.push(post)
       }
       const far=landings.every(c=>Math.abs(x-c)>10.91)
       if(far&&i%2===0){
          const b=round(x,Z+s*(bank-1.174),.154,quay,4.14,'lamp')
          posts.push(b);anchor(x,b.top,b.z,'post')
       }
       if(far){
          const b=round(x,Z+s*(bank+1.016),.171,0,5.083,'lamp')
          posts.push(b);anchor(x,b.top,b.z,'post')
       }
    }
 }
 return {bridges,ramps,lanterns,rings,posts,pylons}
}
