import {reducers,well} from './trolley.js'
// Stations in the prep kitchen. The same recipe supplies the models and the
// solids used by the player's paws, tail, collision capsule and camera.
// The lower warming rack leaves room for the animal below the next
// shelf. Use the actual dish radii and stacking intervals for contact.
export function passDishes({x,z,side}){
 const counts=side<0?[8,3,10,3,11]:[10,3,9,3,10]
 return counts.map((n,i)=>{
   const bowl=i%2===1,r=bowl?.094:.135,y=1.232
   const h=bowl?.071+.022*(n-1):(.173+.061*(n-1))*r
   return {x:x+side*.354+.313*(i-2),y,z,n,bowl,r,h}
 })
}
export const board={x:.461,z:3.26,w:.444,d:.304,h:.027}
export const cupboard={x:7.193,z:-4.909,w:.484,d:2.451,y:1.472,h:.931}
export const counters=[
   [-.42,-6.208,14.917,.887,.939],[-7.72,-3.98,.948,4.82,.918],[-7.72,4.03,.957,4.83,.92],
   [6.939,3.80,.92,5.36,.959],[6.939,-5.13,.92,2.672,.936],
   [-5.432,6.178,4.743,.89,.946],[5.183,6.178,4.087,.883,.946]
]
// The runners stop before the neighbouring cabinet's full extension.
// Leave space for the chariot, two standing cooks, the step and the
// narrow return of the last prep bench. Share the actual bay widths
// with the sliding surfaces, drawer contents and visible brass knobs.
const openings=[
 [[-7.201,-6.714,1],[-5.138,-4.142,2],[-3.457,-1.702,3],[-1.019,6.414,15]],
 [[-5.212,-1.589,8]],
 [[1.639,5.197,8]],
 [[1.141,2.917,3],[4.251,5.202,2]],
 [[-5.21,-3.812,3]],
 [[-7.187,-3.082,8]],
 [[3.156,6.43,7]]
]
export const drawerBays=counters.map(([x,z,w,d],i)=>{
   const side=d>w
   const u=side?-Math.sign(x):0,v=side?0:-Math.sign(z)
   return openings[i].flatMap(([a,b,n])=>Array.from({length:n},(_,j)=>{
      const D=(b-a)/n,pos=a+(j+.5)*D
      return {x:side?x+u*(.5*w-.049):pos,z:side?pos:z+v*(.5*d-.049),u,v,w:D}
   }))
})
export function tableProps({pan,plate,towel,basket,whisk,cruet,pepper,carrot,prepCup,bouquet,jug},i,{x,z,w,h:y}){
   for(let n=0;n<3;n++){
      const X=x+(n-1)*w*.269
      if(n===1||i%2===1)plate(X,.215,z-.113,.153,7+n,false)
      else pan(X,.218,z-.098,.173,.159,true,i*.479+n*.423)
   }
   // Clusters of clean china under both long edges leave the centre open.
   for(const s of [-1,1]){
     const X=x+s*w*.337,Z=z+(i===0?.392:.312)
     plate(X,.215,Z,.133,15+(i%4),false)
     plate(X-s*.284,.215,Z-.021,.116,7+(i%6),false)
     prepCup(X-s*.166,.215,z-.284,.071,0xb86833)
   }
   if(i===0)return
   towel(x-.241,y,z+.332,.321)
   if(i%2){
     basket(x+w*.311,y,z+.023,.198)
     whisk(x-w*.278,y,z+.084);cruet(x-w*.318,y,z-.213,.299)
     pepper(x+.152,y,z-.259,.266)
     for(let j=0;j<4;j++)carrot(x-.171+j*.044,y,z-.199,.018,.215,-.39+.142*j)
     prepCup(x+.299,y,z+.205,.074,0x992211)
   }else{
     for(const s of [-1,1])plate(x+s*w*.315,y,z+.166,.146,10,false)
     bouquet(x-.494,y,z-.281);jug(x+.781,y,z-.264)
     pan(x+.198,y,z-.184,.195,.193,false,.049)
   }
}
export function mainProps({pepper,plate,cruet,bouquet,pan,prepCup,towel,lemon,garlic,carrot,tomato,whisk,basket,jug},y){
 pepper(-.94,y,3.824,.278);pepper(-.835,y,3.742,.131,true)
 pepper(-.973,y,2.994,.151,true)
 plate(-1.783,y,3.51,.145,18,true)
 plate(-1.539,y,3.086,.118,7,false)
 cruet(-1.226,y,3.313,.314);cruet(-1.326,y,3.259,.28,0x531f19)
 bouquet(-1.94,y,3.047,26,.25);pan(-1.904,y,3.898,.164,.109,true,.061)
 prepCup(-.856,y,3.189,.079,0xba3619);prepCup(-.681,y,3.082,.063,0xffe5a3)
 towel(-.554,y,3.816,-.189)
 lemon(-.29,y,3.482,.031);garlic(-.381,y,3.539)
 lemon(-.35,y,3.598,.029);garlic(-.443,y,3.603,.023)
 garlic(-.315,y,3.372,.022)
 const bx=board.x,bz=board.z
 for(let j=0;j<3;j++)tomato(bx+.117-j*.071,y+.027,bz-.076+.036*(j%2),.035+.002*j)
 carrot(bx+.072,y+.027,bz+.064,.0175,.167,1.62)
 tomato(.283,y,3.51,.041);tomato(.359,y,3.467,.036);tomato(.362,y,3.575,.037)
 tomato(.532,y,3.643,.05)
 prepCup(.72,y,3.72,.084,0xffe9d5);prepCup(.869,y,3.207,.088,0x9c3521)
 whisk(.938,y,3.48);cruet(.806,y,3.018,.28)
 towel(1.264,y,3.73,-.169);plate(1.837,y,3.47,.144,17,true)
 basket(1.45,y,3.451);jug(1.923,y,3.854);jug(1.684,y,3.864,.163)
 bouquet(2.125,y,3.697)
}
export function largeCounterProps(p){
 windowProps(p)
 for(const [x,z,w,d,H] of counters){
   if(z< -6)continue
   const side=d>w,N=Math.max(1,Math.round(Math.max(d,w)/.648)),D=Math.max(d,w)/N
   const sign=side?Math.sign(x):Math.sign(z)
   const u=side?-sign:0,v=side?0:-sign
   for(let j=0;j<N;j++){
     const q=(j-(N-1)/2)*D
     const X=x+q*Math.abs(v)+u*(w*.5-.049),Z=z+q*Math.abs(u)+v*(d*.5-.049)
     if(j%3===1)p.plate(X-u*.417,H,Z-v*.417,.129,7+j%8,false)
     const passEnd=side&&x<0&&z>0&&j===0
     if(j%6===0)p.jug(X-u*(passEnd?.697:.298),H,Z-v*.298,.217)
     if(j%7===2)p.towel(X-u*.429,H,Z-v*.429,.014)
     if(j%4===0&&side)p.whisk(X-u*(passEnd?.788:.442),H,Z-v*.442)
   }
 }
 for(let s of [-1,1])for(let j=0;j<3;j++){
   const y=2.617+j*.389,z=s*4.142
   for(let i=0;i<8;i++){
     const Z=z+(i-3.5)*.466
     if((i+j)%3===1)p.jug(-7.929,y+.035,Z,.211)
     else if(j===1)p.cruet(-7.863,y+.035,Z,.327)
     else p.plate(-7.95,y+.035,Z,.139,5+(i*17+j*11)%7,false)
   }
 }

}
export const tagProp=(kind,x,y,z)=>kind+':'+Math.round(x*1e4)+','+Math.round(y*1e4)+','+Math.round(z*1e4)
export const loose=new Set(['cruet','pepper','lemon','garlic','clove','tomato','jug','carrot','butter','cheese','long','crescent','prepCup'])
// Eleven tomatoes fit in the shallow wicker bowl. Nest four loose
// fruits between the shoulders of the lower ring. The same centres are
// used for instancing, the pre-release motion and the rigid bodies.
export function basketFruit(x,y,z,r=.179){
 const start=.769*Math.sin(x+z)
 const points=[[x,y+.325*r,z,.23*r]]
 for(let j=0;j<6;j++){
    const a=start+j*Math.PI/3,d=r*(.547+.016*Math.sin(3.2*j))
    points.push([x+Math.cos(a)*d,y+r*(.381+.039*Math.sin(2.416*j)),z+Math.sin(a)*d,r*(.222+.009*Math.sin(j*7.94))])
 }
 for(let j=0;j<3;j++){
    const a=start+(2*j+.5)*Math.PI/3,d=r*(.491+.031*Math.sin(j*3.834))
    points.push([x+Math.cos(a)*d,y+r*(.667+.027*Math.sin(3.73*j)),z+Math.sin(a)*d,r*(.231+.004*Math.sin(j*4.61))])
 }
 points.push([x+.013*r,y+.718*r,z-.023*r,.234*r])
 return points
}
export function catalogue(props,record){
 const result={...props}
 for(const [kind,place] of Object.entries(props)){
    if(typeof place!=='function')continue
    result[kind]=(...args)=>{
       const key=tagProp(kind,...args)
       const result=record({key,kind,args,x:args[0],y:args[1],z:args[2],free:loose.has(kind)},()=>place(...args))
       if(kind==='basket'){
          for(const p of basketFruit(...args).slice(7)){
             const [x,y,z]=p
             record({key:tagProp('tomato',...p),kind:'tomato',args:p,x,y,z,free:true,nest:key},()=>props.tomato(...p,true))
          }
       }
       return result
    }
 }
 return result
}
export function placeSolids(benches,add,disk){
 for(const [x,y,z,r,d] of sauteuses){
   add(x,z,2*r,d+r*.617,y-r,r*2,'copper')
   add(x,z,.031,.053,y+r,rackLevel+.014-y-r,'handle')
 }
 add(-5.28,-6.552,1.248,.231,ledge-.039,.039,'sill')
 const {x:X,z:Z,run,fall,top}=reveal
 for(let j=0;j<6;j++){
    const x=X-run*(j+.5)/6,d=Z+6.665+fall*(j+.5)/6
    add(x,-6.665+.5*d,run/6,d,.939,top-.939,'wall')
 }
 const solid=catalogue({
    kettle:(x,y,z,r,height)=>{
       disk(x,z,r+.016,y,bouillon.grate,'range')
       disk(x,z,r+.002,y+bouillon.grate,height,'copper')
       for(const s of [-1,1])add(x+s*(r+.028),z,.059,.109,y+height-.032,.067,'handle')
    },
    plate:(x,y,z,r=.143,n=1,rim,course)=>{
       const stack=disk(x,z,r,y,(.146+(n-1)*.061)*r,'plate')
       if(course)disk(x,z,r*.687,y+(.056+(n-1)*.061)*r,r*.326,'fruit')
       return stack
    },
    aiguiere:(x,y,z)=>disk(x,z,.049,y,.171,'metal'),
    cheese:(x,y,z)=>add(x,z,.092,.064,y,.053,'fruit'),
    butter:(x,y,z)=>add(x,z,.119,.084,y,.048,'fruit'),
    long:(x,y,z)=>add(x,z,.48,.083,y,.079,'bread'),
    crescent:(x,y,z,angle=0,s=1)=>add(x,z,.151*s,.086*s,y,.058*s,'bread'),
    pepper:(x,y,z,h=.242)=>disk(x,z,h*.208,y,h+.008,'mill'),
    prepCup:(x,y,z,r)=>disk(x,z,r,y,r*.844,'china'),
    cruet:(x,y,z,h=.269)=>disk(x,z,h*.144,y,h*1.022,'bottle'),
    pan:(x,y,z,r,h,lid)=>disk(x,z,r,y,h+(lid?.18*r:0),'copper'),
    towel:(x,y,z,angle=0,w=1,d=1)=>add(x,z,.309*w,.206*d,y,.028,'towel'),
    lemon:(x,y,z,r=.034)=>disk(x,z,r*1.09,y,r*1.944,'fruit'),
    garlic:(x,y,z,r=.029)=>disk(x,z,r*.88,y,r*1.43,'fruit'),
    clove:(x,y,z,r)=>disk(x,z,r*1.014,y,r*.713,'fruit'),
    tomato:(x,y,z,r)=>disk(x,z,r*.978,y,r*1.619,'fruit'),
    carrot:(x,y,z,r,L,a)=>add(x,z,Math.abs(L*.804*Math.sin(a))+r*1.19,Math.abs(L*.804*Math.cos(a))+r*1.19,y,1.987*r,'fruit'),
    whisk:(x,y,z)=>disk(x,z,.092,y,.362,'utensil'),
    jug:(x,y,z,h=.154)=>disk(x,z,h*.431,y,h*1.032,'jar'),
    basket:(x,y,z,r=.179)=>disk(x,z,r*.976,y,r*.958,'basket'),
    bouquet:(x,y,z,n,h=.193,scale=1)=>disk(x,z,.084*scale,y,h+.099*scale,'planter')
 },(spec,put)=>{
    const b=put()
    if(b)b.prop=spec
    return b
 })
 for(const [i,b] of benches.entries())tableProps(solid,i,b)
 mainProps(solid,benches[0].h)
 largeCounterProps(solid)
 add(board.x,board.z,board.w,board.d,benches[0].h,board.h,'board')
 for(const b of [maple,trivet])add(b.x,b.z,b.w,b.d,warmer.h,b.h,'board')
 // The cutting hand and the resting hand stay on the cook's side of the board.
 add(chives.x+.019,chives.z+.064,.221,.285,warmer.h+maple.h,.192,'utensil')
 add(chives.x-.138,chives.z+.046,.151,.198,warmer.h+maple.h,.146,'hand')
 for(let s of [-1,1])for(let j=0;j<3;j++)add(-7.965,s*4.142,.427,4.13,2.617+j*.389-.0345,.069,'shelf')
 for(const {x,k,spout} of sinks){
    disk(x,-6.454,.026*k,.9395,.473*k,'tap')
    add(x,(spout-6.454)/2,.041*k,spout+6.454+.031*k,.9395+.358*k,.127*k,'tap')
    for(const a of [-1,1])disk(x+a*.144*k,-6.447,.034*k,.9395,.156*k,'tap')
 }
}


