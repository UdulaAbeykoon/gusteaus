import {grid,tau,lathe} from './workshop.js'
import {random} from '../map.js'
import {foodShaders} from './ingredients.js'

function fluted(profile,n,amt){
 return grid(n*5,profile.length-1,(u,v)=>{
    const a=-u*tau,[r,y]=profile[Math.round(v*(profile.length-1))]
    const d=r*(1+amt*Math.cos(n*a))
    return [d*Math.cos(a),y,d*Math.sin(a)]
 })
}
const tart=fluted([[0,.01],[.694,0],[.83,.043],[.94,.173],[1,.85],[.988,.942],[.953,1],[.919,.901],[.884,.371],[.673,.267],[0,.261]],29,.0241)
const flan=lathe([[0,.269],[.822,.252],[.913,.34],[.931,.896],[.829,.917],[.4,.925],[0,.934]],48)
const ramekin=fluted([[0,.009],[.743,0],[.85,.019],[.872,.051],[.891,.139],[.964,.821],[.971,.981],[.966,1],[.9,.982],[.88,.317],[0,.294]],31,.028)
const soufflé=grid(94,18,(u,v)=>{
 const a=-u*tau,d=.071*Math.sin(3*a+.326)+.033*Math.cos(6*a-1.431)+.011*Math.cos(23*a)
 const r=(v<.5?.896+.079*Math.sin(v*5.23):.932*Math.cos(3.1416*(v-.5)))*(1+d*v)
 return [r*Math.cos(a),2*v-v*v+.112*d+.024*Math.cos(a*18+v*10.39)*r,r*Math.sin(a)]
})
const curl=grid(46,16,(u,v)=>{
 const a=-u*tau+v*1.933
 const r=(1-v**1.449)*(.651+.351*Math.sin(v*5.107))*(1+.116*Math.sin(a*7-9*v))
 return [r*Math.cos(a)+.308*v**5,v,r*Math.sin(a)-.04*v**3]
})
export function douceur(k,x,z,lemon,serve){
 const {put,oval,orb,ring,drum,m,shade,bar}=k
 const food=foodShaders(m)
 const y=.77484,rand=random(lemon?239:196)
 const butter=0xffcf71,glaze=0xffc22a
 if(lemon){
    serve('meringue',x,y,z,()=>{
       put(tart,0xffedbe,x,y,z,.046,.025,.046,food.choux)
       put(flan,glaze,x,y,z,.046,.025,.046,m.china)
       for(let i=0;i<14;i++){
          const a=i*2.39996,r=.0087*Math.sqrt(i+.04),s=.0094+rand()*.003
          put(curl,0xfffbea,x+Math.cos(a)*r,y+.0222,z+Math.sin(a)*r,s,s*1.47,s,food.whip,[0,a,0])
       }
       for(let j=0;j<9;j++){
          const a=j*2.39996,r=.014*Math.sqrt(j/9)
          bar(butter,[x+r*Math.cos(a),y+.034,z+r*Math.sin(a)],[x+.017*Math.cos(a+.49),y+.038,z+.017*Math.sin(a+.49)],.00063,m.silk)
       }
    })
 }else{
    put(ramekin,0xfff0d8,x,y,z,.046,.041,.046,m.china)
    drum(0xfff4db,x,y+.0372,z,.0464,.0078,m.china)
    ring(0xfff0dc,x,y+.041,z,.045,.045,m.china)
    serve('souffle',x,y+.0337,z,()=>{
       put(soufflé,0x994629,x,y+.0337,z,.044,.026,.044,food.cake)
    })
    for(let i=0;i<71;i++){
       const a=i*2.4,r=.02*Math.sqrt(rand()),h=rand(),s=.00067+.00159*rand()
       oval(i%3?0xa25a28:butter,x-.071+Math.cos(a)*r*.936,y+.001+h*.0011,z+Math.sin(a)*r*1.39,s,s*.748,s*.928,food.choux)
    }
    serve('vanilla',x-.071,y,z,()=>{
       oval(0xffdfad,x-.071,y+.0142,z,.016,.0129,.0272,m.silk,[.04,.041,.126])
       for(let i=0;i<2;i++)oval(0xffebb3,x-.071+i*.0022,y+.022,z+.002,.011,.006,.0181,m.silk,[.091,.11,.22])
    })
 }
 shade(x,y+.00063,z,.168,.146)
 // A trail of coulis, fresh raspberries with individual drupelets and
 // their tiny shadows on the glaze. Follow the lifted edge of the china.
 for(let j=0;j<13;j++){
    const a=j*.224-1.281,R=.078+.004*Math.sin(j*.378),r=.0075-.005*j/12
    oval(j%2?0xac1028:0xc51427,x+Math.cos(a)*R,y+.00091+Math.max(0,R-.077)*.117,z+Math.sin(a)*R,r,.00094,r,m.china)
 }
 for(let b=0;b<2;b++){
    const X=x+.045-.027*b,Z=z-.039-.031*b
    serve('berry',X,y+.002,Z,()=>{
       oval(0x8b1321,X,y+.0084,Z,.01,.0093,.009,m.china)
       for(let i=0;i<50;i++){
          const t=2*i/50-1,a=tau*i*.618,r=.0088*Math.sqrt(1-t*t),s=.00234+rand()*.00071
          orb(i%2?0xb4071b:0xdc1a21,X+Math.cos(a)*r,y+.0108+.00923*t,Z+Math.sin(a)*r,s,s*1.036,s,food.tomato)
       }
       shade(X,y+.0004,Z,.029)
    },b)
 }
}

