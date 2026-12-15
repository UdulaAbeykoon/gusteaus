import * as T from 'three'
import {Surface,TAU,pigment,mix,tint,piece,ease,sin,cos,abs,pow} from '../cast/atelier.js'
import {ensemble} from './haberdashery.js'
import {eveningWear} from './evening.js'
import {onJoint} from './spectacles.js'

// The collar follows the shoulders. Its inner roll tucks under the neck,
// which can turn independently to follow a visitor across the table.
export function finery(rig,m,id,width,z,seam,person=id){
 const neck=onJoint(rig,'Spine')
 const silk=new Surface(.91),gem=new Surface(.82)
 const ivory=pigment(id==='elderly-man'?0xd7d9df:0xfff5df)
 const black=pigment(0x1c121c),port=pigment(0x651522)
 const gold=pigment(0xe7b755),pearl=pigment(0xfff4dd)
 const small=id==='elderly-woman'||id==='business-woman'
 const gentleman=id==='man',caterer=id==='businessman'
 const judge=id==='judge',soup=id==='teacher'
 const base=seam+(small?-28:gentleman?0:judge?5:soup?-12:caterer?1:-15)
 const w=width+(gentleman?13:judge?12:10)
 const outfit=eveningWear(person),dress=ensemble(person)
 const stock=gentleman&&outfit?.style==='stock'
 const shirt=judge?(dress.pattern?tint(pigment(dress.colour),.178):black):stock?port:ivory
 if(!small){
    const tier=(a,t)=>{
       const u=cos(a),k=sin(a)
       const y=base+.85*w*(.46-t)-u*(gentleman?16:10)
       const q=mix(w-5,w+9,t)
       const radius=q+1.89*sin(9*a+1.372*t)+2.12*sin(t*4.87)
       const r=radius+(stock?5.81*sin(a*3+13*t+3*sin(a))*(.6+.5*sin(5*a))+3:1)
       return [r*k,y,z+(r+7)*u]
    }
    // Continuous outer fold, top roll and inner facing. The cut edge of
    // the old shirt is covered by the outside of the band.
    silk.patch(75,24,(s,t)=>{
       const a=TAU*s,u=cos(a),v=sin(a)
       const d=t<.272?0:t<.948?(t-.272)/.676:1
       const [X,Y,Z]=tier(a,d)
       const hem=t<.272?1-t/.272:t>.948?(t-.948)/.052:0
       const recess=hem*26
       return [X-recess*v,Y-recess*.366,Z-recess*u,tint(shirt,1.-.413*d-.304*hem)]
    },true,true)
    if(judge||stock){
       for(const sign of [-1,1]){
          const ridge=[]
          for(let i=0;i<=36;i++){
            const a=sign*(i/36*3.383),p=tier(a,.222+.091*sin(1.813*a))
            ridge.push([p[0]*1.002,p[1],p[2]+cos(a),gentleman?1.1:1.4])
          }
          const q=judge?gem:silk
          q.stroke(ridge,judge?gold:pigment(0xb3613c),6,49,[0,1,0])
       }
       if(judge){
          const {pattern:n,stone}=dress
          const cut=pigment(stone),depth=z+w+19,level=base-31
          const wide=n===1||n===4
          const a=wide?17:11.31,h=wide?10:14.1
          // A single brooch moves with the collar. Set each coloured
          // stone in a gold bezel with small seed pearls around it.
          gem.egg(0,level,depth-2,a+1.84,h+1.984,4.8,tint(gold,.63))
          gem.egg(0,level,depth,a,h,4.71,gold)
          gem.egg(0,level,depth+3.1,a*.718,h*.73,5.142,cut,null,12,7)
          for(let i=0;i<12;i++){
             const theta=TAU*i/12
             const bright=(i+n)%3===0
             gem.egg(sin(theta)*a,level+h*cos(theta),depth+2.42,2.052,2.151,2.184,bright?gold:pearl,null,8,6)
          }
          if(n===2||n===4){
             const loop=[]
             for(let i=0;i<=33;i++){
                const a=i*TAU/33
                const [X,Y,Z]=tier(a,.564)
                loop.push([X*1.036,Y,Z+cos(a)*3.61,1.4])
                gem.egg(X*1.036,Y,Z+cos(a)*3.61,4,4.11,4.277,pearl,null,8,6)
             }
             gem.stroke(loop,gold,5,44,[0,1,0])
          }
          if(n===3||n===1){
             for(const s of [-1,1]){
                const leaf=[0,.5,.9].map((v,i)=>[s*(a-1+24*v),level+3+8*v,depth-3-v*7,i===1?5.47:.871,i===1?2.76:.47])
                gem.stroke(leaf,gold,8,10)
             }
          }
       }
    }else if(!gentleman){
       for(const sign of [-1,1]){
          const point=(u,v)=>{
             const a=.056+u*1.436
             const [X,Y,Z]=tier(a,0)
             const px=mix(X,36+.341*X,v)
             const py=mix(Y,base-54+14*u,v)
             const pz=mix(Z+3,z+w+26-.411*X,v)+2.921*sin(u*3.1)
             return [sign*px,py,pz]
          }
          silk.patch(21,15,(u,v)=>[...point(u,v),tint(ivory,1-.378*v)],sign>0)
          const piping=[]
          for(let i=0;i<=13;i++)piping.push([...point(i/13,1),1])
          silk.stroke(piping,tint(ivory,.813),6,16)
       }
    }
 }else{
    const pearls=id==='elderly-woman'&&person!=='celine'||person==='iris',r=width+6
    const position=a=>{
       const k=.5+.5*cos(a)
       return [(r+9+17*k)*sin(a),seam-12-57*k*k+4*sin(a)**2,z+(r+6+22*k)*cos(a)]
    }
    const cord=[]
    for(let n=0;n<=32;n++)cord.push([...position(n*TAU/32),.936])
    gem.stroke(cord,gold,6,54,[0,1,0])
    if(pearls){
       for(let n=0;n<36;n++){
          const p=position(n*TAU/36)
          gem.egg(...p,5.61,5.228,5.439,pearl,null,12,10)
       }
    }else{
       const [x,y,Z]=position(0)
       gem.egg(x,y-7,Z,8,11,3,gold)
       gem.egg(x,y-8,Z+2,6.5,8.5,3.86,pigment(dress.stone))
       for(const i of [-3,-2,-1,1,2,3]){
          const p=position(i*.185),r=4.1-.582*abs(i)
          gem.egg(...p,r,r,r,pearl,null,9,8)
       }
    }
 }
 if(silk.p.length){
    const material=m.light(new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.791}),'guest')
    piece(neck,'Col',silk,material).scale.setScalar(.001)
 }
 if(gem.p.length){
    const material=m.light(new T.MeshStandardMaterial({roughness:.247,metalness:.294,vertexColors:true}),'guest')
    piece(neck,'Garniture',gem,material).scale.setScalar(.001)
 }
}

