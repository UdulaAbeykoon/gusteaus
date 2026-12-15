import * as T from 'three'
import atlas from '../../art/facades.png'
import shopMap from '../../art/shops.png'
import m0_Diffuse from '../../art/materials/roof_slates_02_Diffuse.jpg'
import m0_nor_gl from '../../art/materials/roof_slates_02_nor_gl.jpg'
import m0_arm from '../../art/materials/roof_slates_02_arm.jpg'
import m1_Diffuse from '../../art/materials/snow_02_Diffuse.jpg'
import m1_nor_gl from '../../art/materials/snow_02_nor_gl.jpg'
import m1_arm from '../../art/materials/snow_02_arm.jpg'
import m2_Diffuse from '../../art/materials/cobblestone_floor_08_Diffuse.jpg'
import m2_nor_gl from '../../art/materials/cobblestone_floor_08_nor_gl.jpg'
import m2_arm from '../../art/materials/cobblestone_floor_08_arm.jpg'
import m3_Diffuse from '../../art/materials/red_brick_03_Diffuse.jpg'
import m3_nor_gl from '../../art/materials/red_brick_03_nor_gl.jpg'
import m3_arm from '../../art/materials/red_brick_03_arm.jpg'
import m4_Diffuse from '../../art/materials/weathered_brown_planks_Diffuse.jpg'
import m4_nor_gl from '../../art/materials/weathered_brown_planks_nor_gl.jpg'
import m4_arm from '../../art/materials/weathered_brown_planks_arm.jpg'
import m5_Diffuse from '../../art/materials/patterned_slate_tiles_Diffuse.jpg'
import m5_nor_gl from '../../art/materials/patterned_slate_tiles_nor_gl.jpg'
import m5_arm from '../../art/materials/patterned_slate_tiles_arm.jpg'
const source=[
 [m0_Diffuse,m0_nor_gl,m0_arm],
 [m1_Diffuse,m1_nor_gl,m1_arm],
 [m2_Diffuse,m2_nor_gl,m2_arm],
 [m3_Diffuse,m3_nor_gl,m3_arm],
 [m4_Diffuse,m4_nor_gl,m4_arm],
 [m5_Diffuse,m5_nor_gl,m5_arm]
]
// Original Poly Haven GGX texture sets. ARM packs occlusion and roughness.
export function scans(load){
 const maps=source.map(triple=>triple.map(load)),facades=load(atlas),shops=load(shopMap)
 for(const t of [facades,shops]){t.colorSpace=T.SRGBColorSpace;t.anisotropy=8}
 const glazing=(u,v,w,h,brightness)=>{
   const map=facades.clone()
   map.repeat.set(w/620,h/620)
   map.offset.set((u-w/2)/620,1-(v+h/2)/620);map.needsUpdate=true
   return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffdcbe,emissiveIntensity:brightness,metalness:.11,roughness:.225})
 }
 const windows=[glazing(96,36,24,32,2.1),glazing(35,98,25,35,.06),glazing(466,158,25,35,1.65),glazing(97,159,26,36,2.37),glazing(153,35,26,34,.1),glazing(276,408,25,38,1.84)]
 const make=(index,tint,roughness,scale,repeat=1,metalness=.025)=>{
   const [map,norm,arm]=maps[index].map(tex=>{
      const t=tex.clone()
      t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=6;t.needsUpdate=true;return t
   })
   map.colorSpace=T.SRGBColorSpace
   return new T.MeshStandardMaterial({color:tint,map,aoMap:arm,aoMapIntensity:.85,roughness,metalness,normalMap:norm,normalScale:new T.Vector2(scale,scale),roughnessMap:arm})
 }
 const slate=make(0,0x8f9ac1,.44,.95,1,.116)
 slate.side=T.DoubleSide
 const pavers=make(2,0x8d8696,.62,1.1,344,.085)
 const snow=make(1,0xf3f5ff,1.1,.49,1)
 snow.emissive.set(0x111933)
 return {facades,windows,slate,pavers,shops,walkway:make(5,0xbfb2a4,.626,.92,.916,.037),snow,brick:make(3,0xffe7cf,1,.72,1.5),wood:make(4,0xfacdaf,.57,.73,1.5),tile:make(5,0xb4bbd3,.42,.91,1,.129)}
}
