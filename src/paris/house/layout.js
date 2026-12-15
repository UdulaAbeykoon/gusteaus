import {crewContact} from './crewContact.js'
import {guestPieces} from './tableContact.js'
import {occupied,seatRadius,chairAngle} from './reservations.js'
import {marquise,relieveCornice} from '../marquise.js'
import {trolley,trolleySolids,counterSolids,well,reducers} from './trolley.js'
import {shaftCollisions,vestibule,aboard} from './lift.js'
import {placeSolids,passDishes,counters,cupboard,bouillon,stock,warmer,hood,hanging,rodHeight,byGlass,rimHeight} from './mise.js'
// Everything in the restaurant is specified in metres relative to the tiled floor.
// The same dimensions drive contact, the camera, the models and the steam emitters.
export const base=16.14,west=-27.54,east=7.56,pass=-8.34,depth=6.8,sky=4.94,vault=6.18
export const casement={half:.37,jamb:1.178,glass:.754,lintel:2.749,sill:.019}
export const hatch={half:.223,lower:.291,bank:.473,lip:.627,edge:.676,bar:.081,z:6.862,d:.298,head:1.854}
export const parapet=marquise.r+.097,geraniumX=2.106
// A pair of sliding lower panels protects the floor from draughts. The
// moving gap is already full width before the head or the lens reaches it.
export function panelTravel(p,eye,over){
 if(over)return 0
 const approach=q=>{
   const d=Math.abs(q.z-depth)
   if(d>=1.071||Math.abs(q.x)>.867||q.y<base-.462||q.y>base+hatch.lower+.03)return 0
   const s=Math.max(0,Math.min(1,(1.064-d)/.592))
   return s*s*(3-2*s)
 }
 return .388*Math.max(approach(p),approach(eye))
}
export const work={x:0,z:3.48,w:4.54,d:1.44,h:.91}
export const block={type:'prep',name:'Chopping board',x:-.213,z:3.004,w:.546,d:.337,h:.028,y:work.h+.028,
   stand:{x:-.196,z:2.451,a:0},r:.977}
export const chefs={
  commis:{x:-3.805,z:-5.598,size:1.119,apron:.216,stance:.138,sign:-1,shorten:.158},
  elder:{x:warmer.x-.001,z:-5.594,size:1,apron:.213,stance:.206,sign:-1},
  cook:{x:-1.361,z:-1.884,size:1,apron:.164,stance:.105},
  baker:{x:1.306,z:2.572,size:1.078,apron:.15,stance:.149}
}
export const pastry={x:chefs.baker.x,z:2.967,w:.658,d:.411,h:.029,depth:.016,radius:.037,stroke:.057}
export const fungus={x:1.875,z:2.968,w:.432,d:.368,h:.029,y:work.h+.029,bowlX:2.178,bowlZ:2.955}
export const attended=(side,i,s)=>side<0&&i===1&&s===-1
export const heating=(side,i,s)=>s===1||!i||attended(side,i,s)
export const kitchen={x:0,y:base+work.h,z:3.505,yaw:.044,pitch:.037,facing:2.576}
export const dining={x:-10.43,y:base,z:0,yaw:-Math.PI/2,pitch:-.083,facing:-Math.PI/2}
export const windowSide={x:byGlass.x-.1205,y:base+byGlass.h+rimHeight(byGlass.s),z:byGlass.z-.12,yaw:Math.PI/2,pitch:.032,facing:2.354,stride:4.731}
export const serviceCart={...trolley,y:base+trolley.h}
export const places={kitchen,dining,windowSide,serviceCart}
export const stoves=[-1,1].map(side=>({side,x:side*2.377,z:-.691,w:3.06,d:1.835,h:.918}))
// The two free front burners carry shallow copper dishes for confit.
export const casseroles=stoves.map(({x,z,h,side},i)=>{
 const X=x+side*.969,Z=z+.451
 return {name:'Ratatouille',type:'braise',i,side,x:X,z:Z,y:h+.024,radius:.108,
   r:1.144,stand:{x:X-.015,z:z+1.284,a:Math.PI}}
})
// The back centre rings have room for a shallow crêpière and its
// handle. Take it in the right hand and work from the north aisle.
export const griddles=stoves.map(({x,z,h,side},i)=>{
 const Z=z-.451
 return {name:'Crêperie',type:'crepe',x,z:Z,y:h+.023,side,i,radius:.168,
    r:1.19,stand:{x:x+.111,z:z-1.313,a:0}}
})
export const benches=[work,
  {x:-5.22,z:3.58,w:2.798,d:1.245,h:.904},
  {x:5.13,z:3.58,w:2.367,d:1.24,h:.909},
  {x:-4.49,z:-4.011,w:3.411,d:1.174,h:.912},
  {x:4.05,z:-4.011,w:3.432,d:1.174,h:.911}]
