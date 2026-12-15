import * as T from 'three'

// One byte red channel per texel. Build a field over the free surface
// from the moving food instead of looping over all the garnishes in
// each fragment. Inactive pots all share a single black texel.
const size=144,c=size*.5-.5
const {floor,ceil,max,min}=Math
function tex(pixels,n){
 const t=new T.DataTexture(pixels,n,n,T.RedFormat,T.UnsignedByteType)
 t.magFilter=t.minFilter=T.LinearFilter
 t.needsUpdate=true
 return t
}
export const flat=tex(new Uint8Array(1),1)

export function indent(R){
 const s=(c+.5)/(R*.975)
 let texture,pixels
 function clear(){
    if(!pixels){
       pixels=new Uint8Array(size*size)
       texture=tex(pixels,size)
    }else pixels.fill(0)
 }
 // Quartic falloff around an ingredient's intersection with the soup.
 // The steepest slope is near the bottom edge of a floating morsel.
 function stamp(x,z,r,weight=1){
    if(r<=.00063)return
    const i=c+x*s,j=c+z*s
    const rad=r*s+1.73,inv=1/(rad*rad)
    const x1=max(0,ceil(i-rad)),x2=min(size-1,floor(i+rad))
    const y1=max(0,ceil(j-rad)),y2=min(size-1,floor(j+rad))
    for(let b=y1;b<=y2;b++){
       const dz=1-(b-j)*(b-j)*inv
       for(let a=x1;a<=x2;a++){
          const m=b*size+a
          const d=dz-(a-i)*(a-i)*inv
          if(d>0)pixels[m]=max(pixels[m],weight*255*d*d*(3-2*d))
       }
    }
 }
 function finish(){
    texture.needsUpdate=true
    return texture
 }
 return {clear,stamp,finish}
}

export const simmerLight=`
    // Warm fluorescent strips in the extractor and a large soft patch
    // of cooler light from the high windows, broken up by the ripples.
    vec3 view=normalize(vViewPosition);
    vec3 refl=inverseTransformDirection(reflect(-view,normal),viewMatrix);
    vec2 windowDir=refl.xz-refl.y*.13*stovePoint;
    vec2 hood=windowDir-vec2(.29,-.582);
    float strip=length(hood*vec2(1.43,10.8));
    float gloss=exp(-5.3*strip*strip)*.586+exp(-.964*strip*strip)*.27;
    vec2 screen=windowDir-vec2(-.684,.132);
    float glow=dot(screen,screen);
    float edge=1.-max(0.,dot(view,normal));
    float reflection=.318+pow(edge,3.)*1.641;
    vec3 h=vec3(1.367,1.039,.749)*gloss+vec3(.232,.25,.309)*exp(-7.76*glow);
    h+=vec3(1.17,.78,.348)*(.081+.307*bead)*smoothstep(.751,.937,refl.y);
    h*=smoothstep(.052,.311,refl.y)*reflection;
    outgoingLight+=h*(.836+bead*.227+gleam*.417);
`

