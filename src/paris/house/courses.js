import {Vector3,Vector4} from 'three'

// A tail segment bridges narrow gaps instead of settling between slices.
// Extend the actual height ceiling with a bounded rise on each side.
// Two distance passes give the forward solver an approach to the porcelain
// lip and to the raised edges of food, from any direction of travel.
function supportEnvelope(high,size,step){
 const margin=52,n=size+2*margin,map=new Float32Array(n*n),slope=.431/step
 for(let y=0;y<size;y++)map.set(high.subarray(y*size,(y+1)*size),(y+margin)*n+margin)
 for(let pass of [1,-1]){
    for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){
       const k=pass===1?j*n+i:map.length-1-j*n-i,p=k-n*pass
       map[k]=Math.max(map[k],Math.max(map[k-pass],map[p])-slope,Math.max(map[p-1],map[p+1])-1.394*slope)
    }
 }
 // A small filter lifts valleys and rounds crests. Keep the actual ceiling
 // as a lower bound since it also carries the height of vertical faces.
 const temp=map.slice()
 for(let j=5;j<n-5;j++)for(let i=5;i<n-5;i++){
    let h=0,k=j*n+i
    for(let a=-4;a<=4;a++)h+=map[k+a]*(5-Math.abs(a))
    temp[k]=h/25
 }
 for(let j=5;j<n-5;j++)for(let i=5;i<n-5;i++){
    let h=0,k=j*n+i
    for(let a=-4;a<=4;a++)h+=temp[k+a*n]*(5-Math.abs(a))
    map[k]=Math.max(map[k],h/25+.0029)
 }
 return (u,v)=>{
    u+=margin-.5;v+=margin-.5
    const x=Math.floor(u),y=Math.floor(v)
    if(x<0||x>=n-1||y<0||y>=n-1)return 0
    const i=y*n+x,s=u-x,t=v-y
    return ((1-s)*map[i]+s*map[i+1])*(1-t)+((1-s)*map[i+n]+s*map[i+n+1])*t
 }
}

