import * as T from 'three'
import {court,curb,deck,glasshouse,lips} from './cour.js'
import {white} from './kit.js'
import {oldCopper} from '../surfaces.js'

// Leaded opaline glass above a winter garden. The traceries are fixed to
// the individual panes and dissolve as they become smaller than a pixel.
function opaline(){
 const mat=new T.MeshStandardMaterial({color:0x477471,metalness:.18,roughness:.224})
 mat.customProgramCacheKey=()=>'Opaline'
 mat.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 panePoint;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npanePoint=position;')
    sh.fragmentShader='varying vec3 panePoint;\n'+sh.fragmentShader
       .replace('#include <color_fragment>',`
       #include <color_fragment>
       vec2 p=panePoint.xz-vec2(2.852,78.953);
       vec2 side=abs(p);
       vec2 cell=vec2(side.x,side.y/.41858);
       vec2 uv=vec2(cell.x,fract(cell.y)-.5);
       // Two curved stems open into a rosette above each mullion.
       float join=sin(uv.x*4.278)*.173;
       float line=abs(abs(uv.y)-abs(join));
       float border=min(abs(1.358-side.x),abs(2.377-side.y));
       float disk=length(vec2(uv.x-.735,uv.y*.419));
       line=min(line,min(abs(disk-.079)*2.386,border*2.386));
       float vein=smoothstep(.002,.011+min(.041,.69*fwidth(line)),line);
       float frost=smoothstep(1.281,1.478,side.x)+smoothstep(2.23,2.51,side.y);
       float leaf=sin(uv.x*8.532)*.121-.04;
       float green=smoothstep(.042,.131,leaf)*smoothstep(.113,.158,abs(uv.y));
       float clear=1.-smoothstep(.068,.075,disk);
       float sunbeam=.51+.49*cos(p.y*7.506);
       float pattern=.37+.63*pow(sunbeam,1.419);
       vec3 amber=vec3(1.08,.497,.139)*(.524+pattern*.847);
       vec3 glass=mix(amber,vec3(.179,.593,.587),.25+.634*green);
       glass=mix(glass,vec3(1.566,.224,.038),clear);
       diffuseColor.rgb*=.116+vein*(.76+green*.347);
       diffuseColor.rgb+=vec3(.486,.556,.637)*frost;
       `)
       .replace('#include <emissivemap_fragment>',`
       #include <emissivemap_fragment>
       float edge=smoothstep(.021,.166,min(1.49-side.x,2.521-side.y));
       float lamp=.218+.873*max(0.,1.-side.x*.53)*(.671+.329*cos(3.757*side.y));
       totalEmissiveRadiance+=glass*vein*lamp*edge*(1.-.516*frost);
       `)
 }
 return mat
}
export function glassCourt(scene,k,scans,roofs,panels){
 const {box,bar,tube,put,oval,lump,sparkle,range}=k
 const {l,r,n,s,floor}=court,high=deck.level
 const iron=0x24363a,gold=0xbb8856,cornice=0xa39889
 const {x,z,w,d,top,rise,hx,hz}=glasshouse
 const brass=oldCopper(new T.MeshStandardMaterial({roughness:.419,metalness:.622}))
 range(53)
 // Mortar bed and the rendered brick reveal along the raised part of the roof.
 for(const [a,b,c,e] of lips){
   box(0xa69a9a,(a+b)*.5,(floor+high)*.5-.043,(c+e)*.5,b-a,high-floor-.075,e-c,scans.brick)
 }
 const corners=[[l,s],[r,s],[r,n],[l,n],[l,s]]
 for(let i=0;i<4;i++){
   const [X,Z]=corners[i],[Y,W]=corners[i+1],length=Math.abs(X-Y)+Math.abs(Z-W)
   const across=i%2===0
   const wall=(u,h,off)=>[X+(Y-X)*u+(W-Z)*off/length,h,Z+(W-Z)*u-(Y-X)*off/length]
   const frame=(c,u,y,off,width,height,depth,m)=>box(c,...wall(u,y,off),
      across?width:depth,height,across?depth:width,m)
   for(const [H,D,B,c] of [[.126,.15,.114,cornice],[.251,.09,.057,iron],[2.566,.075,.096,cornice],
      [2.629,.069,.139,gold],[2.752,.167,.153,iron],[2.884,.074,.093,cornice]]){
     frame(c,.5,floor+H,.007,length+.031,D,B,'bronze')
   }
   if(i===2)continue
   const count=across?3:6
   for(let j=0;j<count;j++){
      const u=(j+.5)/count
      if(wall(u,0,0)[2]<75.244&&!across)continue
      const a=(i+j*3)%4
      const glow=a===0||a===2
      const W=1.017
      frame(iron,u,floor+1.414,.018,W+.278,2.017,.061,brass)
      frame(0xac865e,u,floor+1.414,.051,W+.156,1.92,.042,brass)
      scans.pane(k,...wall(u,floor+1.414,.082),i<2?-1:1,W,1.774,
         (i+j)%2,glow?1.241+.19*a:.154+.17*a,.153+.171*a,!across)
      for(let t of [-1,0,1]){
         frame(iron,u+t*W/(2*length),floor+1.414,.092,.046,1.801,.036,brass)
         frame(iron,u,floor+t*.427+1.414,.093,W,.037,.025,brass)
      }
      for(let sign of [-1,1]){
         frame(cornice,u,1.414+sign*1.027+floor,.11,W+.377,.129,.247,scans.tile)
         frame(gold,u,1.414+sign*.975+floor,.179,W+.333,.033,.147,brass)
      }
      oval(white,...wall(u,floor+.466,.151),across?.601:.078,.059,across?.078:.601,scans.snow)
      if(glow)sparkle(...wall(u,floor+1.414,.107),1.74,.121,0xffae68)
   }
 }
 box(0x596074,curb.x,curb.y-.173,(n+s)*.5,.347,.108,s-n,brass)
 box(0x69524c,.341,22.983,75.599,.483,.034,.467,brass)
 // Elbow and downspout from the gravel court into the cast gutter.
 for(const Z of [curb.z0,curb.z1]){
    const a=[curb.x,curb.y,Z]
    const bottom=[curb.x,high-.373,Z]
    bar(0x745042,a,bottom,.16,brass)
    oval(0x99664c,...a,.092,.086,.091,brass)
    bar(0xa4815c,bottom,[curb.x,floor+.01,Z],.117,brass)
    for(let i=0;i<4;i++)tube(0xa47941,curb.x,floor+.35+i*.724,Z,.081,.078,brass)
 }
 const knee=[.918,high+.126,72.507]
 bar(0x875641,knee,[curb.x,high-.016,curb.z0],.179,brass)
 oval(0x9f6953,...knee,.103,.104,.11,brass)
 box(0x495052,(l+r)/2,floor-.058,(n+s)/2,r-l,.114,s-n,scans.tile)
 box(iron,x,(floor+top)*.5,z,w+.047,top-floor,d+.047,brass)
 for(const [y,W,H,c] of [[.043,.089,.061,0x29463e],[.113,.061,.043,gold],[.187,.105,.059,iron]])
    box(c,x,floor+y,z,w+W,H,d+W,brass)
 const pane=panels(),v=[[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]]
 const crest=([u,f])=>[x+Math.sign(u-x)*hx,top+rise,z+Math.sign(f-z)*hz]
 const foot=([u,f])=>[u,top,f]
 const between=(a,b,t)=>a.map((m,i)=>m+(b[i]-m)*t)
 for(let i=0;i<4;i++){
    const a=v[i],b=v[(i+1)%4]
    const A=foot(a),B=foot(b),C=crest(b),D=crest(a)
    pane.add(A,B,C,D)
    const seat=P=>[P[0],P[1]-.0173,P[2]]
    bar(iron,seat(A),seat(D),.037,brass,'box')
    bar(gold,seat(A),seat(B),.019,brass)
    const wide=i%2
    const count=wide?12:8
    for(let j=1;j<count;j++){
       const P=between(A,B,j/count),Q=between(D,C,j/count)
       if(wide)Q[2]=Math.max(z-hz,Math.min(z+hz,P[2]))
       bar(iron,seat(P),seat(Q),.01772,brass)
       for(let t of [0,.5,1])oval(gold,...seat(between(P,Q,t)),.014,.019,.014,brass)
    }
    const split=(t,width)=>bar(iron,seat(between(A,D,t)),seat(between(B,C,t)),width,brass)
    split(.5,.0184);split(.095,.0181)
 }
 const glass=pane.finish(scene,opaline())
 glass.name='Palm house · leaded glass';glass.layers.set(1)
 box(iron,x,top+rise-.0235,z,.087,.047,2*hz+.012,brass)
 for(let sign of [-1,1]){
    box(gold,x+.039*sign,top+rise-.008,z,.006,.017,2*hz+.007,brass)
 }
 range(0)
}