export const northGlass=[-4.638,-1.54,1.54,4.62]
export const southGlass=[-5.48,-2.785,2.785,5.48]
export const tables=[]
for(let i=0;i<5;i++)for(let j of [-1,1]){
  const x=-11.22-3.578*i-(i===0&&j===1?.846:0),z=j*(i%2?4.68:4.38),r=i%2?.657:.744
  tables.push({x,z,r,angle:.264*Math.sin(i*7+j+2),count:4})
}
for(let x of [-14.29,-21.83])for(let s of [-1,1])tables.push({x,z:s*1.905,r:.583,angle:.284*s,count:3})
for(const [index,t] of tables.entries()){
 t.index=index;t.angle=chairAngle[index]??t.angle
}
export const columns=[]
for(const s of [-1,1])for(const x of [-12.356,-17.906,-23.456])columns.push({x,z:3.14*s})
export const walls=[-25.63,-21.8,-17.96,-14.12,-10.28]
// Horizontal extent of the tied drapes and their tassels. Each panel
// has a full lower fold and narrows at the tie near head height.
export const drapes=[]
for(const s of [-1,1]){
 for(const x of walls)for(const edge of [-1,1]){
    const X=x+edge*1.402,Z=s*(depth-.488)
    for(const u of [-.239,.167])drapes.push({x:X-u*edge,z:Z-.174*edge,r:.279})
 }
 for(const z of [-4.27,0,4.27])for(const u of [-.239,.167])
    drapes.push({x:west+.838,z:z+s*1.628-u,r:.276})
}
// The lowest crystal hangs 1.168 m below the hoop. Leave clearance
// for the lifted toque, even in the middle of the service aisle.
export const chandelierRing=3.793
export const chandeliers=[-12.16,-17.96,-23.76]
export const fireplace={x:7.006,z:-1.62,d:3.645,sill:{x:6.289,w:1.159,top:.8675}}
export const serving={x:.106,z:3.687,s:.092,h:work.h}
export function venue(p,pad=0){
  const {x,y,z}=p
  if(aboard(p)&&y<base+2.391&&y>-.01)return 'lift'
  if(vestibule(p))return 'lobby'
  if(Math.abs(z)>depth+pad||x<west-pad||x>east+pad||y<base-.24||y>base+(x<pass?vault:sky)+pad-.025)return ''
  return x<pass?'dining':'kitchen'
}
export function seats(table){
  const {x,z,angle,count,index}=table
  return Array.from({length:count},(_,j)=>{
     const a=j*2*Math.PI/count+angle
     const dx=Math.sin(a),dz=Math.cos(a),q=seatRadius(table,j)
     return {a,x:x+dx*q,z:z+dz*q,dx,dz,j,guest:occupied(index,j)}
  })
}
export function placeAt(t,c,u,v){
 return [t.x+u*c.dz+v*c.dx,t.z-u*c.dx+v*c.dz]
}
export function housePlan(slab,{bake=false}={}){
 const steam=[],guests={},settings={}
 let setting
 const add=(x,z,w,d,y,h,kind)=>slab(x,z,w,d,base+y+h,base+y,kind)
 const disk=(x,z,r,y,h,kind,n=7)=>{
   if(!bake){
     const solid=add(x,z,2*r,2*r,y,h,kind)
     if(solid)solid.round=r
     return solid
   }
   for(let j=0;j<n;j++){
     const u=(2*j+1)/n-1
     add(x,z+r*u,2*r*Math.sqrt(1-u*u),r*2/n+.0001,y,h,kind)
   }
 }
 if(!bake)shaftCollisions(slab)
 for(const s of [-1,1]){
   const sign=base+vault+.313
   for(const z of [-4.67,4.73])slab(-18.077+s*7.363,z,1.389,2.184,sign+1.733,sign,'chimney')
   slab(-10,s*9.132,5.953,2.197,3.377,3.069,'marquee')
   relieveCornice(-10,s*8.117,36.061,.334,15.71,15.981,(x,z,w,d)=>slab(x,z,w,d,15.981,15.71,'ledge'))
   for(let i=0;i<11;i++){
     const x=-10+(i-5)*36/11
     for(const y of [4.624,8.144,11.775])slab(x,s*8.336,1.989,.451,y,y-.157,'balcony')
     if(i!==5)slab(x,s*8.424,36/11,.874,3.674,3.297,'canopy')
   }
   for(const [a,b] of s<0?[[west,east]]:[[west,-parapet],[parapet,east]]){
      slab((a+b)*.5,7.774*s,b-a,.05,16.816,16.768,'rail')
      slab((a+b)*.5,7.774*s,b-a,.05,16.544,16.493,'rail')
      slab((a+b)*.5,7.774*s,b-a,.05,16.278,16.228,'rail')
   }
 }
 const roofline=base+vault+.313
 slab(-18.099,3.616,11.532,.544,roofline+2.718,roofline+.64,'marquee')
 slab(-17.961,3.602,2.819,.425,roofline+5.523,roofline+2.51,'marquee')
 for(let i=-3;i<=3;i++)slab(-17.961+i*1.81,3.436,.091,.104,roofline+2.601,roofline,'post')
 for(const b of stoves)disk(b.x+b.side*.251,-3.252,.431,sky+.34,1.655,'vent',6)
 for(let j=0;j<16;j++){
    const z=(j-7.5)*.302
    add((east+pass)/2,z,7.596,.302,sky+.284,Math.max(.012,.419-Math.abs(z)*.228),'skylight')
 }

 add((west+east)*.5,0,east-west,2*depth,-.15,.15,'tile')
 add((pass+east)*.5,0,east-pass+.25,13.94,sky,.342,'roof')
 add((west+pass)*.5,0,pass-west+.25,13.94,vault,.313,'roof')
 for(const s of [-1,1]){
   add(pass+5*s*.002, s*4.045,.248,5.58,0,vault,'door')
   add(pass-.683,s*1.186,1.296,.118,0,2.46,'door')
   add((west+pass)/2,s*depth,pass-west,.27,0,vault,'wall')
   const a=casement
   add(s*(a.half+a.jamb)/2,depth,a.jamb-a.half,.095,0,a.lintel,'window')
   add(s*1.336,depth+.154,.39,.521,0,2.852,'wall')
   add(s*4.43+(s<0?-.39:0),depth,s<0?7.15:6.38,.256,0,sky,'wall')
 }
 add(pass,0,.25,2.53,2.52,vault-2.52,'wall')
 add(0,depth,2.54,.262,casement.lintel,sky-casement.lintel,'wall')
 // Limestone coping behind the canvas and the two terracotta pots.
 for(const s of [-1,1]){
    const w=parapet-1.36
    add(s*(1.36+w/2),7.105,w,.357,.011,.421,'ledge')
    disk(s*geraniumX,7.18,.155,.432,.371,'planter')
 }
 // The little service window has two passages. Run below the stool,
 // or carry the leap over it through the clear upper lights.
 add(0,depth,casement.half*2,.132,hatch.lower,hatch.edge-hatch.bar-hatch.lower,'window')
 add(0,depth+.5*(.034+hatch.lip),2.237,hatch.lip-.034,hatch.lower,hatch.bank-hatch.lower,'sill')
 add(0,hatch.z,2.258,hatch.d,hatch.edge-hatch.bar,hatch.bar,'sill')
 for(const s of [-1,1]){
    const w=casement.half-hatch.half
    add(s*(hatch.half+w*.5),depth,w,.126,hatch.edge,hatch.head-hatch.edge,'window')
 }
 add(0,depth,casement.half*2,.141,hatch.head,casement.lintel-hatch.head,'window')
 add(0,depth,2.36,.33,0,casement.sill,'sill')
 add(0,depth+.161,2.402,.37,-.142,.142,'sill')
 add(east,0,.26,depth*2,0,sky,'wall')
 add(west,0,.26,depth*2,0,vault,'wall')
 // The easternmost north casement opens above the draining board.
 add((pass+3.51)*.5,-depth,3.51-pass,.27,0,sky,'window')
 add((5.73+east)*.5,-depth,east-5.73,.27,0,sky,'window')
 add(4.62,-depth,2.23,.28,0,1.088,'sill')
 add(4.62,-depth,2.23,.28,3.44,sky-3.44,'window')
 for(const b of benches){
   const {x,z,w,d,h}=b
   add(x,z,w,d,h-.1175,.1175,'prep')
   add(x,z,w-.162,d-.16,.1595,.055,'shelf')
   for(const s of [-1,1])for(const t of [-1,1])
     add(x+s*(w/2-.124),z+t*(d/2-.12),.09,.09,0,h,'foot')
 }
 for(const {x,z,w,d,h,side} of stoves){
   add(x,z,w+.153,d+.158,0,h,'range')
   const X=x+side*.354
   for(const s of [-1,1])disk(X+s*.907,z,.031,h,.858,'post')
   for(const level of [1.211,1.511])add(X,z,1.967,.399,level-.0195,.039,'rack')
   for(const p of passDishes({x,z,side}))disk(p.x,p.z,p.r,p.y,p.h,'plate')
   if(!bake){
      // Separate landing pads on the upper warming shelf. A jolt to one
      // tub must not carry a player standing on its neighbour.
      for(let j=-3;j<=3;j++){
         const tools=Math.abs(j)<2
         const vessel=disk(X+j*.223,z,tools?.103:.089,1.531,tools?.132:.146,'copper')
         if(tools)disk(X+j*.223,z,.047,1.663,.211,'utensil')
      }
   }
   add(x,z,w+.332,d+.38,2.117,.846,'hood')
   add(x,z,.932,.92,2.681,sky-2.681,'flue')
   for(const i of [-1,0,1])for(const s of [-1,1]){
     const a=x+i*.969,b=z+s*.451
     if(i*side===1&&s===1||!i&&s<0)continue
     const r=i===0?.232:.18,t=i===0?.37:i===-side?.254:.173
     disk(a,b,r,h,t+.016+(heating(side,i,s)?0:.18*r),'copper',4)
     if(heating(side,i,s))steam.push([a,base+h+t,b,.365+.049*(i+1)])
   }
 }
 {
   const {x,z,r,h,height}=warmer
   add(-2.225,-6.541,4.008,.098,.917,1.223,'splashback')
   for(const [a,b,c,r,d,yaw] of hanging){
      const u=Math.abs(Math.sin(yaw)),v=Math.abs(Math.cos(yaw))
      add(a,c,2*r*v+d*u,2*r*u+d*v,b-r,2*r,'copper')
      add(a,c,.047,.049,b+r,rodHeight-b-r,'handle')
   }
   add(-3.182,-6.334,2.156,.033,rodHeight-.016,.033,'rail')
   add(x,z,warmer.width,warmer.depth,h,.041,'range')
   disk(x,z,r,h+.041,height,'copper')
   add(x,hood.z,1.886,hood.r*2,hood.y-.012,1.288,'hood')
   add(x,hood.z,.548,.548,hood.y+1.251,sky-hood.y-1.251,'flue')
   steam.push([bouillon.x,base+bouillon.h+bouillon.grate+bouillon.height,bouillon.z,.345])
   steam.push([stock.x,base+h+stock.height,stock.z,.381])
   steam.push([x,base+h+.041+height,z,.473])
 }
 {
   const {x,z,w,d,y,h}=cupboard
   add(x-.047,z,w+.099,d+.053,y-.041,h+.119,'shelf')
   add(7.267,z+.066,.29,2.447,2.872,.114,'sill')
 }
 trolleySolids(add,disk)
 for(const [x,z,w,d,h] of counters){
    if(z< -6)counterSolids(add,disk,x,z,w,d,h)
    else add(x,z,w,d,0,h,'counter')
 }
 {
   const {x,z,d,sill}=fireplace
   add(x,z,1.145,d,0,sky,'oven')
   const stone=add(sill.x,z,sill.w,d-.046,sill.top-.147,.147,'hearth')
   if(stone)stone.hood={rise:.329,lip:5.853-(sill.x-sill.w*.5)}
   add(6.14,z,.574,d-.285,0,sill.top-.147,'oven')
   add(6.195,z,.51,2.306,sill.top,1.544,'grate')
   for(const s of [-1,1])add(6.305,z+s*1.443,.265,.496,sill.top,1.471,'oven')
   add(6.721,z,1.148,d+.166,2.32,.3055,'mantel')
 }
 if(!bake){
   for(const site of casseroles){
      const {x,z,y,radius}=site
      disk(x,z,.176,y-.024,.025,'range')
      const pan=disk(x,z,radius,y,.068,'copper')
      if(pan){pan.casserole=site.i;pan.precise=true}
   }
   for(const site of griddles){
      const {x,z,y,radius}=site
      disk(x,z,.177,y-.023,.024,'range')
      const pan=disk(x,z,radius,y,.039,'copper')
      if(pan){pan.griddle=site.i;pan.precise=true}
      for(let i=0;i<6;i++){
         const u=i*.053
         disk(x-.048-.282*u,z-.167-u,.017,y+.035+.197*u,.027,'handle')
      }
   }
   placeSolids(benches,add,disk)
   add(block.x,block.z,block.w,block.d,work.h,block.h,'board')
   crewContact(chefs,add,disk)
   const b=pastry,Y=work.h+b.h
   add(b.x,b.z,b.w,b.d,work.h,b.h,'board')
   add(fungus.x,fungus.z,fungus.w,fungus.d,work.h,fungus.h,'board')
   disk(fungus.bowlX,fungus.bowlZ,.076,work.h,.084,'copper')
   disk(b.x,b.z,.153,Y,b.depth,'dough')
   add(b.x,b.z,.49,2*(b.stroke+b.radius),Y,b.radius*2+b.depth,'pin')
   for(const s of [-1,1])add(b.x+s*.191,b.z-.041,.114,.229,Y+.034,.09,'hand')
 }
 for(const {x,z,h,steam:radius} of reducers)steam.push([x,base+well.support+h,z,radius])
 for(const {x,z,h,s} of [serving,byGlass]){
   steam.push([x-.033,base+h+.036,z-.031,.113],[x+.029,base+h+.033,z+.037,.086],[x,base+h+.037,z,.164])
   // Toe contact is resolved separately against the actual glazed surface.
   // The centre of mass can pass beside the outer lip without climbing it.
   const lip=rimHeight(s)
   const rim=disk(x,z,1.54*s,h,lip,'plate')
   if(rim)rim.narrowRim=true
   for(const [r,b,t] of [[1.095,lip,.339*s],[.571,.339*s,.442*s]]){
      const inner=disk(x,z,r*s,h+b,t-b,'plate')
      if(inner)inner.precise=true
   }
 }
 if(!bake){
    // The painted panelling sits just inside the masonry shell.
    for(const s of [-1,1])add((west+pass)/2,s*(depth-.166),pass-west,.311,0,5.45,'wall')
    add(west+.144,0,.26,depth*2,0,5.45,'wall')
    for(const {x,z,r} of drapes)disk(x,z,r,0,5.4,'drape')
 }
 for(const {x,z} of columns)disk(x,z,.267,0,vault,'column')
 for(const table of tables){
   const {x,z,r}=table
   disk(x,z,r,.704,.062,'linen',9)
   // There is just room to run underneath the hem on all fours.
   if(!bake)disk(x,z,r,.218,.486,'skirt')
   disk(x,z,.174,0,.704,'pedestal',4)
   disk(x,z,.086,.767,.361,'lamp',4)
   if(!bake){
     disk(x,z,.247,0,.126,'pedestal')
     disk(x+.197*Math.cos(table.angle),z-.21*Math.sin(table.angle),.078,.767,.227,'vase')
   }
   for(const c of seats(table)){
     const guest=c.guest
     if(guest)guests[guest.id]=guestPieces(c,disk,bake,base)
     disk(c.x,c.z,.242,.334,.135,'seat',4)
     if(!bake){
       for(let j=-2;j<=2;j++)disk(...placeAt(c,c,j*.076,.213), .053,.418,.639-.039*Math.abs(j),'chair')
       const v=r-.193
       const [X,Z]=placeAt(table,c,0,v)
       disk(X,Z,.137,.766,.021,'plate')
       if(!guest){
          disk(X,Z,.031,.784,.119,'napkin')
          for(const sign of [-1,1])disk(...placeAt(table,c,.061*sign,v-.014),.04,.791,.085,'napkin')
       }else if(guest.service){
          const dish=disk(X,Z,.107,.775,.089,'soup')
          if(dish){dish.top=base+.7751;dish.moving=true}
          settings[guest.id]=dish
          if(guest.order)setting=dish
       }else if(guest.meal==='soup'){
          disk(X,Z,.092,.775,.0547,'soup')
          steam.push([X,base+.819,Z,.109],[X-.032,base+.82,Z+.031,.087])
       }else if(guest.meal==='savoury'){
          disk(X,Z,.072,.775,.027,'scallops')
          disk(X,Z,.024,.802,.018,'purée')
       }else if(guest.meal==='dessert'){
          const chocolate=guest.model==='elderly-man'
          disk(X,Z,.047,.775,chocolate?.059:.041,'pastry')
          if(chocolate)disk(X-.071,Z,.024,.775,.03,'cream')
       }
       for(const j of [0,1]){
         if(!j&&guest?.meal==='dessert')continue
         disk(...placeAt(table,c,-.09-j*.092,v-.18+j*.047),j?.035:.042,.767,j?.174:.202,'glass')
       }
     }
     for(let i of [-1,1])for(let j of [-1,1])
       add(c.x+(i*c.dz+j*c.dx)*.174,c.z+(j*c.dz-i*c.dx)*.174, .041,.041,0,.377,'leg')
   }
 }
 return {steam,guests,setting,settings}
}
