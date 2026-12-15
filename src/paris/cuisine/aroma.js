import * as T from 'three'
import {clamp,ease,mix} from '../../run.js'
import {random} from '../map.js'

// Pigment, gold at the edges, turn of the curl, pulse and breadth.
// Each voice gets a separate path and can overlap its partner in depth.
const notes=[
 [0x76da54,0xedff9d,3.14,2.77,1.07],
 [0xff3a27,0xffcb78,2.11,3.26,.96],
 [0xb370fe,0xffb9b5,2.76,1.84,1.18],
 [0xff7206,0xffe343,4.52,4.08,.933],
 [0xffd121,0xfff6ab,1.721,2.13,1.11],
 [0xfb4680,0xffb9df,4.31,4.537,1.008],
 [0xe7964b,0xffedcb,2.41,1.79,.914]
]
const vertexShader=`
 uniform float age,level,reach,vertical;
 uniform vec3 pigment[2],gold[2],song[2];
 attribute vec4 scatter;
 varying vec3 tint;
 varying vec2 tex;
 varying float fade;
 varying float mote;
 const float pi=3.14159265;

 // A loose three-dimensional curl rising from the plate. The nearer
 // strand rounds the feet, the far one dissolves behind the whiskers.
 vec3 curve(float t,float side,vec3 v,float strand){
    float swell=smoothstep(0.,.54,age);
    float phase=age*v.y+side*1.277+v.x*.75;
    float bend=t*v.x*3.545+phase;
    float arc=pi*t;
    float pulse=.036*cos(bend+1.27)+.019*sin(bend*2.);
    float x=side*(.017+.126*sin(arc)*v.z+.022*cos(bend)+.019*t);
    float y=-.107+.259*t+.018*sin(bend+.128)+.011*sin(.736*phase);
    float z=.104*cos(3.882*t+.404*side)-.031+.018*cos(bend+.21);
    x+=strand*side*(.015+.01*sin(bend*.733));
    y+=strand*(.012*cos(bend-.834)+.003);
    z+=strand*.019;
    x+=.029*cos(arc*1.32+age*1.683)+side*pulse*.148;
    return vec3(x*reach*(.49+.51*swell),y*vertical,z*reach);
 }
 void main(){
    tex=position.xy;
    float t=scatter.x;
    float side=position.z;
    vec3 a=side<0.?pigment[0]:pigment[1];
    vec3 b=side<0.?gold[0]:gold[1];
    vec3 voice=side<0.?song[0]:song[1];
    float seed=scatter.y;
    float strand=scatter.z;
    float alive=level*smoothstep(0.,.283,age+.035*side);
    float ink=sin(t*pi);
    float tip=smoothstep(t-.077,t+.091,age*2.21+.11);
    mote=scatter.w;
    vec3 p=curve(t,side,voice,strand);
    vec4 m;
    if(mote<0.){
       m=modelViewMatrix*vec4(p,1.);
       vec2 forward=(modelViewMatrix*vec4(curve(t+.003,side,voice,strand)-p,0.)).xy;
       vec2 normal=normalize(vec2(-forward.y,forward.x)+.00000001);
       float ribbon=.0067*(.226+ink*.774)*(1.+.42*sin(t*23.116+age*3.29+voice.x));
       m.xy+=normal*ribbon*tex.y;
       float shimmer=.73+.27*sin(31.74*t-age*11.574);
       fade=alive*tip*shimmer*ink*(1.-.686*abs(strand));
       tint=mix(a,b,.083+.531*pow(max(0.,shimmer),7.));
    }else{
       float flying=fract(age*(.417+.417*mote)+seed*81.3);
       float shine=pow(.5+.5*sin(age*(2.7+seed*7.113)+397.12*seed),3.);
       float s=seed*628.318;
       p.x+=sin(s)*(.02+.091*flying)*reach;
       p.y+=.096*(flying-.5)+.016*sin(s+age*3.52);
       p.z+=.103*cos(s)*flying;
       m=modelViewMatrix*vec4(p,1.);
       float size=.00183+.0056*shine+.0071*pow(mote,9.);
       m.xy+=tex*size;
       fade=alive*tip*(.21+.79*shine)*sin(pi*flying)*(.13+.87*ink);
       tint=mix(a,b,seed);
    }
    gl_Position=projectionMatrix*m;
 }`
