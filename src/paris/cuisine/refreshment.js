import {Group,InstancedMesh,Mesh,MeshStandardMaterial,Matrix4,DoubleSide,Color} from 'three'
import {carveBite,contactSurface} from './incisors.js'

// The exposed flesh shares the room's light and the colour of the food.
// These coordinates travel with the bite in the local frame of the rind.
export function insideFood(m){
 const material=new MeshStandardMaterial({roughness:.461,vertexColors:true,side:DoubleSide})
 material.customProgramCacheKey=()=>'morsel-surface-1'
 material.onBeforeCompile=s=>{
    s.vertexShader='attribute vec2 crumb; varying vec4 biteST;\n'+s.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\nbiteST=vec4(uv,crumb);')
    s.fragmentShader=`
      varying vec4 biteST;
      vec2 fleck(vec2 p){
         vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
         a+=dot(a,a.yzx+33.33);
         return fract((a.xx+a.yz)*a.zy);
      }
      float noisePulp(vec2 p){
         vec2 i=floor(p),a=fract(p);
         a=a*a*(3.-2.*a);
         return mix(mix(fleck(i).x,fleck(i+vec2(1.,0.)).x,a.x),
                    mix(fleck(i+vec2(0.,1.)).x,fleck(i+1.).x,a.x),a.y);
      }
      float kernel(vec2 p){
         vec2 i=floor(p),w=fract(p);
         float d=2.;
         for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){
            vec2 f=vec2(float(a),float(b));
            vec2 u=f+.134+.732*fleck(i+f)-w;
            d=min(d,dot(u,u));
         }
         return sqrt(d);
      }
    `+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       vec2 p=biteST.xy;
       float depth=biteST.z;
       float food=biteST.w;
       float rim=1.-smoothstep(.042,.229,depth);
       float scale=1.-smoothstep(.035,.125,length(fwidth(p)));
       float warp=noisePulp(p*6.13);
       vec2 flow=p+.074*(vec2(warp,noisePulp(p*vec2(3.1,8.7)))-.5);
       float cell=kernel(flow*vec2(11.,8.));
       float halo=noisePulp(flow*32.);
       float bits=sin(78.*p.x+13.16*p.y)*cos(99.47*p.y-7.1*p.x);
       float rope=.5+.5*sin(46.*p.x+1.912*p.y);
       vec3 flesh=diffuseColor.rgb;
       float chisel=0.;
       if(food<.5){
          float stone=kernel((flow+vec2(.004,.063))*vec2(2.37,3.53));
          float seed=1.-smoothstep(.181,.225,stone);
          flesh*=vec3(1.083,.684,.511)*(.862+.173*cell+.151*rope+.196*warp);
          flesh=mix(flesh,vec3(.957,.528,.153),seed*smoothstep(.111,.26,depth));
          flesh=mix(flesh,vec3(.901,.203,.081),rim);
          chisel=.00024*seed+.00029*cell;
          roughnessFactor=.196;
       }else if(food<1.5){
          float sac=kernel(flow*vec2(15.72,6.83)+.33*halo);
          float thread=1.-smoothstep(.209,.565,sac);
          float segment=1.-smoothstep(.053,.119,abs(flow.x+.178*flow.y+.216));
          flesh*=vec3(1.,.936,.824)*(.871+.61*thread+.084*bits);
          flesh=mix(flesh,vec3(1.,.918,.643),smoothstep(.51,.951,rim+.402*(1.-thread)+.581*segment));
          chisel=.000241*thread+.000164*segment+.000065*halo;
          roughnessFactor=.183+.111*halo;
       }else if(food<3.5){
          float pores=kernel(flow*vec2(6.37,4.18)+.107*halo);
          float small=kernel(flow*vec2(14.93,9.64)+.174*warp);
          float r=.015+.253*smoothstep(.352,.934,warp);
          float dry=smoothstep(r*.63,r+.14,pores)*(.646+.354*smoothstep(.019,.163,small));
          if(food>2.5){
             float layer=pow(.5+.5*cos(58.*flow.y+6.*p.x+7.865*warp+9.*p.x*p.x),.272);
             float pore=kernel(flow*vec2(3.96,6.1)+.147*warp);
             dry=layer*(.276+.724*smoothstep(.13,.314,pore));
          }
          flesh*=mix(vec3(.408,.244,.137),vec3(1.218,1.234,1.296),dry)*(.786+.331*halo);
          flesh*=1.-rim*.312;
          chisel=.000419*dry+.000184*halo;
          roughnessFactor=.766;
       }else{
          float line=.5+.5*cos(39.*p.x+17.*p.y+.23*bits);
          flesh=mix(flesh,flesh*vec3(1.,.617,.531),.33*line+.199*rim);
          chisel=.000089*line+.000056*bits;
          roughnessFactor=food>5.5?.493:.342;
       }
       diffuseColor.rgb=flesh*(1.+scale*bits*.15);
       // Warm light from the crust or translucent pulp bleeds into
       // the pocket, whose inward normals rarely see a lamp directly.
       float wrap=food<1.5?.237:food<3.5?.201:.167;
       totalEmissiveRadiance+=flesh*(.066+wrap*smoothstep(.023,.459,depth));
       vec3 ax=dFdx(-vViewPosition),ay=dFdy(-vViewPosition);
       vec3 l=cross(ay,normal),k=cross(normal,ax);
       float area=dot(ax,l);
       vec3 slope=sign(area)*(dFdx(chisel)*l+dFdy(chisel)*k)/max(abs(area),1.e-10);
       normal=normalize(normal-.68*scale*slope*inversesqrt(1.+dot(slope,slope)));
    `)
 }
 return m.light(material)
}
const empty=new Matrix4().makeScale(.00001,.00001,.00001)
const rest=new Matrix4()
// Keep untouched food in its original batches. Only the part touched by
// the player's teeth gets an individual shell and a wet or flaky inside.
export function tastedFood(k,change,changes){
 const {group,m,pieces}=k
 const flesh=insideFood(m)
 const live=new Map(),stock=new Map()
 for(const [key,s] of pieces){
    if(!s.free||!s.list.length)continue
    const parts=s.kind==='butter'?s.list.filter(p=>p.material!==m.soft&&p.material!==m.boxshade):s.list.slice(0,1)
    for(const p of parts){
       if(!p.mesh)continue
       p.tint=new Color()
       p.mesh.getColorAt(p.id,p.tint)
    }
    stock.set(key,{kind:s.kind,parts})
 }
 let seen
 const replace=(entry,mark)=>{
    const {part}=entry
    const {skin,pulp}=carveBite(entry)
    const outer=new InstancedMesh(skin,part.material,1)
    outer.setMatrixAt(0,part.start);outer.setColorAt(0,part.tint)
    const inner=new Mesh(pulp,flesh),root=new Group()
    outer.castShadow=outer.receiveShadow=inner.castShadow=inner.receiveShadow=true
    root.add(outer,inner)
    root.name='Morsure'
    root.matrixAutoUpdate=false
    change(part,empty,false,m)
    group.add(root)
    part.replacement=root
    return {root,part,mark,reset(){
       part.replacement=null
       group.remove(root)
       skin.dispose();pulp.dispose();outer.dispose()
       change(part,rest,false,m)
    }}
 }
 return d=>{
    if(seen!==d.tasted){
       for(const item of live.values())item.reset()
       live.clear()
       seen=d.tasted
    }
    if(!d.tasted)return
    for(const [key,mark] of d.tasted){
       const old=live.get(key)
       if(old?.mark===mark)continue
       const source=stock.get(key)
       if(!source)continue
       const entry=contactSurface(source.kind,source.parts,mark)
       if(!entry)continue
       old?.reset()
       live.set(key,replace(entry,mark))
       changes.set(key,-1)
    }
 }
}
