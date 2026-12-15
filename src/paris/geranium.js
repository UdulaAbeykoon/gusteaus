import * as T from 'three'
import {terracotta} from '../surfaces.js'
import {random} from './map.js'
import {plants,basket,orielBox} from './roofplan.js'
import {geranium} from './pelargonium.js'
export function geraniums(k,scans){
 const {put,tube,oval,lump}=k,rng=random(197341)
 const clay=terracotta(new T.MeshStandardMaterial({roughness:.718,side:T.DoubleSide}))
 const pot=new T.LatheGeometry([[0,.002],[.146,.002],[.149,.007],[.151,.019],[.145,.025],
   [.153,.032],[.208,.282],[.211,.287],[.211,.296],[.229,.296],[.233,.302],
   [.233,.352],[.23,.359],[.219,.361],[.212,.359],[.207,.351],[.207,.332],
   [.19,.28],[.183,.24],[0,.239]].map(q=>new T.Vector2(...q)),56)
 const rim=new T.TorusGeometry(1,.014,7,47)
 k.range(46)
 for(const {x,z,size:s,red,base=23} of [...plants,...basket,...orielBox]){
   const anchor=(dx,h,dz)=>[x+s*dx,base+s*h,z+s*dz]
   put(pot,red?0x8d3e2c:0x8f3f2b,x,base,z,s,s,s,clay)
   for(const [y,r] of [[.058,.162],[.26,.205],[.276,.209],[.313,.233],[.348,.233]]){
      put(rim,0x9f5536,...anchor(0,y,0),r*s,r*s,r*s,clay,[Math.PI/2,0,0])
   }
   tube(0x3b261f,...anchor(0,.32,0),.2*s,.033*s,clay)
   for(let i=0;i<28;i++){
      const a=i*2.39996,b=.161*Math.sqrt(rng()),sn=rng()>.16
      lump(sn?0xf2f2fe:0x493026,...anchor(b*Math.cos(a),.338+.019*rng(),b*Math.sin(a)),.049*s,.028*s,.046*s,sn?scans.snow:clay)
   }
   // A few heavy snowy lobes break the otherwise clean rim of the planter.
   for(let i=0;i<29;i++){
      const a=i*2.4,dy=.019*rng()
      if(Math.cos(a*2.527)<-.28)continue
      oval(0xe8ecff,...anchor(.214*Math.cos(a),.359+dy*.6,.214*Math.sin(a)),
          .026*s,(.012+dy)*s,.053*s,scans.snow,[0,-a,0])
   }
   if(base===23)for(let i=0;i<41;i++){
      const a=i*2.4,r=.154+.087*rng()
      const H=.013+.051*rng()
      oval(0xe1e7ff,...anchor(r*Math.cos(a),.005,r*Math.sin(a)),.038*s,H*s,.069*s,scans.snow,[0,-a,0])
   }
   geranium(k,rng,x,base+.327*s,z,.218*s,s,base>23?41:119,base>23?6:14,red)
 }
 k.range(0)
}
