// The low façades turn toward the bend and the last part of the flight
// passes a little above their window rails. Tie the bows and fir into
// real iron bars, including on the return of the restaurant cornice.
import {grid} from './house/grid.js'
import {powderHeight} from './loggia.js'
import {florist} from './guirlande.js'
import {ink,white} from './kit.js'
import {east,base,sky,depth} from './house/layout.js'
import {random} from './map.js'
export function balcons(k,m,bays,lanterns,drip){
 const {bar,box,oval,lump,sparkle}=k
 const {swag,bows}=florist(k,m)
 const rng=random(981347)
 const coats=[1,2,3].map(kind=>grid(kind===1?34:16,64,(u,v)=>{
    const x=2*u-1,z=1-2*v
    return [x*.5,powderHeight(kind,x,z),z*.5]
 }))
 const snow=o=>{
    k.put(coats[o.snowKind-1],white,o.x,o.top,o.z,o.w,1,o.d,m.snow,[0,o.snowSide===1?0:Math.PI,0])
 }
 const brass=0xab7444
 const iron=0x332b32
 k.range(47)
 const frost=random(711537)
 for(const {b,s,shelf,arm,lantern,center} of lanterns){
    const {x,y0,top:y,z,d}=shelf,edge=x-.313*s
    const stone=0xddb694
    // Corbel, projecting stone, rolled zinc nose and a thin snow crust.
    box(stone,x+s*.123,y0+.007,z,.457,.143,1.619)
    box(0xb88e70,x+s*.082,y0+.062,z,.538,.082,1.772)
    box(0xf5d3ac,x+s*.023,y0+.12,z,.651,.092,1.85)
    box(0x444552,x,y-.061,z,shelf.w,.042,d,'bronze')
    box(white,x,y-.023,z,shelf.w-.003,.038,d-.003,m.snow)
    snow(shelf)
    bar(0x74645f,[edge,y-.071,z-d/2],[edge,y-.071,z+d/2],.044,'bronze')
    for(const t of [-1,1]){
       box(stone,x+.155*s,y0-.074,z+t*.748,.358,.218,.134)
       box(0xb6866e,x+.157*s,y0-.149,z+t*.748,.286,.142,.101)
       oval(brass,edge-.008*s,y-.068,z+t*(d*.5),.043,.043,.016,'bronze')
    }
    for(let i=0;i<22;i++){
       const r=.0078+.036*frost()**1.416
       const h=.043+r*(3.113+6.32*frost())
       const Z=z-.878+i*.0837+.013*frost()
       drip(edge+s*(frost()-.5)*.026,y-.089,Z,r,h)
       if(r>.028)drip(edge-.015*s,y-.084,Z+.034,r*.473,h*.297)
    }
    const L=lantern.x,a=lantern.z,H=arm.top-.031
    const from=b.edge-.139*s
    box(iron,from+.069*s,H-.187,a,.175,.552,.153,'bronze')
    for(const q of [-.417,.037])oval(brass,from-.032*s,H+q,a,.043,.046,.043,'bronze')
    bar(iron,[from,H,a],[L-.088*s,H,a],.036,'bronze')
    bar(iron,[from,H-.348,a],[L+.12*s,H,a],.021,'bronze')
    bar(brass,[L,H,a],[L,center+.374,a],.023,'bronze')
    oval(brass,L-.089*s,H,a,.054,.052,.052,'bronze')
    oval(white,L-.091*s,H+.033,a,.049,.031,.052,m.snow)
    k.lamp(L,center,a,.727)
    for(const u of [-1,1])for(const v of [-1,1]){
       const X=L+.133*u,Z=a+.133*v
       bar(brass,[X,center-.238,Z],[X,center+.237,Z],.013,'bronze')
       oval(brass,X,center-.232,Z,.023,.031,.023,'bronze')
    }
    oval(brass,L,center-.279,a,.057,.064,.057,'bronze')
 }
 // Folded stone brackets and glass-fronted windows under the snowy
 // lip. Follow the spacing of the actual upper-floor window openings.
 for(const {b,id,s,z,existing,bright,rail,height,deck,front} of bays){
    const half=.943
    const at=(u,v=0,d=0)=>[b.edge-s*(.747+d),rail+v,z+s*u]
    const stone=id===5?0xd0a484:0xcfab95
    box(stone,...at(0,-height,-.347),.883,.092,1.946)
    box(0xe8ba98,...at(0,-height-.062,-.383),.804,.054,1.858)
    box(white,deck.x,deck.top-.025,deck.z,deck.w-.008,.029,deck.d-.006,m.snow)
    box(white,front.x,front.top-.024,front.z,front.w*.918,.032,front.d,m.snow)
    snow(deck);snow(front)
    for(const side of [-1,1]){
       const u=side*.869
       bar(iron,at(u,-height+.012),at(u,.013),.023)
       bar(iron,at(u,0,-.533),at(u,0),.026)
       bar(brass,at(u,-height+.141,-.44),at(u,-height+.141),.016,'bronze')
       oval(brass,...at(u,.033),.04,.059,.04,'bronze')
       box(stone,...at(u*.846,-height-.217,-.526),.371,.256,.158)
       bar(0x967051,at(u*.846,-height-.419,-.589),at(u*.846,-height-.061,-.086),.075)
    }
    if(!existing){
       for(let i=-4;i<5;i++){
           const u=i*.188
           const top=.034*Math.cos(u*5)
           bar(iron,at(u,-height),at(u,top),.017)
           if(i%2===0)oval(brass,...at(u,-height*.761),.038,.061,.038,'bronze')
       }
       bar(ink,at(-.9,-height+.134),at(.9,-height+.134),.02)
       bar(brass,at(-.899),at(.899),.028,'bronze')
    }
    for(let l=0;l<6;l++){
       lump(white,...at(-.79+l*.318,.014+rng()*.029,-.006),.057,.044,.209,m.snow)
    }
    if(!bright)continue
    const A=at(-half,.019,.063),B=at(half,.019,.063)
    swag(A,B,.143,.147,.902)
    bows(...at(-.071,-.141,.276),-s*Math.PI*.5,.953)
    for(let i=0;i<13;i++){
      const u=i/12
      const p=at((u*2-1)*half,-.161*4*u*(1-u)+rng()*.147-.066,.199+.094*rng())
      oval(i%4?0xffefaf:0xff9e53,...p,.022,.028,.021,'lit')
      sparkle(...p,.286,.899,0xffaa5a)
    }
 }
 const top=base+sky
 // At the end of the passage the fir turns around the stone corner.
 // Anchor it above the fanlights. Leave the open south transom clear.
 const X=east+.47,Z=depth+.53
 const runs=[[[1.855,top-.247,Z],[4.235,top-.279,Z]],[[4.235,top-.279,Z],[X,top-.204,Z]],
     [[X,top-.204,Z],[X,top-.213,4.289]],[[X,top-.213,4.289],[X,top-.307,1.304]]]
 for(const [i,[a,b]] of runs.entries()){
    if(i<2)swag(a,b,.347,.206,1.094)
    else swag(a,b,.379,.198,1.028)
    const [x,y,z]=a
    const hitch=[Math.min(x,east+.13),y+.143,Math.min(z,depth+.096)]
    bar(iron,a,hitch,.044)
    box(brass,...hitch,.146,.165,.144,'bronze')
    const turn=i<2?0:i===2?.733:Math.PI*.5
    bows(x+Math.sin(turn)*.234,y-.053,z+Math.cos(turn)*.234,turn,i===2?1.468:1.048)
    for(let j=0;j<15;j++){
       const f=j/15,v=(1-f)*f
       const p=[a[0]+f*(b[0]-a[0])+(i>1?.215:0),y-1.472*v+.159*Math.cos(j*3.4),a[2]+f*(b[2]-a[2])+(i<2?.215:0)]
       oval(j%2?0xffeeae:0xffab6b,...p,.024,.031,.024,'lit')
       sparkle(...p,.32,.873,0xffb56f)
    }
 }
 k.range(0)
}


