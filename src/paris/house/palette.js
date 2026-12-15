import * as T from 'three'
import {chefsAtWork,projection} from './penumbra.js'
import {serving,tables} from './layout.js'
import {counterLight,shadeBench,polish,rolledSteel,steelNormal} from './stainless.js'
import sheet from '../../../art/bench.webp'
import {byGlass} from './mise.js'
import {tapestry} from './tapis.js'
import {texture,halo} from '../materials.js'
import {random} from '../map.js'
import probes from '../../../art/Paris.vol'
import {inflate} from '../assets.js'
import {lightSteps} from '../packing.js'
import vine from '../../../art/fresco.png'
import timber from '../../../art/materials/kitchen_wood_Diffuse.jpg'
import grain from '../../../art/materials/kitchen_wood_nor_gl.jpg'
import rose from '../../../art/materials/lacquered_cherry_wood_Diffuse.jpg'
import roseNorm from '../../../art/materials/lacquered_cherry_wood_nor_gl.jpg'
import velour from '../../../art/materials/velour_velvet_Diffuse.jpg'
import velvetNormal from '../../../art/materials/velour_velvet_nor_gl.jpg'
import carpet from '../../../art/materials/quatrefoil_jacquard_fabric_Diffuse.jpg'
import rugNorm from '../../../art/materials/quatrefoil_jacquard_fabric_nor_gl.jpg'
import parquet from '../../../art/materials/herringbone_parquet_Diffuse.jpg'
import parquetNorm from '../../../art/materials/herringbone_parquet_nor_gl.jpg'
import {controls} from '../cuisine/flames.js'
import marble from '../../../art/materials/marble_01_Diffuse.jpg'
const mat=(roughness,metalness=0,props={})=>new T.MeshStandardMaterial({roughness,metalness,...props})
export const hue={ivory:0xffefcd,brass:0xeeae52,old:0x976035,copper:0xeb835b,or:0xffcf71,steel:0xcdd4d9,
  tin:0x868583,coal:0x1c1720,blue:0x142439,iron:0x28232b,brown:0x814d32,teal:0x325157,red:0x901f2b}
