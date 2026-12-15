import {clamp,ease,gaussian as g,sin,abs,max} from './atelier.js'

// The face and the mouth are sampled on different grids. Warp them
// in the same rest space, then build the normals for each expression.
// Keep the bridge of the nose, the sockets and the ears stationary.
export function cheeks(base,design,open,smile,purse,study=0){
 const other=Object.create(base)
 const points=other.p=base.p.slice()
 const [y0,width,arch,,,slope]=design.mouth
 const [eye,yEye]=design.eye
 const [nose,yNose]=design.nostril
 const older=design.square||design.creases
 const drop=(older?3.82:6.174)*open+(older?4.37:7.43)*purse
 for(let i=0;i<points.length;i+=3){
    const x=points[i],y=points[i+1],z=points[i+2]
    if(y>=yEye-18||z<-4)continue
    const a=abs(x),sign=Math.sign(x)
    const face=ease(-4,73,z)*(1-ease(yEye-43,yEye-18,y))
    if(!face)continue
    // Diner rigs use the bottom lip as the physical spoon contact.
    // Free the jaw below it while keeping that anchor at the table height.
    const lower=(1-ease(y0-18,y0+15,y))*(design.diner?1-.84*g(x/(.84*width),(y-y0)/12):1)
    const chin=ease(y0+8,y0-19,y)*g(x/(width*1.16))
    const corner=g((a-width*.921)/18,(y-y0-9.4)/20)
    const cheek=g((a-eye-7.13)/24,(y-yNose)/24)
    const pad=g((a-nose)/11,(y-yNose-1.34)/10)
    const lip=g(x/(width*.78),(y-y0)/16)
    const w=smile*(1+.143*sign)
    const squeeze=older?.384:1
    points[i]+=face*sign*(corner*(1.41*w-3.19*purse)*squeeze+.877*open*pad+.666*cheek*w)
    points[i+1]+=face*(-lower*drop+(corner*2.18+cheek*2.771+pad*.734)*w-purse*(.63*cheek+.982*corner))
    if(purse||study){
       // Relax both dimples and the old smile line while the lips
       // draw together. Leave the fold beside the nose intact.
       const u=clamp(x/width,-1,1)
       const dy=y-y0-arch-slope*sign
       const fold=g((a-width-1)/5.9,dy/6)
       const old=g((y-y0-arch*u*u-slope*u)/6)*(1-ease(.804,1.183,abs(x)/width))
       const soft=(design.lightFreckles?.84:.711)*(purse+.628*study)
       points[i+2]+=face*soft*((design.lightFreckles?4.07:5.39)*fold+1.986*old)
    }
    points[i+2]+=face*((cheek*2.217-.37*corner)*w-1.092*open*chin+lip*purse*3.782+open*pad*.611)
 }
 return other
}

// Throw, catch, launch, brace, exhale. The observer's brows lead the
// grab. On the shoulder approach he has to look further out of one eye.
export function passenger(q,side){
 const t=q.age
 const beat=(a,b,c,d)=>ease(a,b,t)*(1-ease(c,d,t))
 if(q.mode==='lift'){
    const catchIt=beat(.021,.281,.404,.743)
    const held=beat(.484,.831,1.217,1.529)
    const air=beat(1.219,1.415,1.697,1.896)
    const brace=beat(1.619,1.752,1.828,1.977)
    const relief=beat(1.834,2.098,2.129,2.417)
    return {relief,brace,air,catchIt,held,
       gasp:.781*catchIt+.939*air+.413*relief,
       quirk:side*(.637*catchIt-.513*held+.417*air),
       squint:.161*held+.222*relief,flinch:brace*.991}
 }
 if(q.mode==='lower'){
    const air=beat(.122,.443,.697,1.173)
    return {gasp:.693*air,quirk:-side*air*.472,flinch:.673*beat(.417,.541,.588,.699)}
 }
 return {}
}

// Independent pulls on the inner ends of the eyebrows. Normalizing
// each side separately keeps both brows anchored in an extreme squint.
export function expressionWeights(design,t,p,study){
 const young=design.lightFreckles||design.lash
 const joy=clamp(p.joy||0)
 const surprise=clamp(p.surprise||0)
 const glance=p.x||0
 const question=p.quirk??0
 const asym=clamp(question+.066*sin(2.8*t)+glance*(.536+.293*surprise),-.84,.84)
 const rise=clamp(.076+.066*sin(1.726*t)+surprise*.916)
 const lift=side=>(1-study*.963)*clamp(rise*(1-.219*Math.max(0,-asym*side))+.747*asym*side)
 const talk=clamp(p.talk||0)
 const gasp=clamp(p.gasp??(Math.pow(surprise,2.641)*(.162+.741*talk)*(1-joy)))
 const work=young?study*(1-talk)*(1-gasp):0
 const voice=talk*(1-gasp)*(1-work)
 const laugh=joy*(1-gasp)*(1-work)*(1-.561*voice)
 const sum=max(1,(work+voice+laugh)/max(.00001,1-gasp))
 return {left:lift(-1),right:lift(1),gasp,
    speak:voice/sum,joy:laugh/sum,work:work/sum}
}

