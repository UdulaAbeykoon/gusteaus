import * as T from 'three'
import {fan} from '../house/plating.js'
import {roundSlice} from '../house/cuts.js'
import {base} from '../house/layout.js'
const {PI}=Math

// The plate has eight draw calls for all twenty-eight vegetables.
// Split out just the one in the player's mouth. Leave the vertices
// in the dish's coordinates for the wet flecks and sauce in the shader.
export function liftedRounds(parent,{dish,caps,skins}){
 const sets=dish.children.filter(o=>o.userData.perSlice).map(o=>({
    detail:o,source:o.instanceMatrix.array.slice()
 }))
 const Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1)
 const rest=new T.Quaternion(),pivot=new T.Vector3()
 const cache=new Map()
 let active=null
 const saved=new T.Matrix4()
 function assemble(index){
    const piece=fan()[index]
    const {id,X,Z,thick}=piece
    const {surf,shell}=roundSlice(piece)
    const group=new T.Group(),centre=new T.Group()
    group.name='Tranche de la maison'
    group.visible=false
    group.add(centre)
    for(const [geo,mat] of [[surf,caps[id]],[shell,skins[id]]]){
       const obj=new T.Mesh(geo,mat)
       const color=geo.attributes.color.array
       // As the slice peels away, its neighbours no longer shade it.
       for(let i=0;i<color.length;i++)color[i]=.71+.29*color[i]
       obj.castShadow=obj.receiveShadow=true
       centre.add(obj)
    }
    for(const {detail,source} of sets){
       const n=detail.userData.perSlice
       const grains=new T.InstancedMesh(detail.geometry,detail.material,n)
       for(let i=0;i<n;i++){
          const j=index*n+i
          grains.setMatrixAt(i,saved.fromArray(source,j*16))
          if(detail.instanceColor)grains.setColorAt(i,new T.Color().fromArray(detail.instanceColor.array,3*j))
       }
       centre.add(grains)
    }
    const middle=new T.Vector3(X,piece.y(X,Z)-thick*.5,Z)
    centre.rotation.z=-PI*.5
    centre.position.copy(middle).applyQuaternion(centre.quaternion).negate()
    parent.add(group)
    const part={group,middle}
    cache.set(index,part)
    return part
 }
 return (origin,mesh=null,reach=1,size=1)=>{
    if(active)active.visible=false
    if(!origin||!mesh?.visible)return
    const {index,dish,side}=origin
    const {group,middle}=cache.get(index)||assemble(index)
    const twist=side==='main'?.173:.011
    pivot.copy(middle).multiplyScalar(dish.s).applyAxisAngle(Y,twist)
    pivot.x+=dish.x;pivot.y+=base+dish.h+.0004;pivot.z+=dish.z
    group.position.copy(pivot).lerp(mesh.position,reach)
    group.quaternion.setFromAxisAngle(Y,twist)
    group.quaternion.multiply(rest.setFromAxisAngle(Z,PI*.5)).slerp(mesh.quaternion,reach)
    group.scale.setScalar(dish.s*size)
    group.visible=true
    mesh.visible=false
    active=group
 }
}

