import {refreshNormals} from './smoothing.js'
import * as T from 'three'
import {random} from '../map.js'
import {texture} from '../materials.js'

// Pin axis and sugar-short pastry share the same coordinates. Integrating
// the displaced height over the projected area of each triangle gives the
// amount that has to swell on the two sides of the pin.
export function puffSheet(radius,depth){
 const n=128,N=50,base=[],uv=[],triangles=[],colour=[],rng=random(468141)
 function add(x,y,z,t){
    base.push(x,y,z)
    uv.push(.5+x*2.985,.5+z*3.18)
    const m=(.921+.079*rng())*t
    colour.push(m,m*(.97+.03*t),m*(.916+.084*t))
 }
 function noise(x,z){
    return .00063*Math.sin(17*x+32*z)+.000387*Math.cos(77*x-58*z)+.000193*Math.sin(144*x+z*192)
 }
 const natural=depth+.00462
 add(0,natural+noise(0,0),0,1)
 function ring(j,t,level,shade){
    for(let i=0;i<n;i++){
       const a=i/n*Math.PI*2
       const r=t*(1+.029*Math.cos(a*5)+.016*Math.cos(a*9)+.008*Math.sin(a*17)+.0036*Math.cos(27*a))
       const x=.147*r*Math.cos(a),z=.134*r*Math.sin(a)
       const h=Math.max(.0001,natural*level+noise(x,z)*(1-.26*t)*level+.000092*(rng()-.5))
       add(x,h,z,shade)
       const a0=1+j*n+i,b0=1+j*n+(i+1)%n
       if(j===0)triangles.push(0,b0,a0)
       else triangles.push(a0-n,b0-n,a0,b0-n,b0,a0)
    }
 }
 for(let j=0;j<N;j++)ring(j,.938*(j+1)/N,1-.034*((j+1)/N)**6,1)
 const edge=[[.956,.946,.98],[.971,.883,.958],[.986,.768,.884],[.995,.622,.848],[1,.414,.826],[.999,.204,.74],[.991,.079,.59],[.978,.014,.43],[.947,0,.33]]
 edge.forEach(([r,h,c],i)=>ring(N+i,r,h,c))
 const geometry=new T.BufferGeometry()
 const p=new T.Float32BufferAttribute(base,3)
 p.setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('position',p)
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colour,3))
 geometry.setIndex(triangles)
 const A=new Float64Array(p.count),rise=new Float32Array(A.length)
 const ref=p.array.slice(),xyz=p.array
 let volume=0
 for(let i=0;i<triangles.length;i+=3){
    const a=triangles[i],b=triangles[i+1],c=triangles[i+2]
    const x=ref[3*a],z=ref[3*a+2]
    const area=((ref[3*b+2]-z)*(ref[3*c]-x)-(ref[3*c+2]-z)*(ref[3*b]-x))/6
    A[a]+=area;A[b]+=area;A[c]+=area
 }
 for(let j=0;j<A.length;j++)volume+=A[j]*ref[j*3+1]
 const radius2=radius*radius
 function press(Z,yaw){
    const c=Math.cos(yaw),s=Math.sin(yaw)
    let displacement=0,spare=0
    for(let j=0,k=0;j<A.length;j++,k+=3){
       const q=Math.abs(ref[k]*s+(ref[k+2]-Z)*c)
       let y=ref[k+1],load=0
       if(q<.078){
          let free=1
          if(q<.026){
             const h=depth+radius-Math.sqrt(radius2-q*q)-.000047
             const gap=h-y,fold=Math.max(0,.0014-Math.abs(gap))
             const compressed=Math.min(h,y)-fold*fold/.0056
             displacement+=A[j]*(y-compressed)
             y=compressed
             free=Math.min(1,Math.max(0,(gap-.0002)/.004))
          }
          // A compact smooth shoulder on either side of the contact patch.
          const u=(q-.031)/.048
          load=free*(1-u*u)**3*Math.min(1,y/.019)
          spare+=A[j]*load
       }
       xyz[k+1]=y;rise[j]=load
    }
    const factor=displacement/spare
    for(let j=0;j<A.length;j++)xyz[3*j+1]+=rise[j]*factor
    p.needsUpdate=true
    refreshNormals(geometry)
 }
 press(0,0)
 geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.011,0),.169)
 return {geometry,press,volume,A}
}
export function pastryCloth(parent,m,pastry,y){
 const sheet=puffSheet(pastry.radius,pastry.depth)
 const map=texture(768,768,(ctx,w,h)=>{
    const rng=random(453)
    ctx.fillStyle='#f6dbab';ctx.fillRect(0,0,w,h)
    for(let j=0;j<19140;j++){
       const r=j<434?4+32*rng()**2:.3+1.642*rng()**4
       const x=w*rng(),z=h*rng()
       ctx.fillStyle=j<434?(j%2?'#fff6d921':'#dca5650d'):rng()<.68?'#fff5d8c1':'#a3612739'
       ctx.beginPath();ctx.ellipse(x,z,r*(1+.35*rng()),r*.772,rng()*.77,0,Math.PI*2);ctx.fill()
    }
    for(let i=0;i<450;i++){
       const x=w*rng(),z=h*rng()
       for(let j=0;j<39;j++){
          const a=rng()*6.28,r=17*rng()**1.84
          ctx.fillStyle='#fffae5ac';ctx.fillRect(x+Math.cos(a)*r,z+Math.sin(a)*r,.6+rng(),.7+rng())
       }
    }
 })
 const mat=m.light(new T.MeshStandardMaterial({map,vertexColors:true,roughness:.728,bumpMap:map,bumpScale:.00267}),'pate')
 const dough=new T.Mesh(sheet.geometry,mat)
 dough.position.set(pastry.x,y,pastry.z)
 dough.name='Pâte feuilletée'
 dough.castShadow=dough.receiveShadow=true
 parent.add(dough)
 return sheet.press
}

