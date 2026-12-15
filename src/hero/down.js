import * as T from 'three'
import {MeshSurfaceSampler} from 'three/examples/jsm/math/MeshSurfaceSampler.js'
import {ease} from '../run.js'

// Short, sparse vellus hairs. Concentrate them around the outer helix and
// on the convex side of the ear. Rim translucency is strongest in backlight.
export function earDown(parts,random){
 const n=5200
 const material=new T.ShaderMaterial({
  transparent:true,side:T.DoubleSide,depthWrite:false,
  vertexShader:`
    attribute float tint;
    varying float edge,strength;
    void main(){
       vec4 eye=modelViewMatrix*vec4(position,1.);
       gl_Position=projectionMatrix*eye;
       vec3 N=normalize(normalMatrix*normal);
       float fibre=abs(dot(N,normalize(-eye.xyz)));
       edge=pow(1.-clamp(fibre,0.,1.),1.27);
       strength=tint*mix(.44,1.,smoothstep(-.63,.72,N.y));
    }`,
  fragmentShader:`
    varying float edge,strength;
    void main(){
      gl_FragColor=vec4(mix(vec3(.536,.103,.104),vec3(1.38,.838,.717),edge),
         (.048+.394*edge)*strength);
    }`
 })
 material.forceSinglePass=true
 const p=new T.Vector3(),normal=new T.Vector3(),uv=new T.Vector2()
 const tuft=new T.Vector3(),half=new T.Vector3(),sweep=new T.Vector3(),side=new T.Vector3(),q=new T.Vector3()
 for(const s of ['L','R']){
    const ear=parts['Pinna'+s]
    if(!ear)continue
    const shape=new MeshSurfaceSampler(ear).setRandomGenerator(random).build()
    const xyz=new Float32Array(15*n),N=new Float32Array(15*n),alpha=new Float32Array(5*n)
    const index=new Uint16Array(n*9)
    const out=s==='L'?-1:1
    for(let i=0;i<n;i++){
       do {shape.sample(p,normal,undefined,uv)}
       while(uv.x<.897&&random()>(uv.y>.45?.106:.481))
       normal.normalize()
       const fringe=ease(.775,.999,uv.x),root=1-ease(.009,.12,p.y)
       const length=(.009+.009*fringe+.013*root)*(.619+random()*.672)
       sweep.set(.41*out+random()*.41-.215,.978,.15-random()*.51)
       sweep.addScaledVector(normal,-sweep.dot(normal)).normalize()
       side.crossVectors(normal,sweep).normalize().multiplyScalar(.00056+random()*.00039)
       half.copy(p).addScaledVector(normal,length*.413).addScaledVector(sweep,length*.416)
       tuft.copy(p).addScaledVector(normal,length*.679).addScaledVector(sweep,length*.864)
       const power=.716+random()*.367
       const put=(k,pt,r,w)=>{
          const j=i*5+k
          q.copy(pt).addScaledVector(side,r).toArray(xyz,3*j)
          normal.toArray(N,3*j);alpha[j]=power*w
       }
       put(0,p,-1,.317);put(1,p,1,.319)
       put(2,half,-.718,.924);put(3,half,.718,.91);put(4,tuft,0,.427)
       const a=5*i
       index.set([a,a+1,a+2,a+1,a+3,a+2,a+2,a+3,a+4],9*i)
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(xyz,3))
    geometry.setAttribute('normal',new T.BufferAttribute(N,3))
    geometry.setAttribute('tint',new T.BufferAttribute(alpha,1))
    geometry.setIndex(new T.BufferAttribute(index,1))
    const mesh=new T.Mesh(geometry,material)
    mesh.name='Groom Ear'+s
    mesh.userData.down=true
    ear.add(mesh)
 }
}
