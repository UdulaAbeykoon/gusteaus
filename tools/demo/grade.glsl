// Retain saturation in the mids. The blue ink in the toe recedes under
// the warm bounce on skin, pastry and brass.
vec3 printStock(vec3 rgb,vec3 spread,float indoor,float actor,float amount){
 vec3 x=max(rgb,vec3(.00001));
 float y=dot(x,vec3(.236,.671,.093));
 float sun=smoothstep(.22,1.04,y),dark=1.-smoothstep(.02,.22,y);
 float room=clamp(indoor,0.,1.);
 float sky=1.-room;
 vec3 lamp=spread*(sky*.73+room*.48);
 float gold=smoothstep(.86,1.82,x.r/(x.b+.011));
 float blue=smoothstep(1.1,2.1,x.b/(x.r+.008));
 // A cooler blue skylight offset by the incandescent key.
 x*=mix(vec3(.911,1.039,1.148),vec3(1.047,1.016,.909),gold);
 float nightBlue=smoothstep(.82,1.68,x.b/(x.r+.004));
 x*=1.+sky*nightBlue*vec3(-.256,.182,.071);
 // Subtractive colour on the unlit side of the roofs, with no tint in the bulbs.
 float cool=sky*(1.-gold)*(.31+.69*dark);
 x=max(vec3(.00002),x-vec3(.0064,.0041,.0072)*cool);
 x*=1.+sky*blue*vec3(-.08,.085,.021);
 x*=mix(vec3(1.),vec3(.93,1.012,1.045),room*(1.-sun));
 x*=1.+room*gold*sun*vec3(-.032,.002,.106);
 vec3 chroma=x-dot(x,vec3(.23,.68,.09));
 x+=chroma*(.087-.072*sun)*(1.-.76*actor);
 x*=1.+.112*actor;
 x+=lamp*(1.-.23*dark*sky);
 vec3 grade=vec3(.0032,.0016,.0014)*room*dark;
 x=max(vec3(.00001),x-grade);
 x+=dark*vec3(.00051,.00142,.00256);
 // Gently roll off blue and amber highlights while keeping lamp cores white.
 vec3 compression=1.+max(vec3(0.),x-1.63)*.071;
 x/=compression;
 x=vec3(.253)*pow(max(x/.253,.00001),vec3(1.069+.014*sky-.023*actor));
 x*=mix(1.163,1.091,room);
 return mix(rgb,x,amount);
}

