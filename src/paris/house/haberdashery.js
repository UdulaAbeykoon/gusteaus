// Cut, silk dye, weave and accent stone. Keys are the diners' permanent
// seats, so the full and distant meshes use the same evening clothes.
const patterns={
 'elderly-man':[1,0xbf7c3c,0],
 arnaud:[1,0x27605d,2],
 louis:[1,0x6f3f75,1],
 teacher:[2,0x622429,0],
 marin:[2,0x304b54,1],
 celestin:[2,0x9c7746,2],
 'elderly-woman':[3,0xf4e3cb,0,0xffefde],
 celine:[3,0x8ab3aa,2,0x07594a],
 yselle:[3,0xedb599,1,0x7b2a50],
 'business-woman':[4,0xfff4dc,0,0x085949],
 iris:[4,0xeed0b3,1,0x921c38],
 aline:[4,0xb9ccd7,2,0xc12d3c],
 judge:[5,0xfff3e0,0,0x7e1425],
 louise:[5,0x49748b,2,0xfde4b3],
 nicole:[5,0x712a44,1,0xa61f31],
 solange:[5,0xd59b54,3,0x077b54],
 violette:[5,0xaa87a4,4,0xfdf3e1],
 man:[6,0x523427,1],
 lucien:[6,0x152030,0],
 oscar:[6,0x542337,0],
 henri:[6,0x22342e,2],
 jules:[7,0xe8d5b1,0]
}
export function ensemble(id){
 const [style,colour,pattern,stone]=patterns[id]||[0,0xffffff,0]
 return {style,colour,pattern,stone}
}
export const clothDetail=`
    float sheenMask=0.;
    if(style>0.){
       vec2 mm=frock.xy*1000.;
       float resolution=length(fwidth(mm));
       float detailed=1.-smoothstep(3.,9.,resolution);
       float sideLight=smoothstep(-.03,.043,frock.z);
       float bib=sideLight*(1.-smoothstep(.137,.183,side));
       float tailor=0.;
       if(style==1.){
          // Bow ties on the grandfather collars. Keep the starched
          // shirt and the tiny gold waistcoat buttons out of the dye.
          float amber=smoothstep(.025,.13,cloth.r-cloth.b);
          tailor=amber*bib*(1.-smoothstep(.052,.083,side))*smoothstep(1.317,1.331,height)*(1.-smoothstep(1.397,1.421,height));
          diffuseColor.rgb=mix(diffuseColor.rgb,silkColour*(.234+value*3.03),tailor);
       }else if(style==2.){
          float width=.013+.031*clamp((1.443-height)*6.,0.,1.);
          tailor=bib*(1.-smoothstep(width-.003,width+.002,side))*smoothstep(1.242,1.312,height)*
             (1.-smoothstep(1.444,1.476,height))*(1.-smoothstep(.18,.34,value));
          diffuseColor.rgb=mix(diffuseColor.rgb,silkColour*(.381+value*5.543),tailor);
       }else if(style==3.||style==4.){
          float y=height-(style==3.?1.27:1.44);
          float width=style==3.?.064:.058;
          tailor=bib*(1.-smoothstep(width+.018,width+.051,side))*smoothstep(-.356,-.21,y)*smoothstep(.146,.422,value);
          diffuseColor.rgb=mix(diffuseColor.rgb,silkColour*(.189+.97*value),tailor);
       }else if(style==5.){
          float turn=smoothstep(.035,.194,value);
          tailor=bib*turn*smoothstep(1.034,1.124,height);
          vec2 laceCoord=mm*.157+vec2(1.,-.2)*sin(mm.y*.051);
          float lace=cos(laceCoord.x)*cos(laceCoord.y+.37*sin(.153*mm.x));
          float dotMask=smoothstep(.763,.95,lace)*detailed;
          float edging=smoothstep(.92,1.,abs(sin(36.7*height-9.*side)));
          vec3 flounce=silkColour*(.082+value*1.137);
          flounce+=vec3(.119,.087,.053)*dotMask;
          if(weave<.5)flounce=mix(cloth,flounce,.256);
          flounce*=1.+.072*edging;
          diffuseColor.rgb=mix(diffuseColor.rgb,flounce,tailor);
       }else {
          // Close the jacket over the lighter shirt under the waistcoat.
          float front=bib*(1.-smoothstep(.059,.099,side));
          diffuseColor.rgb=mix(diffuseColor.rgb,silkColour*(.51+.731*value),front);
          if(style==7.)diffuseColor.rgb=mix(diffuseColor.rgb,silkColour*(.693+min(.734,7.9*value)),top);
       }
       sheenMask=tailor;
       if(weave>.5){
          vec2 coord=vec2(mm.x+.016*mm.y+2.1*sin(mm.y*.038),mm.y-.116*mm.x);
          float stripe=pow(.5+.5*cos(.428*coord.x),14.);
          float crossLine=pow(.5+.5*cos(.408*coord.y),16.);
          float f=weave<1.5?stripe:weave<2.5?stripe+.747*crossLine:
             .377*sin(coord.x*.196)*cos(coord.y*.38);
          float amount=detailed*top*(1.-tailor);
          diffuseColor.rgb+=amount*f*(vec3(.012,.009,.006)+.171*diffuseColor.rgb);
       }
    }
` 
