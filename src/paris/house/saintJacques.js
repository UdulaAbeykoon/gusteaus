import {scallop} from './canapes.js'
import {foodShaders} from './ingredients.js'
import {random} from '../map.js'
import {grid,tau} from './workshop.js'
const {sin,cos,pow}=Math
const jus=grid(76,14,(s,t)=>{
 const a=s*tau,d=t*(1+.079*cos(3*a+.33)+.012*sin(a*7.11)+.027*sin(a*19))
 return [d*cos(a),.0037*(1-t**8)+.00036*sin(11*a)*t*(1-t),d*sin(a)]
})
const velvet=grid(72,17,(s,t)=>{
 const a=-s*tau,d=sin(t*Math.PI)*(.982+.073*cos(8*a-1.41*t)+.028*sin(3*a-.73))
 return [d*cos(a)+.317*pow(t,5),t+.022*d*cos(12*a),d*sin(a)]
})
const pea=grid(13,9,(s,t)=>{
 const a=tau*s,q=t*Math.PI,r=sin(q)*(.973+.093*cos(3*a+.48)+.046*cos(5*a-.413))
 return [r*sin(a),-cos(q)+.09*r,r*cos(a)*(1-.144*cos(3*a))]
})
const herb=grid(14,11,(s,t)=>{
 const phi=t*Math.PI,u=(2*s-1)*sin(phi)
 return [.58*u,t+.417*sin(phi)-.156*u*u,.17*u*u+sin(phi)*.41-.12*t]
})
export function saintJacques(k,x,z,a,seed,serve){
 const {put,oval,bar,m,shade}=k,food=foodShaders(m),rnd=random(742+seed)
 const y=.7749
 // Saffron beurre blanc under three seared scallops and celery purée.
 const sauce=seed%2?0xd8752e:0xc3531c
 shade(x,y-.00013,z,.221,.217)
 put(jus,sauce,x,y+.0004,z,.078,1,.073,m.china,[0,a,0])
 for(let i=0;i<3;i++){
    const u=a+tau*i/3+.4
    const px=x+.048*sin(u),pz=z+.048*cos(u)
    const w=.021+.0036*rnd(),Y=y+.005
    serve('scallop',px,Y-.003,pz,()=>{
       shade(px,Y-.001,z+.048*cos(u),.077)
       put(scallop,0xffe4b8,px,Y-.003,pz,w,.0221,w*.92,food.scallop,[.067,u,.047])
       for(let i=0;i<15;i++){
          const angle=tau*rnd(),r=Math.sqrt(rnd())*.014
          const X=px+sin(angle)*r,Z=pz+cos(angle)*r
          oval(i%4?0xb4571d:0xffd77d,X,Y+.0186,Z,.0011,.001+.0006*rnd(),.0008,m.china,[.1,i+.4,.1])
       }
    },i)
    const U=x+.054*sin(u+1.13),V=z+.054*cos(u+1.13)
    serve('puree',U,Y-.003,V,()=>{
       put(velvet,0xfde6ad,U,Y-.003,V,.016,.0226,.017,food.whip,[0,u,0])
    },i)
    for(let i=0;i<7;i++){
       const a=u+.556+.283*rnd()
       const r=(i+1)*.00577+.027
       const X=x+sin(a)*r,Z=z+cos(a)*r
       put(pea,rnd()>.51?0x7e9a27:0x526a12,X,Y+.003,Z,.0049,.0048,.0048,m.silk,[0,4*i,.296])
    }
    for(let j=0;j<9;j++){
       const a=u+j*.181,r=.081+.006*sin(5*a)
       const w=.0017+.0024*(1-j/9)
       oval(0xe4601f,x+r*sin(a),y+.00063,z+r*cos(a),w,.00094,.917*w,m.china,[0,a,0])
    }
 }
 put(velvet,0xffefbd,x,y+.001,z,.026,.038,.025,food.whip)
 for(let i=0;i<17;i++){
    const u=tau*i*.618,w=.006+rnd()*.006,r=rnd()*.021
    const X=x+r*sin(u),Z=z+r*cos(u),H=y+.034+.009*rnd()
    bar(0x92b336,[x,y+.021,z],[X,H,Z],.0008,m.silk)
    put(herb,i%2?0x36601a:0x5f841a,X,H-.004,Z,w,w*1.6,w,m.silk,[.339+rnd(),u,.3])
 }
}

