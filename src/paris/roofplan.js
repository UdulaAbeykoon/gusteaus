import {northLoft,curb} from './cour.js'
import {noise} from './drifts.js'
import {crossTube,passage,passageY,slope,east} from './galerie.js'
// Both housings stand just clear of the slate, with a small saddle underneath.
// The clamp allowance in the collision profile follows each raised ferrule.
export const pipes=[
 {kind:'pipe',along:'x',a:-1.822,b:1.114,c:58,y:22.748,r:.121,base:22.6,
   saddles:[-1.687,-.917,-.407,.494,.927]},
 {kind:'pipe',along:'x',a:-1.612,b:1.063,c:crossTube,y:passageY(crossTube)+.087,r:.069,base:passageY(crossTube),
   saddles:[-1.517,-.532,.136,.612,.957]},
 {kind:'drain',along:'z',a:58,b:passage.n,c:.767,y:22.711,r:.081,base:22.6,
   saddles:[58.29,60.336,62.383,64.436,66.815]},
 {kind:'drain',along:'z',a:passage.n,b:crossTube,c:.767,y:22.711,r:.081,base:22.6,slope,
   saddles:[67.304,crossTube-.179]},
 {kind:'drain',along:'z',a:crossTube,b:passage.s,c:.918,y:passageY(crossTube)+.126,r:.101,base:passageY(crossTube),slope,
   saddles:[crossTube+.187,71.845]},
 {kind:'drain',along:'z',a:72,b:72.507,c:.918,y:23.126,r:.101,base:23,saddles:[72.265]},
 {kind:'drain',along:'z',a:curb.z0,b:curb.z1,c:curb.x,y:curb.y,r:curb.r,base:curb.y-.124,
   saddles:[73.212,74.528,76.837,78.501,80.114,81.665]}
]
export const returnBay={x:-1.447,z:74.579,w:1.614,d:.718,top:24.912,slope:-.713,axis:-1.23,front:74.938,sill:23.103}
export const cheek={x:-1.979,z:76.67,w:.564,d:3.476,top:25.399}
// The south face of the attic looks down the terrace. Its side lights
// run parallel to the chase, so they can also be seen in the other direction.
export const oriel={x:-1.171,w:1.267,front:78.436,back:75.766,top:24.647,slope:-.716,sill:23.052,axis:-.814}
export const orielTop=x=>oriel.top+(x-oriel.x)*oriel.slope
export const buttress={l:-1.801,r:-.816,n:oriel.front-.014,s:79.277}
export const orielBox=Array.from({length:2},(_,i)=>({x:oriel.axis+.099+i*.158,z:oriel.front+.132+.059*i,
   size:[.36,.382][i],red:i!==1,base:oriel.sill}))
export const bayTop=x=>returnBay.top+(x-returnBay.x)*returnBay.slope
export const basket=Array.from({length:4},(_,i)=>({x:returnBay.axis+(i-1.5)*.223,z:returnBay.front+.154,
   size:[.449,.473,.439,.491][i],red:i!==1,base:returnBay.sill}))
