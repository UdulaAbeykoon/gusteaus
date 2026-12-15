// npm run light regenerates the two trilinear lighting fields from the architectural plan.
import {execFileSync} from 'node:child_process'
import {deflateSync} from 'node:zlib'
import {writeFileSync,mkdirSync} from 'node:fs'
import {housePlan} from '../src/paris/house/layout.js'
import {lamps} from '../src/paris/house/lights.js'
const boxes=[],lights=lamps()
housePlan((x,z,w,d,top,y,kind)=>{
 if(['sill','window','tile','leg','seat','chair','foot','utensil','plate','board','lamp','building','wall','roof'].includes(kind))return
 if(kind==='door'&&Math.abs(x+8.34)>.13)return
 const rgb={range:[.11,.097,.11],hood:[.109,.103,.089],door:[.68,.491,.369],linen:[.873,.77,.677],column:[.385,.228,.122],copper:[.486,.229,.097],oven:[.284,.155,.083]}[kind]||[.573,.459,.362]
 boxes.push([x-w/2,y-16.14,z-d/2,x+w/2,top-16.14,z+d/2,...rgb])
},{bake:true})
const walls=[[-8.38,7.55,4.94,.81,.748,.642],[-27.55,-8.38,6.18,.412,.123,.082]]
for(const [l,r,h,red,g,b] of walls){
 for(const sign of [-1,1])boxes.push([l,0,sign>0?6.72:-7,r,h,sign>0?7:-6.72,red,g,b])
 boxes.push([l,h,-7,r,h+.31,7,red,g,b])
 boxes.push([l,-.31,-7,r,-.009,7,red*.81,g*.74,b*.69])
}
boxes.push([-28,0,-7,-27.433,6.4,7,.476,.183,.125],[7.42,0,-7,8,5,7,.66,.53,.395])
const input=[lights.length,boxes.length,...lights.flat(),...boxes.flat()].join(' ')
mkdirSync('checks',{recursive:true})
execFileSync('clang++',['-O3','-flto','-ffast-math','-std=c++17','tools/irradiance.cc','-o','checks/irradiance'])
const raw=execFileSync('./checks/irradiance',[],{input,maxBuffer:32*1024*1024})
if(raw.length!==260*46*100*8)throw Error('Probe grid size mismatch')
writeFileSync('art/Paris.vol',deflateSync(raw,{level:9}))
console.log('Baked',raw.length/8,'indoor probes with',lights.length,'emission sources and',boxes.length,'occluders.')
