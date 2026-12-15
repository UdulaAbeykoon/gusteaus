import * as T from 'three'
import {texture} from '../materials.js'
import {half,tau} from './workshop.js'
import {hue as h} from './palette.js'

// The server can see the time through the open doors from the hot pass.
// The dial is fired enamel. Separate blades keep their own glints and shadows.
function enamel(){
 return texture(1024,1024,c=>{
    c.scale(2,2);c.translate(256,256)
    const tint=c.createRadialGradient(-24,-29,44,0,0,256)
    tint.addColorStop(0,'#fff7e3');tint.addColorStop(.77,'#f9ebcc')
    tint.addColorStop(.948,'#ebd4ae');tint.addColorStop(1,'#765333')
    c.fillStyle=tint;c.fillRect(-256,-256,512,512)
    const disk=(r,w,tone)=>{
       c.lineWidth=w;c.strokeStyle=tone;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
    }
    const ink='#351e21',walnut='#673b29',gold='#b98041'
    for(const r of [124,129,204,213,239,245,252])disk(r,r===245?4:r===204?2:1,r===213?walnut:gold)
    c.textAlign='center';c.textBaseline='middle'
    for(let n=0;n<60;n++){
       const fifth=n%5===0
       const a=n*tau/60
       c.save();c.rotate(a)
       c.fillStyle=ink
       c.fillRect(fifth?-3:-1,-236,fifth?6:2,fifth?20:11)
       if(fifth){
          c.fillStyle=gold;c.beginPath();c.arc(0,-210,3.5,0,tau);c.fill()
       }
       c.restore()
       if(fifth){
          c.font='bold 54px Georgia, serif';c.fillStyle=ink
          c.fillText(n===0?'12':String(n/5),166.5*Math.sin(a),-166.5*Math.cos(a)+1)
       }
    }
    c.fillStyle='#8b3331';c.font='italic bold 30px Georgia, serif';c.fillText('Gusteau’s',0,-59)
    c.font='14px Georgia, serif';c.fillStyle=walnut
    c.fillText('P A R I S',0,66)
    for(const s of [-1,1]){
       c.beginPath();c.moveTo(36*s,65);c.lineTo(78*s,65);c.strokeStyle=gold;c.stroke()
       c.beginPath();c.arc(s*83,65,2,0,tau);c.fill()
    }
    disk(25,1.5,gold)
 })
}
export function clockwork(seconds){
 const full=seconds+8*3600+10*60
 // A mechanical escapement makes a short, slightly damped step.
 const tick=full%1
 const jump=1-Math.cos(46*tick)*Math.exp(-22*tick)
 return [-tau*(full%43200)/43200,-tau*(full%3600)/3600,-tau*((Math.floor(full)%60)+jump)/60]
}
export function horloge(k,face){
 const {group,put,drum,ring,orb,m}=k
 const Y=3.896,X=face+.143
 const clock=m.light(new T.MeshStandardMaterial({map:enamel(),emissive:0x43260e,emissiveIntensity:.329,roughness:.51}))
 drum(h.old,face+.031,Y,0,.463,.161,m.gold,[0,0,-half])
 drum(h.iron,X-.018,Y,0,.451,.034,m.enamel,[0,0,-half])
 ring(h.or,X+.002,Y,0,.441,.441,m.gold,[0,half,0])
 ring(h.old,X+.013,Y,0,.423,.423,m.gold,[0,half,0],0)
 put(new T.CircleGeometry(.425,96),0xffffff,X,Y,0,1,1,1,clock,[0,half,0])
 const dial=new T.Group()
 dial.name='Horloge';dial.position.set(X,Y,0);dial.rotation.y=half;group.add(dial)
 const blued=m.light(new T.MeshStandardMaterial({color:0x221a29,roughness:.256,metalness:.641}))
 const red=m.light(new T.MeshStandardMaterial({color:0xa81813,roughness:.288,metalness:.266}))
 const needles=[]
 for(const [i,len] of [.216,.356,.382].entries()){
    const a=new T.Shape()
    if(i===2){
       a.moveTo(-.0026,len)
       a.lineTo(-.0032,-.087)
       a.absarc(0,-.106,.019,1.75,7.673,false)
       a.lineTo(.0026,len)
       const gap=new T.Path()
       gap.absarc(0,-.106,.01,0,tau,true)
       a.holes.push(gap)
    }else{
       const w=i?.012:.017
       a.moveTo(0,len)
       a.quadraticCurveTo(-w*.5,len*.865,-w,len*.78)
       a.bezierCurveTo(-w*2.7,len*.605,-w*.35,len*.41,-w*.38,len*.316)
       a.lineTo(-w*.65,.016);a.lineTo(-.007,-.046);a.lineTo(-w,-.059)
       a.quadraticCurveTo(0,-.097,w,-.059)
       a.lineTo(.007,-.046);a.lineTo(w*.65,.016);a.lineTo(w*.38,len*.316)
       a.bezierCurveTo(w*.35,len*.41,w*2.7,len*.605,w,len*.78)
       a.quadraticCurveTo(w*.5,len*.865,0,len)
    }
    a.closePath()
    const g=new T.ExtrudeGeometry(a,{depth:.0026,bevelThickness:.00069,bevelSize:.00072,bevelSegments:1,curveSegments:9})
    const o=new T.Mesh(g,i===2?red:blued)
    o.position.z=.006+i*.0055
    dial.add(o);needles.push(o)
 }
 drum(h.old,X+.013,Y,0,.02,.025,m.gold,[0,0,-half])
 orb(h.or,X+.025,Y,0,.006,.014,.014,m.gold)
 const set=t=>{
    const angles=clockwork(t)
    for(let j=0;j<needles.length;j++)needles[j].rotation.z=angles[j]
 }
 set(0)
 return set
}
