import {Vector3,Matrix4,Quaternion,Euler} from 'three'
// The short wooden grip lies along the palm on a diagonal.
export const manchon=(()=>{
 const q=new Quaternion().setFromEuler(new Euler(22*Math.PI/180,24*Math.PI/180,0,'YXZ'))
 return axes(new Vector3(0,0,1).applyQuaternion(q),new Vector3(0,-1,0).applyQuaternion(q))
})()
// Hand coordinates in bind space, inferred from the exported wrist axes.
// +Y follows the centre finger. +Z points out of the palm.
export function axes(fingers,palm){
 const along=fingers.clone().normalize()
 const across=new Vector3().crossVectors(along,palm).normalize()
 const normal=new Vector3().crossVectors(across,along)
 const q=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across,along,normal))
 return {along,across,normal,q}
}
export function restHand(q,woman,s){
 return axes(new Vector3(0,1,0).applyQuaternion(q),
   woman?new Vector3(-s,.031,.116):new Vector3(-s*.227,.083,.956))
}

// The hand rig and the bent brass ears share a straight grip line.
// Positions are relative to the base of the pot, in the cook's frame.
export const handle=counter=>counter?
 {x:.201,z:-.118,y:.218,angle:-.455}:
 {x:.201,z:-.164,y:.224,angle:-.455}