// Index the real top faces in plate coordinates. A regular grid of heights
// interpolates across holes between slices, which can lift one fingertip.
// The grid here stores candidate triangles and a conservative ceiling only.
// Both plates share the same data, even with different scales or rotations.
export function plateSurface(dish){
 const size=216,N=size*size,step=size/3.12,c=size*.5
 const solids=dish.children.filter(o=>o.geometry&&!o.isInstancedMesh&&!o.material.transparent)
 const triangles=solids.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0)
 const face=new Float32Array(9*triangles)
 const bounds=new Uint8Array(4*triangles),bins=new Uint32Array(N+1)
 const high=new Float32Array(N)
 const v3=new Vector3()
 let count=0
 for(const o of solids){
   o.updateMatrix()
   const p=o.geometry.attributes.position,ix=o.geometry.index?.array
   const vertices=new Float32Array(3*p.count)
   for(let i=0;i<p.count;i++){
      v3.fromBufferAttribute(p,i).applyMatrix4(o.matrix)
      vertices[i*3]=c+v3.x*step;vertices[i*3+1]=v3.y;vertices[i*3+2]=c+v3.z*step
   }
   const n=ix?ix.length:p.count
   for(let i=0;i<n;i+=3){
      const a=3*(ix?ix[i]:i),b=3*(ix?ix[i+1]:i+1),d=3*(ix?ix[i+2]:i+2)
      const x=vertices[a],y=vertices[a+1],z=vertices[a+2]
      const u=vertices[b]-x,v=vertices[b+2]-z,r=vertices[d]-x,s=vertices[d+2]-z
      const det=u*s-v*r
      if(Math.abs(det)<1e-10)continue
      const x0=Math.max(0,Math.floor(x+Math.min(0,u,r))),x1=Math.min(size-1,Math.floor(x+Math.max(0,u,r)))
      const z0=Math.max(0,Math.floor(z+Math.min(0,v,s))),z1=Math.min(size-1,Math.floor(z+Math.max(0,v,s)))
      if(x0>x1||z0>z1)continue
      const j=9*count,f=4*count++
      face[j]=x;face[j+1]=z;face[j+2]=y
      face[j+3]=s/det;face[j+4]=-r/det;face[j+5]=-v/det;face[j+6]=u/det
      face[j+7]=vertices[b+1]-y
      face[j+8]=vertices[d+1]-y
      bounds[f]=x0;bounds[f+1]=x1;bounds[f+2]=z0;bounds[f+3]=z1
      const peak=Math.max(y,vertices[b+1],vertices[d+1])
      for(let row=z0;row<=z1;row++)for(let col=x0;col<=x1;col++){
         const cell=row*size+col
         bins[cell+1]++
         high[cell]=Math.max(high[cell],peak)
      }
   }
 }
 for(let j=1;j<=N;j++)bins[j]+=bins[j-1]
 const index=new Uint32Array(bins[N]),cursor=bins.slice(0,N)
 for(let k=0;k<count;k++){
    const b=k*4
    for(let row=bounds[b+2];row<=bounds[b+3];row++)for(let col=bounds[b];col<=bounds[b+1];col++)index[cursor[row*size+col]++]=k
 }
 const envelope=supportEnvelope(high,size,step)
 return (o,base)=>{
    const ax=Math.cos(o.rotation.y)*step/o.scale.x,bx=Math.sin(o.rotation.y)*step/o.scale.x
    const az=Math.cos(o.rotation.y)*step/o.scale.z,bz=Math.sin(o.rotation.y)*step/o.scale.z
    const top=base+o.position.y,scale=o.scale.y
    const surface=(x,z,lower=-Infinity)=>{
       const u=x-o.position.x,w=z-o.position.z
       const i=c+ax*u-bx*w,j=c+az*w+bz*u
       if(i<0||i>=size||j<0||j>=size)return top
       const cell=Math.floor(j)*size+Math.floor(i)
       if(top+scale*high[cell]<=lower)return lower
       let h=0
       for(let t=bins[cell];t<bins[cell+1];t++){
          const k=index[t],a=k*9,dx=i-face[a],dz=j-face[a+1]
          const m=face[a+3]*dx+face[a+4]*dz
          if(m<-.00001||m>1.00001)continue
          const q=face[a+5]*dx+face[a+6]*dz
          if(q<-.00001||q+m>1.00001)continue
          h=Math.max(h,face[a+2]+m*face[a+7]+q*face[a+8])
       }
       return top+h*scale
    }
    surface.tail=(x,z)=>{
       const u=x-o.position.x,w=z-o.position.z
       return top+scale*envelope(c+ax*u-bx*w,c+az*w+bz*u)
    }
    return surface
 }
}

