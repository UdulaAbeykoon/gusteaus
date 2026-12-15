import * as T from 'three'
export function grid(steps,rows,point){
 const v=[],uv=[],ix=[]
 for(let i=0;i<=rows;i++)for(let j=0;j<=steps;j++){
   const s=j/steps,t=i/rows
   v.push(...point(s,t));uv.push(s,t)
   if(i&&j){
     const n=i*(steps+1)+j
     ix.push(n-steps-2,n-steps-1,n-1,n-steps-1,n,n-1)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix);g.computeVertexNormals()
 return g
}

