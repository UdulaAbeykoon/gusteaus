// Hand-checked additions to the source outline only, in 514 x 902 pixels.
// Coordinates were read from the recording (green boundary review).
// The unmodified inference and original IoU are also preserved.
// Do not infer an outline where the feet disappear into the roof shadow.
const outlines={
  10:[ // The navy between the hind feet, just above the ice.
    [199,562,280,564,295,579,283,584,258,586,245,589,222,589,195,596]
  ],
  11:[ // The lower end of the narrow, pink tail is missed against the car.
    [242,367,252,370,272,409,279,430,282,454,282,481,280,514,279,525,278,520,278,478,276,448,270,424,259,400]
  ],
  12:[ // Head between the forearms, rolled ears, outside hind foot.
    [225,412,226,397,231,385,240,377,246,366,254,361,266,363,275,370,283,375,293,386,298,410,297,434,235,439],
    [215,402,242,405,250,418,243,433,230,451,218,458],
    [273,409,290,403,307,407,311,456,304,454,285,430,273,425],
    [332,711,343,705,357,702,365,705,367,713,363,719,352,720,343,717,333,715]
  ],
  13:[ // Slender tail across the stone, both tucked feet, raised wrist.
    [241,374,221,364,205,351,187,343,153,339,127,331,152,336,186,340,209,346,231,359,246,373],
    [233,407,240,409,239,432,234,438,231,437,232,425],
    [261,415,275,419,276,432,273,440,266,439,263,433],
    [286,371,299,378,310,376,321,382,319,385,310,383,297,386,286,382]
  ],
  14:[ // The tip of the tail lies against a red canvas stripe.
    [164,595,150,602,137,601,121,595,111,587,121,598,139,605,152,607,165,602]
  ]
}
export function markedSource(shot,original,w,h){
 if(!outlines[shot])return original
 if(w!==514||h!==902)throw Error('Expected the original sampling grid')
 const a=original.slice()
 for(const points of outlines[shot]){
   for(let y=0;y<h;y++){
     const hits=[]
     for(let i=0;i<points.length;i+=2){
        const u=points[i],v=points[i+1],U=points[(i+2)%points.length],V=points[(i+3)%points.length]
        if((v<y)===(V<y))continue
        hits.push(u+(y-v)*(U-u)/(V-v))
     }
     hits.sort((a,b)=>a-b)
     for(let i=0;i<hits.length;i+=2)a.fill(1,y*w+Math.ceil(hits[i]),y*w+Math.ceil(hits[i+1]))
   }
 }
 return a
}
