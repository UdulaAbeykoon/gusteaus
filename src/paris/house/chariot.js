import {horsDoeuvres} from './canapes.js'
import {half} from './workshop.js'
import {hue} from './palette.js'
import {random} from '../map.js'
import {plates,containers,X,Z,W,D,H,alcove,crockery} from './trolley.js'
export function chariot(k,p,food){
 const {put,m,curve,edge,box,bar,orb,ring,shade,drum,shaped,lump}=k
 const rng=random(14409)
 const bright=0xb57437,bronze=0x754125,polish=0xf1d4a4
 for(const h of [.164,H]){
    edge(0xc99261,X,h-.018,Z,W,.036,D,m.wood)
    edge(0xe4c795,X,h-.002,Z,W-.058,.004,D-.049,m.wood)
    for(const s of [-1,1]){
       edge(bronze,X,h-.03,Z+s*D*.5,W,.054,.017,m.cherry)
       edge(hue.brass,X,h-.017,Z+s*(D*.5+.009),W,.008,.004,m.gold)
       edge(hue.old,X,h-.038,Z+s*(D*.5+.009),W,.004,.004,m.gold)
       for(let i=0;i<7;i++)orb(polish,X+.218*(i-3),h-.033,Z+s*(D*.5+.01),.0052,.0052,.0023,m.gold)
    }
 }
 shade(X,.001,Z,1.841,1.176,true)
 for(const s of [-1,1]){
    const x=X+s*(W*.5-.03),dz=D*.5-.029
    curve([[0,.109,-dz],[0,H+.101,-dz],[s*.041,H+.186,-dz+.033],[s*.083,H+.206,-.17],[s*.083,H+.206,.17],[s*.041,H+.186,dz-.033],[0,H+.101,dz],[0,.109,dz]],.016,polish,x,0,Z,m.gold,1,null,44)
    drum(0x803315,x+s*.083,H+.206,Z,.021,.338,m.cherry,[half,0,0])
    for(const a of [-1,1]){
       const z=Z+a*dz
       for(const h of [.176,H-.017,H+.106]){
         drum(bronze,x,h,z,.027,.042,m.gold)
         for(const v of [-.013,.013])ring(polish,x,h+v,z,.028,.028,m.gold,undefined,2)
       }
       drum(0x48231c,x,.111,z,.037,.039,m.coal)
       box(bronze,x,.087,z,.026,.071,.092,m.gold,[0,0,.379])
       drum(0x24212a,x-.017,.059,z,.059,.052,m.coal,[half,0,0])
       for(const t of [-1,1]){
          ring(polish,x-.017,.059,z+t*.028,.041,.041,m.gold,[0,0,0],2)
          drum(bright,x-.017,.059,z+t*.03,.025,.004,m.gold,[half,0,0])
          orb(0x6b5437,x-.017,.059,z+t*.034,.013,.013,.006,m.coal)
       }
       shade(x-.017,.0007,z,.198,.171)
    }
    bar(bright,[x,.261,Z-dz],[x,.261,Z+dz],.008,m.gold)
 }
 for(let j=0;j<4;j++){
    const x=X+(j-1.5)*.338
    edge(0x924326,x,.23,Z,.303,.135,.571,m.wood)
    edge(0x46221a,x,.296,Z,.28,.004,.56,m.cherry)
    for(let n=0;n<20;n++){
       const u=x+(n%3-1)*.086,v=Z+(Math.floor(n/3)-3)*.077
       const y=.346+rng()*.038
       if(j===2){
          drum(0x7b4436,u,.313,v,.033,.213,m.glass)
          drum(bronze,u,.411,v,.017,.028,m.gold)
       }else lump([0xbf4521,0xd58e49,0x69872d,0xe4d4a5][j],u,y-.029,v,.041,.047,.042,m.silk)
    }
    for(const s of [-1,1]){
       for(const h of [.212,.265])edge(0xeabb79,x,h,Z+s*.286,.302,.046,.012,m.wood)
       edge(hue.old,x,.251,Z+s*.296,.068,.021,.013,m.gold)
    }
 }
 const {serve,garnish}=horsDoeuvres(k,food)
 for(const [u,v,r,meal] of containers){
   if(meal===0x75943e)garnish(X+u,H,Z+v,r)
   else p.prepCup(X+u,H,Z+v,r,meal)
 }
 for(const [u,v,r,n,meal] of plates){
    const x=X+u,z=Z+v,y=H+(.057+(n-1)*.061)*r
    k.plate(x,H,z,r,n,false,0xf5e9d8)
    if(meal)serve(x,y,z,r,meal)
 }
}

export function openShelf(k,x,z,w,d,h){
 const {m,drum,edge,bar,box,ring,orb}=k
 const {x:X,w:W,back,y}=alcove
 const l=x-w*.5,r=x+w*.5,a=X-W*.5,b=X+W*.5,front=z+d*.5
 for(const [start,end] of [[l,a],[b,r]])box(0x231615,(start+end)*.5,h*.451,z,end-start-.045,h*.896,d-.097,m.cherry)
 edge(0x5c3029,X,(y+h)*.5,back,W,h-y,.05,m.cherry)
 edge(0x3a2017,X,y*.5,z,W,y,d-.056,m.cherry)
 edge(0xdecab6,X,y-.015,z,W,.03,d+.019,m.inox)
 for(const side of [-1,1]){
    const xx=X+side*(W*.5-.024)
    edge(0x6e3b24,xx,h*.476,z,.047,h*.952,d,m.cherry)
    drum(0xb5936b,xx,.732,front,.023,.249,m.inox)
    for(const Y of [.608,.641,.822,.843])ring(hue.or,xx,Y,front,.026,.026,m.gold,undefined,2)
    edge(0x9a5343,X+side*W*.25,y*.52,front-.012,W*.5-.019,y-.081,.059,m.cherry)
 }
 edge(hue.old,X,.836,front-.009,W,.025,.036,m.gold)
 bar(hue.or,[X-W*.474,.811,front-.013],[X+W*.474,.811,front-.013],.008,m.gold)
 for(let i=-7;i<=7;i++){
    const q=X+.078*i
    orb(hue.old,q,.807,front-.011,.012,.018,.012,m.gold)
    orb(0xf4c77a,q,.805,front+.002,.008,.009,.007,m.gold)
 }
 for(const [u,v,r,n] of crockery)k.plate(X+u,y,v,r,n,false)
}
