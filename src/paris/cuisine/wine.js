import {refreshNormals} from '../house/smoothing.js'
import * as T from 'three'
import {ease} from '../../run.js'
import {grid} from '../house/grid.js'
import {extent,rays,poolSize,atSpill} from './residue.js'
import {lip} from './decant.js'
const {PI,cos,sin,hypot,min,max,sqrt,abs,atan2}=Math
const glass=new T.Object3D(),up=new T.Vector3(0,1,0)
const glazes={
 wine:[0x6b091c,0x580616],oil:[0xdda32e,0xb27c1f],
 cream:[0xffe7bc,0xf3d5a3],sauce:[0xb82e15,0xa3230c]
}
function rippled(m){
 const hits=Array.from({length:4},()=>new T.Vector4(0,0,0,0))
 const surface=new T.MeshStandardMaterial({roughness:.084,metalness:.061,envMapIntensity:1.294})
 surface.customProgramCacheKey=()=>'cellar-meniscus'
 surface.onBeforeCompile=sh=>{
    sh.uniforms.landing={value:hits}
    sh.vertexShader='varying float radial;\n'+sh.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\n radial=uv.y;')
    sh.fragmentShader='uniform vec4 landing[4]; varying float radial;\n'+sh.fragmentShader
    sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`
       #include <normal_fragment_maps>
       vec2 slopes=vec2(.0059,.0048)*cos(place.xz*117.+32.*place.zx);
       for(int i=0;i<4;i++){
          vec4 drip=landing[i];
          vec2 delta=place.xz-drip.xy;
          float dst=length(delta);
          float phase=drip.z-3.91*dst;
          float envelope=smoothstep(-.052,.016,phase)*(1.-smoothstep(.042,.297,phase));
          float weight=drip.w*envelope*(1.-smoothstep(.014,.121,dst));
          slopes+=.203*weight*cos(48.*phase)*delta/max(.0014,dst);
       }
       wN=normalize(wN+vec3(slopes.x,0.,slopes.y));
       normal=normalize(mat3(viewMatrix)*wN);
       float rim=smoothstep(.052,.961,radial);
       diffuseColor.rgb*=mix(.731+1.161*rim,.976+.124*rim,smoothstep(.17,.22,roughness));
    `)
    sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
       // Warm reflections at grazing angles and a thin translucent rim.
       vec3 Vcellar=normalize(cameraPosition-place-vec3(0.,16.14,0.));
       vec3 dirCellar=reflect(-Vcellar,wN);
       float cellKey=smoothstep(.942,.998,dot(dirCellar,normalize(vec3(-.27,.87,.56))));
       float veil=pow(1.-clamp(dot(wN,Vcellar),.0,1.),3.);
       outgoingLight+=vec3(1.,.798,.597)*(.129*veil+.389*cellKey)*(1.-.73*smoothstep(.17,.22,roughness))+diffuseColor.rgb*(.033+.063*rim);
       #include <opaque_fragment>`)
 }
 m.light(surface)
 return {surface,hits}
}
// A smoothly transported circular section follows the fluid samples.
// At the end of a glug the section necks down and separates into drops.
function ribbon(root,glaze){
 const n=11,maxSamples=144
 const geo=new T.BufferGeometry()
 const attr=()=>new T.BufferAttribute(new Float32Array(n*maxSamples*3),3).setUsage(T.DynamicDrawUsage)
 const pos=attr(),normal=attr()
 const index=new T.BufferAttribute(new Uint16Array(n*(maxSamples-1)*6),1).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos);geo.setAttribute('normal',normal);geo.setIndex(index)
 const mesh=new T.Mesh(geo,glaze)
 mesh.frustumCulled=false;mesh.receiveShadow=true
 root.add(mesh)
 const a=new T.Vector3(),b=new T.Vector3(),dir=new T.Vector3(),pt=new T.Vector3(),rad=new T.Vector3()
 const cx=[],cy=[]
 for(let j=0;j<n;j++){cx.push(cos(2*PI*j/n));cy.push(sin(2*PI*j/n))}
 const same=(p,q)=>p&&q&&q.idx===p.idx+1&&hypot(p.x-q.x,p.y-q.y,p.z-q.z)<.043
 return (item,d,now,drop)=>{
    const {stream:f}=item
    mesh.visible=false
    if(!f||!f.drops.length)return
    let k=0,l=0
    const end=f.drops.at(-1)
    const fresh=now-end.at<.024&&f.launched===end.idx+1
    const tip=fresh?Object.assign(lip(item,d),{r:end.r*1.014,idx:end.idx+1}):null
    const trace=f.drops.map(p=>({...p}))
    if(tip){
       if(!f.rim){
          tip.y-=.0026
          const axis=item.body.quaternion.vmult(up)
          tip.x-=.006*axis.x;tip.z-=.006*axis.z;tip.y-=.006*axis.y
       }
       trace.push(tip)
    }
    // Surface tension softens corners in the column after the bottle
    // ricochets. Neither endpoint nor separated packets are displaced.
    for(let k=0;k<6;k++){
       for(let j=1;j<trace.length-1;j++){
          const i=k%2?trace.length-1-j:j
          const p=trace[i],u=trace[i-1],v=trace[i+1]
          if(!same(u,p)||!same(p,v))continue
          p.x+=.342*(u.x+v.x-2*p.x)
          p.y+=.342*(u.y+v.y-2*p.y)
          p.z+=.342*(u.z+v.z-2*p.z)
       }
    }
    for(let i=0;i<trace.length&&i<maxSamples;i++){
       const p=trace[i]
       const older=trace[i-1],newer=trace[i+1]
       const first=!same(older,p),last=!same(p,newer)
       if(first&&last){drop(p.x,p.y,p.z,p.r,.966,1.327);continue}
       dir.subVectors(last?p:newer,first?p:older)
       if(dir.lengthSq()<1e-12)dir.set(0,1,0)
       dir.normalize()
       if(first)a.set(0,1,0)
       if(Math.abs(dir.dot(a))>.997)a.set(1,0,0)
       if(Math.abs(dir.dot(a))>.997)a.set(0,0,1)
       b.crossVectors(dir,a).normalize()
       a.crossVectors(b,dir).normalize()
       const r=p.r*(1-.359*ease(.023,.153,now-(p.at??now)))
       pt.copy(p)
       if((first||last)&&p!==tip)drop(p.x,p.y,p.z,r*1.077,1,1.161)
       for(let j=0;j<n;j++){
          rad.copy(a).multiplyScalar(cx[j]).addScaledVector(b,cy[j])
          const v=k+j,w=k+(j+1)%n
          pos.setXYZ(v,pt.x+rad.x*r,pt.y+rad.y*r,pt.z+rad.z*r)
          normal.setXYZ(v,rad.x,rad.y,rad.z)
          if(!first){
             index.setXYZ(l,v-n,w-n,v);index.setXYZ(l+3,v,w-n,w)
             l+=6
          }
       }
       k+=n
    }
    if(!l)return
    geo.setDrawRange(0,l)
    pos.needsUpdate=normal.needsUpdate=index.needsUpdate=true
    mesh.visible=true
 }
}

