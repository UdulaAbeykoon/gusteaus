import * as T from 'three'
import {texture} from '../materials.js'
import {random} from '../map.js'

// Scale-independent line work for an original repeating woven damask.
// Counterchange the two rosettes and leave the intervening ground dark.
function draw(ctx,w,h){
 ctx.fillStyle='#701b28';ctx.fillRect(0,0,w,h)
 const path=(d,c,f='',width=2)=>{
    const p=new Path2D(d)
    if(f){ctx.fillStyle=f;ctx.fill(p)}
    if(c){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke(p)}
 }
 const ring=(r,c,width)=>{
   ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2)
   ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke()
 }
 const petal='M0 -4 C-49 -35 -31 -74 0 -99 C31 -74 49 -35 0 -4'
 const spray='M-4 -95 C-64 -162 -9 -192 -14 -231 C-9 -217 21 -208 15 -183 C5 -157 -17 -169 -21 -142 C-31 -121 -7 -119 -4 -95'
 const eye='M0 -104 C-27 -143 -1 -153 0 -175 C1 -153 27 -143 0 -104'
 const leaf='M0 0 C-23 -33 -41 -23 -51 -47 Q-62 -32 -51 -19 Q-64 -20 -72 -46 Q-91 -12 -48 -5 Q-69 -4 -84 -28 Q-90 1 -49 4 Q-20 -2 0 0'
 ctx.lineJoin='round';ctx.lineCap='round'
 ctx.save();ctx.scale(w/1024,h/1024)
 for(let j=-1;j<=3;j++)for(let i=-1;i<=3;i++){
    ctx.save()
    ctx.translate(512*i,512*j)
    const type=!!((i+j)%2)
    const dim=type?'#5d1526':'#641625',c=type?'#aa5344':'#992f36',light=type?'#c77b55':'#b25446'
    ring(119,dim,7);ring(96,c,3);ring(87,light,2.1)
    for(let k=0;k<8;k++){
       ctx.rotate(Math.PI/4)
       ctx.save();ctx.scale(.935,.904)
       path(petal,dim,k%2?c:light,5)
       ctx.scale(.435,.699);path(petal,'#75202c',dim,4);ctx.restore()
       if(k%2===0){
          path(eye,c,dim,5)
          ctx.save();ctx.scale(.538,.949);path(eye,null,light);ctx.restore()
       }else{
          path(spray,dim,c,3)
          path('M-8 -94 C-41 -150 -4 -159 -7 -199',light,'',3)
          path('M-5 -126 C-29 -209 -95 -182 -88 -149 C-81 -128 -54 -143 -66 -155 C-75 -156 -76 -142 -67 -147',c,'',7)
          ctx.save();ctx.translate(-29,-163);ctx.rotate(.757);ctx.scale(.665,.588);path(leaf,dim,c);ctx.restore()
       }
    }
    for(let k=0;k<4;k++){
      ctx.rotate(Math.PI*.5)
      for(const s of [-1,1]){
         ctx.save();ctx.scale(s,1)
         path('M0 -249 C-21 -210 -127 -174 -140 -110 C-177 -89 -224 -60 -249 0',dim,'',21)
         path('M0 -249 C-21 -210 -127 -174 -140 -110 C-177 -89 -224 -60 -249 0',c,'',7)
         path('M0 -234 C-42 -187 -105 -188 -111 -87 C-160 -87 -207 -25 -230 0',light,'',2)
         ctx.translate(0,-212);ctx.rotate(-.682)
         path(leaf,dim,c,3)
         ctx.restore()
      }
      ctx.save();ctx.translate(0,-255)
      ctx.rotate(Math.PI*.25)
      for(let n=0;n<4;n++){ctx.rotate(Math.PI/2);ctx.save();ctx.scale(.403,.416);path(petal,dim,light,3);ctx.restore()}
      ring(11,'#d89a61',6)
      ctx.restore()
    }
    ring(26,dim,17);ring(19,light,7);ring(7,c,9)
    ctx.restore()
 }
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    ctx.save();ctx.translate(256+i*512,256+j*512)
    for(let t=0;t<4;t++){
      ctx.rotate(Math.PI/2)
      path('M-130 -1 Q-18 -15 0 -129 Q18 -15 130 -1','#5d1422','',8)
      path('M-104 0 Q-17 -9 0 -105 Q17 -9 104 0','#aa4e42','',4)
      ctx.save();ctx.scale(.53,.754);path(petal,'#5b1323','#9b3736',5);ctx.restore()
    }
    ring(12,'#ad5d46',7);ctx.restore()
 }
 ctx.restore()
 const rand=random(1775)
 for(let i=0;i<98011;i++){
   ctx.fillStyle=rand()<.551?'rgba(255,182,99,.106)':'rgba(30,3,18,.23)'
   ctx.fillRect(rand()*w,rand()*h,rand()*2+.712,rand()*3.6+1)
 }
}

// Use world-space coordinates across the separate pieces around the lift.
// Each repeat is 94 cm wide. At rat height a finer weave is visible.
export function tapestry(normal){
 const weave=texture(1536,1536,draw,true)
 const rug=new T.MeshStandardMaterial({map:weave,normalMap:normal,
  normalScale:new T.Vector2(.448,.448),roughness:.908,metalness:0})
 rug.customProgramCacheKey=()=>'woven-damask'
 rug.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 worldRug;\n'+s.vertexShader.replace('#include <project_vertex>',`
     vec4 world=vec4(transformed,1.);
     #ifdef USE_INSTANCING
       world=instanceMatrix*world;
     #endif
     worldRug=(modelMatrix*world).xyz;
     vMapUv=(worldRug.xz+vec2(17.96,0.))/.941;
     vNormalMapUv=worldRug.xz*2.27;
     #include <project_vertex>`)
   s.fragmentShader='varying vec3 worldRug;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 yarn=worldRug.xz;
     float closeUp=1.-smoothstep(.0008,.0024,max(fwidth(yarn.x),fwidth(yarn.y)));
     float stitch=sin(yarn.x*2812.)*cos(yarn.y*3826.);
     float thread=.24*stitch*closeUp;
     float fibres=texture2D(normalMap,yarn*2.27).r;
     float lit=.951+.31*(fibres-.5)+thread;
     vec3 dye=mix(vec3(.169,.009,.027),diffuseColor.rgb,.524);
     float border=abs(yarn.y);
     float grade=1.-smoothstep(1.147,1.29,border);
     float gold=(1.-smoothstep(.005,.011,abs(border-1.142)))+.48*(1.-smoothstep(.003,.013,abs(border-1.107)));
     vec2 tile=(yarn-vec2(-17.96,0.))/vec2(5.8,33.);
     vec2 foot=(fract(tile+.5)-.5)*vec2(5.8,33.);
     float medallion=1.-smoothstep(.071,1.19,length(foot));
     vec3 baseDye=mix(dye*.834,dye,grade);
     baseDye=mix(baseDye,vec3(.537,.217,.083),.68*gold);
     diffuseColor.rgb=baseDye*lit*(.676+grade*.19+.26*medallion);
   `).replace('#include <opaque_fragment>',`
     float fuzz=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
     outgoingLight+=fuzz*vec3(.026,.003,.0046)*lit;
     #include <opaque_fragment>`)
 }
 return rug
}
