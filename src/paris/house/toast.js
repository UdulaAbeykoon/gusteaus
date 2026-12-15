import {Group,Mesh,MeshStandardMaterial,TorusGeometry} from 'three'
import {lathe} from './workshop.js'
import {crystal} from './couvert.js'
import {stemGrip,handScale} from './grasp.js'
const glass=lathe([[0,-.066],[.024,-.066],[.031,-.0654],[.033,-.0647],[.0327,-.0635],[.029,-.0632],[.017,-.0622],[.009,-.061],[.005,-.059],[.0036,-.055],[.00276,-.043],[stemGrip.r,.033],[.0037,.04],[.006,.044],[.014,.047],[.022,.051],[.027,.057],[.0305,.068],[.031,.081],[.029,.099],[.024,.127],[.0233,.134],[.0224,.134],[.0228,.127],[.028,.099],[.03,.081],[.029,.069],[.026,.058],[.0205,.052],[.013,.0498],[.006,.047],[0,.046]],36)
const surface=lathe([[0,.0469],[.007,.0475],[.013,.05],[.0205,.0522],[.0256,.0584],[.0288,.069],[.02965,.081],[.0284,.0941],[.0264,.093],[.018,.0929],[0,.09286]],38)
export function flute(parent,m,id){
 const amber=id==='elderly-woman'
 const group=new Group()
 group.name='Coupette'
 const scale=handScale[id]
 parent.add(group);group.scale.setScalar(scale)
 const cup=new Mesh(glass,crystal(m));group.add(cup)
 const lip=new Mesh(new TorusGeometry(.02307,.00061,7,36),m.gold)
 lip.position.y=.133;lip.rotation.x=Math.PI/2;group.add(lip)
 const wine=m.light(new MeshStandardMaterial({color:amber?0xe3a646:0x8e0c1d,emissive:amber?0xde6214:0x700210,emissiveIntensity:.227,metalness:.12,roughness:.16}))
 wine.customProgramCacheKey=()=>'coupette'
 const tilt={value:0}
 wine.onBeforeCompile=sh=>{
    sh.uniforms.leanWine=tilt
    sh.vertexShader='uniform float leanWine;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.y+=smoothstep(.081,.092,position.y)*leanWine*position.z;`)
 }
 const drink=new Mesh(surface,wine);group.add(drink)
 drink.castShadow=drink.receiveShadow=true
 return {group,tilt}
}
