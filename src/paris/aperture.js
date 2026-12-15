// Projection at the glass is independent of where the player stands.
export const opening={width:1.074,height:1.375,center:1.398}
export function aimWindow(cam,eye){
 const {width:w,height:h,center:y}=opening
 const near=Math.max(.0004,eye.z*.962),zoom=near/eye.z
 cam.position.copy(eye)
 cam.near=near;cam.far=eye.z+6
 cam.projectionMatrix.makePerspective((-w*.5-eye.x)*zoom,(w*.5-eye.x)*zoom,
      (y+h*.5-eye.y)*zoom,(y-h*.5-eye.y)*zoom,near,cam.far)
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
 cam.updateMatrixWorld()
}


