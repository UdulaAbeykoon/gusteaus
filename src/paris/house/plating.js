// A flexible overlapping fan of vegetables. Every slice in one turn uses
// the same radial surface and rises by exactly one slice per sector. This
// avoids the star-shaped intersections that flat tilted cylinders produce.
const N=201,span=2.44,unit=span/(N-1),c=(N-1)/2
const tau=Math.PI*2
const texture=()=>new Float32Array(N*N)
function extend(h,gradient,blur=5){
  // Spread each contact into the surrounding unsupported parts of the
  // slice, limiting curvature and smoothing the drape across a cut edge.
  const drop=gradient*unit,diagonal=drop*Math.SQRT2
  for(const dir of [1,-1]){
    const offset=N*dir
    for(let z=dir>0?1:N-2;z>0&&z<N-1;z+=dir){
      for(let x=dir>0?1:N-2;x>0&&x<N-1;x+=dir){
        const q=z*N+x
        h[q]=Math.max(h[q],h[q-dir]-drop,h[q-offset]-drop,
           h[q-offset-1]-diagonal,h[q-offset+1]-diagonal)
      }
    }
  }
  const work=texture(),surface=h.slice()
  for(let j=0;j<blur;j++){
    for(let i=N;i<h.length-N;i++)work[i]=.5*h[i]+.25*(h[i+1]+h[i-1])
    for(let i=N;i<h.length-N;i++)h[i]=.5*work[i]+.25*(work[i+N]+work[i-N])
  }
  // The softened envelope must still clear the stack. A broad, small
  // correction around overloaded contacts avoids a hard corner where
  // the slice clears an underlying edge.
  const delta=texture()
  for(let i=0;i<h.length;i++)delta[i]=Math.max(0,surface[i]-.0016-h[i])
  if(blur>8)extend(delta,.091,3)
  for(let i=0;i<h.length;i++)h[i]=Math.max(h[i]+delta[i],surface[i]-.0016)
}
function read(h,x,z){
  const u=c+x/unit,v=c+z/unit
  const i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,k=N*j+i
  if(i<0||j<0||i>=N-1||j>=N-1)return 0
  return (h[k]*(1-f)+h[k+1]*f)*(1-g)+(h[k+N]*(1-f)+h[k+N+1]*f)*g
}
function edge(a,t){
  return 1+.0059*Math.sin(3*a+t)+.0023*Math.cos(9*a+.63*t)+.0019*Math.cos(13*a+t*4)
}
// Slow-cooked pepper purée fills the centre. Keep a few shallow folds
// near the base where the vegetables meet the sauce.
export function pepperBed(x,z){
 const r=Math.hypot(x,z)
 const t=Math.min(1,Math.max(0,(.552-r)/.393))
 const h=.118+.139*t*t*(3-2*t)
 const grain=Math.sin(44.318*x+Math.cos(45.71*z))*Math.cos(51.97*z+.47*Math.sin(36.4*x))
 return h+.0014*grain+.0037*t*grain+.002*t*Math.cos(98.73*(x+z))
}
// Form the hot pepper base against the underside of the lowest cut.
// Keep the sauce below each piece even where radial subdivisions have
// to bridge a gap in the overlapping rings.
export function coulis(slices){
 const h=texture()
 for(let i=0;i<h.length;i++){
   const x=(i%N-c)*unit,z=(Math.floor(i/N)-c)*unit,r=Math.hypot(x,z)
   const edge=Math.min(1,Math.max(0,(1.026-r)/.149))
   const centre=1-Math.min(1,Math.max(0,(r-.343)/.343))
   let level=pepperBed(x,z)+(.076+.079*centre)*edge
   for(const p of slices)if(p.inside(x,z,.024))level=Math.min(level,p.y(x,z)-p.thick-.0047)
   h[i]=-level
 }
 extend(h,.984,9)
 return (x,z)=>Math.max(pepperBed(x,z),-read(h,x,z))
}
const rays=Array.from({length:10},(_,i)=>[Math.cos(tau*i/10),Math.sin(tau*i/10)])
// Bake small contact shadows on the cut surfaces. The broad soft shadow
// across the whole course is still made by the real-time lights.
function shade(heights){
 return (x,y,z)=>{
   let occult=0
   for(const [u,v] of rays){
      const a=(read(heights,x+.061*u,z+.061*v)-y-.011)*13.1
      const b=(read(heights,x+.137*u,z+.137*v)-y-.007)*7.26
      const c=(read(heights,x+.247*u,z+.247*v)-y)*3.37
      const slope=Math.max(0,a,b,c)
      occult+=slope/Math.sqrt(1+slope*slope)
   }
   return 1-.703*Math.min(1,occult*.137)
 }
}
// Give each overlapping neighbour one unit of rise, including the
// neighbours either side of the last tomato. Cubic interpolation keeps
// the surface normal continuous even where the intervals vary in size.
function portions(angles){
 const n=angles.length,last=n-1
 const widths=angles.map((a,i)=>(i===last?angles[0]+tau:angles[i+1])-a)
 const slopes=widths.map((w,i)=>2/(w+widths[(i+last)%n]))
 return theta=>{
   if(theta<angles[0])theta+=tau
   let i=last
   while(i>0&&angles[i]>theta)i--
   const u=(theta-angles[i])/widths[i]
   return i+u*u*(3-2*u)+widths[i]*u*(1-u)*((1-u)*slopes[i]-u*slopes[(i+1)%n])
 }
}
function arrange(build){
 const tomato=0,courgette=1,eggplant=2,plum=3
 build([tomato,courgette,plum,courgette,tomato,courgette,plum,courgette,tomato,courgette,plum,eggplant],
   [.806,.797,.793,.792,.791,.782,.788,.781,.787,.796,.791,.797],
   [1.405,2.022,2.501,3.028,3.512,4.051,4.578,5.11,5.624,6.153,6.646,7.119],.299,.052,.177,.228)
 build([eggplant,courgette,tomato,eggplant,eggplant,plum,courgette,tomato,courgette,eggplant,courgette],
   [.76,.724,.749,.661,.613,.615,.65,.706,.653,.717,.728],
   [1.812,2.274,2.761,3.261,3.822,4.4,4.819,5.277,5.984,6.517,7.03],.28,.05,.226,.239)
 build([courgette,courgette,eggplant,courgette],[.393,.367,.356,.347],
   [1.438,3.012,4.641,6.107],.277,.045,.268,.193)
 build([eggplant],[.072],[.291],.25,.038,.32,.177)
}
export const portionsAtTable=[]
arrange((order,radii,angles,width,thick,level)=>{
  for(let i=0;i<order.length;i++){
     const x=radii[i]*Math.cos(angles[i]),z=radii[i]*Math.sin(angles[i])
     portionsAtTable.push({x,z,id:order[i],portion:portionsAtTable.length,r:width,y:level+thick*.47})
  }
})
// Contact surfaces are immutable and shared by all the dining plates.
let pattern
export function fan(){
 if(pattern)return pattern
 const slices=[],heights=texture()
 const build=(order,radius,angles,width,thick,level,gradient)=>{
   const press=texture(),layer=[],n=order.length
   const phase=portions(angles)
   for(const [i,id] of order.entries()){
      const a=angles[i],t=a*2.334+level*41.97
      const L=radius[i],w=width+.005*Math.sin(t*4.529)
      const X=L*Math.cos(a),Z=L*Math.sin(a)
      const top=(x,z)=>{
         const r=Math.sqrt(x*x+z*z)
         const turn=i-phase(Math.atan2(z,x))
         const u=n===1?.241*x-.292*z:turn-n*Math.round(turn/n)
         return level+(thick+.0015)*u-.016*r+.0017*Math.cos(x*14.+.7)*Math.sin(z*16.)
      }
      const inside=(x,z,expand=0)=>{
         const dx=x-X,dz=z-Z
         if(Math.abs(dx)>w*1.07+expand||Math.abs(dz)>w*1.07+expand)return false
         const r=w*edge(Math.atan2(dz,dx),t)+expand
         return dx*dx+dz*dz<=r*r
      }
      const rim=a=>w*edge(a,t)
      const piece={X,Z,w,rim,id,t,thick,top,inside,y:(x,z)=>top(x,z)+read(press,x,z)}
      layer.push(piece);slices.push(piece)
   }
   for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const x=(i-c)*unit,z=(j-c)*unit,q=j*N+i
      const r=Math.sqrt(x*x+z*z)
      const floor=Math.max(pepperBed(x,z),.093+Math.max(0,r-1.067)*.16,heights[q])
      for(const p of layer)if(p.inside(x,z,.018)){
        press[q]=Math.max(press[q],floor+thick+.0049-p.top(x,z))
      }
   }
   extend(press,gradient,42)
   for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const x=(i-c)*unit,z=(j-c)*unit,q=j*N+i
      for(const p of layer)if(p.inside(x,z,.011)){
         heights[q]=Math.max(heights[q],p.top(x,z)+press[q])
      }
   }
 }
 arrange(build)
 const occlusion=shade(heights)
 for(const p of slices)p.shade=occlusion
 return pattern=slices
}
