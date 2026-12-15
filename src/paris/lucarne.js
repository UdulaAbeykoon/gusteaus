import * as T from 'three'
import {random} from './map.js'
import {geranium} from './pelargonium.js'
import {east} from './galerie.js'
import {florist} from './guirlande.js'
import {white} from './kit.js'
import {stacks,lampStand,potHeight,brow,dormerSite,bayPositions,roofFlats} from './roofplan.js'
import {terracotta,oldCopper} from '../surfaces.js'
const tau=Math.PI*2,half=tau*.25
const bronze=0x603926,gold=0xd79c51,iron=0x322a2b
const spin=(rows,n=28)=>new T.LatheGeometry(rows.map(([x,y])=>new T.Vector2(x,y)),n)
const material=(roughness,metalness,settings={})=>new T.MeshStandardMaterial({roughness,metalness,...settings})

// Cast wall lamp on a mounting plate with an iron scroll, tapered glass
// panels, cast finials, gilded vents and a protected gas mantle.
function applique(k,m){
 const {x,y,z,base:wall,scale:S}=lampStand
 const enamel=oldCopper(material(.406,.478))
 const hot=material(.17,.017,{emissive:0xff922f,emissiveIntensity:.882})
 const glass=material(.369,.081,{transparent:true,opacity:.558,emissive:0xff962e,emissiveIntensity:.431,depthWrite:false,side:T.DoubleSide})
 const Z=74.947
 const tubeCurve=(coords,r,color)=>{
   const path=new T.CatmullRomCurve3(coords.map(([u,v,w])=>new T.Vector3(u,v,w)))
   k.put(new T.TubeGeometry(path,28,r,10,false),color,wall,y,Z,1,1,1,enamel)
 }
 k.box(iron,wall,y+.125,Z,.095,.336,.036,enamel)
 k.box(bronze,wall,y+.125,Z+.021,.079,.311,.012,enamel)
 for(const j of [-1,1]){
    for(const i of [-1,1])k.oval(gold,wall+.031*i,y+.125+j*.138,Z+.029,.006,.006,.006,'bronze')
    k.tube(iron,wall+j*.043,y+.125,Z+.028,.007,.301,enamel)
    k.oval(iron,wall,y+.124+j*.17,Z+.011,.049,.039,.02,enamel)
 }
 const level=y+.524*S,wire=z-Z
 k.bar(iron,[wall-.037,level,z],[x-.054,level,z],.0098,enamel)
 k.bar(iron,[wall,y-.046,Z+.034],[wall,level+.01,z],.0114,enamel)
 tubeCurve([[0,.269,.016],[0,.298,.067],[0,.316,.148],[0,.337,wire],[.083,.337,wire]],.012,iron)
 tubeCurve([[.04,.011,.067],[.033,-.022,.072],[.012,.006,.093],[.017,.074,.109],[.084,.123,.159],
    [.179,.261,.211],[.243,.338,wire],[.313,.352,wire],[.338,.302,wire],[.303,.288,wire],[.291,.329,wire]],.008,iron)
 tubeCurve([[.174,.259,.214],[.137,.302,.214],[.066,.286,.208],[.038,.226,.196],[.066,.18,.177],
    [.123,.184,.182],[.132,.229,.201],[.106,.234,.206]],.007,iron)
 tubeCurve([[.009,.063,.094],[.063,.052,.111],[.086,.088,.127],[.061,.117,.122],[.049,.094,.122]],.006,bronze)
 for(const u of [wall,x-.052])k.oval(gold,u,level,z,.014,.014,.014,'bronze')
 const pt=(a,b,c)=>[x+(a-x)*S,y+(b-y)*S,z+(c-z)*S]
 const bar=(col,a,b,r,m)=>k.bar(col,pt(...a),pt(...b),r*S,m)
 const oval=(col,a,b,c,r,h,d,...v)=>k.oval(col,...pt(a,b,c),r*S,h*S,d*S,...v)
 const put=(g,col,a,b,c,r,h,d,...v)=>k.put(g,col,...pt(a,b,c),r*S,h*S,d*S,...v)
 const box=(col,a,b,c,r,h,d,...v)=>k.box(col,...pt(a,b,c),r*S,h*S,d*S,...v)
 const tube=(col,a,b,c,r,h,...v)=>k.tube(col,...pt(a,b,c),r*S,h*S,...v)
 const sparkle=(a,b,c,r,h,col)=>k.sparkle(...pt(a,b,c),S*r,h*.49,col)
 const tiers=spin([[0,.217],[.224,.217],[.225,.236],[.214,.246],[.201,.25],[.138,.302],[.093,.327],[.086,.347],[.077,.356],[.047,.359],[.046,.382],[0,.401]],6)
 const bottom=spin([[0,-.376],[.034,-.347],[.033,-.314],[.067,-.296],[.078,-.267],[.146,-.239],[.153,-.222],[.153,-.204],[.126,-.201],[0,-.202]],6)
 put(tiers,iron,x,y,z,1,1,1,enamel)
 put(bottom,iron,x,y,z,1,1,1,enamel)
 const six=new T.CylinderGeometry(1,1,1,6)
 for(const [r,v,h,color] of [[.219,.242,.01,gold],[.214,.207,.023,iron],[.104,.302,.021,bronze],
   [.088,.343,.009,gold],[.242,.191,.019,bronze],[.138,-.213,.019,gold],[.063,-.303,.011,bronze]]){
    put(six,color,x,y+v,z,r,h,r,enamel)
 }
 const ring=new T.TorusGeometry(.047,.008,8,24)
 for(let j=0;j<2;j++)put(ring,iron,x,y+.409+j*.068,z,1,1.08,1,enamel,[0,j*half,0])
 for(let i=0;i<6;i++){
    const a=tau*i/6,dx=Math.sin(a),dz=Math.cos(a)
    const at=(r,h)=>[x+dx*r,y+h,z+dz*r]
    bar(iron,at(.133,-.209),at(.211,.217),.0132,enamel)
    bar(gold,at(.229,.235),at(.076,.354),.0042,'bronze')
    for(const r of [-1,1])oval(gold,...at(r<0?.142:.21,r<0?-.17:.181),.011,.017,.011,'bronze')
    box(0xe89642,...at(.134,.31),.016,.032,.023,hot,[0,a,0])
 }
 const cage=new T.CylinderGeometry(.206,.122,.412,6,1,true)
 put(cage,0xffc272,x,y,z,1,1,1,glass)
 tube(bronze,x,y-.151,z,.041,.098,enamel)
 tube(gold,x,y-.099,z,.06,.02,'bronze')
 oval(white,x,y+.021,z,.064,.109,.064,hot)
 oval(0xfff8ed,x,y+.009,z,.045,.094,.046,'lit')
 oval(gold,x,y-.361,z,.024,.039,.024,enamel)
 for(const [s,h] of [[1.07,.967],[2.337,.433],[.479,.772]])sparkle(x,y,z+.081,s,h,0xff953f)
 for(let i=0;i<9;i++){
   const s=.102*(i%2)+.121,a=i*.56
   oval(white,x+Math.sin(a)*s*.62,y+.307+.093/(1+i),z+.052*Math.cos(a),.066,.026,.062,m.snow)
 }
}

