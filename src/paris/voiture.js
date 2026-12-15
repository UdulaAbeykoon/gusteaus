import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {grid} from './house/workshop.js'
import {texture} from './materials.js'
import {noise} from './drifts.js'
const PI=Math.PI,tau=2*PI
const signPow=(x,k)=>Math.sign(x)*Math.abs(x)**k
const point=([y,width,nose,boot,k],a)=>[
    width*signPow(Math.cos(a),k),y,(nose+boot+(nose-boot)*signPow(Math.sin(a),k))*.5]
function loft(rows,n=36){
 return grid(n,rows.length-1,(u,v)=>point(rows[Math.round(v*(rows.length-1))],tau*(1-u)))
}
function tube(points,r,n,sides=6,closed=false){
 return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed),n,r,sides,closed)
}
function merge(arr){
 return mergeGeometries(arr.map(g=>g.index?g.toNonIndexed():g))
}
function ring(row,r){
 return tube(Array.from({length:32},(_,i)=>point(row,i*tau/32)),r,44,5,true)
}
const ellipsoid=(x,y,z,a,b,c,detail=12)=>new T.SphereGeometry(1,detail,Math.ceil(detail*.6)).scale(a,b,c).translate(x,y,z)
const box=(x,y,z,a,b,c)=>new T.BoxGeometry(a,b,c).translate(x,y,z)
// An original post-war city car. Each horizontal body section is a rounded
// rectangle, lofted to form the windscreen, boot, canvas roof and bonnet.
export function automobiles(k,map,scans){
 const bottom=[
  [.209,.546,1.586,-1.534,.51],[.248,.681,1.647,-1.639,.532],
  [.381,.712,1.721,-1.721,.522],[.512,.726,1.716,-1.718,.526],
  [.68,.728,1.668,-1.697,.509],[.784,.719,1.619,-1.662,.502],
  [.857,.693,1.495,-1.537,.44],[.936,.676,.916,-1.406,.446],
  [.975,.652,.674,-1.298,.42]]
 const glazing=[bottom.at(-1),[1.246,.636,.518,-1.186,.487],[1.43,.573,.404,-1.021,.47],[1.465,.552,.346,-.97,.451]]
 const topper=[glazing.at(-1),[1.498,.571,.373,-.974,.436],[1.534,.549,.326,-.937,.41],[1.581,.451,.252,-.846,.486],[1.607,.289,.137,-.674,.782],[1.619,.002,-.231,-.267,.64]]
 const body=[loft(bottom),loft(topper)],chrome=[],rubber=[],head=[],frost=[],trim=[]
 const glass=loft(glazing)
 chrome.push(ring([.978,.658,.694,-1.309,.421],.014),ring([1.482,.581,.388,-.992,.456],.013))
 for(let s of [-1,1]){
   // Bumpers, lamps and the pillars between the two side windows.
   chrome.push(tube([[-.709,.399,s*1.417],[-.673,.375,s*1.618],[-.51,.378,s*1.74],[0,.381,s*1.772],[.51,.378,s*1.74],[.673,.375,s*1.618],[.709,.399,s*1.417]],.047,24,9))
   body.push(tube([[s*.573,.971,.566],[s*.579,1.173,.427],[s*.511,1.409,.318],[s*.513,1.484,.281]],.042,9))
   body.push(tube([[s*.645,.979,-.31],[s*.639,1.226,-.31],[s*.568,1.471,-.31]],.044,8))
   body.push(tube([[s*.561,.965,-1.16],[s*.584,1.139,-1.05],[s*.509,1.481,-.844]],.118,8))
   chrome.push(tube([[s*.718,.832,.656],[s*.714,.849,0],[s*.717,.837,-1.026]],.011,12))
   rubber.push(tube([[s*.673,.978,-.32],[s*.731,.73,-.32],[s*.724,.397,-.32],[s*.683,.279,-.326]],.0058,7,4))
   rubber.push(tube([[s*.642,.973,.614],[s*.697,.859,.609],[s*.726,.547,.568],[s*.709,.276,.405]],.006,9,4))
   chrome.push(ellipsoid(s*.739,.812,-.183,.023,.027,.094),ellipsoid(s*.733,.813,-.783,.019,.024,.094))
   chrome.push(ellipsoid(s*.405,.77,1.579,.129,.118,.115))
   head.push(ellipsoid(s*.405,.779,1.652,.108,.095,.065))
   chrome.push(ellipsoid(s*.426,.61,-1.628,.077,.108,.057))
   trim.push(ellipsoid(s*.426,.611,-1.663,.063,.091,.046))
   for(let f of [-1,1]){
     const z=f*1.101,y=.323
     // The fenders wrap the wheels instead of intersecting the shoulders.
     body.push(grid(19,6,(u,v)=>{
       const a=PI*(1.032-1.064*u),r=.385+.122*v
       return [s*(.837-.19*v*v),y+r*Math.sin(a),z+r*Math.cos(a)]
     }))
     body.push(grid(18,3,(u,v)=>{
       const a=PI*(1.052-1.104*u)
       return [s*(.734+.103*v),y+.385*Math.sin(a),z+.385*Math.cos(a)]
     }))
     const cyl=(X,r,d,n)=>new T.CylinderGeometry(r,r,d,n).rotateZ(PI*.5).translate(X,y,z)
     rubber.push(cyl(s*.722,.289,.151,22))
     rubber.push(new T.TorusGeometry(.254,.069,8,26).rotateY(PI/2).translate(s*.742,y,z))
     chrome.push(cyl(s*.797,.191,.047,21),ellipsoid(s*.821,y,z,.046,.122,.122))
     rubber.push(new T.TorusGeometry(.15,.012,5,22).rotateY(PI/2).translate(s*.823,y,z))
   }
 }
 rubber.push(box(0,.237,0,1.327,.109,2.81),ellipsoid(0,.636,1.679,.325,.224,.059,18))
 for(let j=-3;j<=3;j++){
    const w=.294*Math.sqrt(1-(j/4)**2),y=.641+j*.051
    chrome.push(tube([[-w,y,1.708],[0,y,1.743-.0017*j*j],[w,y,1.708]],.0094,6,5))
 }
 chrome.push(tube([[0,.817,1.68],[0,.877,1.511],[0,.957,.958],[0,.972,.692]],.011,12,5))
 // A thin cap of slumped snow, sloping off the rounded metal.
 frost.push(grid(21,34,(u,v)=>{
    const a=2*u-1,b=1-v*2
    const x=.534*a*(1-.223*b**8),z=-.281+.642*b*(1-.102*a**10)
    return [x,1.668-.098*a**4-.159*b**6+.023*(noise(x*12,z*12)-.5),z]
 }))
 const bodies=merge(body),tires=merge(rubber),metal=merge(chrome),lamps=merge(head),rear=merge(trim),ice=merge(frost)
 const make=(roughness,metalness,stuff={})=>new T.MeshStandardMaterial({roughness,metalness,side:T.DoubleSide,...stuff})
 const lacquer=make(.231,.312),pane=make(.119,.681,{color:0x526488}),delustre=make(.818,.013),
   bright=make(.183,.891),lens=make(.306,.168,{emissive:0xe5ba6f,emissiveIntensity:.97}),
   reflector=make(.333,.39,{emissive:0xe11203,emissiveIntensity:.414})
 const paint=[0x902923,0x979084,0x20495d,0x314a42,0x302637,0x9d6946,0x745535,0x264b71]
 const shade=texture(128,256,(ctx,w,h)=>{
   const img=ctx.createImageData(w,h)
   for(let i=0;i<w*h;i++){
     const x=Math.abs(i%w/(w-1)*2-1),z=Math.abs(Math.floor(i/w)/(h-1)*2-1)
     img.data[4*i+3]=211*(1-Math.min(1,(x**4+z**4)**.737))**1.49
   }
   ctx.putImageData(img,0,0)
 })
 const patch=new T.PlaneGeometry(.433,.538).rotateX(-PI/2)
 const poolTex=texture(96,180,(ctx,w,h)=>{
   const img=ctx.createImageData(w,h)
   for(let i=0;i<w*h;i++){
      const y=Math.floor(i/w)/(h-1),x=Math.abs(i%w/(w-1)-.5)*2
      const grain=noise(23*x,84*y)
      const a=Math.exp(-2.316*(x/(.59+.426*y))**2-9.492*(y-.327)**2)
        *(1-Math.exp(-21*y))*(.41+grain*.43+noise(x*8,y*15)*.34)
      img.data[4*i]=255;img.data[4*i+1]=172;img.data[4*i+2]=78
      img.data[4*i+3]=Math.round(a*(1-y)**1.384*92)
   }
   ctx.putImageData(img,0,0)
 })
 const wash=new T.MeshBasicMaterial({map:poolTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const beam=new T.PlaneGeometry(2.732,4.358).rotateX(-PI/2)
 const shadow=new T.MeshBasicMaterial({color:0x100d17,map:shade,depthWrite:false,transparent:true})
 const plane=new T.PlaneGeometry(2.71,4.94).rotateX(-PI/2)
 for(const g of [bodies,glass,tires,metal,lamps,rear,ice,plane,patch,beam])g.userData.voiture=true
 for(const car of map.obstacles){
   if(car.kind!=='car')continue
   const {x,z,id}=car
   const queue=x>8&&x<12.63&&z<6.9&&z>-29
   const yaw=(queue?x<11?0:PI:Math.sin(x*65.23+z*45.94)>0?0:PI)+.018*Math.sin(z*1.04+x*.67)
   const place=(g,mat,tint=0xffffff,y=0)=>k.put(g,tint,x,y,z,1,1,1,mat,[0,yaw,0])
   const hero=Math.abs(x)<3.7||Math.hypot(x,z)<41||Math.abs(x-10)<2&&Math.abs(z)<96
   k.range(0)
   place(bodies,lacquer,queue&&Math.abs(z)<3?0xd5bc8f:paint[id%paint.length])
   place(glass,pane)
   place(tires,delustre,0x191827)
   place(metal,bright,0xdad9ce)
   place(lamps,lens,0xffeab7)
   place(rear,reflector,0xeb3925)
   place(plane,shadow,0xffffff,.003)
   const cs=Math.cos(yaw),sn=Math.sin(yaw)
   for(let s of [-1,1]){
      const local=(g,mat,x0,z0,level)=>k.put(g,0xffffff,x+cs*x0+sn*z0,level,z-sn*x0+cs*z0,1,1,1,mat,[0,yaw,0])
      for(const f of [-1,1])local(patch,shadow,.741*s,f*1.103,.0035)
      if(hero)local(beam,wash,.431*s,3.871,.004)
   }
   if(id%3!==1)place(ice,scans.snow)
   if(hero&&(queue||id%3===2))for(const s of [-1,1])k.sparkle(x+.407*s,.771,z+1.701*Math.cos(yaw),.85,.905,0xffbd67)
 }
 k.range(0)
}