export function serviceSurface(dish,other,base){
 const bind=plateSurface(dish)
 const one=bind(dish,base),two=bind(other,base)
 const at=(x,z,lower)=>z< -5.42 ? two(x,z,lower) : one(x,z,lower)
 at.tail=(x,z,ground,otherSurface)=>{
    const centre=z< -5.42?other:dish
    if(Math.abs(ground-base-centre.position.y)>.075||(centre.position.x-x)**2+(centre.position.z-z)**2>(2.205*centre.scale.x)**2)return otherSurface
    return Math.max(otherSurface,z< -5.42?two.tail(x,z):one.tail(x,z))
 }
 // Cast the paw umbra on the actual porcelain, not on the top plane
 // of the collision cylinder. This also lets it cross the lip of a slice.
 const active={value:0},points={value:Array.from({length:8},()=>new Vector3())}
 at.near=(x,y,z)=>{
    const centre=z<-5.42?other:dish
    return Math.abs(y-base-centre.position.y)<.052&&Math.hypot(x-centre.position.x,z-centre.position.z)<1.58*centre.scale.x
 }
 const tips={value:Array.from({length:18},()=>new Vector3())}
 const belly={value:new Vector4()},facing={value:new Vector3()}
 const surfaces=new Set()
 for(const o of dish.children)for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m?.isMeshStandardMaterial||m.transparent||surfaces.has(m))continue
   surfaces.add(m)
   const before=m.onBeforeCompile,key=m.customProgramCacheKey()
   m.customProgramCacheKey=()=>key+'-table-shade'
   m.onBeforeCompile=(sh,gpu)=>{
      before.call(m,sh,gpu)
      sh.uniforms.feet=points;sh.uniforms.dinnerShade=active
      sh.uniforms.toetips=tips;sh.uniforms.belly=belly;sh.uniforms.dishAxis=facing
      sh.fragmentShader='uniform vec3 feet[8],toetips[18],dishAxis;uniform vec4 belly;uniform float dinnerShade;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
        if(dinnerShade>.5){
           vec3 onPlate=cameraPosition-vec3(dot(viewMatrix[0].xyz,vViewPosition),dot(viewMatrix[1].xyz,vViewPosition),dot(viewMatrix[2].xyz,vViewPosition));
           // Evaluate the broad contact on the plate itself. A flat
           // billboard at rim height would pass through the toes.
           vec2 relative=onPlate.xz-belly.xz;
           float along=dot(relative,dishAxis.xy);
           float lateral=dot(relative,vec2(dishAxis.y,-dishAxis.x));
           float heightOff=max(0.,belly.y-onPlate.y-.022);
           float wid=.045+heightOff*.276;
           vec2 base=vec2(lateral/wid,(along+.014*(1.-dishAxis.z))/(wid+.036*(1.-dishAxis.z)));
           float contact=1.-(.38*exp(-dot(base,base)*.77)+.213*exp(-dot(base,base)*.384))*belly.w;
           for(int paw=0;paw<4;paw++){
              vec3 a=feet[paw*2],u=feet[paw*2+1]-a;
              vec3 place=a+clamp(dot(onPlate-a,u)/max(.000001,dot(u,u)),0.,1.)*u;
              vec3 ray=place-onPlate;
              float height=max(0.,ray.y-.003);
              float r=.0072+.48*height;
              float sq=(dot(ray.xz,ray.xz)+height*height)/(r*r);
              float umbra=exp(-sq*.822)*.524+exp(-sq*.229)*.261;
              contact*=1.-umbra*smoothstep(-.004,.003,ray.y)*(1.-smoothstep(.017,.052,height));
              // Separate the shadows below the four fine front fingers
              // and five hind toes where each bends over a slice.
              if(sq<5.33&&height<.019){
                 int first=paw*4+max(0,paw-2);
                 for(int j=0;j<5;j++){
                    if(j==4&&paw<2)break;
                    vec3 toe=toetips[first+j]-onPlate;
                    float h=max(0.,toe.y-.0008);
                    float R=.00284+h*.395;
                    float a=exp(-.815*(dot(toe.xz,toe.xz)+2.067*h*h)/(R*R));
                    contact*=1.-.593*a*smoothstep(-.002,.001,toe.y);
                 }
              }
           }
           outgoingLight*=vec3(contact,contact*.963+.037*contact*contact,contact*.981+.019*contact*contact);
        }
        #include <opaque_fragment>`)
   }
 }
 let pads=null,digits=null
 at.contacts=(hero,p)=>{
    const centre=p.z<-5.42?other:dish
    active.value=Number(Math.abs(p.y-base-centre.position.y)<.16&&Math.hypot(p.x-centre.position.x,p.z-centre.position.z)<.46)
    if(!active.value)return
    const yaw=hero.root.rotation.y
    belly.value.set(p.x,p.y,p.z,1-Math.min(1,Math.abs(p.y-base-centre.position.y)*4.37))
    facing.value.set(-Math.sin(yaw),-Math.cos(yaw),hero.standing)
    if(!pads){
       pads=['FrontPawL','FrontPawR','BackPawL','BackPawR'].map(name=>hero.root.getObjectByName(name))
       digits=pads.flatMap(p=>p.children.filter(o=>o.userData.span))
    }
    for(const [i,d] of digits.entries())d.children[0].localToWorld(tips.value[i].set(0,-.017,-d.userData.span*.345))
    for(const [i,pad] of pads.entries()){
      const p=points.value[2*i],q=points.value[2*i+1]
      pad.localToWorld(p.set(0,0,-.013))
      pad.localToWorld(q.set(0,.001,i<2?-.098:-.154))
    }
    return (x,z)=>Math.hypot(x-centre.position.x,z-centre.position.z)<1.925*centre.scale.x
 }
 at.counter=(z)=>base+(z<-5.42?other:dish).position.y-.0004
 return at
}