export function chimneyRow(k,m){
 const {box,bar,oval,put,range}=k,rng=random(16279)
 const zinc=oldCopper(material(.432,.773)),clay=terracotta(material(.803,.021))
 zinc.userData.localProbe='roofs'
 const stone=material(.89,.106,{bumpMap:m.brick.roughnessMap,bumpScale:.0027})
 const pot=spin([[.143,0],[.149,.014],[.151,.059],[.139,.089],[.139,.638],[.147,.686],[.167,.728],[.168,.779],[.157,.793],[.121,.792],[.114,.774],[.114,.723],[.109,.676],[.105,.209]],28)
 const cap=new T.TorusGeometry(1,.029,8,32)
 range(73)
 for(const {x,z,w,d,b,y,material:finish,count} of stacks){
   const ash=finish==='ashlar',brick=finish==='brick',c=ash?0xe3b77c:0xf4bf91
   const h=y-b
   box(brick?0xd8886a:c,x,b+h*.5,z,w,h,d,brick?m.brick:stone)
   if(ash){
      // Dressed blocks return around both sides of the lamp chimney.
      const n=14
      for(let i=0;i<n;i++)for(const side of [-1,1]){
        const H=h/n,Y=b+H*(i+.5)
        const split=.494+.147*(i%2===0?1:-1)
        for(const p of [0,1]){
           const length=p?1-split:split
           const q=(p?split:0)+length*.5-.5
           const color=new T.Color(0xf5d6a7).multiplyScalar(.734+rng()*.264)
           box(color,x+w*q,Y,z+side*(d*.5+.0043),w*length-.006,H-.006,.025,stone)
           box(color,x+side*(w*.5+.015),Y,z+d*q,.027,H-.005,d*length-.005,stone)
        }
      }
   }
   for(const [Y,W,H,C] of [[b+.106,.094,.212,0x514858],[b+.229,.131,.051,0x534458],[b+.277,.105,.009,0xc3794b],[y-.301,.06,.078,c],[y-.202,.034,.12,0x754c39],[y-.11,.082,.051,0xd38762],[y-.031,.103,.056,0x846151],[y+.028,.149,.056,0x463844]]){
      box(C,x,Y,z,w+W,H,d+W,Y>b+.279&&Y<y?stone:zinc)
   }
   box(white,x,y+.081,z,w+.129,.061,d+.131,m.snow)
   for(let i=0;i<23;i++){
      const a=(rng()-.5)*w,s=i%2?1:-1
      oval(0xdbe8ff,x+a,y+.101+rng()*.041,z+s*(d*.5-.077),.13+rng()*.089,.035+rng()*.038,.161,m.snow)
   }
   for(let j=0;j<count;j++){
      const X=x+.372*(j-(count-1)*.5),Y=y+.083,H=(potHeight(j,x)-.083)/.793
      put(pot,j%3===0?0xad583b:j%3===1?0xa03e24:0xca6039,X,Y,z,1,H,1,clay)
      for(const [R,V] of [[.15,.054],[.144,.137],[.167,.728],[.165,.765]])put(cap,0xad4f2d,X,Y+H*V,z,R,R,R,clay,[half,0,0])
      oval(0x211a26,X,Y+.477*H,z,.113,.027,.113)
      if(j%2)oval(white,X,Y+.793*H,z-.127,.118,.034,.059,m.snow)
   }
 }
 applique(k,m)
 range(0)
}

