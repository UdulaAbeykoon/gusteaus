import {aromatics} from './cuisine/aroma.js'
import {greetLens} from './atlas/brigade.js'
import {watchVisitor} from './cast/fixation.js'
import {bunchOfChives} from './cuisine/bunch.js'
import {chivePose} from './cuisine/chives.js'
import {beneath} from './cuisine/stockpot.js'
import {swimPose} from './cuisine/plunge.js'
import {underLens} from './cuisine/scuba.js'
import {springSurface} from './cuisine/spoon.js'
import {balanceLens,pinPose} from './cuisine/utensils.js'
import {tracksOnLinen} from './cuisine/prints.js'
import {dinnerLens} from './cuisine/twoshot.js'
import {reading} from './cuisine/reading.js'
import {bubbles} from './cuisine/bubbles.js'
import {sternLens} from './cuisine/reprimand.js'
import {dialPose} from './cuisine/regulator.js'
import {soapPose,valvePose} from './cuisine/basin.js'
import {leanOnGlass} from './cuisine/push.js'
import {handful,tasteNote} from './cuisine/handful.js'
import {kitchenLook,equipmentLens,tasting} from './cuisine/tasting.js'
import {onBoard,humanLens} from './cuisine/underhat.js'
import {crockery,tailBench} from '../hero/tail-contact.js'
import {tension} from './canvasLoad.js'
import {atSign,tailAtSign,letterFlight} from './supportSkin.js'
import {offset,gripWidth} from './trapeze.js'
import {lap} from './ardoise.js'
import {scurryBody} from '../hero/gait.js'
import {hipRig} from './mansard.js'
import {visibility} from './visibility.js'
import {basketStep} from './house/basketStep.js'
import {boardStride,plateStride} from './house/steps.js'
import {staircase} from './staircase.js'
import {passengerLights} from './lamplight.js'
import {stationCamera} from './compose.js'
import {framingRig,project,actionPose} from './chase.js'
import {costTrace,subjectMeter} from './profile.js'
import * as T from 'three'
import {prime,primeProbes} from './prime.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {guests,reception} from './house/guests.js'
import {prepareFaces} from './cast/preparation.js'
import {model} from './assets.js'
import {textureBatch} from './materials.js'
import {vertexSteps} from './packing.js'
import {prepareFood} from './foodTexture.js'
import slicesAtlas from '../../art/slices.png'
import vegetableAtlas from '../../art/crudites.png'
import crepeAtlas from '../../art/crepes.png'
import {brigade} from './house/brigade.js'
import grips from '../../art/staff/grips.glb'
import chef from '../../art/staff/chef-rigged.glb'
import baker from '../../art/staff/chef-woman-rigged.glb'
import avatar from '../../art/Pip.glb'
import copper from '../../art/cocotte.glb'
import {kit} from './kit.js'
import triumph from '../../art/Pegase.glb'
import {embankment} from './embankment.js'
import {architecture} from './architecture.js'
import {gardens} from './gardens.js'
import {basilique} from './basilique.js'
import {vista} from './vista.js'
import {ironLady} from './eiffel.js'
import {petalWind} from './pelargonium.js'
import {landmarks} from './landmarks.js'
import {scans} from './scans.js'
import {apartments} from './alcoves.js'
import {contacts} from '../hero/contacts.js'
import {winter,footprints} from './powder.js'
import {reflections} from './reflection.js'
import {weather} from './weather.js'
import {lens} from '../lens.js'
import {motionTags} from './poseMotion.js'
import {character,heroSize,pelvisY,uprightPitch} from '../mouse.js'
import {idleBeat} from '../hero/idle.js'
import {clamp,ease,mix} from '../run.js'
import {sheetAt,trackAt,laneX} from './track.js'
import {riverBottom} from './seine.js'
import {elevation} from './hill.js'
import {roofY} from './map.js'
import {followArm,headroom} from './camera.js'
import {ridePads} from './house/salver.js'
import {restaurant} from './house/index.js'
import {palette} from './house/palette.js'
import {servingLens} from './cuisine/follow.js'
import {base,depth,pass,east,west,sky as ceiling} from './house/layout.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const C=c=>new T.Color(c)
const pause=()=>new Promise(ok=>requestAnimationFrame(ok))
export async function stage(canvas,map,onStep=()=>{}){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true})
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.081
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.info.autoReset=false
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(53,1,.014,3140)
 let scale=1
 function resize(){
   const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
   const ratio=Math.min(8192/Math.max(w,h),Math.min(devicePixelRatio,1.81,Math.sqrt(2250000/(w*h)))*scale)
   renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false)
   cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 resize()
 const finishFaces=prepareFaces()
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const textures=textureBatch()
 prepareFood([slicesAtlas,vegetableAtlas,crepeAtlas],textures.load)
 // Start the hero's fur and rig as soon as the model arrives, while
 // the rest of the city is still downloading and decoding.
 const [pip,pan,materials,indoorMaterials,cook,patissiere,handShapes,pegase,windows,cast]=await Promise.all([
   model(loader,avatar,vertexSteps).then(gltf=>character(gltf.scene)),
   model(loader,copper),scans(textures.load),palette(textures.load),model(loader,chef),model(loader,baker),
   model(loader,grips),model(loader,triumph),apartments(),guests(loader)
 ])
 materials.pane=windows.pane
 const render=lens(renderer,true,indoorMaterials)
 onStep(24)
 pip.root.traverse(o=>{if(o.isMesh)indoorMaterials.light(o.material,'actor')})
 const regions=motionTags(pip.root,pip.tail)
 onStep(30);await pause()
 const city=new T.Group();city.name='Paris';scene.add(city)
 const k=kit(city),weatherPass=weather(scene,map)
 const facades=architecture(city,map,k,materials)
 const riverfront=embankment(scene,map,materials,pegase.scene)
 await pause();onStep(39)
 const tracks=footprints()
 const animateCord=landmarks(city,map,k,materials)
 const montmartre=basilique(scene,map,materials)
 const eiffel=ironLady(scene,materials),panorama=vista(scene,map),park=gardens(scene,map,materials)
 const fabric=winter(city,map,materials,tracks)
 const animateCanvas=tension(city)
 atSign(laneX(17.46),17.46)
 const updateLOD=k.close()
 onStep(48);await pause()
 const house=restaurant(scene,indoorMaterials,pan.scene,materials)
 await pause();onStep(57)
 const sky=new T.HemisphereLight(0xffedde,0xf69469,.692)
 const moon=new T.DirectionalLight(0xffdfb9,.52)
 moon.castShadow=true
 Object.assign(moon.shadow.camera,{top:1.8,bottom:-1.8,left:-1.8,right:1.8,near:.05,far:50})
 moon.shadow.mapSize.set(1536,1536);moon.shadow.bias=-.000049;moon.shadow.normalBias=.002;moon.shadow.radius=2.26
 const lantern=new T.PointLight(0xffa452,8.06,6.659),nightLight=new T.PointLight(0xffb65c,8,7.8)
 const fill=new T.PointLight(0xffefd8,0,4.5)
 const bounce=new T.PointLight(0xffb578,0,5.4)
 const rim=new T.PointLight(0xa4d5ff,0,4.6)
 const cabinLights=passengerLights(lantern,nightLight,bounce,rim,fill,sky,moon)
 moon.position.set(-2.3,12.6,4.651)
 scene.add(sky,moon,moon.target,lantern,nightLight,fill,rim,bounce)
 const highlight=C(0xffdaa3)
 const sourceColor=C(0xffdeb8),sourcePoint=V()
 const highFog=C(0x364777),nightFog=C(0x526897),sunFog=C(0xffbe8c),cold=C(0x9ebeff),warm=C(0xffaa66)
 const skyCold=C(0xadc5ff),skyWarm=C(0xffdbbe)
 scene.fog=new T.FogExp2(nightFog,.004)
 const origin=V(0,17,17)
 primeProbes(renderer,scene,cam)
 const staff=brigade(scene,indoorMaterials,cook.scene,patissiere.scene,handShapes.scene,cast.palms)
 const bunch=bunchOfChives(scene,indoorMaterials)
 const washScene=bubbles(scene,indoorMaterials)
 const taste=tasting(scene,indoorMaterials,staff.tools.market,house.glaze),morsel=handful()
 const meeting=watchVisitor()
 const tasteLight=aromatics(scene)
 const underSoup=beneath(scene,indoorMaterials,staff.tools.market,pip)
 onStep(61);await pause()
 const dinner=reception(scene,indoorMaterials,cast,map)
 finishFaces?.()
 const read=reading(dinner)
 const cull=visibility(scene,cam,moon)
 staff.update({pos:origin},false)
 // Never draw the entire urban area into each face of the interior probes.
 weatherPass(cam,0,1,canvas.height,true)
 riverfront(origin,1,0);updateLOD(origin,1);facades(1,origin);eiffel(origin,0,1,canvas.height)
 montmartre(origin,1);panorama({room:'kitchen',pos:origin},1,canvas.height);park(origin,1)
 cull(origin,'kitchen',true)
 await textures.ready()
 await pause();onStep(66)
 windows.prepare(renderer)
 // The probes need unshadowed light. Keep the same shader variants as
 // gameplay, allocate the depth sampler once and set its influence to zero.
 // Disabling shadows globally links a second program for every material.
 const intensity=moon.shadow.intensity
 moon.shadow.intensity=0
 renderer.shadowMap.autoUpdate=false
 renderer.shadowMap.needsUpdate=true
 house.glass.capture(renderer,scene,(eye,night)=>{
   const p=eye.position
   facades(night,p);weatherPass(eye,0,night,960,false)
   panorama({room:'',pos:p},night,960);eiffel(p,0,night,960)
   montmartre(p,night)
   scene.fog.color.copy(sunFog).lerp(nightFog,night)
 })
 weatherPass(cam,0,1,canvas.height,true)
 panorama({room:'kitchen',pos:origin},1,canvas.height);eiffel(origin,0,1,canvas.height)
 facades(1,origin)
 onStep(72);await pause()
 house.bake(renderer)
 moon.shadow.intensity=intensity
 renderer.shadowMap.autoUpdate=true
 await pause();onStep(79)
 scene.add(pip.root)
 // The planar mirror can use the coloured undercoat. Strands are resolved in
 // the player's camera, independently of the half-scale reflection.
 pip.root.traverse(o=>{if(o.name.startsWith('Groom '))o.layers.set(1)})
 const reflection=reflections(scene,materials,renderer,indoorMaterials)
 const contact=contacts(scene)
 const prints=tracksOnLinen(scene,indoorMaterials)
 const linePoints=new Float32Array(3*19)
 const cordGeom=new T.BufferGeometry()
 cordGeom.setAttribute('position',new T.BufferAttribute(linePoints,3).setUsage(T.DynamicDrawUsage))
 const cord=new T.Line(cordGeom,new T.LineBasicMaterial({color:new T.Color(2.31,1.47,.41)}))
 cord.frustumCulled=false;scene.add(cord)
 const anchorRing=new T.Mesh(new T.TorusGeometry(.126,.016,6,21),new T.MeshBasicMaterial({color:new T.Color(3.7,1.65,.46)}))
 scene.add(anchorRing)
 const target=V(),projected=V(),paw=V(),temp=V(),lastPos=V(0,-999)
 const chefLens=humanLens(map)
 const positionCamera=followArm(map),fitRoof=hipRig(map)
 const chase=framingRig(),compose=stationCamera(kitchenLook)
 let stairsLift=0,stairFlight=0
 let distance=.69,focus=.69,ready=false,tailPose=0,autoTilt=0,roofGuide=1,bankPan=0,fastRun=0,bodyPitch=0,interiorLens=1,hero=heroSize,climbing=0
 const profiler=new URLSearchParams(location.search).has('trace')?costTrace(scene,cam):null
 function draw(r,dt,night=1,paint=0,hard=false,blur=true){
   if(r.pos.x<-4.03&&r.pos.x> -23.611&&Math.abs(r.pos.z)<2.77)dinner.corridor.advance(r)
   const p=r.pos,t=r.clock,indoors=!!r.room
   let room=r.room,salon=room==='dining'||room==='lobby'||room==='lift'
   animateCanvas(r.impact)
   animateCord(r.tension)
   hard=hard||!ready||lastPos.distanceToSquared(p)>25
   ready=true
   const roof=p.y>10,glide=r.ground||r.walling?0:1,holding=!!r.rope
   const cross=holding&&r.rope.across,caught=cross&&r.rope.caught
   const cable=cross?r.rope.reach:ease(.518,1,r.released),hang=holding&&!cross?ease(0,.141,r.rope.age):0
   const catchGap=cross&&!caught?Math.max(0,p.z-r.rope.entry.z):null
   const duck=cross?(caught?1-ease(-.973,-.437,r.rope.angle):ease(.314,.063,catchGap)):0
   const lean=holding?.86*Math.cos(r.rope.age*3.73):0
   const gait=r.stride,air=r.walling?0:glide
   const ground=r.ground&&!r.walling?r.groundY:null
   const graded=r.surface==='street'&&r.groundY>0
   const shaped=r.supportBlock?.snowKind||r.supportBlock?.berth||r.supportBlock?.cap||r.supportBlock?.drift||r.supportBlock?.tube||r.supportBlock?.brow||r.supportBlock?.rise
   // The tail can straddle the drain, the sloping gallery and a terrace
   // in the same step. Test the surface under each link during flight too.
   const roofFlight=p.z>=52.87&&p.z<88.35&&Math.abs(p.x)<6.112&&p.y>22.44&&p.y<23.82
   const support=roofFlight?map.near(p.x,p.z).filter(b=>b.drift||b.tube):null
   const crown=letterFlight(p.x,p.y,p.z)
   const sail=map.rails[2]
   const silk=p.y>sail.top-.26&&p.y<16.839&&p.z>sail.z1-.08&&p.z<sail.z0+.41&&Math.abs(p.x)<sail.r+.23
   const riding=r.ground&&r.supportBlock?.carrier?dinner.corridor.surface(r.supportBlock):null
   // A trailing foot can touch the curved shoulder in the last frame
   // of descent, just before the centre of mass takes the load.
   const landingSurface=!r.ground&&r.supportBlock?.carrier&&r.vel.y<0&&p.y-r.groundY<.058?
       dinner.corridor.surface(r.supportBlock):null
   const detailed=crown?atSign:silk?fabric:landingSurface
   const roofAt=roofFlight?(x,z)=>{
      let top=-Infinity
      for(const b of support){
         if(x<b.l||x>b.r||z<b.n||z>b.s)continue
         const h=roofY(b,x,z)
         if(h<=p.y+.092){
            const surface=h===b.top&&b.drift==='home'?h+lap(b,z):h
            top=Math.max(surface,top)
         }
      }
      return Number.isFinite(top)?top:ground
   }:null
   const surfaceAt=(x,z)=>{
     const pressed=r.interaction.current
     if(pressed?.type==='spring')return pressed.t<.342?ground:springSurface(pressed,x,z)??ground
     if(riding)return riding(x,z)??ground
     if(plank?.basket)return plank.surface(x,z,ground)
     if(detailed){
        const level=detailed(x,z)
        if(level!==null)return level
        if(crown)return ground
     }
     if(stair)return stair.surface(x,z)
     if(r.rail){
       const level=sheetAt(r.rail,x,z)
       return level!==null?level:ground
     }
     if(roofAt)return roofAt(x,z)
     if(graded)return elevation(x,z)
     if(shaped)return roofY(r.supportBlock,x,z)
     if(!r.ride&&indoors&&ground!==null){
       if(house.dishAt.near(x,ground,z))return house.dishAt(x,z)
       const below=r.support(x,ground,z)
       // The rolled steel finish sits half a millimetre proud of the cabinet.
       const y=below.floor+(below.kind==='counter'&&below.floor>base+.89&&below.floor<base+.99?.0005:0)
       if(Math.abs(y-ground)<.065||y<ground)return plank?plank.surface(x,z,y):y
     }
     return ground
   }
   // The feet can step off the pass while the tail is still crossing
   // the porcelain rim. Keep the dish available during that short drop.
   // Keep contacts on the rolled section, even as the hips bank over
   // the upper wall. Fingers extend beyond the centre of the palm.
   const bankLimit=r.rail?.kind==='chute'?(x,z,limit)=>{
      const g=trackAt(r.rail,z),dx=x-g.x,L=limit*g.width
      const q=Math.abs(dx)/L
      if(q<.79)return x
      return g.x+Math.sign(dx)*L*(.79+.21*Math.tanh((q-.79)/.21))
   }:null
   const tailSurface=(riding||landingSurface)?.tail|| (room==='kitchen'?tailBench(map.near,house.dishAt,base,ground??p.y):null)
   tailPose=hard?+r.sliding:mix(tailPose,+r.sliding,1-Math.exp(-17.26*dt))
   const action=actionPose(r,tailPose,air)
   // A slide rotates the body across the fall line. Measure the two
   // tangents under its feet in that rotated coordinate frame.
   const onSign=crown?ease(16.69,17.356,p.z)*(1-ease(17.544,17.963,p.z)):0
   const clothRun=silk&&r.ground&&r.surface==='canvas'
   if(onSign)action.tuck*=1-.98*onSign
   if(clothRun)action.wind*=.478
   const heading=r.facing+action.skid
   const stair=staircase(r,heading)
   const plank=riding?ridePads(r,riding,heading):room==='kitchen'?basketStep(r,house.pieces)||plateStride(r,heading,house.dishAt)||boardStride(r,heading):null
   const shell=fitRoof(r,heading),hip=shell?.pose?shell:null
   const sx=Math.sin(heading),sz=-Math.cos(heading)
   const slope=hip?hip.pitch:stair?stair.pitch:plank?plank.pitch:r.ground&&(shaped||graded||r.rail)?Math.atan2(surfaceAt(p.x+sx*.063,p.z+sz*.063)-surfaceAt(p.x-sx*.063,p.z-sz*.063),.126):0
   const banked=r.supportBlock?.drift==='inlet'&&p.z>59.669&&p.z<66.867
   const crossSlope=r.ground&&(r.rail||banked)?Math.atan2(surfaceAt(p.x-sz*.056,p.z+sx*.056)-surfaceAt(p.x+sz*.056,p.z-sx*.056),.112):0
   const aerial=clamp(r.vel.y*.068,-.71,.77)
   const stretch=mix(aerial,1.043,action.hunt)
   const unwind=mix(aerial,2.514,ease(.686,.973,r.afterGrip))
   let desiredPitch=r.walling?Math.PI*.5:cross?mix(stretch,Math.PI/2+r.rope.angle,cable):air&&r.afterGrip?unwind:holding?.68+lean*.56:r.diving?-1.09:air?mix(aerial,1.324,action.sill):slope+.041*Math.sin(gait)*r.moving-.171*action.burst-.19*r.landing+.018*tailPose+.094*action.brake+.049*action.bank+.089*action.spray
   if(action.tuck)desiredPitch=mix(desiredPitch,.147+.269*r.afterGrip,action.tuck*.917)
   // Compress through the middle of the short step on the enamel rim.
   const brace=r.takeoff?Math.sin(Math.PI*clamp(r.takeoff.time/.131)):0
   if(crown&&!r.walling)desiredPitch=mix(desiredPitch,-.091-.042*brace,onSign)
   if(r.toss===1&&air)desiredPitch=mix(desiredPitch,.105,ease(.412,.581,r.fallTime))
   if(clothRun)desiredPitch=.833*slope+.087+.126*r.landing
   // Relax the torso into flight instead of snapping it to the take-off
   // tangent. On the wire the grip solver needs the exact pendulum angle.
   const rate=clothRun?31:r.ground?64:cross?20.1:24.4
   bodyPitch=hard||r.walling||caught?desiredPitch:mix(bodyPitch,desiredPitch,1-Math.exp(-dt*rate))
   const pitch=hip?hip.pitch:bodyPitch
   const jump=air?1:0,walking=r.moving
   interiorLens=hard?Number(indoors):mix(interiorLens,Number(indoors),1-Math.exp(-dt*8.1))
   climbing=hard?+r.walling:mix(climbing,+r.walling,clamp(19*dt))
   const limit=r.ride?Infinity:headroom(map,p,sx,sz)
   const readyToStand=r.stand*(1-ease(.037,.51,hip?.tilt||0))*(1-climbing)*(1-tailPose)*ease(.146,.248,limit)
   const bend=r.bend*readyToStand
   const paddling=r.broth?.upright||0
   const standing=Math.max(readyToStand*(1-.69*bend),paddling*.936)
   const deposits=r.interaction.residue
   const scrub=deposits.wipe||deposits.bath
   const beat=idleBeat(scrub?9.26+(deposits.wipe?1.319*scrub:Math.min(.606,scrub)+Math.max(0,scrub-.603)%.613):r.rest)
   const wash=beat.wash*standing*(1-r.sniff)
   const bob=walking*(.025*Math.sin(gait*2-1.066)+.013*Math.cos(gait+.136))+.008*Math.sin(t*3.6)
   const skitter=indoors&&!r.ride&&!r.walling&&!stair?walking*(1-air)*(1-standing)*ease(.491,1.432,r.pace)*ease(.187,.241,limit):0
   const scuttle=scurryBody(gait,skitter)
   const height=mix(hero*(pelvisY(standing)+bob+scuttle.lift-.063*r.landing-.021*brace+(clothRun?.027+.061*r.landing:0)-.106*tailPose+.046*Math.abs(action.carve)+.038*action.brake+.033*action.spray+climbing*.17),offset,cable)
   temp.set(p.x,stair?.floor??plank?.height??p.y,p.z)
   if(hip)temp.copy(hip.pivot).addScaledVector(hip.normal,height)
   else temp.y+=height
   const y=temp.y+(r.broth?.bob||0)
   const counterJump=r.fromCart?ease(0,.104,r.fallTime)*(1-ease(.202,.382,r.fallTime)):0
   const tandem=r.chef?.mounted
   if(tandem)staff.update(r,true,hard)
   const perched=tandem?onBoard(r,staff.hands):pinPose(r)||chivePose(r)||leanOnGlass(r)||valvePose(r)||soapPose(r)||dialPose(r)
   if(perched?.roller)perched.y=y+.0078*perched.roller.hold
   const event=r.interaction.current,carrying=!!r.interaction.provision&&(room==='kitchen'||room==='dining')
   const hold=carrying?(event?.collect?ease(.463,.711,event.t):event?.fromMouth?1-ease(.569,.852,event.t):1):0
   const bite=morsel(event)
   pip.drive({free:true,deposits,sleep:event?.sleep||0,lookUp:event?.look||0,bite,whiff:event?.react,flavour:tasteNote(event),
     chirp:r.interaction?.reprimand&&!r.interaction.reprimand.stolen&&!r.interaction.reprimand.leave?r.interaction.reprimand.age:null,
     accord:event?.notes,morsel:event?.type==='taste'?event.t:0,collect:event?.collect,hold,soaked:r.broth?.wetness||0,x:temp.x,y,d:-temp.z,size:hero,stair,plank,hip,hipSolid:shell?.roof,crockery:riding?.posts|| (indoors?crockery(map.near,p):null),roofAt,soft:detailed,tailFloor:crown?tailAtSign:plank?.basket?surfaceAt:tailSurface,clothRun,onSign,floor:plank?.basket?plank.height:stair?.floor??ground,surfaceAt,footY:p.y,dt,hard,carry:!!r.ride||!!riding,
    bankLimit,beat,wash,counterJump,skitter,rise:plank?.rise||0,scurry:room==='kitchen'||room==='dining',...action,
    amber:night*ease(14.121,16.18,p.y)*(1-ease(21,23.06,p.y))*ease(11.816,16,p.z)*(1-ease(26.96,32.5,p.z))*(1-ease(1.19,4,Math.abs(p.x-laneX(p.z)))),
    onRim:r.supportBlock?.narrowRim&&r.ground?standing+.69*bend:0,dishAt:house.dishAt,dish:r.atDish,plantedYaw:-heading-.663*counterJump-1.473*action.tuck,yaw:-heading-.663*counterJump-r.noseTurn*bend+.414*bend-1.473*action.tuck,turn:r.turn,bend,taste:r.taste,inhale:r.inhale,surprise:r.surprise,anchor:r.rope?.a,roll:hip?hip.roll:-r.turn*(clothRun?.067:.193)+crossSlope*(clothRun?.96:banked?.695:tailPose)-.179*action.tuck,pitch:mix(pitch+scuttle.pitch+.314*counterJump,uprightPitch,standing),hang:0,wire:cable,held:caught,gripWidth,catchGap,duck,slide:tailPose,trough:r.rail?.kind==='chute',
    flight:r.fallTime,vertical:r.vel.y,clearance:p.y-r.groundY,dive:r.diving,
    gait,trot:walking*(1-tailPose)*(1-air),airborne:jump,play:standing*.844,stand:standing,speed:r.speed,pace:r.pace,wall:r.wall,sniff:r.savour,interest:r.sniff*(1-r.taste)*(1-r.savour),climbing:Math.max(climbing,hip?.anticipation||0),grab:hang,glide:air*(1-hang),...perched,...swimPose(r)},t)
   const pace=clamp((Math.max(r.speed,r.launchSpeed)-1.59)/14),portrait=cam.aspect<.76
   // Frame the station on arrival. Upon the first free look transfer the
   // offset to the player's controls without moving the lens abruptly.
   const reveal=ease(0,1,r.opening||0),wide=ease(1.28,1.53,cam.aspect)
   const tall=1-ease(.612,.969,cam.aspect)
   // A sniff at the window station turns the lens to the passing tray.
   // The angle remains independent of the animal's locomotion heading.
   const counter=ease(0,1,r.atWindow||0)
   const lensFrame=chase(r,tall,dt,hard)
   const wideAngle=mix(54.912,51.66,interiorLens)+pace*7.732+(portrait?7.22:0)+(r.diving?5:0)
   const fov=wideAngle-10.98*lensFrame.compression+10.25*lensFrame.width
   const aim=compose(r,reveal,counter,bend,tall,wide,fov,dt,hard)
   if(hip){
      aim.x+=hip.delta.x+hip.normal.x*.071
      aim.z+=hip.delta.z+hip.normal.z*.071
      aim.y+=hip.delta.y-.064*hip.tilt
   }
   let {angle:yawOffset,tilt:tiltOffset,boom}=aim
   // Track the jump in an arc. The handoff follows distance to the wire
   // and the actual swing, so early release and changes of speed still work.
   const path=cross?r.rope.flightProgress:0
   const caughtArc=caught?ease(-.97,1.066,r.rope.angle):0
   const framing=r.manual>.001?0:ease(.129,.944,Math.cos(r.yaw))
   const closeShot=(cross?ease(.677,.998,path):ease(.39,.99,r.released))*framing
   const pan=cross?-.034*ease(.371,.989,path)-.041*ease(.347,1,caughtArc):
     r.afterGrip?-(.282+.031*Math.sin((1-r.afterGrip)*4.42))*ease(.623,.96,r.afterGrip):0
   if(r.manual>.001&&Math.abs(bankPan)>.00001){r.yaw+=bankPan;bankPan=0}
   bankPan=hard?pan*framing:mix(bankPan,pan*framing,1-Math.exp(-dt*22.1))
   yawOffset+=bankPan+lensFrame.angle
   boom*=lensFrame.reach*Math.tan(wideAngle*Math.PI/360)/Math.tan(fov*Math.PI/360)
   const race=indoors||r.walling||holding||r.diving?0:walking*ease(4.58,8.94,r.speed)*(1-tailPose)*(1-.74*air)*framing
   fastRun=hard?race:mix(fastRun,race,1-Math.exp(-dt*11.48))
   const idleArm=mix(.508+.217*standing-.188*tailPose-.144*fastRun,.518+.098*readyToStand,interiorLens)
   const ideal=mix((portrait?1.235:1)*idleArm*r.zoom*(1+.214*pace+.046*climbing+.173*Math.max(air,ease(1,9,r.launchSpeed),r.surface==='canvas'?r.landing:0)*(1-cable)),(portrait?.419:.52)*r.zoom,closeShot)
   const stairLag=hard?1:1-Math.exp(-dt*14.321)
   stairFlight=mix(stairFlight,stair?.amount||0,stairLag)
   const stairY=(stair?.height??plank?.height??p.y)-p.y+stairFlight*.049
   const targetY=p.y+stairY+mix(Math.min(limit*.481,(indoors?.101:.091)-.017*tailPose+.033*fastRun+.061*readyToStand-.024*bend+.053*climbing+(r.zoom-1)*.077
     +aim.y),.091,closeShot)
   // Smoothed vertical contact, lateral tracking in player coordinates.
   const trackSwing=framing*(cross?ease(.034,.587,path):ease(.12,.779,r.afterGrip))
   // Keep the boom centred on the falling body as the canvas reverses
   // the horizontal velocity. Damping in world space would overshoot.
   const onCloth=r.toss?ease(8.292,9.476,p.z)*(1-ease(10.894,13.923,p.z)):0
   const f=hard?1:1-Math.exp(-dt*(36.7+pace*54.1))*(1-trackSwing)*(1-onCloth)
   // Integrate chase motion relative to the athlete through a ballistic
   // arc. The camera follows the translation and damps the smaller changes
   // in local head height. Damping world Y alone causes a kick at take-off.
   const followY=air||r.walling||hip||r.supportBlock?.cap
   const flow=hard ? 0 : followY ? .947 : Math.max(tailPose*.758,ease(.123,.396,r.landing)*.943)
   const carryY=target.y+mix(flow,.977,stairFlight)*(p.y-lastPos.y+stairY-stairsLift)
   stairsLift=stairY
   const lift=hard?1:1-Math.exp(-dt*(22.478+Math.abs(r.vel.y)*1.21))*(1-.76*trackSwing)
   const rise=targetY-lensFrame.drop+ease(.086,.817,pitch)*air*(1-cable)*.019
   target.set(mix(target.x,p.x+aim.x,f),mix(carryY,rise,lift),mix(target.z,p.z+aim.z,f))
   if(Math.abs(target.y-targetY)>.086)target.y=targetY+Math.sign(target.y-targetY)*.086
   const fromLane=Math.abs(p.x-laneX(p.z))
   const forward=ease(.57,.94,Math.cos(r.yaw))*(1-ease(1.93,5,fromLane))*(1-ease(.014,1.29,r.manual))
   let cue=.182*ease(50,59,p.z)*(1-ease(71,76,p.z))
   if(p.z>27)cue+=.449*ease(28,36,p.z)*(1-ease(49,60,p.z))
   if(p.z>7&&p.z<24)cue+=.134*(1-ease(16,22,p.z))*ease(7,13,p.z)
   let shift=indoors?.111*walking*(1-standing):.041-.103*walking*(1-tailPose)+.17*tailPose
   if(climbing>.01)shift-=climbing*.223
   if(paddling>.001){
      shift=mix(shift,.553-r.pitch,paddling)
      boom*=1-.179*paddling
   }
   if(riding){
      const angle=r.supportBlock.kind==='cloche'?.274:.313
      shift=Math.max(shift,angle-r.pitch)
   }
   if(stair){
      const tilt=mix(-stair.incline*.324+.052,.724-stair.incline*.334,stair.descent)
      shift=mix(shift,tilt-r.pitch*.873,stair.amount)
   }
   let hint=(cue*forward+shift)*(1-ease(.05,1.2,r.manual))
   autoTilt=hard?hint:mix(autoTilt,hint,(1-ease(.17,1.2,r.manual))*(1-Math.exp(-dt*9.77)))
   const onChute=tailPose*(1-ease(.08,1.4,r.manual))
   const guide=1-ease(.026,1.021,r.manual)
   roofGuide=hard?guide:mix(roofGuide,guide,1-Math.exp(-dt*11.68))
   const desiredTilt=clamp(r.pitch+tiltOffset+autoTilt,-.76,1.355)
   const normalTilt=mix(desiredTilt,Math.max(shell?.look||-.76,desiredTilt),roofGuide)
   // Duck under the flex on the outward swing. Ease back to the
   // running height after the last bulb has passed behind the lens.
   const under=framing*(caught?ease(.013,1.048,r.rope.angle):ease(.81,.959,r.afterGrip))
   const guided=mix(mix(normalTilt,.199+.643*Math.max(0,-slope),onChute),.028+.031*Math.sin(bankPan*3),closeShot)+lensFrame.pitch-.449*under
   const tilt=r.manual?clamp(guided,-.82,1.42):guided
   if(r.ride)target.y=targetY
   if(caught||r.released)target.y=mix(target.y,p.y+.081,closeShot)
   if(limit<.32)target.y=clamp(target.y,p.y+.042,p.y+limit-.041)
   // At street height a low camera cannot move into the paving. Keep
   // the boom extended and let the framing drift up into the skyline.
   const minTilt=Math.asin(clamp((elevation(p.x,p.z)+riverBottom(p.z)+.044-target.y)/(ideal*boom),-.999,0))
   const streetLook=indoors?0:clamp(minTilt-tilt,0,graded?.776:.281)
   distance=positionCamera(cam,target,r,tilt+streetLook,ideal*boom,limit,dt,hard,yawOffset)
   // In the S bend, looking ahead too far places the eye outside the
   // channel. Re-centre the boom inside the rolled lip on its way around.
   // A deliberate orbit always retains the full range of motion.
   if(r.sliding&&r.rail?.zone==='grand'&&p.z>40&&p.z<48.739){
      const c=trackAt(r.rail,cam.position.z)
      const dx=cam.position.x-c.x
      const pull=ease(40.16,41.961,p.z)*(1-ease(46.02,48.739,p.z))*forward
      cam.position.x+=pull*(.541*c.width*Math.tanh(dx/(c.width*.638))-dx)
   }
   if(p.y>11&&fromLane<5.71&&p.z<80&&p.z>7.3){
     for(const o of map.rails){
       if(p.z<o.z1-3.23||p.z>o.z0+3.23)continue
       const current=sheetAt(o,p.x,p.z)
       if(current!==null&&p.y<current-.33||current===null&&p.y<trackAt(o,p.z).y-.43)continue
       for(let j=8;j>0;j--){
         const progress=j/8
         temp.copy(target).lerp(cam.position,progress)
         const y=sheetAt(o,temp.x,temp.z)
         if(y!==null)cam.position.y+=Math.max(0,(y+.046-temp.y)/progress)
       }
     }
   }
   cam.lookAt(target)
   cam.rotateX(streetLook)
   cam.rotateZ(lensFrame.bank-r.turn*.019*(holding?1.79:1)+tailPose*(.043*Math.sin(p.z*.438)+.053*r.turn))
   cam.fov=mix(fov+aim.extra,portrait?63.75:48.7,closeShot)
   cam.near=indoors?.009:mix(.023,.041,ease(40,191,p.y))
   lensFrame.x+=aim.shiftX
   lensFrame.y+=aim.shiftY-.084*under
   const welcome=r.introduction&&!tandem
   const at=welcome?greetLens(cam,lensFrame,target,r,tall):target
   let detail=tandem?0:underLens(cam,lensFrame,at,r,tall,pip)||balanceLens(cam,lensFrame,at,r,tall)||dinnerLens(cam,lensFrame,at,r,tall)||equipmentLens(cam,lensFrame,at,r,tall)
   if(!tandem&&r.interaction.reprimand)detail=sternLens(cam,lensFrame,at,r,tall,detail)
   if(!detail&&welcome)detail=cam.position.distanceTo(at)
   project(cam,lensFrame)
   pip.root.visible=detail>0||distance>.058
   if(!tandem&&(room==='kitchen'||room==='dining'))chefLens.remember(cam,detail||distance)
   let kitchenFocus=tandem?chefLens(r,cam,staff,pip,dt,hard,distance):detail
   const service=r.cooking.following?servingLens(r,cam,dinner.runner,tall):null
   if(service){
      room=service.room;salon=room==='dining'
      kitchenFocus=service.focus;hard=hard||service.cut
      pip.root.visible=false
   }
   const book=read(r,cam,dt,hard)
   if(book?.cut)hard=true
   if(book?.focus){
      kitchenFocus=book.focus
      pip.root.visible=false
   }
   const slip=house.checks(r,cam)
   if(slip?.cut)hard=true
   if(slip?.focus){
      room='kitchen';salon=false;kitchenFocus=slip.focus;pip.root.visible=false
   }
   if(r.inspection){
     const {eye,at,field=38,hide=true}=r.inspection
     cam.position.fromArray(eye)
     cam.lookAt(...at)
     cam.fov=field
     cam.updateProjectionMatrix()
     focus=cam.position.distanceTo(temp.fromArray(at))
     pip.root.visible=!hide
   }
   bunch(r,perched?.pulling)
   if(tandem){
      meeting(r.chef,staff.linguini.face,pip)
      staff.shade(r.chef,pip)
      staff.linguini.face.hat.frame(cam)
   }
   staff.curls(pip,perched?.steering,t)
   contact(pip,r,stair?0:slope,surfaceAt,house.dishAt,stair?.clearance||0)
   tracks.update(r,pip,hard)
   prints(r)
   cord.visible=holding&&!cross;anchorRing.visible=holding&&!cross
   if(holding&&!cross){
     pip.grip(paw)
     const a=r.rope.a
     anchorRing.position.copy(a);anchorRing.quaternion.copy(cam.quaternion)
     for(let i=0;i<19;i++){
       const k=i/18
       linePoints[i*3]=mix(paw.x,a.x,k);linePoints[i*3+2]=mix(paw.z,a.z,k)
       linePoints[i*3+1]=mix(paw.y,a.y,k)-4*k*(1-k)*.066
     }
     cordGeom.attributes.position.needsUpdate=true
   }
   petalWind(t)
   riverfront(p,night,t);montmartre(p,night);park(p,night);panorama(r,night,canvas.height);eiffel(p,t,night,canvas.height);weatherPass.trail(r,dt,canvas.height,hard,pip.joints,tracks.strikes);updateLOD(p,night);facades(night,p);weatherPass.aroma(pip,r);weatherPass(cam,t,night,canvas.height,indoors);house.update(p,room,t,night,cam,r)
   scene.fog.color.copy(sunFog).lerp(nightFog,night).lerp(highFog,night*ease(39,211,p.y))
   scene.fog.density=mix(.00337+night*.00018,.000982,ease(36,214,p.y))
   // Daylight fades across the covered sill. Integrate the colour and
   // radius of the key with the same spatial weight as the exposure.
   // Sampling position keeps a slow walk, a vault and a reverse orbit
   // consistent. Other entrances have their own enclosed illumination.
   const windowBand=room!=='lift'&&room!=='lobby'&&p.x>west&&p.x<east&&Math.abs(p.z)>depth-.97&&p.y>base-.24&&p.y<base+ceiling-.025
   const lightMix=windowBand?1-ease(depth-.814,depth+.914,Math.abs(p.z)):Number(indoors)
   const box=r.supportBlock?.berth?1.88:mix(4.78,1.88,lightMix)
   const shadow=moon.shadow.camera
   Object.assign(shadow,{top:box,bottom:-box,left:-box,right:box,far:mix(54,11,lightMix)});shadow.updateProjectionMatrix()
   moon.shadow.normalBias=mix(.0032,.00089,lightMix);moon.shadow.bias=mix(-.000062,-.000155,lightMix)
   const seated=r.cooking.tableEar
   moon.target.position.copy(service?.aim||pip.root.position)
   if(seated)moon.target.position.lerp(seated.aim,seated.weight)
   moon.color.copy(warm).lerp(cold,night)
   moon.position.set(p.x+8-23*(1-night),p.y+18-7*(1-night),p.z-14)
   moon.intensity=mix(3.3,1.57,night)
   sky.color.copy(skyWarm).lerp(skyCold,night)
   sky.intensity=mix(1.85,1.071,night)
   sky.groundColor.set(0xcc796a)
   bounce.color.set(0xffb578)
   bounce.position.set(p.x-1.61,p.y+1.237,p.z-.53);bounce.intensity=roof?1.845:4.11
   fill.position.copy(cam.position).lerp(moon.target.position,.196);fill.position.y+=.153
   const runLens=clamp(.83*action.racing+.406*fastRun+.341*tailPose)*(1-interiorLens)*(1-ease(.016,1.121,r.manual))
   focus=r.inspection?focus:kitchenFocus||cam.position.distanceTo(pip.root.position)*aim.focus+(.147+.193*action.burst)*runLens
   fill.color.set(0xc1d1ff);fill.intensity=.573*clamp(focus*focus,.031,1)
   rim.position.set(p.x+.43,p.y+.593,p.z-.706);rim.intensity=.731
   rim.color.set(0xb3c9ff)
   if(lightMix<1&&p.z>5.98&&p.z<11.8&&Math.abs(p.x)<3.97&&Math.abs(p.y-16.93)<2.7){
     const light=1-ease(7.32,11.8,p.z)
     bounce.color.set(0xffa354);bounce.position.set(.53,17.799,7.029)
     bounce.intensity=2.693+light*3.311
     rim.color.set(0xffedcc);rim.intensity=1.304
     if(p.y<16.46){
        const upper=1-ease(15.82,16.46,p.y)
        rim.position.y+=upper*.956;rim.position.z+=upper*.617
        rim.intensity*=1-.621*upper
     }
   }
   if(lightMix>0){
     const w=lightMix
     moon.position.lerp(sourcePoint.set(p.x-1.296,p.y+2.246,p.z+1.073),w)
     moon.color.lerp(sourceColor.set(0xffe8c7),w);moon.intensity=mix(moon.intensity,salon?.741:.843,w)
     sky.color.lerp(sourceColor.set(salon?0xffdfb7:0xffe3cc),w)
     sky.groundColor.lerp(sourceColor.set(salon?0x994b47:0xba7f65),w)
     sky.intensity=mix(sky.intensity,salon?.364:.479,w)
     bounce.position.lerp(sourcePoint.set(p.x-1.362,p.y+1.017,p.z-1.189),w)
     bounce.color.lerp(sourceColor.set(0xffb578),w)
     bounce.intensity=mix(bounce.intensity,.896,w)
     fill.color.lerp(sourceColor.set(0xffecd6),w)
     fill.intensity=mix(fill.intensity,.519*clamp(focus*focus,.031,1),w)
     rim.color.lerp(sourceColor.set(salon?0xffcf93:0x96c4ff),w)
     rim.intensity=mix(rim.intensity,.614,w)
     if(room==='lobby'||room==='lift'){
       bounce.position.set(-9.88,p.y+1.776,room==='lobby'?7.72:5.224)
       bounce.intensity=room==='lobby'?4.1:3.36;bounce.color.set(0xffc78e)
       sky.intensity=.614
     }
   }
   if(!indoors&&p.z<57&&p.z>25&&fromLane<3.8){rim.intensity=.471;fill.intensity*=.727}
   // Spill from the overhead lamps and the projecting brass letter.
   // Reuse the two portrait lights rather than adding per-bulb passes.
   const lineLight=ease(12.91,15.26,p.z)*(1-ease(26.4,32.27,p.z))*
       (1-ease(1.37,4,fromLane))*ease(12.6,15.99,p.y)*(1-ease(20.4,21.99,p.y))
   if(lineLight){
      const flash=ease(20,21.51,p.z)*(1-ease(22.15,24.55,p.z))
      const glow=lineLight*(1.91+.773*flash)
      rim.intensity+=glow
      rim.color.lerp(cold,lineLight)
      rim.position.set(p.x+.51,p.y+.391,p.z-.624)
      bounce.position.set(p.x-.553,p.y+.359,p.z-.423)
      bounce.intensity=.67+glow*1.338
      bounce.color.set(0xffc581)
      fill.intensity*=1+.78*lineLight
      if(flash){
         // Golden rim on both sides of the shoulders under the lamps.
         const q=flash*lineLight
         fill.intensity*=1-.104*q
         fill.color.lerp(sourceColor.set(0xffebc0),q*.693)
         rim.color.lerp(highlight,q*.882)
         rim.intensity*=1+.438*q
         bounce.intensity*=1+.197*q
      }
   }
   if(service){
     const a=service.aim
     moon.position.set(a.x-1.296,a.y+2.246,a.z+1.073)
     bounce.position.set(a.x-1.362,a.y+1.017,a.z-1.189)
     rim.position.set(a.x+.43,a.y+.593,a.z-.706)
     if(salon){rim.intensity*=.42;fill.intensity*=.68}
   }
   if(seated){
      // Keep the same key direction as at the stove. Move the warm
      // bounce across the linen and catch the curls on the far side
      // when the focus leaves the chef for a guest across the table.
      const a=seated.aim,w=seated.weight,u=Math.sin(seated.yaw),v=Math.cos(seated.yaw)
      moon.position.lerp(sourcePoint.set(a.x-1.296,a.y+2.246,a.z+1.073),w)
      bounce.position.lerp(sourcePoint.set(a.x-.861*v-.635*u,a.y+.749,a.z-.861*u+.635*v),w)
      rim.position.lerp(sourcePoint.set(a.x+.615*v+.749*u,a.y+.636,a.z+.615*u-.749*v),w)
      fill.intensity*=1-.128*w
      rim.intensity*=1+.832*w
   }
   const water=underSoup(r,cam)
   if(water?.weight>0){
      const w=water.weight
      rim.position.lerp(sourcePoint.set(p.x+.167,p.y+.258,p.z-.176),w)
      rim.color.lerp(sourceColor.set(0xffcd91),w)
      rim.intensity=mix(rim.intensity,.461,w)
      sky.intensity=mix(sky.intensity,1.063,w)
      fill.intensity*=1+1.873*w
      fill.color.lerp(sourceColor.set(0xd1e6ff),w)
   }
   if(slip?.focus){
      const {x,y,z}=cam.position
      bounce.position.set(x-.247,y+.219,z+.443)
      bounce.color.set(0xfff0e1);bounce.intensity=.735
      rim.intensity=.115;fill.intensity=.038
   }
   cabinLights(p,map.ship.float)
   if(!tandem)staff.update(r,house.kitchenVisible,hard)
   taste(r,pip,bite)
   const fragrant=tasteLight(cam,pip,r,fill,rim,slip?.focus||r.inspection)
   washScene(r,pip,cam)
   dinner.update(r,house.diningVisible,cam,hard,house.kitchenVisible)
   weatherPass.bowls(r,staff.tools,dinner.runner)
   // Feed the raised slate's lamp two centres on the actual moving
   // skeleton. Reflections below the roof use their own coverage pass.
   if(p.z>71&&p.z<90&&Math.abs(p.x)<10){
      materials.terrace.haunch.value.set(0,.026,.231).applyMatrix4(pip.root.matrixWorld)
      materials.terrace.chest.value.set(0,.032,-.249).applyMatrix4(pip.root.matrixWorld)
   }
   const mirror=reflection(r,scale,cam)
   const riverMirror=weatherPass.rivers(r,cam,scale)
   cull(p,room,false,mirror||riverMirror,!!(mirror&&riverMirror))
   profiler?.clear();renderer.info.reset()
   windows.update(renderer,cam,t,night)
   render(scene,cam,focus,lightMix,paint,hard||!blur?0:Math.max((indoors?.334:.128)*r.moving,pace),dt,room,night,regions,hard,pip.whiskers,runLens,water,fragrant)
   lastPos.copy(p)
 }
 function screen(p){
   projected.copy(p).project(cam)
   return {x:(projected.x+1)*.5,y:(1-projected.y)*.5,behind:projected.z>1||projected.z< -1}
 }
 onStep(86)
 await prime(renderer,scene,cam,onStep)
 let meter=null
 return {draw,screen,resize,apartmentStats:windows.stats,measure:outline=>{meter??=subjectMeter(renderer,cam,pip.root);return meter(outline)},profile:profiler?.report,pick:profiler?.pick,tail:()=>pip.tail.map(p=>p.toArray()),staffPose:staff.pose,crew:staff,guestPose:()=>dinner,rig:pip.joints,subject:(allKitchen=false)=>{
    // A frozen authoring pass needs the original instance rows, including
    // tiny props behind the camera that the frame budget normally excludes.
    if(allKitchen){
       const set=scene.getObjectByName('Cuisine')
       set.visible=true
       for(const obj of set.children)if(obj.isInstancedMesh)obj.visible=true
       cull(origin,'kitchen',true)
    }
    return {cam,root:pip.root,basket:r=>basketStep(r,house.pieces),plates:house.glaze.plates}
 },quality(v){scale=v;resize()},stats:()=>({prints:tracks.stats(),tris:renderer.info.render.triangles,calls:renderer.info.render.calls,res:[canvas.width,canvas.height],cam:cam.position.toArray(),distance,focus,visible:pip.root.visible})}
}
