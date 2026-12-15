import * as T from 'three'
import {positionHorse,registerCast} from './bronze.js'
import {wings} from './plumes.js'
import {pearl,dark,ash,gilts,moss,bevel,coil,reed,pipe,turn} from './candelabra.js'
import {white} from './kit.js'
import {texture} from './materials.js'
const pi=Math.PI,half=pi*.5,tau=2*pi
function emblem(){
 const tex=texture(512,512,(g,w,h)=>{
    const bg=g.createLinearGradient(0,0,w,h)
    bg.addColorStop(0,'#141f28');bg.addColorStop(.52,'#344243');bg.addColorStop(1,'#161d21')
    g.fillStyle=bg;g.fillRect(0,0,w,h)
    g.translate(256,256)
    g.strokeStyle='#d6ad6d';g.lineWidth=3;g.fillStyle='#f2c886'
    g.strokeRect(-241,-244,482,488);g.lineWidth=1.4;g.strokeRect(-233,-236,466,472)
    g.textAlign='center'
    for(const [y,name,size] of [[-124,'P O N T',33],[-58,'ALEXANDRE',52],[40,'III',107],[156,'M C M',36]]){
       g.font=''+size+'px Didot, Georgia, serif'
       g.fillText(name,0,y,409)
    }
    for(let s of [-1,1]){
       g.beginPath();g.moveTo(s*16,92);g.lineTo(s*162,92);g.lineWidth=2.24;g.stroke()
    }
    g.rotate(.7854)
    g.fillRect(57,57,14,14)
 })
 return new T.MeshStandardMaterial({map:tex,metalness:.471,roughness:.427,emissiveMap:tex,emissive:0xffcf78,emissiveIntensity:.407})
}
export function fame(k,m,map,pegase){
 const {box,put,tube,oval,sparkle,range,bar}=k,{bronze,gilding,ashlar}=m
 const plate=emblem()
 const gold=new T.MeshStandardMaterial({roughness:.247,metalness:.891,envMapIntensity:.83,vertexColors:true,side:T.DoubleSide})
 gold.onBeforeCompile=sh=>{
   sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 n=inverseTransformDirection(normal,viewMatrix);
     float crown=pow(max(0.,dot(n,normalize(vec3(-.28,.58,.439)))),3.88);
     float wrap=smoothstep(-.849,.996,n.y);
     float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.167);
     vec3 reflecting=reflect(-normalize(vViewPosition),normal);
     vec3 worldR=inverseTransformDirection(reflecting,viewMatrix);
     float sheen=smoothstep(.29,.38,worldR.y)*(1.-smoothstep(.48,.57,worldR.y));
     float stroke=pow(max(0.,dot(worldR,normalize(vec3(-.716,.412,.483)))),16.);
     float bronze=.414+.318*worldR.y+.144*cos(5.21*worldR.z+worldR.y*2.49);
     outgoingLight*=vec3(.551,.379,.163);
     outgoingLight+=diffuseColor.rgb*(.104+.161*wrap+.628*crown+.472*rim);
     outgoingLight+=diffuseColor.rgb*vec3(1.,.762,.68)*(bronze*bronze+.862*sheen+2.12*stroke);
     #include <opaque_fragment>
   `)
 }
 const plumage=wings(),goldLeaf=0xf7b449
 const horse=pegase.children[0]
 registerCast(horse,plumage)
 const copper=0xa58047,brass=0xf7c271
 for(const {x,z,s,side} of map.banks.pylons){
   range(409)
   box(ash,x,1.2545,z,4.862,2.129,4.862,ashlar)
   box(pearl,x,9.218,z,3.46,13.798,3.46,ashlar)
   box(ash,x,16.6535,z,4.319,1.073,4.319,ashlar)
   for(const [y,w,height,c,mat] of [
      [.438,5.408,.469,ash,ashlar],[.731,5.179,.221,pearl,ashlar],
      [2.019,5.118,.166,pearl,ashlar],[2.237,5.317,.206,ash,ashlar],[2.461,4.373,.246,ash,ashlar],
      [2.669,3.898,.214,pearl,ashlar],[2.851,3.661,.136,ash,ashlar],
      [4.984,3.689,.181,pearl,ashlar],[5.123,3.817,.092,copper,gilding],
      [12.778,3.671,.211,ash,ashlar],[12.993,3.791,.209,pearl,ashlar],
      [14.318,3.917,.145,ash,ashlar],[14.478,4.064,.186,pearl,ashlar],
      [15.773,3.834,.196,copper,gilding],[15.938,4.137,.147,pearl,ashlar],
      [16.273,4.619,.197,ash,ashlar],[16.431,4.803,.132,pearl,ashlar],
      [16.592,4.927,.088,gilts,gilding],[17.176,4.571,.182,pearl,ashlar],
      [17.292,4.637,.062,white,m.snow],[17.364,3.715,.113,copper,gilding]
   ])put(bevel,c,x,y,z,w,height,w,mat)
   const h=17.419,rotation=positionHorse(s,side)
   const rot=[0,rotation,0]
   const at=(u,y,w)=>[x+u*Math.cos(rotation)+w*Math.sin(rotation),h+y,z-u*Math.sin(rotation)+w*Math.cos(rotation)]
   const {x:u,y:v,z:w}=horse.position
   put(horse.geometry,goldLeaf,...at(u,v,w),horse.scale.x,horse.scale.y,horse.scale.z,gold,rot)
   put(plumage,goldLeaf,...at(0,0,0),1,1,1,gold,rot)
   for(const t of [-1,1]){
     const nub=at(.083+t*.203,3.767,-1.388)
     oval(copper,...nub,.04,.036,.046,bronze)
     oval(0x604938,...at(.131+t*.124,3.438,-1.898),.035,.031,.034,bronze)
     oval(gilts,...at(.039+t*.199,3.598,-1.141),.062,.043,.063,gilding)
   }

   range(186)
   for(let j=0;j<4;j++){
      const a=j*half
      const here=(u,y,w)=>[x+u*Math.cos(a)+w*Math.sin(a),y,z-u*Math.sin(a)+w*Math.cos(a)]
      const wall=(c,u,y,w,W,H,D,mat=ashlar)=>box(c,...here(u,y,w),W,H,D,mat,[0,a,0])
      for(let t of [-1,1]){
         wall(ash,t*1.451,8.918,1.741,.408,7.473,.058)
         wall(pearl,t*1.299,8.918,1.791,.103,7.473,.079)
         wall(ash,t*.967,8.718,1.758,.044,6.186,.056)
         wall(pearl,t*1.056,8.718,1.759,.087,6.217,.086)
         wall(ash,t*1.106,13.628,1.814,.214,1.309,.184)
      }
      wall(ash,0,5.673,1.756,1.965,.062,.059)
      wall(pearl,0,5.534,1.758,2.171,.129,.088)
      wall(dark,0,3.892,1.756,1.62,1.834,.096,bronze)
      wall(0xfefaf1,0,3.892,1.812,1.499,1.749,.027,plate)
      for(let i=-5;i<=5;i++){
         wall(pearl,.351*i,16.087,2.163,.182,.267,.236)
         wall(copper,.312*i,15.923,1.962,.144,.148,.209,gilding)
      }
      for(let i=-2;i<=2;i++){
         oval(gilts,...here(i*.629,13.657,1.769),.287,.292,.287,gilding)
         put(reed,copper,...here(i*.629,13.657,1.993),.215,.215,.25,gilding,[0,a,0])
      }
      for(const [h,r] of [[14.933,.519],[11.532,.679]]){
         put(reed,copper,...here(0,h,1.806),r,r,r*1.742,gilding,[0,a,0])
         put(coil,brass,...here(0,h,1.839),r*.873,r*.878,r*.967,gilding,[0,a,0])
         for(let l=0;l<28;l++){
            const phi=tau*l/28,C=Math.cos(phi),S=Math.sin(phi)
            const P=here(C*r,h+S*r,1.858)
            oval(l%2?gilts:copper,...P,.069,.157,.083,gilding,[.267,a,phi-.499,'YXZ'])
         }
      }
      sparkle(...here(0,12.306,1.9),4.183,.517,0xffbe6b)
   }
 }
 range(0)
}
