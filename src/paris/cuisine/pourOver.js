import * as T from 'three'
import {MarchingCubes} from 'three/examples/jsm/objects/MarchingCubes.js'
import {finger,distanceToWall,widthAt,sheetHeight} from './splash.js'
import {ease} from '../../run.js'
const {cos,sin,min,max,floor,ceil,PI}=Math

// Use a small volume only while the sheet is breaking. A shared pool
// avoids allocating a field for every saucepan and every service.
const resolution=50,limit=21248
function wetFilm(m){
 const wet=new T.MeshStandardMaterial({color:0xfed991,
    roughness:.179,metalness:.067,envMapIntensity:1.957})
 wet.customProgramCacheKey=()=>'veloute-air'
 wet.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 eye=normalize(vViewPosition);
       float rim=clamp(1.-abs(dot(eye,normal)),0.,1.);
       vec3 reflected=reflect(-eye,normal);
       float panel=pow(max(.0,dot(reflected,vec3(-.522,.771,.362))),23.);
       float lamp=pow(max(.0,dot(reflected,vec3(.279,.681,.676))),52.);
       float gleam=pow(max(.0,dot(reflected,vec3(.01,.966,-.257))),91.);
       outgoingLight+=vec3(1.,.842,.631)*(1.324*panel+.948*lamp+gleam);
       outgoingLight+=diffuseColor.rgb*vec3(.933,.574,.387)*(.211+.193*rim);
       outgoingLight+=vec3(1.173,.796,.284)*pow(rim,3.)*.691;
       #include <opaque_fragment>`)
 }
 const mesh=new MarchingCubes(resolution,m.light(wet,'actor'),false,false,limit)
 mesh.name='Gerbe'
 mesh.frustumCulled=false
 return mesh
}

// Each sample adds a short-range density kernel. Neighbouring threads
// merge at the base, pinch off as they spread and fall back together.
const span=.156,depth=.091,middle=.046
const dx=resolution*.5/span,dy=resolution*.5/depth
function stamp(buffer,x,y,z,size,weight){
 const n=resolution,m=n/2
 const u=m+dx*x,v=m+dy*(y-middle),w=m+dx*z
 const r=size*dx,h=size*dy
 const top=min(n-2,floor(v+h)),end=min(n-2,floor(w+r)),right=min(n-2,floor(u+r))
 const start=max(1,ceil(w-r)),left=max(1,ceil(u-r)),bottom=max(1,ceil(v-h))
 const radial=1/(r*r),vertical=1/(h*h)
 for(let k=start;k<=end;k++){
    const rz=1-(k-w)*(k-w)*radial
    for(let j=bottom;j<=top;j++){
       const ry=rz-(j-v)*(j-v)*vertical
       if(ry<=0)continue
       const at=(k*n+j)*n
       for(let i=left;i<=right;i++){
          const f=ry-(i-u)*(i-u)*radial
          if(f>0)buffer[at+i]+=weight*f*f*f
       }
    }
 }
}

const fingers=Array.from({length:76},(_,i)=>{
 const a=2*PI*i/76
 const roll=.952+.044*cos(a*8)+.098*sin(a*6+.62*sin(3*a))
 const f=finger(a)
 return {a,f,roll,g:.522+.22*sin(a*11+.377)+.258*cos(a*18)}
})
export function sprayPool(m,parent){
 // Link the shader and allocate one field with the other kitchen props.
 const available=[wetFilm(m)]
 available[0].visible=false
 parent?.add(available[0])
 return {borrow(){return available.pop()||wetFilm(m)},put(mesh){mesh.removeFromParent();available.push(mesh)}}
}
export function splashEdge(parent,pool,site){
 let blob=null
 return (q,age,col)=>{
    const power=q.amplitude
    if(!q.spray||age<.004||age>.309||power<.194){
       if(blob){pool.put(blob);blob=null}
       return
    }
    if(!blob){
       blob=pool.borrow()
       blob.scale.set(span,depth,span)
       parent.add(blob)
    }
    blob.position.set(q.x,middle,q.z)
    blob.material.color.copy(col)
    blob.field.fill(0)
    blob.normal_cache.fill(0)
    const width=widthAt(age,power)
    blob.isolation=.341
    const rotation=q.spray.seed0
    const scatter=ease(.033,.173,age)
    for(const {a,f,roll,g} of fingers){
       const dir=a+rotation
       const ux=cos(dir),uz=sin(dir)
       const wall=distanceToWall(site,q,ux,uz)
       const open=ease(.014,.067,wall)
       const peak=sheetHeight(age,power,f)*open
       if(peak<.0017)continue
       const flare=(.016+.026*f+.013*cos(a*7+age*15))*scatter
       const radius=min(wall-.013,width*roll-.017)
       const x=q.x+radius*ux,z=q.z+radius*uz
       const water=q.waves.at(x,z)
       const bend=.009+.008*sin(dir*5+.337)
       const strength=ease(.001,.018,peak)
       for(let j=0,n=ceil(peak/.0052)+1;j<=n;j++){
          const t=j/n
          const d=min(wall-.012,radius+flare*t*t+bend*(1-t)**3)
          const curl=.094*t*t*sin(3*a+age*14)+.06*sin(a*6+age*11)
          const twist=peak*curl+.004*t*sin(11*a+age*23)
          const X=ux*d-uz*twist,Z=uz*d+ux*twist
          const y=water+peak*t-.006*(1-t)
          const cap=ease(.806,.991,t)
          const size=.0082+.0089*(1-t)**3+.0027*g+.0017*cap+.00091*cos(18*t+a)
          const weight=strength*(.683+.142*g+cap*.372)
          stamp(blob.field,X,y,Z,size,weight)
       }
    }
    blob.update()
    for(const k of ['position','normal']){
       const attr=blob.geometry.attributes[k]
       attr.clearUpdateRanges()
       if(blob.count)attr.addUpdateRange(0,3*blob.count)
    }
    blob.visible=blob.count>0
 }
}

