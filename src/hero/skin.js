// Close-up materials. All skin detail is expressed in local coordinates so
// pores, striations and the pink line of each ear move with the anatomy.
const pore=`
 float grainHash(vec3 p){
   p=fract(p*vec3(.0973,.103,.0854));
   p+=dot(p,p.yxz+19.17);
   return fract((p.x+p.y)*p.z);
 }
 float cell(vec3 p){
   vec3 a=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   vec3 i=vec3(1.,0.,0.);
   vec3 j=i.yxy,k=i.yyx;
   return mix(mix(mix(grainHash(a),grainHash(a+i),f.x),mix(grainHash(a+j),grainHash(a+i+j),f.x),f.y),
     mix(mix(grainHash(a+k),grainHash(a+i+k),f.x),mix(grainHash(a+j+k),grainHash(a+1.),f.x),f.y),f.z);
 }
`
function detail(material,key,colour,light,surface='',shared=''){
 material.customProgramCacheKey=()=>key
 material.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec2 tissueUV; varying vec3 localPoint,tissueNormal;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPoint=position;tissueNormal=normal;tissueUV=uv;')
    sh.fragmentShader='varying vec2 tissueUV; varying vec3 localPoint,tissueNormal;\n'+shared+sh.fragmentShader
     .replace('#include <color_fragment>','#include <color_fragment>\n'+colour)
     .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+surface)
     .replace('#include <opaque_fragment>',light+'\n#include <opaque_fragment>')
 }
}
function ear(m){
 m.roughness=.731
 if(!m.name.startsWith('Petal')){
    m.emissive.set(0x83162d);m.emissiveIntensity=.159
    if(m.name==='Blush')m.color.set(0xd96a77)
    return
 }
 m.emissive.set(0x861826);m.emissiveIntensity=.095
 detail(m,'pinna-'+m.name,`
   float flush=cell(localPoint*24.51);
   vec2 foldUV=vec2(localPoint.x*${m.name.endsWith('R')?'1.':'-1.'},localPoint.y);
   vec2 cellUV=foldUV-vec2(.047,.111);
   cellUV.x-=cellUV.y*.463;
   float thinness=tissueUV.x;
   // Keep vessels under the surface. The two branches share the same
   // trunk and fade into the thin membrane near the rim.
   float phase=foldUV.y*29.7+flush*.794;
   float branch=foldUV.x-.32*foldUV.y+.038+.014*sin(phase)+.0034*sin(phase*3.36);
   float lateral=max(.0,foldUV.y-.077);
   float beds=min(abs(branch),min(abs(branch-lateral*.45),abs(branch+lateral*.509)));
   float helix=foldUV.x+.113-.91*foldUV.y+.223*(.051-foldUV.y)+.0041*sin(72.*foldUV.y);
   float concha=exp(-abs(helix)*91.)*(1.-smoothstep(.076,.194,foldUV.y))*
        smoothstep(.019,.081,foldUV.y);
   float thickness=.0031*(1.-.81*smoothstep(.023,.239,foldUV.y));
   float vessels=(1.-smoothstep(.001,.002+thickness+.005*length(fwidth(foldUV)),beds))*
       (1.-smoothstep(.067,.25,foldUV.y))*(1.-smoothstep(.005,.019,length(fwidth(foldUV))));
   float rim=1.-smoothstep(.191,.947,thinness);
   float earSide=1.-smoothstep(.379,.489,tissueUV.y);
   float cartilage=smoothstep(.37,.81,thinness)*(1.-smoothstep(.82,.98,thinness));
   float hem=smoothstep(.835,.979,thinness);
   float lobule=smoothstep(-.049,.104,localPoint.y+.274*cellUV.x);
   diffuseColor.rgb*=mix(vec3(1.015,.934,.963),vec3(.859,1.069,1.041),flush);
   diffuseColor.rgb*=1.-.187*cartilage;
   diffuseColor.rgb*=mix(vec3(.996,1.,.983),vec3(.529,.483,.532),earSide);
 `,`
   vec3 E=normalize(vViewPosition);
   float edge=pow(max(0.,1.-abs(dot(normal,E))),1.711);
   float back=.1;
   #if NUM_DIR_LIGHTS > 0
     back+=max(0.,dot(-normal,directionalLights[0].direction));
   #endif
   outgoingLight+=vec3(.239,.121,.152)*edge*(.731+.269*flush);
   outgoingLight+=vec3(.217,.054,.063)*back*(.193+.807*rim);
   // The bowl is thin, translucent towards the centre and much denser
   // where it meets the skull. Keep the rolled cartilage in silhouette.
   float membrane=smoothstep(.017,.194,localPoint.y-.087*cellUV.x);
   outgoingLight+=vec3(.471,.11,.135)*(.194+.806*rim)*(1.-.724*earSide);
   outgoingLight+=vec3(.314,.117,.109)*membrane*rim*(.794+flush*.336)*(1.-.816*earSide);
   outgoingLight+=vec3(.102,.076,.088)*hem*lobule;
   float crease=exp(-abs(thinness-.806)*15.);
   outgoingLight*=1.-.298*crease*(1.-.673*membrane)*(1.-earSide);
   outgoingLight+=vec3(.337,.108,.103)*back*(.561+.439*flush)*(1.-.92*hem);
   outgoingLight*=1.-.27*smoothstep(.029,.111,-cellUV.x);
   outgoingLight*=.762+.238*lobule;
   outgoingLight*=vec3(.982,.971,1.018)-vessels*vec3(.039,.214,.119);
   outgoingLight*=1.-.097*rim;
   outgoingLight+=vec3(.166,.036,.056)*(1.-.68*hem)*(.27+.73*back);
   outgoingLight*=1.-.151*earSide*(1.-hem);
   outgoingLight*=1.-.472*concha*(1.-earSide);
   outgoingLight+=vec3(.184,.063,.081)*exp(-abs(helix+.027)*68.)*lobule*
       (1.-smoothstep(.089,.168,foldUV.y))*(1.-earSide);
 `,'',pore)
}
function nose(m){
 m.roughness=.615;m.emissive.set(0x8e303b);m.emissiveIntensity=.134
 detail(m,'snout',`
   vec3 p=localPoint;
   vec2 hollow=(vec2(abs(p.x),p.y)-vec2(.038,-.053))*vec2(77.,79.);
   float shadow=exp(-dot(hollow,hollow))*smoothstep(.031,.056,-p.z);
   float skinA=cell(p*78.),skinB=cell(p*237.);
   float high=1.-smoothstep(.002,.006,length(fwidth(p)));
   diffuseColor.rgb*=mix(vec3(.891,.81,.834),vec3(1.121,1.176,1.126),skinA);
   diffuseColor.rgb*=1.+(skinB-.5)*high*.279;
   diffuseColor.rgb*=1.-shadow*vec3(.118,.224,.181);
   float ridge=smoothstep(.013,.071,p.y);
   float bridge=smoothstep(-.035,.071,p.y+p.z*.03);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.058,.038,.081),bridge*.963);
   diffuseColor.rgb+=vec3(.027,.008,.012)*ridge;
   float septum=exp(-p.x*p.x/.000011)*smoothstep(.026,.073,-p.y);
   diffuseColor.rgb*=1.-.103*septum;
 `,`
   float edge=pow(max(.0,1.-abs(dot(normal,normalize(vViewPosition)))),2.217);
   outgoingLight+=(.285+.715*edge)*vec3(.209,.048,.071)*(1.-.371*shadow)*(1.-.606*bridge);
   outgoingLight*=mix(vec3(.972,.829,.908),vec3(.417,.502,.574),bridge);
   outgoingLight+=edge*vec3(.216,.143,.102)*(1.-bridge)*smoothstep(-.011,.061,-p.y);
 `,`
   vec2 tilt=vec2(dFdx(skinB),dFdy(skinB));
   normal=normalize(normal+high*vec3(tilt*.196,0.));
   roughnessFactor=clamp(.526-.142*skinA+.146*skinB,.346,.648);
 `,pore)
}
function paws(m){
 m.roughness=.679;m.emissive.set(0xac343b);m.emissiveIntensity=.102
 detail(m,'pads',`
   float crease=sin(localPoint.z*325.+localPoint.x*111.)*.5+.5;
   diffuseColor.rgb*=.899+.179*cell(localPoint*94.)+.036*crease;
 `,`
   float wrap=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
   outgoingLight+=vec3(.183,.054,.062)*(.193+.807*wrap);
   outgoingLight*=vec3(.91,.993,1.033);
 `,'',pore)
}
function eye(m){
 if(m.name==='Hazel'){
   m.roughness=.291;m.metalness=.087
   detail(m,'hazel',`
      vec2 p=localPoint.xy/.045;
      float radius=length(p);
      float a=atan(p.y,p.x);
      float grain=.533*sin(55.*a+radius*.63)+.242*sin(123.*a+radius*1.71)+.124*sin(89.*a+.674);
      float limbus=smoothstep(.838,1.,radius);
      vec3 brown=mix(vec3(.29,.086,.029),vec3(.091,.027,.013),smoothstep(-.95,.47,p.y));
      diffuseColor.rgb=mix(brown*(1.+.237*grain),vec3(.014,.008,.011),limbus);
    `,`
      outgoingLight+=vec3(.058,.019,.009)*max(0.,-p.y)*(1.-limbus);
    `)
 }else if(m.name==='Espresso'){
   m.color.set(0x1d1016);m.roughness=.238
   detail(m,'pupil','',`
      vec3 v=reflect(-normalize(vViewPosition),normal);
      float thin=smoothstep(.444,.8,v.y)*(1.-smoothstep(.801,.977,v.y));
      outgoingLight+=vec3(.041,.053,.071)*thin;
   `)
 }else if(m.name==='White'){
   m.color.set(0xfff8f0);m.roughness=.261
   m.emissive.set(0xae8076);m.emissiveIntensity=.132
   detail(m,'sclera',`
     vec2 eye=localPoint.xy/vec2(.094,.091);
     float edge=smoothstep(.642,1.,length(eye));
     diffuseColor.rgb*=1.-edge*vec3(.104,.218,.171);
     diffuseColor.rgb*=1.-smoothstep(.218,.971,eye.y)*.187;
   `,'')
 }else if(m.name==='Catchlight'){
   m.emissive.set(0xfffaf2);m.emissiveIntensity=2.26
 }
}
export function tissue(m,residue,mark){
 if(/Petal|EarBase|InnerEar|EarRim|Blush|Vein/.test(m.name))ear(m)
 else if(m.name==='Mulberry')nose(m)
 else if(m.name==='Rose'||m.name==='Fingers')paws(m)
 else if(m.name==='Whisker'){
   m.transparent=true;m.opacity=.887;m.depthWrite=false
   m.emissive.set(0xb4b0ae);m.emissiveIntensity=.63
 }else eye(m)
 if(!residue||!['Fingers','Rose','Mulberry'].includes(m.name))return
 const snout=m.name==='Mulberry'
 const prior=m.onBeforeCompile
 m.onBeforeCompile=(shader,gpu)=>{
    prior.call(m,shader,gpu)
    shader.uniforms.residue=residue
    shader.uniforms.cookMark=mark
    shader.fragmentShader='uniform vec4 residue; uniform vec2 cookMark;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       float dirt=cell(localPoint*44.3);
       float flour=residue.x*smoothstep(.163,.779,dirt)*${snout?'.549':'.93'};
       float wine=residue.y*${snout?'0.':'.87'};
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.128,.006,.021),wine*(.543+.391*dirt));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.947,.856,.713),flour);
       ${snout?`
       vec2 traceXY=localPoint.xy;
       float smear=length((traceXY-vec2(-.022,-.012))*vec2(29.,39.));
       float fleck=length((traceXY-vec2(.019,-.026))*vec2(86.,117.));
       float daub=(1.-smoothstep(.676,1.22,min(smear,fleck)+.426*(dirt-.5)))*smoothstep(.013,.052,-localPoint.z);`:`
       float daub=smoothstep(.239,.769,dirt)*smoothstep(.018,.093,-localPoint.z-.414*localPoint.y);`}
       vec2 paint=cookMark*daub;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.991,.865,.629),paint.x);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.596,.028,.006),paint.y);
       roughnessFactor=mix(roughnessFactor,.24,.72*max(wine,max(residue.z,residue.w)));
      `).replace('#include <lights_physical_fragment>',`
       roughnessFactor=mix(roughnessFactor,.209,max(paint.x,paint.y));
       #include <lights_physical_fragment>`)
 }
}
