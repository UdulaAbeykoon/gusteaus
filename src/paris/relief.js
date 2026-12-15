import * as T from 'three'
import {butte,elevation} from './hill.js'

// Integrate a thinner column of fog along the tops of the hills. The same
// material is used at street level, through the windows and from both towers.
export function ridgeHaze(m){
 if(m.userData.relief)return
 m.userData.relief=true
 const prepare=m.onBeforeCompile.bind(m)
 const key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+'-hauteurs'
 m.onBeforeCompile=(s,renderer)=>{
   prepare(s,renderer)
   s.vertexShader='varying vec3 ridgePosition;\n'+s.vertexShader.replace('#include <project_vertex>',`
     vec4 ridgeLocal=vec4(transformed,1.);
     #ifdef USE_INSTANCING
        ridgeLocal=instanceMatrix*ridgeLocal;
     #endif
     ridgePosition=(modelMatrix*ridgeLocal).xyz;
     #include <project_vertex>
   `)
   s.fragmentShader='varying vec3 ridgePosition;\n'+s.fragmentShader.replace('#include <fog_fragment>',`
     #ifdef USE_FOG
       float upper=smoothstep(17.,47.,ridgePosition.y);
       vec2 massif=ridgePosition.xz-vec2(${butte.x}.,${butte.z}.);
       massif.x*=massif.x<0.?.667:1.512;
       float area=1.-smoothstep(198.,304.,length(massif));
       float dens=mix(fogDensity,min(fogDensity,.000866),upper*area);
       float vapor=1.-exp(-dens*dens*vFogDepth*vFogDepth);
       vec3 mist=mix(fogColor,fogColor*vec3(1.058,.881,.946),area*upper);
       gl_FragColor.rgb=mix(gl_FragColor.rgb,mist,vapor);
     #endif
   `)
 }
}

// Match the street UV basis. Two index buffers share all vertices, and the
// coarse perimeter still uses every edge sample. No cracks where the player
// approaches a tile from a more detailed part of the hill.
export function terrainTiles(){
 const {w,west,d,x,z}=butte,grids=[]
 const N=84,S=6,U=(w+west)/6,V=d/3
 const coarse=[],id=(i,j)=>j*(N+1)+i
 for(let j=0;j<N;j+=S)for(let i=0;i<N;i+=S){
    const k=id(i,j),l=id(i,j+S),m=id(i+S,j+S),n=id(i+S,j)
    if(i&&j&&i<N-S&&j<N-S){
       coarse.push(k,l,n,l,m,n)
       continue
    }
    const centre=id(i+S/2,j+S/2)
    const edge=(p,q,dense)=>{
       const step=dense?(q-p)/S:q-p
       for(let a=p;a!==q;a+=step)coarse.push(a,a+step,centre)
    }
    edge(k,l,!i);edge(l,m,j===N-S);edge(m,n,i===N-S);edge(n,k,!j)
 }
 const indices=new T.Uint16BufferAttribute(coarse,1)
 let cells=null
 for(let i=0;i<6;i++)for(let j=0;j<6;j++){
   const a=x-west+i*U,b=z-d+j*V,cx=a+U/2,cz=b+V/2
   if(!elevation(Math.max(a,Math.min(a+U,x)),cz+(cz<z?1:-1)*V/2))continue
   const fine=new T.PlaneGeometry(U,V,N,N)
   cells??=fine.index
   fine.setIndex(cells)
   const {position:p,normal,uv}=fine.attributes
   for(let r=0;r<p.count;r++){
     const X=a+r%(N+1)*U/N,Z=b+Math.floor(r/(N+1))*V/N
     const h=elevation(X,Z)
     p.setXYZ(r,X,h-.001,Z)
     uv.setXY(r,(X+1490)/1060,(-50-Z)/529.96)
     if(!h){normal.setXYZ(r,0,1,0);continue}
     const dx=(elevation(X+.5,Z)-elevation(X-.5,Z))
     const dz=(elevation(X,Z+.5)-elevation(X,Z-.5))
     const length=1/Math.sqrt(1+dx*dx+dz*dz)
     normal.setXYZ(r,-dx*length,length,-dz*length)
   }
   const lite=new T.BufferGeometry().setIndex(indices)
   for(const key of ['position','uv','normal'])lite.setAttribute(key,fine.attributes[key])
   grids.push({cx,cz,fine,lite})
 }
 return grids
}
export function rise(scene,road){
 const grids=terrainTiles().map(({cx,cz,fine,lite})=>{
    const mesh=new T.Mesh(lite,road)
    mesh.name='Butte Montmartre'
    scene.add(mesh)
    return {cx,cz,mesh,fine,lite}
 })
 return p=>{
   const see=p.y>8||Math.abs(p.z-butte.z)<580
   for(const {cx,cz,mesh,fine,lite} of grids){
     const near=Math.abs(p.x-cx)<176&&Math.abs(p.z-cz)<174
     mesh.visible=see||near
     mesh.geometry=near?fine:lite
     mesh.receiveShadow=near
   }
 }
}

// Sidewalk elevations follow the local grade instead of forming sheer steps.
// Only parcels on the incline need the finer tessellation.
export function pavements(b,panels,k,aspect){
 const {l,r,n,s,w:W,d:D,top:h}=b
 const corners=[[l,s],[r,s],[r,n],[l,n]]
 const I=b.rise?Math.ceil(W/2.377):1,J=b.rise?Math.ceil(D/2.377):1
 const pt=(i,j)=>{
   const a=l+W*i/I,c=s-D*j/J
   return [a,b.rise?elevation(a,c)+.119:h,c]
 }
 for(let i=0;i<I;i++)for(let j=0;j<J;j++){
    panels.add(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),
      i*W/I/1.647,j*D/J/1.647,(i+1)*W/I/1.647,(j+1)*D/J/1.647)
 }
 for(let j=0;j<4;j++){
    const {w,point}=aspect(corners[j],corners[(j+1)%4])
    const edge=(t,h)=>{
       const p=point(t,h)
       p[1]+=elevation(p[0],p[2])
       return p
    }
    const N=j%2?J:I
    for(let i=0;i<N;i++){
       const a=i/N,c=(i+1)/N
       panels.add(edge(a,-.018),edge(c,-.018),edge(c,.119),edge(a,.119),a*w/1.363,0,c*w/1.363,.107)
    }
    if(j%2===0){
       const v=point(.064,0,-.432)
       k.lamp(v[0],3.595+elevation(v[0],v[2]),v[2],1.15,true)
    }
 }
}