// A convex cap, its hollow moulding and the wood tympanum all follow one
// parabola. A second path runs along the seam of each rolled sheet.
export function browPiece(radius,thick,bottom,depth,bevel){
 const outline=new T.Shape()
 outline.moveTo(-radius,brow(radius))
 for(let i=1;i<=28;i++){
    const x=radius*(i/14-1)
    outline.lineTo(x,brow(x))
 }
 if(bottom!=null){
    outline.lineTo(radius,bottom);outline.lineTo(-radius,bottom)
 }else{
    for(let i=28;i>=0;i--){
       const x=radius*(i/14-1)
       outline.lineTo(x,brow(x)-thick)
    }
 }
 outline.closePath()
 const g=new T.ExtrudeGeometry(outline,{depth,steps:1,bevelEnabled:bevel>0,
    bevelSegments:3,bevelSize:bevel,bevelThickness:bevel})
 g.translate(0,0,-depth*.5)
 return g
}
export function dormers(k,m,map,{bow,garland}){
 const {box,bar,tube,put,lump,oval,sparkle,cone,range}=k,rng=random(75043)
 const body=browPiece(.767,0,-.856,.885,.011)
 const {swag,bows}=florist(k,m)
 const transom=browPiece(.572,0,.652,.027,.002)
 const head=browPiece(.676,0,.591,.053,.007)
 const cap=browPiece(.973,.157,null,1.238,.016)
 const cover=browPiece(1.008,.089,null,1.261,.028)
 const scroll=browPiece(.986,.044,null,.044,.012)
 const beam=browPiece(.563,0,.681,.037,.004)
 const weathered=oldCopper(material(.536,.71))
 weathered.userData.localProbe='roofs'
 const shell=material(.749,.076,{bumpMap:m.brick.roughnessMap,bumpScale:.0043})
 const bulb=material(.39,.13,{emissive:0xff9e41,emissiveIntensity:.967})
 const milk=new T.MeshBasicMaterial({color:new T.Color(1.378,.836,.611)})
 const hard=material(.274,.099,{transparent:true,depthWrite:false,opacity:.577,emissive:0x213764,emissiveIntensity:.159})
 const garden=random(5831724)
 const ivory=0xe9c6a3,wood=0x4e2924
 range(84)
 for(const b of [...map.blocks,map.attic,...roofFlats,map.garret])if(b.drift||b.raised||b.loft){
    for(const f of [-1,1]){
      if((b.loft||b.garret)&&f<0)continue
      const side=f<0?Math.PI:0
      for(const j of bayPositions(b,f)){
        const {x,y,z}=dormerSite(b,j,f),at=(u,h,d)=>[x+u,y+h,z+f*d]
        const warm=b.elbow||b.flank?0:b.garret?(-j%3):b===map.attic&&f>0&&j<0?0:(b.j+(j+1)*2+(f<0?1:2))%3
        const tint=[0x644b47,0x52434b,0x864830][warm]
        const arch=(g,c,h,d,mat)=>put(g,c,...at(0,h,d),1,1,1,mat,[0,side,0])
        arch(body,tint,0,0,shell)
        if(b.garret){
          // Continue both dormer cheeks through the pitched surface.
          for(const u of [-1,1])box(0x5c5157,...at(.847*u,-.064,-.423),.221,1.572,.923,shell)
          arch(body,tint,0,-.561,shell)
          arch(cap,0x394353,-.016,-.468,weathered)
          arch(cover,white,.071,-.462,m.snow)
        }
        arch(head,ivory,-.112,.461,shell)
        arch(beam,0x733521,-.21,.492,shell)
        arch(cap,0x394353,-.014,0,weathered)
        arch(scroll,0x887568,-.079,.623,weathered)
        arch(scroll,0x585668,-.012,.633,weathered)
        arch(cover,white,.076,-.012,m.snow)
        for(let i=-3;i<=3;i++)bar(0x78594b,at(i*.252,brow(i*.252)-.007,-.583),
           at(i*.252,brow(i*.252)-.007,.637),.021,weathered)
        for(const u of [-1,1]){
           box(0x594744,...at(u*.897,-.023,.037),.233,1.51,.786,shell)
           bar(0x704931,at(u*.844,-2.084,-.496),at(u*.844,-.899,.604),.099,shell,'box')
           bar(0x553f36,at(u*.584,-1.91,-.319),at(u*.584,-.949,.522),.11,shell,'box')
           box(ivory,...at(u*.72,-.01,.415),.181,1.609,.194,shell)
           for(const [h,w,t,d,c] of [[.586,.202,.083,.214,0x976d51],[.647,.236,.091,.243,ivory],[.703,.275,.043,.262,0xf7dbc4],
            [-.64,.226,.12,.202,ivory],[-.72,.232,.052,.267,0xfed1aa]]){
             box(c,...at(u*.72,h,.412),w,t,d,shell)
           }
           bar(0xf7dab4,at(u*.724,-.62,.521),at(u*.724,.573,.521),.034,shell)
           for(let i=0;i<3;i++){
              const w=(.612+i*.063)*u
              box(wood,...at(.913*w,-.088,.487-i*.018),.045,1.379,.063)
           }
           box(gold,...at(u*.033,-.164,.551),.012,.089,.034,'bronze')
        }
        m.pane(k,...at(0,-.067,.483),f,1.074,1.375,b===map.attic?Number(j<0):Number(warm===1||j>0&&f<0),
          b===map.attic?.763:1.13+.136*warm,.098+warm*.327)
        box(wood,...at(0,.622,.504),1.292,.124,.086)
        box(0xc79155,...at(0,.64,.548),1.324,.021,.023,'bronze')
        box(0x643522,...at(0,-.067,.518),.058,1.39,.071)
        for(let i=-1;i<=1;i+=2){
          box(wood,...at(0,.056+i*.273,.509),1.119,.037,.058)
          box(0x99614b,...at(i*.516,-.067,.5),.02,1.337,.038)
        }
        for(const [i,c] of [[0,wood],[1,0xe9c39b],[2,0x906947]]){
           box(c,...at(0,-.814-i*.082,.378),2.031-i*.134,.093,.719-i*.092,shell)
        }
        if(b.loft){
           // The semicircular overlight sits flush with the front of the
           // frame. Paper shades soften the seams between the sashes below.
           arch(transom,j>0?0xffbd79:0xffdc93,-.179,.537,milk)
           bar(wood,at(-.584,.64,.555),at(.584,.64,.555),.034,m.wood,'box')
           for(const u of [-.536,-.279,0,.279,.536]){
              const h=brow(u)-.174
              bar(wood,at(u,.462,.565),at(u,h,.565),.033,m.wood,'box')
              if(Math.abs(u)<.532)bar(0xc68950,at(u,.464,.583),at(u,h,.583),.0047,'bronze')
           }
           for(let i=0;i<18;i++){
              const a=-.573+i*.06367,b=a+.06367
              bar(wood,at(a,brow(a)-.175,.559),at(b,brow(b)-.175,.559),.021,m.wood)
           }
           sparkle(...at(0,.803,.612),1.517,.372,0xff9a41)
        }else{
           oval(0x6c4837,...at(0,.749,.518),.126,.091,.037,weathered)
           oval(0xf0bb70,...at(0,.755,.556),.073,.063,.017,bulb)
        }
        sparkle(...at(0,.105,.622),1.72,.297,0xff9741)
        // Irregular snow lobes, translucent drips and icicles on the leading lip.
        for(let i=0;i<31;i++){
           const u=i/15.91-.943,l=.037+rng()*.053
           oval(white,...at(u,brow(u)+.042+rng()*.047,.546+rng()*.02),.084,l,.112,m.snow,[0,0,-.618*u])
           if(rng()>.65){
              const h=.075+rng()**3*.397
              cone(0xc7e2ff,...at(u,brow(u)-.038-h*.49,.663),.009+rng()*.028,h,hard,[Math.PI,0,0])
           }
        }
        if(j===0||f>0){
           box(0x613a24,...at(0,-.669,.587),1.483,.199,.243,m.wood)
           box(0x9e5e38,...at(0,-.583,.599),1.553,.046,.269,m.wood)
           for(let i=0;i<5;i++){
              const u=(i-2)*.298
              geranium(k,garden,...at(u,-.576,.609),.137,.752,23,3+(i%2),i%3!==1,f)
              for(let j=-1;j<=1;j++){
                 oval(white,...at(u+.085*j,-.553,.715+garden()*.016),.072,.021+.022*garden(),.044,m.snow)
              }
           }
           if(b.loft)bows(...at(0,-.761,.896),side,.911)
           else bow(...at(0,-.689,.781),side,b.raised?.813:.938)
        }else oval(white,...at(.107,-.727,.576),.755,.095,.161,m.snow)
      }
      // Seat the winter swags beneath the short ledge. On a steep hip
      // the full projecting garland would cross the camera and climbing route.
      if(b.garret){
         const E=b.body.s+.344,H=b.body.top-.114
         const A=b.body.l+.441,B=b.body.r-.435
         bar(iron,[A,H,E],[B,H,E],.045,weathered)
         for(let i=0;i<5;i++){
            const x=A+(B-A)*i/5,X=A+(B-A)*(i+1)/5
            garland([x,H,E],[X,H,E],.382,.14,1.135)
            bow((x+X)/2,H-.327,E+.152,0,1.216)
            for(const xx of [x,X])bar(gold,[xx,H,E-.479],[xx,H,E],.041,'bronze')
         }
         continue
      }
      const Z=b.z+f*(b.d*.5+(b.raised?.564:1.136)),Y=b.top-(b.loft?2.21:b.raised?2.325:2.429)
      if(b.elbow||b.flank){
         // Follow the stepped cornice around the bend in the street.
         // Drop the bights below the planters and carry the line to the
         // next bracket on the return. A bare conduit supports each lamp.
         const X=b.x+.5*b.w,E=X+.284,F=b.z+.5*b.d
         const start=[b.x-1.083,Y-.112,Z+.029],hook=[b.x,Y-.024,Z+.029]
         const end=[X+.126,Y-.122,F+.561]
         swag(start,hook,.173,.135,1.065)
         swag(hook,end,.208,.137,1.093)
         bows(end[0]+.015,end[1]-.067,end[2]+.132,.763,.941)
         if(b.elbow){
            const reach=[E,Y-.527,F-b.d+1.087]
            const knee=[E,Y-.282,F-1.422]
            for(const [a,y,c] of [end,reach,knee]){
               bar(iron,[X-.156,y,c>F?F-.094:c],[a,y,c],.034,weathered)
               oval(gold,a,y,c,.044,.044,.042,'bronze')
            }
            swag(end,knee,.237,.132,1.088)
            swag(knee,reach,.232,.117,1.085)
            bows(knee[0]+.183,knee[1],knee[2],1.38,.779)
         }
      }
      if(b.court){
         const P=b.z+b.d*.5+1.021,H=b.top-.537
         for(const j of [-1,1]){
            const {x}=dormerSite(b,j,f)
            const U=x-j*.661,X=x+j*.613,A=x+j*.978
            const y=H+.126
            bar(0x71422d,[U,y,P-.29],[U,y,P+.094],.015,weathered)
            bar(0x71422d,[X,y,P-.29],[X,y,P+.094],.015,weathered)
            const mid=[b.x,H+.07,P-.184]
            const end=[U,y,P+.076]
            swag(...(j>0?[mid,end]:[end,mid]),.104,.071,.94)
            const edge=[A,H+.019,P-.031],hook=[X,y,P+.077]
            swag(...(j>0?[hook,edge]:[edge,hook]),.035,.056,.801)
            bows(U,y-.003,P+.22,0,.416)
         }
         bar(iron,[b.x,H,P-.916],[b.x,H+.07,P-.184],.024,weathered)
         bows(b.x,H+.018,P+.043,0,.758)
      }
      if(b.drift==='inlet'){
         garland([b.x-b.w*.307,Y+east.drop,Z],[b.x,Y+east.drop,Z],.491,.117,1)
         garland([east.toe,Y,Z],[b.r-.248,Y,Z],.449,.124,1)
         for(const [L,R,H] of [[b.l,east.crest,b.top+east.drop],[east.toe,b.r,b.top]]){
            for(let X=L+.467;X<R;X+=.732)bar(0x454551,[X,H-2.869,Z-f*.683],[X,H,Z-f*1.128],.023,weathered)
            bar(0x543d34,[L,H-2.83,Z-f*.48],[R,H-2.83,Z-f*.48],.11,weathered)
         }
         continue
      }
      const w=b.w*(b.loft?.487:b.raised?.239:.307)
      if(b.elbow||b.flank){
         // Front and return were dressed together above.
      }else if(b.loft){
         const a=b.pair?.244:0,p=[-.498,-a,...(b.pair?[a]:[]),.498]
         for(let i=1;i<p.length;i++)swag([b.x+p[i-1]*b.w,Y,Z+.014],[b.x+p[i]*b.w,Y,Z+.014],(p[i]-p[i-1])*.432,.113,.951)
      }else for(let i=-1;i<1;i++)garland([b.x+w*i,Y,Z],[b.x+w*(i+1),Y,Z],b.raised?.196:.576,.113,1)
      // The small window-side mansard already carries standing seams
      // following its hipped facets. Keep the central ascent clear.
      if(b.raised)continue
      // Tinsmith's paired rolled seams and the wood backer peeking under the gutter.
      const eave=b.z+f*(b.d*.5+.453),apex=b.z+f*(b.d*.5+.008)
      const seams=b.loft?Math.round(b.w*.73):b.raised?4:11
      for(let i=-seams;i<=seams;i++){
         const x=b.x+i*(b.loft?b.w*.481/seams:b.raised?.542:.689)
         bar(0x454551,[x,b.top-2.869,eave],[x,b.top,apex],.023,weathered)
      }
      const G=b.top-2.83
      bar(0x543d34,[b.x-b.w*.5,G,eave+f*.203],[b.x+b.w*.5,G,eave+f*.203],.11,weathered)
    }
 }
 range(0)
}
