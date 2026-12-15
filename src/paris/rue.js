// The narrow stretch of street between the copper sign and the canal.
// Keep the foot of each cast iron lamp on its pavement, with a solid
// plinth that also works as a hopping stone at the animal's scale.
import {noise} from './drifts.js'
const ink=0x292837,copper=0xad6446,white=0xe3ecff

const posts=[
 [8.69,-6.45],[8.69,-.39],[8.69,5.67],[7.925,-14.11],[7.925,-20.17],[7.925,-26.23],
 [13.731,-5.732],[13.731,.328],[13.731,6.388],[13.852,-13.67],[13.852,-19.73],[13.852,-25.79]
]
export function lampPlan(slab){
 for(const [x,z] of posts){
    slab(x,z,.328,.328,.564,.105,'lamp')
    slab(x,z,.132,.132,3.356,.534,'lamp')
    slab(x,z,.472,.472,4.087,3.345,'lamp')
 }
}
const bronze=0xa87544,green=0x234632
export function shopRow(map,k,scans,garland,bow){
 const {box,tube,bar,cone,lamp,oval,lump,sparkle}=k
 k.range(99)
 // Each base is turned in steps, with a fluted midsection and metal
 // collars. The lamps stand at the outer edge of the footway.
 for(const [x,z] of posts){
    const side=x>10?-1:1
    for(const [r,y,H,c] of [[.191,.149,.096,ink],[.171,.21,.06,bronze],[.152,.393,.312,ink],
      [.158,.529,.037,bronze],[.117,.607,.126,ink],[.113,.691,.077,copper],
      [.085,.742,.033,bronze],[.062,1.985,2.55,ink],[.09,3.183,.099,bronze],[.126,3.245,.093,ink]])
        tube(c,x,y,z,r,H,'bronze')
    for(let i=0;i<8;i++){
       const a=Math.PI*i/4
       tube(ink,x+.068*Math.cos(a),1.389,z+.068*Math.sin(a),.009,1.334)
    }
    lamp(x,3.657,z,1)
    cone(white,x,4.157,z,.331,.357,scans.snow)
    tube(bronze,x,4.354,z,.028,.168,'bronze')
    oval(bronze,x,4.429,z,.046,.068,.046,'bronze')
    const red=side>0?0x752134:0x284336
    for(const y of [2.361,3.027])bar(bronze,[x,y,z],[x+side*.519,y,z],.016,'bronze')
    box(red,x+side*.292,2.696,z,.369,.634,.019)
    for(const s of [-1,1]){
       box(bronze,x+side*.292,2.696+.289*s,z,.338,.013,.021,'bronze')
       oval(0xe5ba81,x+side*.292,2.699+.106*s,z,.044,.053,.014,'bronze')
    }
    oval(0xe5ba81,x+side*.292,2.691,z,.096,.057,.014,'bronze')
    // Powder thins under the warm mantle.
    for(let i=0;i<19;i++){
       const a=i*2.399,t=.196+.13*noise(x+i*5,z),r=.079+.057*noise(8+i,x-z)
       lump(white,x+Math.sin(a)*t,.111,z+t*Math.cos(a),r,r*.364,r*.87,scans.snow)
    }
 }
 // Thin catenaries of bulbs at different heights give a visible sense of
 // the distance to the towpath. The central road and shop doors stay clear.
 for(const j of [0,-1]){
    const left=map.block(0,j),right=map.block(1,j)
    const a=left.r+.18,b=right.l-.093,cz=right.z
    const count=Math.ceil((b-a)/.298)
    const heights=j===0?[16.361,13.65,11.141]:[11.18,10.14,8.614]
    for(const [i,Z] of [-5.089,-1.164,4.319].entries()){
       const z=cz+Z,h=heights[2-i]
       const x0=j===0&&h>16?7.51:a
       for(const u of [x0,b]){
          const dir=u===x0?1:-1
          bar(ink,[u-.233*dir,h,z],[u+.259*dir,h,z],.024)
          box(bronze,u-.076*dir,h,z,.185,.17,.141,'bronze')
       }
       const point=u=>[x0+u*(b-x0),h-2.581*u*(1-u),z]
       for(let n=0;n<count;n++){
          const p=point(n/count),q=point((n+1)/count)
          bar(green,p,q,.014)
          const [x,y]=point((n+.5)/count)
          tube(green,x,y-.037,z,.031,.109)
          oval(n%3===0?0xffc665:0xfff2bf,x,y-.114,z,.044,.076,.044,'lit')
          sparkle(x,y-.114,z,.59,.907,0xffa94f)
       }
    }
    const shop=right.l-.401
    // Cafe lamps, enameled projecting signs and the snowy tops of the
    // painted timber headers continue round both street corners.
    const color=j===0?0x7f2429:0x193a32
    const y0=3.844
    for(const s of [-1,1]){
       const z=cz+s*3.89
       garland([right.l-.502,y0,z-3.27],[right.l-.502,y0,z+3.27],.374,.141,.832)
       bow(shop-.222,y0-.358,z,-Math.PI*.5,.799)
       for(const u of [-1,1]){
         const Z=z+2.806*u
         bar(ink,[shop+.38,2.951,Z],[shop-.478,2.951,Z],.034)
         lamp(shop-.466,2.694,Z,.613)
         bar(bronze,[shop+.39,3.51,Z],[shop-.476,2.952,Z],.018,'bronze')
       }
       box(color,shop,3.525,z,.892,.367,6.584)
       box(white,shop-.004,3.731,z,.891,.062,6.587,scans.snow)
       box(0xd09c56,shop-.446,3.376,z,.042,.039,6.554,'bronze')
       box(0xd09c56,shop-.446,3.681,z,.042,.021,6.554,'bronze')
    }
    for(const h of j===0?[8.16,14.169,20.34]:[7.365,13.681]){
       for(const s of [-1,1]){
          const z=cz+3.572*s
          garland([shop-.141,h,z-3.53],[shop-.141,h,z+3.53],.598,.114,1.01)
          bow(shop-.22,h-.541,z,-Math.PI/2,1.093)
       }
    }
    const z=cz+5.741,x=right.l-.98,y=5.815
    bar(ink,[right.l,y+1.041,z],[x-.898,y+1.041,z],.042)
    bar(ink,[right.l,y+1.721,z],[x-.444,y+1.041,z],.035)
    for(const side of [-1,1])bar(ink,[x+.594*side,y+.521,z],[x+.594*side,y+1.041,z],.022)
    box(bronze,x,y,z,1.783,1.083,.111,'bronze')
    box(color,x,y,z,1.704,1.005,.121)
    for(const side of [-1,1]){
       k.sign(j===0?'Le Pavillon':'Des Lys',x,y+.026,z+.066*side,1.615,.492,side>0?0:Math.PI)
       for(const f of [-1,1])oval(0xffcd82,x+.79*f,y+.397*side,z,.051,.051,.093,'lit')
    }
    for(const s of [-1,1]){
       const x=s<0?left.r+.83:right.l-.832
       for(let i=0;i<59;i++){
          const z=cz+(i-29)*.237,n=noise(z*1.811,x),t=noise(x*1.884,z*.576)
          if(n>.262)lump(0xe0e6ff,x+s*.096*n,.112,z,.161+.104*t,.021+.092*n*t,.226+.103*n,scans.snow)
       }
    }
 }
 k.range(0)
}
