import * as T from 'three'
import {half,tau} from './workshop.js'
import {cupboard} from './mise.js'

// Glazed upper cupboards to the left of the hearth. The blue fanlight
// sits in front of a small sloping light box, above the roof of the cabinet.
export function vaisselier(k){
 const {put,m,edge,bar,orb,box,drum,ring,arc,sparkle,curve}=k
 const {x,z,w,d,y,h}=cupboard
 const wood=0xb56345,trim=0xe7a354,dark=0x3b211b
 const lip=x-w*.5,dy=y+h*.5
 edge(0x522823,x,dy,z,w,h,d,m.cherry)
 for(const [offset,height,over,tint,mat] of [[-.014,.067,.055,wood,m.cherry],[.046,.011,.038,trim,m.gold],[h-.074,.021,.036,trim,m.gold],[h-.021,.069,.065,wood,m.cherry],[h+.024,.018,.087,trim,m.gold],[h+.056,.045,.108,wood,m.cherry]]){
    edge(tint,x-.017,y+offset,z,w+over,height,d+over,mat)
 }
 for(const s of [-1,1]){
    const Z=z+s*(d*.5-.066)
    edge(wood,lip-.016,dy,Z,.044,h-.081,.091,m.cherry)
    for(let j=-1;j<=1;j++)bar(trim,[lip-.04,y+.136,Z+j*.019],[lip-.04,y+h-.167,Z+j*.019],.0047,m.gold)
    for(const end of [y+.083,y+h-.126])edge(trim,lip-.024,end,Z,.071,.048,.103,m.gold)
    const A=[lip-.008,y-.047,Z],B=[x+.183,y-.34,Z]
    edge(dark,x+.214,y-.17,Z,.047,.34,.097,m.cherry)
    bar(0x816348,A,B,.017,m.gold)
    curve([[0,-.046,0],[.117,-.093,0],[.285,-.148,0],[.324,-.276,0],[.299,-.292,0],[.279,-.262,0]],.012,trim,lip,y,Z,m.gold)
 }
 const door=(d-.272)*.25
 const glass=new T.MeshPhysicalMaterial({roughness:.159,metalness:.47,color:0x59687d,envMapIntensity:1.611})
 m.light(glass)
 for(let j=0;j<4;j++){
    const s=j%2===0?-1:1
    const Z=z+(j-1.5)*door,Y=dy-.013
    const T=lip-.014,face=T-.032
    edge(j%2?0xc47248:0xba6846,T,Y,Z,.042,h-.154,door-.006,m.cherry)
    edge(0x8e462a,face+.009,Y,Z,.013,h-.217,door-.079,m.wallnut)
    edge(0xbd6c49,face+.004,Y,Z,.014,h-.242,door-.097,m.cherry)
    const D=Y+.059
    const rot=[0,-half,0]
    ring(0x773220,face,D,Z,.173,.173,m.cherry,rot,2)
    ring(trim,face-.004,D,Z,.146,.146,m.gold,rot)
    drum(0xb4d0ff,face,D,Z,.143,.014,glass,[0,0,half])
    ring(0xe7ad6b,face-.013,D,Z,.139,.139,m.gold,rot,0)
    for(let i=0;i<10;i++)orb(0xf2bc71,face-.013,D+.161*Math.cos(tau*i/10),Z+.161*Math.sin(tau*i/10),.004,.005,.005,m.gold)
    for(const sign of [-1,1]){
        const v=Z+sign*(door*.5-.052)
        edge(trim,face-.003,Y,v,.006,h-.267,.007,m.gold)
        edge(trim,face-.003,Y+sign*((h-.267)*.5),Z,.006,.006,door-.1,m.gold)
        const p=Z+s*(door*.5-.023)
        drum(0xdca059,face,Y+.223*sign,p,.0102,.081,m.gold)
    }
    const U=Z-s*(door*.5-.094)
    drum(0xb58145,face-.017,Y-.17,U,.017,.036,m.gold,[0,0,half])
    orb(0xe5bb7e,face-.048,Y-.17,U,.022,.028,.028,m.gold)
 }
 // Glints from an overhead work lamp in the small convex panes.
 const Q=z+.066,R=1.067,M=3.462,B=2.956
 const casement=7.389
 const S=new T.Shape()
 S.moveTo(-R,B-M);S.lineTo(R,B-M);S.lineTo(R,0)
 S.absellipse(0,0,R,.817,0,Math.PI,false,0)
 S.lineTo(-R,B-M);S.closePath()
 const pane=new T.MeshStandardMaterial({roughness:.232,metalness:.499,envMapIntensity:.893,
    emissive:0x344d82,emissiveIntensity:.627,bumpMap:m.wear,bumpScale:.00132})
 m.light(pane)
 put(new T.ShapeGeometry(S,38),0x546a88,casement,M,Q,1,1,1,pane,[0,-half,0])
 arc(casement-.011,M,Q,R+.036,.858,.125,0xe9c69e,m.marble,true)
 arc(casement-.105,M,Q,R,.817,.057,0x642e1d,m.cherry,true)
 arc(casement-.142,M,Q,R-.021,.794,.012,0xb07041,m.gold,true)
 for(const s of [-1,1]){
    edge(0xe7ca9d,casement-.011,(B+M)*.5,Q+s*(R+.037),.201,M-B,.231,m.marble)
    edge(0x6c3521,casement-.107,(B+M)*.5,Q+s*R,.086,M-B+.028,.093,m.cherry)
 }
 for(let j=-3;j<=3;j++){
    const u=j*R*.25,top=M+.817*Math.sqrt(1-u*u/(R*R))
    box(0x3d2925,casement-.034,(B+top)*.5,Q+u,.063,top-B,.026,m.cherry)
 }
 for(const Y of [M,M+.374]){
    const L=R*Math.sqrt(1-((Y-M)/.817)**2)
    box(0x422d25,casement-.061,Y,Q,.058,.032,2*L,m.cherry)
 }
 edge(0xbba07f,casement-.094,B-.042,Q,.296,.088,2*R+.358,m.marble)
 edge(0x6c3220,casement-.104,B+.012,Q,.147,.053,2*R+.107,m.cherry)
 edge(0xe8bc8c,casement-.123,M+.866,Q,.162,.234,.184,m.marble)
 edge(0xfee3bc,lip+.051,y-.039,z,.084,.018,d-.22,m.pearl)
 for(const s of [-1,1])sparkle(lip+.057,y-.059,z+s*.762,.307,.201,0xffd183)
}
