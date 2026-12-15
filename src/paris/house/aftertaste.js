import {mushroom} from '../cuisine/stations.js'
import {ease,mix,clamp} from '../../run.js'

const {max,sin,cos}=Math
const beat=(t,a,b,c,d)=>ease(a,b,t)*(1-ease(c,d,t))

// A first spoonful has a little surprise. Subsequent tastes retain
// the character of the dish, but the pair return to their conversation.
export function flavoursOf(meal){
 const sweet=meal.course==='crepe',layered=meal.course==='confit'
 const bright=sweet?meal.flavour===0?1:meal.flavour===1?.43:0:meal.spice===3?.93:0
 const fruit=Number(sweet&&meal.flavour===1)
 const woodsy=meal.types?.includes(mushroom)
 const rich=sweet?meal.flavour===2?1:.376:meal.spice===1?woodsy?1:.88:woodsy?.679:0
 const sharp=sweet?0:meal.spice===2?1:meal.types?.includes(5)?.296:0
 const garden=layered?1:sweet?0:meal.spice?.128:.659
 return {bright,fruit,rich,sharp,garden}
}
export function savour(a,meal,elapsed){
 if(!meal||elapsed<1.091)return
 const t=a.cycle
 if(t>8.213||t<0)return
 const {bright,fruit,rich,sharp,garden}=flavoursOf(meal)
 const first=elapsed<14.953?1:.29
 const take=beat(t,2.1,3.449,4.093,4.486)
 const swallow=beat(t,4.126,4.497,4.701,5.019)
 const after=beat(t,4.369,4.779,6.679,8.209)*first
 const finish=beat(t,4.557,5.29,6.103,6.988)
 const eyes=beat(t,5.347,5.803,7.046,7.746)*first
 const look=beat(t,5.573,6.622,7.227,8.211)*first
 // A little sharpness on the tongue. Delay the shoulders until the
 // spoon is going down so the rim still touches the lip on the same beat.
 const heat=sharp*beat(t,4.378,4.673,4.896,5.231)*first
 const prickle=sharp*beat(t,4.898,5.132,5.211,5.478)*first
 const tang=bright*beat(t,4.195,4.728,4.964,5.338)*first
 const melt=rich*beat(t,4.511,5.331,5.934,6.743)*first
 const light=fruit*beat(t,4.267,4.746,5.329,5.803)*first
 const nod=first*garden*(beat(t,4.99,5.317,5.346,5.69)+.69*beat(t,5.732,6.082,6.122,6.487))
 const lift=max(heat,light)
 const taste=clamp(1.03*swallow+.472*finish)
 const laugh=(.536+.464*sin(t*17.41))*beat(t,5.271,5.653,6.052,6.529)*first
 const voice=beat(t,6.396,6.803,7.109,7.626)*first
 a.flavour={
    gasp:clamp(.348*take+.713*heat+.79*tang+.136*lift),
    surprise:clamp(.68*heat+.591*light+.37*tang+.171*look),
    quirk:.531*heat-.396*prickle-.226*tang+.383*light+.331*look+.236*nod,
    squint:clamp(.34*swallow+.618*prickle+.31*tang+.327*nod),
    focus:.113*beat(t,.128,.631,6.894,7.857)+.181*take-.038*look,
    study:.133*swallow+.152*garden*finish
 }
 a.blink=clamp(max(a.blink*(1-.992*lift),melt,prickle,.792*tang))
 a.talk=clamp(a.talk*(1-.961*taste)+.31*lift+.197*prickle+.391*laugh+
    .293*voice*(1+cos(15.8*t)))
 a.smile=clamp(max(a.smile*(1-.938*max(tang,heat)),.479*look,.761*laugh))
 a.tilt+=-.037*melt-.061*heat+.041*prickle+.033*nod
 a.nod+=.083*swallow-.079*heat+.158*prickle-.071*melt+.185*nod-.038*laugh+.034*tang
 a.roll+=.039*melt-.028*lift
 a.angle+=.088*tang+.114*light-.08*heat-.043*nod+.021*laugh
 // Turn to Auguste in the adjacent chair. Eyes move before the chin.
 a.lookX=mix(a.lookX,-.116-.03*sin(8.27*t)-.463*(1-look),eyes)
 a.lookY+=.089*melt+.151*lift-.21*nod-.267*swallow
 a.turn=mix(a.turn,-.084,look)
 a.yaw=mix(a.yaw-.061*tang+.077*prickle,-.457,look)
 a.nod=mix(a.nod,-.021+.054*voice*sin(t*12),look)
 a.lookY=mix(a.lookY,.042+.054*sin(t*12)+.076*(1-look),eyes)
 a.hand=clamp(after*(.49+.30*garden+.42*rich+.27*bright+.46*sharp+.36*fruit)+.174*laugh)
 if(meal.favourite&&elapsed<14.953)compliments(a,t,meal)
}

