import {Vector3,Triangle,BufferGeometry,Float32BufferAttribute,Color} from 'three'
const {abs,min,max,sin,cos}=Math
const v=()=>new Vector3()
// Width, height and depth of the two front teeth and the loose flakes
// around them, measured in millimetres. Tiny cloves take a smaller mark.
const profiles={
 tomato:   [15.7,13.3,10.9,0xff6540,0],
 lemon:    [14.6,12.5,11.7,0xffdf59,1],
 long:     [18.6,13.9,13.7,0xffe4a2,2],
 crescent: [17.4,12.2,12.6,0xffc262,3],
 garlic:   [10.2, 8.4, 6.7,0xfff0b0,4],
 clove:    [ 6.8, 5.3, 4.8,0xffedb2,4],
 carrot:   [10.7, 9.8, 7.1,0xff9b21,5],
 cheese:   [13.8,10.7, 9.4,0xffcf70,6],
 butter:   [10.6, 8.9, 7.1,0xffe6a2,7]
}
// Inspect the real triangles. A rigid body's bounding box can turn
// through a much larger arc than the skin of the fruit.
export function contactSurface(kind,parts,bite){
 const profile=profiles[kind]
 if(!profile)return
 const [a,b,h,tint,type]=profile
 const axis=v().copy(bite.direction),up=v().copy(bite.up)
 const seed=v().copy(bite.p).addScaledVector(axis,.00147*a)
 const tri=new Triangle(),hit=v(),normal=v()
 let best=Infinity,out
 for(const part of parts){
    const g=part.mesh.geometry,{position:p}=g.attributes,ix=g.index?.array
    const count=ix?.length??p.count
    const points=Array.from({length:p.count},(_,i)=>v().fromBufferAttribute(p,i).applyMatrix4(part.start))
    for(let i=0;i<count;i+=3){
       tri.set(points[ix?ix[i]:i],points[ix?ix[i+1]:i+1],points[ix?ix[i+2]:i+2])
       tri.closestPointToPoint(seed,hit)
       const d2=seed.distanceToSquared(hit)
       if(!(d2<best))continue
       tri.getNormal(normal)
       if(normal.lengthSq()<.8)continue
       if(normal.dot(axis)<0)normal.negate()
       const facing=normal.dot(axis)
       const d=d2+(.000048*(1-facing)**2)
       if(!(d<best))continue
       best=d
       out={part,points,point:hit.clone(),normal:normal.clone()}
    }
 }
 if(!out)return
 const n=out.normal.lerp(axis,.369).normalize()
 const u=v().crossVectors(up,n)
 if(u.lengthSq()<.001)u.set(0,0,1).cross(n)
 if(u.lengthSq()<.001)u.set(1,0,0).cross(n)
 u.normalize()
 const w=v().crossVectors(n,u)
 return {...out,u,w,n,a:a*.001,b:b*.001,h:h*.001,tint,type}
}