const fragmentShader=`
 varying vec3 tint;
 varying vec2 tex;
 varying float fade,mote;
 void main(){
   float v=tex.y*tex.y;
   float d=mote<0.?v:dot(tex,tex);
   float core=exp(-30.*d),glow=exp(-4.9*d);
   float sharp=mote<0.?1.16:1.86;
   vec3 light=tint*(.847*glow+sharp*core)+max(tint,vec3(.67))*core*.73;
   gl_FragColor=vec4(light,fade);
 }`

function ink(){
 const g=new T.BufferGeometry(),pt=[],attr=[],indices=[]
 const rng=random(249486)
 const strip=(side,strand,n)=>{
    const start=pt.length/3
    for(let i=0;i<=n;i++){
       for(const y of [-1,1]){
          pt.push(0,y,side)
          attr.push(i/n,0,strand,-1)
       }
       if(!i)continue
       const k=start+2*i
       indices.push(k-2,k-1,k+1,k-2,k+1,k)
    }
 }
 for(const side of [-1,1]){
    for(const strand of [-1,0,1])strip(side,strand,104)
    for(let i=0;i<177;i++){
       const k=pt.length/3
       const t=rng(),seed=rng(),lane=rng()*2-1,size=rng()
       for(const [x,y] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
          pt.push(x,y,side)
          attr.push(t,seed,lane,size)
       }
       indices.push(k,k+1,k+2,k+2,k+1,k+3)
    }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pt,3))
 g.setAttribute('scatter',new T.Float32BufferAttribute(attr,4))
 g.setIndex(indices)
 return g
}
export function aromatics(scene){
 const pigment=[new T.Color(),new T.Color()],gold=pigment.map(()=>new T.Color())
 const song=pigment.map(()=>new T.Vector3())
 const uniforms={age:{value:0},level:{value:0},reach:{value:1},vertical:{value:1},pigment:{value:pigment},gold:{value:gold},song:{value:song}}
 const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,
    depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,forceSinglePass:true})
 const curls=new T.Mesh(ink(),material),nose=new T.Vector3(),axis=new T.Vector3()
 curls.name='Les saveurs';curls.frustumCulled=false;curls.visible=false;curls.renderOrder=9
 scene.add(curls)
 return (cam,pip,r,fill,rim,hide=false)=>{
    const n=r.interaction.current?.notes
    curls.visible=!hide&&n?.glow>.001&&!r.chef.mounted&&r.room==='kitchen'
    if(!curls.visible)return 0
    const solo=!n.both
    const hold=ease(.004,.553,n.held)
    for(let i=0;i<2;i++){
       const v=notes[i?n.id:n.other]
       pigment[i].setHex(v[0]);gold[i].setHex(v[1])
       song[i].set(v[2],v[3],v[4])
    }
    pip.nose(nose)
    const p=r.pos
    curls.position.set(p.x,p.y+.127,p.z).lerp(nose,.143)
    axis.copy(cam.position).sub(curls.position)
    curls.rotation.y=Math.atan2(axis.x,axis.z)
    const radius=axis.length()*Math.tan(cam.fov*Math.PI/360)
    uniforms.reach.value=clamp(radius*cam.aspect/.182,.478,1.028)
    uniforms.vertical.value=clamp(radius/.159,.67,1.081)
    uniforms.age.value=n.age
    const intensity=n.glow*mix(solo?.611:.787,1,hold)
    uniforms.level.value=intensity
    rim.color.lerp(pigment[0],.84*intensity)
    rim.intensity*=1+1.142*intensity
    fill.color.lerp(gold[1],.283*intensity)
    fill.intensity*=1+.373*intensity
    return intensity
 }
}