async function fields(){
 const data=new Uint8Array(await inflate(probes,lightSteps))
 const field=(index)=>{
   const size=260*46*100*4
   const v=new T.Data3DTexture(data.subarray(size*index,size*(index+1)),260,46,100)
   v.minFilter=v.magFilter=T.LinearFilter;v.needsUpdate=true
   return v
 }
 return [field(0),field(1)]
}
// Keep geometry, normals and reflections fully dynamic. Two filtered lookups
// bring in soft occlusion and coloured bounce at any point in the volume.
// White glazed porcelain is a significant source of reflected light
// at a rat's eye height. Use a projected disk for the broad bounce and
// a cooler backlight from the open sky through the panes behind it.
const positionOf=plate=>'vec3('+[plate.x,plate.h+.152*plate.s,plate.z].join(',')+')'
const tableLight=`
       vec3 toPlate=place.z<0.?${positionOf(byGlass)}-place:${positionOf(serving)}-place;
       float china=place.z<0.?${byGlass.s*1.54}:${serving.s*1.54};
       float distance2=dot(toPlate,toPlate);
       if(distance2<.571&&toPlate.y<.031){
          vec3 diskDir=normalize(toPlate+vec3(0.,-.057,0.));
          float form=china*china/(distance2+china*china);
          float wrap=clamp(.298+.846*dot(wN,diskDir),0.,1.);
          float horizon=smoothstep(-.031,.054,-toPlate.y+.041);
          float power=wrap*form*horizon*(1.-smoothstep(.163,.55,distance2));
          reflectedLight.indirectDiffuse+=vec3(.414,.351,.239)*power*material.diffuseColor;
          reflectedLight.indirectSpecular+=vec3(.116,.097,.081)*power*material.specularColor;
       }
       if(place.z<-5.13&&place.x< -3.89){
          vec3 toGlass=vec3(-5.53,1.631,-6.782)-place;
          float soft=1.-smoothstep(.19,1.625,length(toGlass));
          float windowCosine=max(0.,.322+.913*dot(wN,normalize(toGlass)));
          float line=pow(max(0.,dot(wN,normalize(vec3(.91,.427,-.261)))),5.29);
          vec3 cold=vec3(.127,.249,.346);
          reflectedLight.indirectDiffuse+=soft*cold*material.diffuseColor*(.218+windowCosine);
          reflectedLight.indirectSpecular+=soft*cold*material.specularColor*(.246+.583*windowCosine+3.113*line);
       }
`
// A soft pool of lamplight for moving faces and clothes. Select the
// closest shade using the actual seating plan, so a turn of a head in
// the light and the waiter's walk between tables both read correctly.
const footlights=`
       if(place.x< -9.1&&place.y<2.191){
          vec3 beam=vec3(2.);
          vec3 next;
          ${tables.map(b=>'next=vec3('+b.x.toFixed(5)+',1.05,'+b.z.toFixed(5)+')-place; if(dot(next,next)<dot(beam,beam))beam=next;').join('\n          ')}
          float radius=dot(beam,beam);
          float mask=(1.-smoothstep(.465,2.285,radius))*smoothstep(.46,.89,place.y);
          float fall=mask/(.237+radius);
          vec3 direction=normalize(beam);
          float face=clamp(.311+.863*dot(wN,direction),0.,1.);
          vec3 V=normalize(cameraPosition-(place+vec3(0.,16.14,0.)));
          float lobe=pow(max(.001,dot(wN,normalize(V+direction))),max(7.,3.21/(.012+roughnessFactor*roughnessFactor)));
          float rim=pow(clamp(1.-dot(V,wN),0.,1.),3.318);
          vec3 glint=fall*vec3(.589,.336,.179);
          vec3 velvet=vec3(.634,.694,.829);
          reflectedLight.indirectDiffuse*=velvet;
          reflectedLight.directDiffuse*=velvet;
          reflectedLight.indirectSpecular*=.782;
          reflectedLight.indirectDiffuse+=material.diffuseColor*glint*face;
          reflectedLight.indirectSpecular+=glint*material.specularColor*(.323+2.144*lobe+.448*rim);
          reflectedLight.indirectSpecular+=rim*vec3(.073,.052,.042)*max(0.,wN.y+.156);
          // Reflections of the silk shade and the broad pool on the
          // damask fall off more slowly than the bulb. Preserve detail
          // on a cheek as it tilts away from the lamp after the first bite.
          vec3 fill=normalize(vec3(beam.x,.396,beam.z));
          float vellum=mask*smoothstep(.813,1.148,place.y);
          float bright=clamp(.548+.635*dot(wN,fill),0.,1.);
          vec3 lace=vec3(1.,.761,.612);
          vec3 pigment=material.diffuseColor;
          float red=clamp(3.61*(pigment.r-pigment.g),0.,1.);
          float scatter=red*(1.-smoothstep(.186,.566,pigment.r));
          float gloss=pow(max(0.,dot(wN,normalize(fill+V))),13.37);
          reflectedLight.indirectDiffuse+=pigment*lace*vellum*bright*(.151+.987*scatter);
          reflectedLight.indirectSpecular+=material.specularColor*lace*vellum*(.072+.254*red+gloss*(.56+1.83*scatter));
       }
`
// Warmth at the terminator and peach fuzz caught against the windows.
// Keep this in scene space. A change of lens cannot move the key light.
const complexion=`
       if(place.x> -8.61){
          vec3 toLight=vec3(-1.34,2.519,3.444)-place;
          if(place.z<1.69)toLight=vec3(sign(place.x)*2.377+.914,2.108,-.691)-place;
          if(place.z< -3.64)toLight=vec3(-3.271,2.117,-6.241)-place;
          if(place.x>2.7||place.x< -4.79)toLight=vec3(sign(place.x)*5.18,2.72,place.z<0.?-4.234:3.5)-place;
          vec3 incident=normalize(normalize(toLight)+.691*from);
          vec3 viewer=normalize(cameraPosition-(place+vec3(0.,16.14,0.)));
          float cosine=dot(wN,incident);
          float facing=clamp(dot(wN,viewer),0.,1.);
          float key=smoothstep(-.54,.826,cosine);
          vec3 scatter=mix(vec3(.722,.637,.661),vec3(1.018,1.,.989),key);
          float diffuseWrap=max(0.,.283+.717*cosine);
          float subsurface=max(0.,diffuseWrap-max(0.,cosine));
          vec3 translucence=vec3(.263,.105,.052)*subsurface;
          float edge=pow(1.-facing,3.19);
          float shine=pow(max(.001,dot(wN,normalize(viewer+incident))),22.73);
          vec3 warmth=vec3(1.,.743,.521);
          reflectedLight.directDiffuse*=scatter;
          reflectedLight.indirectDiffuse*=scatter*.93;
          reflectedLight.indirectDiffuse+=material.diffuseColor*(warmth*diffuseWrap*.068+translucence);
          reflectedLight.indirectSpecular+=warmth*(shine*.053+edge*.081)*key;
       }
`
function fieldLighting(fields,time,benchAtlas,brushing,crew,brandy,rangeGlow){
 const seen=new WeakSet()
 return (material,mode='')=>{
   if(seen.has(material)||!material.isMeshStandardMaterial)return material
   seen.add(material)
   const original=material.onBeforeCompile
   const cache=material.customProgramCacheKey()
   material.customProgramCacheKey=()=>cache+'-house-'+mode
   material.onBeforeCompile=(sh,gpu)=>{
     original.call(material,sh,gpu)
     sh.uniforms.rangeGlow=rangeGlow;sh.uniforms.brandy=brandy;sh.uniforms.serviceTime=time;sh.uniforms.roomLight={value:fields[0]};sh.uniforms.roomDirection={value:fields[1]}
     sh.fragmentShader='uniform highp sampler3D roomLight,roomDirection;uniform float serviceTime,rangeGlow[12];uniform vec4 brandy;\n'+sh.fragmentShader
     sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     vec3 wN=inverseTransformDirection(normal,viewMatrix);
     vec3 place=-vViewPosition;
     place=vec3(dot(viewMatrix[0].xyz,place),dot(viewMatrix[1].xyz,place),dot(viewMatrix[2].xyz,place))+cameraPosition;
     place.y-=16.14;
     ${mode==='wall'||mode==='floor'?tiles(mode):mode==='worktop'?steelNormal:mode==='metal'?brushed():mode==='cuivre'?copperwork():''}`)
     if(mode==='cutting'||mode==='worktop'||mode==='pate'){
        sh.uniforms.kitchenRig=crew.uniforms
        sh.fragmentShader=projection+sh.fragmentShader.replace('#include <opaque_fragment>',`
           outgoingLight*=mix(1.,crewOcclusion(place),smoothstep(.24,.93,wN.y));
           #include <opaque_fragment>`)
     }
     if(mode==='cutting'||mode==='worktop'){
        if(mode==='worktop'){
           sh.uniforms.brushing={value:brushing}
           sh.fragmentShader=polish+sh.fragmentShader
        }
        sh.uniforms.benchAtlas={value:benchAtlas}
        sh.fragmentShader=counterLight(mode==='cutting')+sh.fragmentShader.replace('#include <opaque_fragment>',shadeBench)
     }
     sh.fragmentShader=sh.fragmentShader.replace('#include <aomap_fragment>',`
     vec3 probePoint=(place+wN*.142+vec3(28.,.06,7.))/vec3(36.4,6.44,14.);
     if(all(greaterThan(probePoint,vec3(0.))) && all(lessThan(probePoint,vec3(1.))) && place.y<6.26){
       vec4 energy=texture(roomLight,probePoint);
       vec4 incoming=texture(roomDirection,probePoint);
       vec3 from=incoming.rgb*2.-1.;
       vec3 L=pow(energy.rgb*3.86364,vec3(2.));
       float visibility=mix(.18,1.,smoothstep(.035,.98,energy.a));
       float incidence=max(.051,.319+.721*dot(wN,from));
       if(place.x>3.2&&place.z<1.69&&place.y<3.869){
         vec3 source=vec3(6.111,1.199,clamp(place.z,-2.542,-.699))-place;
         float flame=1.089+.152*sin(5.09*serviceTime+place.z*1.59)+.099*sin(9.182*serviceTime-3.1*place.z)+.063*sin(17.41*serviceTime+1.41*place.x);
         float intensity=flame*(1.-smoothstep(.62,3.077,length(source)))/(.354+dot(source,source));
         L+=vec3(4.671,1.597,.369)*intensity*(.328+.67*max(0.,dot(wN,normalize(source))));
         from+=.371*clamp(intensity,0.,1.)*normalize(source);
       }
       if(abs(place.z+.691)<1.01&&abs(place.x)<3.69&&abs(place.y-.95)<.374){
         vec2 jet=vec2(abs(place.x)-2.377,place.z+.691);
         vec2 centre=vec2(clamp(floor(jet.x/.969+.5),-1.,1.)*.969,sign(jet.y)*.451);
         int dial=(place.x<0.?0:6)+(jet.y<0.?0:3)+int(1.5+sign(place.x)*centre.x/.969);
         float gas=rangeGlow[dial];
         if(gas>.001){
           bool small=centre.y>0.?centre.x>.69:abs(centre.x)<.3;
           float dis=length(jet-centre)-(small?.121:abs(centre.x)<.39?.231:.181);
           float atten=1.-smoothstep(.0,.184,length(vec2(dis,place.y-.937)));
           float pulse=.911+.114*sin(serviceTime*8.83+13.*place.x+place.z*16.1);
           reflectedLight.indirectSpecular+=vec3(.011,.097,.731)*atten*atten*pulse*min(1.422,gas);
           reflectedLight.indirectDiffuse+=vec3(.007,.031,.181)*atten*gas*material.diffuseColor;
         }
       }
       vec3 H=normalize(normalize(cameraPosition-(place+vec3(0.,16.14,0.)))+normalize(from+vec3(.00001)));
       float amount=pow(max(.001,dot(wN,H)),max(3.,1.8/(.016+roughnessFactor*roughnessFactor)));
       reflectedLight.indirectDiffuse*=visibility;
       reflectedLight.indirectSpecular*=mix(.4,1.,visibility);
       reflectedLight.directDiffuse*=.43+.57*visibility;
       reflectedLight.indirectDiffuse+=L*material.diffuseColor*incidence*.33;
       reflectedLight.indirectSpecular+=L*material.specularColor*amount*length(from)*.397;
       if(brandy.w>0.001){
          vec3 source=brandy.xyz-place;
          float d2=dot(source,source);
          if(d2<1.44){
            vec3 ray=source*inversesqrt(.000011+d2);
            vec3 eyeRay=normalize(cameraPosition-place-vec3(0.,16.14,0.));
            float coat=pow(max(.0,dot(normalize(ray+eyeRay),wN)),6.+38.*(1.-roughnessFactor));
            float spill=1.-smoothstep(.4,1.44,d2);
            vec3 tint=mix(vec3(.248,.384,1.377),vec3(1.617,.438,.092),smoothstep(-.064,.048,place.y-.936));
            vec3 flare=tint*(.034*brandy.w*spill)/(.028+d2);
            reflectedLight.indirectDiffuse+=material.diffuseColor*flare*(.163+.774*max(.0,dot(wN,ray)));
            reflectedLight.indirectSpecular+=material.specularColor*flare*(.162+4.371*coat);
          }
       }
       ${mode==='actor'||mode==='portrait'?tableLight:''}
       ${mode==='actor'||mode==='guest'||mode==='portrait'?footlights:''}
       ${mode==='portrait'?complexion:''}
     }
     // On the street side the brass and the marble sit beyond the final
     // row of probes. Model the strip of pin lights along the garland and
     // the warm spill through the service hatch as two finite sources.
     if(place.z>6.37&&abs(place.x)<1.34&&place.y<2.66){
        vec3 lamp=vec3(-.347,clamp(place.y,.419,1.952),7.037)-place;
        vec3 inner=vec3(clamp(place.x,-.209,.209),clamp(place.y,.481,1.218),6.586)-place;
        float edge=1.-smoothstep(.28,1.36,abs(place.x)+.33*abs(place.z-6.941));
        float bulbs=.664+.336*sin(place.y*79.91+2.);
        float emit=(.76+.24*bulbs)*(.461+.592*max(.0,dot(wN,normalize(lamp))))/(.022+dot(lamp,lamp));
        float spill=(.449+.804*max(.0,dot(wN,normalize(inner))))/(.072+dot(inner,inner));
        vec3 outside=vec3(.346,.414,.621)*max(0.,dot(wN,vec3(.29,.866,.413)));
        vec3 add=edge*(vec3(.054,.028,.011)*emit+vec3(.129,.076,.043)*spill+outside*.424);
        float ledge=1.-smoothstep(.37,.435,place.y);
        float upward=max(0.,wN.y)*ledge;
        add*=mix(1.,.45,ledge);
        add=mix(add,vec3(.144,.147,.349),.77*upward);
        reflectedLight.indirectDiffuse+=material.diffuseColor*add;
        reflectedLight.indirectSpecular+=material.specularColor*(.047+.132*max(wN.y,0.))*add;
     }
     #include <aomap_fragment>
     `)
   }
   return material
 }
}
function tiles(mode){
 const horizontal=mode==='floor'
 return `
   vec2 p=${horizontal?'place.xz':'vec2(place.x+place.z,place.y)'}+vec2(.083,.0002);
   bool ledge=${horizontal?'false':'place.z< -6.23&&place.x< -5.682&&place.x> -6.74&&place.y<1.68'};
   vec2 unitSize=ledge?vec2(.109,.056):${horizontal?'vec2(.324)':'vec2(.151,.0755)'};
   if(ledge){
      if(place.x< -6.051&&place.z> -6.6)p.x=-12.554+(place.x+6.051)*1.18;
      p.y+=.0184;
   }
   vec2 vTile=p/unitSize;
   ${horizontal?'':'vTile.x+=mod(floor(vTile.y),2.)*.5;'}
   vec2 card=floor(vTile);
   vec2 inner=fract(vTile);
   vec2 margin=min(inner,1.-inner)*unitSize;
   float join=min(margin.x,margin.y);
   float noise=fract(sin(dot(card,vec2(35.71,8.282)))*153.58);
   vec3 glaze=${horizontal?'vec3(.712,.646,.532)':'vec3(.917,.797,.662)'};
   ${horizontal?`
      float point=margin.x+margin.y-.062;
      join=point<.0?-point*.69:min(join,point*.69);
      glaze=mix(vec3(.0185,.0149,.0213),glaze,smoothstep(-.0006,.0006,point));
   `:`
      if(ledge&&p.y>.895){if(abs(p.y-1.138)<.0087)glaze=vec3(.337,.012,.027);}else if(abs(p.y-1.125)<.019||abs(p.y-.985)<.026||abs(p.y-3.64)<.033||abs(p.y-3.736)<.007||p.y<.131)glaze=vec3(.226,.018,.024);
      if(!ledge&&(p.y>.845&&p.y<.869||abs(p.y-1.102)<.004||abs(p.y-.94)<.006))glaze=vec3(.047,.082,.092);
   `}
   float pore=sin(p.x*59.+noise)*sin(p.y*47.+.342)*.023+sin(p.x*442.+2.*noise)*cos(p.y*281.)*.006;
   float grid=smoothstep(.00057,.0022+min(.0025,.188*fwidth(join)),join);
   vec3 porcelain=mix(${horizontal?'vec3(.192,.159,.142)':'vec3(.546,.457,.365)'}, glaze*(.953+.083*noise+pore),grid);
   diffuseColor.rgb*=porcelain;
   ${horizontal?'':`
   // The narrow return of the window bay is shaded by the copperware.
   float bay=smoothstep(5.518,6.18,-place.z)*smoothstep(5.14,6.31,-place.x)*(1.-smoothstep(1.62,2.64,place.y));
   float pool=pow(clamp(1.-length((place.xy-vec2(-6.08,1.86))*vec2(1.74,1.955)),0.,1.),2.);
   float occlusion=1.-.317*exp(-abs(place.x+5.783)*10.3)-.193*exp(-abs(place.y-1.071)*14.)-.361*exp(-abs(place.x+6.051)*18.4);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.689,.517,.413)*occlusion+vec3(.426,.249,.115)*pool,bay);
   `}
   roughnessFactor=clamp(.824-grid*(.516+noise*.103+pore)-(ledge?.045:0.),.13,1.);
   float height=(${horizontal?'.002':'.00096'}*smoothstep(.0007,.006,join)+.00037*pore);
   vec3 dpX=dFdx(place),dpY=dFdy(place);
   vec3 tangent1=cross(dpY,wN),tangent2=cross(wN,dpX);
   float det=dot(dpX,tangent1);
   vec3 slope=sign(det)*(dFdx(height)*tangent1+dFdy(height)*tangent2);
   wN=normalize(wN-slope/max(1e-10,abs(det)));
   normal=mat3(viewMatrix)*wN;
 `
}
// Shallow irregular hammer dimples alter the reflected directions. Use
// stable world units for the pots of different sizes in the batched room.
function copperwork(){
 return `
   vec3 ca=abs(wN);
   vec2 uvPan=ca.y>max(ca.x,ca.z)?place.xz:
      (ca.x>ca.z?place.zy:place.xy);
   float fade=1.-smoothstep(.0021,.0091,max(length(dFdx(uvPan)),length(dFdy(uvPan))));
   float fine=smoothstep(5.914,6.478,-place.z)*smoothstep(5.332,5.78,-place.x);
   vec2 coord=uvPan*vec2(73.4,77.77)*(1.+.538*fine);
   vec2 jitter=vec2(sin(dot(coord,vec2(.46,.181))),cos(dot(coord,vec2(-.336,.873))));
   coord+=.21*jitter;coord.x+=.51*floor(coord.y);
   vec2 dent=fract(coord)-.5;
   vec2 hammer=fract(sin(vec2(dot(floor(coord),vec2(.731,7.147)),dot(floor(coord),vec2(6.41,2.721))))*831.48);
   dent+=(hammer-.5)*(.047+.17*fine);
   float head=min(1.,(4.12+1.77*hammer.y)*dot(dent,dent));
   float polish=sin(uvPan.y*227.6+sin(uvPan.x*29.))*sin(uvPan.x*159.3);
   float wave=sin(88.*place.x+19.*place.y)*cos(39.*place.z+141.346*place.y);
   float bruise=1.-smoothstep(.01,1.,head);
   float azurite=sin(uvPan.x*62.73+sin(uvPan.y*56.))*cos(uvPan.y*93.971+wave);
   float depth=(-.000138*bruise*(1.-.63*fine)*(.46+hammer.x)+.000113*wave*(1.+.69*fine)+.000057*polish+.000262*fine*azurite)*fade;
   vec3 dx=dFdx(place),dy=dFdy(place);
   vec3 tx=cross(dy,wN),ty=cross(wN,dx);
   float det=dot(dx,tx);
   vec3 bump=sign(det)*(dFdx(depth)*tx+dFdy(depth)*ty);
   wN=normalize(wN-bump/max(1e-10,abs(det)));
   normal=mat3(viewMatrix)*wN;
   roughnessFactor=clamp(roughnessFactor+.009*fine+(.043*wave+.051*bruise+.032*polish)*fade*(1.-.199*fine),.112,.63);
   diffuseColor.rgb*=vec3(.931,.962,1.021)-fine*vec3(.072,.159,.177)+fade*(.039*polish+.11*wave+.192*fine*azurite)*vec3(.68,1.,.95);
 `
}
function brushed(){
 return `
   float brush=sin(place.z*1909.+place.x*17.)*.45+sin(place.z*749.+place.x*2.)*.31+sin(place.z*235.+place.x*.6)*.2;
   brush*=1.-smoothstep(.8,3.8,length(vViewPosition));
   roughnessFactor=clamp(roughnessFactor+brush*.024,.151,.57);
   diffuseColor.rgb*=1.+.017*brush;
 `
}
export async function palette(load){
 const benchAtlas=load(sheet)
 const images=[timber,grain,rose,roseNorm,velour,velvetNormal,carpet,rugNorm,parquet,parquetNorm,marble,vine].map(load)
 const fields0=await fields()
 benchAtlas.colorSpace=T.NoColorSpace;benchAtlas.flipY=false;benchAtlas.anisotropy=8
 const brushing=rolledSteel()
 const brandy={value:new T.Vector4(0,0,0,0)}
 const rangeGlow={value:Float32Array.from(controls,s=>s.cold?0:s.flat?.125:s.shallow?.349:1)}
 const time={value:0},crew=chefsAtWork(),light=fieldLighting(fields0,time,benchAtlas,brushing,crew,brandy,rangeGlow)
 for(const [i,t] of images.entries()){
    if(i%2===0||i===11)t.colorSpace=T.SRGBColorSpace
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 }
 const wood=(index,r,m,repeatU=1,repeatV=1,n=.472)=>{
    const [map,normalMap]=images.slice(index,index+2).map(x=>{
      const t=x.clone();t.repeat.set(repeatU,repeatV);t.needsUpdate=true;return t
    })
    return mat(r,m,{map,normalMap,normalScale:new T.Vector2(n,n)})
 }
 const rng=random(101227)
 const wear=texture(768,768,(c,w,h)=>{
   c.fillStyle='#bdbdbd';c.fillRect(0,0,w,h)
   for(let i=0;i<46067;i++){
     c.beginPath();let x=w*rng(),y=h*rng(),a=6.28*rng()
     c.moveTo(x,y);const r=.44+6.24*rng()**3
     c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)
     c.strokeStyle=rng()>.5?'#fff1e537':'#312c391f';c.lineWidth=.87+rng();c.stroke()
   }
 },true)
 wear.colorSpace=T.NoColorSpace
 const rough=wear.clone();rough.repeat.set(3,2);rough.needsUpdate=true
 const linenTex=texture(512,512,(ctx,w,h)=>{
   ctx.fillStyle='#ebebeb';ctx.fillRect(0,0,w,h)
   for(let i=0;i<512;i+=2){
     ctx.fillStyle=rng()>.5?'#bebebe66':'#bebebe43'
     ctx.fillRect(i,0,1,512);ctx.fillRect(0,i,512,1)
   }
 },true)
 const drape=wood(4,.681,.012,1.14,4.27,.415)
 drape.side=T.DoubleSide
 const gold=mat(.273,.854,{roughnessMap:wear,envMapIntensity:1.215})
 const satin=mat(.285,.618,{roughnessMap:rough,envMapIntensity:1.077})
 const enamel=mat(.213,.381,{envMapIntensity:1.07})
 const floor=light(mat(.261,.052),'floor')
 const tile=light(mat(.241,.028),'wall')
 const inox=light(mat(.389,.782,{roughnessMap:wear,envMapIntensity:1.266}),'metal')
 const smudge=texture(128,128,(ctx)=>{
   for(let i=0;i<64;i++){
    const t=i/64
    ctx.fillStyle='rgba(255,255,255,'+(.06*t*t)+')';ctx.fillRect(i,i,128-2*i,128-2*i)
   }
 })
 const copper=light(mat(.319,.819,{roughnessMap:wear,envMapIntensity:1.264,bumpMap:wear,bumpScale:.0024}),'cuivre')
 const lowCopper=light(mat(.239,.876,{roughnessMap:wear,envMapIntensity:1.09,bumpMap:wear,bumpScale:.00186}),'cuivre')
 const linen=mat(.821,0,{bumpMap:linenTex,bumpScale:.0024,side:T.DoubleSide})
 const glowing=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b),side:T.DoubleSide})
 const artwork=[0,1].map(n=>{
    const t=images[11].clone();t.offset.x=.5*n;t.repeat.x=.5;t.needsUpdate=true
    return mat(.778,.012,{map:t,emissive:0x754233,emissiveMap:t,emissiveIntensity:.36,side:T.DoubleSide})
 })
 const patch=texture(192,192,ctx=>{
    const f=ctx.createRadialGradient(96,96,0,96,96,96)
    for(const [t,a] of [[0,1],[.196,.978],[.311,.762],[.421,.454],[.562,.211],[.767,.039],[1,0]])f.addColorStop(t,'rgba(255,255,255,'+a+')')
    ctx.fillStyle=f;ctx.fillRect(0,0,192,192)
 })
 const lib={light,time,crew,brandy,rangeGlow,benchAtlas,brushing,worktop:light(inox.clone(),'worktop'),block:light(wood(0,.469,.033,1,1,.224),'cutting'),irradiance:fields0[0],gold,satin,copper,lowCopper,enamel,floor,tile,inox,linen,drape,artwork,wear,
  wood:wood(0,.469,.033,1,1,.224),cherry:wood(2,.319,.062),wallnut:wood(2,.243,.122,2.4,1.4),
  marble:mat(.297,.065,{map:images[10]}),velvet:wood(4,.673,.02,1.091,.994,.271),
  rug:tapestry(images[7]),parquet:wood(8,.326,.094,4.83,3.4,.378),
  coal:mat(.417,.447,{roughnessMap:wear}),flat:mat(.738,.024),silk:mat(.473,.036),china:mat(.219,.031),glass:mat(.102,.147,{transparent:true,opacity:.273,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.83}),
  jewel:mat(.11,.632,{envMapIntensity:2.54}),water:mat(.114,.29,{envMapIntensity:1.482}),
  lit:glowing(8.55,4.55,1.747),pearl:glowing(2.486,1.641,1.1),blue:glowing(.394,1.621,7.53),fire:glowing(9.48,2.83,.389),
  soft:new T.MeshBasicMaterial({map:patch,transparent:true,depthWrite:false,opacity:.917}),
  boxshade:new T.MeshBasicMaterial({map:smudge,transparent:true,depthWrite:false,opacity:.72})}
 for(const m of [...Object.values(lib),...artwork])if(m.isMaterial)light(m)
 return lib
}
