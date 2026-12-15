import * as T from 'three'
import {lips,inCourt,deck} from './cour.js'
import {noise} from './drifts.js'
import {random} from './map.js'
import {lampStand,plants} from './roofplan.js'

// One mineral texture, with derivatives of the cleavage planes in RG,
// variation in the matrix in B, and polish in A. Use analytic periodic
// coordinates here so that the mip chain never contains an edge seam.
function schist(){
 const n=256,mask=n-1,count=n*n
 const rng=random(5333),pixels=new Uint8Array(count*4)
 const heights=new Float32Array(count),shade=new Float32Array(count),polish=new Float32Array(count)
 function octave(cols,rows,weight,grain,wet,sharp=0){
    const values=Float32Array.from({length:cols*rows},()=>rng()-.5)
    for(let j=0;j<n;j++){
      const v=j*rows/n,r=v|0,next=(r+1)%rows*cols,t=v-r,k=t*t*(3-2*t)
      for(let i=0;i<n;i++){
         const u=i*cols/n,c=u|0,right=(c+1)%cols,b=u-c,w=b*b*(3-2*b)
         const a=values[r*cols+c]*(1-w)+values[r*cols+right]*w
         const m=values[next+c]*(1-w)+values[next+right]*w
         const f=a*(1-k)+m*k,y=j*n+i
         const cut=sharp?Math.tanh(f*sharp)*.45:f
         heights[y]+=weight*cut;shade[y]+=grain*cut;polish[y]+=wet*cut
      }
    }
 }
 octave(5,8,.526,.231,.728)
 octave(9,19,.196,.184,.452,4.62)
 octave(21,33,.084,.295,.193,12)
 octave(17,58,.036,.112,.075,31)
 octave(61,103,.028,.163,.131,7)
 octave(117,146,.019,.142,.074)
 const f=x=>Math.max(0,Math.min(255,(x+.5)*255+.5))
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=j*n+i,q=k*4
    pixels[q]=f((heights[j*n+((i-1)&mask)]-heights[j*n+((i+1)&mask)])*4.772)
    pixels[q+1]=f((heights[((j-1)&mask)*n+i]-heights[((j+1)&mask)*n+i])*4.772)
    pixels[q+2]=f(shade[k]+.132*(rng()-.5))
    pixels[q+3]=f(polish[k]+.074*(rng()-.5))
 }
 const texture=new T.DataTexture(pixels,n,n)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=true;texture.anisotropy=6
 texture.needsUpdate=true
 return texture
}

const courses=deck.rows,lip=.0048
export function lap(b,z){
 // The broad finger pads bridge the last centimetre at a step.
 const t=(b.s-z)*courses/b.d
 const f=t-Math.floor(t)
 if(f>.901||f<.048)return 0
 return -lip*f
}

