// The same sections are turned for the model and sampled by the paws.
// Distance to the axis first, height above the flat of the silver tray second.
export const rim=[ [0,.017],[.084,.017],[.103,.018],[.139,.023],[.149,.025],[.165,.03],[.168,.03],
  [.1684,.014],[.177,.019],[.181,.025],[.184,.0273],[.186,.024] ]
export const crown=[[0,.159],[.028,.159],[.057,.158],[.077,.157],[.091,.1556],[.102,.1537],
   [.111,.1507],[.118,.146],[.125,.139],[.13,.13],[.134,.118],[.137,.101],[.139,.078],[.14,.056],[.141,.038],
   [.145,.034],[.147,.031],[.1471,.027]]
export const fondant=[[0,.081],[.017,.079],[.02,.068],[.03,.065],[.038,.06],[.046,.049],[.05,.033],[.051,.024]]
export function section(profile,r){
 for(let j=1;j<profile.length;j++){
    const [b,y]=profile[j]
    if(r>b)continue
    const [a,x]=profile[j-1]
    return x+(r-a)*(y-x)/(b-a)
 }
 return profile.at(-1)[1]
}
const footprint=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)])
function coat(r){
 const y=section(crown,r)
 if(Math.abs(r-.063)<.0019)return Math.max(y,.157+Math.sqrt(.0019**2-(r-.063)**2))
 if(Math.abs(r-.029)<.0021)return Math.max(y,.159+Math.sqrt(.0021**2-(r-.029)**2))
 return y
}
export function salverSkin(plate,cake,dome,handle){
 const dist=(b,x,z)=>Math.sqrt((b.x-x)**2+(b.z-z)**2)
 const beads=[[.157,.026,.00069],[.166,.03,.00103],[.103,.018,.00051],[.184,.025,.0023]]
 function ivory(r){
    let y=section(rim,r)
    for(const [a,b,c] of beads){
       if(Math.abs(a-r)<c+.00034)y=Math.max(y,b+Math.sqrt(Math.max(0,c*c-(a-r)**2))+.00019)
    }
    if(r>.052&&r<.101)y=Math.max(y,.0216)
    return y
 }
 plate.heightAt=(x,z)=>plate.y0+ivory(dist(plate,x,z))
 cake.heightAt=(x,z)=>plate.y0+section(fondant,dist(cake,x,z))
 // The lid can tip to one side while the waiter holds it aloft.
 let u=0,v=0,w=1,origin=0
 const moving=(y,dx,dz)=>{
    for(let j=0;j<4;j++){
       const local=dx*u+dz*v+y*w
       const r=Math.sqrt(Math.max(0,dx*dx+dz*dz+y*y-local*local))
       y+=(coat(r)-local)/w
    }
    return y
 }
 dome.heightAt=(x,z)=>{
    const h=coat(dist(dome,x,z))
    return origin+(w>.999999?h:moving(h,x-dome.x,z-dome.z))
 }
 const posts=[{round:.0145},{round:.0145}]
 let tx=0,ty=0,tz=0
 const brass=(x,z)=>{
    const dx=x-handle.x,dz=z-handle.z
    const f=Math.max(-.066,Math.min(.066,(dx*tx+dz*tz)/Math.max(.1,1-ty*ty)))
    const y=handle.top-.0051+f*ty
    const d=(dx-f*tx)**2+(dz-f*tz)**2
    const size=Math.abs(f)>=.065?.0077:.0051
    return d<size*size?y+Math.sqrt(size*size-d):-Infinity
 }
 handle.heightAt=(x,z)=>Math.max(dome.heightAt(x,z),brass(x,z))
 function pose(normal,along){
    origin=dome.y0-.023
    u=normal.x;w=normal.y;v=normal.z
    tx=along.x;ty=along.y;tz=along.z
    for(const [i,b] of posts.entries()){
       const f=i?.066:-.066
       b.x=handle.x+tx*f;b.z=handle.z+tz*f
       b.y0=handle.y0+ty*f;b.top=handle.top+ty*f+.003
    }
 }
 // Heights are selected by the loaded surface. A toe on the plate
 // does not snap onto the underside of a raised silver cover.
 function contact(b){
    const onTop=b===dome||b===handle
    const surface=(x,z)=>{
       if(onTop){
          if(dist(dome,x,z)<.1471)return handle.heightAt(x,z)
          return null
       }
       if(dist(cake,x,z)<.051)return cake.heightAt(x,z)
       if(dist(plate,x,z)<.1864)return plate.heightAt(x,z)
       return null
    }
    // The tail is a chain of little tapered cylinders. Measure a
    // neighbourhood so that the rings cannot cut through the curved
    // shoulder or the fine beading even when their axes are clear.
    surface.tail=(x,z)=>{
       let h=surface(x,z)??-Infinity
       for(const [a,b] of footprint){
          const low=surface(x+.0029*a,z+.0029*b)
          if(low!=null)h=Math.max(h,low-.00057)
          const high=surface(x+.0056*a,z+.0056*b)
          if(high!=null)h=Math.max(h,high-.00268)
       }
       return h+.00111
    }
    if(onTop){surface.cover=dome;surface.posts=posts}
    return surface
 }
 return {pose,contact}
}
export function ridePads(r,surface,angle){
 const {x,y,z}=r.pos
 const sx=Math.sin(angle),sz=-Math.cos(angle)
 const ahead=surface(x+.051*sx,z+.051*sz)
 const rear=surface(x-.051*sx,z-.051*sz)
 const slope=Math.max(-.231,Math.min(.231,((ahead??y)-(rear??y))/.102))
 return {
   china:true,salver:true,height:y,pitch:slope,
   near:(x,z)=>surface(x,z)!==null,pad:(x,z)=>surface(x,z)??-1e4,
   surface:(x,z,lower)=>surface(x,z)??lower,
   place(p){
     const cover=surface.cover
     if(cover){
       // Brace on the shoulder, above the near-vertical skirt.
       const dx=p.x-cover.x,dz=p.z-cover.z,d=Math.hypot(dx,dz)
       if(d>.109){
          const length=.109+.006*Math.tanh((d-.109)/.006)
          p.x=cover.x+dx*length/d;p.z=cover.z+dz*length/d
       }
       return
     }
     if(surface(p.x,p.z)!==null)return
     // Find the edge with enough margin for the heel pad to carry weight.
     for(let i=0;i<5;i++){
        p.x+=(x-p.x)*.277;p.z+=(z-p.z)*.277
        if(surface(p.x,p.z)!==null)break
     }
   }
 }
}