export const plants=[
  {x:-.352,z:75.426,size:.823,red:false},{x:.391,z:75.7,size:.886,red:true},
  {x:-1.54,z:80.459,size:1.085},{x:-1.45,z:79.515,size:.773},
  {x:-1.184,z:79.766,size:.641}
].map(p=>({...p,r:.233*p.size,h:.361*p.size}))
const clamp=x=>Math.max(0,Math.min(1,x))
function sleeve(pipe,v){
 let t=Math.min(Math.abs(v-pipe.a),Math.abs(v-pipe.b))
 for(const u of pipe.saddles)t=Math.min(t,Math.abs(v-u))
 return clamp((.048-t)/.012)*(.018+.005*clamp(1-t/.007))
}
// Height over the centre of the pipe for both a foot and a vertex of frost.
// For bare metal the snow surface continues underneath the housing.
export function pipeProfile(pipe,v,s,mesh=false){
 const r=pipe.r,dx=Math.min(.974,Math.abs(s))*r
 const f=r+sleeve(pipe,v),tube=Math.sqrt(f*f-dx*dx)
 if(Math.abs(s)>.979)return tube-(mesh?.018:0)
 const drift=pipe.c===curb.x?.061:pipe.along==='x'?(pipe.c===58?.24:.061)+.147*clamp(Math.abs(v*.834)):.206
 const coarse=noise(v*1.237,12)*.46+noise(13,v*4.32)*.23+noise(v*16.34,4)*.11
 const offset=.367*(noise(v*1.24,9)-.5)
 const depth=(coarse+drift-.387)*.212+noise(v*31,4.5*s)*.013-.089*(s+offset)**2
 const fall=Math.min(.972-Math.abs(s),(v-pipe.a)*4.57,(pipe.b-v)*4.57)
 const powder=Math.sqrt(r*r-dx*dx)+Math.max(-.016,Math.min(depth,.092,fall*.33-.006))
 return mesh?powder:Math.max(tube,powder)
}
export function pipeHeight(pipe,v){
 return pipe.y+(pipe.slope||0)*(Math.max(pipe.a,Math.min(pipe.b,v))-pipe.a)
}
export function supportOf(pipe,x,z){
 const a=pipe.along==='x',v=a?x:z,q=a?z:x
 return pipeHeight(pipe,v)+pipeProfile(pipe,v,(q-pipe.c)/pipe.r)
}
export function roofDetails(slab,obstacles){
 const {x,z,w,d,top,front,axis,sill,slope}=returnBay
 slab(cheek.x,cheek.z,cheek.w,cheek.d,cheek.top,23,'home-wall')
 const wall=slab(x,z,w,d,top,23,'home-wall')
 const eave=slab(x,z,w+.179,d+.271,top+.146,Math.min(bayTop(x+w*.5),top)-.111,'home-eave')
 for(const b of [wall,eave]){
    b.rake=slope;b.rise=-slope*b.w*.5
 }
 eave.hood={rise:.282,lip:.152}
 slab(axis,front+.131,1.124,.438,sill,23.004,'windowSeat').hood={rise:.091,lip:.238}
 {
    const {x,w,back,front,top,slope,axis,sill}=oriel,z=(front+back)/2,d=front-back
    const body=slab(x,z,w,d,top,23,'home-wall')
    const cap=slab(x,z,w+.163,d+.192,top+.104,orielTop(x+w*.5)-.062,'home-eave')
    for(const roof of [body,cap]){
       roof.rake=slope;roof.rise=-slope*roof.w*.5
    }
    cap.hood={rise:.265,lip:.114}
    slab(axis+.169,front+.134,.341,.381,sill,22.936,'windowSeat').hood={rise:.162,lip:.235}
    const {l,r,n,s}=buttress
    const mid=(l+r)*.5,level=orielTop(mid),depth=s-n
    const post=slab(mid,(n+s)*.5,r-l,depth,level,23,'home-wall')
    const lip=slab(mid,(n+s)*.5,r-l+.144,depth+.18,level+.117,orielTop(r)-.078,'home-eave')
    for(const roof of [post,lip]){
       roof.rake=slope;roof.rise=-slope*roof.w*.5
    }
    lip.hood={rise:.297,lip:.135}
 }
 for(const {x,z,size,base} of [...basket,...orielBox]){
    const b=slab(x,z,size*.466,size*.466,base+size*.361,base,'flowers')
    b.round=size*.233;obstacles.push(b)
 }
 for(const {x,z,r,h} of plants){
    const b=slab(x,z,r*2,r*2,23+h,23,'flowers')
    b.round=r;obstacles.push(b)
 }
 for(const pipe of pipes){
    const {a,b,c,r,y,base,kind}=pipe,u=(a+b)/2,d=r*2+.017
    const shape=pipe.along==='x'?[u,c,b-a,d]:[c,u,d,b-a]
    const body=slab(...shape,y+r+.024,base,kind)
    body.tube=pipe
    if(pipe.c===curb.x)body.hood={rise:.382,lip:.207}
    body.rise=pipeHeight(pipe,b)-y+.081
    obstacles.push(body)
 }
}

