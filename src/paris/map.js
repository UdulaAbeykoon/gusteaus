import {balconyPlan,balconyY,lanternPlan} from './loggia.js'
import {signPlan} from './letter.js'
import {lampPlan} from './rue.js'
import {butte,elevation,plotHill,stairHeight,cupolaY} from './hill.js'
export {approachHill,overlook} from './hill.js'
import {crossingsAtCanal,walkHeight} from './canal.js'
export {canalArrival} from './canal.js'
import {shipPlan,wetDeck} from './mooring.js'
import {reliefAt} from './bronze.js'
import {seine,banksPlan,nearRiver,rampLevel,canal,berth} from './seine.js'
import {grid} from './spatial.js'
import {housePlan,venue} from './house/layout.js'
export {kitchen,dining,windowSide,serviceCart} from './house/layout.js'
import {allees} from './allees.js'
import {places} from './pergola.js'
import {garretPlan,roofDetails,supportOf,chimneyPlan,flatPlan,brow,dormerPlan,atticPlan} from './roofplan.js'
import {court,terracePlan} from './cour.js'
import {snowDepth} from './drifts.js'
import {passagePlan,passageY,inletY,east} from './galerie.js'
import {rails,apron,sheetAt,hookPoint,spanZ,spanY} from './track.js'
// The renderer and the movement controller read the same, deterministic street plan.
// +Y is up and -Z points toward the iron tower. A unit is approximately a metre.
import {tower,edge,quartierPlan,towerFootprint} from './geography.js'
export {summit,quays,launch,plaza,tower,edge,north} from './geography.js'
export const street={x:-10,z:11.68,y:0,yaw:-.005,pitch:-.261}
export const home={x:0,z:84.3,y:23,yaw:0,pitch:.092}
const valance=rails[2].z0-.841
export const awning={x:0,z:valance,y:sheetAt(rails[2],0,valance),yaw:0,pitch:-.094}
export const river=canal
export function random(seed=52931){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export function district(x,z,y=16.16){
 const place=venue({x,y,z},.09)
 if(place==='lift')return 'Ascenseur'
 if(place==='lobby')return 'Réception'
 if(place)return place==='dining'?'Salle à manger':'La Cuisine' 
 if(Math.abs(x-butte.x)<207&&Math.abs(z-butte.z)<227){
   if(Math.abs(x-butte.x)<49&&Math.abs(z-butte.z)<54&&y>butte.terrace+.63)return 'Sacré-Cœur'
   return 'Montmartre'
 }
 if(z<tower.z+392&&z>tower.z-112&&Math.abs(x-tower.x)<101)return 'Champ de Mars'
 if(z< -1504)return 'Passy'
 if(z< -1091)return 'Gros-Caillou'
 if(z< -788)return 'Les Invalides'
 if(z< -467)return 'Rue de Grenelle'
 if(nearRiver(z,15)){
   if(Math.abs(x-berth.x)<berth.length*.5&&Math.abs(z-berth.z)<berth.beam*.5&&y>=berth.y-.16&&y<.79)return 'L’Aurore'
   if(Math.abs(x-seine.centre)<21&&y>-.32)return 'Pont Alexandre III'
   return 'La Seine'
 }
 if(z< -223)return 'Faubourg Saint-Germain'
 if(Math.abs(z+40)<12)return 'Canal Saint-Martin'
 if(Math.abs(x)<11&&Math.abs(z)<11)return 'Gusteau’s' 
 if(z>58&&Math.abs(x)<36)return 'Rue des Étoiles'
 if(x< -48)return 'Les Jardins'
 if(x>39)return 'Quartier des Arts'
 if(z< -58)return 'La Rive Gauche'
 return 'Les Halles'
}
export function roofY(b,x,z){
  if(b?.heightAt)return b.heightAt(x,z)
  if(b?.berth)return wetDeck(b,x,z)
  if(b?.snowKind)return balconyY(b,x,z)
  if(b?.bronze)return b.top+reliefAt(b,x,z)
  if(b?.pavement)return elevation(x,z)+.119
  if(b?.gable)return b.top+b.rise*Math.max(0,1-Math.abs(x-b.x)/(b.w*.5))
  if(b?.ramp)return rampLevel((x-b.ramp.a)*b.ramp.sign)
  if(b?.canal)return walkHeight(b,z)
  if(b?.steps)return stairHeight(z)
  if(b?.dome)return cupolaY(b,x,z)
  if(b?.rake)return b.top+b.rake*Math.max(-b.w*.5,Math.min(b.w*.5,x-b.x))
  if(b?.brow)return b.brow+brow(x-b.x)+.093
  if(b?.tube)return supportOf(b.tube,x,z)
  if(b?.drift){
    const surface=b.drift==='ridge'?passageY(z):b.drift==='inlet'?inletY(x,z):b.top
    return surface+snowDepth(b.drift,x,z)
  }
  if(!b?.cap)return b?.top
  const h=b.cap
  const edge=Math.max(0,Math.min(1,(b.w*.5-Math.abs(x-b.x))/(b.w*.5-h.x),(b.d*.5-Math.abs(z-b.z))/(b.d*.5-h.z)))
  return b.top+edge*h.rise
}
// A stepped street wall across the canal. Offsets keep a sightline from
// the preparation window towards the tower. The outer bays rise to a
// second inhabited storey in the roof.
const upperQuays=[
  [-1,1,20.28],[1,1,23.31],[1,0,21.437],
  [-2,-1,19.61],[-1,-1,19.81],[1,-1,22.12],[2,-1,25.41],
  [-2,-3,25.67],[-1,-3,26.91],[0,-3,20.301],[1,-3,25.014],[2,-3,27.061],[3,-3,26.84],
  [-3,-4,28.14],[-2,-4,28.53],[-1,-4,27.64],[0,-4,20.371],[1,-4,24.53],[2,-4,32.51],[3,-4,24.42],
  [-3,-5,29.36],[-2,-5,27.35],[-1,-5,29.27],[3,-5,31.72],
  [-3,-6,24.31],[-2,-6,27.21],[-1,-6,25.38],[3,-6,30.12],[4,-6,29.18],
  [-1,-7,26.29],[3,-7,32.397],[-1,-8,28.63],[0,-8,31.546],[1,-8,34.784],[2,-8,33.531],
  [3,-8,33.62],[0,-9,34.436],[1,-9,33.47],[2,-9,37.26],[3,-9,32.697],
  [0,-10,36.856],[1,-10,34.41],[2,-10,35.65],[3,-10,34.711],
  [-1,-11,32.89],[0,-11,40.174],[1,-11,35.698],[2,-11,34.647],[3,-11,37.421]
]
export function createMap(){
 const rng=random(),blocks=[],colliders=[],anchors=[],strings=[],roofs=new Map(),decks=[],obstacles=[]
 const {insert,near,camera,move}=grid(),cell=(x,z)=>Math.round(x/20)+Math.round(z/20)*100
 // Layout candidates consume the same random stream even in a street
 // reservation. Rebuilding a block must not move distant skyline features.
 let reserved=false
 const slab=(x,z,w,d,top,y0=-3,kind='stone')=>{
   const b={x,z,w,d,l:x-w/2,r:x+w/2,n:z-d/2,s:z+d/2,y0,top,kind,id:colliders.length}
   if(reserved)return b
   colliders.push(b)
   insert(b)
   return b
 }
 const anchor=(x,y,z,kind='light')=>{const a={x,y,z,kind,id:anchors.length};if(!reserved)anchors.push(a);return a}
 const course=[[0,4,23],[0,3,22.6],[1,2,21.4],[2,1,22.8],[1,0,20.9],[0,-1,19.3],[-1,-1,17.9],[-1,0,16],[0,0,16]]
 for(let j=-11;j<=11;j++)for(let i=-11;i<=11;i++){
   const facingLane=i===1&&j>=-1&&j<=2
   // Across from the restaurant the boulevard contracts to a single
   // lane between two rows of shops. Keep the east lot boundary fixed.
   const bay=facingLane&&j<=0?5.297:0
   const x=facingLane?24.684-bay*.5:i*20,z=j*20
   if(j===-2||Math.abs(i-1)<2&&Math.abs(j+6)<2||i===-4&&j===1||i===4&&j===-1)continue
   const known=course.find(([a,b])=>a===i&&b===j)
   const original=known?known[2]:Math.round(10.4+12*rng()+3.1*Math.sin(.93*i+.23*j)+(rng()>.95?4.8:0))
   reserved=i===0&&(j===1||j===2)
   const terrace=upperQuays.find(([a,c])=>a===i&&c===j)
   const h=i===0&&j===-1?13.82:terrace?.[2]||original
   const special=i===0&&j===4?'home':i===0&&j===0?'kitchen':i===-1&&j===0?'dining':i===-5&&j===-5?'dome':null
   const w=special?16:facingLane?9.781+.817*rng()+bay:13.9+2.9*rng(),d=special?16:14.1+2.84*rng()
   const shell=slab(x,z,w,d,special==='home'?court.floor:h,-2,'building')
   // The whole house is solid only up to the inner court. The four roofs
   // above it have separate side walls and their own walkable surfaces.
   const b=special==='home'?{...shell,top:h}:shell
   if(special==='home')shell.special='court'
   Object.assign(b,{i,j,special,style:Math.floor(rng()*12),facingLane,chimneys:[],attics:[],decor:rng(),landmark:!!known,terrace:!!terrace})
   if(!b.special&&!b.landmark&&!(i===0&&j>=1&&j<=4)&&b.decor>.204){
     const high=b.decor>.59,shape=b.style%4
     const a=high?.035:.133,c=high?.267:.339
     const rx=(shape===2?c:shape===3?.153:a)*w,rz=(shape===1?c:shape===3?.146:a)*d
     const rise=(.449+.51*b.decor)*Math.min(4.29,w*.5-rx,d*.5-rz)
     b.cap={x:rx,z:rz,rise,snow:b.decor>.787||shape===0&&b.decor>.305}
   }
   if(i===0&&(j===4||j===3))b.drift=j===4?'home':'inlet'
   if(b.drift==='inlet'){b.top=h-east.drop;b.rise=east.drop+.724}
   if(!reserved){
     roofs.set(cell(x,z),b)
     blocks.push(b)
   }
   if(special==='kitchen'||special==='dining'||special==='dome')continue
   for(let k=0;k<2;k++){
     // Leave the dormer pavilion clear from foundation to roof.
     const s=k?1:-1,px=i===0&&j===-1&&!k?1.786:x+s*(w*.5-1.32),pz=z+(k?1:-1)*(d*.5-2.45)
     const c=slab(px,pz,1.04,1.68,roofY(b,px,pz)+1.26+rng()*1.53,b.drift==='inlet'&&px>0?b.top:h,'chimney')
     b.chimneys.push(c)
     anchor(px,c.top+.45,pz,'chimney')
     if(special==='home'||k===0&&rng()<.59)continue
     const high=h+1.28+rng()*1.9
     // The east garret retreats from the view over the canal.
     const a=b.drift==='inlet'&&k===1
       ?slab(6.792,57.573,2.331,3.361,b.top+.921,b.top,'attic')
       :slab(x+s*(w*.5-2.73),z-s*(d*.5-2.99),3.38,3.94,high,h,'attic')
     if(b.cap)a.top+=Math.max(0,roofY(b,a.x,a.z)-b.top-.63)
     b.attics.push(a)
   }
 }
 reserved=false
 // Holiday passage between the two buildings is open below the cable.
 const crossing=anchor(hookPoint.x,hookPoint.y,hookPoint.z,'crossbar')
 const block=(i,j)=>roofs.get(i+j*100)
 for(const b of blocks)slab(b.x,b.z,b.w+1.893,b.d+1.893,.106,-.02,'sidewalk')
 // Cross-street festoons. Every overhead attachment is visible and has a real world position.
 for(const b of blocks){
   const {x,z,i,j,top}=b
   if((i+j)%2===0||b.landmark){
     const to=block(i+1,j)
     if(to){
       if([to.special,b.special].some(e=>e==='kitchen'||e==='dining'))continue
       const y=Math.max(top,to.top)+5.4+2.7*rng(),z0=z-(b.drift==='inlet'?-3.584:5.2)
       const a=anchor(x+Math.min(6.05,b.w*.419),y,z0,'post'),c=anchor(to.x-Math.min(6.05,to.w*.419),y,z0,'post')
       strings.push({a,c,low:anchor((a.x+c.x)*.5,y-1.05,z0),at:top,ct:to.top})
     }
   }
   if((i-j)%3===0||b.landmark){
     const to=block(i,j-1)
     if(to){
       if([to.special,b.special].some(e=>e==='kitchen'||e==='dining'))continue
       const y=Math.max(top,to.top)+6.72+1.8*rng(),x0=x+Math.min(4.85,b.w*.406)
       const x1=b.facingLane||to.facingLane?to.x+Math.min(4.85,to.w*.406):x0
       const a=anchor(x0,y,z-6,'post'),c=anchor(x1,y,z-14,'post')
       strings.push({a,c,low:anchor((x0+x1)*.5,y-.94,z-10),at:top,ct:to.top})
     }
   }
 }
 // Crossing lights hang from the upper rigging of festival lanterns.
 for(let j=-10;j<=10;j+=2)for(let i=-10;i<=10;i+=2){
    const x=i*20+10,z=j*20+10
    if(Math.abs(x-20)<21&&Math.abs(z+120)<20)continue
    const across=x===10&&z===10
    anchor(across?25.824:x,34.5+6*rng(),across?17.719:z,'lantern')
 }
 const channel=crossingsAtCanal(slab,anchor),bridges=channel.spans
 const room=slab(-3.93,80,3.84,14,27.509,23,'home-wall')
 decks.push(room)
 const overhang=slab(-3.53,80,4.65,14.9,27.946,27.509,'home-eave')
 overhang.hood={rise:1.161,lip:.812}
 decks.push(overhang)
 for(const z of [81.64,85.14]){
    const hasPlanter=z===85.14
    const seat=slab(-1.824,z,.644,2.322,23.666,23.359,'windowSeat')
    seat.hood={rise:.218,lip:.509}
    if(hasPlanter)slab(-1.597,z,.433,1.723,23.993,23.636,'flowerbox').hood={rise:.191,lip:.122}
 }
 passagePlan(slab)
 terracePlan(slab,anchor)
 roofDetails(slab,obstacles)
 chimneyPlan(slab,anchor)
 for(const b of blocks)dormerPlan(b,slab)
 // The winding street leaves a view between the restaurant and the
 // pâtisserie. These are the actual eaves, shop and overpass supports.
 const wings=[]
 for(const s of [-1,1]){
   for(const [j,z] of [45.375,33.174,20.93].entries()){
     const edge=s<0?[-1.94,2.414,-3.849][j]:[11.52,14.294,15.047][j]
     const back=s<0?-8.04:18.116
     const h=s<0?[22.419,19.637,21.624][j]:[20.171,20.934,20.821][j]
     const x=(edge+back)*.5
     const wing=slab(x,z,Math.abs(edge-back),11.79,h,0,'wing')
     const rise=s<0?[2.731,4.063,3.304][j]:[3.119,3.288,2.83][j]
     const hip=s<0&&j===1
     wing.cap={x:wing.w*.5-(hip?2.889:.713),z:wing.d*.5-(hip?.966:.814),rise}
     Object.assign(wing,{side:s,edge,j})
     wings.push(wing)
     const windowX=x-s*(wing.w*.5+.42)
     for(const f of [-1,1]){
       const a=slab(windowX,z+f*3.2,.75,4.314,3.472,2.997,'awning')
       obstacles.push(a)
     }
     slab(x,z,wing.w+1.923,13.687,.11,-.039,'sidewalk')
     anchor(x,h+rise+.02,z,'ridge')
   }
 }
 const A=wings[0].edge,B=wings[3].edge
 slab((A+B)/2,spanZ,B-A+.05,.289,spanY+.166,spanY-.14,'aqueduct')
 const banks=banksPlan(slab,anchor),ship=shipPlan(slab,anchor,banks.rings)
 flatPlan(slab,anchor)
 const attic=atticPlan(slab,anchor,block(0,-1))
 const house=housePlan(slab)
 const garret=garretPlan(slab,anchor)
 // The tower's decks share their colliders with the rendered platforms.
 const towerDecks=towerFootprint(slab,anchor)
 const suburbs=quartierPlan(slab,anchor,random)
 const hill=plotHill(slab,anchor)
 const parks=places(tower,suburbs,slab,anchor,random(873041))
 for(const [i,b] of suburbs.streets.entries()){
    const x=b.l-1.09
    const z=b.z+1.41
    if(i%3!==1&&!elevation(x,z))obstacles.push(slab(x,z,1.674,3.573,1.641,0,'car'))
 }
 for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
   if(j===-2||(i+j)%2)continue
   if((i===0||i===1)&&j>=-1&&j<=2)continue
   obstacles.push(slab(i*20+9.51,j*20+3.05,1.673,3.573,1.641,0,'car'))
 }
 for(const [x,z] of [[4.747,17.5],[12.71,21.489],[5.44,27.419],[5.47,32.531],[11.635,37.89],[9.057,43.208],[.488,44.864],[10.216,3.05],[10.059,-1.772],[10.093,-6.594],[9.323,-14.945],[9.241,-19.186],[9.525,-25.44],[12.267,-23.067]]){
   obstacles.push(slab(x,z,1.674,3.573,1.641,0,'car'))
 }
 lampPlan(slab)
 signPlan(slab,anchor)
 const trees=allees(slab,near,anchor,random(69104))
 const dome=block(-5,-5)
 slab(dome.x,dome.z,8.83,8.83,dome.top+10.15,dome.top,'dome')
 anchor(dome.x,dome.top+14.9,dome.z,'spire')
 const balconies=balconyPlan(wings,slab)
 const lanterns=lanternPlan(wings,slab)
 return {lanterns,balconies,blocks,block,garret,banks,ship,trees,attic,suburbs,parks,hill,near,camera,anchors,strings,house,slab,move,colliders,decks,bridges,channel,towerDecks,obstacles,rails:[...rails,apron],wings,crossing,dome}
}
