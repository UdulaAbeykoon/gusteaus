import {Mesh,InstancedMesh,PlaneGeometry,Object3D,Color} from 'three'
import {work,fungus} from './layout.js'
import {random} from '../map.js'
import {agaric,portions,halfHeight,planes} from '../cuisine/agaric.js'
import {capX,capZ,positionPiece} from '../cuisine/champignons.js'
import {placeTool} from '../cuisine/cours.js'
import {herbTool} from './planche.js'
import {lathe} from './workshop.js'
const {PI,cos,sin,abs,min,max}=Math

function board(k){
 const {x,z,w,d,h,y,bowlX:X,bowlZ:Z}=fungus
 const {m,edge,shade,drum,put,ring,box}=k
 const r=random(19679)
 shade(x,work.h,z,w*1.29,d*1.35,true)
 edge(0xffdaa4,x,y-.5*h,z,w,h,d,m.block)
 for(const s of [-1,1]){
    edge(0xd48e53,x+s*(w*.5-.018),y-h*.501,z,.024,h,d-.004,m.wood)
    for(const t of [-1,1]){
       drum(0xd0884f,x+s*(w*.5-.019),y+.00011,z+t*(d*.5-.026),.0053,.00084,m.cherry)
    }
    // A pair of slotted rests holds the spare utensil upright.
    for(const a of [-1,1])edge(0xb45f35,x-.176+a*.0067,y+.01,z+.045+s*.058,.009,.02,.027,m.cherry)
 }
 for(let i=0;i<159;i++){
    const a=(r()-.5)*(i%4===0?1.118:.376)
    const u=r()-.5,v=r()-.5
    box(i%3===0?0xe6ac62:0xffe7b5,capX+.21*u,y+.000117,capZ+.113*v,.00012+.00037*r(),.00015,.017+.121*r(),m.block,[0,a,0])
 }
 shade(X,work.h,Z,.287,.293)
 put(lathe([[0,0],[.044,0],[.05,.002],[.059,.012],[.067,.029],[.073,.047],[.074,.054],[.0745,.056],[.074,.057],[.072,.057],[.071,.055],[.069,.048],[.063,.029],[.057,.012],[.046,.005],[0,.005]],48),
      0xe88a55,X,work.h,Z,1,1,1,m.copper)
 ring(0xf7ba80,X,work.h+.055,Z,.074,.074,m.gold)
 ring(0xe2844d,X,work.h+.003,Z,.048,.048,m.copper)
 drum(0x6f3618,X,work.h+.018,Z,.058,.006,m.flat)
}
function buttonBasket(group,market){
 const batch=new InstancedMesh(agaric(),market,7)
 batch.name='Champignons de Paris'
 batch.castShadow=batch.receiveShadow=true
 const item=new Object3D()
 for(let i=0;i<7;i++){
    const a=i*2*PI/6+.429
    item.position.set(fungus.bowlX+(i===6?0:.041*cos(a)),work.h+(i===6?.067:i%2?.051:.038),
        fungus.bowlZ+(i===6?0:.041*sin(a)))
    item.rotation.set(.447*sin(a)+.131,0,i===6?-.681:i===2?2.32:.42*cos(a),'YXZ')
    item.scale.setScalar(i===6?.736:.556+.088*sin(4.031*i))
    item.updateMatrix()
    batch.setMatrixAt(i,item.matrix)
    batch.setColorAt(i,new Color([0xf7e3bc,0xfffcf9,0xdeb690,0xffd595][i%4]))
 }
 batch.instanceMatrix.needsUpdate=true
 group.add(batch)
}
// Find support in the 2D profile. Empty parts of the bounding box
// must not hold a tipped cap above the wood.
function support(mesh){
 const v=mesh.geometry.attributes.position,profile=new Map()
 for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i)
    const prev=profile.get(y)
    if(!prev)profile.set(y,[x,x])
    else{prev[0]=min(x,prev[0]);prev[1]=max(x,prev[1])}
 }
 return a=>{
    let floor=.1
    const s=sin(a),c=cos(a)
    for(const [y,pair] of profile)floor=min(floor,s*pair[+(s<0)]+c*y)
    return -floor
 }
}
export function champignoniere(group,m,market,moving){
 moving(group,m,'Leçon de cuisine',board)
 buttonBasket(group,market)
 const knife=moving(group,m,'Office',herbTool)
 const caps=[],shades=new InstancedMesh(new PlaneGeometry(),m.soft,portions)
 shades.name='Ombres des champignons';shades.frustumCulled=false
 group.add(shades)
 const flat=new Object3D()
 for(let i=0;i<portions;i++){
    const cut=new Mesh(agaric(i,i+1),market)
    cut.castShadow=cut.receiveShadow=true
    cut.name='Champignon '+(i+1)
    group.add(cut)
    shades.setColorAt(i,new Color(0x2e0f08))
    caps.push({cut,floor:support(cut)})
 }
 const rest={active:false,ready:false,t:0,strikes:[],taken:0}
 function set(m=rest){
    placeTool(knife,m.position)
    for(let i=0;i<portions;i++){
       const {cut,floor}=caps[i]
       const missing=m.taken&(1<<i)
       cut.visible=!missing
       const q=positionPiece(m,i)
       const {x,z,a,yaw,tilt}=q
       const h=floor(a)
       const lift=max(halfHeight*(1-tilt),h)
       cut.rotation.set(0,yaw,a,'YXZ')
       cut.position.set(x,fungus.y+lift,z)
       flat.position.set(x,fungus.y+.00061,z)
       flat.rotation.set(-PI*.5,yaw,0,'YXZ')
       const w=(planes[i+1]-planes[i])*.001
       if(missing)flat.scale.setScalar(0)
       else flat.scale.set(.024+1.324*w+.05*tilt,.094+.014*tilt,1)
       flat.updateMatrix()
       shades.setMatrixAt(i,flat.matrix)
    }
    shades.instanceMatrix.needsUpdate=true
    return knife
 }
 set()
 return {set,knife}
}

