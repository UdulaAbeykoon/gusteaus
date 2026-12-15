import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {grid} from '../house/grid.js'
import {ease} from '../../run.js'

// Garnishes follow the colour, stock name and tasting notes of the
// eight open pots. The lidded pots repeat the six house specials.
const menu=[
 // Slices, crème fraîche, leaf colour, onion, leaf width, carrot, leek, pepper
 [[3,3,5,3,3],.98,0x517523,.68,.69,0xf98414,0xa9ac34,0xffc56c],
 [[1,1,5],.16,0x558e28,.34,1.38,0xe65716,0x6e9d25,0xc13011],
 [[3,5,2,3],.03,0x6a7021,.91,.53,0xd96324,0x8d962a,0x973e1a],
 [[5,5,3],.67,0x708b32,1.56,.61,0xdf841a,0xa49a28,0xac4925],
 [[0,5,0,0],.88,0x678928,.64,1.22,0xdfaa31,0x859927,0xc04113],
 [[4,3],.81,0x698127,.46,.58,0xf59818,0x97a331,0xe6671a],
 [[1,5],.24,0x69932d,.43,.94,0xf96c18,0x918a33,0xd9391c],
 [[3],.49,0x5c8427,.58,.62,0xeb9526,0x96aa42,0xf4601e]
]
export const potager=i=>{
 const [cuts,cream,sorrel,onion,width,a,b,c]=menu[i<8?i:[1,6,5,4,1,6][i%6]]
 return {cuts,cream,sorrel,onion,width,vegetables:[a,0xffde9a,b,c,0xf4cc72,a,c,0xedaf59]}
}

const {sin,cos,sqrt,PI,abs}=Math
// A slight central crease, scalloped edges and veins visible from
// both sides when the rat is looking up through the liquid.
function leaves(){
 const colors=[]
 const g=grid(8,14,(u,v)=>{
    const s=u*2-1,x=s*(.78+.056*cos(8*v*PI))*Math.max(.044,sin(v*PI))**.71
    const z=1-2*v
    const y=.217*abs(x)+.038*sin(13*v+3*s)+.082*sin(6*v+x)+.057*x*z
    const value=.718+.191*v+.107*cos(23*v)+.098*sin(13*x)
    const vein=.41*(1-ease(0,.218,abs(x)))
    colors.push(value+vein,value+.793*vein,value)
    return [x,y,z]
 })
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return g
}
function onion(){
 // A sliced leek with a tapered end and a second, paler inner skin.
 const colors=[]
 const g=grid(9,34,(u,v)=>{
    const a=2*PI*u,b=v*5.46
    const r=1+.069*cos(3.816*b)-.119*v+.122*sin(a)*(.637+.491*sin(PI*v))
    const h=.123*cos(a)+.188*sin(b+.76)+.082*sin(b*2.451)
    colors.push(.752+.172*sin(a),.876+.117*sin(a),.673+.181*sin(a))
    return [r*cos(b),h,r*sin(b)]
 })
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return g
}
export function garnishShapes(m){
 const veg=m.light(new T.MeshStandardMaterial({roughness:.367,metalness:.018,envMapIntensity:1.219,
    vertexColors:true,side:T.DoubleSide}),'actor')
 const dice=new RoundedBoxGeometry(1.72,1.71,1.62,1,.412)
 const p=dice.attributes.position
 const value=[]
 for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const k=.794+.182*y+.044*cos(5*x*y+3*z)
    p.setXYZ(i,x+.127*y*z,y+.116*cos(3*z+x),z+.091*y*x)
    value.push(k,k,k)
 }
 dice.setAttribute('color',new T.Float32BufferAttribute(value,3))
 return {chunk:dice,leaf:leaves(),ring:onion(),veg}
}

