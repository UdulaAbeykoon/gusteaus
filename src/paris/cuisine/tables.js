import {tables,seats,placeAt,base} from '../house/layout.js'
import {tableside} from '../house/reservations.js'
import {isCrepe,crepeBite} from './crepes.js'
import {isConfit} from './ratatouille.js'
import {flavours} from './stations.js'
import {brothColor} from './stock.js'
import {Color} from 'three'
const {PI,sin,cos,hypot,abs}=Math
const wash=new Color()
// Keep the seat, garnish and glass axes in the same frame as the china.
// The server may leave a new dish at a place during a visit.
const menu={
 souffle:['Chocolate soufflé','Warm dark chocolate with a soft, airy centre',0x6b2716,'souffle'],
 vanilla:['Vanilla ice cream','Cold vanilla melting into the almond crumble',0xffe7b4,'cream'],
 meringue:['Lemon tart','Toasted meringue gives way to a sharp lemon curd',0xfad257,'meringue'],
 berry:['Raspberry','Little pockets of juice pop on your tongue',0xd5102d,'berry'],
 velvet:['Pumpkin velouté','Roasted squash and a spiral of hazelnut cream',0xde6b21,'broth'],
 scallop:['Sea scallop','Sweet and caramelised, with a little saffron butter',0xf7b973,'scallop'],
 puree:['Celeriac purée','Buttery with a delicate celery finish',0xffebbb,'cream'],
 entremets:['Raspberry entremets','A tart mirror glaze over bittersweet chocolate',0xb71029,'mousse']
}
export const dinnerPlaces=tables.flatMap(table=>seats(table).filter(c=>c.guest).map(c=>{
 const [x,z]=placeAt(table,c,0,table.r-.193)
 const {id,model,pair,meal,order,service}=c.guest
 const parts=[]
 function part(kind,y,u=0,v=0,index=0){
    const [name,flavour,color,shape]=menu[kind]
    parts.push({x:x+u,y,z:z+v,food:kind==='velvet'?4:0,key:id+'-'+kind+'-'+index,
       title:{name,flavour,shape},crumb:{kind,color,shape},label:'Taste '+name.toLowerCase()})
 }
 let reader
 if(meal==='menu')reader=model==='business-woman'?id:tableside[pair].id
 else if(meal==='dessert'){
    if(model==='elderly-man'){
       part('souffle',.834)
       part('vanilla',.801,-.071)
    }else part('meringue',.816)
    for(let i=0;i<2;i++)part('berry',.792,.045-.027*i,-.039-.031*i,i)
 }else if(meal==='savoury'){
    for(let i=0;i<3;i++){
       const a=c.a+i*2*PI/3+.4
       part('scallop',.798,.048*sin(a),.048*cos(a),i)
       part('puree',.796,.054*sin(a+1.13),.054*cos(a+1.13),i)
    }
 }else if(!order)part('velvet',.818)
 return {guest:id,x,z,seat:c,parts,reader,order,service}
}))
function freshlyServed(orders,x,z){
 const course=orders.served
 if(!course)return
 const name=course.title
 if(isCrepe(course))return {course,x,z,y:.814,...crepeBite(course),key:'delivered-'+orders.arrival,label:'Taste '+name.toLowerCase()}
 const layered=isConfit(course)
 const food=(layered?course.fan:course.types).at(-1)??1
 const herbs=course.types.map(t=>flavours[t].name.toLowerCase()).join(', ')
 const flavour=herbs?(layered?'Tender layers of ':'A warm spoonful of ')+herbs:'Buttery stock with fresh herbs'
 const crumb=layered?undefined:{kind:'broth',shape:'broth',color:brothColor(wash,course).getHex()}
 return {course,x,z,y:layered?.824:.818,food,crumb,key:'delivered-'+orders.arrival,
    label:'Taste '+name.toLowerCase(),title:{name,flavour,shape:crumb?.shape}}
}
export function atDinner(r,consider){
 const {x,z,y}=r.pos,a=r.interaction,h=y-base
 const b=r.supportBlock
 if(b?.carrier){
    const frame=a.map.house.serviceFrame?.()
    if(!frame||frame.lid<.887||b.kind==='cloche'||a.recent.has('entremets'))return
    const cake=a.map.near(x,z).find(o=>o.carrier&&o.kind==='pastry')
    if(!cake||hypot(x-cake.x,z-cake.z)>.223)return
    const [name,flavour,color,shape]=menu.entremets
    consider({type:'taste',food:0,key:'entremets',title:{name,flavour,shape},crumb:{kind:'entremets',color,shape},
       x:cake.x,z:cake.z,y:cake.top-base-.017,pastry:cake,label:'Taste the entremets',button:'Taste'},0)
    return
 }
 if(h<.735||h>.938)return
 for(const {x:X,z:Z,parts,seat,reader,service,guest} of dinnerPlaces){
    if(abs(x-X)>.348||abs(z-Z)>.348)continue
    const d=hypot(x-X,z-Z)
    const placed=service&&r.cooking.orders.atSeat(guest)
    if(reader&&!placed?.served&&d<.342){
       consider({x:X,y:.79,z:Z,guest,seat,reader,type:'menu',key:reader,label:'Read the menu',button:'Menu'},d-.158)
       continue
    }
    const offer=part=>{
       if(!part||a.recent.has(part.key))return
       const dist=hypot(x-part.x,z-part.z)
       if(dist>.266||h>part.y+.094)return
       const repeat=a.bites.at(-1)?.crumb?.kind===part.crumb?.kind
       const main=part.crumb?.kind
       const bias=repeat?.062:['souffle','meringue','scallop'].includes(main)?-.031:0
       consider({type:'taste',button:'Taste',guest,seat,...part},dist-.081,bias)
    }
    if(placed)offer(freshlyServed(placed,X,Z))
    else for(const part of parts)offer(part)
 }
}
