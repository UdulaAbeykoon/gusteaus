import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {onJoint} from './spectacles.js'
import {grid} from './grid.js'
import {lathe} from './turning.js'
import {cloche} from './porteur.js'
import {crown} from './salver.js'
const {sin,cos,PI}=Math,tau=2*PI
const ring=(h,r,b,n=80)=>new T.TorusGeometry(r,b,7,n).rotateX(PI/2).translate(0,h,0)
function join(parent,mat,...parts){
 const mesh=new T.Mesh(parts.length===1?parts[0]:mergeGeometries(parts),mat)
 mesh.castShadow=mesh.receiveShadow=true
 parent.add(mesh);return mesh
}
export function velvetBow(rig,m){
 const lapel=onJoint(rig,'Spine')
 const silk=m.light(new T.MeshStandardMaterial({color:0x211820,roughness:.493,side:T.DoubleSide}))
 const folds=[new T.SphereGeometry(1,20,13).scale(.014,.013,.012).translate(0,1.459,.092)]
 for(const s of [-1,1]){
    folds.push(grid(31,16,(u,v)=>{
       const a=s*tau*u,w=.009+.021*v**.78
       const gather=.29*cos(a*5+.761*v)*(1-v)
       return [s*(.008+.057*v*(1-.119*sin(2*a)**2)),1.459+(1+gather)*w*cos(a)+.003*s*v,
         .088+(.007+w*.216)*sin(a)-.006*v+.004*cos(a*4.27)*v]
    }))
    folds.push(new T.SphereGeometry(1,22,12).scale(.0091,.026,.013).translate(.058*s,1.459,.082))
 }
 join(lapel,silk,...folds)
}
function cake(parent,m,mat){
 const glaze=m.light(new T.MeshStandardMaterial({color:0x861127,roughness:.206,envMapIntensity:1.74}))
 const red=m.light(new T.MeshStandardMaterial({color:0xe42133,roughness:.416}))
 const biscuit=m.light(new T.MeshStandardMaterial({color:0x5b291a,roughness:.814}))
 const chocolate=m.light(new T.MeshStandardMaterial({color:0x3b1811,roughness:.323,side:T.DoubleSide}))
 const coulis=[],fruit=[],tuile=[],first=[]
 const globe=lathe([[0,.021],[.047,.021],[.05,.027],[.05,.033],[.046,.049],[.038,.06],[.03,.065],[.019,.069],[0,.07]],56)
 join(parent,biscuit,lathe([[0,.016],[.051,.016],[.051,.024],[0,.025]],48))
 for(let j=0;j<18;j++){
    const a=j*2.4,h=.019+.0008*(j%3),r=.064+j*.0017,s=.0084-.00041*j
    coulis.push(new T.SphereGeometry(s,13,7).scale(1,.211,1).translate(cos(a)*r,h,sin(a)*r))
 }
 for(let j=0;j<3;j++){
    const angle=tau*j/3
    for(let n=0;n<46;n++){
       const a=n*2.39996,h=1-n/31,r=.0074*Math.sqrt(1-h*h)
       const bead=new T.SphereGeometry(.00239,8,5).scale(1,1.07,1)
       if(!j)first.push(bead.translate(cos(a)*r,.009*h,sin(a)*r))
       else fruit.push(bead.translate(.011*cos(angle)+cos(a)*r,.0726+.009*h,.011*sin(angle)+sin(a)*r))
    }
    const flake=grid(22,4,(u,v)=>{
       const a=angle-.671+u*2.47
       return [.032*cos(a),.062+.0348*u+v*(.012-.008*u),.032*sin(a)]
    })
    tuile.push(flake)
 }
 join(parent,glaze,globe,...coulis)
 join(parent,red,...fruit);join(parent,chocolate,...tuile)
 join(parent,mat,ring(.026,.157,.00069),ring(.03,.166,.00103),ring(.018,.103,.00051))
 const berry=join(parent,red,...first)
 berry.position.set(.011,.0726,0)
 return berry
}
function service(m,root){
 const tray=new T.Group(),lid=new T.Group(),pastry=new T.Group()
 tray.name='Plateau';lid.name='Cloche';pastry.name='Entremets'
 root.add(tray,lid);tray.add(pastry)
 const bright=m.light(new T.MeshStandardMaterial({color:0xefefff,roughness:.172,metalness:.884,envMapIntensity:1.654}))
 const gold=m.light(new T.MeshStandardMaterial({color:0xeab768,roughness:.254,metalness:.787,envMapIntensity:1.26}))
 const white=m.light(new T.MeshStandardMaterial({color:0xfff4db,roughness:.261}))
 const base=lathe([[0,0],[.129,0],[.144,.001],[.16,.009],[.177,.013],[.183,.018],[.186,.024],[.185,.026],[.181,.025],[.177,.019],[.154,.01],[.139,.006],[0,.006]],84)
 join(tray,bright,base)
 const porcelain=lathe([[0,.009],[.088,.009],[.091,.006],[.095,.006],[.097,.008],[.129,.011],[.161,.022],[.168,.028],[.168,.03],[.165,.03],[.149,.025],[.139,.023],[.103,.018],[.084,.017],[0,.017]],92)
 join(tray,white,porcelain)
 join(tray,gold,ring(.025,.184,.0023),ring(.016,.179,.001),ring(.003,.139,.0011))
 const berry=cake(pastry,m,gold)
 const r=cloche.cover
 const profile=[[r-.008,.023],[r,.024],...crown.slice().reverse()]
 const inside=profile.slice(3).reverse().map(([a,b])=>[Math.max(0,a-.0026),b-.002])
 const metal=lathe([...profile,...inside,[r-.008,.023]],94)
 join(lid,bright,metal)
 const H=cloche.handle
 const arch=[ring(.03,.146,.0024),ring(.039,.141,.0018),ring(.157,.063,.0019),ring(.159,.029,.0021)]
 const rail=new T.CylinderGeometry(cloche.radius,cloche.radius,.132,18).rotateZ(PI/2).translate(0,H,0)
 arch.push(rail)
 for(const s of [-1,1]){
    arch.push(new T.SphereGeometry(.0077,14,10).translate(.066*s,H,0))
    arch.push(lathe([[.014,.152],[.014,.158],[.008,.16],[.005,.169],[.0048,.199],[.007,.205],[0,.205]],24).clone().translate(.066*s,0,0))
 }
 join(lid,gold,...arch)
 return {lid,tray,pastry,berry}
}
export function grounding(root,m){
 const sheet=new T.PlaneGeometry(1,1).rotateX(-PI/2),pair=[]
 const shade=(w,d,alpha)=>{
    const mat=m.soft.clone()
    mat.opacity=alpha;mat.color.setHex(0x210c14);mat.depthWrite=false
    const o=new T.Mesh(sheet,mat)
    o.scale.set(w,1,d);o.renderOrder=3
    root.add(o);return o
 }
 const base=shade(.946,.978,.534)
 base.position.set(0,.0014,.027)
 for(let i=0;i<2;i++)pair.push([shade(.201,.482,.93),shade(.291,.616,.716)])
 return p=>{
   for(let i=0;i<2;i++){
      const f=p.feet[i]
      for(const [k,o] of pair[i].entries()){
         const distance=.064-.059*f.pitch
         o.rotation.y=f.angle
         o.position.set(f.u+sin(f.angle)*distance,.0016+k*.0001,f.w+cos(f.angle)*distance)
         o.material.opacity=(k?.691:.992)*(1-.746*f.air)
      }
   }
 }
}
export function liveried(w,m){
 const {rig,root}=w
 const set=service(m,root),shade=grounding(root,m)
 velvetBow(rig,m)
 function update(p,actions){
    set.berry.visible=!actions?.recent.has('entremets')
    set.tray.position.copy(p.tray)
    set.lid.position.copy(p.cover);set.lid.quaternion.copy(p.tilt)
    set.pastry.visible=p.lid>.012
    shade(p)
 }
 return {...set,update}
}
