import {placeSetting,route,pace,pickup} from '../cuisine/orders.js'
import {covers} from '../cuisine/tableside.js'
import {passBell} from '../cuisine/stations.js'
import {base} from './layout.js'
import {walking} from './promenade.js'
import {flavoursOf} from './aftertaste.js'

// Transients stay on the simulation clock. Skipping the lens, pausing and
// entering the room midway through service must never repeat a sound.
export function tableSound(voice,state){
 const {ring,puff,round,china,clink,rand}=voice
 let ticket=null,phase=0,previous=null
 Object.assign(state,{deliverySteps:0,pickups:0,settings:0,spoons:0,sips:0,reactions:0})
 function response(meal,site,at,volume,pan,time){
    const {x,y,z}=site
    const d=time(x,y,z),w=volume(x,base+y,z,1.482),s=pan(x,z)
    const soup=meal.course!=='confit'&&meal.course!=='crepe'
    const tasteAt=t=>at(1.091+t)
    if(at(0)){
       state.settings++
       puff(286,.172*w,.208,d,s,.41,1.46,.006)
       ring(672,.036*w,.216,china,d,s)
       ring(soup?1362:1081,.021*w,.361,china,d+.017,s)
       puff(1534,.054*w,.392,d+.102,s,.794,1.16,.068)
    }
    if(tasteAt(1.597)){
       state.spoons++
       ring(soup?1652:1429,.027*w,.225,china,d,s)
       ring(2114,.012*w,.356,clink,d+.014,s)
       puff(soup?1082:2683,.079*w,.348,d+.032,s,.731,1.34,.055)
       if(soup)ring(417,.012*w,.12,round,d+.162,s,1.692)
    }
    // A quiet intake of air when the spoon tips. Keep the room audible
    // underneath the shorter, brighter breath from the pepper.
    if(tasteAt(3.914)){
       state.sips++
       puff(soup?2218:1629,.077*w,.31,d,s,.694,1.216,.09)
       puff(886,.053*w,.227,d+.119,s,.573,1.782,.051)
    }
    if(tasteAt(4.514)){
       state.reactions++
       const {sharp,bright,rich,fruit}=flavoursOf(meal)
       const p=.81*sharp+.437*bright+.274*fruit
       puff(1593+631*p,(.036+.073*p)*w,.531-.273*p,d,s,.608+1.012*p,1.25,.096-.034*p)
       puff(819,(.059+.029*rich)*w,.42+.204*rich,d+.132,s,.641,1.117,.118)
       if(sharp>.46)puff(1218,.079*w,.24,d+.215,s,.529,1.168,.046)
    }
 }
 return function sound(orders,ear,volume,pan,now){
    const time=(x,y,z)=>Math.hypot(x-ear.x,base+y-ear.y,z-ear.z)/343
    if(orders&&previous!=null&&now>previous&&now-previous<.276){
       for(const site of covers){
          const dish=orders.atSeat(site.guest)
          if(dish?.served?.guest!==site.guest||now-dish.arrival>6.013)continue
          const hit=t=>previous<dish.arrival+t&&dish.arrival+t<=now
          response(dish.served,site,hit,volume,pan,time)
       }
    }
    const next=orders?.trip
    // A pause on the return walk mustn't delay the guest's spoon or voice.
    if(next&&next===ticket&&previous!=null&&now>previous&&now-previous<.276){
       const hit=t=>previous<next.drop+t&&next.drop+t<=now
       if(now>=next.drop&&now-next.drop<6.013)response(next.order,next.road?.site||placeSetting,hit,volume,pan,time)
    }
    previous=orders?now:null
    const last=ticket===next?phase:null
    ticket=next;phase=orders?.foot??orders?.q??0
    if(!next||last==null||phase<=last||phase-last>.637)return
    const at=x=>last<x&&x<=phase
    const foot=Math.floor(phase-.438)
    if(foot>=0&&at(foot+.438)){
       const mark=foot+.438,frame=walking(mark,next.road?.route||route,mark*pace)
       const {x,z,step}=frame.feet[foot%2?0:1]
       const w=volume(x,base,z,2.213)*step
       if(w>.016){
          state.deliverySteps++
          const s=pan(x,z),d=time(x,0,z)
          const tile=x>-8.46
          puff(201+27*rand(),.146*w,.193,d,s,.508,.876,.006)
          ring(106+13*rand(),.021*w,.153,round,d,s,.598)
          puff(tile?1463:597,(tile?.092:.067)*w,.158,d+.047,s,.683,.79,.009)
       }
    }
    if(at(pickup)){
       const {x,y,z}=passBell
       const w=volume(x,base+y,z,1.74),s=pan(x,z),d=time(x,y,z)
       state.pickups++
       puff(1783,.116*w,.216,d,s,.56,1.316,.052)
       ring(1322,.027*w,.286,china,d+.023,s)
       ring(1963,.011*w,.151,clink,d+.061,s)
    }
 }
}
