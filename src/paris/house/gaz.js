import {CircleGeometry,MeshStandardMaterial} from 'three'
import {texture} from '../materials.js'
import {half} from './workshop.js'
import {hue as h} from './palette.js'
import {valve,leverAngle} from '../cuisine/flames.js'

// A numbered vitreous enamel dial, knurled collar and a porcelain
// toggle with two pads. Its axis is the centre of the real mechanism.
export function gasDial(k){
 const {drum,orb,put,bar,edge,m}=k
 const plate=new CircleGeometry(.065,48)
 const enamel=new MeshStandardMaterial({roughness:.244,metalness:.184,
    map:texture(512,512,c=>{
       c.translate(256,256)
       const g=c.createRadialGradient(0,0,27,0,0,243)
       g.addColorStop(0,'#17131c');g.addColorStop(.62,'#242331');g.addColorStop(.95,'#181522');g.addColorStop(1,'#18131b')
       c.fillStyle=g;c.fillRect(-256,-256,512,512)
       c.strokeStyle='#ebb960';c.lineWidth=3
       for(const r of [138,241,248]){
          c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.stroke()
       }
       c.textAlign='center';c.textBaseline='middle'
       c.font='bold 52px Georgia'
       for(let i=0;i<=12;i++){
          c.save();c.rotate(-leverAngle(i/4))
          c.fillStyle=i>10?'#ffb279':'#ffdd9c'
          c.fillRect(i%4?-2:-4,i%4?-231:-171,i%4?4:8,i%4?18:29)
          if(!(i%4))c.fillText(i/4,0,-202)
          c.restore()
       }
       c.fillStyle='#f7c987'
       c.font='italic 41px Georgia';c.fillText('Gaz',0,187)
    })
 })
 return site=>{
    const {x,y,z,v,key}=site,orient=[v*half,0,0]
    const at=t=>z+v*t
    drum(h.coal,x,y,at(.031),.074,.037,m.coal,orient)
    drum(h.brass,x,y,at(.058),.068,.029,m.gold,orient)
    put(plate,0xffffff,x,y,at(.0733),1,1,1,enamel,[0,v===1?0:Math.PI,0])
    drum(0xd69448,x,y,at(.077),.034,.011,m.gold,orient)
    drum(0xfae2b9,x,y,at(.084),.032,.006,m.china,orient)
    for(const side of [-1,1]){
       drum(0xedb765,x+.053*side,y,at(.074),.0046,.0023,m.gold,orient)
       edge(0x714022,x+.053*side,y,at(.0752),.006,.0009,.0008,m.coal,[0,0,.261-.722*side])
    }
    k.assembly(key,()=>{
       drum(0xe2a356,x,y,at(.098),.023,.027,m.gold,orient)
       drum(0x963928,x,y,at(.111),.019,.008,m.enamel,orient)
       edge(0xf8ba68,x,y+.028,at(.091),.0067,.027,.005,m.gold)
       orb(0xf9c078,x,y+.042,at(.091),.004,.004,.0026,m.gold)
       drum(0xeac889,x,y,at(.119),.013,.017,m.gold,orient)
       const end=valve.bar
       bar(0xe7ad62,[x-end,y,at(valve.z)],[x+end,y,at(valve.z)],.0075,m.gold)
       for(const side of [-1,1]){
          const X=x+side*end
          drum(0xb16f3a,x+side*(end-.012),y,at(valve.z),.0097,.005,m.gold,[0,0,half])
          orb(0xfff4db,X,y,at(valve.z),valve.r,valve.r,valve.r,m.china)
       }
       drum(0x693124,x,y,at(.135),.0092,.004,m.enamel,orient)
       orb(0xffcf6d,x,y,at(.137),.0045,.0045,.002,m.gold)
    })
 }
}

