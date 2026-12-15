import * as T from 'three'
const {PI,sin,cos,sqrt,abs,pow}=Math,tau=PI*2

// Vertical stakes tied to the base, nine split willow
// bands weaving round them, and a two-ply border bound over the rim.
// All three baskets instance one mesh and sample the same oak grain.
function weave(){
 const xyz=[],rgb=[],uv=[],idx=[]
 const N=36,rows=9,lo=.038,hi=.604
 const angle=(j,y)=>tau*j/N+.046*y+.004*sin(7*tau*j/N+5*y)
 const radius=y=>.614+.354*pow(y/.631,.684)
 const surface=(U,V,shade,at)=>{
   const tint=new T.Color(shade)
   for(let i=0;i<=U;i++)for(let j=0;j<=V;j++){
      const k=xyz.length/3
      const [a,r,y,ao,s,t]=at(i/U,j/V)
      xyz.push(sin(a)*r,y,cos(a)*r)
      rgb.push(tint.r*ao,tint.g*ao,tint.b*ao)
      uv.push(s,t)
      if(i&&j)idx.push(k-V-2,k-1,k,k-V-2,k,k-V-1)
   }
 }
 for(let row=0;row<rows;row++){
    const hue=[0xe8a565,0xffc47b,0xe2a15e,0xfcc97f,0xffd48c][row%5]
    surface(4*N,6,hue,(u,v)=>{
       const at=u*N
       const b=2*v-1,y=lo+(hi-lo)*(row+.5+.497*b)/rows+.0052*sin(4*tau*u+.5*row)
       const a=angle(at,y)
       const wave=cos(PI*(at+row))
       const r=radius(y)+.019*wave+.012*sqrt(1-b*b)+.0021*sin(a*5+row)
       return [a,r,y,(.904+.154*wave-.488*b**6)*(.917+.122*sin(a*3+row)),.412*row+v*.028,u*2+.061*row]
    })
 }
 for(let j=0;j<N;j++){
    surface(3*rows,5,j%3?0xe3a355:0xffc880,(u,v)=>{
       const y=lo+(hi-lo)*u
       const curve=sin(v*PI)
       const a=angle(j,y)+(.5-v)*(.065+.008*sin(3.129*j))
       const wave=-cos(PI*(u*rows-.5+j))
       const r=radius(y)+.013*wave+.019*curve
       return [a,r,y,(.76+.241*wave)*(.516+.48*curve),.171*j+.015*v,u*.287+.136*j]
    })
 }
 // Tightly twisted double edging at the mouth, and a smaller foot.
 for(const [R,Y,w,n] of [[.964,.62,.027,42],[.661,.039,.019,36]]){
    for(let side=0;side<2;side++)surface(9*n,7,side?0xf7bf70:0xe9a767,(u,v)=>{
       const a=tau*u,b=tau*v,spin=a*n+PI*side
       const y=Y+w*(.779*sin(spin)+sin(b))+.0027*cos(a*7)
       const r=R+w*(.779*cos(spin)+cos(b))+.003*sin(3*a)
       const shade=.869+.18*cos(b-spin)-.201*abs(cos(b-spin)*.5-.5)
       return [a,r,y,shade,.472*side+.067*v,2*u]
    })
 }
 const g=new T.BufferGeometry()
 for(const [name,buffer,n] of [['position',xyz,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(name,new T.Float32BufferAttribute(buffer,n))
 g.setIndex(idx)
 g.computeVertexNormals()
 g.userData.willow=true
 return g
}
export function basketMaker({m,put,shaped}){
 const geometry=weave()
 const willow=new T.MeshStandardMaterial({
    roughness:.568,metalness:.015,vertexColors:true,map:m.wood.map,
    normalMap:m.wood.normalMap,normalScale:new T.Vector2(.177,.177)
 })
 willow.color.setRGB(2.135,2.31,2.426)
 m.light(willow)
 return (x,y,z,r)=>{
   // The contact shadow between the bands belongs to the liner. This
   // also gives the inside a smooth bottom when the upper fruit rolls off.
   shaped([[0,.012],[.603,.012],[.66,.049],[.758,.197],[.925,.954],[.935,.992],[.912,1],[.896,.925],[.711,.234],[.446,.166],[0,.153]],0xb7713d,x,y,z,r,r*.643,m.wood,undefined,52)
   put(geometry,0xffffff,x,y,z,r,r,r,willow,[0,x+z,0])
 }
}
