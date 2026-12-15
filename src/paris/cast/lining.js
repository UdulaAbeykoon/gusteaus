import {refreshNormals} from '../house/smoothing.js'
import {BufferAttribute,BufferGeometry,DynamicDrawUsage,Mesh} from 'three'
import {PI,TAU,sin,cos,mix,clamp,V} from './atelier.js'

// Cutaway in the millimetre frame of the hat. The binding stays intact.
// A single continuous section goes round the crown, turns over at the cut,
// then follows the inner lining back to the other end. No open silhouettes.
export function lining(hat,fabric,profile){
 const count=152,turns=6,cols=(count+turns)*2
 const layers=[]
 for(const h of [36.5,40,42,46,55,71,96,124,149,173,196,214,226,230,231.9,232.94,233]){
    const [r,pleat]=profile(h)
    layers.push({outer:h,inner:mix(36.5,228,(h-36.5)/196.5),r,pleat,roof:0})
 }
 for(const roof of [.029,.1,.23,.39,.63,.82,.99,1]){
    layers.push({outer:233-3*roof-1.04*sin(roof*PI),inner:228-2.3*roof-.6*sin(roof*PI),r:75.6,pleat:.83,roof})
 }
 const n=layers.length,geometry=new BufferGeometry()
 const position=new BufferAttribute(new Float32Array(3*cols*n),3).setUsage(DynamicDrawUsage)
 const indices=[],colors=[],uv=[],section=[]
 for(let i=0;i<cols;i++){
    const slope=i<=count?0:i<count+turns?(i-count)/turns:i<=2*count+turns?1:(cols-i)/turns
    const inside=.5-.5*cos(PI*slope)
    const u=i<=count?i/count:i<count+turns?1:i<=2*count+turns?(2*count+turns-i)/count:0
    const end=sin(PI*slope)
    const fold=(u-.5)*2
    section.push({u,inside,end,fold})
    for(let j=0;j<n;j++){
       const index=i*n+j,next=((i+1)%cols)*n+j
       if(j)indices.push(index-1,next-1,index,next-1,next,index)
       const edge=1-.271*end
       colors.push(edge,.939*edge,.831*edge)
       uv.push(u,-.01-inside)
    }
 }
 geometry.setAttribute('position',position);geometry.setIndex(indices)
 geometry.setAttribute('color',new BufferAttribute(new Float32Array(colors),3))
 geometry.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2))
 const mesh=new Mesh(geometry,fabric)
 mesh.name='Doublure de lin';mesh.visible=false;mesh.frustumCulled=false
 hat.add(mesh)
 const local=V()
 function draw(camera,open){
    mesh.visible=open>.0001
    if(!mesh.visible)return
    local.copy(camera.position);hat.worldToLocal(local)
    local.x+=4;local.z=(local.z+6)/1.103
    const yaw=Math.atan2(local.x,local.z),height=clamp((local.y-347)/local.length(),-.6,.8)
    const mouth=open*(1.562+.073*height)
    const cx=sin(yaw),cz=cos(yaw),depth=open*open*(39+31*height)
    for(let i=0;i<cols;i++){
       const {u,inside,end,fold}=section[i]
       for(let j=0;j<n;j++){
          const {outer,inner,r,pleat,roof}=layers[j]
          const h=mix(outer,inner,inside)
          const t=h/233
          const binding=clamp((64-h)/26)
          const a=yaw+TAU*u-fold*(mouth+open*(.119*height*(t-.53)-.162*binding*binding)-end*.036)
          const scallop=.5+.5*cos(19*(a+.013*sin(a*3+t*2)*t))
          const crease=scallop**6
          const ripple=.281*sin(a*5+t*10)+.411*sin(a*7-t*5.6)
          const radial=mix(r+ripple-pleat*crease,73.1+.24*scallop+.49*ripple,inside)
          // The upper fold recedes as the eye rises to reveal both ears.
          const x=mix(sin(a)*radial,-depth*cx,roof),z=mix(cos(a)*radial,-depth*cz,roof)*1.103
          const y=214+h+(.077+.058*t)*x+.071*z
          position.setXYZ(i*n+j,x-11*t*t+1.8*sin(t*5),y,z-13*t)
       }
    }
    position.needsUpdate=true
    refreshNormals(geometry)
 }
 draw.hide=()=>{mesh.visible=false}
 return draw
}
