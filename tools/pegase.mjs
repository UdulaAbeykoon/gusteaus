// A gilded horse rising over the bridge. +Y is the vertical axis, -Z
// the direction of the muzzle. Smooth unions are reserved for musculature.
// Scaled separately from the feather vanes, harness, drapery and casing.
import {writeFileSync} from 'node:fs'
import {wings} from '../src/paris/plumes.js'
import {fieldSculpture} from './field.mjs'
const {mass,path,sphere,extract,save,cell}=fieldSculpture('Au-dessus de la Seine',242,2.68,[0,2.368,0])
const roan=([x,y,z],rx,ry,rz,k=.063)=>mass([x,y,z],rx,ry,rz,k)
const sides=[-1,1],tau=Math.PI*2
// Barrel, withers, abdomen and croup.
path([[0,1.476,.694,.491],[0,1.862,.199,.579],[0,2.301,-.386,.513]],.179,.984,1.159,1)
path([[0,1.658,.751,.433],[0,2.219,.067,.336],[0,2.693,-.251,.314]],.213,1,1,.763)
roan([0,2.227,-.544],.553,.694,.479,.135)
roan([0,1.51,.818],.513,.615,.54,.173)
path([[0,2.391,-.615,.489],[0,2.989,-.546,.403],[0,3.47,-.713,.326],[0,3.827,-1.031,.199]],.183,.929,1,1.164)
path([[0,2.998,-.847,.292],[0,3.413,-.853,.247],[0,3.613,-1.167,.21]],.139,.956,1,1.014)
for(const s of sides){
  path([[s*.315,2.138,-.784,.171],[s*.342,2.85,-.602,.117],[s*.289,3.359,-.657,.087],[s*.17,3.723,-.937,.061]],.058,.933,1.18,1)
  path([[s*.276,2.298,-.839,.112],[s*.296,2.729,-.953,.091],[s*.237,3.185,-.944,.054]],.048)
  path([[s*.431,2.104,-.521,.224],[s*.411,2.449,-.324,.189],[s*.281,2.747,-.233,.116]],.087,.711,1,1)
}
// Cheekbone, muzzle and jaw hinge.
roan([.029,3.693,-1.133],.28,.332,.294,.113)
path([[.054,3.844,-1.252,.198],[.084,3.737,-1.429,.199],[.116,3.537,-1.684,.141],[.146,3.411,-1.79,.13]],.072,1,1.061,1)
path([[.033,3.541,-1.19,.214],[.065,3.432,-1.48,.107],[.125,3.307,-1.72,.078]],.083,.991,.753,1)
roan([.141,3.38,-1.775],.172,.127,.142,.023)
for(const s of sides){
   roan([.033+s*.187,3.603,-1.201],.126,.203,.192,.053)
   path([[.012+s*.104,3.894,-1.161,.087],[s*.148,4.049,-1.165,.062],[s*.174,4.221,-1.224,.021]],.022,1,1,1.44)
   path([[.069+s*.173,3.84,-1.369,.041],[.029+s*.239,3.839,-1.256,.05],[s*.258,3.791,-1.133,.027]],.021)
   roan([.075+s*.168,3.775,-1.361],.057,.053,.061,.014)
   roan([.135+s*.113,3.431,-1.837],.051,.049,.091,.019)
}
// A weight-bearing rear leg and a second, tucked hock set farther back.
for(const s of sides){
   const back=s<0
   const t=back?.04:-.13,u=s*.337
   roan([u,1.437,.816],.312,.47,.397,.167)
   path([[u,1.252,.941,.221],[u,1.106,.828,.226],[u,.859,.967+t,.161]],.109,1,1,.971)
   path([[u,1.496,.784,.193],[u,.98,.579+t,.191],[u,.868,.719+t,.133]],.111)
   path([[u,.973,.703+t,.167],[s*.394,.646,1.177+2*t,.104],[s*.406,.607,1.286+2*t,.113]],.077)
   path([[s*.406,.607,1.286+2*t,.081],[s*.438,.289,1.137+t,.074],[s*.451,.21,1.129+t,.092]],.039)
   path([[s*.443,.203,1.12+t,.079],[s*.46,.096,.982+t,.107]],.038)
   roan([s*.461,.087,.962+t],.13,.086,.184,.027)
}
// Forelimbs sweep up in profile. Keep the two bent carpi clearly separated.
for(const s of sides){
   const reach=s>0
   const u=s*(reach?.354:.419),Y=reach?2.623:2.324,Z=reach?-1.731:-1.547
   roan([u,2.029,-.579],.242,.332,.323,.094)
   path([[u,2.193,-.589,.197],[u,1.941,-.639,.153],[u,2.056,-.934,.131]],.064)
   path([[u,2.059,-.876,.148],[u,Y-.229,Z+.431,.123],[u+.044,Y,Z,.086]],.055)
   roan([u+.044,Y,Z],.102,.107,.109,.032)
   const w=reach?.113:.445
   path([[u+.044,Y,Z,.081],[u+.061,Y-.331,Z+w*.77,.067],[u+.056,Y-.456,Z+w,.079]],.046)
   path([[u+.056,Y-.456,Z+w,.072],[u+.039,Y-.586,Z+w-.044,.064]],.033)
   path([[u+.044,Y-.621,Z+w-.098,.088],[u+.044,Y-.734,Z+w-.123,.117]],.032,1.003,.49,.986)
}

