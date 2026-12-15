import {Vector3,BufferGeometry,BufferAttribute,Color,DynamicDrawUsage,MeshStandardMaterial,Mesh,DoubleSide} from 'three'
import {ease,clamp,mix} from '../../run.js'
import {base} from '../house/layout.js'
import {maple,warmer,chives} from '../house/mise.js'
import {cordRadius} from '../trapeze.js'

const {cos,sin,sqrt,abs,hypot,max,min,exp,PI}=Math
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const top=base+warmer.h+maple.h
const flat=V(0,1,0)
const start=V(chives.x-.192,top+.039,chives.z+.084)
const palette=[0x8db734,0x70892b,0xb0be42,0x41631e,0xb5ce63,0x5f9a29]
const core=new Color(0xd6eb94)
const tau=PI*2
// Cut tubes darken inside and the translucent ends curl outward.
// The two pieces of the longest blade meet at a shared break point.
export function bunchOfChives(scene,m){
 const g=new BufferGeometry(),index=[],color=[],rows=[]
 function stem(key,steps,around,shaft,phase,ring,radius){
    const base=color.length/3
    const green=new Color(palette[key%palette.length])
    for(let i=0;i<=steps+4;i++){
       const inner=i<2||i>steps+2
       const t=clamp((i-2)/steps)
       const pale=key===0?.172*t:key===1?.144+.363*t:.056+.382*ease(.581,.756,t)
       const shade=green.clone().lerp(core,inner?.64:pale)
       const k=i===0||i===steps+4?.29:inner?.974:1
       const line=[]
       for(let j=0;j<around;j++){
          const a=tau*j/around
          const stripe=k*(.761+.239*(.5+.5*cos(a*4.72+key*128.4)))
          color.push(shade.r*stripe,shade.g*stripe,shade.b*stripe)
          if(i){
             const last=base+(i-1)*around,j2=(j+1)%around
             const v=last+j,w=last+j2
             index.push(v,w,v+around,w,w+around,v+around)
          }
          line.push({ca:cos(a),sa:sin(a)})
       }
       rows.push({key,base:base+i*around,t,depth:i===0?.00187:i===steps+4?-.00187:0,
         size:radius*(inner?.696:1),phase,ring,shaft,line})
    }
 }
 stem(0,32,12,.06,0,0,cordRadius)
 stem(1,39,12,.083,0,0,cordRadius)
 for(let j=0;j<18;j++){
    const r=j<6?.00611:.01182
    const phase=tau*(j<6?j/6:(j+.5)/12)
    stem(2+j,24,7,.073+.029*sin(2.39*j+.21),phase,r,.00285)
 }
 const attr=()=>new BufferAttribute(new Float32Array(color.length),3).setUsage(DynamicDrawUsage)
 const p=attr(),n=attr()
 g.setAttribute('position',p);g.setAttribute('normal',n)
 g.setAttribute('color',new BufferAttribute(new Float32Array(color),3))
 g.setIndex(index)
 const mat=m.light(new MeshStandardMaterial({vertexColors:true,roughness:.387,side:DoubleSide}),'actor')
 const bunch=new Mesh(g,mat)
 bunch.name='Ciboulette fraîche'
 bunch.visible=false;bunch.frustumCulled=false
 bunch.receiveShadow=bunch.castShadow=true
 scene.add(bunch)
 const x=V(),y=V(),q=V(),u=V(),dir=V(),edge=V(),point=V(),line=V(),palm=V(),gap=V(),onset=V(),bend=V()
 const seed=V(.823,0,-.439).normalize()
 return (r,pulling)=>{
    const b=r.interaction?.balance
    bunch.visible=b?.kind==='chives'&&b.age>.088&&b.won<1.361&&b.release<.371
    if(!bunch.visible)return
    const {age,won:w,release,thrust,pull,across,motion:m}=b
    const {direction}=m
    const hand=m.recoil?m.hand.clone().add(V(-.069,.231,.048).multiplyScalar(m.recoil)):m.hand
    const open=ease(.093,.391,age)*(1-ease(1.11,1.347,w))*(1-ease(.07,.357,release))
    // Leave the short ends in the bundle until the hand clears the board.
    const into=ease(.192,.743,age)*(1-ease(0,.349,release))
    palm.copy(start).lerp(pulling?.centre||m.centre,into)
    dir.copy(seed).lerp(pulling?.direction||direction,into).normalize()
    if(!release&&pulling){
       b.clasp=pulling.centre;b.line=pulling.direction
    }else if(release&&b.clasp){
       palm.copy(b.clasp).lerp(hand,ease(0,.397,release))
       dir.copy(b.line)
    }
    const span=gap.subVectors(hand,palm).length()
    const slack=.019*(1-.841*thrust)+.009*(1-pull)+max(0,.197-span)*.37
    const rupture=ease(.001,.23,w)
    const eat=(1-.42*ease(.707,.812,w))*(1-.51*ease(.946,1.032,w))*(1-ease(1.051,1.154,w))
    const curl=.012*sin(r.clock*9)*m.strain*across
    const length=min(.062,.3*span)
    edge.copy(palm).addScaledVector(dir,length)
    line.copy(direction)
    onset.copy(edge).lerp(point.copy(hand).addScaledVector(line,-.136),rupture)
    bend.copy(flat).multiplyScalar(-slack*ease(.211,.812,age)+.046*sin(w*31.1)*exp(-w*4.529))
    bend.z+=curl
    for(const row of rows){
       const {key,base,t,depth,size,phase,ring,shaft}=row
       let width=open
       if(key===0){
          // A straight portion at both paws takes the finger pressure.
          u.copy(dir)
          const s=mix(-.036,length,t)
          const kink=min(0,(s+.021)/.015)
          q.copy(palm).addScaledVector(dir,s*eat)
          q.y-=.004*kink*kink*eat
          width*=eat*ease(.033,.097,span)
       }else if(key===1){
          // A short straight section spans the thumb, a longer free
          // section bows between the two sockets as the pull eases.
          const a=min(1,t*1.79)
          const slackEnd=point.copy(hand).addScaledVector(line,-min(.048,.465*span))
          const arc=sin(a*PI)**2
          if(a<1){
             q.lerpVectors(onset,slackEnd,a).addScaledVector(bend,arc)
             u.subVectors(slackEnd,onset).addScaledVector(bend,PI*sin(a*2*PI))
             if(u.lengthSq()<1e-6)u.copy(line)
             u.normalize()
          }else{
             q.copy(slackEnd).lerp(point.copy(hand).addScaledVector(line,shaft),(1.79*t-1)/.79)
             u.copy(line)
          }
       }else{
          const lead=-.054-.031*(.5+.5*sin(key*76.233))
          const s=mix(lead,shaft,t)
          const free=ease(.041,.102,abs(s))
          u.copy(line)
          x.crossVectors(line,flat).normalize();y.crossVectors(line,x)
          q.copy(hand).addScaledVector(line,s)
          const a=phase+.156*s
          const radius=ring*(1+free*(.274+.747*sin(key*1.411)))
          q.addScaledVector(x,radius*cos(a)).addScaledVector(y,radius*sin(a))
          q.y-=.009*free
          q.y=max(top+.003,q.y)
       }
       x.crossVectors(u,flat).normalize();y.crossVectors(u,x)
       q.addScaledVector(u,depth*width)
       let k=base
       for(const {ca,sa} of row.line){
          const nx=ca*x.x+sa*y.x,ny=ca*x.y+sa*y.y,nz=ca*x.z+sa*y.z
          const R=size*width
          n.setXYZ(k,nx,ny,nz)
          p.setXYZ(k,q.x+R*nx,q.y+R*ny,q.z+R*nz);k++
       }
    }
    p.needsUpdate=n.needsUpdate=true
 }
}
