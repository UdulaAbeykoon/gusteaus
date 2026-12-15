import {canScoop,heightOf} from './ramekins.js'
import {flavours} from './stations.js'
import {base} from '../house/layout.js'
import {clamp,ease} from '../../run.js'
import {Color} from 'three'
import {brothColor,houseSoup,ingredients} from './stock.js'
const {cos,sin,hypot,min,abs}=Math

// The same dimensions place each pastry, its collision surface and the
// mouthful lifted from the oven. Oven indices increase along the counter.
export const rackTravel=.261
export const panSlide=a=>rackTravel*ease(.683,1,a)
export const bakes=['crescent','long','tart']
export function bakeAt(site,x,z,travel){
 const s=site.v,across=(x-site.x)*s,deep=(z-site.z)*s
 const kind=bakes[site.j+1]
 const bread=kind==='long',jam=kind==='tart'
 const interval=bread?.122:jam?.126:.129
 const column=jam?.132:.214
 const row=clamp(Math.round((deep-travel+(jam?.249:bread?.239:.236))/interval),-1,1)
 const side=bread?clamp(across,-.211,.211):column*clamp(Math.round(across/column),jam?-2:-1,jam?2:1)
 const depth=travel-(jam?.249:bread?.239:.236)+row*interval-(bread?side*sin(.054*row):0)
 const dx=(side-across)/(bread?.237:jam?.055:.081),dz=(depth-deep)/(bread?.044:jam?.054:.046)
 const top=jam?.044:bread?.078:.062
 const y=.127+top*(1-ease(.22,1.058,bread?abs(dz):hypot(dx,dz)))
 return {kind,y,x:site.x+side*s,z:site.z+depth*s,top,side,depth,row}
}
export function deckHeight(site,x,z,travel){
 if(travel<.004)return 0
 const edge=travel-.036-site.v*(z-site.z)
 const w=ease(0,.079,edge)*ease(.389,.311,abs(x-site.x))
 if(!w)return 0
 const pastry=bakeAt(site,x,z,travel)
 return w*(pastry.y-.068)
}
const kitchen={
 crescent:['Croissant','The crust shatters into warm, buttery flakes',0xe89730,'flaky'],
 long:['Baguette','A crisp crust around an airy, chewy crumb',0xf0b86b,'bread'],
 tart:['Berry tart','Sharp redcurrants over cool vanilla custard',0xb41429,'jam'],
 lemon:['Lemon','A bright burst of juice that makes your whiskers twitch',0xffdd49,'lemon'],
 cheese:['Comté','Nutty and mellow, with tiny salt crystals',0xf3c776,'cheese'],
 butter:['Salted butter','Soft cream with flecks of sea salt',0xffe29a,'butter'],
 garlic:['Garlic','A sharp little bite that lingers',0xeed499,'clove'],
 tomato:['Tomato','Sweet juice with a bright finish',0xf84921,'cut',1],
 carrot:['Carrot','A crisp bite and a honeyed finish',0xff9e29,'cut',3],
 bouquet:['Basil leaf','Fresh and peppery with a hint of anise',0x62a833,'herb'],
 sauce:['Tomato coulis','Silky tomato, olive oil and a little thyme',0xc64221,'jam'],
 cream:['Crème fraîche','Smooth and cool with a little tang',0xffe6b3,'cream'],
 pepper:['Black pepper','A little heat, right up your nose',0x5b3520,'spice'],
 salt:['Fleur de sel','Delicate crystals that melt on your tongue',0xfff3ed,'spice']
}
export const broth=['Carrot velouté','Tomato soup','Brown stock','Onion soup','Sorrel soup','Pumpkin soup','Roasted pepper soup','Bisque']
const special=['Tomato broth','Smoked paprika broth','Squash soup','Garden peas','Tomato and thyme','Red pepper soup']
const notes=['Sweet root vegetables and a swirl of cream','Ripe tomatoes, garlic and soft herbs',
   'Deep and savoury with a little thyme','Slow-cooked onions and a splash of cream','Fresh leaves with a bright, tangy finish',
   'Roasted squash and warm spices','Sweet peppers with a smoky finish','A rich broth with a whisper of tarragon']
