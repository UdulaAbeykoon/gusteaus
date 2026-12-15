// Area emitters shared by the static irradiance bake and the visible light fittings.
import {warmer,bouillon,hood} from './mise.js'
import {tables,stoves,northGlass,southGlass,pass,chandeliers,chandelierRing,walls} from './layout.js'
export const sinkLamp=[-3.271,2.117,-6.241,.321]
export const pendants=[[-1.34,2.519,3.444],[1.34,2.519,3.444],
  [-5.218,2.765,3.5],[5.11,2.765,3.5],[-4.555,2.74,-4.234],[4.22,2.74,-4.234],
  [.083,2.328,3.079,.731],[-1.85,3.836,-3.786],[-6.386,3.17,-.263],[5.773,3.077,-.317],sinkLamp]
export function lamps(){
  const array=[]
  const emit=(x,y,z,power,rgb,radius,fall,down=0)=>array.push([x,y,z,...rgb.map(c=>power*c),radius,fall,down])
  const warm=[1,.57,.281],ivory=[1,.748,.534],candle=[1,.492,.214],window=[.345,.573,1]
  for(const [x,y,z] of pendants)emit(x,y-.084,z,y<2.49?2.895:y<2.6?4.3:5.32,ivory,.241,5.62,.79)
  for(const {x,z} of stoves)for(const side of [-1,1]){
     emit(x+side*.914,2.108,z,4.48,warm,.263,3.32,.886)
     emit(x+side*.914,1.05,z+.38,.088,window,.096,.74)
  }
  for(const x of northGlass)emit(x,2.64,-6.286,5.32,window,.647,5.67)
  for(const x of southGlass)emit(x,2.69,6.25,3.42,window,.67,5.7)
  for(const x of [-3,0,3])emit(x,4.57,-.44,5.49,window,.63,6.47,.7)
  emit(-5.987,1.964,-5.959,.647,[1,.589,.248],.277,2.28,.638)
  emit(-4.917,1.282,-6.547,.573,[.174,.338,1],.214,1.14)
  emit(bouillon.x,bouillon.h+.069,bouillon.z+.111,.073,[.119,.317,1],.074,.669)
  emit(warmer.x,hood.y-.03,hood.z,3.12,warm,.356,3.067,.79)
  // Copper catches the upward spill from the four recessed hood lamps.
  for(const side of [-1,1])emit(warmer.x+side*.539,hood.y+.013,hood.z,.428,[1,.486,.228],.18,1.241)
  emit(6.851,1.384,-4.909,1.17,ivory,.373,1.962,.793)
  emit(6.213,1.172,-1.631,2.024,[1,.251,.076],.401,4.2)
  emit(pass+.412,2.602,0,2.61,warm,.416,4.1)
  for(const x of chandeliers)emit(x,chandelierRing+.311,0,15.508,[1,.564,.319],.702,6.38)
  for(const x of walls)for(const s of [-1,1])emit(x,2.927,s*5.997,3.07,candle,.361,4.579)
  for(const x of [-12.356,-17.906,-23.456])for(const s of [-1,1])emit(x,2.55,2.705*s,1.67,candle,.226,3.826)
  for(const {x,z} of tables)emit(x,1.032,z,.553,[1,.461,.223],.14,2.418,.32)
  for(const z of [-4.325,0,4.325])emit(-26.876,2.66,z,4.317,z?warm:window,.561,4.7)
  return array
}
