import * as T from 'three'
import {random} from '../map.js'
// Object-space noise stays glued to the produce, even in reflections. The
// citrus pits and blossom end are evaluated at full macro-camera resolution.
const cache=new WeakMap()
export function foodShaders(m){
 if(cache.has(m))return cache.get(m)
 const rng=random(34727)
 const data=new Uint8Array(256*256*4)
 for(let i=0;i<data.length;i++)data[i]=Math.floor(rng()*256)
 const noise=new T.DataTexture(data,256,256)
 noise.wrapS=noise.wrapT=T.RepeatWrapping
 noise.magFilter=noise.minFilter=T.LinearFilter;noise.needsUpdate=true
 const setup=(name,roughness,recipe)=>{
   const mat=new T.MeshStandardMaterial({roughness})
   mat.customProgramCacheKey=()=>'fruit-'+name
   mat.onBeforeCompile=shader=>{
      shader.uniforms.grain={value:noise}
      shader.vertexShader='varying vec3 objectPoint;varying vec2 rawUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n objectPoint=position; rawUV=uv;')
      shader.fragmentShader=`
       varying vec3 objectPoint;
       varying vec2 rawUV;
       uniform sampler2D grain;
       float noise3(vec3 p){
          vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          vec2 u=i.xy+vec2(53.,17.)*i.z+f.xy+.5;
          return mix(texture2D(grain,u/256.).r,texture2D(grain,(u+vec2(53.,17.))/256.).r,f.z);
       }
       float field(vec3 p){
          return .531*noise3(p)+.285*noise3(p*2.17)+.124*noise3(p*4.319)+.06*noise3(p*8.137);
       }
       float pores(vec2 p){
          vec2 cell=floor(p),f=fract(p);
          float d=1.5;
          for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
            vec2 id=vec2(float(i),float(j));
            vec2 o=texture2D(grain,(id+cell+.5)/256.).rg;
            vec2 r=id+mix(o,vec2(.5),.18)-f;
            d=min(d,dot(r,r));
          }
          return sqrt(d);
       }
      `+shader.fragmentShader
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 p=objectPoint;
        float a=atan(p.z,p.x);
        float fine=noise3(p*127.12),n=field(p*3.8);
        float high=field(p*21.4);
        float height=0.;
        ${recipe}
        vec3 dp1=dFdx(-vViewPosition),dp2=dFdy(-vViewPosition);
        vec3 r1=cross(dp2,normal),r2=cross(normal,dp1);
        float det=dot(dp1,r1);
        vec3 lean=sign(det)*(dFdx(height)*r1+dFdy(height)*r2);
        lean/=max(abs(det),1e-9);
        normal=normalize(normal-lean*inversesqrt(1.+2.01*dot(lean,lean)));`)
   }
   return m.light(mat)
 }
 const tomato=setup('tomato',.297,`
   float pole=length(p.xz);
   float leaf=smoothstep(.601,.946,p.y+sin(a*6.+n*4.)*.049+.069*high);
   float heat=.561+.523*n+high*.187;
   float arc=1.-smoothstep(.417,.994,pole);
   float ray=.5+.5*cos(6.*(a+.213)+n*.672);
   float herb=smoothstep(.339,.731,p.y)*arc*ray*ray;
   float spot=smoothstep(.787,.949,fine);
   vec3 skin=diffuseColor.rgb;
   skin*=vec3(1.+.1*n,.764+high*.72,.734+n*.487);
   skin=mix(skin,vec3(.546,.183,.018),leaf*.579+.31*herb);
   skin=mix(skin,vec3(.21,.105,.019),leaf*(1.-smoothstep(.04,.36,pole)));
   skin*=1.-.19*spot;
   skin+=.043*spot*vec3(.94,.514,.173);
   diffuseColor.rgb=heat*skin*(1.-.36*herb)*(1.-.197*smoothstep(.11,.47,p.y)*arc);
   roughnessFactor=.137+.119*n+.059*high-.043*spot;
   height=.000044*high+.000016*fine-.000011*spot;
   totalEmissiveRadiance+=diffuseColor.rgb*(.081+.183*pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),2.));
 `)
 const lemon=setup('lemon',.465,`
   float cell=pores(rawUV*vec2(134.,74.));
   float dent=1.-smoothstep(.005,.331,cell);
   float tip=smoothstep(1.053,1.394,abs(p.x)+.037*high);
   float green=smoothstep(.549,.782,n+.056*high);
   vec3 citrus=mix(vec3(.888,.401,.014),vec3(1.,.747,.023),n);
   citrus=mix(citrus,vec3(.494,.391,.018),.327*green+.336*tip);
   citrus*=.899+.205*high+.078*fine-.214*dent;
   diffuseColor.rgb=citrus;
   roughnessFactor=.387+.109*n-.092*dent-.117*fine;
   height=.000109*high+.000046*fine-.000124*dent;
   totalEmissiveRadiance+=citrus*.047;
 `)
 const carrot=setup('carrot',.524,`
   float g=1.-smoothstep(.012,.173,abs(sin((p.y+high*.019)*33.)));
   float disc=smoothstep(.483,.5,abs(p.y));
   float radius=length(p.xz)+.031*high+.014*sin(7.*a)+.024*cos(4.*a+.3);
   float core=1.-smoothstep(.364,.419,radius);
   float ring=1.-smoothstep(.004,.041,abs(radius-.388));
   float rays=pow(.5+.5*sin(36.*a+.128*high),7.)*smoothstep(.126,.517,radius);
   vec3 root=diffuseColor.rgb*vec3(1.,.914+high*.187,.926)*(.69+.33*n+.191*high+.076*fine-.083*g);
   vec3 cut=mix(vec3(1.167,.154,.004),vec3(1.176,.337,.026),core);
   cut+=vec3(.157,.089,.026)*(ring+.47*rays);
   diffuseColor.rgb=mix(root,cut*(.85+.211*high+.091*fine),disc);
   roughnessFactor=.357+.101*high-.154*disc;
   height=.000067*high+.000029*fine-.000031*g-.000027*disc*(rays+ring);
 `)
 const allium=setup('garlic',.571,`
   float s=sin(63.*a+high*1.93+.914*p.y);
   float root=smoothstep(1.152,1.886,p.y);
   float flake=pow(abs(s),7.)*(.722+.278*n);
   float dark=smoothstep(.607,.867,n+.106*s+.121*high);
   diffuseColor.rgb*=mix(vec3(1.,.974,.916),vec3(.721,.422,.459),dark*.671)*(.787+.184*n+.112*high+.039*s);
   diffuseColor.rgb*=mix(vec3(1.,.996,.987),vec3(.831,.738,.641),root)*(1.-.163*flake);
   height=.000099*s+.000072*high+.000046*fine+.000077*flake;
   roughnessFactor=.463+.189*n;
 `)
 const crust=setup('crust',.693,`
   float pore=smoothstep(.702,.924,fine);
   float scorch=smoothstep(.366,.861,n+.161*high+.071*p.y);
   float flour=smoothstep(.476,.824,high*.764+fine*.259)*(1.-.67*scorch);
   diffuseColor.rgb*=mix(vec3(1.,.53,.161),vec3(.247,.064,.008),scorch)*(.86+.188*high-.34*pore);
   diffuseColor.rgb+=vec3(.4,.39,.337)*flour;
   height=.000616*high+.000158*fine-.000492*pore;
 `)
 const pastry=setup('butter-roll',.433,`
   float t=2.*rawUV.x-1.,b=-6.283185*rawUV.y;
   float phase=t*24.44+.51*cos(b)-1.227*sin(b)+.246*cos(2.*b+.49);
   float shoulder=.5+.5*cos(phase-.67);
   float seam=1.-smoothstep(.01,.26,abs(cos(phase*.5-.837)));
   float scale=1.-smoothstep(.0019,.017,fwidth(rawUV.x));
   float grain=.5+.5*sin(phase*6.37+3.48*high+2.*sin(b*5.+.3));
   float toasted=smoothstep(.261,.893,.464*n+.188*high+.328*shoulder+.20*cos(b));
   vec3 crumb=mix(vec3(1.045,.583,.242),vec3(.457,.097,.014),toasted);
   float split=scale*smoothstep(.628,.781,.663*fine+.337*high);
   diffuseColor.rgb*=crumb*(.914+.157*high+.176*grain*scale-.284*seam-.261*split);
   diffuseColor.rgb+=vec3(.25,.111,.032)*smoothstep(.513,.771,high)*seam;
   height=(.000177*high+.000142*grain*scale-.000267*seam-.000179*split);
   roughnessFactor=.529-.176*toasted+.073*grain*scale;
 `)
 const scallop=setup('noix',.422,`
   float fibers=.5+.5*sin(rawUV.x*312.69+1.476*p.y+2.15*high);
   float sear=smoothstep(.737,.974,p.y)*smoothstep(.127,.847,n*.655+high*.334+.22*(1.-length(p.xz)));
   float brown=smoothstep(.427,.708,.684*n+.41*high);
   diffuseColor.rgb*=mix(vec3(1.046,.95,.849)*(.934+.097*fibers),
       mix(vec3(.931,.461,.106),vec3(.331,.043,.007),brown),sear);
   diffuseColor.rgb*=.872+.241*high;
   height=.000162*high+.000047*fibers*(1.-sear)+.000084*fine*sear;
   roughnessFactor=.337+.146*high;
 `)
 const choux=setup('choux',.497,`
   float croquant=smoothstep(.42,.797,.663*n+.32*high+.19*p.y);
   float poresBaked=smoothstep(.66,.87,fine+.076*n);
   diffuseColor.rgb*=mix(vec3(1.,.754,.353),vec3(.366,.085,.016),croquant)*(.751+.42*high-.34*poresBaked);
   height=.000486*high+.000195*fine-.000374*poresBaked;
 `)
 const cake=setup('souffle',.694,`
   float crack=smoothstep(.381,.12+.471,abs(.5-field(vec3(p.xz*4.25,1.817)))*1.45);
   float sugar=smoothstep(.562,.861,high*.261+fine*.771)*smoothstep(.851,.943,p.y);
   float spot=smoothstep(.763,.937,fine);
   diffuseColor.rgb*=vec3(.621,.352,.174)*(.361+n+.356*high-.32*spot-.469*crack);
   diffuseColor.rgb+=vec3(.864,.773,.71)*sugar;
   height=.000612*n+.000697*high+.000177*fine-.000373*spot-.00121*crack;
 `)
 const whip=setup('whipped',.562,`
   float cream=smoothstep(.476,.94,p.y+.629*(n-.454));
   diffuseColor.rgb*=mix(vec3(1.,.971,.846),vec3(.702,.291,.065),cream*cream)*(.926+.095*high);
   height=.000121*high+.000038*fine;
 `)
 const food={tomato,lemon,carrot,allium,crust,pastry,scallop,choux,cake,whip}
 cache.set(m,food)
 return food
}
