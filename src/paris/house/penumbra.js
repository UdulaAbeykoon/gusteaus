import {Vector3} from 'three'
import {base,pastry} from './layout.js'
import {sinkLamp,pendants} from './lights.js'

// A pair of moving shadows on each board. Capture the grip, wrist,
// elbow and both ends of the working tool in restaurant coordinates.
export function chefsAtWork(){
 const samples=Array.from({length:18},()=>new Vector3(0,70,0))
 const uniforms={value:samples}
 function move(index,pair,tool,extra){
    const offset=index*8
    for(const [hand,i] of [[pair.right,offset],[pair.left,offset+3]]){
       hand.anchors(samples[i],samples[i+1],samples[i+2])
       for(let k=i;k<i+3;k++)samples[k].y-=base
    }
    const long=index===1
    for(let i=0;i<2;i++){
       const v=samples[offset+6+i]
       if(long)v.set(.149*(2*i-1),0,0)
       else v.set(0,.008,i===0?-.088:.086)
       tool.localToWorld(v);v.y-=base
       if(extra){
          const q=samples[16+i].set(0,.009,i===0?-.088:.086)
          extra.localToWorld(q);q.y-=base
       }
    }
 }
 return {uniforms,move}
}
const fmt=a=>'vec3('+a.slice(0,3).map(n=>n.toFixed(5)).join(',')+')'
// Analytic contact occlusion from tapered segments. For the direct
// component, project the centreline from the pendant onto the receiving
// plane and expand the tip by the apparent radius of the lamp.
export const projection=`
 uniform vec3 kitchenRig[18];
 float beam(vec3 a,vec3 b,vec3 lamp,vec2 radii,float strength){
    vec2 axis=b.xz-a.xz;
    float k=clamp(dot(-a.xz,axis)/max(.000001,dot(axis,axis)),0.,1.);
    vec3 p=mix(a,b,k);
    float r=mix(radii.x,radii.y,k);
    float d=dot(p,p);
    float ao=min(.92,r*r/max(d,.000001))*clamp(.45+.71*p.y*inversesqrt(.000001+d),0.,1.);
    float h=max(.0,p.y-r*.59)/max(.28,lamp.y-p.y);
    vec2 shadow=p.xz+h*(p.xz-lamp.xz);
    float penumbra=.011+.254*h;
    float fill=1.-smoothstep(max(0.,r-penumbra),r+penumbra,length(shadow));
    return strength*(.789*ao+.585*fill*r/(r+penumbra));
 }
 float crewOcclusion(vec3 point){
    bool dough=point.z>0.;
    vec3 c=dough?${fmt([pastry.x,.94,pastry.z])}:vec3(-3.873,.967,-5.957);
    vec3 toStation=abs(point-c);
    if(toStation.x>(dough?.968:.69)||toStation.y>.15||toStation.z>.56)return 1.;
    int j=dough?8:0;
    vec3 lamp=(dough?${fmt(pendants[1])}:${fmt(sinkLamp)})-point;
    float shadow=0.;
    for(int i=0;i<2;i++){
       vec3 palm=kitchenRig[j]-point,wrist=kitchenRig[j+1]-point,elbow=kitchenRig[j+2]-point;
       shadow+=beam(palm,wrist,lamp,vec2(.041,.035),1.137);
       shadow+=beam(wrist,elbow,lamp,vec2(.031,.065),.69);
       j+=3;
    }
    vec2 r=dough?vec2(.037):vec2(.011,.006);
    shadow+=beam(kitchenRig[j]-point,kitchenRig[j+1]-point,lamp,r,1.212);
    if(dough)shadow+=beam(kitchenRig[16]-point,kitchenRig[17]-point,lamp,vec2(.011,.004),1.22);
    return exp(-min(2.1,shadow)*(1.-smoothstep(.42,.56,toStation.z)));
 }
`

