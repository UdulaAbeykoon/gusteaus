import * as T from 'three'
import {base} from '../house/layout.js'
import {ease} from '../../run.js'
import {bubbleCentre} from './basin.js'
const {cos,sin,sqrt,min,max,abs}=Math
const V=(x,y,z)=>new T.Vector3(x,y,z)
function film(m){
 const mat=new T.MeshStandardMaterial({transparent:true,roughness:.065,metalness:.874,envMapIntensity:2.15,
    color:0xc8e6ed,depthWrite:false})
 mat.customProgramCacheKey=()=>'soap-film'
 mat.onBeforeCompile=sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 toEye=normalize(cameraPosition-place-vec3(0.,16.14,0.));
       vec3 n=wN;
       float viewCos=clamp(dot(toEye,n),0.,1.);
       float edge=pow(1.-viewCos,2.714);
       // The water drains to the south pole of the film. Compute
       // optical path difference for three wavelengths in nanometres.
       float spin=serviceTime*1.771+place.x*1.761+place.y;
       vec3 p=vec3(n.x+.193*sin(3.*n.y+spin),n.y,n.z+.14*cos(3.7*n.y+spin));
       float eddy=.471*sin(4.57*p.x+spin+2.94*p.z)+.311*cos(5.14*p.z-1.31*spin)
                    +.132*sin(19.13*p.y+4.13*p.x+spin);
       float width=357.-198.*p.y+75.*eddy+23.*cos(12.8*p.x+2.39*sin(spin+6.1*p.y));
       float path=2.*1.333*width*sqrt(.437+.563*viewCos*viewCos);
       vec3 filmTint=.506-.483*cos(6.2831853*path/vec3(635.,526.,439.));
       vec3 ray=reflect(-toEye,n);
       vec2 window=vec2(abs(ray.x-.19),abs(ray.y-.431));
       float sky=(1.-smoothstep(.411,.46,window.x))*(1.-smoothstep(.479,.508,window.y))*
          smoothstep(-.01,.029,abs(ray.x-.19))*smoothstep(-.01,.027,abs(ray.y-.431))*smoothstep(.13,.33,-ray.z);
       vec3 strip=normalize(vec3(-.31,.692,.51));
       float lamp=smoothstep(.972,.993,dot(strip,ray));
       float sun=smoothstep(.992,.998,dot(normalize(vec3(.685,.613,-.38)),ray));
       float sheen=sky*.49+.669*lamp+sun;
       vec3 reflection=outgoingLight+vec3(.629,.81,1.18)*sky+vec3(1.783,1.593,1.171)*(lamp+sun);
       outgoingLight=reflection*(.36+.736*filmTint)+(.201+.314*edge)*filmTint+vec3(.08,.117,.134);
       diffuseColor.a=clamp(.071+.54*edge+.139*filmTint.g+.132*(1.-viewCos)+.694*sheen+
          .241*smoothstep(.489,1.49,max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))),.071,.937);
       #include <opaque_fragment>`)
 }
 return m.light(mat)
}
export function bubbles(parent,m){
 const root=new T.Group()
 root.name='Bulles de savon'
 root.visible=false;parent.add(root)
 const skin=film(m)
 const foam=m.light(new T.MeshStandardMaterial({color:0xe1f6ff,emissive:0x334052,roughness:.236,metalness:.067,
    opacity:.831,transparent:true,depthWrite:false,envMapIntensity:1.813}))
 const batch=(max,rings,mat,order)=>{
    const o=new T.InstancedMesh(new T.SphereGeometry(1,rings,rings*.641|0),mat,max)
    o.count=0;o.renderOrder=order;o.frustumCulled=false;root.add(o);return o
 }
 const spheres=batch(84,48,skin,13),froth=batch(511,10,foam,10),lace=batch(604,12,skin,11)
 const orb=new T.Object3D()
 const point=V(),release=new WeakMap()
 let head=null,hand=[]
 function bead(batch,x,y,z,r,fy=1,fz=1,a=0){
    if(r<.00012||batch.count>=batch.instanceMatrix.count)return
    orb.position.set(x,y,z);orb.scale.set(r,r*fy,r*fz);orb.rotation.z=a
    orb.updateMatrix();batch.setMatrixAt(batch.count++,orb.matrix)
 }
 function cluster(x,y,z,span,r,t,n){
    for(let i=0;i<n;i++){
       const a=i*2.399+t*.31
       const radius=span*sqrt((i+.52)/n)
       const lift=sqrt(max(0,span*span-radius*radius))
       const k=(.354+.581*abs(cos(i*41.148-1.211)))*r
       const X=x+radius*cos(a),Z=z+radius*sin(a),Y=y+lift*.471-.0015*sin(29*i+t*4)
       bead(froth,X,Y,Z,k,.858)
       if(i%3)bead(lace,X,Y+.21*k,Z,k*1.109)
       if(i%7===1)bead(lace,X+.17*k,Y+1.446*k,Z+.6*k,k*.687)
    }
 }
 const sorted=[]
 let lastBubble=null
 return (r,pip,cam)=>{
    const {suds:h,current}=r.interaction
    const c=current?.type==='lather'?current:null
    root.visible=r.room==='kitchen'&&!!(h.soap.size||c||h.bubbles.length)
    if(!root.visible){lastBubble=null;return}
    const t=r.clock
    if(!head){
       head=pip.root.getObjectByName('Head')
       hand=['FrontPawL','FrontPawR'].map(n=>pip.root.getObjectByName(n))
    }
    sorted.length=0;froth.count=lace.count=spheres.count=0
    for(const [sink,at] of h.soap){
       const fade=1-ease(1.776,8.61,t-at)
       const size=1-.397*(1-sink.k)
       for(let i=0;i<6;i++){
          const a=2.3994*i+.201*sin(1.17*t+i)
          cluster(sink.x+.059*cos(a)*size,base+.935,sink.spout+.063*sin(a)*size,.046*size*fade,.0093*fade,t+3*i,49)
       }
    }
    if(c?.clean){
       const lather=ease(.326,.663,c.t)
       for(let s of [-1,1]){
          const paw=hand[+(s>0)]
          paw.localToWorld(point.set(0,0,-.034))
          cluster(point.x,point.y,point.z,.011*lather,.0053*lather,t+2*s,24)
       }
       const k=(1-ease(1.921,5.634,c.t))*(1-c.burst)*lather
       head.localToWorld(point.set(.128,.211,-.143))
       cluster(point.x,point.y,point.z,.022*k,.0069*k,t,33)
       if(c.bubble>.00034){
          bubbleCentre(head,c.bubble,point)
          lastBubble={x:point.x,y:point.y,z:point.z,k:c.bubble,t}
          sorted.push({...lastBubble,age:c.blow,seed:34.11})
       }
    }
    for(const b of h.bubbles){
       if(lastBubble&&t-lastBubble.t<.139&&b.age<.139&&abs(b.k-lastBubble.k)<.018&&b.k>.021){
          // Use the final animated release point to ease onto the
          // simulation, even if the render skipped the last cocked pose.
          release.set(b,{x:lastBubble.x-b.x,y:lastBubble.y-b.y,z:lastBubble.z-b.z})
          lastBubble=null
       }
       if(b.pop>0){
          const f=b.pop/.205
          for(let i=0;i<18;i++){
             const a=2.399*i,rad=b.k*(.889+1.215*f)
             const r=(1-f)*min(.0041,.173*b.k)*(.779+.267*sin(i*41.461))
             const y=(i-8.5)/9,z=sqrt(1-y*y)
             bead(froth,b.x+cos(a)*rad*z,b.y+y*rad-.067*f*f,b.z+sin(a)*rad*z,r,1.329)
          }
          continue
       }
       const pivot=release.get(b)
       const w=pivot?1-ease(.0,.231,b.age):0
       const v=w?{...b,x:b.x+w*pivot.x,y:b.y+w*pivot.y,z:b.z+w*pivot.z}:{...b}
       sorted.push(v)
    }
    for(const b of sorted)b.depth=cam.position.distanceToSquared(b)
    sorted.sort((a,b)=>b.depth-a.depth)
    for(const b of sorted){
       const flutter=.026+.044*(1-ease(.07,.573,b.age))
       const pinch=flutter*sin(b.age*13.46+b.seed)
       bead(spheres,b.x,b.y,b.z,b.k,1+pinch,1-pinch,.273*sin(4*t+b.seed))
    }
    for(const group of [spheres,froth,lace]){
       group.visible=group.count>0
       if(group.visible)group.instanceMatrix.needsUpdate=true
    }
 }
}