// A narrow bed of black mortar is visible between slates. The bevel turns
// from horizontal to almost vertical in three passes over the last 3.5 mm.
function tile(width,length){
 const positions=[],normals=[],uv=[],color=[],indices=[]
 const x=width*.5-.00061,z=length*.5-.0019
 const section=[[.0047,-.00004,0,1],[.00238,-.00019,.194,.876],[.00047,-.00141,.878,.618],[0,-.007,1.39,.274]]
 for(let i=0;i<section.length;i++){
    const [inset,y,angle,light]=section[i]
    const X=x-.621*inset,Z=z-1.483*inset,c=.0041-inset*.28
    const corners=[[-X+c,Z,0,1],[X-c,Z,0,1],[X,Z-c,1,0],[X,-Z+c,1,0],
      [X-c,-Z,0,-1],[-X+c,-Z,0,-1],[-X,-Z+c,-1,0],[-X,Z-c,-1,0]]
    for(const [j,[a,b,u,v]] of corners.entries()){
       positions.push(a,y-lip*(.5-b/length),b)
       normals.push(u*Math.sin(angle),Math.cos(angle),v*Math.sin(angle)-lip/length)
       uv.push(a,b);color.push(light,light,light)
       if(i===0)continue
       const first=i*8+j,other=i*8+(j+1)%8
       indices.push(first,other,other-8,other-8,first-8,first)
    }
 }
 indices.push(0,1,7,7,1,2,7,2,6,6,2,3,6,3,5,5,3,4)
 const g=new T.BufferGeometry()
 for(const [key,values,size] of [['position',positions,3],['normal',normals,3],['uv',uv,2],['color',color,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(values,size))
 g.setIndex(indices)
 g.computeBoundingSphere()
 return g
}

function material(scans,width,length){
 const mat=new T.MeshStandardMaterial({vertexColors:true,color:0x3a313a,metalness:.132,roughness:.487})
 const source=scans.terrace={
     mineral:{value:schist()},shine:{value:0},mirror:{value:null},
     haunch:{value:new T.Vector3()},chest:{value:new T.Vector3()},
     potA:{value:new T.Vector3(plants[0].x,23.157,plants[0].z)},
     potB:{value:new T.Vector3(plants[1].x,23.157,plants[1].z)},
     reflected:{value:new T.Matrix4()},interval:{value:new T.Vector2(width*.5,length*.5)}
 }
 mat.customProgramCacheKey=()=>'Ardoise'
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,source)
   shader.vertexShader=`
      varying vec2 piece,randomness;
      varying vec3 point;
      varying vec4 wetUV;
      uniform mat4 reflected;
   `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      piece=uv;
      vec3 pos=(instanceMatrix*vec4(position,1.)).xyz;
      point=(modelMatrix*vec4(pos,1.)).xyz;
      randomness=fract(instanceMatrix[3].xz*vec2(2.32273,4.7403)+instanceMatrix[3].y*19.866);
      wetUV=reflected*vec4(point.x/15.92,(80.-point.z)/15.93,0.,1.);
   `)
   shader.fragmentShader=`
      varying vec2 piece,randomness;
      varying vec3 point;
      varying vec4 wetUV;
      uniform vec2 interval;
      uniform float shine;
      uniform sampler2D mirror,mineral;
      uniform vec3 haunch,chest,potA,potB;
      // Approximate the area of the flame obscured by each volume
      // along the incident ray. Widen the penumbra with separation.
      float eclipse(vec3 strike,vec3 light,vec3 centre,float radius){
         vec3 delta=centre-strike;
         float t=clamp(dot(delta,light)/max(.001,dot(light,light)),0.,1.);
         float off=length(delta-t*light);
         float edge=.006+.111*t;
         return (1.-smoothstep(radius-edge,radius+edge,off))*
           smoothstep(-radius*.58,radius,dot(normalize(light),delta))*(1.-t*.63);
      }
   `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 rel=point.xz;
      vec4 a=texture2D(mineral,vec2(rel.x-.293*rel.y,rel.y+rel.x*.293)*1.398+randomness);
      vec4 b=texture2D(mineral,vec2(rel.y+.187*rel.x,rel.x-.187*rel.y)*5.198+randomness);
      vec2 dir=a.xy-.5+(b.yx-.5)*.421;
      vec2 edge=interval-abs(piece);
      float d=min(edge.x*1.637,edge.y*.712);
      float seal=smoothstep(.0016,.0051,d+.00211*(b.z-.5));
      float lip=smoothstep(.0019,.0083,d+.0024*(b.a-.5));
      float wet=clamp(.594+(a.a-.5)*.971+.516*(randomness.x-.5)+.319*(b.z-.5),.0,1.);
      float strata=smoothstep(.409,.624,a.b+.44*(b.b-.5));
      float flaw=(1.-lip)*smoothstep(.33,.563,b.z+(a.z-.5)*.54);
      float lipShadow=1.-smoothstep(.006,.028,interval.y+piece.y+.009*(a.b-.5));
      diffuseColor.rgb*=1.-lipShadow*.614;
      diffuseColor.rgb*=mix(.159,1.,seal)*(.904+.222*strata+.271*(b.b-.5)-.19*wet);
      diffuseColor.rgb*=1.-flaw*.469;
   `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(.489-.242*wet-.137*(a.b-.5)+.347*flaw,.176,.827);
   `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=normalize(normal+mat3(viewMatrix)*vec3(dir.x,0.,dir.y)*(.336-.178*wet+.27*flaw));
   `).replace('#include <opaque_fragment>',`
      // A single planar capture is shared by the whole terrace. Widen its
      // footprint along the rake of the slab, break it up over the tooling
      // marks and exclude the mortar and the turned-down edges entirely.
      if(shine>.0001){
          float cosI=abs(dot(normal,normalize(vViewPosition)));
          float weight=.061+.483*pow(1.-cosI,1.865);
          float dist=length(vViewPosition);
          vec2 centre=wetUV.xy/wetUV.w;
          vec2 ripple=dir*vec2(.023,.091)+(randomness-.5)*vec2(.007,.016);
          centre+=ripple*mix(1.32,.592,wet);
          vec2 footprint=vec2(.0088,.031)*(1.18-.473*wet);
          vec4 sunken=texture2D(mirror,centre)*.208;
          for(int j=1;j<=5;j++){
             float r=float(j)/5.;
             vec2 u=footprint*vec2(sin(7.91*float(j)),r);
             sunken+=(texture2D(mirror,centre+u)+texture2D(mirror,centre-u))*(.134-.09133*r);
          }
          float att=shine*weight*lip*seal*(1.-.74*lipShadow)*(.397+.586*wet)*smoothstep(.02,.259,dist);
          float occluder=clamp((1.-sunken.a)*1.476,0.,1.);
          att=mix(att,.663*lip*seal*shine,occluder);
          outgoingLight=mix(outgoingLight,min(sunken.rgb,vec3(2.451,1.816,1.581)),att);
          // The metal shade hides most of the mantle in the reflected
          // view. Resolve the long grazing highlight from the light's actual
          // position. The wet cleavage planes broaden it along the course.
          vec3 toLantern=vec3(${lampStand.x},${lampStand.y},${lampStand.z})-point;
          float falloff=1./(1.+dot(toLantern,toLantern)*.065);
          float small=max(eclipse(point,toLantern,chest,.047),eclipse(point,toLantern,haunch,.056));
          float pots=max(eclipse(point,toLantern,potA,.167),eclipse(point,toLantern,potB,.183));
          float shade=max(small,pots);
          // Nearby fabric and fur return mostly cool sky in the wet
          // patches, suppressing the long amber highlight under the body.
          float mask=clamp(.864*shade+.527*occluder,0.,1.);
          float hush=1.-smoothstep(.03,.172,min(length(haunch-point),length(chest-point)));
          outgoingLight*=mix(vec3(1.),vec3(.237,.361,.617),max(hush*.899,mask)*shine);
          vec3 eye=normalize(cameraPosition-point);
          vec3 halfway=normalize(eye+normalize(toLantern));
          vec3 stone=normalize(vec3(dir.x*.247,1.,dir.y*.247));
          vec3 lobe=halfway-stone;
          float glaze=.657+.426*wet+.782*(b.z-.5)+.661*(a.b-.5);
          float beam=exp(-glaze*dot(lobe*lobe,vec3(51.,18.,11.5)));
          float bleed=exp(-dot(lobe,lobe)*10.);
          float wetFilm=lip*seal*(1.-.93*lipShadow)*glaze;
          float power=falloff*(1.+1.617*smoothstep(77.77,81.615,point.z))*wetFilm*(.467+wet*.576)*smoothstep(.03,.32,eye.y);
          outgoingLight+=vec3(1.127,.473,.171)*power*(.398*beam+.085*bleed)*(1.-mask);
          // Cool fill from the night sky between the melting banks.
          vec3 view=reflect(-eye,stone);
          float blue=smoothstep(.091,.281,view.x)*(1.-smoothstep(.35,1.01,view.x));
          outgoingLight+=vec3(.056,.11,.208)*wetFilm*blue*(.31+weight)*(1.-.847*hush);

      }
      #include <opaque_fragment>
   `)
 }
 return mat
}

