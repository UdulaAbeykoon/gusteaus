import * as T from 'three'
import {flavourRack,local} from './drawerUse.js'
import {lathe,tau,half,grid} from '../house/workshop.js'
import {ease,clamp} from '../../run.js'
const {max,min,cos,sin,sqrt,abs,exp,PI}=Math
const stamp=new WeakMap(),paper=0xffebc4,gold=0xf4c56a
const twist=new T.Matrix4(),delta=new T.Matrix4(),axis=new T.Vector3(),start=new T.Matrix4(),update=new T.Matrix4()

// A label sits on a porcelain medallion, inset into a coloured lid.
// Draw it at print resolution. One small sheet covers all eight jars.
function labels(m){
 if(stamp.has(m))return stamp.get(m)
 const canvas=document.createElement('canvas'),w=384
 canvas.width=w*4;canvas.height=w*2
 const g=canvas.getContext('2d')
 g.fillStyle='#ffeecf';g.fillRect(0,0,canvas.width,canvas.height)
 g.textBaseline='middle';g.textAlign='center'
 const shapes=[]
 for(const {i,lid,color} of flavourRack){
    const x=i%4,y=Math.floor(i/4)
    g.save()
    g.translate((x+.5)*w,(y+.5)*w)
    const ink='#'+color.toString(16).padStart(6,'0')
    for(const [r,thick,tint] of [[179,5,ink],[172,1,ink],[163,2,'#d7ac5b']]){
       g.beginPath();g.strokeStyle=tint;g.lineWidth=thick
       g.arc(0,0,r,0,tau);g.stroke()
    }
    g.fillStyle=ink;g.strokeStyle=ink
    g.lineWidth=3.2
    g.beginPath();g.arc(0,-74,27,0,tau);g.stroke()
    g.font='italic bold 41px Georgia, serif'
    g.fillText('G',0,-75)
    for(const s of [-1,1]){
       g.beginPath();g.moveTo(s*49,-67);g.bezierCurveTo(s*73,-45,s*118,-77,s*91,-88);g.stroke()
       g.beginPath();g.moveTo(19*s,74);g.lineTo(88*s,74);g.stroke()
       for(let j=0;j<3;j++){
          g.beginPath();g.ellipse((95+j*7)*s,74-j*3,3,6,.62*s,0,tau);g.fill()
       }
    }
    g.fillStyle='#3b1a11'
    g.font='italic bold 72px Georgia, serif'
    g.fillText(lid,0,17,291)
    g.font='bold 28px Georgia, serif'
    g.fillText('PARIS',0,111)
    g.fillStyle=ink;g.rotate(PI*.25);g.fillRect(44,44,15,15)
    g.restore()
    const shape=new T.CircleGeometry(1,49).rotateX(-half)
    const uv=shape.attributes.uv
    for(let j=0;j<uv.count;j++){
       uv.setXY(j,(x+.014+.972*uv.getX(j))/4,(1-y+.014+.972*uv.getY(j))/2)
    }
    shapes.push(shape)
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const print=m.light(new T.MeshStandardMaterial({map,roughness:.431}),'actor')
 const result={shapes,print}
 stamp.set(m,result)
 return result
}

function seeds(k,jar){
 const {lump,oval,bar,pillow,m,orb}=k
 const {i,x,z,dust}=jar
 for(let j=0;j<74;j++){
    const a=2.399963*j+i,r=.039*sqrt(j/74),u=x+r*cos(a),v=z+r*sin(a)
    const y=.023+.005*(1-j/74)+.00081*sin(j*1.73)
    const col=j%5===2?jar.color:dust
    if(i===0)bar(j%4===1?0xff9524:0xaa2105,[u,y,v],[u+.009*cos(3*a),y+.003,v+.011*sin(3*a)],.00054,m.flat)
    else if(i===1)lump(j%4===2?0x915b34:j%5===0?0xcaa571:0x3e291d,u,y,v,.00384,.00394,.00411,m.flat,[j,a,j*3.11])
    else if(i===2)oval(j%2?0x507b21:0x8a9d36,u,y,v,.00242,.000673,.0071,m.flat,[.33*sin(a),a,.444])
    else if(i===4&&j<4)bar(j%2?0x9f471d:0xd3884c,[x-.028,.026,z-.018+.011*j],[x+.028,.031,z-.012+.011*j],.00561,m.flat)
    else if(i===3&&j<7)bar(j%2?0x3b130b:0x57281a,[x-.026,.026,z-.014+.0049*j],[x+.022,.029,z-.009+.0049*j],.00251,m.flat)
    else if(i===6&&j<40){
       const s=j%8,cluster=Math.floor(j/8),b=s*PI/4+.181*j
       const X=x+.023*cos(cluster*2.51),Z=z+.023*sin(cluster*2.51),Y=.028+.0009*cluster
       const X1=X+.0074*sin(b),Z1=Z+.0074*cos(b)
       oval(0xab5626,X1,Y,Z1,.003,.0024,.00817,m.flat,[.027,b,.25])
       oval(0x673017,X1,Y+.0017,Z1,.0017,.0011,.0046,m.cherry,[.027,b,.25])
    }else if(i===7&&j<5){
       const X=x+.023*cos(j*2.51),Z=z+.023*sin(j*2.51)
       orb(0x996537,X,.026,Z,.009,.009,.013,m.flat,[.09,j*1.21,0])
    }else lump(col,u,y,v,.0021,.00087,.00193,m.flat,[0,a,0])
 }
}

function moveParts(parts,X,Y,Z,nx,nz,angle){
 const a=X-nx*.048,b=Z-nz*.048
 axis.set(-nz,0,nx)
 twist.makeRotationAxis(axis,angle)
 delta.makeTranslation(a,Y,b).multiply(twist).multiply(start.makeTranslation(-a,-Y,-b))
 for(const part of parts){
    update.multiplyMatrices(delta,part.start)
    part.mesh.setMatrixAt(part.id,update)
    part.mesh.instanceMatrix.needsUpdate=true
 }
}


export function spiceDrawer(k){
 const {m,shade,ring,bowl,drum,put,collect}=k
 const {shapes,print}=labels(m)
 const body=lathe([[0,-.057],[.043,-.057],[.048,-.054],[.051,-.032],[.052,.018],
     [.05,.036],[.048,.042],[.044,.042],[.042,.038],[.043,.019],[.037,-.043],[0,-.044]],44)
 const lids=[]
 for(const jar of flavourRack){
    const {x,z,i,color,dust}=jar
    put(body,0xffedd0,x,0,z,1,1,1,m.china)
    ring(color,x,.013,z,.052,.052,m.china)
    ring(gold,x,.019,z,.052,.052,m.gold,undefined,0)
    ring(gold,x,.041,z,.047,.047,m.gold,undefined,0)
    drum(dust,x,.015,z,.042,.018,m.flat)
    seeds(k,jar)
    shade(x,-.061,z,.159)
    const pieces=[]
    collect(pieces,()=>{
       bowl(color,x,.048,z,.055,.014,m.china)
       ring(gold,x,.05,z,.054,.054,m.gold,undefined,0)
       ring(gold,x,.054,z,.045,.045,m.gold,undefined,0)
       put(shapes[i],0xffffff,x,.05576,z,.041,.041,.041,print)
       drum(0xe6aa67,x,.041,z,.041,.005,m.cherry)
    })
    lids.push(pieces)
 }
 let active
 return (s,c)=>{
    if(active&&(!c||c.jar!==active.jar)){
       const {x,z,i}=active.jar
       moveParts(lids[i],x,.041,z,1,0,0)
       active=null
    }
    if(!c)return
    const {jar,t}=c,{i,x,z}=jar
    active=c
    const point=local(s,c.origin)
    const u=point.x-x,v=point.z-z
    const d=Math.hypot(u,v)||1
    const f=ease(.026,.282,t)*(1-ease(.627,1.022,t))
    const open=f*(1.621+.137*sin(27*t)*exp(-max(0,t-.25)*9))
    moveParts(lids[i],x,.041,z,u/d,v/d,open)
 }
}


import {flex,lever} from './spoon.js'
export function silverSpring(k){
 const {m,edge,orb,bar,ring,collect,put}=k
 const {z:heel,y,arm}=lever
 // Beneath the bowl a velvet-lined hollow allows the lever to flex.
 edge(0x83411e,0,-.041,-.213,.167,.047,.301,m.wood)
 edge(0x225246,0,-.017,-.212,.161,.006,.296,m.velvet)
 for(const s of [-1,1]){
    edge(0xc88744,.076*s,.004,-.211,.009,.049,.304,m.cherry)
    edge(gold,.076*s,.029,-.211,.009,.002,.299,m.gold)
    edge(0x764031,.03*s,.019,heel,.017,.063,.048,m.cherry)
    orb(gold,.03*s,y,heel,.013,.013,.013,m.gold)
 }
 bar(0xeeb863,[-.044,y,heel],[.044,y,heel],.008,m.gold)
 const leverParts=[]
 collect(leverParts,()=>{
    const shell=lathe([[0,-.0031],[.021,-.0024],[.039,-.0001],[.054,.006],
       [.06,.013],[.0617,.019],[.06,.021],[.0589,.019],[.056,.013],
       [.051,.009],[.036,.003],[.016,.0006],[0,0]],52)
    put(shell,0xffecc6,0,y,heel+arm,1,1,1.149,m.inox)
    ring(gold,0,y+.0196,heel+arm,.06,.069,m.gold,undefined,0)
    ring(0xf7bd5f,0,y+.0031,heel+arm,.032,.0368,m.gold,undefined,0)
    edge(0xe9ccac,0,y+.006,heel+.045,.028,.009,.163,m.inox,[-.087,0,0])
    for(const s of [-1,1]){
       bar(gold,[s*.011,y+.008,heel-.026],[s*.011,y+.021,heel+.124],.00147,m.gold)
       orb(0xecba76,s*.013,y+.014,heel+.112,.004,.006,.016,m.gold,[-.112,s*.327,0])
    }
    orb(0xe4d1b6,0,y+.007,heel-.021,.02,.007,.029,m.inox)
    orb(gold,0,y+.014,heel-.021,.012,.002,.021,m.gold)
    for(let i=0;i<9;i++){
       const a=i*tau/9
       orb(0xd2a047,.027*cos(a),y+.0026,heel+arm+.029*sin(a),.0016,.00058,.0016,m.gold)
    }
 })
 let last=0
 return (s,c,q,t)=>{
    const f=flex(t-q.pull)
    if(abs(f-last)<.000013)return
    last=f
    twist.makeRotationX(f)
    delta.makeTranslation(0,y,heel).multiply(twist).multiply(start.makeTranslation(0,-y,-heel))
    for(const p of leverParts){
       update.multiplyMatrices(delta,p.start)
       p.mesh.setMatrixAt(p.id,update)
       p.mesh.instanceMatrix.needsUpdate=true
    }
 }
}


// Warp a folded tea towel over a small sleeper. The rolled edges turn
// down onto the stack. The front hem gathers behind the ears.
export function linenDrawer(k){
 const {group,m}=k
 const material=m.linen.clone()
 material.vertexColors=true
 material.bumpScale=.00064
 m.light(material)
 const roll=x=>{
    const n=clamp((abs(x)-.896)/.104)
    return Math.sign(x)*(min(.896,abs(x))+.101*sin(n*2.114))
 }
 const piles=[-1,1].map(side=>{
    const tint=new T.Color(side>0?0xb42d22:0x275564),milk=new T.Color(0xfff3dc)
    const colors=[],pts=[]
    const g=grid(76,53,(u,v)=>{
       const a=u*2-1,b=1-v*2,X=roll(a),Z=roll(b)
       const hem=clamp((max(abs(a),abs(b))-.894)/.106)
       const x=X*.113+.0012*sin(4*Z)
       const y=.061-.021*(1-cos(1.51*hem))+.0011*cos(X*6.62+Z*3.1)+.00078*sin(10*Z-3*X)
       const z=Z*.12+.0018*sin(3*X+.721)
       const stripe=abs(X-.577)<.031||abs(X-.677)<.014||abs(X+.716)<.019
       const col=(stripe?tint:milk).clone()
       if(abs(b-.855)<.022&&Math.floor(u*53)%2===0)col.multiplyScalar(.71)
       col.multiplyScalar((.968+.043*cos(41*X)*sin(51*Z))*(1-.341*hem))
       colors.push(col.r,col.g,col.b)
       const wide=exp(-2.591*X**2)
       const ripple=.0031*sin(17*X-3*Z)+.0027*sin(5*Z+12*X-.41)
       const edge=ease(.23,1,Z)
       const center=exp(-1.816*X**2-1.13*(Z+.321)**2)
       pts.push({x,y,z,X,Z,center,wide,edge,ripple})
       return [x,y,z]
    })
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const mesh=new T.Mesh(g,material)
    mesh.position.set(.127*side,0,-.211)
    mesh.frustumCulled=false
    group.add(mesh)
    const shade=new T.Mesh(new T.PlaneGeometry(.218,.172),m.soft.clone())
    shade.material.opacity=0
    shade.material.color.setHex(0x381516)
    shade.visible=false
    shade.position.set(.122*side,.0463,-.171)
    shade.rotation.x=-half
    group.add(shade)
    let flat=true
    return (c,t)=>{
       const f=c?.side===side?c.fold:0
       if(!f&&flat)return
       shade.visible=!!f
       shade.material.opacity=(.653-.347*(c?.peek||0))*f
       const breathe=.00275*cos(2.478*t)
       const puff=f*(1-f)*4,head=c?.peek||0
       const pos=g.attributes.position
       for(let i=0;i<pts.length;i++){
          const {x,y,z,X,Z,center,wide,edge,ripple}=pts[i]
          // Draw the corners in and turn up the front edge.
          const gather=X*(.022*wide+.0056*edge)*f
          const rise=f*((.104-breathe)*center+(.022+.008*(1-Z))*wide+.003*edge+ripple+(.008+.012*head)*wide*edge)
          const lift=puff*(.012+.095*wide+.025*Z)
          const slide=f*wide*(.027+.073*edge+.015*head*edge)+.067*puff*(.469+.531*edge)
          pos.setXYZ(i,x-gather,y+rise+lift,z-slide+f*.013*wide*(1-edge))
       }
       pos.needsUpdate=true
       g.computeVertexNormals()
       flat=!f
    }
 })
 return (s,c,q,t)=>{
    for(const arrange of piles)arrange(c?.type==='nap'?c:null,t)
 }
}