const beadGeometry=new T.SphereGeometry(1,12,9)
export function liquidPatch(scene,m){
 const root=new T.Group();root.name='Vin renversé'
 const glaze=m.light(new T.MeshStandardMaterial({roughness:.119,metalness:.084,envMapIntensity:1.203}))
 const {surface,hits}=rippled(m)
 const rows=11,spill=grid(rays,rows,(a,v)=>[0,0,0])
 const pool=new T.Mesh(spill,surface);pool.receiveShadow=true;pool.frustumCulled=false
 const beads=new T.InstancedMesh(beadGeometry,glaze,232)
 beads.count=0;beads.frustumCulled=false;beads.receiveShadow=true
 let k=0,quiet=null
 function drop(x,y,z,r,w,h,a=0){
    if(k>=232)return
    glass.position.set(x,y,z)
    glass.scale.set(w*r,h*r,r)
    glass.rotation.y=a
    glass.updateMatrix()
    beads.setMatrixAt(k++,glass.matrix)
 }
 const stream=ribbon(root,glaze)
 root.add(pool,beads);scene.add(root)
 const {position:pos,uv}=spill.attributes
 function spread(s,others){
    const c=cos(s.a),h=sin(s.a)
    for(let i=0;i<=rays;i++){
       const a=i*2*PI/rays
       const reach=extent(s,a)
       const x=.654*cos(a)*reach,z=(sin(a)<0?.601:1.346)*sin(a)*reach
       for(let j=0;j<=rows;j++){
          const v=j/rows,rad=1-(1-v)**1.74
          const k=(rays+1)*j+i
          let dry=1
          if(v>.354&&others.length){
             const px=s.x+(x*c+z*h)*rad,pz=s.z+(z*c-x*h)*rad
             for(const o of others){
                const dx=px-o.x,dz=pz-o.z
                const u=(dx*o.c-dz*o.h)/.654
                const a=dx*o.h+dz*o.c,l=a/(a<0?.601:1.346)
                const distance=hypot(u,l)-extent(o,atan2(l,u))
                dry=min(dry,ease(-.007,.011,distance))
             }
          }
          const ridge=.00038*sin(PI*ease(.791,.998,rad))
          const depth=.00131+dry*(ridge-.00128*ease(.966,1,rad))
          uv.setY(k,dry*ease(.64,.972,rad))
          pos.setXYZ(k,x*rad,depth,z*rad)
       }
    }
    refreshNormals(spill)
    const n=spill.attributes.normal
    for(let j=0;j<=rows;j++){
       const left=j*(rays+1),right=left+rays
       const x=n.getX(left)+n.getX(right),y=n.getY(left)+n.getY(right),z=n.getZ(left)+n.getZ(right)
       const length=hypot(x,y,z)||1
       n.setXYZ(left,x/length,y/length,z/length);n.setXYZ(right,x/length,y/length,z/length)
    }
    for(let i=0;i<=rays;i++)n.setXYZ(i,0,1,0)
    pos.needsUpdate=uv.needsUpdate=n.needsUpdate=true
 }
 return {root,update(item,d,now){
    const s=item.spill,t=now-s.at
    root.visible=true
    if(quiet===s&&s.peers===d.puddles.length)return
    const {w}=poolSize(item,d,now)
    const others=[]
    let stable=true
    for(const other of d.puddles){
       const a=other.spill
       if(a===s||a.liquid!==s.liquid||abs(a.y-s.y)>.001||hypot(s.x-a.x,s.z-a.z)>.451)continue
       if(now-a.at<2.111)stable=false
       poolSize(other,d,now)
       if(a.w){
          a.c=cos(a.a);a.h=sin(a.a)
          others.push(a)
       }
    }
    quiet=null
    pool.frustumCulled=beads.frustumCulled=false
    pool.visible=w>.0004
    const [column,puddle]=glazes[s.liquid]
    const thick=s.liquid==='cream'||s.liquid==='sauce'
    glaze.color.setHex(column)
    glaze.roughness=thick?.213:.119
    surface.color.setHex(puddle)
    surface.roughness=thick?.259:.084
    surface.metalness=thick?.009:.061
    surface.envMapIntensity=thick?.784:1.294
    if(pool.visible){
       pool.position.set(s.x,s.y+.00043+.000048*cos(7*s.a),s.z)
       pool.rotation.y=s.a
       spread(s,others)
    }
    for(let i=0;i<hits.length;i++){
       const p=s.hits[i]
       if(p)hits[i].set(p.x,p.z,(now-p.at)*(thick?1.29:1),p.strength*(thick?.379:1))
       else hits[i].set(0,0,0,0)
    }
    k=0
    stream(item,d,now,drop)
    for(const b of s.beads){
       const age=max(0,now-b.at)
       const t=min(b.life,age),free=age<b.life
       const x=b.x+b.vx*t,z=b.z+b.vz*t
       const y=free?s.y+t*(b.vy-4.905*t):b.height
       if(!free&&(atSpill(x,y,z,s,.0021)||others.some(o=>atSpill(x,y,z,o,.0021))))continue
       const squash=ease(b.life-.004,b.life+.034,age)
       const h=1-.673*squash,w=1+.59*squash
       drop(x,y+.00041+h*b.r,z,b.r,w,h,Math.atan2(-b.vz,b.vx))
    }
    beads.count=k;beads.instanceMatrix.needsUpdate=true
    if(stable&&(item.secondary||item.stream.ended)&&now>s.until+.75&&t>1.97){
       quiet=s;s.peers=d.puddles.length
       spill.computeBoundingSphere();beads.computeBoundingSphere()
       pool.frustumCulled=beads.frustumCulled=true
    }
 }}
}