// Fireplaces, French window seat and bell-shaped lantern at the narrow end
// of the first roof. Heights are elevations above street level.
export const lampStand={x:-.417,y:23.856,z:75.173,scale:.643,base:-.716}
export const stacks=[
 [-1.514,73.575,1.054,1.183,23,26.581,'ashlar'],
 [2.686,73.642,.916,.771,northLoft.top,23.832,'brick'],
 [5.031,63.719,1.303,.921,22.6-east.drop,25.442-east.drop,'brick'],
 [-4.461,54.996,1.189,.855,26.118,27.579,'plaster'],
 [-2.306,49.756,1.211,.936,25.715,26.912,'plaster'],
 [-1.508,43.974,1.105,.864,25.291,26.223,'plaster'],
 [-6.817,56.143,1.383,.873,26.118,28.469,'brick'],
 [4.463,54.473,1.112,.737,22.6-east.drop,23.89-east.drop,'brick'],
 [5.129,61.118,1.36,1.357,22.6-east.drop,26.657-east.drop,'plaster'],
 [.653,37.892,1.074,.831,19.637,22.825,'plaster'],
 [-3.561,34.157,1.258,.964,23.7,25.898,'brick'],
 [-1.703,24.261,1.572,1.116,24.928,26.319,'plaster'],
 [14.103,42.175,1.269,1.218,23.29,24.978,'brick'],
 [16.473,36.863,1.484,.869,24.222,25.514,'plaster'],
 [16.639,24.818,1.203,.966,23.651,25.051,'brick'],
 [5.944,4.693,1.182,.847,23.917,25.946,'plaster'],
 [-3.627,4.526,1.537,.927,24.411,26.171,'brick']
].map(([x,z,w,d,b,y,material])=>({x,z,w,d,b,y,material,count:Math.floor(w/.362)}))
export function chimneyPlan(slab,anchor){
 for(const {x,z,w,d,b,y,count} of stacks){
   slab(x,z,w,d,y,b,'stack')
   slab(x,z,w+.141,d+.141,y+.126,y,'flashing').hood={rise:.263,lip:.0705}
   for(let i=0;i<count;i++){
      const u=x+.372*(i-(count-1)*.5),top=y+potHeight(i,x)
      const body=slab(u,z,.323,.323,top,y+.126,'flue')
      body.round=.162
      if(i===1)anchor(u,top+.04,z,'chimney')
   }
 }
 const {x,y,z,scale,base}=lampStand
 slab(x,z,.402*scale,.402*scale,y+.369*scale,y-.389*scale,'lantern')
 slab((x+base)/2,z-.073,x-base+.122,.217,y+.579*scale,y+.343*scale,'bracket').hood={rise:.432,lip:.273}
 anchor(x,y+.594*scale,z,'post')
}
export const potHeight=(i,x)=>.782+.117*Math.sin(i*6.973+x*3.163)

// The lead roof of each projecting dormer slopes down towards the cheeks.
// All the exposed ones are climbable, including the small bank on their caps.
// A zinc mansard beside the kitchen rooflight. Its north drip edge
// terminates at the raised flashing, leaving a clear path to the flues.
export function garretPlan(slab,anchor){
 const x=-.39,z=4.768,w=16.107,d=4.523,y=21.422
 const body=slab(x,z,w,d,y,y-.041,'garret')
 body.cap={x:6.903,z:1.139,rise:3.229}
 const row={x,z,w,d,j:4,top:y+body.cap.rise,body,raised:true,garret:true}
 dormerPlan(row,slab)
 anchor(x,row.top+.024,z,'ridge')
 return row
}
export function dormerSite(b,j,face){
 if(b.garret)return {x:5.687+j*3.038,y:b.top-1.805,z:b.body.s-.098,face}
 const top=b.top+(b.drift==='inlet'&&j<=0?east.drop:0)
 const rise=b.loft?2.882:b.raised?b.body.cap.rise:Math.min(2.375+.87*b.decor,.169*top)
 return {x:b.x+j*b.w*(b.court?.308:b.loft?.244:b.raised?.239:.307),z:b.z+face*(b.d*.5+.362),face,y:top-rise*.54+(b.court?.337:0)}
}
export function brow(x){
 return 1.174-.328*Math.min(1.14,x*x)
}
// Two adjoining apartments step back from the delivery lane. Each window,
 // sill and metal roof has the same collision detail as the main terrace.
