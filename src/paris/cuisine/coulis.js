import {refreshNormals} from '../house/smoothing.js'
import * as T from 'three'
import {clamp,ease} from '../../run.js'
import {heightOf} from './ramekins.js'
const {cos,sin,max,min,hypot,exp,PI}=Math

// The ridge on a fluted ramekin flares out just below the lip.
// Follow its inner profile. Above it, the meniscus curls over the edge.
function profile(y){
 return .727+.08*ease(.13,.757,y)+.092*ease(.768,.863,y)+.084*ease(.982,1.015,y)
}
function sauceMaterial(m){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.284,metalness:.016,envMapIntensity:.974})
 material.customProgramCacheKey=()=>'coupe-de-coulis'
 material.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 sauceUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\n sauceUV=uv;')
    s.fragmentShader='varying vec2 sauceUV;\n'+s.fragmentShader
       .replace('#include <color_fragment>',`#include <color_fragment>
       vec2 qSauce=sauceUV;
       float distSauce=length(qSauce);
       float creamSauce=smoothstep(.21,.48,diffuseColor.g);
       float rimSauce=smoothstep(.819,1.,distSauce);
       float loopSauce=atan(qSauce.y,qSauce.x+.00006)+12.3*distSauce;
       float pearl=pow(.5+.5*cos(loopSauce+.33*cos(qSauce.x*10.)),13.)*(1.-rimSauce)*smoothstep(0.,.15,distSauce);
       vec2 cell=floor(qSauce*vec2(22.,39.));
       float kSauce=fract(sin(dot(cell,vec2(59.701,19.835)))*4397.52);
       vec2 seed=qSauce*vec2(22.,39.)-cell-vec2(.5);
       float herb=(1.-smoothstep(.081,.33,length(seed*vec2(.927,1.377))))*smoothstep(.947,.969,kSauce);
       float speckle=cos(qSauce.x*108.+2.*sin(107.*qSauce.y))*cos(qSauce.y*119.);
       float finest=1.-smoothstep(.91,2.3,length(fwidth(qSauce*113.)));
       diffuseColor.rgb*=.94+.16*pearl-.18*rimSauce+finest*.081*speckle*(1.-.86*creamSauce);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.043,.087,.009),herb*(1.-creamSauce));
       `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       roughnessFactor+=.042*creamSauce-.056*pearl+.074*herb;
       `)
 }
 return m.light(material)
}

// Share one indexed surface across all of the cups. Positions are in the
// kitchen frame, so the layer follows the body and receives real shadows.
const steps=40,rows=12,n=steps*rows+1
const unit=[[0,0,0]]
for(let i=1;i<=rows;i++)for(let j=0;j<steps;j++){
 const a=j*2*PI/steps,d=i<=rows-2?.926*i/(rows-2):i===rows-1?.981:1
 unit.push([d*cos(a),d*sin(a),d])
}
const rotation=new T.Quaternion(),point=new T.Vector3()
export function fillSurface(pos,start,cup,item){
 const {x,y,z,r}=cup
 const f=item?.filling,b=item?.changed&&item.body
 const h=.86*r,level=f?heightOf(f):.841
 const tilt=f?min(1,.948/max(.0001,hypot(f.x,f.z))):1
 const dip=f?.bite
 if(b)rotation.copy(b.quaternion)
 for(let i=0;i<n;i++){
    const [a,c,d]=unit[i]
    let amount=level
    const slope=f?(a*f.x+c*f.z)*tilt/.86:0
    const fold=.0127*sin(2.36*a+3.1*c)*cos(9.31*d+2*c)*(1-d*d)
    const edge=.019*ease(.899,1,d)
    let wave=0
    if(dip){
       const gap=hypot(a*.819-dip.x,c*.819-dip.z)
       const phase=gap-5.143*dip.age
       wave=-.169*exp(-23*gap*gap-16*dip.age)+.037*cos(12*phase)*exp(-5*phase*phase-5.189*dip.age)
    }
    const rest=amount+edge+fold+wave
    if(slope){
       const radius=profile(amount+slope*.84)
       amount=rest+slope*radius
    }else amount=rest
    amount=clamp(amount,.134,1.013)
    if(f?.volume<.004){
       // Once emptied, leave the glaze on the porcelain.
       amount=.135+.008*d
    }
    const reach=r*profile(amount)
    point.set(a*reach,h*amount,c*reach)
    if(b){
       point.y-=item.h*.5
       point.applyQuaternion(rotation).add(b.position)
    }else{point.x+=x;point.y+=y;point.z+=z}
    pos.setXYZ(start+i,point.x,point.y,point.z)
 }
}
export function coulis({group,m,ramekins}){
 const count=n*ramekins.length
 const geo=new T.BufferGeometry(),indices=[]
 const attribute=k=>new T.BufferAttribute(new Float32Array(k*count),k)
 const pos=attribute(3).setUsage(T.DynamicDrawUsage),uv=attribute(2),colour=attribute(3)
 for(const [i,site] of ramekins.entries()){
    const start=i*n,c=new T.Color(site.food)
    fillSurface(pos,start,site)
    for(let j=0;j<n;j++){
       uv.setXY(start+j,unit[j][0],unit[j][1])
       colour.setXYZ(start+j,c.r,c.g,c.b)
    }
    for(let k=0;k<steps;k++){
       const a=start+k+1,b=start+(k+1)%steps+1
       indices.push(start,b,a)
       for(let row=1;row<rows;row++){
          const u=a+steps*row,v=b+steps*row
          indices.push(u-steps,v-steps,u,v-steps,v,u)
       }
    }
 }
 geo.setAttribute('position',pos);geo.setAttribute('color',colour);geo.setAttribute('uv',uv)
 geo.setIndex(indices);refreshNormals(geo)
 const top=new T.Mesh(geo,sauceMaterial(m))
 top.name='Crème fraîche et coulis';top.receiveShadow=true;top.frustumCulled=false
 group.add(top)
 return d=>{
    let changed=false
    for(const [i,site] of ramekins.entries()){
       const item=d.items.get(site.key)
       if(!item?.filling)continue
       const {filling:f,version}=item
       if(site.fill===f&&site.version===version&&site.wave===f.version)continue
       site.fill=f;site.version=version;site.wave=f.version
       fillSurface(pos,i*n,site,item);changed=true
    }
    if(changed){
       pos.needsUpdate=true
       refreshNormals(geo)
    }
 }
}
