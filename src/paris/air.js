import {plumes} from './cuisine/orders.js'
import * as T from 'three'
import {ringAt,controls} from './cuisine/flames.js'
import {random} from './map.js'
import {berth} from './seine.js'
import {cabin,stack} from './mooring.js'
import {stacks,potHeight} from './roofplan.js'
// Advected, expanding density puffs. The shape is sampled in moving noise
// coordinates, with a distinct source, wind, lifetime and rise rate per emitter.
export function vapour(scene,map,noise,uniforms){
 const rng=random(7763),smoke=[]
 const flue=(x,y,z,type,scale,n)=>{
   const base=rng()
   for(let i=0;i<n;i++)smoke.push(x,y,z,type,scale,(i+base)/n,rng(),rng())
 }
 for(const b of map.blocks)for(const c of b.chimneys){
    if(b.landmark||rng()<.287)flue(c.x,c.top+.659,c.z-.437,0,.731+rng()*.65,21)
 }
 for(const {x,y,z,count} of stacks){
   const i=count-1
   // Only the occupied chimney pots vent. Leave the two cold eastern
   // stacks clear of the view up to Sacré-Cœur.
   if(x<0||z>62.44)flue(x+.186*i,y+potHeight(i,x),z,0,(.913+rng()*.37)*(x===-2.306?.588:x===-1.508?.48:1),27)
 }
 flue(berth.x+stack,berth.y+cabin.h+3.699,berth.z,0,1.56,38)
 const vapourHeat=new Float32Array(controls.length).fill(1)
 uniforms.vapourHeat={value:vapourHeat}
 for(const [x,y,z,k] of map.house.steam){
    const site=ringAt(x,z)
    flue(x,y,z,site?-site.i-1:k<.2?2:1,k,24)
 }
 // Track a serving from the ladle to the linen. Successive locations
 // reference the same plume, so it never restarts at the hand-off.
 const servings=Array.from({length:plumes},(_,i)=>{
    flue(0,0,0,3+i,.177,36)
    return {pos:new T.Vector4(0,0,0,0),drift:new T.Vector3(),t:-1}
 })
 uniforms.hotBowls={value:servings.map(o=>o.pos)}
 uniforms.drift={value:servings.map(o=>o.drift)}
 const contact=new T.Vector4(),eddy=new T.Vector4()
 uniforms.stewSource={value:contact}
 uniforms.stewEddy={value:eddy}
 const scoop=new T.Vector4()
 uniforms.scoop={value:scoop}
 const buf=new T.InstancedInterleavedBuffer(new Float32Array(smoke),8)
 const g=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(1,1)
 g.index=plane.index;g.setAttribute('position',plane.attributes.position);g.setAttribute('uv',plane.attributes.uv)
 g.setAttribute('source',new T.InterleavedBufferAttribute(buf,4,0))
 g.setAttribute('behavior',new T.InterleavedBufferAttribute(buf,4,4))
 g.instanceCount=smoke.length/8
 const sh=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms,
   vertexShader:`
     uniform float time,night,vapourHeat[${controls.length}];
     uniform vec4 breath,hotBowls[${plumes}],scoop,stewSource,stewEddy;
     uniform vec3 drift[${plumes}];
     attribute vec4 source,behavior;
     varying vec3 tuv,tint;
     varying float density;
     void main(){
       float scale=behavior.x;
       bool city=source.w==0.;
       bool dish=source.w>1.5;
       vec3 origin=source.xyz;
       bool serving=source.w>2.5;
       float heat=1.;
       vec3 flow=vec3(0.);
       if(source.w<0.){
          heat=pow(max(0.,vapourHeat[int(-source.w)-1]),1.16);
          if(heat<.012){gl_Position=vec4(0.,0.,3.,1.);return;}
       }
       if(serving){
          int slot=int(source.w)-3;
          heat=hotBowls[slot].w;
          if(heat<.001){gl_Position=vec4(0.,0.,3.,1.);return;}
          origin=hotBowls[slot].xyz;
          flow=drift[slot];
       }
       float phase=behavior.y,spin=behavior.z,jitter=behavior.w;
       bool plate=serving||(dish&&origin.z> -6.25);
       bool whisper=plate&&scale<.12;
       bool sauce=!city&&!serving&&origin.z< -6.2&&origin.x> -3.225;
       bool broth=sauce&&origin.x< -1.915;
       bool stock=!dish&&!city;
       float u=fract(phase+time*(city?.167:whisper?.066:.155)/scale);
       float age=u*scale;
       float a=spin*6.28;
       vec2 fall=vec2(.49*sin(7.6*u+time*.93+origin.x),.28*cos(9.*u-time*.793+origin.z));
       vec2 wind=city?vec2(.449,.101):vec2(.13,.023);
       vec2 vortex=vec2(cos(a),sin(a))*jitter;
       vec3 p=origin;
       p.xz+=age*(city?3.716:.857)*wind+(fall+vortex*.714)*(city?1.391:.778)*age;
       p.xz+=vortex*(city?.126:.047)*scale;
       p.y+=age*(city?7.8:broth?1.713:sauce?2.258:1.862);
       if(plate){
          // The water vapour is most visible as it first cools. Carry a
          // cross section of the plume through successive convection rolls.
          float along=time*2.186-7.39*u+19.814*origin.z;
          float swirl=time*1.436-5.711*u+17.512*origin.x;
          vec2 roll=vec2(sin(along)+.31*cos(2.65*swirl),cos(swirl)+.33*sin(2.13*along));
          p.xz=origin.xz+(.037+.104*u)*scale*vortex
                +age*(vec2(.142,.016)+.39*roll);
          p.y=origin.y+age*(1.41-.083*cos(along));
          if(serving){
             p.xz+=vortex*(.064-.033*u);
             p-=flow*age*(.63+.98*u);
             p.y+=age*.19;
          }
          if(breath.w>.001){
            vec3 towards=breath.xyz-p;
            float draw=(1.-smoothstep(.024,.127,length(towards)))*breath.w;
            float intake=.427+.17*cos(time*16.18+u*2.41);
            p+=towards*draw*intake*smoothstep(.017,.079,u);
          }
       }
       if(stock){
          // A narrow strand and a larger billow have different vertical
          // velocities but share the convection rolling off the surface.
          float twist=time*1.714-7.55*u+1.83*origin.x;
          vec2 curl=vec2(cos(twist),sin(twist));
          float impact=1.-smoothstep(.092,.284,distance(stewSource.xy,origin.xz));
          float surge=impact*stewSource.w;
          float spinUp=stewSource.z*impact;
          float theta=spinUp*.631+1.531*u+.42*twist+.76*jitter;
          vec2 plume=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*vortex;
          // Carry the visible condensation away from the swishing spoon
          // or the animal's head and let both sides meet further up.
          p.xz=origin.xz+plume*scale*(.289+.091*u)
             +age*vec2(.138+.331*cos(twist),.314*sin(twist+1.16*u))
             +age*(.194*fall+.081*curl+surge*.612*plume);
          p.y+=age*(.59*surge+.084*sin(a));
          vec2 d=p.xz-stewEddy.xz;
          float avoid=(1.-smoothstep(.044,.199,length(d)))*stewEddy.w
             *(1.-smoothstep(.124,.294,abs(p.y-stewEddy.y)));
          p.xz+=.801*avoid*d;
          heat*=(1.+.724*surge)*(1.-.769*avoid);
       }
       if(sauce&&scoop.w>.001){
          // A large spoon and a wet passenger part the steam column.
          // The rolling eddies rejoin above and behind the metal bowl.
          vec3 d=p-scoop.xyz;
          float clear=scoop.w*(1.-smoothstep(.061,.464,length(d)));
          p.xz+=clear*age*vec2(.74+.623*vortex.x,-.724-.533*vortex.y);
          heat*=1.-.79*clear;
       }
       vec4 cp=viewMatrix*vec4(p,1.);
       float size=(city?.548+3.792*u:.275+(sauce?1.183:.88)*u)*scale*(.73+.371*jitter);
       if(plate)size=scale*(.183+.801*u)*(.887+.202*jitter);
       float range=distance(cameraPosition,origin);
       float alpha=1.-smoothstep(city?48.:6.,city?123.:14.,range);
       alpha*=smoothstep(.03,dish?.412:stock?.554:.8,-cp.z)*smoothstep(0.,plate?.126:.065,u)*(1.-smoothstep(plate?.174:.23,1.,u));
       if(alpha<.001){gl_Position=vec4(0.,0.,3.,1.);return;}
       float r=a+u*(4.5*spin-2.25);
       if(stock)r=.43*sin(6.48*u+time*1.627+a);
       if(stock)size*=1.037+.184*jitter;
       vec2 e=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy;
       if(stock)e*=vec2(.792+.141*jitter,1.188);
       cp.xy+=e*size;
       tint=city?mix(vec3(1.,.614,.39),vec3(.393,.477,.738),night):(sauce?vec3(1.289,.937,.693):vec3(.997,.799,.674));
       density=alpha*heat*(city?.243:serving?.087:(whisper?.063:plate?.083:dish?.178:broth?.224:sauce?.292:stock?.292:.199))*(.62+.62*jitter);
       if(plate&&breath.w>.001){
          // Vapour dissipates into the inhaled air at the muzzle.
          density*=mix(1.,smoothstep(.011,.063,distance(p,breath.xyz)),breath.w);
       }
       tuv=vec3(uv*2.-1.,spin);
       gl_Position=projectionMatrix*cp;
     }`,
   fragmentShader:`
    uniform sampler2D noiseTex;
    uniform float time;
    varying vec3 tuv,tint;
    varying float density;
    void main(){
      float v=length(tuv.xy);
      if(v>=1.)discard;
      vec2 coord=tuv.xy*1.762+tuv.z*127.+vec2(time*.274,time*.073);
      float n=texture2D(noiseTex,coord/256.).r*.52;
      n+=texture2D(noiseTex,(coord*2.233-time*.13)/256.).g*.266;
      n+=texture2D(noiseTex,coord*4.732/256.).a*.139;
      n+=texture2D(noiseTex,coord*9.317/256.).b*.075;
      float w=(1.-smoothstep(.16,1.,v+.232*(.49-n)))*smoothstep(.061,.742,n);
      gl_FragColor=vec4(tint*(.645+n*.715),w*density);
    }`
 })
 const cloud=new T.Mesh(g,sh);cloud.frustumCulled=false;cloud.renderOrder=3;scene.add(cloud)
 const spot=new T.Vector3(),motion=new T.Vector3()
 function emit(i,plate,heat,t){
    const {pos,drift}=servings[i]
    let root=plate.bowl
    while(root){
       if(!root.visible)return
       root=root.parent
    }
    const sweet=plate.dessert.plate.visible
    if(sweet)heat*=.146
    plate.bowl.localToWorld(spot.set(0,sweet?.034:.011+.06*plate.fill,0))
    const dt=t-servings[i].t
    if(dt>1e-6&&dt<.18){
       motion.set(pos.x,pos.y,pos.z).sub(spot).multiplyScalar(-1/dt)
       if(motion.lengthSq()<16)drift.lerp(motion,1-Math.exp(-dt*9))
       else drift.set(0,0,0)
    }else if(dt!==0)drift.set(0,0,0)
    pos.set(spot.x,spot.y,spot.z,heat)
    servings[i].t=t
 }
 return (r,tools,runner)=>{
    const c=r.cooking,orders=c.orders,t=r.clock
    for(const b of r.broth.heat.rings)vapourHeat[b.site.i]=b.warmth
    const ride=r.interaction.balance
    const s=r.broth.inside||(c.active?.type==='pot'?c.active:null)
    if(s){
       const pot=r.broth.pans[s.i]
       const surge=Math.max(0,1-(r.clock-pot.splash)*1.754)
       const power=Math.min(1,.812*pot.activity+.794*surge)
       contact.set(s.x,s.z,pot.turn,power)
       if(r.broth.inside){
          const a=r.facing
          eddy.set(r.pos.x+.058*Math.sin(a),r.pos.y+.169,r.pos.z-.058*Math.cos(a),1)
       }else eddy.w=0
    }else{
       contact.set(0,0,0,0);eddy.w=0
    }
    if(ride?.kind==='ladle'){
       const {seat,lift}=ride.motion
       scoop.set(seat.x,seat.y+.128,seat.z,lift*Math.max(0,1-ride.release*1.45))
    }else scoop.w=0
    for(const o of servings)o.pos.w=0
    if((c.plating||c.state==='ladle'||c.state==='liftPan'||c.state==='finishCrepe')&&tools.platter.fill>0)
       emit(orders.nextSlot,tools.platter,tools.platter.fill,t)
    if(orders.counter)emit(orders.counter.slot,tools.atPass,1,t)
    if(orders.hands)emit(orders.hands.slot,runner.hands,1,t)
    for(const [id,cover] of orders.covers){
       const dish=runner.china.get(id)
       if(dish&&cover.served)emit(cover.served.slot,dish,Math.max(0,1-(t-cover.arrival)/49),t)
    }
    if(orders.served)emit(orders.served.slot,runner.served,Math.max(0,1-(t-orders.arrival)/49),t)
 }
}
