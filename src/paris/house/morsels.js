import {Matrix4} from 'three'
import {ease,mix} from '../../run.js'
// Keep all components of each serving in the existing material batches.
// The small scale at the end of the transfer is positive to keep normal
// matrices well-conditioned. A fresh garnish appears after table service.
const fine=new Matrix4(),delta=new Matrix4()
const remnants={
   souffle:[.953,.684],meringue:[.958,.749],velvet:[1,.886],
   berry:[.0001,.0001],vanilla:[.627,.471],scallop:[.0001,.0001],puree:[.0001,.0001]
}
function dress(row,size){
 if(size===row.size)return
 row.size=size
 const {parts,kind,x,y,z}=row
 const [radius,drop]=remnants[kind]
 const a=mix(radius,1,size),b=mix(drop,1,size)
 delta.makeScale(a,b,a).setPosition(x*(1-a),y*(1-b),z*(1-a))
 for(const {mesh,id,start} of parts){
    if(!mesh)continue
    const next=size===1?start:fine.multiplyMatrices(delta,start)
    if(mesh.userData.movePart)mesh.userData.movePart(id,next)
    else{mesh.setMatrixAt(id,next);mesh.instanceMatrix.needsUpdate=true}
 }
}
export function portions(k){
 const rows=new Map()
 let changed=false,count=0
 k.tidying=actions=>{
    const {current:c}=actions
    if(!changed&&!c?.guest&&count===actions.recent.size)return
    count=actions.recent.size
    changed=false
    for(const [key,row] of rows){
       const t=c?.key===key?c.t:-1
       const size=t>=0?1-ease(.343,.414,t):actions.recent.has(key)?0:1
       if(size!==1)changed=true
       dress(row,size)
    }
 }
 return seat=>(kind,x,y,z,fn,index=0)=>{
    const key=seat.id+'-'+kind+'-'+index
    const row={kind,x,y,z,parts:[],size:1}
    rows.set(key,row)
    return k.collect(row.parts,fn)
 }
}