// Flowing locks and crest. The tail folds back onto the plinth.
for(let i=0;i<13;i++){
 const a=tau*i/13,dx=Math.sin(a)*.145,dz=Math.cos(a)*.121
 path([[dx,1.671,1.193+dz,.097],[dx,1.398,1.488+dz,.127],
    [dx-.051,1.037+.052*Math.cos(a),1.671+dz,.092],[dx+.157,.863,1.743+dz*1.37,.086],
    [dx*1.164+.214,.695+.072*Math.cos(a),1.93+dz*1.32,.062],
    [dx*1.472+.168,.543+.136*Math.cos(a),1.784+dz*1.36,.057],
    [dx*1.711+.072,.464+.118*Math.cos(a),1.695+dz*1.27,.032],
    [dx*1.796+.066,.377+.149*Math.cos(a),1.747+dz*1.28,.023]],.018)
}
for(let i=0;i<19;i++){
 const t=i/18,s=i%2?1:-1
 const y=3.977-1.134*t,z=-1.141+.988*Math.sin(t*1.412)
 path([[s*.083,y-.166,z-.197,.084],[s*.049,y,z,.108],
    [s*.111,y+.077,z+.173,.086],[s*(.192+.169*t),y-.054,z+.364,.068],[s*(.19+.236*t),y-.247,z+.506,.034]],.037)
}
// Scapular folds and the raised leading edge of each wing.
for(const s of sides){
 path([[s*.362,2.497,-.431,.164],[s*.771,3.124,.151,.197],
       [s*1.023,3.383,.452,.156],[s*1.267,3.444,.714,.103],
       [s*1.578,3.953,1.624,.037]],.078)
 for(let i=0;i<7;i++){
    const t=i/6
    path([[s*.419,2.621,-.334,.117],[s*(.616+.39*t),2.344+t*.823,.469,.129],
       [s*(.891+.258*t),2.156+t*1.033,.949,.066]],.056)
 }
}
// A windblown bank of clouds and a stepped base. Small hollows cut
// through between the front legs and the spurs.
for(let i=0;i<19;i++){
  const a=i*tau/19,x=Math.cos(a)*.955,z=Math.sin(a)*1.51
  roan([x*.623,.144,z*.618+.127],.411+.084*Math.sin(i),.171+.103*Math.sin(i*3.89),.467,.066)
}
for(const s of sides)for(let i=0;i<11;i++){
 const a=i*.382-.796
 roan([s*(.751+.145*Math.cos(i)),.273+.18*Math.sin(i*1.32),.087+.927*Math.sin(a)],.213,.168,.29,.069)
}
const relief=extract('Pégase',51280)
await save('art/Pegase.glb')
// Project the bronze and its raised feathers onto the same metric grid.
const N=181,R=2.32,t=(N-1)/(2*R),c=(N-1)*.5
const elevation=new Uint16Array(N*N),underside=new Uint16Array(N*N).fill(65535)
for(const g of [relief,wings()]){
 const p=g.attributes.position,id=g.index.array
 for(let k=0;k<id.length;k+=3){
    const i=id[k],j=id[k+1],h=id[k+2]
    const x=c+p.getX(i)*t,y=p.getY(i),z=c+p.getZ(i)*t
    const u=c+p.getX(j)*t-x,v=c+p.getZ(j)*t-z
    const U=c+p.getX(h)*t-x,V=c+p.getZ(h)*t-z
    const det=u*V-U*v
    if(Math.abs(det)<1e-8)continue
    const x0=Math.ceil(x+Math.min(0,u,U)),x1=Math.floor(x+Math.max(0,u,U))
    const z0=Math.ceil(z+Math.min(0,v,V)),z1=Math.floor(z+Math.max(0,v,V))
    for(let r=z0;r<=z1;r++)for(let q=x0;q<=x1;q++){
       const a=((q-x)*V-(r-z)*U)/det,b=((r-z)*u-(q-x)*v)/det
       if(a<0||b<0||a+b>1)continue
       const key=r*N+q
       const next=Math.round((y*(1-a-b)+p.getY(j)*a+p.getY(h)*b)*1000)
       if(next>elevation[key])elevation[key]=next
       if(next<underside[key])underside[key]=Math.max(0,next)
    }
 }
}
writeFileSync('art/Pegase.json',JSON.stringify({N,R,under:Buffer.from(underside.buffer).toString('base64'),table:Buffer.from(elevation.buffer).toString('base64')}))
