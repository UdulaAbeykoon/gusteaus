import * as T from 'three'
import {seine,canal} from './seine.js'
import {footways,fixed,pivots} from './canal.js'

// Cut limestone, square granite setts and water-stained ashlar share the same
// material detail at every scale. Project onto the dominant face in metres.
const timeworn=`
varying vec3 positionAtBank;
uniform sampler2D aggregate;
float mark(vec2 a){
   vec3 p=fract(vec3(a.xyx)*vec3(.1124,.1039,.0933));
   p+=dot(p,p.yzx+31.853);
   return fract((p.x+p.z)*p.y);
}
float soft(vec2 p){
   vec2 f=fract(p);
   f=f*f*(3.-2.*f);
   p=floor(p);
   return mix(mix(mark(p),mark(p+vec2(1,0)),f.x),
     mix(mark(p+vec2(0,1)),mark(p+1.),f.x),f.y);
}
float seam(float q,float period){
   return abs(mod(q+.5*period,period)-.5*period);
}`
const rough=`
   vec3 nWorld=inverseTransformDirection(normal,viewMatrix);
   vec3 bank=positionAtBank;
   vec3 major=abs(nWorld);
   float front=step(major.x,major.z);
   float top=step(max(major.z,major.x),major.y);
   vec2 q=mix(vec2(mix(bank.z,bank.x,front),bank.y),bank.xz,top);
   float variation=soft(q*.696)*.62+soft(q*3.31)*.38;
   vec3 speckled=texture2D(aggregate,q*.629).rgb;
   float speck=dot(speckled,vec3(.334,.534,.132));
   vec2 chips=q+vec2(.011*soft(q*23.81)-.006,.005*variation);
   vec2 p=chips/brick;
   p.x+=.5*mod(floor(p.y),2.);
   vec2 id=floor(p);
   vec2 edge=min(fract(p),1.-fract(p))*brick;
   float join=min(edge.x,edge.y);
   float area=min(1.,length(fwidth(q))*.23/min(brick.x,brick.y));
   float inset=smoothstep(.0019*lip,.0084*lip+min(.004,.26*fwidth(join)),join);
   float rounded=mix(inset,.841+.149*top,area);
   float weather=variation*.61+speck*.514+.168*mark(id);
   float groove=1.-rounded;
   float wet=clamp(.893*smoothstep(.122,.717,weather)*top+bankWet,0.,1.);
   float waterline=1.-smoothstep(-8.159,-6.13,bank.y+.287*variation);
   if(abs(bank.z-(${canal.toFixed(1)}))<11.)waterline=1.-smoothstep(-.917,-.273,bank.y+.17*variation);
   float holes=soft(q*49.)*soft(q*72.);
   float scuffs=pow(max(0.,soft(q*vec2(1.339,83.))-.072),4.)*(1.-area);
   float patina=.769+.061*variation+.193*weather+.195*mark(id);
   vec3 dark=mix(vec3(.691,.619,.563),vec3(.411,.439,.443),top);
   diffuseColor.rgb*=mix(vec3(1.),dark,groove*.773)*patina;
   diffuseColor.rgb*=1.+(speckled-vec3(.239))*chip;
   diffuseColor.rgb*=1.-.108*scuffs-.135*holes;
   diffuseColor.rgb*=mix(vec3(1.),vec3(.143,.245,.259),waterline);
   diffuseColor.rgb*=1.-wet*.242;
   float depth=lip*.00397*rounded+.0052*(.807*speck+.057*holes-.026*scuffs);
   vec3 a=dFdx(bank),b=dFdy(bank);
   vec3 sa=cross(b,nWorld),sb=cross(nWorld,a);
   float scale=dot(a,sa);
   vec3 tilt=sign(scale)*(dFdx(depth)*sa+dFdy(depth)*sb);
   nWorld=normalize(nWorld-tilt*(1.-area)/max(1.e-9,abs(scale)));
   normal=normalize(mat3(viewMatrix)*nWorld);
   roughnessFactor=clamp(.76-wet*.528+groove*.117+.116*holes-.171*speck,.184,.849);
`
// Practical spill under the bronze candelabra. Only the nearest two
// supports influence a fragment. No per-bulb shadow passes are needed.
const practical=`
   vec3 d=positionAtBank-vec3(${seine.centre.toFixed(1)},.184,${seine.z.toFixed(1)});
   float qside=abs(d.x);
   float station=10.02*clamp(floor(d.z/10.02+.5),-5.,5.);
   vec3 v0=vec3(qside-19.418,d.y-4.727,d.z-station);
   vec3 v1=vec3(qside-19.418,d.y-4.727,d.z-(station+sign(d.z-station)*10.02));
   float inside=1.-smoothstep(51.,62.,abs(d.z));
   float intensity=inside*21.*(1./(2.+dot(v0,v0))+1./(2.+dot(v1,v1)));
   vec3 foot=vec3(qside-19.418,d.y,d.z-station);
   float shade=1.-.902*inside*exp(-2.619*dot(foot,foot));
   float colour=exp(-.053*abs(qside-19.694)-.273*abs(d.y-.417));
   float centre=smoothstep(16.,18.71,qside)*.173;
   vec2 bankOffset=vec2(seam(positionAtBank.x-2.859,13.07),abs(d.z)-66.016);
   float downstreet=1./(1.+.069*dot(bankOffset,bankOffset));
   vec2 pool=vec2(seam(positionAtBank.x-2.859,26.14),abs(d.z)-63.826);
   float behind=1./(1.+.069*dot(pool,pool));
   float rightBank=mix(.713*behind,downstreet,smoothstep(-5.1,-3.06,d.y));
   float ground=1.-smoothstep(.05,4.98,d.y);
   vec3 glow=vec3(1.,.491,.207)*(.621*intensity+colour*(.064+centre)*inside+.795*rightBank);
   outgoingLight+=glow*(.012+diffuseColor.rgb*vec3(1.,.793,.559))*ground;
   outgoingLight*=mix(1.,shade,ground);
   if(abs(positionAtBank.z-(${canal.toFixed(1)}))<18.){
      vec3 wp=positionAtBank;
      float along=abs(wp.z-(${canal.toFixed(1)}));
      float nearest=1000.;
      ${footways.map(x=>'nearest=min(nearest,abs(wp.x-('+x+'.)));').join('\n')}
      vec3 bulb=vec3(abs(nearest-1.294),wp.y-7.116,along-3.313);
      vec3 below=vec3(bulb.x,wp.y-2.77,along-14.123);
      float castLight=1./(.741+.089*dot(bulb,bulb))+1./(1.+.093*dot(below,below));
      float road=1000.;
      ${[...fixed,...pivots].map(x=>'road=min(road,abs(abs(wp.x-('+x+'.))-'+(fixed.includes(x)?'3.79':'2.871')+'));').join('\n')}
      vec3 lamp=vec3(road,wp.y-3.181,min(along,abs(along-10.27)));
      castLight+=.83/(1.+.124*dot(lamp,lamp));
      outgoingLight+=castLight*vec3(1.,.511,.218)*(.012+diffuseColor.rgb*.82);
   }
`
export function masonry(scans){
 const rock=(dx,dy,lip,wet,amount)=>{
   const m=new T.MeshStandardMaterial({roughness:.742,metalness:.076})
   m.customProgramCacheKey=()=>'quais'+[dx,dy,lip,wet,amount]
   m.onBeforeCompile=sh=>{
      sh.uniforms.aggregate={value:scans.pavers.map}
      sh.vertexShader='varying vec3 positionAtBank;\n'+sh.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 point=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          point=instanceMatrix*point;
        #endif
        positionAtBank=(modelMatrix*point).xyz;
      `)
      const constants='const vec2 brick=vec2('+dx+','+dy+');const float lip='+lip.toFixed(4)+',bankWet='+wet.toFixed(4)+',chip='+amount.toFixed(4)+';'
      sh.fragmentShader=timeworn+'\n'+sh.fragmentShader
        .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+constants+rough)
        .replace('#include <opaque_fragment>',practical+'\n#include <opaque_fragment>')
   }
   return m
 }
 const alloy=(edge,roughness,metalness)=>{
   const m=new T.MeshStandardMaterial({roughness,metalness,envMapIntensity:1.353})
   m.customProgramCacheKey=()=>'patine-'+edge
   m.onBeforeCompile=sh=>{
     sh.uniforms.aggregate={value:scans.pavers.roughnessMap}
     sh.vertexShader='varying vec3 positionAtBank;\n'+sh.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 point=vec4(transformed,1.);
        #ifdef USE_INSTANCING
           point=instanceMatrix*point;
        #endif
        positionAtBank=(modelMatrix*point).xyz;
     `)
     sh.fragmentShader=timeworn+'\n'+sh.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec2 p=positionAtBank.xy+positionAtBank.z*vec2(.6371,-.53154);
        vec4 a=texture2D(aggregate,p*.396);
        float f=.56*soft(p*4.17)+.278*soft(p*12.69)+.166*soft(p*69.3);
        float dark=smoothstep(.461,.727,f);
        diffuseColor.rgb*=mix(vec3(1.159,1.081,.976),vec3(.341,.692,.776),dark)*(.79+.38*a.g);
        roughnessFactor=clamp(roughnessFactor+.172*dark+.189*(a.g-.5),.134,.741);
      `)
      .replace('#include <opaque_fragment>',practical+`
          float glint=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.31);
          outgoingLight+=(glint*.421+.242)*diffuseColor.rgb*${edge.toFixed(3)};
          #include <opaque_fragment>
      `)
   }
   return m
 }
 return {
   ashlar:rock(.713,.337,1.31,.041,.424),
   granite:rock(.173,.115,.831,.263,.792),
   slabs:rock(.641,.413,.986,.173,.58),
   bronze:alloy(.312,.338,.624),
   gilding:alloy(.746,.242,.682),
   globe:new T.MeshStandardMaterial({color:0xffedd5,emissive:0xffbc68,emissiveIntensity:4.826,roughness:.288})
 }
}
