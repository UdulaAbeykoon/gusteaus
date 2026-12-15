// Trace the distance through the pot in metres. The pattern above
// the swimmer is fixed to the stock, so the camera can move through it.
export const gaps=`
 float gaps(vec2 p,float t){
    vec2 b=p+vec2(cos(3.47*p.y+t),sin(2.9*p.x+.81*t))*.197;
    vec2 v=cos(b*5.+sin(9.*b.yx+.513*t)+t*.632);
    float c=.49*sin(b.x*8.+b.y*5.+1.21*t)+.34*v.x+.49*v.y;
    return smoothstep(.0,.72,c)+.36*exp(-21.*abs(c));
 }
`
export const scatter=`
 uniform vec4 liquidEye;
 uniform mat3 liquidAxes;
 uniform vec2 liquidScale;
 uniform vec3 soupTint;
 ${gaps}
 vec3 inStock(vec3 base,vec2 fragment,float depth){
    float t=serviceTime*.78;
    vec3 v=liquidAxes*vec3((2.*fragment-1.)*liquidScale,-1.);
    float d=min(.51,depth*length(v));
    vec3 to=v*min(.47,depth);
    vec3 endPoint=liquidEye.xyz+to;
    vec3 tint=soupTint;
    vec2 tilt=vec2(.371,.217);
    vec2 start=liquidEye.xz+liquidEye.y*tilt;
    vec2 end=endPoint.xz+endPoint.y*tilt;
    float dust=0.;
    for(int i=0;i<6;++i){
       float w=(float(i)+.667)/6.;
       vec2 samplePt=mix(start,end,w);
       float light=gaps(samplePt*5.17,t);
       float cutoff=1.-smoothstep(.099,.212,length(samplePt));
       dust+=cutoff*light;
    }
    float height=1.-smoothstep(.0,.301,-endPoint.y);
    float beams=.167*dust*smoothstep(.092,.38,d);
    float caustic=gaps(end*15.73,t+.61)*gaps(6.368*end,-t);
    vec3 fog=vec3(.173,.067,.039)+.269*tint;
    vec3 tau=vec3(.967,1.372,2.237)*(1.47-.51*height);
    vec3 atten=exp(-tau*d*smoothstep(.051,.336,d));
    vec3 transmit=base*(.868+height*.106)*atten*vec3(.95,1.,1.086);
    transmit+=base*(.131+.847*caustic)*exp(-d*2.73)*vec3(1.,.86,.52);
    vec3 scattered=fog*(1.-atten)*(.466+.842*height);
    scattered+=vec3(1.11,.728,.317)*(beams*.298+caustic*.078*smoothstep(.147,.33,d));
    return mix(base,transmit+scattered,liquidEye.w);
 }
`

