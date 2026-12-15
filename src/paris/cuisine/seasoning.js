import {millRadius} from './mill.js'
import {Vec3} from 'cannon-es'
import {base} from '../house/layout.js'
import {notify} from './attention.js'
import {mix,ease,clamp} from '../../run.js'
const {sin,cos,min,max,hypot,abs,floor,sqrt,PI,atan2}=Math
const gravity=9.81
const up=new Vec3(0,1,0)
const wrap=a=>atan2(sin(a),cos(a))
const noise=i=>{const n=sin(i*73.417+134.817)*8176.453;return n-floor(n)}
const cell=(x,y,z)=>floor(21*x)+floor(24*y)*1024+floor(z*21)*65536
const settling=.09
// Mills discharge through the burr at their foot. Salt pours through the
// perforated cap at the opposite end. Record each spill once per service.
export function loosen(d,r,item,t){
 if(item.spec.kind!=='pepper'||item.season)return
 const u=item.body.quaternion.vmult(up)
 if(u.y>.217)return
 const salt=!!item.spec.args[4],kind=salt?'salt':'pepper'
 const count=salt?504:411
 const s=item.season={salt,kind,item,grains:[],t,start:t,span:salt?.603:.476,count,
    sites:[],load:0,pass:0,version:0}
 d.seasoning.push(s)
 d.shaking.add(s)
 r.emit('grain',kind)
 notify(r,'rattle',{x:item.b.x,y:item.b.y0,z:item.b.z},.633)
}
function release(d,s,t){
 const {item,salt,count}=s
 const {body,spec}=item
 const age=clamp((t-s.start)/s.span)
 const u=body.quaternion.vmult(up)
 const next=floor(count*(1-(1-age)**1.843)+.0001)
 if(next<=s.grains.length)return
 const y=spec.y+(salt?spec.args[3]+.005:-.0013)
 const jet=d.transform(item,spec.x,y,spec.z)
 const velocity=body.getVelocityAtWorldPoint(jet,new Vec3())
 velocity.scale(min(.573,.47/max(.03,velocity.length())),velocity)
 const direction=salt?1:-1
 const a=atan2(u.x*direction,u.z*direction)
 while(s.grains.length<next){
    const n=s.grains.length,seed=n*19.37+spec.z*3.44,coarse=noise(seed+1)
    const rad=(salt?.00081:.00069)+(salt?.00148:.00191)*coarse**1.391
    const phase=a+(noise(seed+6)-.5)*(.317+1.17*noise(seed+9)**2)
    const edge=(noise(seed+3)-.5)*(salt?.017:.031)
    const power=(.164+.519*noise(seed+4)**2)*(.951-.551*age)
    const x=jet.x+cos(a)*edge,y=max(.002,jet.y+(.5-noise(seed+8))*.009),z=jet.z-sin(a)*edge
    const vx=velocity.x+sin(phase)*power,vz=velocity.z+cos(phase)*power
    const vy=velocity.y+.461*noise(seed+7)-.161+u.y*direction*power
    const spin=noise(seed+2)*PI*2
    s.grains.push({x,y,z,vx,vy,vz,rad,spin,turn:spin,seed,at:t,active:true,rest:-1,
        tint:noise(seed+5),spring:.164+.32*coarse,level:d.below(x,y,z,item)})
 }
}
// Dense parts of the scatter can be tasted or blown away. Keep a separate
// hit area on each shelf, and give up the prompt when the last grains fly.
function sites(s){
 const tiles=new Map()
 for(const p of s.grains){
    if(p.active||p.taken)continue
    const id=cell(p.x,p.level,p.z)
    let q=tiles.get(id)
    if(!q){q={x:0,y:p.level,z:0,n:0};tiles.set(id,q)}
    q.x+=p.x;q.z+=p.z;q.n++
 }
 s.sites=[]
 for(const q of [...tiles.values()].sort((a,b)=>b.n-a.n)){
    if(q.n<6||s.sites.length>=8)break
    const x=q.x/q.n,z=q.z/q.n,y=q.y
    if(!s.sites.some(p=>abs(p.y-y)<.011&&hypot(p.x-x,p.z-z)<.068))
       s.sites.push({x,y,z,n:q.n})
 }
}
// Keep the flight of each speck outside the turned body. A gust often
// points straight back at the base, so test its flat end independently.
const point=new Vec3(),normal=new Vec3()
export function deflect(p,mill){
 const {spec,origin,body}=mill
 if(!body)return
 const {position:b}=body
 const H=spec.args[3],limit=H*.641
 if(abs(p.x-b.x)>limit||abs(p.z-b.z)>limit||abs(p.y-b.y)>limit)return
 point.set(p.x,p.y,p.z)
 body.pointToLocalFrame(point,point)
 const y=point.y+origin.y-spec.y
 const bottom=y+p.rad+.00161,top=H-y+p.rad+.003
 if(min(bottom,top)<=0)return
 const rho=max(.000001,hypot(point.x,point.z))
 const h=clamp(y,.00001,H-.0001)
 const radius=max(millRadius(H,h),h>H-.003?.011:0)
 const wall=radius+p.rad-rho
 if(wall<=0)return
 let depth
 if(bottom<wall){normal.set(0,-1,0);depth=bottom}
 else if(top<wall){normal.set(0,1,0);depth=top}
 else{
    const slope=h>H-.003?0:clamp((millRadius(H,h+.00032)-millRadius(H,h-.00032))/.00064,-1.04,1.04)
    normal.set(point.x/rho,-slope,point.z/rho)
    normal.normalize()
    depth=wall*(1-.391*abs(slope))
 }
 body.vectorToWorldFrame(normal,normal)
 const {x,y:v,z}=normal
 p.x+=x*depth;p.y+=v*depth;p.z+=z*depth
 const speed=p.vx*x+p.vy*v+p.vz*z
 if(speed<0){
    const k=.659+p.spring
    p.vx=.659*p.vx-x*speed*k;p.vy=.659*p.vy-v*speed*k;p.vz=.659*p.vz-z*speed*k
 }
 return true
}
export function sprinkle(d,t,dt){
 for(const s of d.shaking){
    if(s.grains.length<s.count)release(d,s,t)
    let rolling=0
    for(const p of s.grains){
       if(!p.active)continue
       if(p.at>t){rolling++;continue}
       p.x+=p.vx*dt;p.z+=p.vz*dt
       p.y+=dt*(p.vy-.5*gravity*dt);p.vy-=dt*gravity
       p.turn+=dt*(13+15*p.spin)
       if(s.pass||t-p.at>.016)for(const mill of d.mills)deflect(p,mill)
       p.level=d.below(p.x,p.y-.001+max(0,-p.vy*dt)+p.rad,p.z,s.item)
       const hit=p.level+p.rad*.686
       if(p.y<=hit&&p.vy<=0){
          p.y=hit
          const impact=-p.vy*p.spring
          p.vx*=.384;p.vz*=.384
          p.vy=impact
          if(impact<settling||t-p.at>1.5){
             p.rest=t;p.active=false;p.vx=p.vy=p.vz=0
             continue
          }
       }
       rolling++
    }
    s.t=t;s.version++
    if(!rolling&&s.grains.length===s.count){
       sites(s)
       d.shaking.delete(s)
       s.load=s.grains.reduce((a,p)=>a+!p.taken,0)
    }
 }
}
export function pinch(s,site){
 const {x,y,z}=site
 let taken=0
 for(const p of s.grains){
    if(p.active||p.taken||abs(p.level-y)>.009||hypot(p.x-x,p.z-z)>.026)continue
    p.taken=true
    if(++taken===19)break
 }
 if(taken){s.load-=taken;s.version++;sites(s)}
 return taken
}

