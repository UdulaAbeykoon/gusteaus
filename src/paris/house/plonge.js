import * as T from 'three'
import {beadRadius,tapRest} from '../cuisine/basin.js'
import {texture} from '../materials.js'
import {tagProp} from './mise.js'
import {sinks} from './mise.js'
import {hue} from './palette.js'
import {tau} from './workshop.js'

// Cut the steel sheet around each bowl. The grate drops into the rolled
// edge. Its rails are exactly flush with the adjacent work surface.
export function cutSinks(x,z,w,d,sheet){
 const near=z+d*.5,far=z-d*.5
 let left=x-w*.5
 function panel(l,r,f,b){
    if(r-l>.0001&&f-b>.0001)sheet((l+r)*.5,(f+b)*.5,r-l,f-b)
 }
 for(const sink of sinks){
    const L=sink.x-sink.w*.5,R=L+sink.w
    if(L<left||R>x+w*.5)continue
    panel(left,L,near,far)
    panel(L,R,near,sink.back+sink.d)
    panel(L,R,sink.back,far)
    left=R
 }
 panel(left,x+w*.5,near,far)
}

function ripples(m){
 const mat=new T.MeshStandardMaterial({metalness:.413,roughness:.084,envMapIntensity:1.907})
 mat.customProgramCacheKey=()=>'water-in-basin'
 mat.onBeforeCompile=sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`
       #include <normal_fragment_maps>
       bool rinse=place.x>0.;
       vec2 spot=rinse?vec2(1.397,-6.292):vec2(-2.658,-6.323);
       vec2 dx=place.xz-spot;
       float r=length(dx);
       float period=mod(serviceTime+(rinse?.656:0.),1.683);
       float phase=period-r*1.75;
       float env=exp(-6.718*r-5.1*max(phase,0.))*smoothstep(-.018,.029,phase);
       float wave=cos(68.*phase)+.82*cos(117.*phase+.71)+.29*cos(152.*phase);
       vec2 slope=dx/max(r,.003)*(.175*wave*env)+vec2(.014*cos(place.x*91.-serviceTime),.021*sin(place.z*86.+1.33*serviceTime));
       wN=normalize(vec3(slope.x,1.,slope.y));
       normal=normalize(mat3(viewMatrix)*wN);
       vec2 wall=rinse?vec2(.441,.285)-abs(place.xz-vec2(1.397,-6.157)):
            vec2(.226,.122)-abs(place.xz-vec2(-2.658,-6.319));
       diffuseColor.rgb*=.29+.61*smoothstep(0.,.064,min(wall.x,wall.y));
    `)
 }
 return m.light(mat)
}
function droplets(k,level){
 const drop=new T.MeshStandardMaterial({color:0xaee4e8,envMapIntensity:4.9,metalness:.742,transparent:true,opacity:.778,roughness:.039,depthWrite:false})
 drop.customProgramCacheKey=()=>'dripping-tap'
 drop.onBeforeCompile=sh=>{
    sh.uniforms.clock=k.m.time
    sh.vertexShader='uniform float clock;\n'+sh.vertexShader.replace('#include <project_vertex>',`
      bool large=instanceMatrix[3].x>0.;
      float height=instanceMatrix[3].y-${level};
      float duration=sqrt(2.*height/9.81);
      float time=mod(clock+(large?.656:0.)+duration,1.683);
      float fall=min(time,duration);
      float form=1.-smoothstep(duration-.003,duration+.004,time)+smoothstep(.91,1.682,time)*.93;
      transformed*=form;
      transformed.y*=1.+3.4*fall*(1.-step(duration,time));
      transformed.y-=(time<duration+.004?4.905*fall*fall:.0006*form)/instanceMatrix[1].y;
      #include <project_vertex>`)
 }
 return k.m.light(drop)
}
export function washStation(k){
 const {edge,bar,ring,drum,curve,box,orb,flat,m}=k
 const letters=['F','C'].map((letter,i)=>{
    const map=texture(192,192,c=>{
       c.fillStyle=i?'#993420':'#275486';c.fillRect(0,0,192,192)
       c.beginPath();c.arc(96,96,78,0,Math.PI*2)
       c.lineWidth=4;c.strokeStyle='#ffdfab';c.stroke()
       c.fillStyle='#fff5df';c.font='bold 110px Georgia';c.textAlign='center';c.fillText(letter,96,134)
    })
    return m.light(new T.MeshStandardMaterial({map,roughness:.238,metalness:.071}))
 })
 const top=new T.CircleGeometry(1,40)
 const level=.9194,water=ripples(m),drops=droplets(k,level)
 for(const {x,w,d,k:scale,back,spout} of sinks){
    const z=back+d*.5,H=.9395,T=-6.454,Y=H+.002
    // Shallow return flange and dark seam around the rim.
    box(0x222228,x,H-.049,z,w,.008,d,m.coal)
    for(const s of [-1,1]){
       const X=x+s*(w*.5-.008),Z=z+s*(d*.5-.008)
       edge(hue.steel,X,H-.023,z,.016,.046,d,m.inox)
       edge(hue.steel,x,H-.023,Z,w-.032,.046,.016,m.inox)
       box(0x6d5d56,X+s*.006,H-.0008,z,.001,.00125,d,m.inox)
       box(0x6d5d56,x,H-.0008,Z,w-.028,.00125,.001,m.inox)
    }
    flat(0x68807c,x,level,z,w-.029,d-.029,water,[-Math.PI/2,0,0])
    // Two-piece draining rack. Narrow steel ribbons over the water on
    // the wash side, wider oiled wooden slats on the draining side.
    const count=scale===1?31:17
    const step=(d-.032)/count
    for(let j=0;j<count;j++){
       const Z=back+.016+step*(j+.5)
       const drying=scale===1&&Z> -6.237&&Z< -5.961
       const depth=drying?step-.0022:step*.367
       if(Math.abs(Z-spout)<.016)continue
       edge(drying?0xc28a61:0xb7b6aa,x,H-.0049,Z,w-.033,.0098,depth,drying?m.wood:m.inox)
       if(drying&&j%2===0)for(const s of [-1,1])
          drum(0x9b723e,x+s*(w*.5-.033),H-.0004,Z,.002,.001,m.gold)
    }
    for(const s of [-1,1])edge(hue.tin,x+s*(w*.5-.023),H-.0135,z,.017,.009,d-.031,m.inox)
    for(const s of [-1,1]){
       const X=x+s*.144*scale
       drum(hue.old,X,H+.005,-6.447,.034*scale,.01,m.gold)
    }
    const stride=spout-T
    curve([[0,0,0],[0,.33*scale,0],[0,.454*scale,.324*stride],[0,.471*scale,.677*stride],[0,.432*scale,.989*stride],[0,.361*scale,stride]],.017*scale,hue.brass,x,Y,T,m.gold,1,null,42)
    drum(hue.old,x,H+.0045,T,.035*scale,.009,m.gold)
    for(const [r,b,offset] of [[.031,.077,.038],[.023,.053,.11],[.028,.011,.135],[.022,.026,.375],[.02,.004,.36]]){
       const Z=offset>.35?spout:T
       drum(hue.brass,x,Y+scale*offset,Z,r*scale,b*scale,m.gold)
    }
    drum(0x24202c,x,Y+.358*scale,spout,.015*scale,.0019,m.coal)
    orb(0xb6d1db,x,Y+.355*scale,spout,.00245,.00351,.00245,drops)
    for(const s of [-1,1]){
       const X=x+s*.144*scale
       drum(hue.brass,X,H+.049*scale,-6.447,.027*scale,.098*scale,m.gold)
       drum(hue.old,X,Y+.096*scale,-6.447,.031*scale,.014*scale,m.gold)
       drum(hue.brass,X,Y+.116*scale,-6.447,.015*scale,.031*scale,m.gold)
       ring(0x9b5731,X,Y+.092*scale,-6.447,.031*scale,.031*scale,m.gold,undefined,2)
       ring(hue.brass,X,Y+.027*scale,-6.447,.027*scale,.027*scale,m.gold,undefined,2)
       k.assembly(tagProp('tap',X,.9395,-6.447),()=>{
          const yc=Y+.129*scale,Z=-6.447
          const point=sign=>[X+s*sign*.057*scale*Math.cos(tapRest),yc,Z+sign*.057*scale*Math.sin(tapRest)]
          bar(0xf4e9d8,point(-1),point(1),.0091*scale,m.china)
          for(const sign of [-1,1]){
             const [a,y,b]=point(sign),radius=beadRadius(scale)
             orb(0xfff9ef,a,y,b,radius,radius,radius,m.china)
          }
          drum(hue.brass,X,yc+.004*scale,Z,.021*scale,.034*scale,m.gold)
          ring(0xe6a859,X,yc+.022*scale,Z,.0186*scale,.0186*scale,m.gold)
          k.put(top,0xffffff,X,yc+.0221*scale,Z,.0184*scale,.0184*scale,.0184*scale,letters[+(s>0)],[-Math.PI/2,0,0])
       })
       for(let i=0;i<6;i++){
          const a=tau*i/6
          drum(hue.old,X+.022*scale*Math.sin(a),Y+.079*scale,-6.447+.022*scale*Math.cos(a),.002*scale,.039*scale,m.gold)
       }
    }
 }
}
