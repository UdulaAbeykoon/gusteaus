// Specular response of wet cut surfaces. Integrate the broad shapes of
// the actual nearby pendants and windows as seen in a thin film of oil.
// The cubemap handles the surrounding room. Parallax matters on the plate.
import {pendants} from './lights.js'
const source=lamp=>'vec3('+lamp.map(x=>Number(x).toFixed(4)).join(',')+')'
export const wetLighting=`
float spoonTrail(vec2 p){
   float r=length(p),a=atan(p.y,p.x);
   // Two arcs and a taper from the last pass of the spoon.
   float width=.024+.008*sin(9.*a+.43)+.006*cos(r*10.-a*12.);
   float right=abs(r-.69-.059*cos(1.81*a)+.018*cos(7.*a))-.006-width;
   right=max(right,max(.221-p.x,-p.y-.457));
   float left=abs(r-.592+.037*cos(3.*a)-.036*sin(a*6.))-.004-width;
   left=max(left,max(.197+p.x,max(-p.y-.44,p.y-.552)));
   float inner=abs(r-.341-.043*sin(a*3.)-.017*cos(a*4.))-.021-.013*cos(7.*a+.4);
   inner=max(inner,min(p.y+.096,.034-p.y));
   inner=max(inner,.51*(.035-p.x));
   float finalX=p.x+.102+.084*sin(7.1*p.y+.427)+.011*sin(18.1*p.y);
   float drip=max(abs(finalX)-.021-.006*sin(35.*p.y),abs(p.y-.563)-.219);
   float edge=min(min(right,left),min(inner,drip));
   edge=min(edge,length((p-vec2(-.081,.766))*vec2(.91,1.046))-.052);
   edge=min(edge,length((p-vec2(-.036,.618))*vec2(.94,1.04))-.052);
   edge=min(edge,length((p-vec2(-.58,.208))*vec2(.837,.91))-.037);
   edge=min(edge,length((p-vec2(.692,.219))*vec2(.913,1.061))-.055);
   edge=min(edge,length((p-vec2(.487,.489))*vec2(1.,1.07))-.046);
   return edge;
}
float bowlSpecular(vec3 P,vec3 direction,vec3 centre,float radius,float rough){
   vec3 r=centre-P;
   float d2=dot(r,r);
   float chord=1.-dot(direction,r*inversesqrt(d2));
   float lightAngle=radius*radius/(d2+.001);
   float spread=.5*lightAngle+rough;
   return exp2(-max(chord,0.)/spread)*lightAngle/(lightAngle+rough);
}
vec3 serviceLights(vec3 P,vec3 N,vec3 V,float glaze){
   vec3 direction=reflect(-V,N);
   float grazing=1.-clamp(dot(N,V),0.,1.);
   float rough=.0051+.018*glaze;
   bool side=P.z<-.6;
   vec3 A=side?${source(pendants[4])}:${source(pendants[0])};
   vec3 B=side?vec3(-3.291,2.117,-.691):${source(pendants[1])};
   float warm=bowlSpecular(P,direction,A,.321,rough)+bowlSpecular(P,direction,B,.309,rough);
   vec3 C=side?vec3(-5.312,2.318,-6.664):vec3(1.561,2.413,-6.664);
   float window=bowlSpecular(P,direction,C,.538,rough*.896);
   float soft=bowlSpecular(P,direction,vec3(-1.461,2.126,-.691),.571,rough*1.281);
   return (vec3(.538,.381,.234)*warm+vec3(.161,.177,.253)*window+vec3(.181,.099,.056)*soft)
      *(.924+1.83*grazing*grazing);
}
`
export const glazeNormal=`
   // Recover a surface gradient in metres from the image derivatives.
   // A bead has a smoother surface and a steeper meniscus than a cut.
   vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
   vec3 ax=cross(sy,nonPerturbedNormal),ay=cross(nonPerturbedNormal,sx);
   float det=dot(sx,ax);
   float height=.00094*ridge+.000053*oilFilm+.000209*seed*(1.-sauce);
   // At a grazing angle or the meeting of two slivers the determinant
   // can vanish. Fade the height perturbation towards the actual surface
   // normal, and bound the slope where a pixel spans the whole meniscus.
   vec3 gradient=sign(det)*(ax*dFdx(height)+ay*dFdy(height))/max(1.e-10,abs(det));
   gradient-=nonPerturbedNormal*dot(gradient,nonPerturbedNormal);
   gradient*=inversesqrt(1.+1.72*dot(gradient,gradient));
   vec3 hydrated=normalize(nonPerturbedNormal-.872*gradient);
   normal=normalize(mix(nonPerturbedNormal,hydrated,.706+.294*sauce));
`
export const wetFinish=`
   vec3 point=cameraPosition-inverseTransformDirection(normalize(vViewPosition),viewMatrix)*length(vViewPosition);
   vec3 world=point-vec3(0.,16.14,0.);
   vec3 nWet=inverseTransformDirection(clearcoatNormal,viewMatrix);
   vec3 eyeWet=normalize(cameraPosition-point);
   float glint=.389+.657*sauce+.169*oilFilm+.196*seed;
   // The pepper purée absorbs the cold window reflections except at
   // grazing angles. Retain short white highlights at the raised lip.
   float highlight=smoothstep(.55,1.33,dot(outgoingLight,vec3(.26,.67,.07)));
   vec3 tint=mix(vec3(.816,.519,.316),vec3(.842,.698,.544),highlight);
   outgoingLight*=vec3(.851,.86,.788)*mix(vec3(1.),tint,sauce);
   outgoingLight+=sauce*vec3(.027,.0062,.00131);
   vec3 lamps=serviceLights(world,nWet,eyeWet,.572-.517*sauce);
   vec3 lit=mix(vec3(.603,.256,.084),vec3(1.),smoothstep(.119,.421,lamps.r));
   outgoingLight+=glint*lamps*mix(vec3(1.),lit,sauce)*vColor.r;
   outgoingLight+=vec3(.032,.017,.002)*vColor.r*(1.-sauce);
`