// A curved hollow with paired impressions. Split only the triangles
// crossed by the incisors. Both new surfaces share each rim vertex.
export function carveBite(contact){
 const {part,points,point:o,u,w,n,a,b,h,tint,type}=contact
 const g=part.mesh.geometry,ix=g.index?.array
 const attr=g.attributes
 const skin=new BufferGeometry(),pulp=new BufferGeometry()
 const patch=[],normal=[],st=[],index=[]
 const face=[],grain=[],color=[]
 const original=Array.from(attr.position.array),normals=Array.from(attr.normal.array),uv=Array.from(attr.uv.array)
 const dye=new Color(tint)
 const approx=min(a,b)*.144
 const hole=(x,y)=>{
    const l=x+.022*sin(11*y+2*x)+.016*sin(17*y-3*x)
    const arc=y+.104*(1-x*x)*cos(6.16*x)-.015*sin(21*x)
    const tooth=.083*max(0,1-abs(x)*7.7)*max(0,1-arc*arc)
    const cell=.016*sin(19*x+5*y)*cos(11*y+5*x)
    return h*(l*l+arc*arc-1+tooth+cell)
 }
 const local=(p,j=-1)=>{
    const q=v().subVectors(p,o),x=q.dot(u)/a,y=q.dot(w)/b,z=q.dot(n)
    return {p,j,x,y,z,d:z-hole(x,y)}
 }
 const vertices=points.map((p,j)=>local(p,j))
 const cutPoint=(A,B,t)=>{
    const p=local(A.p.clone().lerp(B.p,t))
    p.A=A;p.B=B;p.t=t
    return p
 }
 function skinVertex(p){
    if(p.j<0){
       const i=skinVertex(p.A),j=skinVertex(p.B),t=p.t
       p.j=original.length/3
       for(const data of [original,normals,uv]){
          const m=data===uv?2:3
          for(let k=0;k<m;k++)data.push(data[i*m+k]*(1-t)+data[j*m+k]*t)
       }
    }
    return p.j
 }
 const limit=(A,B)=>{
    let low=A,high=B
    if(A.d>0){low=B;high=A}
    let lo=0,hi=1
    for(let j=0;j<9;j++){
       const t=(lo+hi)*.5
       const x=low.x+(high.x-low.x)*t,y=low.y+(high.y-low.y)*t,z=low.z+(high.z-low.z)*t
       if(z>hole(x,y))hi=t
       else lo=t
    }
    const p=cutPoint(low,high,(lo+hi)*.5)
    p.d=0
    return p
 }
 function insideVertex(p){
    if(p.i!==undefined)return p.i
    const {x,y}=p,inc=.003,delta=max(0,p.d)
    const dx=(hole(x+inc,y)-hole(x-inc,y))/(2*inc*a)
    const dy=(hole(x,y+inc)-hole(x,y-inc))/(2*inc*b)
    const axis=n.clone().addScaledVector(u,-dx).addScaledVector(w,-dy).normalize()
    const ao=1-.369*min(1,delta/h)
    p.i=patch.length/3
    patch.push(p.p.x-delta*n.x,p.p.y-delta*n.y,p.p.z-delta*n.z)
    normal.push(axis.x,axis.y,axis.z);st.push(x,y)
    grain.push(min(1,delta/h),type);color.push(ao*dye.r,ao*dye.g,ao*dye.b)
    return p.i
 }
 const uncut=(a,b,c)=>index.push(skinVertex(a),skinVertex(b),skinVertex(c))
 function slice(A,B,C,depth){
    const X=min(abs(A.x),abs(B.x),abs(C.x)),Y=min(abs(A.y),abs(B.y),abs(C.y))
    if(X>1.49&&A.x*B.x>0&&B.x*C.x>0||Y>1.51&&A.y*B.y>0&&B.y*C.y>0||
       max(A.z,B.z,C.z)<-h*1.08||min(A.z,B.z,C.z)>h*.914){
       uncut(A,B,C)
       return
    }
    const ab=A.p.distanceToSquared(B.p),bc=B.p.distanceToSquared(C.p),ca=C.p.distanceToSquared(A.p)
    const maxLength=max(ab,bc,ca)
    if(maxLength>approx*approx&&depth<19){
       if(maxLength===bc)[A,B,C]=[B,C,A]
       else if(maxLength===ca)[A,B,C]=[C,A,B]
       const m=cutPoint(A,B,.5)
       slice(A,m,C,depth+1);slice(m,B,C,depth+1)
       return
    }
    const sum=Number(A.d>0)+Number(B.d>0)+Number(C.d>0)
    if(!sum){uncut(A,B,C);return}
    if(sum===3){face.push(insideVertex(A),insideVertex(B),insideVertex(C));return}
    // Put the lone vertex first, keeping the original winding.
    const positive=sum===1
    if((B.d>0)===positive)[A,B,C]=[B,C,A]
    else if((C.d>0)===positive)[A,B,C]=[C,A,B]
    const l=limit(A,B),r=limit(A,C)
    if(positive){
       face.push(insideVertex(A),insideVertex(l),insideVertex(r))
       uncut(l,B,C);uncut(l,C,r)
    }else{
       uncut(A,l,r)
       face.push(insideVertex(l),insideVertex(B),insideVertex(C),insideVertex(l),insideVertex(C),insideVertex(r))
    }
 }
 const N=ix?.length??points.length
 for(let i=0;i<N;i+=3)slice(vertices[ix?ix[i]:i],vertices[ix?ix[i+1]:i+1],vertices[ix?ix[i+2]:i+2],0)
 const put=(g,k,v,s)=>g.setAttribute(k,new Float32BufferAttribute(v,s))
 put(skin,'position',original,3);put(skin,'normal',normals,3);put(skin,'uv',uv,2);skin.setIndex(index)
 put(pulp,'position',patch,3);put(pulp,'normal',normal,3);put(pulp,'uv',st,2)
 put(pulp,'crumb',grain,2);put(pulp,'color',color,3);pulp.setIndex(face)
 return {skin,pulp}
}
