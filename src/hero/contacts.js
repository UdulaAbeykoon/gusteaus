import * as T from 'three'
import {clamp,ease} from '../run.js'
// Radial contact umbrae are anchored to the solved feet, belly and tail.
// The main directional light still draws the full articulated cast shadow.
export function contacts(scene){
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-1,side:T.DoubleSide,
   vertexShader:`
     varying vec2 st;varying float opacity;
     void main(){
       st=2.*uv-1.; opacity=instanceColor.r;
       gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec2 st; varying float opacity;
     void main(){
       float f=dot(st,st);
       gl_FragColor=vec4(.012,.003,.009,opacity*exp2(-5.423*f)*(1.-smoothstep(.69,1.,f)));
     }`
 })
 const pool=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,43)
 pool.instanceMatrix.setUsage(T.DynamicDrawUsage)
 pool.instanceColor=new T.InstancedBufferAttribute(new Float32Array(43*3),3)
 pool.frustumCulled=false;pool.renderOrder=4;pool.name='Paw shadows'
 scene.add(pool)
 const transform=new T.Object3D(),dot=new T.Vector3()
 return (hero,r,slope,surfaceAt,dishAt,lift=0)=>{
    const p=r.pos,air=p.y-r.groundY+lift
    const onDish=dishAt?.contacts?.(hero,p)
    pool.visible=!r.chef?.mounted&&!r.walling&&air<.928
    if(!pool.visible)return
    let count=0
    const add=(x,y,z,w,d,k,yaw)=>{
       if(k<.012||!Number.isFinite(y))return
       transform.position.set(x,y+.00153,z)
       transform.rotation.set(-Math.PI/2+slope,yaw,0,'YXZ')
       transform.scale.set(w,d,1)
       transform.updateMatrix();pool.setMatrixAt(count,transform.matrix)
       pool.instanceColor.setX(count,k);count++
    }
    const floor=(x,z)=>surfaceAt(x,z)??r.groundY
    const y=onDish?dishAt.counter(p.z):r.groundY,yaw=-r.facing,stand=hero.standing??r.stand,H=clamp(air)
    const x=p.x+Math.sin(yaw)*.021*(1-stand),z=p.z+Math.cos(yaw)*.021*(1-stand)
    if(r.supportBlock?.kind!=='basket'){
       add(x,y,z,.231+H*.39,.353+H*.39-.125*stand,.79/(1+air*7.31),yaw)
       add(x+.021,y,z-.024,.283+H*.315,.376+H*.385-.11*stand,.496/(1+air*5.43),yaw+.21)
    }
    if(air>.29){pool.count=count;pool.instanceMatrix.needsUpdate=pool.instanceColor.needsUpdate=true;return}
    for(const [name,a] of Object.entries(hero.joints())){
      if(!name.includes('Paw'))continue
      const px=a[0]-.007*Math.sin(yaw),pz=a[2]-.007*Math.cos(yaw),Y=floor(px,pz)
      if(onDish?.(px,pz))continue
      const lift=Math.max(0,a[1]-Y-.0041)
      add(px,Y,pz,.057+lift*.89,.079+lift*.89,.974*(1-ease(.001,.019,lift)),yaw)
    }
    for(let j=1;j<=26;j++){
      const pos=hero.tail[j],Y=onDish?.(pos.x,pos.z)?y:floor(pos.x,pos.z)
      const k=(1-ease(.004,.027,pos.y-Y))*(1-.597*j/26)
      add(pos.x,Y,pos.z,.019,.034,k*.636,yaw)
    }
    pool.count=count;pool.instanceMatrix.needsUpdate=pool.instanceColor.needsUpdate=true
 }
}