// A clear run down the edge of the window counter with individual clusters
// of pastry, vegetables and serving pieces at the cook's workstations.
export const sinks=[{x:-2.658,w:.462,d:.244,k:.47,back:-6.441,spout:-6.323},{x:1.397,w:.894,d:.568,k:1,back:-6.441,spout:-6.292}]
// A small range in the returned section of the counter. Its stand
// leaves 68 mm between the normal travel lane and the hot ring.
export const bouillon={x:-3.102,z:-6.319,r:.121,height:.26,h:.9395,grate:.051}
export const stock={x:-2.011,z:-6.335,r:.141,height:.227}
export const chives={x:-3.762,z:-5.942,angle:.331}
export const warmer={x:-1.374,z:-6.323,h:.939,r:.135,height:.253,width:.346,depth:.269}
export const ledge=1.034
// Each pan hangs independently from the smaller rail above the sill.
export const rodHeight=1.966
export const hood={z:-5.957,y:2.053,r:.641}
export const hanging=[
 [-4.109,1.446,-6.389,.133,.062,-.089,-.056],
 [-3.702,1.476,-6.402,.127,.075,-.304,.042],
 [-3.381,1.386,-6.37,.087,.068,-.428,-.054],
 [-3.098,1.491,-6.248,.104,.076,-.509,.027],
 [-2.836,1.633,-6.263,.093,.116,-.749,-.049],
 [-2.541,1.482,-6.321,.124,.083,-.569,.051],
 [-2.237,1.514,-6.337,.115,.133,-.812,.006]
]
// The tiled return is canted to leave room for a pot behind the plates.
// The wall, second rail, smaller pans and collision boxes follow this line.
export const reveal={x:-6.051,z:-6.586,run:.253,fall:.158,top:1.647}
export function tileDepth(x){
 const a=reveal
 if(x<a.x-a.run)return -6.665
 return a.z+Math.max(0,a.x-x)*a.fall/a.run
}
export function panTrack(x){
 const left=reveal.x-reveal.run
 if(x<left-.029)return -6.534
 if(x<left)return tileDepth(left)+.072+.019*(left-x)/.029
 return tileDepth(x)+.072
}
export const rackLevel=1.38
export const sauteuses=[
   [-6.687,1.249,-6.532,.094,.094,-.363,.054],
   [-6.463,1.246,-6.526,.084,.108,.488,-.082],
   [-6.228,1.265,-6.393,.058,.061,.174,.116],
   [-6.109,1.269,-6.459,.049,.052,.676,-.052],
   [-6.014,1.228,-6.512,.041,.047,.369,.073],
   [-5.917,1.227,-6.511,.039,.047,-.315,-.085],
   [-5.826,1.238,-6.523,.04,.043,1.072,.068]
]
export const maple={x:-4.062,z:-6.057,w:.888,d:.521,h:.028}
export const trivet={x:-4.729,z:-5.898,w:.389,d:.218,h:.032}
// The larger presentation platter has room to rest both back feet on
// its rolled rim. The service trolley lands just to the left of it.
export const byGlass={x:-5.748,z:-5.994,s:.1165,h:warmer.h}
export const rimHeight=s=>.177*s+.0004
export function windowProps(p){
 const y=warmer.h+.0005
 p.jug(-7.359,y,-6.269,.201)
 p.plate(-7.066,y,-6.042,.136,14,false)
 p.plate(-6.718,y,-6.297,.125,10,true)
 p.towel(-6.424,y,-6.012,-.157,.831,.771)
 p.cruet(-6.516,y,-6.385,.273)
 p.bouquet(-6.374,y,-6.275,22,.163,.813)
 p.plate(-6.112,y,-6.239,.129,11,false,2)
 p.pan(-6.164,y,-5.867,.074,.109,false,-.212)
 p.pan(-6.074,y,-6.457,.084,.11,false,.193)
 for(const {x,z,r,h,angle} of reducers)p.pan(x,well.support,z,r,h,false,angle)
 // Inset shelf on the marble sill. The height follows the window moulding.
 p.pan(-5.752,ledge,-6.489,.05,.073,false,.213)
 const px=-5.596,pz=-6.493,r=.074,b=ledge+r*(.056+.061)
 p.plate(px,ledge,pz,r,2,false)
 p.crescent(px+.002,b,pz-.022,-.077,.493)
 p.crescent(px-.005,b,pz+.024,.074,.478)
 p.pan(-5.437,ledge,-6.488,.069,.074,false,-.639,false,false,true)
 p.pan(-5.437,ledge+.0765,-6.488,.061,.047,true,.292)
 p.bouquet(-5.214,y,-6.345,28,.191,.904)
 p.towel(-5.409,y,-6.247,-.017,.746,.625)
 p.garlic(-4.87,y,-6.391,.042)
 p.clove(-4.893,y,-6.337,.019)
 p.tomato(-5.289,y,-6.395,.022)
 p.tomato(-5.082,y,-6.318,.041)
 p.tomato(-5.024,y,-6.376,.035)
 p.tomato(-4.979,y,-6.429,.031)
 p.aiguiere(-4.532,y,-6.382)
 p.plate(-4.356,y,-6.421,.083,3)
 p.butter(-4.356,y+.014,-6.421)
 p.pan(-4.644,warmer.h+trivet.h,-5.905,.079,.107,true,.036)
 p.cheese(-4.781,warmer.h+trivet.h,-5.841)
 const block=warmer.h+maple.h
 p.tomato(-3.983,block,-6.216,.042)
 p.tomato(-3.922,block,-6.269,.0245)
 p.tomato(-3.782,y,-6.381,.031)
 p.tomato(-3.938,y,-6.405,.026)
 p.garlic(-4.181,block,-5.981,.0355)
 p.garlic(-4.28,block,-5.838,.023)
 p.garlic(-3.692,block,-6.204,.022)
 p.plate(-3.482,y,-6.317,.108,3)
 p.butter(-3.482,y+.01945,-6.317)
 p.kettle(bouillon.x,bouillon.h,bouillon.z,bouillon.r,bouillon.height)
 p.pan(stock.x,y,stock.z,stock.r,stock.height,false,.211)
 p.pan(-2.28,y,-6.352,.086,.113,true,-.05,true)
 p.plate(-3.501,y,-5.885,.107,4)
 p.whisk(-.744,y,-6.32)
 p.towel(.554,y,-5.898,.014,.936,.792)
 p.jug(-2.086,y,-5.882)
 p.tomato(-2.363,y,-6.247,.042)
 p.plate(-.358,y,-6.334,.117,17)
 p.plate(.126,y,-6.336,.146,9)
 p.plate(.446,y,-6.34,.128,4)
 p.towel(.766,y,-6.345,-.292,.789,.771)
 p.plate(2.19,y,-6.339,.148,14,false)
 p.jug(2.533,y,-6.292,.192)
 p.tomato(2.822,y,-6.278,.047)
 p.garlic(2.919,y,-6.303,.031)
 p.pan(3.266,y,-6.333,.139,.174,true,.411)
 p.plate(3.826,y,-6.341,.139,13,false)
 p.bouquet(5.652,y,-6.382,16,.223)
 p.crescent(5.88,y,-6.269,.378)
 p.long(6.247,y,-6.327,-.05)
 p.cruet(6.673,y,-6.352,.298,0x531f19)
}

