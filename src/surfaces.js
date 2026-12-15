import {stripes,marquise as awning} from './paris/marquise.js'
// Object-space variation avoids repeating flat colors across the instanced kit.
// Work in linear light before the material is lit and tone mapped.
const noise=`
varying vec3 vSurface;
float seed2(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float softNoise(vec2 p) {
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(seed2(i),seed2(i+vec2(1,0)),f.x),mix(seed2(i+vec2(0,1)),seed2(i+1.),f.x),f.y);
}
float fbm(vec2 p) {return softNoise(p)*.54+softNoise(p*2.12)*.27+softNoise(p*5.54)*.12+softNoise(p*14.81)*.07;}
`
function pattern(m,key,source,rough='',finish='',disturb=''){
  m.customProgramCacheKey=()=>key
  m.onBeforeCompile=s=>{
   const vary=key==='gutter'?'varying float melt;\n':''
   s.vertexShader=(key==='gutter'?'attribute float waterLine;\n':'')+vary+'varying vec3 vSurface;\n'+s.vertexShader.replace('#include <project_vertex>',`
   vec4 pset=vec4(transformed,1.);
   #ifdef USE_INSTANCING
     pset=instanceMatrix*pset;
   #endif
   vSurface=(modelMatrix*pset).xyz;
   ${key==='gutter'?'vSurface.y=pset.x; vSurface.x=uv.x*2.-1.; melt=waterLine;':''}
   #include <project_vertex>`)
   s.fragmentShader=vary+noise+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+source)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough)
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+disturb)
   .replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>')
  }
  return m
}
export const gutter=m=>pattern(m,'gutter',`
  vec2 p=vSurface.xz;
  float grain=softNoise(p*vec2(184.,161.));
  float pour=fbm(p*vec2(5.14,1.45)),chips=fbm(p*vec2(61.,23.));
  // The flow polishes a narrow blue track in the bottom of the trough.
  // Accumulated rime is broken by a meniscus and occasional longitudinal
  // scratches, broad enough to survive a fast camera move.
  vec2 current=vec2(p.x-.442*melt,p.y);
  float seam=fbm(current*vec2(73.,.572));
  float rills=fbm(current*vec2(174.,3.671));
  float groove=current.x+.054*(pour-.5)+.024*(chips-.5);
  float wet=abs(groove)+.079*(chips-.5)+.053*(seam-.5);
  float apron=smoothstep(45.92,48.452,p.y)*(1.-smoothstep(53.69,53.71,p.y));
  float trail=1.-smoothstep(.161,.318,wet);
  float meniscus=1.-smoothstep(.002,.043,abs(wet-.241));
  float ice=trail*smoothstep(.087,.83,pour*.353+grain*.176+seam*.411+.081);
  float frost=smoothstep(.657,.806,abs(p.x)*.414+.27*pour+.178*chips+.2*grain)*smoothstep(.722,.99,abs(p.x));
  float worn=smoothstep(.317,.938,fbm(p*6.9)*.61+seam*.492+.13*grain);
  vec3 rolled=mix(vec3(.041,.027,.032),vec3(.084,.059,.069),worn);
  rolled=mix(rolled,vec3(.069,.12,.159),smoothstep(.672,.867,fbm(p*5.45)+.13*(chips-.5)));
  vec3 wornIce=mix(vec3(.034,.062,.15),vec3(.124,.176,.313),ice);
  wornIce*=.691+.42*rills+.218*smoothstep(.453,.638,rills);
  diffuseColor.rgb=mix(rolled,wornIce,.945*trail);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.521,.684,.91),frost*.954);
  diffuseColor.rgb*=.831+.214*chips+.12*grain;
  vec2 course=vec2(vSurface.y/.277,(53.46-p.y)*(24./6.988));
  course.x+=.52*mod(floor(course.y),2.);
  vec2 seams=abs(fract(course+.5)-.5);
  vec2 edge=1.-smoothstep(vec2(.005),vec2(.016)+fwidth(course),seams);
  vec2 detail=1.-smoothstep(vec2(.062),vec2(.611),fwidth(course));
  float lap=max(.728*edge.x*detail.x,edge.y*detail.y);
  float damp=fbm(vSurface.yz*vec2(2.171,5.134));
  vec3 slate=mix(vec3(.033,.043,.068),vec3(.071,.124,.203),.539*damp+.329*chips+.214*grain);
  slate*=.712+seed2(floor(course))*.35+.083*grain-.58*lap;
  float powder=smoothstep(.826,.947,abs(p.x)+.16*chips+.141*(pour-.59)+.088*(grain-.5));
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(slate,vec3(.491,.57,.784),powder),apron);
`,`roughnessFactor=mix(clamp(.381+.106*pour+.061*chips-.177*trail+.37*frost-.028*meniscus,.189,.817),.331+.381*damp+.219*powder,apron);`,`
  // Occlusion from the bridge opens onto a strip of cold skylight.
  vec3 eye=normalize(vViewPosition);
  vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
  float canopy=smoothstep(38.,39.9,p.y)*(1.-smoothstep(41.21,42.57,p.y));
  float sky=smoothstep(.15,.78,ray.y-.36*abs(ray.x)+.141*(seam-.5));
  float flare=pow(max(0.,dot(ray,normalize(vec3(.174,.541,-.862)))),24.);
  float fres=pow(clamp(1.-dot(eye,normal),0.,1.),2.);
  float bubble=smoothstep(.639,.835,grain*.397+chips*.281+rills*.46-.047*pour);
  vec3 blue=vec3(.073,.124,.236)*(.343+.847*sky+.24*rills)*(.297+.28*ice+.752*fres);
  blue+=flare*vec3(.203,.321,.581)*(.458+.791*sky)+vec3(.098,.176,.336)*bubble;
  float light=pow(max(.0,dot(ray,normalize(vec3(.783,.35,-.514)))),13.)
    +pow(max(.0,dot(ray,normalize(vec3(-.854,.426,-.296)))),16.);
  vec3 copperLight=vec3(.164,.094,.084)*(.063+.331*pow(abs(p.x),1.34)+light*(.561+.864*worn));
  outgoingLight*=.693-.144*trail;
  outgoingLight+=mix(copperLight,blue,trail)+.093*frost*vec3(.529,.734,1.);
  outgoingLight+=vec3(.039,.063,.106)*meniscus*(.291+bubble);
  // Broad reflections from the rows of tall windows both sides of the
  // alley break at the hammered joints. The hot line lives on the wall,
  // with the return of the lip reflecting the dark buildings above it.
  vec3 slope=inverseTransformDirection(normal,viewMatrix);
  float spread=abs(slope.x+.089*(chips-.5)+.117*(pour-.5));
  float velvet=smoothstep(.127,.421,spread)*(1.-smoothstep(.391,.902,spread));
  float tungsten=.113+.47*worn+.337*damp+.674*pow(.5+.5*cos(3.12*p.y+.743*pour),4.);
  float rivet=(53.653-p.y)*(20./25.103);
  float width=clamp(fwidth(rivet),.003,.618);
  float grooveLine=abs(fract(rivet+.5)-.5);
  float joint=(1.-smoothstep(.006,.012+.84*width,grooveLine))*min(1.,.021/width);
  float stain=1.-smoothstep(0.,.037+width,grooveLine);
  float side=abs(p.x);
  vec3 bounce=p.x>.0?vec3(.24,.127,.078):vec3(.158,.083,.067);
  outgoingLight+=bounce*tungsten*velvet*(.511+.49*worn)*(1.-.791*trail);
  outgoingLight*=1.-.536*smoothstep(.498,.877,side);
  outgoingLight+=vec3(.108,.118,.151)*smoothstep(.934,1.,side);
  outgoingLight+=vec3(.027,.026,.035)*worn*(1.-trail)*(.644+.692*sky);
  outgoingLight*=1.-(.877*joint+.291*stain)*(1.-.411*trail)*(1.-apron);
  outgoingLight*=1.-canopy*(.37-.154*trail);
  vec3 roof=outgoingLight*(.562-.165*lap)+diffuseColor.rgb*vec3(.163,.187,.263);
  outgoingLight=mix(outgoingLight,roof,apron);
`,`
  metalnessFactor=mix(.646-.34*trail,.147,apron);
  vec3 mirrorWarp=vec3(seam-.5,.423*(chips-.5),.336*(grain-.5))*(.086+.211*ice);
  mirrorWarp.x+=.071*(rills-.47)*trail;
  mirrorWarp=mix(mirrorWarp,vec3(.084*(damp-.54),.059*(grain-.5),.046*chips+.131*lap),apron);
  normal=normalize(normal+(mat3(viewMatrix)*mirrorWarp));
`)
export const oldCopper=m=>pattern(m,'copper',`
  vec2 loc=vec2(vSurface.x+vSurface.z,vSurface.y+vSurface.x*.266);
  float g=softNoise(loc*484.);
  float grit=fbm(loc*18.+.12*g);
  float waves=softNoise(loc*vec2(2.64,112.));
  float oxide=smoothstep(.598,.829,fbm(loc*4.35)+.49*(grit-.5)+.217*(g-.5));
  float scuff=smoothstep(.539,.862,.382*grit+.21*g+.458*waves);
  diffuseColor.rgb*=vec3(.7,.672,.643)+.295*waves+.505*grit+.627*scuff;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.077,.179,.151),oxide*.87);
`,`roughnessFactor=clamp(.173+.137*g+.161*grit+.336*oxide-.156*scuff,.171,.63);`,`
  outgoingLight+=vec3(.032,.009,.004)*scuff;
`,`
  normal=normalize(normal+mat3(viewMatrix)*vec3(g-.5,waves-.5,grit-.5)*.071);
`)
export const terracotta=m=>pattern(m,'terracotta',`
  vec2 loc=vec2(vSurface.x+vSurface.z,vSurface.y);
  float g=softNoise(loc*357.);
  float dust=fbm(loc*vec2(31.,17.));
  float tool=softNoise(vec2(loc.x*7.,loc.y*143.));
  float salt=smoothstep(.65,.86,dust*.536+softNoise(loc*9.)*.39+.139*g);
  diffuseColor.rgb*=vec3(.569,.518,.495)+.473*dust+.133*g+.196*tool;
  diffuseColor.rgb+=vec3(.167,.127,.103)*salt;
`,`roughnessFactor=.719+.191*g;`,` `,`
  normal=normalize(normal+mat3(viewMatrix)*vec3(dust-.5,g-.5,tool-.5)*.143);
`)
export const slate=m=>pattern(m,'slate',`
 vec2 sc=vSurface.xz;
 float n=fbm(sc*4.74),spl=fbm(sc*vec2(13.,6.));
 diffuseColor.rgb*=.52+n*.56+.32*spl;
`,`roughnessFactor=clamp(.11+.22*n+.13*spl,.11,.53);`)
export const wall=m=>pattern(m,'wall',`
 vec2 p=vec2(vSurface.x+vSurface.z,vSurface.y);
 float plaster=fbm(p*3.2),grain=softNoise(p*68.);
 diffuseColor.rgb*=.89+.32*(plaster-.5)+.11*grain;
 if(vSurface.y>3. && (abs(vSurface.x)>3.|| vSurface.z< -64.)){
   vec2 brick=vec2(p.x*.75+floor(p.y*1.72)*.5,p.y*1.72);
   vec2 box=abs(fract(brick)-.5);
   float joint=smoothstep(.48,.497,max(box.x,box.y));
   diffuseColor.rgb*=1.-joint*.29+.073*seed2(floor(brick));
 }
`)
export const linen=m=>pattern(m,'linen',`
  float edgeZ=${awning.z0},width=${awning.r},panels=${stripes}.;
  float fall=max(0.,${awning.top} - vSurface.y);
  vec2 p=vec2(vSurface.x,vSurface.z-vSurface.y*.469+fall*.51);
  float n=fbm(p*vec2(4.71,1.67));
  float thread=(.086*sin(p.x*2017.)+.071*sin(p.y*2218.))*(1.-smoothstep(.0005,.0023,length(fwidth(p))));
  float channel=abs(fract(vSurface.x*panels/(width*2.))-.5);
  float seam=(1.-smoothstep(.007,.019,channel))*smoothstep(.38,.66,fract((vSurface.z+fall)*80.))*(1.-smoothstep(.002,.008,fwidth(p.y)));
  float tint=softNoise(p*vec2(11.,1.12));
  float grime=fbm(p*68.);
  diffuseColor.rgb*=.673+.312*n+thread+.019*sin(p.x*121.)+.35*seam+.115*grime+.104*tint;
  diffuseColor.rgb*=1.-.177*exp(-channel*33.);
  if(vSurface.z>7.25&&vSurface.z<edgeZ+.044&&fall<.033&&abs(p.x)<width+.01){
    float grit=softNoise(p*146.),clump=fbm(p*vec2(16.,12.));
    float edge=smoothstep(width-.538,width,abs(p.x))+.91*smoothstep(edgeZ-.799,edgeZ,vSurface.z);
    float frost=smoothstep(.731,.856,n*.467+grit*.175+clump*.431+edge*.136);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.861,1.),frost);
  }
`,`roughnessFactor=.647+.161*n+thread;`,`
  // Warm transmitted light from the glazed oak frontage beneath the
  // hanging scallops, and the cool reflected band along the snowy hem.
  float skirt=smoothstep(.013,.149,fall);
  float landing=smoothstep(edgeZ-.51,edgeZ+.04,vSurface.z);
  float band=pow(max(0.,sin(1.57+vSurface.x*panels*1.570796/width)),.93);
  vec3 through=diffuseColor.rgb*vec3(.544,.229,.071)+vec3(.054,.007,.002);
  outgoingLight*=1.-.328*skirt;
  outgoingLight+=skirt*through*(.39+.61*band)+landing*vec3(.021,.018,.026)*(1.-skirt);
  outgoingLight+=diffuseColor.rgb*vec3(.291,.179,.109)*(.638+.362*tint);
`)
export const produce=m=>pattern(m,'produce',`
  vec2 p=vSurface.xz;
  float skin=fbm(p*21.);
  float pulp=fbm(p*vec2(34.,42.));
  diffuseColor.rgb*=.62+.28*skin+.45*pulp;
  if(abs(vSurface.z+78.04)<1.45&&abs(vSurface.x)<1.64){
    float glaze=pow(softNoise(p*6.),6.);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.066,.009),glaze*.79);
  }
`,`roughnessFactor=.135+.24*pulp;`)
// Signed walking paths keep the gravel, snow, lawn margins and avenue
// highlights on one opaque surface. There is no stack of coplanar decals.
export function streets(material,tower,lanes){
 const number=n=>Number(n).toFixed(4)
 const trace=lanes.map(l=>`{
 vec2 a=wx-vec2(${number(l.x)},${number(l.z)});
 vec2 b=vec2(${number(l.u)},${number(l.v)});
 float d=length(a-b*clamp(dot(a,b),0.,${number(l.d)}));
 avenue=min(avenue,d);
 }`).join('')
 return pattern(material,'snowstreet',`
  vec2 wx=vSurface.xz;
  vec2 park=wx-vec2(${number(tower.x)},${number(tower.z)});
  float avenue=9999.,snowBed=0.,warmPath=0.,stroke=0.,garden=0.;
  float wetPaving=0.;
  // Slush between wheel paths and soft reflected light from the paired
  // lanterns on the restaurant lane. All coordinates are in world metres.
  if(wx.y<10.&&wx.y>-30.&&wx.x>6.54&&wx.x<16.1){
     float block=smoothstep(-12.58,-8.31,wx.y);
     vec2 west=wx-vec2(mix(7.925,8.69,block),mix(-20.17,-.39,block));
     vec2 east=wx-vec2(mix(13.852,13.731,block),mix(-19.73,.328,block));
     vec2 end=smoothstep(vec2(7.291),vec2(10.13),abs(vec2(west.y,east.y)));
     west.y=mod(west.y+3.03,6.06)-3.03;
     east.y=mod(east.y+3.03,6.06)-3.03;
     float run=smoothstep(-29.931,-27.642,wx.y)*(1.-smoothstep(7.39,9.731,wx.y));
     vec2 d2=vec2(dot(west,west),dot(east,east));
     vec2 gas=exp(-d2*.237)*(1.-end);
     float grain=softNoise(wx*27.7),grit=fbm(wx*5.713);
     warmPath=run*dot(gas,vec2(1.012,1.087))*(.774+grit*.481);
     float edge=min(west.x,-east.x);
     float weather=fbm(wx*.914);
     float line=10.91+.365*sin(wx.y*.215)+.064*(weather-.5);
     float channel=abs(abs(wx.x-line)-.709)+.036*(grit-.5);
     float tyre=1.-smoothstep(.071,.144+fwidth(channel),channel);
     float drift=1.-smoothstep(.243,.831,edge+(weather-.52)*.6+(grit-.5)*.337);
     float dust=smoothstep(.594,.886,.461*grain+.157*weather+.421*grit);
     float salt=run*clamp(drift*(.53+.41*grain)+dust*.396+.074*weather,0.,1.)*(1.-.761*tyre);
     vec3 slush=mix(vec3(.247,.273,.31),vec3(.898,.824,.817),weather);
     wetPaving=run*smoothstep(.27,.793,grit*.417+weather*.537+.21*tyre);
     diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.32*tyre*run),slush,salt);
     snowBed=salt;
  }
  if(wx.y<-216.){
    ${trace}
    float edge=abs(avenue-7.51);
    float strip=1.-smoothstep(.07,.23+fwidth(avenue),edge);
    float treeLane=1.-smoothstep(1.62,2.03,edge);
    float lay=smoothstep(13.,23.1,avenue);
    float parkEdge=max(abs(park.x)-95.,abs(park.y-140.)-232.);
    garden=1.-smoothstep(-1.3,.2,parkEdge);
    snowBed=(.27+.73*treeLane)*smoothstep(3.9,5.4,avenue)*(1.-lay);
    if(garden>.0){
       float X=abs(park.x),Y=park.y;
       float lawns=max(max(X-17.8,3.4-X),max(82.-Y,Y-356.));
       float crossPath=abs(mod(Y-78.,56.57)-28.3)-21.7;
       float bedEdge=max(lawns,crossPath);
       float sideStrip=1.-smoothstep(27.,33.82,abs(X-58.));
       float border=1.-smoothstep(.082,.381,abs(bedEdge));
       float winding=min(abs(X-53.-13.717*sin(Y*.053)),abs(X-77.-9.384*sin(Y*.091+1.436)));
       float flank=smoothstep(1.873,3.517,winding)*sideStrip;
       flank*=smoothstep(58.,82.,Y);
       float lawn=1.-smoothstep(-.201,0.,bedEdge);
       float plazas=smoothstep(64.3,68.7,max(X,abs(Y)))*(1.-smoothstep(70.,79.,Y));
       float snowy=max(max(flank,lawn),plazas*smoothstep(1.03,3.681,abs(X-31.173*sin(Y*.022))));
       float dusk=smoothstep(63.,87.,Y)*.135;
       float paving=max(abs(sin(wx.x*.397)),abs(sin(wx.y*.397)));
       float scored=(1.-smoothstep(.0,.094,min(abs(sin(wx.x*1.783)),abs(sin(wx.y*1.783)))))*(1.-dusk)*(1.-smoothstep(55.,66.,max(X,abs(Y))));
       diffuseColor.rgb*=.724+.322*paving-.196*scored;
       snowBed=mix(snowBed,clamp(snowy*.826+dusk+.349*border,0.,1.),garden);
       float row=abs(X-22.3);
       float lamps=length(vec2(row,mod(Y-75.+4.8705,9.741)-4.8705));
       warmPath=garden*smoothstep(68.,76.,Y)*exp(-lamps*.277);
       stroke=border;
    }
    warmPath=max(warmPath,(1.-garden)*exp(-.234*edge)*(1.-lay));
    float clump=fbm(wx*2.39),weather=softNoise(wx*19.);
    float scatter=fbm(wx*.486);
    float fluff=clamp(snowBed*1.38+clump*.326+scatter*.21+weather*.13-.52,0.,1.);
    vec3 gravel=mix(vec3(.069,.048,.043),vec3(.158,.112,.084),clump);
    vec3 snow=mix(vec3(.294,.328,.438),vec3(.713,.783,.893),.15+.2*weather+.5*scatter+.15*clump);
    float lawn=1.-smoothstep(.02,.371,scatter);
    snow=mix(snow,vec3(.079,.119,.058),.713*lawn*smoothstep(73.,92.,park.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,gravel,.661*garden*smoothstep(65.,87.,park.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,snow,fluff);
    diffuseColor.rgb+=vec3(.231,.147,.083)*max(strip*(1.-garden),stroke);
    snowBed=fluff;
  }
 `,`
    roughnessFactor=mix(mix(roughnessFactor,.176,wetPaving),.846,snowBed);
 `,`
    outgoingLight+=vec3(.37,.146,.039)*warmPath;
    outgoingLight*=1.-.594*smoothstep(193.,662.,length(cameraPosition-vSurface))*smoothstep(15.,47.,vSurface.y);
 `)
}
// Fine-grained Paris limestone. Beds run through the return corner, while
// dark run-off and pale salt deposits descend from the flashing.
export const ashlar=(m,blocks=true)=>pattern(m,blocks?'Pierre':'Clé',`
  vec2 p=vec2(vSurface.x+vSurface.z-73.695,vSurface.y-23.);
  float grit=softNoise(p*326.);
  float calcaire=fbm(p*21.13);
  float staining=fbm(p*vec2(2.412,1.761)+calcaire*.21);
  float runOff=fbm(p*vec2(33.57,2.61)+staining*.243);
  float pits=smoothstep(.754,.894,grit*.832+calcaire*.213+.119*(staining-.5));
  float salt=smoothstep(.684,.797,.462*calcaire+.369*staining+.174*grit);
  float damage=clamp(grit*.35+.292*calcaire+.582*runOff-.094,0.,1.);
  float stainingEdge=smoothstep(1.037,2.216,p.y+vSurface.x*.43+.516*calcaire);
  vec2 warp=p+vec2(.0039*calcaire+.00251*softNoise(p*121.),.0066*calcaire+.00171*grit);
  float row=floor(warp.y*3.721);
  float span=.642+.238*seed2(vec2(row,9.7));
  vec2 mortar=vec2(warp.x/span+.5*mod(row,2.)+.121*seed2(vec2(5.,row)),warp.y*3.721);
  vec2 drift=fract(mortar)-.5;
  vec2 dist=(.5-abs(drift))*vec2(span,.268745);
  float join=min(dist.x,dist.y);
  float feather=min(.00637,.728*fwidth(join));
  float flange=join-.00428*damage;
  float joint=${blocks?'1.-smoothstep(.00086-feather,.00242+feather,flange)':'0.'};
  float edge=${blocks?'1.-smoothstep(.00126,.00836,flange)':'0.'};
  float hue=${blocks?'seed2(floor(mortar))':'.553'};
  vec3 limestone=mix(vec3(.764,.775,.789),vec3(1.079,1.034,.967),hue);
  float shadow=1.-joint*.686-.189*edge;
  diffuseColor.rgb*=limestone*(.75+.214*calcaire+.132*grit+.211*staining-.528*pits);
  diffuseColor.rgb*=1.-.365*stainingEdge*runOff-.36*(1.-smoothstep(.091,.311,p.y+staining*.094));
  diffuseColor.rgb=diffuseColor.rgb*shadow+vec3(.064,.061,.056)*salt;
`,`
  roughnessFactor=.67+.194*damage+.092*joint;
`,`
  outgoingLight*=1.-.473*joint;
`,`
  vec3 seam=normalize(vec3(sign(drift.x),sign(drift.y),-sign(drift.x))*
    (dist.x<dist.y?vec3(.864,0.,.864):vec3(0.,1.,0.)));
  vec3 detail=vec3(grit-.5,calcaire-.5,damage-.5)*.172;
  normal=normalize(normal+mat3(viewMatrix)*(detail+seam*edge*(.557+damage*.382)));
`)