// Dust lies in the timber pores, with a clear swipe where the pastry
// has been turned. The larger grains on top are individual pieces.
export function dustBoard(m){
 const rng=random(308481)
 const flour=texture(1024,640,(c,w,h)=>{
    const ring=c.createRadialGradient(w*.5,h*.5,113,w*.5,h*.5,372)
    ring.addColorStop(0,'#faf0e361');ring.addColorStop(.27,'#e6e2c648')
    ring.addColorStop(.61,'#eee8cb1f');ring.addColorStop(1,'#fff1d900')
    c.fillStyle=ring;c.fillRect(0,0,w,h)
    for(let i=0;i<589;i++){
      const a=rng()*6.283,r=137+142*rng()
      const x=w*.5+1.29*r*Math.cos(a),z=h*.5+.914*r*Math.sin(a)
      c.fillStyle=i%2?'#fffcee47':'#fff8d796'
      for(let j=0;j<92;j++){
         const v=a+rng()*6.283,u=rng()**1.73*86
         const q=.516+1.017*rng()**3
         c.fillRect(x+Math.sin(v)*u,z+Math.cos(v)*u,q,q)
      }
    }
    c.globalCompositeOperation='destination-out'
    for(let i=0;i<3;i++){
       c.strokeStyle='#fff9';c.lineWidth=17+i*5
       c.beginPath();c.arc(w*.37,-105,399+38*i,.641,1.113);c.stroke()
    }
 },true)
 const wood=m.wood.clone()
 wood.customProgramCacheKey=()=>'floured-board'
 wood.onBeforeCompile=sh=>{
    sh.uniforms.flour={value:flour}
    sh.fragmentShader='uniform sampler2D flour;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
       #include <map_fragment>
       vec4 dust=texture2D(flour,vMapUv);
       diffuseColor.rgb=mix(diffuseColor.rgb,dust.rgb,dust.a*.81);
    `)
 }
 return m.light(wood,'pate')
}
