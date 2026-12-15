import * as T from 'three'
import {routing,guideDirection,guideLink,softenBends} from './tail-contact.js'
import {tailContact} from '../paris/mansard.js'
import {clamp,mix,ease} from '../run.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const tau=Math.PI*2
export function tailRig(root,parts){
 const N=26,sides=14,round=3
 const pivot=parts.Tail00,sacrum=pivot.position.clone()
 pivot.visible=false
 const positions=new Float32Array((N+round+1)*sides*3),colors=new Float32Array(positions.length),index=[]
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage))
 const c=new T.Color()
 for(let i=0;i<=N+round;i++)for(let j=0;j<sides;j++){
   const a=i*sides+j,b=i*sides+(j+1)%sides
   if(i<N+round)index.push(a,b,a+sides,b,b+sides,a+sides)
   c.set(0xd9757d).multiplyScalar(.812+.218*i/N+.093*Math.cos(j*tau/sides))
   c.toArray(colors,a*3)
 }
 geometry.setAttribute('color',new T.BufferAttribute(colors,3))
 geometry.setIndex(index)
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.543,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
   shader.vertexShader='varying float coord;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoord=min(1.,floor(float(gl_VertexID)/14.)/26.);')
   shader.fragmentShader='varying float coord;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float atten=1.-smoothstep(.004,.014,fwidth(coord));
      float ring=cos(coord*2.*3.1415926*71.);
      outgoingLight*=1.-atten*(.026*ring+.054*pow(max(0.,ring),7.));
      outgoingLight+=vec3(.026,.004,.007);
      // The first links emerge from the shadow of the dense guard hairs.
      float root=1.-smoothstep(.059,.271,coord);
      outgoingLight*=vec3(.93,.862,.912)*(1.-.39*root);
      #include <opaque_fragment>`)
 }
 const mesh=new T.Mesh(geometry,mat)
 mesh.name='Continuous tail';mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true
 root.add(mesh)
 const pts=Array.from({length:N+1},()=>V()),local=pts.map(()=>V()),vel=pts.map(()=>V())
 const tangent=V(),old=V(),preferred=V(),dir=V(),side=V(),binormal=V(),radial=V(),up=V(0,1)
 let valid=false
 const route=routing(),distribute=softenBends(pts,vel)
 const transport=V(),sweep=V(),action=V()
 const solve=(p,t)=>{
    const dt=clamp(p.dt,1/180,1/24)
    const reset=!valid||p.hard
    valid=true
    const {stand,turn,trot,airborne,climbing}=p
    const segment=1.589*p.size/N
    pivot.position.copy(sacrum)
    pivot.position.y+=(p.skitter||0)*(.111+.009*Math.sin(p.gait))+.062*(p.racing||0)+.019*(p.burst||0)+.073*(p.spring||0)
    sweep.copy(pts[0])
    pivot.getWorldPosition(pts[0])
    const obstacles=p.paddle?null:route(p,pts[0],reset)
    sweep.subVectors(pts[0],sweep)
    if(reset)sweep.set(0,0,0)
    // Measure inertia in the accelerating torso frame. A lift moves the
    // support plane with the animal and should never pull through the tail.
    const inertia=ease(.125,3.28,p.speed)
    const still=stand*(1-airborne)
    const skitter=p.skitter||0
    const level=Number.isFinite(p.floor)
    const curve=still*.671-.171*Math.sin(t*1.727)+turn*.796
    for(let i=1;i<=N;i++){
       const u=i/N,o=pts[i],prev=pts[i-1]
       old.copy(o)
       const wag=(.078+.196*trot)*Math.sin(t*5.715-u*5.748+p.gait*.139)
       const yaw=p.yaw+curve*ease(.016,.976,u)+wag
       const drop=(.617+.121*Math.sin(t*2.25-u*6.821))*(1-smooth(.013,.642,u))
       const flick=(.142*trot+.079*still)*Math.sin(t*7.62+p.gait*.18-u*5.42)*u
       const pendulum=p.wire||0,sliding=p.slide||0
       preferred.set(Math.sin(yaw),-drop-.22*still+flick-.446*airborne-climbing*3.6,Math.cos(yaw)).normalize()
       // A tail curling up past the outside hock acts as a counterbalance.
       // The angle integrates over the links. Each one stays the same length.
       const spring=p.spring||0,roll=p.rollTail||0
       const sail=airborne*(p.wind||0)*(1-pendulum)*(1-(p.tuck||0))*(p.roofAt?ease(.012,.115,p.flight):1)
       if(sail){
         const angle=p.yaw+.103*Math.sin(t*7-u*2.726)+spring*(.241-.163*u)
         const tilt=1.146+.234*Math.cos(u*3.886)+.079*Math.sin(t*7.628-u*3.1)-.119*spring
         action.set(Math.cos(tilt)*Math.sin(angle),-Math.sin(tilt),Math.cos(tilt)*Math.cos(angle))
         preferred.lerp(action,sail).normalize()
       }
       if(p.flare){
          // Fan out toward the outside as the forefeet rotate into the
          // crosswise landing. The last links continue up as the hips dip.
          const a=p.yaw-.234-.481*u+.119*Math.sin(u*5.98)
          action.set(Math.sin(a),-.32+.584*u-.154*Math.sin(5.592*u),Math.cos(a))
          preferred.lerp(action.normalize(),p.flare).normalize()
       }
       if(p.racing){
          // With speed the tip trails behind the centre of mass. A small
          // travelling bend counters the change of support across strides.
          const beat=p.gait*.223-.711-u*1.736
          const wave= .156*Math.sin(beat)+.039*Math.sin(2*beat)
          const sweep=.304*Math.cos(3.689*u+.216*Math.sin(6.01*t))-.056*u
          const a=p.yaw+mix(.015+sweep+wave*.46,.037+wave+.011*Math.sin(5.39*u),p.burst||0)
          const angle=mix(.017-.52*u+.136*Math.sin(7.32*t-u*4.86),-.133-.097*u+.039*Math.sin(8.66*t-4.6*u),p.burst||0)
          action.set(Math.sin(a),Math.sin(angle),Math.cos(a)).normalize()
          preferred.lerp(action,p.racing).normalize()
       }
       if(roll){
          // The tail rises into an S on the downstroke after a crest.
          const a=p.yaw-.028*roll+.182*Math.sin(u*6.45)
          const pitch=.516+.391*Math.sin(u*3.452)-.262*u
          action.set(Math.cos(pitch)*Math.sin(a),Math.sin(pitch),Math.cos(pitch)*Math.cos(a))
          preferred.lerp(action,roll).normalize()
       }
       if(skitter){
          // The rat lifts its tail off a level surface at a run. A smooth
          // counter-sweep of the tip follows the hips with a small delay.
          // This is in torso coordinates so a turn still loads the outside.
          const beat=p.gait-2.73*u
          const lean=.104*Math.sin(4.334*t-.097-1.118*u)+.093*Math.sin(p.gait*.356-5.969*u)-.005*Math.cos(u*4.7)
          const a=p.yaw+lean+.018-.026*Math.sin(p.gait+.25)+.104*Math.cos(u*5.92-1.114)*Math.sin(p.gait)-.043*ease(.137,.683,u)+.537*turn*ease(.078,1,u)
          const pitch=-.219+.383*ease(.012,.663,u)+.169*ease(.579,.991,u)+.027*Math.sin(beat-.38)+.067*Math.sin(p.gait+.292-.614*u)
          action.set(Math.cos(pitch)*Math.sin(a),Math.sin(pitch),Math.cos(pitch)*Math.cos(a))
          preferred.lerp(action,skitter).normalize()
       }
       if(p.counterJump){
         // Carry the tail around the outside of the turn in a low arc.
         const angle=p.yaw+.123-.076*Math.sin(u*3.124)
         action.set(Math.sin(angle),.273-1.598*u**1.47,Math.cos(angle))
         preferred.lerp(action.normalize(),p.counterJump).normalize()
       }
       if(p.sill){
         // Trail below the rump as the forearms spread at the opening.
         action.set(.013-.041*u,-.982,.221+.112*u)
         preferred.lerp(action.normalize(),p.sill).normalize()
       }
       if(p.tuck){
         const a=p.yaw-.756-.396*u
         const tilt=-.624+.417*u+.039*Math.cos(5.71*t+u)
         action.set(Math.cos(tilt)*Math.sin(a),-Math.sin(tilt),Math.cos(tilt)*Math.cos(a))
         preferred.lerp(action,p.tuck).normalize()
       }
       if(p.hunt){
          const angle=.489+.295*Math.cos(5.024*u)-.621*u+.068*Math.sin(6.13*t-4.277*u)
          action.set(Math.sin(angle),-Math.cos(angle),.293+.139*Math.cos(3.416*u))
          preferred.lerp(action.normalize(),p.hunt).normalize()
       }
       if(p.paddle){
          const {stroke,weight}=p.paddle
          const theta=p.yaw+u*3.12+.214*Math.sin(stroke-u*5.187)
          action.set(Math.sin(theta),.309+.25*Math.sin(stroke*.72-3.71*u),Math.cos(theta))
          preferred.lerp(action.normalize(),weight).normalize()
       }
       if(p.underCap){
          // Wind the tip round the curls, away from the descending band.
          action.copy(p.coil[i-1])
          action.z+=u*.068*Math.sin(t*4.237+u*8.41)
          action.y+=u*.091*Math.cos(t*4.09+u*11.22)
          action.applyQuaternion(p.crown)
          preferred.lerp(action.normalize(),p.underCap).normalize()
       }
       if(pendulum>0){
         const a=.116+2.837*u**1.756+.183*Math.sin(t*5.17-u*2.89)
         const drag=.086+.146*Math.sin(t*7.826-u*4.371)
         action.set(Math.sin(a),-Math.cos(a),drag)
         preferred.lerp(action.normalize(),pendulum).normalize()
       }
       if(sliding>0){
         // A fast descent moves a full tail length in less than one frame.
         // Integrate the travelling wave relative to the trough tangent.
         let b=p.yaw+.519*u+.25*Math.sin(t*5.337-u*2.474)+.061+(p.spray||0)*(.033+.056*u)-1.295*(p.carve||0)*ease(.042,.586,u)-(p.bank||0)*.326+(p.brake||0)*(.16*u-.055)
         // Let the last links run down the wall ahead of the tip
         // instead of threading the visible curve through the lip.
         if(p.bankLimit){
            const reach=.063
            const z=prev.z+reach*Math.cos(b),x=prev.x+reach*Math.sin(b)
            const dx=p.bankLimit(x,z,.602)-x
            b+=Math.max(-.989,Math.min(.989,dx/reach))
         }
         const q=p.surfaceAt(prev.x+.023*Math.sin(b),prev.z+.023*Math.cos(b))
         const lift=(p.bank||0)*(.027-.011*u)+(p.spray||0)*.007*(1-u)
         const fall=Number.isFinite(q)?clamp((q+.003+.003*u**4+lift-prev.y)/.023,-.84,.857):-.562
         action.set(Math.sin(b),fall,Math.cos(b))
         preferred.lerp(action.normalize(),sliding).normalize()
       }
       if(p.hip){
          preferred.set(Math.sin(yaw-p.yaw),flick-.072-drop*.528,Math.cos(yaw-p.yaw))
            .applyQuaternion(p.hip.q).normalize()
       }
       if(p.hello){
          // Let the base rest on the fingers. Beyond them the free end
          // curls up for balance, with the tip following each little call.
          const v=p.hello
          const curl=ease(.231,.953,u)
          const turn=p.yaw+p.side*(.194+.22*u+.219*Math.sin(3.87*t-4.742*u))
          const lean=.176*Math.sin(6.008*t-6.291*u)+.09*Math.sin(10.531*u-2.922*t)
          const angle=-.195+.323*u+(2.438+.188*v.near+.263*v.reply)*curl+lean*(.149+.851*u)
          const stretch=Math.cos(angle)
          action.set(stretch*Math.sin(turn),Math.sin(angle),stretch*Math.cos(turn))
          preferred.lerp(action,v.weight).normalize()
       }
       if(obstacles)guideDirection(obstacles,prev,preferred,u)
       if(i>1)preferred.lerp(tangent,.442-.219*pendulum-.328*(p.underCap||0)).normalize()
       if(reset)o.copy(prev).addScaledVector(preferred,segment)
       else{
          transport.copy(sweep).multiplyScalar(.869+.109*inertia-.094*u)
          transport.y=sweep.y*(p.carry?1:.816+.122*airborne-.233*u*(1-airborne))
          old.add(transport);o.add(transport)
          o.addScaledVector(vel[i],dt*.659)
          o.y-=1.634*dt*dt
          o.lerp(radial.copy(prev).addScaledVector(preferred,segment),1-Math.exp(-dt*(19.8+9*(1-u))))
       }
       dir.subVectors(o,prev).normalize()
       if(p.scurry){
          // Continuous limits instead of suddenly switching on the bend
          // correction when the links rise above a plate or turn a corner.
          const recovery=ease(.742,-.426,dir.dot(preferred))*.643
          if(recovery>0)dir.lerp(preferred,recovery).normalize()
          if(i>1){
             const curvature=ease(.976,.471,dir.dot(tangent))
             if(curvature>0)dir.lerp(tangent,curvature*.713).normalize()
          }
       }else{
          if(i>1&&dir.dot(tangent)<.777)dir.lerp(tangent,.684).normalize()
          if(dir.dot(preferred)<.284)dir.lerp(preferred,.646).normalize()
       }
       if(sliding||pendulum||skitter||p.counterJump||p.tuck||p.sill||sail||roll||p.racing||p.flare)dir.lerp(preferred,Math.max(.752*skitter,(p.flare||0)*.941,(p.racing||0)*.764,sliding*.979,sail*.565,roll*.911,(p.tuck||0)*.953,(p.sill||0)*.817,(p.hunt||0)*.949,pendulum*.953,(p.counterJump||0)*.871)).normalize()
       if(p.paddle){
          dir.lerp(preferred,.901*p.paddle.weight).normalize()
          // Deflect at the inside of the copper wall, preserving link
          // length. Leave a few millimetres for the skin of the tail.
          const pot=p.paddle.site
          const x=prev.x-pot.x,z=prev.z-pot.z,len=Math.hypot(x,z)
          const limit=pot.radius*.913
          if(len>limit-segment&&p.paddle.weight>.226){
             const edge=x*dir.x+z*dir.z
             const along=(limit*limit-len*len-segment*segment)/(2*segment)
             if(edge>along){
                const tangent=clamp((along-.0001)/len,-.932,1)
                const side=(x*dir.z-z*dir.x)/len
                const d=Math.sqrt((1-tangent*tangent)/Math.max(.000001,dir.y**2+side*side))
                dir.set((tangent*x-d*side*z)/len,dir.y*d,(tangent*z+d*side*x)/len).normalize()
             }
          }
       }
       if(p.hello)dir.lerp(preferred,.889*p.hello.weight).normalize()
       if(p.underCap)dir.lerp(preferred,.977*p.underCap).normalize()
       if(i===1)dir.lerp(preferred,.702).normalize()
       o.copy(prev).addScaledVector(dir,segment)
       if(!p.hip&&(level||p.roofAt||p.soft||p.scurry&&p.tailFloor)){
          const ground=(p.tailFloor||p.soft||p.roofAt||p.surfaceAt)(o.x,o.z,prev.y)
          // Keep a small air gap over the drain. The rounded tip has its
          // own thickness and cannot run exactly along the centre line.
          const margin=.0078*spring*ease(.42,.857,u)
          if(Number.isFinite(ground)&&o.y<ground+.013+margin){
            const y=ground+(.038*(1-u)+.0119)*p.size+(p.trough?.00193:p.soft?.00214:0)+margin
            o.y=Math.min(Math.max(o.y,y),prev.y+segment*.89)
            const dy=o.y-prev.y
            dir.set(o.x-prev.x,0,o.z-prev.z).normalize().multiplyScalar(Math.sqrt(Math.max(0,segment*segment-dy*dy)))
            o.x=prev.x+dir.x;o.z=prev.z+dir.z
          }
       }
       if(p.stair){
          const {sign,axis,face}=p.stair
          const edge=face(o.y-.00365)-sign*.0045
          if((o[axis]-edge)*sign>0){
             const at=clamp((edge-prev[axis])*sign,-segment*.997,segment*.997)
             const side=axis==='x'?'z':'x'
             // Curl up the face of the stone, conserving every link length.
             const space=Math.sqrt(Math.max(0,segment*segment-at*at))
             const across=clamp(o[side]-prev[side],-space*.71,space*.71)
             o[axis]=prev[axis]+at*sign;o[side]=prev[side]+across
             o.y=prev.y+Math.sqrt(Math.max(0,space*space-across*across))
          }
       }
       if(obstacles)guideLink(obstacles,prev,o,(.0114+.0384*(1-u))*p.size)
       if(p.hipSolid)tailContact(p.hipSolid,prev,o,segment,(.011+.039*(1-u))*p.size)
       tangent.subVectors(o,prev).normalize()
       vel[i].subVectors(o,old).multiplyScalar(reset?0:.77/dt).clampLength(0,1.27)
    }
    if(p.scurry&&p.tailFloor&&!p.stair)distribute(segment,p.tailFloor,obstacles,dt,reset)
    for(let i=0;i<=N;i++)root.worldToLocal(local[i].copy(pts[i]))
    side.set(1,0,0)
    for(let i=0;i<=N;i++){
       const u=i/N
       dir.subVectors(local[Math.min(i+1,N)],local[Math.max(0,i-1)]).normalize()
       binormal.crossVectors(dir,side).normalize();side.crossVectors(binormal,dir).normalize()
       const R=(.0114+.0374*(1-u)**1.04)*(1-.072*(p.racing||0))
       for(let j=0;j<sides;j++){
          radial.copy(local[i]).addScaledVector(side,Math.cos(tau*j/sides)*R).addScaledVector(binormal,Math.sin(tau*j/sides)*R)
          if(i!==N)radial.toArray(positions,(i*sides+j)*3)
          else{
             // Finish the last link with a rounded, closed tip. Its end
             // still lies at the final constraint point on the spline.
             radial.sub(local[i])
             for(let s=0;s<=round;s++){
                const a=s*Math.PI*.5/round
                old.copy(local[i]).addScaledVector(dir,(Math.sin(a)-1)*R)
                          .addScaledVector(radial,Math.cos(a))
                old.toArray(positions,((i+s)*sides+j)*3)
             }
          }
       }
    }
    geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals()
 }
 solve.points=pts
 return solve
}
function smooth(a,b,c){return ease(a,b,c)}
