// Evaluate the local horizon at half resolution. Position reconstruction is
// perspective-correct. Use the shorter tangent at a depth discontinuity to
// avoid borrowing the sky normal at a whisker or a chair leg.
export const occlusion=`
uniform sampler2D depth;
uniform vec2 pixel,limits,perspective,sensor;
uniform float inside;
uniform mat4 eyeToWorld;
uniform highp sampler3D volume;
uniform float serviceTime;
vec2 mist(vec3 to,float depth,float jitter){
  // Integrate diffuse radiance from the real light field along the part of
  // the view ray inside the room. Behind a pot or in a shadow the medium
  // scatters much less. Two spectra share the unused half-resolution lanes.
  vec3 start=eyeToWorld[3].xyz-vec3(0.,16.14,0.);
  vec3 ray=mat3(eyeToWorld)*normalize(to);
  // Clip both ends against the three pairs of walls. A ray through an
  // open hatch gathers steam behind the glass even with the camera on the
  // street. A ray which hits the timber in front gathers none.
  vec3 lo=vec3(-27.594,0.,-6.804),hi=vec3(7.56,5.976,6.804);
  float exterior=length(max(max(lo-start,start-hi),vec3(0.)));
  if(exterior>18.)return vec2(0.);
  vec3 inv=1./mix(vec3(.00001),ray,step(vec3(.00001),abs(ray)));
  vec3 a=(lo-start)*inv,b=(hi-start)*inv;
  vec3 accept=min(a,b),leave=max(a,b);
  float enter=max(0.,max(accept.x,max(accept.y,accept.z)));
  float exit=min(length(to),min(leave.x,min(leave.y,leave.z)));
  if(exit<=enter)return vec2(0.);
  float w=min(14.,exit-enter)/13.;
  vec2 sum=vec2(0.);
  for(int j=0;j<13;j++){
     float t=enter+(float(j)+.24+.52*jitter)*w;
     vec3 p=start+t*ray;
     vec4 energy=texture(volume,(p+vec3(28.,.06,7.))/vec3(36.4,6.44,14.));
     vec2 incident=energy.rb*3.86364;
     incident*=incident;
     float air=.00179+.00126*smoothstep(.43,1.73,p.y);
     float underHood=1.-smoothstep(.72,1.8,length(vec2(.91*(abs(p.x)-2.377),p.z+.691)));
     float drift=sin(2.36*p.x+.73*serviceTime+3.3*p.y)*sin(p.z*2.77-.32*serviceTime);
     air+=.00369*underHood*(.87+.19*drift)*smoothstep(.66,1.09,p.y);
     air*=energy.a*energy.a*mix(.604,1.,smoothstep(-9.,-7.8,p.x));
     sum+=min(incident,vec2(6.7))*air*w*smoothstep(.081,.63,t);
  }
  return sum*(1.-smoothstep(10.,18.,exterior));
}
float eyeDepth(vec2 p){
 float z=texture2D(depth,p).r;
 return limits.x*limits.y/(limits.y-z*(limits.y-limits.x));
}
vec3 point(vec2 p){
 // Point and depth must refer to the very same full-resolution sample.
 p=(floor(p/pixel)+.5)*pixel;
 float d=eyeDepth(p);
 return vec3((2.*p-1.+sensor)*perspective,-1.)*d;
}
vec3 tangentAt(vec3 centre,vec2 delta){
 vec2 uv=(floor(st/pixel)+.5)*pixel;
 vec3 l=centre-point(uv-delta);
 vec3 r=point(uv+delta)-centre;
 return abs(l.z)<abs(r.z)?l:r;
}
void main(){
 vec3 centre=point(st);
 float z=-centre.z;
 float jitt=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec2 cloud=mist(centre,z,jitt);
 if(z>39.||z<.013){gl_FragColor=vec4(1.,z,cloud);return;}
 vec3 tx=tangentAt(centre,vec2(pixel.x*2.,0.)),ty=tangentAt(centre,vec2(0.,pixel.y*2.));
 vec3 N=normalize(cross(tx,ty)+vec3(0.,0.,1.e-13));
 float pixelSize=pixel.y*2.*perspective.y*z;
 float radius=clamp(.036+.081*z,.026,mix(.92,.38,inside));
 float width=clamp(radius/max(pixelSize,.00001),7.,54.);
 // Six rotated directions with four angular samples on each horizon.
 // Fixed interleaving gives a stable result even while the camera is still.
 float a=jitt;
 vec2 dir=vec2(cos(a*1.047198),sin(a*1.047198));
 float sum=0.;
 for(int i=0;i<6;i++){
   float horizon=0.;
   for(int j=0;j<4;j++){
     float f=(float(j)+.31+.341*a)*.25;
     vec2 uv=st+pixel*dir*(1.41+width*f*f);
     vec3 delta=point(clamp(uv,.0001,.9999))-centre;
     float r=length(delta);
     float elev=dot(N,delta)/max(r,.00001);
     float light=(1.-smoothstep(.083,1.463,r/radius))*smoothstep(0.,1.5,r/pixelSize);
     horizon=max(horizon,(elev-.088)*light);
   }
   sum+=horizon;
   dir=mat2(.5,.8660254,-.8660254,.5)*dir;
 }
 float shade=1.-min(.678,sum*.251)*(1.-smoothstep(14.,39.,z));
 gl_FragColor=vec4(shade,z,cloud);
}`
export const bilateral=`
uniform sampler2D horizons;
vec3 contactLight(vec2 st,float d){
 if(d>39.)return vec3(1.,texture2D(horizons,st).ba);
 vec3 total=vec3(.01,0.,0.);
 float weight=.01;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 off=vec2(float(i),float(j));
    vec4 info=texture2D(horizons,st+pixel*off*1.723);
    float w=1./(1.+dot(off,off)*.632+abs(info.g-d)*114./max(.05,d));
    total+=info.rba*w;weight+=w;
 }
 return vec3(clamp(total.r/weight,.289,1.),total.gb/weight);
}
`
export const focusDisc=`
float defocus=1.-focus/max(d,.023);
// On a fast approach, expose the ears and let the shoulder nearest
// the lens fall out of focus. Keep the distant line of travel legible.
float falloff=1.+runLens*(1.747*smoothstep(.116,.644,-defocus)-.207*smoothstep(.247,.72,defocus));
float width=clamp(abs(defocus)*aperture*falloff-.378,0.,max(3.24,aperture*(1.357+1.541*runLens)));
vec3 color=texture2D(frame,st).rgb;
if(width>.176){
  // Energy weighted disc, clipped at depth edges. The in-focus core is
  // kept narrow. Speculars bloom into small, round highlights at distance.
  vec3 sum=color;
  float weight=1.;
  vec2 aspect=vec2(1.03,.986);
  vec2 disk=vec2(.995,.1);
  float farAllowed=smoothstep(.08,.48,defocus);
  for(int j=0;j<18;j++){
    float f=(float(j)+.731)/18.;
    vec2 p=st+px*(sqrt(f)*width)*aspect*disk;
    disk=mat2(-.737369,.67549,-.67549,-.737369)*disk;
    float other=distanceAt(p);
    float normalized=other/max(d,.009);
    float valid=smoothstep(.394,.838,normalized);
    valid*=1.-farAllowed*(1.-smoothstep(.993,1.27,other/focus));
    vec3 c=texture2D(frame,p).rgb;
    float influence=mix(.864,1.29,smoothstep(.466,2.79,max(c.r,max(c.g,c.b))));
    sum+=c*(valid*influence);weight+=valid*influence;
  }
  color=mix(color,sum/weight,smoothstep(.157,.849,width));
}
`