const dye=new Color()
function sample(kind,key,x,y,z){
 const [name,flavour,color,shape,food=0]=kitchen[kind]
 return {type:'taste',title:{name,flavour,shape},food,crumb:{kind,color,shape},x,y,z,key,
    label:'Taste '+name.toLowerCase(),button:'Taste'}
}
function stock(r,target){
 const site=target.site,i=site.i,meal=r.cooking.pans[i]
 const raw=ingredients(meal)
 const fresh=raw.length>0,food=raw.at(-1)??[3,1,2,5,0,4,1,3][i%8]
 const name=fresh?flavours[food].name+' broth':broth[i]||special[i%6]
 const flavour=fresh?'A warm spoonful of '+[...new Set(raw)].map(n=>flavours[n].name.toLowerCase()).join(', '):
    notes[i]||notes[[1,6,5,4,1,6][i%6]]
 const color=fresh?brothColor(dye,meal,i).getHex():houseSoup[i]
 const angle=r.facing,rad=site.radius-.02
 const x=clamp(r.pos.x-site.x+sin(angle)*.062,-rad,rad),z=clamp(r.pos.z-site.z-cos(angle)*.062,-rad,rad)
 const k=min(1,rad/Math.max(.001,hypot(x,z)))
 return {type:'taste',key:'sip-'+i+'-'+raw.join(','),x:site.x+x*k,y:site.y,z:site.z+z*k,
    title:{name,flavour,shape:'broth'},food,site,crumb:{kind:'broth',shape:'broth',color},label:'Taste the soup',button:'Taste'}
}
export function sipFromLadle(r,ride){
 const sip=stock(r,ride)
 const {seat}=ride.motion
 Object.assign(sip,{fromLadle:true,x:seat.x,y:seat.y-base,z:seat.z+.017,
    key:'louche',label:'Sip from the ladle',button:'Sip'})
 return sip
}
import {accessory} from './drawerUse.js'
function extra(r,t){
 const p=r.pos,a=r.interaction
 if(t.type==='puff'){
    const {season,x,y,z,key}=t
    return {...sample(season.kind,key+'@bite',x,y+.001,z),season}
 }
 if(t.type==='paddle')return stock(r,t)
 if(t.type==='nudge'){
    const item=t.item,{kind,args}=item.spec,b=item.b
    let id=kind
    if(kind==='clove')id='garlic'
    if(item.filling){
       if(!canScoop(item))return
       id=item.filling.kind
    }
    if(kind==='pepper')id=args[4]?'salt':'pepper'
    if(!kitchen[id]||item.motion>.109)return
    const x=clamp(p.x,b.l,b.r)*.68+b.x*.32,z=clamp(p.z,b.n,b.s)*.68+b.z*.32
    const y=b.top-base-(item.filling?item.r*(.844-.86*heightOf(item.filling)):.005)
    if(y>p.y-base+.142&&kind!=='pepper')return
    if(kind==='pepper'&&b.top-b.y0>item.h*.741)return
    if(hypot(x-p.x,z-p.z)>.243)return
    return {...sample(id,t.key+'@bite',x,y,z),sourceKey:t.key}
 }
 if(t.type==='prop'&&t.kind==='basket'&&p.y-base>=t.y+.039){
    const pick=t.roll?.fruit.spec??t.spec
    return {...sample('tomato',pick.key+'@bite',pick.x,pick.y+(t.roll?.061:.127),pick.z),sourceKey:pick.key}
 }
 if(t.type==='prop'&&t.kind==='bouquet'&&p.y-base>t.y+.12)
    return sample('bouquet',t.key+'@bite',t.x,t.y+.188,t.z)
 if(t.type==='drawer')return accessory(r,t)
 if(t.type!=='oven')return
 const q=a.fixtures.interactive.get(t.key)
 if(!q.open||q.a<.946||r.supportBlock!==q.b)return
 const bake=bakeAt(t,p.x,p.z,q.b.travel)
 const {kind,x,z,top}=bake
 if(hypot(x-p.x,z-p.z)>.251)return
 const index=kind==='long'?Math.round(bake.side/.146):Math.round(bake.side/.012)
 const key=t.key+'@'+bake.row+','+index
 const bite=sample(kind,key,x,t.y+.127+top*.817,z)
 bite.oven=q.site;bite.bake=bake
 return bite
}
export function anotherAction(r,target){
 const choice=extra(r,target)
 if(!choice||r.interaction.recent.has(choice.key))return
 return choice
}