export const roofFlats=[
 northLoft,
 {x:-5.787,z:54.884,w:4.661,d:4.103,base:22.6,top:26.118,j:2,pair:true,loft:true},
 {x:-2.383,z:49.055,w:2.684,d:4.501,base:0,top:25.715,j:1,loft:true,elbow:true},
 {x:-1.069,z:44.318,w:2.367,d:4.976,base:0,top:25.291,j:4,loft:true,flank:true}
]
export function flatPlan(slab,anchor){
 for(const b of roofFlats){
    const {x,z,w,d,top,base}=b
    slab(x,z,w,d,top,base,'building')
    const roof=slab(x,z,w+.273,d+.258,top+.126,top-.128,'flashing')
    roof.hood={rise:.286,lip:.139}
    dormerPlan(b,slab)
    anchor(x,top+.218,z,'attic')
 }
}
export function bayPositions(b,f){
 if(b.garret)return f>0?[-4,-3,-2,-1,0]:[]
 if(b.loft)return f===1?b.pair?[-1,1]:[0]:[]
 // The middle bays open into the enclosed gallery on the adjoining walls.
 return b.raised||b.drift==='home'&&f<0||b.drift==='inlet'&&f>0?[-1,1]:[-1,0,1]
}
export function dormerPlan(b,slab){
 if(!b.drift&&!b.raised&&!b.loft)return
 for(const f of [-1,1])for(const j of bayPositions(b,f)){
   const {x,y,z}=dormerSite(b,j,f)
   slab(x,z,2.052,.946,y+.84,y-.911,'dormer')
   const cap=slab(x,z,2.052,1.332,y+.929,y+.617,'eyebrow')
   cap.brow=y;cap.crown=b.top+(b.drift==='inlet'&&j<=0?east.drop:0)
   cap.hood={face:f,rise:.371,lip:.193}
   const base=slab(x,z+f*.16,2.069,1.14,y-.732,y-.966,'sill')
   base.hood={face:f,rise:1.453,lip:1.092}
   if(b.raised){
      const flowers=slab(x,z+f*.667,1.629,.443,y-.358,y-.893,'flowerbox')
      flowers.hood={face:f,rise:.311,lip:.159}
   }
 }
}

// The apartment immediately across the street from the prep window. Keep
// a view towards the iron tower on both sides of the raised roof.
export const apartment={x:-4.306,z:-22.761,w:5.024,d:6.994,rise:2.315,h:18.298,chimney:-1.846}
export function atticPlan(slab,anchor,b){
 const {x,z,w,d,rise,h}=apartment
 const p=slab(x,z,w,d,h-rise,b.top,'building')
 p.cap={rise,x:w*.5-.473,z:d*.5-.431}
 p.rise=rise
 const top={x,z,w,d,top:h,j:2,decor:.583,raised:true,body:p}
 dormerPlan(top,slab)
 for(const f of [-1,1])for(const j of [-1,1]){
   const U=x+1.212*j
   slab(U,z+f*(d/2+.126),1.361,.252,p.top+.026,b.top,'reveal')
 }
 const X=x+apartment.chimney,Z=z-1.711
 slab(X,Z,.816,.563,h+1.348,h,'stack')
 for(let j of [-1,1]){
   const post=slab(X+j*.194,Z,.304,.304,h+1.943,h+1.348,'flue')
   post.round=.152
 }
 top.stack={x:X,z:Z}
 anchor(X+.194,h+1.991,Z,'chimney')
 return top
}
