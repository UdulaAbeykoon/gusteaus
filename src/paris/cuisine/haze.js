import * as T from 'three'
import {pastry,work} from '../house/layout.js'
import {ease} from '../../run.js'
// Flour comes up in a sheet over the board, then diffuses off the rolling
// pin. The sink creates a much narrower plume that circulates continuously.
function cloud(parent,x,y,z,scale,amount,isDust){
 const u={age:{value:0},amount:{value:0}}
 const mat=new T.ShaderMaterial({
   uniforms:u,transparent:true,depthWrite:false,
   defines:{DUST:isDust?1:0},
   vertexShader:`
     uniform float age,amount;
     varying vec3 frag;
     varying float density;
     float ran(float f){return fract(13.771*sin(f*7.0+1.472));}
     void main(){
       float i=float(gl_InstanceID),a=i*2.39903;
       float f=ran(1.193*i),g=ran(.621*i+.72),j=ran(i+32.18);
       float theta=a+age*(g-.5)*3.;
       vec2 flow=vec2(cos(theta),sin(theta));
       vec3 p=vec3(0.);
       float r;
       #if DUST==1
          float life=clamp((age-.021-g*.154)/(1.26+f*.978),0.,1.);
          float s=1.-pow(1.-life,3.);
          float wind=age-.323;
          p.xz=vec2(cos(a),sin(a))*(.021+.223*s)*(.323+f*.654)*vec2(1.371,.872);
          p.y=(.097+g*.213)*sin(life*2.476)+.057*s*j;
          float flick=smoothstep(.642,.884,j);
          p.xz+=vec2(.035*sin(9.*life+i)+.028,.093)*s;
          p.z-=.075*life*life;
          p.z-=.319*s*flick;
          p.y+=.249*sin(3.14*life)*flick;
          r=.035+s*(.141+.128*j);
          density=smoothstep(.0,.17,life)*(1.-smoothstep(.243,1.,life))*(.183+.164*g);
       #else
          float life=fract(age*.807+f+.37*j);
          float s=life*life;
          p.y=life*(.272+.118*f);
          p.xz=flow*(.021+.084*life)*(.6+.4*g)
            +vec2(.047*sin(age*1.69+life*7.),.031*cos(age*2.17+life*8.31))*life;
          r=.068+.148*life;
          density=.227*smoothstep(.0,.179,life)*(1.-smoothstep(.086,1.,life));
       #endif
       vec4 cp=modelViewMatrix*vec4(p,1.);
       density*=amount*smoothstep(.07,.331,-cp.z);
       float a1=theta*.765;
       vec2 d=mat2(cos(a1),-sin(a1),sin(a1),cos(a1))*position.xy;
       cp.xy+=r*length(modelMatrix[0].xyz)*d;
       frag=vec3(uv*2.-1.,j);
       gl_Position=projectionMatrix*cp;
     }`,
   fragmentShader:`
     varying vec3 frag;
     varying float density;
     uniform float age;
     float h(vec2 v){
       vec3 p=fract(v.xyx*vec3(.1031,.1030,.0973));
       p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
     }
     float field(vec2 p){
       vec2 base=floor(p),f=fract(p);f=f*f*(3.-2.*f);
       return mix(mix(h(base),h(base+vec2(1.,0.)),f.x),
          mix(h(base+vec2(0.,1.)),h(base+vec2(1.,1.)),f.x),f.y);
     }
     void main(){
       float r=length(frag.xy);
       if(r>=1.||density<.001)discard;
       vec2 p=frag.xy*2.17+frag.z*13.+age*vec2(.391,.517);
       float n=.51*field(p)+.269*field(p*2.19)+.158*field(p*4.657-age*.91)+.063*field(p*9.152);
       float f=(1.-smoothstep(.031,1.,r+.278*(.461-n)))*smoothstep(.085,.721,n);
       vec3 light=mix(vec3(.68,.449,.298),vec3(1.837,1.49,1.17),n);
       gl_FragColor=vec4(light,f*density);
     }`
 })
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 geo.instanceCount=amount
 const mist=new T.Mesh(geo,mat)
 mist.position.set(x,y,z)
 mist.scale.setScalar(scale)
 mist.frustumCulled=false;mist.renderOrder=4
 parent.add(mist)
 return (t,k=1)=>{
    mist.visible=k>.001&&(!isDust||t>0&&t<2.367)
    if(mist.visible){
       u.age.value=t;u.amount.value=k
    }
 }
}
export const flourDust=parent=>cloud(parent,pastry.x,work.h+pastry.h+.051,pastry.z+.076,1,42,true)
export const steamMist=(parent,x,y,z,k)=>cloud(parent,x,y,z,k,26,false)