export function ardoise(scene,b,scans){
 const columns=deck.columns,rows=courses,width=b.w/columns,length=b.d/rows
 const mat=material(scans,width,length)
 const mesh=new T.InstancedMesh(tile(width,length),mat,rows*columns)
 const obj=new T.Object3D(),tint=new T.Color(),rng=random(13721)
 let count=0
 mesh.name='Slates · service roof';mesh.layers.set(1);mesh.receiveShadow=true
 for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
    const x=b.l+(i+.5)*width,z=b.n+(j+.5)*length
    if(inCourt(x,z))continue
    const shift=(noise(i*3.917,j*.134)-.5)*.0012
    obj.position.set(x+shift+.0006*(rng()-.5),b.top-.0003*rng(),z+.001*(rng()-.5))
    obj.scale.set(.998+.004*rng(),1,.997+.005*rng())
    obj.rotation.set((rng()-.5)*.0031,(rng()-.5)*.0044,(rng()-.5)*.0022)
    obj.updateMatrix();mesh.setMatrixAt(count,obj.matrix)
    const hue=rng()
    tint.setRGB(1.+.148*hue,1.,1.035-.193*hue).multiplyScalar(.814+.259*rng())
    mesh.setColorAt(count++,tint)
 }
 mesh.count=count;scene.add(mesh)
 const mortar=new T.MeshStandardMaterial({color:0x1d1920,roughness:.971})
 for(const [l,r,n,s] of lips){
    const bed=new T.Mesh(new T.BoxGeometry(r-l,.071,s-n),mortar)
    bed.position.set(.5*(l+r),b.top-.0465,.5*(s+n));bed.receiveShadow=true
    bed.name='Mortar · service roof';scene.add(bed)
 }
 return p=>{mesh.visible=Math.abs(p.x)<41&&Math.abs(p.z-b.z)<47&&p.y>b.top-5.4}
}