// First the guest recognises the flavour, then acknowledges the chef
// and answers their companion. Wait for the spoon to clear the mouth.
function compliments(a,t,meal){
 const delight=beat(t,4.581,5.437,6.951,8.151)
 if(!delight)return
 const cheek=beat(t,4.709,5.38,5.709,6.168)
 const glance=beat(t,5.174,5.794,6.455,7.367)
 const bow=beat(t,5.89,6.185,6.282,6.637)
 const handover=meal.guest?1:.43
 const spark=beat(t,5.211,5.654,5.941,6.131)
 const utter=beat(t,6.153,6.493,6.844,7.381)
 a.blink=mix(a.blink,0,spark)
 a.blink=max(a.blink,.86*bow)
 a.hand=mix(a.hand,1,delight)
 a.lookX=mix(a.lookX,-.351*handover,glance)
 a.lookY=mix(a.lookY,.248-.181*bow,glance)
 a.yaw=mix(a.yaw,-.794*handover,glance)
 a.turn=mix(a.turn,-.151*handover,glance)
 a.tilt-=.079*cheek
 a.nod+=.202*bow-.142*glance
 a.roll+=.078*delight-.109*bow
 a.smile=mix(a.smile,1,delight)
 a.talk=mix(a.talk,.081+.341*utter*(1+sin(16.421*t)),glance)
 a.flavour.quirk-=.322*delight
 a.flavour.surprise=clamp(a.flavour.surprise+.517*spark)
 a.flavour.squint=clamp(a.flavour.squint+.316*cheek)
}

// Let the eyes follow the cook's pattern once, before the first
// spoonful. Average neighbouring marks so a gap between separate taps
// is read as a saccade, without a discontinuity in the neck or brows.
export function admire(a,meal,u){
 const dots=meal?.art?.dots
 if(!dots?.length||u<.212||u>=4.126)return
 const watch=beat(u,.212,.816,2.441,3.284)
 const recognise=beat(u,.561,1.183,1.491,2.223)
 const pleased=beat(u,1.184,2.263,3.412,4.126)
 const tilt=beat(u,1.581,2.012,2.248,2.72)
 const motion=ease(.427,2.354,u)
 let x=0,z=0
 for(let j=-5;j<=5;j++){
    const at=clamp(motion+j*.018)*(dots.length-1)
    const i=Math.floor(at),p=dots[i],q=dots[i+1]||p
    const weight=(6-Math.abs(j))/36
    x+=weight*mix(p.x,q.x,at-i)
    z+=weight*mix(p.z,q.z,at-i)
 }
 a.lookX=mix(a.lookX,3.13*x,watch)
 a.lookY=mix(a.lookY,-.598-1.331*z,watch)
 a.angle+=.094*recognise-.044*tilt
 a.yaw+=.637*x*watch
 a.nod+=.054*watch-.044*recognise+.067*tilt
 a.blink=clamp(max((1-.773*recognise)*a.blink,.869*tilt))
 a.smile=clamp(max(a.smile,.931*pleased))
 a.talk=clamp(a.talk+.222*recognise)
 const f=a.flavour??={}
 f.quirk=(f.quirk||0)+.536*recognise-.132*tilt
 f.surprise=clamp((f.surprise||0)+.441*recognise+.124*pleased)
 f.squint=clamp((f.squint||0)+.159*pleased)
}

// The other diner at the table sees the spoon go up, watches the first
// reaction, and answers. Do not interrupt a spoonful of his own.
export function listen(a,orders,t,guest){
 if(!orders?.served)return
 const u=t-orders.arrival
 const safe=1-clamp(max(a.scoop,a.sip)*1.866)
 if(orders.served.art&&u<3.28&&safe){
    const glance=beat(u,.844,1.718,2.432,3.276)*safe
    const amused=beat(u,1.491,2.247,2.559,3.226)*safe
    const turn=guest?.model==='business-woman'?(guest.table<10?-.041:-.309):.373
    a.yaw=mix(a.yaw,turn,glance)
    a.lookX=mix(a.lookX,.318*turn,glance)
    a.lookY=mix(a.lookY,-.483,glance)
    a.nod=mix(a.nod,.346,glance)
    a.smile=max(a.smile||0,.573*amused)
 }
 const watch=beat(u,3.28,4.661,8.754,10.473)*safe
 if(!watch)return
 const response=beat(u,7.372,8.141,8.548,9.712)*safe
 const dip=beat(u,7.846,8.117,8.231,8.641)*safe
 const toPartner=guest?.model==='business-woman'?(guest.table<10?-.046:-.467):.487
 a.turn=mix(a.turn,.241*toPartner,watch)
 a.yaw=mix(a.yaw,toPartner,watch)
 a.lookX=mix(a.lookX,.237*toPartner,watch)
 a.lookY=mix(a.lookY,-.152-.053*dip,watch)
 a.nod=mix(a.nod,.062+.141*dip,watch)
 a.angle+=.061*response
 a.talk=mix(a.talk,.059+.33*response*(1.+sin(t*14.21)),watch)
 a.smile=response*.953
 if(orders.served.favourite){
    const grin=beat(u,6.984,7.736,8.51,9.874)*safe
    a.smile=max(a.smile,grin)
    a.roll-=.071*grin
    a.nod+=.051*sin(11.952*u)*grin
 }
 a.flavour={surprise:.071*watch,quirk:-.421*watch}
}
