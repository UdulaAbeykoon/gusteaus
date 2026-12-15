import {BufferAttribute,BufferGeometry,DynamicDrawUsage,Mesh,Matrix4} from 'three'
import {tress} from '../cast/locks.js'
import {linguini} from '../cast/portraits.js'
import {V,seed,PI,TAU,sin,cos,mix,ease,pigment,tint,wash} from '../cast/atelier.js'
import {cordRadius,grasp} from '../trapeze.js'

// Groom in the head sculpt's own millimetre frame. Parallel-transport
// a bundle through both grip points. The tight section under the pads
// is straight, while the slack section forms a spring below each paw.
const bottom=33,top=39,end=56,ring=13
const root=pigment(linguini.hairBase),tip=pigment(linguini.hairLight)
const path=()=>Array.from({length:end+1},V0)
function V0(){return V()}
export function ringlets(m,head){
 const g=new BufferGeometry(),uv=[],color=[],index=[],strands=[]
 const pivot=new Matrix4(),bind=new Matrix4()
 const rand=seed(9417)
 for(const sign of [1,-1]){
    for(let j=0;j<=19;j++){
       const sides=j===0?ring:3,base=uv.length/2
       const turn=TAU*rand(),lay=rand()*1.73-.776,crimp=.713+rand()
       const width=j===0?1:j<3?.349:.023+rand()*.058
       const offset=j===0?0:j<3?.785:1.061+rand()**2*.631
       const dye=wash(root,tip,rand()*.504+(j?.18:.07))
       const grain=rand()*8
       strands.push({base,sign,sides,lay,turn,crimp,width,offset})
       for(let i=0;i<=end;i++)for(let s=0;s<=sides;s++){
          const u=i/end,v=s/sides
          const depth=.451+.549*ease(0,9,i)-.39*ease(7,4,Math.abs(i-(top+bottom)/2))
          color.push(...tint(dye,depth*(.891+.173*cos(turn+TAU*v*4-u*7))))
          uv.push(grain+(j?.036:1)*v,u)
          if(!i||!s)continue
          const k=base+i*(sides+1)+s
          index.push(k-sides-2,k-sides-1,k-1,k-sides-1,k,k-1)
       }
    }
 }
 const dyn=()=>new BufferAttribute(new Float32Array(color.length),3).setUsage(DynamicDrawUsage)
 const pos=dyn(),normal=dyn()
 g.setIndex(index);g.setAttribute('color',new BufferAttribute(new Float32Array(color),3))
 g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2))
 g.setAttribute('position',pos);g.setAttribute('normal',normal)
 const ribbons=new Mesh(g,tress(m));ribbons.name='Boucles tirées'
 head.add(ribbons);ribbons.frustumCulled=false;ribbons.visible=false
 const curve=path(),A=path(),B=path(),radius=new Float32Array(end+1)
 const along=V(),axis=V(),start=V(),grip=V(),dir=V(),edge=V(),n=V(),centre=V()
 const hands=[]
 const samples=[top+2,top-3,bottom-3,23,16,9,3]
 const handles=[1,-1].map(side=>({side,points:samples.map(V0)}))
 function shape(sign,palm,hold,clock){
    palm.updateWorldMatrix(true,false)
    bind.multiplyMatrices(pivot,palm.matrixWorld)
    const scale=Math.hypot(pivot.elements[0],pivot.elements[1],pivot.elements[2])
    const pinch=cordRadius*scale
    grip.set(0,grasp.y,grasp.z).applyMatrix4(bind)
    axis.set(sign,0,0).transformDirection(bind)
    start.set(sign*42,218,46-sign*3)
    grip.lerp(start,1-hold)
    const slack=1-ease(53,105,start.distanceTo(grip))
    const wave=clock*4.6+sign*1.683
    edge.copy(grip).addScaledVector(axis,-7)
    const bend=ease(.11,.91,hold)
    // Helical root. Ease out of the spiral into the axis across the
    // knuckles so the visible strands cannot pass through a finger.
    for(let i=0;i<=bottom;i++){
       const u=i/bottom,arc=sin(u*PI)**1.63
       const a=sign*(u*TAU*1.141+.16*sin(wave))
       const b=arc*(4.7+11*slack)
       const p=curve[i].lerpVectors(start,edge,u)
       p.x+=sign*(arc*7.4+b*cos(a))
       p.z+=b*sin(a)+arc*4.513
       p.y+=arc*(3.478*sin(a+.54)-5*slack)
       const join=ease(.757,1,u)
       p.lerp(n.copy(edge).addScaledVector(axis,-(1-u)*Math.max(17,start.distanceTo(edge))),join)
       radius[i]=pinch+(3.723+.724*sin(6*u+sign))*(1-ease(.318,.991,u))
    }
    for(let i=bottom+1;i<=top;i++){
       curve[i].copy(edge).addScaledVector(axis,(i-bottom)*14/(top-bottom))
       radius[i]=pinch
    }
    // Short loose tuft coiling back on itself above the paw.
    for(let i=top+1;i<=end;i++){
       const u=(i-top)/(end-top),a=u*(4.319+.226*sin(wave)+sign*.364)
       const rad=5.16+1.21*sin(wave+.74)
       const p=curve[i].copy(curve[top]).addScaledVector(axis,sin(a)*rad+6.31*u)
       p.x+=sign*(1-cos(a))*rad*.87
       p.z+=rad*(1-cos(a))*.71+4*u*u
       radius[i]=.031+pinch*(1-ease(.066,1,u))*(1+.21*sin(u*PI*1.77))
    }
    for(let i=0;i<=end;i++){
       const before=i?curve[i-1]:curve[0],after=i===end?curve[end]:curve[i+1]
       along.subVectors(after,before).normalize()
       if(i)axis.copy(B[i-1]);else axis.set(0,0,1)
       if(Math.abs(axis.dot(along))>.9997)axis.set(1,0,0)
       A[i].crossVectors(axis,along).normalize()
       B[i].crossVectors(along,A[i]).normalize()

    }
    // The picking curve follows the same transported strand as the knuckles.
    const handle=handles[sign>0?0:1].points
    for(let i=0;i<samples.length;i++)handle[i].copy(curve[samples[i]]).applyMatrix4(head.matrixWorld)
    for(const fibre of strands){
       if(fibre.sign!==sign)continue
       const {base,sides,lay,turn,crimp,width,offset}=fibre
       for(let i=0;i<=end;i++){
          const u=i/end,t=turn+lay*TAU*u+.39*sin(crimp*11*u+sign)
          const lock=ease(3,11,Math.abs(i-(top+bottom)/2))
          const w=radius[i]*width*(offset?mix(.031,1,lock):1)
          const d=radius[i]*offset*mix(.58,1,lock)
          centre.copy(curve[i]).lerp(start,1-bend).addScaledVector(A[i],d*cos(t)).addScaledVector(B[i],d*sin(t))
          for(let s=0;s<=sides;s++){
             const a=TAU*s/sides+.438*sin(7*u+sign)+1.631*u
             const k=base+i*(sides+1)+s
             dir.copy(A[i]).multiplyScalar(cos(a)).addScaledVector(B[i],sin(a))
             normal.setXYZ(k,dir.x,dir.y,dir.z)
             dir.multiplyScalar(w*bend).add(centre)
             pos.setXYZ(k,dir.x,dir.y,dir.z)
          }
       }
    }
 }
 function animate(pip,steering,t){
    const hold=steering?.hold||0
    ribbons.visible=hold>.127&&pip.root.visible
    if(!ribbons.visible)return
    if(!hands.length)for(const side of ['L','R'])hands.push(pip.root.getObjectByName('FrontPaw'+side))
    head.updateWorldMatrix(true,false)
    pivot.copy(head.matrixWorld).invert()
    shape(1,hands[0],hold,t)
    shape(-1,hands[1],hold,t)
    pos.needsUpdate=normal.needsUpdate=true
 }
 animate.handles=()=>ribbons.visible?handles:[]
 return animate
}

