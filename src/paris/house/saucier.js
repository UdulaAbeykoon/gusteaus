import * as T from 'three'
import {random} from '../map.js'
import {hue} from './palette.js'
import {half,tau,lathe,mesh,grid} from './workshop.js'

// These are seen at roughly 25 to 60 cm when running along the sill.
// Turned metal with a hollow, flared spout and a pressed brass strap.
export function saucier(k){
 const {m,put,ring,drum,orb,bar,curve,shade,edge,pillow}=k
 const can=lathe([[0,0],[.969,0],[1,.011],[1,.026],[.954,.037],[.686,.687],
     [.682,.698],[.707,.713],[.704,.737],[.679,.749],[.534,.766],[.148,.785],[0,.785]],52)
 const lip=mesh('spout',()=>{
   const g=lathe([[1,0],[.911,.22],[.687,.541],[.412,.937],[.434,.967],[.48,.997],
       [.42,1],[.361,.981],[.338,.917],[.417,.733],[0,.647]],36).clone()
   const p=g.attributes.position
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
     p.setXYZ(i,x-2.11*y*(1-y),y,z)
   }
   g.computeVertexNormals();return g
 })
 const strap=mesh('strap',()=>{
    return grid(8,40,(u,t)=>{
       const T=t*Math.PI
       return [(.5-u)*.0115,.044+.065*t+.018*Math.sin(2.387*t-.527),.036+.044*Math.sin(T)-t*.01+.001*Math.sin(u*Math.PI)]
    })
 })
 const gold=m.gold.clone()
 gold.side=T.DoubleSide;gold.roughness=.315;m.light(gold)
 function aiguiere(x,y,z){
    const r=.048,H=.187
    const tint=0xb27647,edgeGold=0xf2ae61
    put(can,tint,x,y,z,r,H,r,m.gold)
    for(const [e,radius,color] of [[.021,.997,edgeGold],[.046,.952,0x92664c],[.423,.805,tint],[.71,.693,edgeGold],[.74,.692,tint]]){
       ring(color,x,y+e*H,z,radius*r,radius*r,m.gold,undefined,0)
    }
    drum(0x391810,x,y+.15,z,.009,.015,m.cherry)
    ring(edgeGold,x,y+.154,z,.009,.009,m.gold)
    orb(0x452226,x,y+.162,z,.013,.009,.013,m.cherry)
    orb(0xdbad74,x,y+.171,z,.0039,.003,.0039,m.gold)
    const a=.514
    put(strap,0xc98d63,x-.0006,y,z,1,1,1,gold,[0,a,0])
    for(const py of [.042,.115]){
       const v=(py>.08?.034:.043)
       orb(edgeGold,x+Math.sin(a)*v,y+py,z+Math.cos(a)*v,.006,.008,.006,m.gold)
    }
    put(lip,0xd89e6b,x-.013,y+.039,z-.029,.015,.151,.015,m.gold,[-.778,a,0,'YXZ'])
    const v=new T.Vector3(0,.15,0).applyEuler(new T.Euler(-.778,a,0,'YXZ'))
    ring(edgeGold,x-.013+v.x,y+.039+v.y,z-.029+v.z,.0067,.0067,m.gold,[half-.778,a,0,'YXZ'],2)
    shade(x,y,z,.201,.217)
 }
 const butterMat=m.light(new T.MeshStandardMaterial({roughness:.392,envMapIntensity:1.112}))
 function butter(x,y,z){
    const rng=random(3199)
    const cubes=[[-.035,.0,-.017,.07],[.014,0,-.02,-.129],[-.01,0,.018,.098],[.027,0,.021,-.057],
       [-.012,.027,-.006,.64]]
    for(const [i,[X,Y,Z,a]] of cubes.entries()){
       const rot=[i===4?-.137:.003,a,i===4?.037:-.004]
       const w=.034+rng()*.003,h=.025+rng()*.002,d=.032+rng()*.003
       const tint=[0xffdb87,0xffd26b,0xffeab2,0xffdc8c,0xffe397][i]
       edge(tint,x+X,y+Y+h*.5,z+Z,w,h,d,butterMat,rot)
       shade(x+X,y+Y,z+Z,w*1.704,d*1.779,true,0x9b682d,a)
    }
 }
 const dairy=(()=>{
    const shape=new T.Shape([[-.044,0],[.044,0],[.046,.059],[-.046,.017]].map(p=>new T.Vector2(...p)))
    const g=new T.ExtrudeGeometry(shape,{depth:.058,bevelSegments:4,bevelThickness:.0023,bevelSize:.0025})
    g.translate(0,.0025,-.029);return g
 })()
 function cheese(x,y,z){
    const a=-.169
    put(dairy,0xffd089,x,y,z,1,1,1,butterMat,[0,a,0])
    pillow(0xe39231,x+.045,y+.032,z+.0077,.004,.059,.062,butterMat,[0,a,-.029,'YXZ'])
    const holes=[[-.012,.011,.003],[.016,.024,.005],[.033,.048,.0026],[-.031,.016,.0034]]
    for(let sign of [-1,1])for(const [X,Y,r] of holes)
       orb(0xf7bd68,x+X*Math.cos(a)+sign*.0314*Math.sin(a),y+Y,z-X*Math.sin(a)+sign*.0314*Math.cos(a),r,r,.00043,m.silk,[0,a,0])
    shade(x,y,z,.154,.126,true,0x772e13,a)
 }
 return {aiguiere,butter,cheese}
}