// Channels have a luminous interior wall and a rubbed brass top. Light from
// the glass falls off with distance to the nearest two sockets along a stroke.
export function channelMetal(m){
 pattern(m,'pressed-brass',`
    vec2 plane=vec2(vSurface.x-vSurface.z*.31,vSurface.y+vSurface.z*.92);
    float seed=softNoise(plane*127.);
    float rubbed=fbm(plane*6.1+.074*seed);
    float score=softNoise(vec2(vLamp.x*1.53,419.*vLamp.z+seed*.79));
    float oxide=smoothstep(.573,.881,rubbed+.31*(seed-.5)+.114*score);
    float enamel=1.-vLamp.w;
    float wear=.467+.529*rubbed+.272*seed+.237*score;
    float edge=smoothstep(.169,.188,vLamp.z);
    diffuseColor.rgb*=wear*(.728+.259*edge);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.059,.112,.079),oxide*vLamp.w*.611);
    vec2 p=vec2(fract(vLamp.x+.5)-.5,vLamp.y);
    float d2=dot(vec2(p.x*.276,p.y),vec2(p.x*.276,p.y));
    float f=1./(1.+d2*104.);
    float glow=smoothstep(.038,.188,vLamp.z)*f;
    float seat=smoothstep(.00637,.00956,d2);
    diffuseColor.rgb*=1.-enamel*.617*(1.-seat);
 `,`
    roughnessFactor=clamp(.319+.169*oxide+.041*seed+.144*(1.-score)+enamel*.056,.248,.721);
 `,`
    vec3 fire=vec3(1.,.366,.122);
    float used=glow*(.813+.268*wear);
    outgoingLight*=.67+.079*wear;
    outgoingLight+=fire*used*(.153+.417*enamel*seat+.161*edge);
    outgoingLight+=diffuseColor.rgb*vec3(.267,.178,.093);
 `,`
    normal=normalize(normal+mat3(viewMatrix)*vec3(score-.5,rubbed-.5,seed-.5)*.041);
 `)
 const build=m.onBeforeCompile
 m.onBeforeCompile=sh=>{
   build(sh)
   sh.vertexShader='attribute vec4 lampField; varying vec4 vLamp;\n'+sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLamp=lampField;')
   sh.fragmentShader='varying vec4 vLamp;\n'+sh.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=mix(.173,.689,vLamp.w);')
 }
 return m
}

