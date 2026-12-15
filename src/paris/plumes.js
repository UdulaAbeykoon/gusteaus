import * as T from 'three'
const tau=2*Math.PI
const v=(x,y,z)=>new T.Vector3(x,y,z)
// A convex rachis runs down the length of each feather. Three overlapping
// rows of vanes enclose the wings. Warm bronze remains visible at the roots.
export function wings(){
 const positions=[],colors=[],indices=[]
 for(const s of [-1,1])for(let j=0;j<3;j++){
    const count=13-j
    for(let i=0;i<count;i++){
       const a=i/(count-1),b=j*.5
       const P=v(s*(.64+.528*a+.102*b),2.264+a*1.012+.081*b,.184+.251*a-.151*b)
       const R=v(s*(.993+.61*a),2.131+a*1.437,.893+.314*a)
       const Q=v(s*(1.013+.978*a+.273*Math.sin(a*2.41)),1.233+2.98*a,1.914-.421*a+.638*Math.sin(a*2.66))
       Q.lerp(P,.522*b).add(v(s*.17*b,.099*b,-.103*b))
       const spine=new T.QuadraticBezierCurve3(P,R,Q)
       let last=0
       for(let k=0;k<=15;k++){
          const t=k/15,mid=spine.getPoint(t),Tg=spine.getTangent(t)
          const N=v(s,.02,-.384),B=N.clone().cross(Tg).normalize()
          const U=Tg.clone().cross(B).normalize()
          const r=(.134+.057*t-.028*b)*Math.pow(Math.max(.00013,1.-t**5.39),.447)
          const first=positions.length/3
          for(let h=0;h<10;h++){
             const f=h*tau/10
             const side=Math.sin(f)
             const p=mid.clone().addScaledVector(B,side*r)
              .addScaledVector(U,r*((.216+.106*Math.exp(-45*side*side))*Math.cos(f)+side*side*.274))
             const light=(.718+.152*t+.132*b)*(h%5===0?1.223:1.)*(1-.166*Math.abs(side))
             positions.push(p.x,p.y,p.z)
             colors.push(Math.min(1,light*1.108),light,light*.918)
             if(k){
                const n=(h+1)%10
                indices.push(first+h,last+h,first+n,first+n,last+h,last+n)
             }
          }
          last=first
       }
    }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}

