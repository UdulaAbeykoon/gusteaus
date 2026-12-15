// The low service trolley in the aisle behind the window station. All
// offsets are centre-relative metres. The stack of saucers is the launch point.
export const X=-5.928,Z=-5.366,W=1.432,D=.748,H=.739
export const hopGravity=9.81,hopHeadroom=.138
const saucer=[-.045,-.218,.082,8,0]
const level=(r,n,start=false)=>((start?.057:.164)+(n-1)*.061)*r
export const trolley={x:X+saucer[0],z:Z+saucer[1],h:H+level(saucer[2],saucer[3],true),yaw:.104,pitch:.006}
export function lowHop(p,base){
 return Math.abs(p.x-X)<W*.5-.036&&Math.abs(p.z-Z)<D*.5+.018&&
        p.y>=base+H-.012&&p.y<=base+H+.158
}
export const plates=[
  saucer,[-.539,-.218,.124,11,0],[-.233,-.251,.098,9,2],[.143,-.241,.097,12,0],[.525,-.218,.134,6,1],
  [-.562,.128,.108,7,1],[-.265,-.043,.109,9,1],[.137,-.032,.106,5,0],[.486,.153,.123,11,0],
  [-.041,.219,.122,3,2],[-.293,.226,.122,3,3],[.205,.231,.117,5,1]
]
export const containers=[[-.547,.309,.048,0x813120],[-.39,.316,.046,0xf0ce62],[.486,-.016,.057,0x52731c],[-.075,-.068,.066,0x75943e]]
export function trolleySolids(add,disk){
 for(const shelf of [.164,H])add(X,Z,W,D,shelf-.036,.036,'shelf')
 for(const s of [-1,1]){
    const x=X+s*(W*.5-.03)
    for(const a of [-1,1]){
       const z=Z+a*(D*.5-.029)
       disk(x,z,.038, .087,H+.095,'post')
       add(x,z,.092,.09,0,.133,'foot')
    }
    add(x,Z,.042,D-.054,H+.192,.036,'rail')
    add(x,Z,.018,D-.064,.172,.11,'rail')
 }
 for(const stack of plates){
    const [u,v,r,n,meal]=stack
    disk(X+u,Z+v,r,H,level(r,n,stack===saucer)+(meal?.031:0),'plate')
 }
 for(const [u,v,r] of containers)disk(X+u,Z+v,r,H,r*.86,'china')
 for(let j=0;j<4;j++)add(X+(j-1.5)*.338,Z,.314,.583,.165,.144,'crate')
}


// Two open bays inside the run of cabinets beneath the plated course.
export const alcove={x:-5.933,w:1.297,y:.622,back:-6.386}
export const crockery=[
  [-.51,-5.935,.106,12],[-.282,-5.922,.104,15],[-.08,-5.927,.088,13],
  [.146,-5.949,.13,17],[.419,-5.923,.119,15],
  [-.423,-6.212,.136,15],[-.126,-6.201,.126,14],[.176,-6.225,.132,10],[.462,-6.208,.121,16]
]
// Two low sauce burners sit below the level of the metal pass. Share the
// cutout with the walkable counter so the closer kick rail has no invisible lip.
export const well={x:-5.715,z:-6.368,w:.423,d:.251,support:.921,bed:.899}
export const reducers=[
 {x:-5.838,z:-6.356,r:.054,h:.076,angle:-.396,steam:.14},
 {x:-5.661,z:-6.353,r:.059,h:.081,angle:.146,steam:.151}
]
export function sections(x,z,w,d,put){
 const l=x-w*.5,r=x+w*.5,f=z+d*.5,b=z-d*.5
 const left=well.x-well.w*.5,right=well.x+well.w*.5
 const front=well.z+well.d*.5,back=well.z-well.d*.5
 for(const [a,u,c,v] of [[l,b,left,f],[right,b,r,f],[left,b,right,back],[left,front,right,f]])
    put((a+c)*.5,(u+v)*.5,c-a,v-u)
}
export function counterSolids(add,disk,x,z,w,d,h){
 const {x:X,w:W,back,y}=alcove
 const l=x-w*.5,r=x+w*.5,a=X-W*.5,b=X+W*.5
 for(const [start,end] of [[l,a],[b,r]])add((start+end)*.5,z,end-start,d,0,h,'counter')
 sections(X,z,W,d,(x,z,w,d)=>add(x,z,w,d,h-.093,.093,'counter'))
 add(well.x,well.z,well.w,well.d,h-.093,well.bed-h+.093,'range')
 for(const {x,z,r} of reducers)disk(x,z,r*1.351,well.bed,well.support-well.bed,'range')
 add(X,z,W,d,0,y,'counter')
 const edge=z-d*.5
 add(X,(back+edge)*.5,W,back-edge,y,h-.094-y,'counter')
 for(const [u,v,r,n] of crockery)disk(X+u,v,r,y,(.157+(n-1)*.061)*r,'plate')
}
