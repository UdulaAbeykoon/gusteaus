import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import atlas from '../art/slices.png'
import {foodTexture} from './paris/foodTexture.js'
import {glazeNormal,wetFinish,wetLighting} from './paris/house/glaze.js'
import {fan} from './paris/house/plating.js'
import {roundSlice,china,purée} from './paris/house/cuts.js'
const tau=Math.PI*2
function foodMaterials(){
 const source=foodTexture(atlas)
 source.colorSpace=T.SRGBColorSpace;source.anisotropy=12
 const caps=[0,1,2,3].map(i=>new T.MeshPhysicalMaterial({
    map:source,vertexColors:true,roughness:.293,envMapIntensity:.931,
    clearcoat:.744,clearcoatRoughness:.167,ior:1.424,
    color:i===1?0xeaffee:i===2?0xfffefc:0xffdfdb
 }))
 for(const [index,cap] of caps.entries()){
   cap.customProgramCacheKey=()=>index===1?'courgette':index===2?'aubergine':'tomato'
   cap.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 dishPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndishPoint=position;')
    s.fragmentShader=wetLighting+'varying vec3 dishPoint;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 coord=fract(vMapUv*2.)-.5;
      float ring=length(coord)*2.139;
      float seed=dot(diffuseColor.rgb,vec3(.278,.651,.071));
      float peel=smoothstep(.803,.986,ring);
      // The water held by the cut faces scatters light from the
      // neighbouring tissue. The rind stays much darker than the flesh.
      vec3 cut=diffuseColor.rgb;
      vec3 scatter=${index===1?'vec3(.906,1.,.801)':index===2?'vec3(1.,.953,.762)':'vec3(1.,.091,.028)'};
      diffuseColor.rgb=mix(cut,scatter*(.521+.706*seed),${index===1?'.311':index===2?'.534':'.112'}*(1.-peel)*vColor.r);
      diffuseColor.rgb*=1.177-.062*peel;
      diffuseColor.rgb+=vec3(.059,.047,.021)*seed;
      ${index===0||index===3?`
      // Five curved locules. Pale radial tissue separates the pockets of
      // brighter gel. The seeds sit in pairs with their tips turned in.
      float a=atan(coord.y,coord.x);
      float angle=a+.051*sin(4.*a+.76)+.042*cos(3.*a-1.448*ring);
      // Use a separate centre and a curved gel boundary in each pocket.
      // The uneven lengths keep the pith from forming a regular starburst.
      float local=5.*angle+1.06*cos(2.*a+.7);
      float wall=pow(clamp(.5+.5*cos(local),0.,1.),6.12);
      float branch=.5+.5*cos(15.*angle+sin(3.*angle)*.676+ring*7.);
      float cell=.5+.5*sin(23.*a+sin(7.*angle)*.772+ring*8.6);
      float curl=.5+.5*sin(14.6*coord.x+.34)*cos(19.7*coord.y-11.4*coord.x);
      float coreR=.163+.118*wall+.095*branch+.039*cell+.067*cos(4.*a);
      float core=1.-smoothstep(coreR-.066,coreR+.053,ring);
      float pith=(1.-smoothstep(.261,.672,ring))*(.027+.347*wall+.426*pow(max(0.,cell),7.)*(.111+.928*curl));
      float gel=smoothstep(.153,.387,ring)*(1.-smoothstep(.576,.712+.083*curl,ring))*(1.-wall);
      diffuseColor.rgb*=vec3(1.177,.516,.688);
      diffuseColor.rgb*=1.-gel*.519;
      vec3 tissue=vec3(1.238,.623,.374)*(.709+1.36*seed+.129*branch)*vColor.r;
      diffuseColor.rgb=mix(diffuseColor.rgb,tissue,clamp(core*.91+pith*.868,0.,.956));
      float cluster=.503+.066*cos(5.*angle)+.061*sin(8.*angle)+.135*(curl-.5);
      vec2 seedUV=vec2(fract(3.024*angle+.256*sin(8.*a)+.283*curl)-.5,(ring-cluster)*2.273);
      seedUV.x+=seedUV.y*.29*sin(local);
      float grain=length(seedUV*vec2(1.319,1.266));
      float seeds=(1.-smoothstep(.087,.224,grain))*(1.-.81*wall);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.349,.812,.464)*vColor.r,seeds*.973);
      diffuseColor.rgb+=vec3(.144,.017,.022)*(1.-smoothstep(.139,.913,abs(ring-.652)));
      `:`
      float outerCut=1.-smoothstep(.721,.923,ring);
      diffuseColor.rgb+=vec3(.061,.179,.019)*outerCut;
      float petal=atan(coord.y,coord.x);
      float chamber=ring-.047*cos(5.*petal+.172)-.032*cos(9.*petal);
      float seedBed=smoothstep(.17,.282,chamber)*(1.-smoothstep(.551,.613,chamber));
      vec2 grain=vec2(fract(petal*3.661+.258*cos(8.*petal)),fract(4.483*chamber))-.5;
      float pulse=1.-smoothstep(.088,.261,length(grain*vec2(1.134,.839)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.21,1.066,.682),seedBed*pulse*.717);
      `}
      float oilFilm=sin(30.*coord.x+cos(coord.y*52.))*sin(coord.y*42.+sin(coord.x*28.));
      // A reduction poured in one motion flows over the overlapping
      // slices. The soft raised edge picks up the window light.
      vec2 p=dishPoint.xz;
      float edge=spoonTrail(p)+.0027*oilFilm+.0029*sin(36.*p.x);
      float sauce=1.-smoothstep(-.009,.009,edge);
      float translucent=1.-smoothstep(.0,.029,-edge);
      vec3 red=vec3(.158,.034,.009)*(.819+.529*seed+.103*oilFilm)*vColor.r;
      diffuseColor.rgb=mix(diffuseColor.rgb,red,sauce*(.973-.329*translucent));
      diffuseColor.rgb*=.998-.087*smoothstep(.773,.988,ring);
      float ridge=.881*(1.-smoothstep(-.038,.012,edge));
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      ${glazeNormal}
    `).replace('#include <clearcoat_normal_fragment_maps>',`
      #include <clearcoat_normal_fragment_maps>
      clearcoatNormal=normalize(mix(hydrated,normal,.096));
    `).replace('#include <opaque_fragment>',`
      ${wetFinish}
      #include <opaque_fragment>
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor-.044*seed-.015*peel+.029*oilFilm-.143*sauce,.131,.369);
    `)
 }
 }
 const skins=[0xef342c,0x39652b,0x411a55,0xe83427].map(color=>new T.MeshPhysicalMaterial({
    color,vertexColors:true,roughness:.248,metalness:.011,clearcoat:.814,clearcoatRoughness:.16,emissive:new T.Color(color).multiplyScalar(.047)}))
 for(const skin of skins){
    skin.customProgramCacheKey=()=> 'baked-skin'
    skin.onBeforeCompile=s=>{
       s.vertexShader='varying vec3 rind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrind=position;')
       s.fragmentShader='varying vec3 rind;\n'+s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       float fluting=sin(129.*rind.x+2.43*sin(19.*rind.z)+23.1*rind.y)*cos(114.*rind.z+.531*cos(21.*rind.x));
       float spot=sin(366.*rind.x+19.3*rind.y)*sin(638.*rind.z+29.4*rind.x);
       diffuseColor.rgb*=1.+.151*fluting+.069*spot;
       `)
    }
 }
 return {caps,skins}
}
export function dinner(parent,x,y,z){
 const group=new T.Group();group.position.set(x,y,z);parent.add(group)
 const porcelain=new T.MeshStandardMaterial({color:0xf6f3ec,roughness:.216,emissive:0xffba85,emissiveIntensity:.039})
 const plate=new T.Mesh(china(),porcelain)
 plate.receiveShadow=true;group.add(plate)
 plate.castShadow=true
 const {caps,skins}=foodMaterials()
 const flesh=caps.map(()=>[]),rinds=skins.map(()=>[])
 // A shallow pool of red pepper coulis follows the base of the stack.
 const slices=fan(),layer=purée(slices)
 const pool=new T.Mesh(layer,new T.MeshPhysicalMaterial({
    color:0x8d2c15,roughness:.271,clearcoat:.517,clearcoatRoughness:.219,envMapIntensity:.623}))
 pool.receiveShadow=true;group.add(pool)
 const disk=new T.Mesh(new T.CircleGeometry(1.128,78),new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 st;void main(){gl_FragColor=vec4(.094,.029,.011,.65*(1.-smoothstep(.39,.5,length(st-.5))));}'
 }))
 disk.position.set(.05,.104,.07);disk.rotation.x=-Math.PI/2;group.add(disk)
 const gold=new T.MeshStandardMaterial({color:0xc2750c,roughness:.113,metalness:.324,transparent:true,opacity:.59})
 const crumbs=new T.InstancedMesh(new T.SphereGeometry(1,8,5),gold,180)
 const confetti=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshStandardMaterial({roughness:.66}),128)
 const mark=new T.Object3D()
 let seed=591
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let oil=0,herbs=0
 for(const piece of slices){
    const {id,X,Z,rim,y}=piece
    const {surf,shell}=roundSlice(piece)
    for(const geo of [surf,shell])geo.userData.section={id:slices.indexOf(piece),X,Z,w:piece.w}
    flesh[id].push(surf);rinds[id].push(shell)
    for(let q=0;q<8;q++){
       const angle=rng()*tau,len=rim(angle)*Math.sqrt(rng())*.909
       const x=X+Math.cos(angle)*len,z=Z+Math.sin(angle)*len
       const h=y(x,z)
       const dx=(y(x+.008,z)-h)/.008,dz=(y(x,z+.008)-h)/.008
       mark.position.set(x,h+.00077,z)
       mark.rotation.set(-Math.atan(dz),rng()*6.28,Math.atan(dx),'XZY')
       if(q<5){
         mark.scale.set(.003+.008*rng(),.0012+rng()*.002,.006+.016*rng())
         mark.updateMatrix();crumbs.setMatrixAt(oil++,mark.matrix)
       }else{
         mark.scale.set(.0026+.0033*rng(),.001+.0013*rng(),.002+.006*rng())
         mark.updateMatrix();confetti.setMatrixAt(herbs,mark.matrix)
         confetti.setColorAt(herbs++,new T.Color([0x693724,0x77732c,0x4f6c19,0x526321][Math.floor(rng()*4)]))
       }
    }
 }
 for(const [lists,materials] of [[flesh,caps],[rinds,skins]])for(let i=0;i<4;i++){
   const mesh=new T.Mesh(mergeGeometries(lists[i]),materials[i])
   let offset=0
   mesh.userData.sections=lists[i].map(geo=>{
       const count=geo.attributes.position.count
       const section={...geo.userData.section,count,offset};offset+=count
       return section
   })
   mesh.receiveShadow=mesh.castShadow=true;group.add(mesh)
 }
 // A few pinhead drops of olive oil and warm pepper sauce near the well.
 for(let i=0;i<12;i++){
   const a=i*2.588+.16*rng(),r=1.051+rng()*.108
   const size=.008+.019*rng()
   mark.position.set(r*Math.cos(a),.096+Math.max(0,r-1.102)*.127,r*Math.sin(a))
   mark.scale.set(size,.012,.73*size);mark.updateMatrix()
   crumbs.setMatrixAt(oil++,mark.matrix)
 }
 crumbs.userData.perSlice=5
 confetti.userData.perSlice=3
 confetti.count=herbs;crumbs.count=oil;group.add(crumbs,confetti)
 return {group,caps,skins}
}