// A burst starts with an expanding cap and leaves a flattening ring
// and a bead of soup. All positions are in the vessel's local space.
// The two meshes share the same lifespan and sample the simulated wave.
const hue=new T.Color(),pale=new T.Color(0xfbd289)
export function simmerBubbles(root,site,shape,inst,stamp,field){
 const n=site.radius>.196?56:site.radius>.15?43:29
 const cap=inst(root,'Frémissement',shape.bubble,shape.gloss,n*2)
 const rings=inst(root,'Ondelettes',shape.beading,shape.gloss,n)
 // Allocate the colour attributes before shader warmup. Waiting for the
 // first close-up would compile another shader as the cook approaches.
 cap.setColorAt(0,pale)
 rings.setColorAt(0,pale)
 const R=site.radius,speed=site.resting?.486:1
 const seeds=Array.from({length:n},(_,i)=>{
    const k=site.i*41.23+i
    const r=.135+.715*sqrt(i/n)
    const size=(.0036+.0093*(.5+.5*sin(91.267*k))**3)*Math.min(1,R*6.42)
    return {size,r,b:k*2.39996,rate:(.894+.428*cos(k*5.29))*speed,delay:k*.3127}
 })
 let old=-1
 return (q,time,polar,color,close)=>{
    const warmth=q.fire?.warmth??1
    cap.visible=rings.visible=close&&warmth>.021
    if(!cap.visible)return
    const intensity=Math.sqrt(warmth)
    const current=color.getHex()
    if(old!==current){
       old=current
       for(let i=0;i<n;i++){
          hue.copy(color).lerp(pale,.084+.048*cos(i*5.291))
          cap.setColorAt(i,hue)
          cap.setColorAt(i+n,hue)
          rings.setColorAt(i,hue)
       }
       cap.instanceColor.needsUpdate=rings.instanceColor.needsUpdate=true
    }
    let caps=0,pops=0
    for(const {size:s,r,b,rate,delay} of seeds){
       const u=(time+(q.fire?.bias||0))*rate+delay
       const f=u-Math.floor(u)
       if(f<.019||f>.939)continue
       const a=b+q.turn*(1.21-.38*r)+.041*sin(time*2.631+b)+.131*sin(Math.floor(u)*b)
       const [x,y,z]=polar(r+.026*cos(2.47*time+b),a)
       const w=s*intensity*(.283+.852*ease(.018,.561,f))*(1-.184*q.activity)
       const h=w*(.872+.073*cos(14*f+b))*ease(.011,.294,f)*(1-ease(.539,.614,f))
       if(h>.00024){
          field.stamp(x,z,w*1.389,.593)
          stamp(cap,caps++,x,y-.141*h,z,w,h,w)
       }
       if(f<.557)continue
       const age=(f-.557)/.382
       const rad=w*(.731+1.468*sqrt(age))
       const k=.461*ease(.0,.071,age)*(1-ease(.093,.911,age))
       if(k>.006&&Math.hypot(x,z)+rad<R*.932)stamp(rings,pops++,x,y-.00024,z,rad,k*w,rad)
       if(s>.006&&age<.274){
          const dt=.38*age
          const high=.004+dt*(.386-4.905*dt)
          const bead=.213*w
          stamp(cap,caps++,x+.052*dt*sin(b),y+high,z+.091*dt*cos(b),bead,bead*1.113,bead)
       }
    }
    cap.count=caps;rings.count=pops
    cap.instanceMatrix.needsUpdate=rings.instanceMatrix.needsUpdate=true
 }
}
export function simmerShapes(m){
 const gloss=m.light(new T.MeshStandardMaterial({roughness:.131,metalness:.194,envMapIntensity:2.012}),'actor')
 const beading=grid(6,21,(u,v)=>{
    const a=2*PI*u,b=2*PI*v
    const r=1+.147*cos(a)
    return [r*cos(b),.437*sin(a),r*sin(b)]
 })
 return {bubble:new T.SphereGeometry(1,16,9),beading,gloss}
}
