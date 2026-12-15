import {savour,admire} from './aftertaste.js'
import {clamp,mix} from '../../run.js'
const {sin,cos,PI}=Math
export function smooth(a,b,x){
 const t=clamp((x-a)/(b-a),0,1)
 return t*t*(3-2*t)
}
export const hold=(t,a,b,c,d)=>smooth(a,b,t)*smooth(d,c,t)
const pulse=(t,centre)=>hold(t,centre-.094,centre-.012,centre+.017,centre+.16)
function blinks(t,offset){
 const r=(t+offset*3.18)%(12.713+.783*cos(offset))
 return Math.max(pulse(r,.82),pulse(r,4.276+.38*sin(offset)),pulse(r,9.217),pulse(r,9.61)*(offset<3?1:0))
}
// One clock per table. Partners respond to the same beats without
// mirroring the movement or blinking in unison.
// Mathilde follows the waiter first and then looks down at the bowl.
// The first spoonful has a longer pause with a closed-eye smile. Later
// tastes interleave with conversation on her table's own clock.
export function firstTaste(a,orders,t){
 const q=orders?.q||0
 const reception=hold(q,19.669,23.898,26.127,28.112)
 const expect=hold(q,21.023,24.671,29.734,31.696)
 const arrived=orders?.served
 const elapsed=arrived?t-orders.arrival:-1
 const phase=arrived?(elapsed-1.091)%13.862:-1
 // Ease into a new spoonful on both sides of the clock wrap.
 const cycle=phase>12.92?phase-13.862:phase
 const down=hold(cycle,-.92,.71,3.115,4.337)
 const pleased=hold(cycle,4.347,4.917,6.21,6.934)
 const eyes=hold(cycle,4.487,4.811,5.449,5.902)
 const bite=hold(cycle,1.941,3.473,4.936,5.9)
 const focus=Math.max(expect,down,bite,pleased)
 const back=expect*(1-down)
 a.cycle=cycle
 a.scoop=hold(cycle,.495,1.496,2.243,2.955)
 a.sip=hold(cycle,2.283,3.694,4.537,5.816)
 a.sipClose=hold(cycle,3.417,3.896,4.272,4.867)
 a.nod=mix(a.nod,.423*down-.228*reception+.248*back-.169*pleased+.029*a.breath,focus)
 a.tilt=mix(a.tilt,.101-.073*back+.135*a.scoop+.166*a.sip-.139*pleased,focus)
 a.turn=mix(a.turn,-.313*reception,focus)
 a.yaw=mix(a.yaw,-.97*reception-.05*bite+.261*pleased,focus)
 a.lookX=mix(a.lookX,-.579*reception+.522*pleased-.087,focus)
 a.lookY=mix(a.lookY,.542*reception-.473*down-.363*back+.13*pleased,focus)
 a.talk=mix(a.talk,.07+.638*a.sipClose+.233*pleased,focus)
 a.blink=Math.max(a.blink,.682*a.sipClose,eyes)
 a.smile=pleased
 a.awaiting=1-Math.max(down,bite,pleased)
 a.course=arrived
 a.drawBack=back
 savour(a,arrived,elapsed)
 if(arrived?.art)admire(a,arrived,elapsed)
 return a
}
export function gesture(t,g,orders=null){
 const {phase,meal,model:id,chair}=g
 const second=chair!==1
 const beat=(t+g.table*.77)%(15.64+.722*sin(g.table))
 const question=hold(beat,.26,.964,3.104,3.891)+hold(beat,8.084,8.471,9.344,9.846)
 const reply=hold(beat,4.04,4.691,6.927,7.861)+hold(beat,10.31,10.94,12.46,13.324)
 const speech=second?reply:question,listen=second?question:reply
 const n=t+phase
 const wave=.578+.262*sin(n*4.73)+.16*sin(n*9.51)
 const syllable=.5+.377*sin(19.61*n+.294*sin(n*6.8))+.174*sin(33.51*n)
 const gaze=.842*sin(n*1.41+.14)+.17*sin(7.86*n),s=second?1:-1
 const raise=meal==='dessert'?hold(beat,3.127+(second?.731:0),4.658+(second?.869:0),7.042+(second?.468:0),8.675+(second?.659:0)):0
 const study=meal==='menu'?hold(beat,2.83,3.653,5.562,6.59)+hold(beat,11.703,12.834,14.304,14.956):0
 const soup=meal==='soup'&&id==='teacher'
 let cycle=(t+1.62)%11.4
 if(g.id==='teacher'&&orders){
    const cover=orders.atSeat?.('judge')||orders
    const arrival=cover.trip?.drop??(cover.served?cover.arrival:null)
    // Make room in the conversation for the new course. Decide this
    // before the spoon dips so he never lets go half way through a sip.
    const start=t-cycle
    if(arrival!=null&&start+5.91>arrival+3.39&&start<arrival+10.017)cycle=8.22
 }
 const scoop=soup?hold(cycle,.495,1.496,2.243,2.955):0
 const sip=soup?hold(cycle,2.283,3.694,4.537,5.816):0
 const sipClose=soup?hold(cycle,3.417,3.896,4.272,4.867):0
 const browse=meal==='menu'?(id==='man'?.34+.646*study:.87-.5*speech):
    meal==='dessert'?.76*hold(beat,10.994,11.782,13.462,14.438):soup?
    hold(cycle,.068,.713,2.915,4.13)+.683*hold(cycle,4.213,5.165,6.074,6.97):
    .797*hold(beat,4.773,5.67,7.332,8.301)
 const rest=1-.77*browse
 const breath=sin(n*1.37+sin(n*.71)*.44)
 const tilt=.132+.023*breath+.067*speech+.075*browse+.037*listen*wave+.068*scoop+.131*sip
 const facing=g.table<10
 const turn=facing?sin(n*.736)*.07:s*(.123+.044*speech)*rest
 const yaw=facing?.079*sin(n*.472):s*(.471+.052*listen)*rest
 const nod=.039+.082*listen*wave+speech*(.05-.102*wave)+.043*gaze+(id==='business-woman'?.686:.351)*browse+.043*sip
 const roll=.019*sin(n*.918)+.034*s*speech*wave
 const angle=.041*cos(n*.964)+s*.067*listen*wave
 const blink=Math.max(blinks(t,phase),.974*sipClose)
 const talk=clamp((speech*syllable+.016*wave)*(1-sip)*(1-scoop)+sipClose*.779,0,1)
 const lookX=clamp((yaw-turn)*.48+.119*gaze+.219*Math.tanh(sin(2.196*n+.69*sin(n*3.13))*13.),-1,1)
 const lookY=clamp(.143-.977*browse+.101*cos(1.815*n)+.081*Math.tanh(13*cos(1.896*n)),-1,1)
 return {notice:0,tilt,turn,roll,nod,yaw,angle,blink,lookX,lookY,talk,beat,speech,listen,wave,raise,study,cycle,scoop,sip,sipClose,browse,breath}
}
