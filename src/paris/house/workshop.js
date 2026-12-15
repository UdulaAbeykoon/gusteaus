import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {kit} from '../kit.js'
import {onBench} from './shadowLayout.js'
import {base} from './layout.js'
import {hue} from './palette.js'
export const tau=Math.PI*2,half=Math.PI*.5
import {mesh,lathe} from './turning.js'
export {mesh,lathe}
export function sweep(points,radius=.025,detail=16,radial=8){
 const key='curve'+points.join()+'-'+radius+'-'+detail+'-'+radial
 return mesh(key,()=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'catmullrom',.46),detail,radius,radial,false))
}
export {grid} from './grid.js'
const orbGeo=new T.SphereGeometry(1,22,15)
const cyl=new T.CylinderGeometry(1,1,1,24)
const lathed=lathe([[0,-.5],[.93,-.5],[.979,-.48],[1,-.42],[1,.42],[.986,.48],[.935,.5],[0,.5]])
const bevel=new RoundedBoxGeometry(1,1,1,1,.045)
const more=new RoundedBoxGeometry(1,1,1,2,.131)
const plane=new T.PlaneGeometry(1,1)
const trim=new T.TorusGeometry(1,.042,6,40)
const fineTrim=new T.TorusGeometry(1,.017,5,42)
const thickTrim=new T.TorusGeometry(1,.091,7,33)
export function workshop(parent,m,name){
 const group=new T.Group();group.name=name;group.position.y=base;parent.add(group)
 const k=kit(group,5.42)
 const {put,box,oval,bar,lump,tube}=k
 const orb=(color,x,y,z,w,h=w,d=w,mat=m.china,rot)=>put(orbGeo,color,x,y,z,w,h,d,mat,rot)
 const bowl=(color,x,y,z,r,h,mat=m.inox,rot)=>put(lathed,color,x,y,z,r,h,r,mat,rot)
 const drum=(color,x,y,z,r,h,mat=m.inox,rot)=>put(cyl,color,x,y,z,r,h,r,mat,rot)
 const edge=(color,x,y,z,w,h,d,mat=m.inox,rot)=>put(bevel,color,x,y,z,w,h,d,mat,rot)
 const pillow=(color,x,y,z,w,h,d,mat=m.flat,rot)=>put(more,color,x,y,z,w,h,d,mat,rot)
 const flat=(color,x,y,z,w,h,mat,rot)=>put(plane,color,x,y,z,w,h,1,mat,rot)
 const shade=(x,y,z,w,d=w,square=false,color=0x18080a,angle=0)=>name==='Cuisine'&&onBench(x,y,z)?null:flat(color,x,y+.0011,z,w,d,square?m.boxshade:m.soft,[-half,angle,0,'YXZ'])
 const ring=(color,x,y,z,rx,rz=rx,mat=m.gold,rot=[half,0,0],thick=1)=>put(thick===2?thickTrim:thick===0?fineTrim:trim,color,x,y,z,rx,rz,Math.min(rx,rz),mat,rot)
 const shaped=(profile,color,x,y,z,r,h,mat,rot,steps)=>put(lathe(profile,steps),color,x,y,z,r,h,r,mat,rot)
 const curve=(points,radius,color,x,y,z,mat=m.gold,scale=1,rot,detail=16)=>put(sweep(points,radius,detail),color,x,y,z,scale,scale,scale,mat,rot)
 const plate=(x,y,z,r=.143,n=1,rim=true,paper=0xfff4dd)=>{
   const shape=lathe([[0,.012],[.564,.009],[.607,.004],[.617,0],[.675,0],[.693,.027],[.827,.062],[.979,.132],[1,.148],[1,.16],[.982,.173],[.939,.16],[.782,.083],[.663,.057],[0,.056]],32)
   for(let j=0;j<n;j++){
     const X=x+.009*r*Math.sin(j*19),Z=z+.01*r*Math.cos(j*13.42),Y=y+j*.061*r
     const lower=lathe([[.59,.025],[.79,.052],[1,.142],[1,.16],[.941,.168],[.676,.054]],24)
     put(j>0&&j<n-1?lower:shape,paper,X,Y,Z,r,r,r,m.china)
     if(j===n-1&&rim){
        ring(hue.or,X,Y+.169*r,Z,.969*r,.969*r,m.gold,undefined,0)
        ring(hue.or,X,Y+.087*r,Z,.791*r,.791*r,m.gold,undefined,0)
     }
   }
   shade(x,y,z,r*3.1,r*2.91)
 }
 const arc=(x,y,z,rx,ry,rad,color,mat=m.gold,axis=false)=>{
    const g=mesh('arch'+[rx,ry,rad].join(),()=>sweep(Array.from({length:19},(_,i)=>[rx*Math.cos(Math.PI*i/18),ry*Math.sin(Math.PI*i/18),0]),rad,36,8))
    put(g,color,x,y,z,1,1,1,mat,axis?[0,half,0]:null)
 }
 return {...k,m,group,orb,bowl,drum,edge,pillow,shade,ring,shaped,plate,curve,flat,arc}
}
