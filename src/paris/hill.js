// A compact Montmartre above the edge of the Champs. This is an invented
// walkable geography, preserving the line of sight from the first rooftop.
// Saint-Pierre stands at 128.21 m in the city's orthometric data. Our
// Seine runs at -8.06 m, using 26 m as the low-water reference. The city
// blocks are compressed in plan while the difference in height is retained.
export const butte={x:179,z:-750,w:181,west:443,d:292,shoulder:79.61,terrace:94.15}
export const approachHill={x:butte.x+4.932,z:-674.73,y:butte.shoulder,yaw:0,pitch:-.42}
export const overlook={x:butte.x+19.872,z:-790.734,y:butte.terrace+63.167,yaw:-.107,pitch:.075}
export function onSquare(x,z){
 return Math.abs(x-butte.x)<59.5&&Math.abs(z-butte.z)<59.5
}
const sat=n=>n<0?0:n>1?1:n
export function elevation(x,z){
 const a=x-butte.x,c=z-butte.z
 if(a<=-butte.west||a>=butte.w||Math.abs(c)>=butte.d)return 0
 // The ridge falls away more gently towards the western avenues. The
 // summit stays level under the parvis and the first residential blocks.
 const f=-a/butte.west
 // Two grades meet at a rounded shoulder. Extend the low western
 // foothills but leave the upper gallery of the distant tower visible.
 const inner=2.799*f,outer=1-.283*((1-f)/.745)**1.493
 const join=Math.max(0,.212-Math.abs(inner-outer))
 const u=a<0?Math.min(inner,outer)-join**2/(4*.212):a/butte.w,v=c/butte.d
 if(u*u+v*v>=1)return 0
 const t=sat((1-Math.sqrt(u*u+v*v))/.635)
 return butte.shoulder*t*t*(3-2*t)
}
export function grade(x,z,w,d){
 const l=x-w*.5,r=x+w*.5
 const nearest=Math.max(l,Math.min(r,butte.x))
 const v=Math.max(0,Math.abs(z-butte.z)-d*.5)
 const high=elevation(nearest,butte.z+v)
 if(!high)return null
 const farZ=butte.z+Math.abs(z-butte.z)+d*.5
 const low=Math.min(elevation(l,farZ),elevation(r,farZ))
 return {high,low,centre:elevation(x,z)}
}
export const flights=6,stepsPerFlight=14,risers=flights*stepsPerFlight
export const stepHeight=(butte.terrace-butte.shoulder)/risers,going=.249,apron=.934,startZ=32.126
const flightRun=stepsPerFlight*going+apron
export function stairHeight(z,blend=false){
 const s=flights-(z-butte.z-startZ)/flightRun
 if(s<=0)return butte.shoulder
 if(s>=flights)return butte.terrace
 const j=Math.floor(s),f=s-j
 let step=sat(f*flightRun/(stepsPerFlight*going))*stepsPerFlight
 if(!blend)step=Math.ceil(step-1e-7)
 return butte.shoulder+(j*stepsPerFlight+step)*stepHeight
}
export function stairZ(i){
 const j=Math.floor((i-1)/stepsPerFlight)
 return butte.z+startZ+(flights-j)*flightRun-(i-1-j*stepsPerFlight+.5)*going
}
export const stepSpan=flights*flightRun
export function plotHill(slab,anchor){
 const {x,z,shoulder:Y,terrace:H}=butte
 const stair=slab(x,z+startZ+stepSpan/2,26.12,stepSpan,Y+.005,Y-.137,'steps')
 stair.rise=H-Y;stair.steps=true
 const parvis=slab(x,z-10.42,96.32,85.092,H,Y-.137,'parvis')
 const anchors=[],details=[]
 const place=(x,y,z,kind)=>{const p=anchor(x,y,z,kind);anchors.push(p);return p}
 const mass=(u,v,w,d,y,h,kind='abbey')=>{
   const part=slab(x+u,z+v,w,d,H+h,H+y,kind);details.push(part);return part
 }
 const cylinder=(u,v,r,a,b,kind)=>{
   const part=mass(u,v,2*r,2*r,a,b,kind);part.round=r;return part
 }
 // The portico is open on all sides. The volumes behind the three portals
 // carry the transept and the lantern drum.
 mass(0,-11.53,29.256,46.504,0,27.73)
 mass(0,-6,40.836,18.748,0,26.982)
 mass(0,-6,24.901,26.338,25.72,33.419)
 mass(0,-36,19.915,15.784,0,18.55)
 mass(0,15.430,29.794,7.362,9.98,14.43,'portico').hood={face:1,rise:.421,lip:.118}
 mass(0,15.448,32.31,7.572,13.87,14.634,'balcony').hood={face:1,rise:.281,lip:.123}
 const pediment=mass(0,8.421,29.82,6.764,27.683,27.86,'gable')
 pediment.gable=true;pediment.rise=10.144;pediment.hood={face:1,rise:.37,lip:.081}
 for(const s of [-1,1]){
    mass(4.932*s,17.843,1.325,2.32,0,10.311,'gallery')
    mass(14.069*s,17.843,1.473,2.431,0,10.311,'gallery')
    mass(s*19.627,-24.007,9.84,14.274,0,18.224)
    mass(s*14.185,7.36,8.148,9.451,0,24.889)
    for(const t of [-1,1])cylinder(s*11.197,-6+t*11.78,3.427,26.961,38.336,'turret')
    cylinder(14.082*s,17.613,1.614,14.564,20.36,'statue')
    place(x+14.082*s,H+20.721,z+17.613,'spire')
 }
 const drums=[]
 // The playable skin is piecewise smooth. Each segment matches the same
 // architectural section used to turn the stone domes in the renderer.
 const dome=(u,v,r,y,scale,main=false)=>{
    const rows=main?central:cupola
    const start=rows[0][1],last=rows[rows.length-1][1]
    const section=rows.map(([rad,h])=>[rad*r,H+y+(h-start)*scale])
    const R=section[0][0]
    const body=cylinder(u,v,R,y-.1,y+.012,'dome')
    body.dome=section;body.rise=(last-start)*scale
    for(const base of details)if(base!==body&&base.round&&Math.hypot(base.x-body.x,base.z-body.z)<.04&&Math.abs(base.top-section[0][1])<.05){
       base.crownRoof=section
    }
    const head=section[section.length-1]
    const record={x:body.x,z:body.z,r,y:H+y,scale,main,section,body,tip:head[1]}
    drums.push(record)
    place(body.x,head[1]+.186,body.z,'spire')
    return record
 }
 cylinder(0,-6,11.583,32.46,46.53,'drum')
 const main=dome(0,-6,11.576,46.53,1,true)
 for(const s of [-1,1]){
    for(const t of [-1,1])dome(s*11.197,-6+t*11.78,3.421,38.336,.446)
    cylinder(s*14.161,7.108,4.19,24.74,30.642,'drum')
    dome(s*14.161,7.108,4.19,30.642,.529)
    cylinder(s*21.357,-4.57,4.195,0,22.873,'turret')
    dome(s*21.357,-4.57,4.195,22.873,.438)
    cylinder(s*19.813,-27.86,3.882,18.173,23.513,'turret')
    dome(s*19.813,-27.86,3.882,23.513,.427)
 }
 const bell={x:x+16.854,z:z-34.93}
 mass(16.854,-34.93,11.536,11.536,0,62.34,'campanile')
 mass(16.854,-34.93,12.146,12.146,62.24,63.167,'bell').hood={rise:.58,lip:.305}
 cylinder(16.854,-34.93,5.681,63.16,69.78,'drum')
 const belfry=dome(16.854,-34.93,5.681,69.78,14.22/14.542)
 // Six landings and their side terraces follow the staircase.
 const gardens=[]
 for(const s of [-1,1]){
    for(let j=0;j<flights;j++){
       const h=Y+(j*stepsPerFlight+6.5)*stepHeight
       const p=slab(x+s*27.633,z+startZ+(flights-j-.5)*flightRun,28.971,flightRun,h,Y-.05,'garden')
       gardens.push(p)
       for(const r of [13.553,41.184]){
         const u=x+r*s,v=p.z
         slab(u,v,1.069,flightRun,h+.591,Y-.055,'balustrade')
         if(j%2===1){
            const lamp=slab(u,v,.331,.331,h+4.128,h+.559,'lamp')
            lamp.round=.164
            place(u,h+4.176,v,'post')
         }
       }
    }
    for(let i=0;i<8;i++){
       const u=x+46.762*s,v=z-50.147+i*11.374
       const light=slab(u,v,.31,.31,H+3.982,H-.05,'lamp')
       light.round=.156
       place(u,H+4.021,v,'post')
    }
 }
 for(const s of [-1,1]){
    slab(x+s*47.367,z-10.6,.29,84.26,H+1.246,H,'balustrade')
    slab(x+s*30.6015,z+31.529,33.531,.282,H+1.245,H,'balustrade')
 }
 slab(x,z-52.73,94.646,.31,H+1.246,H,'balustrade')
 return {stair,parvis,details,anchors,drums,bell,belfry,main,gardens}
}
export const central=[
 [1,0],[.988,1.16],[.941,3.946],[.872,6.576],[.775,9.581],
 [.645,12.896],[.482,15.987],[.354,17.61],[.232,18.762],[.112,19.521],
 [.099,19.714],[.093,21.835],[.08,22.278],[.061,22.529],[.033,22.882],[.009,23.071]
]
export const cupola=[
 [1,0],[.994,.576],[.964,2.528],[.906,4.741],[.789,7.175],[.652,9.261],
 [.483,11.171],[.329,12.542],[.181,13.458],[.077,13.824],[.017,14.542]
]
export function cupolaY(b,x,z){
 const d=Math.hypot(x-b.x,z-b.z),p=b.dome
 if(d>=p[0][0])return p[0][1]
 for(let i=1;i<p.length;i++){
    const a=p[i-1],c=p[i]
    if(d>=c[0])return a[1]+(c[1]-a[1])*(a[0]-d)/(a[0]-c[0])
 }
 return p[p.length-1][1]
}
// Inverse of cupolaY. At a given altitude the solid is the circle
// through the meridian at that height, not the cylinder at the base.
export function cupolaR(b,y){
 const p=b.dome
 if(y<=p[0][1])return b.round
 for(let i=1;i<p.length;i++){
    const a=p[i-1],c=p[i]
    if(y<=c[1])return a[0]+(c[0]-a[0])*(y-a[1])/(c[1]-a[1])
 }
 return 0
}
