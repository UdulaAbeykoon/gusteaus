vec3 coating=texture2D(veil,st).rgb;
   float subject=1.-smoothstep(.46,.76,texture2D(flags,st).a);
   color=printStock(color,coating,inside,subject,stockAmount);
   gl_FragColor=vec4(color,1.);
   #include <tonemapping_fragment>
