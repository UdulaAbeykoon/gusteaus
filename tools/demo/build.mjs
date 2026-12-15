// Isolated trailer build. Substitutions fail loudly if a shader or camera
// no longer matches the version for which the cinematography was authored.
import {build} from 'esbuild'
import fs from 'node:fs'
import {relative} from 'node:path'
const cinema=fs.readFileSync('tools/demo/grade.glsl','utf8')
const take=fs.readFileSync('tools/demo/stock.glsl','utf8')
const patch={
 'paris/stage.js':[
  ["import {lens} from '../lens.js'","import {lens} from '../lens.js'\nimport {shot,pullFocus,lightSet} from '../../tools/demo/framing.js'"],
  ['Math.sqrt(2250000/(w*h))','Math.sqrt(10700000/(w*h))'],
  ['mapSize.set(1536,1536)','mapSize.set(3072,3072)'],
  ['moon.shadow.radius=2.26','moon.shadow.radius=4.13'],
  ['bunch(r,perched?.pulling)','const film=shot(cam,r,pip,staff);window.filmLens=film;\n   bunch(r,perched?.pulling)'],
  ['const mirror=reflection(r,scale,cam)','lightSet(cam,r,sky,moon,bounce,fill,rim,film);focus=pullFocus(film,cam,pip,focus,r);\n   const mirror=reflection(r,scale,cam)']
 ],
 'paris/temporal.js':[
   ['const strength=1.76*','const strength=window.filmLens?.rays>1?0:1.76*']
 ],
 'paris/weather.js':[
   ['3*1850','3*3390'],
   ['sz*.045/max(1.,-v.z),1.,12.','sz*.059*mix(.61,1.11,.5+.5*sin(position.z*288.14))/max(.74,-v.z),1.17,27.'],
   ['.84,.90,1.,.81*a','1.15,1.38,1.66,.951*a']
 ],
 'hero/eye.js':[ 
   ['vec3(.714,.711,.732)*spot','vec3(1.463,1.402,1.295)*spot']
 ],
 'hero/groom.js':[
   ['outgoingLight+=rim*tone*(.369+.497*primary)*core;',`
       outgoingLight+=rim*tone*(.413+.716*primary)*core;
       float edgeKey=pow(clamp(.57*normal.x+.781*normal.y-.128*normal.z,.0,1.),3.);
       float edgeFill=pow(clamp(-.742*normal.x+.641*normal.y-.106*normal.z,.0,1.),2.55);
       outgoingLight+=core*(.194+rim*.806)*(.34+.492*primary+.206*secondary)*
         (vec3(.114,.317,.594)*edgeKey+vec3(.491,.212,.083)*edgeFill);
     `]
 ],
 'paris/cast/portrait.js':[
   ['outgoingLight+=diffuseColor.rgb*vec3(.058,.084,.131)*pow(wrap,4.261);',`
     outgoingLight+=diffuseColor.rgb*vec3(.081,.147,.244)*pow(wrap,4.11);
     float rear=clamp(-.721*normal.x+.691*normal.y,.0,1.);
     float sunward=pow(rear,2.3)*pow(wrap,1.925);
     outgoingLight+=vec3(.371,.138,.054)*sunward;
     outgoingLight+=vec3(.034,.011,.009)*wrap*max(0.,normal.y);
   `]
 ],
 'paris/cuisine/service.js':[
   ["import {soupKitchen,portion} from './liquid.js'","import {soupKitchen,portion} from './liquid.js'\nimport {saucePour} from '../../../tools/demo/pour.js'"],
   ['const dye=new T.Color()', 'const dye=new T.Color(),flow=saucePour(motion,m)'],
   ["const stream=build(motion,m,'Filet de velouté',k=>k.drum(0xd3671c,0,0,0,.008,1,k.m.water))",''],
   ['stream.visible=false','flow(false)'],
   [`for(const o of [stream.children[0],sauce.children[0]]){
          o.setColorAt(0,dye)
          o.instanceColor.needsUpdate=true
       }`,'sauce.children[0].setColorAt(0,dye);sauce.children[0].instanceColor.needsUpdate=true'],
   [`if(loading&&fill>.004&&fill<.964){
       const top=tool.pos.clone().add(V(0,-.029,.01))
       const bottom=held.pos.clone().add(V(0,.039+.029*fill,0))
       stream.visible=true
       stream.position.copy(top).lerp(bottom,.5)
       stream.quaternion.setFromUnitVectors(up,top.sub(bottom).normalize())
       stream.scale.setScalar(sin(fill*PI)**.231)
       stream.scale.y=tool.pos.y-held.pos.y-.072
    }`,'flow(loading,held,tool,fill,c.age,dye)']
 ],
 'paris/cuisine/scatter.js':[
    ['for(int i=0;i<6;++i)','for(int i=0;i<19;++i)'],
    ['(float(i)+.667)/6.','(float(i)+.5)/19.'],
    ['float beams=.167*dust','float beams=.0591*dust'],
    ['.131+.847*caustic','.148+1.121*caustic'],
    ['vec3(1.11,.728,.317)*(beams*.298+caustic*.078','vec3(1.169,.862,.413)*(beams*.312+caustic*.097']
 ],
 'paris/cuisine/suzette.js':[ 
    ['len.z))/28.','len.z))/56.'],
    ['for(int i=0;i<28;i++)','for(int i=0;i<56;i++)'],
    ['.501*(b-.5)+.203*(c-.5);','.507*(b-.5)+.229*(c-.5)+.091*(texture(field,coord*7.046-vec3(.12*time,.281*time,.0))-.5);'],
    ['vec3(7.53,1.326,.087)','vec3(8.53,1.927,.132)']
 ],
 'paris/cuisine/liquid.js':[ 
    ['spoon.set(-.093,.212,amount<1?1.16:0,.12*(1-amount))',`const ripple=Math.sin(Math.PI*amount)
    spoon.set(-.217,.097,amount<1?1.39*ripple:0,.26*ripple)`]
 ],
 'paris/house/glaze.js':[
    ['vec3(.538,.381,.234)*warm+vec3(.161,.177,.253)*window','vec3(.793,.539,.275)*warm+vec3(.234,.309,.481)*window']
 ],
 'lens.js':[
   ["import * as T from 'three'","import * as T from 'three'\nimport {optics} from '../tools/demo/optical.js'"],
   ['const motion=motionHistory()','const motion=motionHistory(),coating=optics(renderer,make,target)'],
   ['uniform sampler2D frame,depth,halo,flags;','uniform sampler2D frame,depth,halo,flags,veil;\n uniform float stockAmount;\n'+cinema],
   ['liquidEye:new T.Vector4(0,0,0,0)','veil:{},stockAmount:1,liquidEye:new T.Vector4(0,0,0,0)'],
   ['renderer.setRenderTarget(target);renderer.render(scene,cam)\n   const source=stabilize?aa.finish(cam,!valid,regions,pass):target.texture',`const rays=window.filmLens||{}
   const apertureImage=coating.integrate(scene,cam,focus,pass,rays)
   const resolved=stabilize?aa.finish(cam,!valid,regions,pass):target.texture
   const source=apertureImage||resolved
   finish.uniforms.veil.value=coating.glow(source,pass)
   finish.uniforms.stockAmount.value=window.cineGain??1`],
   ['color+=glow*mix(vec3(.49,.36,.29),vec3(.354,.247,.173),city);','color+=glow*vec3(.142,.112,.081);'],
   ['color+=(.0173+.0077*kitchen)*scatter*vec3(1.,.633,.406);','color+=.0091*scatter*vec3(1.,.623,.382);'],
   ['gl_FragColor=vec4(color,1.);\n   #include <tonemapping_fragment>',take],
   ['gl_FragColor.rgb+=grain*.0095;','gl_FragColor.rgb+=grain*.0067;'],
   ['finish.uniforms.fragrance.value=aroma','finish.uniforms.aperture.value=apertureImage?Math.min(w,h)*rays.iris*(rays.rays>16?.281:.36):Math.min(w,h)*rays.iris*.784\n   finish.uniforms.fragrance.value=aroma'],
   ['Math.min(.76,1/(117*dt))*Math.min(1,velocity*1.817)','Math.min(.57,1/(144*dt))*Math.min(1,velocity*1.817)'],
   ['float samples=span>.043?(span>.6?14.:10.):6.;','float samples=span>.043?(span>.6?32.:19.):11.;'],
   ['for(int j=0;j<14;j++)','for(int j=0;j<32;j++)']
 ],
 'paris/optics.js':[
   ['for(int j=0;j<18;j++)','for(int j=0;j<38;j++)'],['(float(j)+.731)/18.','(float(j)+.731)/38.']
 ]
}
const found=new Set()
const plugin={name:'film',setup(b){
 b.onLoad({filter:/\.js$/},a=>{
   const file=relative('src',a.path)
   if(!patch[file])return
   found.add(file)
   let s=fs.readFileSync(a.path,'utf8')
   for(const [p,q] of patch[file]){
     if(!s.includes(p))throw Error('Revisit '+file+' > '+p)
     s=s.replace(p,()=>q)
   }
   return {contents:s,loader:'js'}
 })
}}
const result=await build({entryPoints:['src/paris/game.js'],plugins:[plugin],format:'iife',bundle:true,minify:true,write:false,target:'es2021',loader:{'.vol':'binary','.mp3':'binary','.glb':'binary','.png':'dataurl','.jpg':'dataurl','.webp':'dataurl'}})
for(const f in patch)if(!found.has(f))throw Error('Not patched '+f)
const html=fs.readFileSync('src/paris/game.html','utf8').replace('/*STYLES*/',()=>fs.readFileSync('src/paris/game.css','utf8')).replace('/*GAME*/',()=>result.outputFiles[0].text.replaceAll('</script','<\\/script'))
fs.mkdirSync('checks/reel',{recursive:true})
fs.writeFileSync('checks/reel/cinema.html',html)
console.log('Built the capture copy',found.size,Math.round(html.length/1048576)+' MiB')