export function scatter(r,c){
 const d=r.interaction.dynamics
 const {season:s,x,y,z}=c
 const a=r.facing,dx=sin(a),dz=-cos(a),t=r.clock
 const pepper=!s.salt
 let moved=0
 for(const p of s.grains){
    if(p.active||p.taken||abs(p.level-y)>.014)continue
    const l=p.x-x,h=p.z-z
    const along=l*dx+h*dz,across=l*dz-h*dx
    const radial=hypot(across,along*.787)
    const power=(1-ease(.037,.157,radial))*(pepper?1.07:.862)
    if(power<.094)continue
    const noiseAt=p.seed+s.pass*8.324
    const heading=a-.697*clamp(across/.07,-1,1)+.928*(noise(noiseAt+8)-.5)
    const speed=(.431+.871*noise(noiseAt+14))*power/sqrt(.4+334*p.rad)
    p.vx=sin(heading)*speed;p.vz=-cos(heading)*speed
    p.vy=(.296+1.07*noise(noiseAt+5))*power
    p.active=true;p.at=t+.067*clamp((.093+along)/.223)+.041*noise(noiseAt+4)
    p.rest=-1;moved++
 }
 if(moved){
    d.shaking.add(s)
    s.pass++;s.sites=[]
    r.emit('grain',s.kind)
 }
 return moved
}
export function offerSeasoning(r,consider){
 const {pos,interaction:h}=r
 for(const season of h.dynamics.seasoning){
    for(const site of season.sites){
       const {x,y,z,n}=site,d=hypot(pos.x-x,pos.z-z)
       if(abs(pos.y-base-y)>.041||d>.235)continue
       const {salt,item}=season
       const key=item.spec.key+'@grains'
       const label=salt?'Blow the salt':'Sniff the pepper'
       const v={type:'puff',label,key,season,site,x,y,z,button:salt?'Blow':'Sneeze'}
       // A mill can roll away, leaving the crumbs under the paws.
       consider(v,d-.139-min(.076,n*.00134))
    }
 }
}
export function beginPuff(r,c){
 c.travel=true
 c.pepper=!c.season.salt
 c.exhale=c.pepper?1.197:.891
 c.aim=0
 r.speed=r.pace=r.moving=r.turn=r.noseTurn=r.savour=r.inhale=0
 r.vel.x=r.vel.y=r.vel.z=r.manual=0
 r.emit('whiff',c.pepper)
}
export function puffStep(r,c,input,dt){
 const {t,pepper,angle,exhale}=c
 const {x=0,z=0}=input
 if(!r.ground||r.jumpBuffer||t>=c.duration||abs(z)>.381||c.done&&abs(x)>.61&&t>exhale+.237){
    r.interaction.interrupt()
    return false
 }
 const active=ease(.023,.241,t)*(1-ease(c.duration-.343,c.duration,t))
 const reach=ease(.086,.43,t)*(1-ease(.529,.773,t))
 const rear=ease(.471,.778,t)*(1-ease(exhale-.062,exhale+.059,t))
 const push=ease(exhale-.068,exhale+.062,t)*(1-ease(exhale+.079,exhale+.391,t))
 if(!c.done)c.aim=mix(c.aim,clamp(x,-1,1),1-Math.exp(-dt*11))
 r.facing=c.facing+wrap(angle-c.facing)*ease(0,.294,t)+c.aim*.853*ease(.279,.81,t)
 r.stand=mix(r.stand,1,active)
 r.bend=.918*reach+push*(pepper?.926:.688)
 r.savour=reach*.498
 r.inhale=rear*.771
 r.surprise=push*.619
 c.react={pepper,rear,push,reach,jolt:pepper?rear*sin(38*t):0}
 if(t>=exhale&&!c.done){
    c.done=true
    scatter(r,c)
    if(pepper){r.emit('sneeze');notify(r,'rattle',{...r.pos},.82)}
    else r.emit('gust')
 }
 return true
}
