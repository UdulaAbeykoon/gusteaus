// Every entry is a live game input. Positive counts advance the simulation at 60 Hz.
// +/– are down/up, plain words are presses. There are no recorded pixels in here.
export const actions={
  jump:['1',1,'+w +Space',22,'-w -Space',30,'+x',126,'-x',16],
  eat:['1',1,'+w +Space',22,'-w -Space',35,'e',111,'e',106],
  run:['r',1,'+w +Space',670,'-w -Space'],
  window:['l',1,'+w',140,'-w'],
  bite:['k',12,'e',125,'e',43,'+x',94,'-x',27],
  glass:['k',12,'+a',52,'-a',19,'e',137],
  dive:['k','+Shift +w +a',63,'-a +Space',36,'-Shift -w -Space',39,'x +s +a',36,'-a',35,'-s e',66,'q',64,'x',57],
  cook:['k',14,'+Enter',103,'+w',61,'-w e',44,'-Enter',148,'q',43,'+a',24,'-a +d',24,'-d',25,'q',36,
    'e',37,'d',12,'+e',234,'-e +w +a',57,'-a',25,'-w',17,'+e',260,'-e',16,'d',16,
    '+e',37,'-e',168,{trace:82},38,'e',71,'+a',417,'-a',13,'e',650],
  crepe:['k',14,'Enter',177,'+w',146,'-w +a',67,'-a',15,'e',43,'+e',209,'-e',20,'e',54,'e',73,
    'e',276,'+a',27,'-a +d',18,'-d',125],
  confit:['k',14,'Enter',177,'e',36,'d',8,'+e',234,'-e +w +a',71,'-w',54,'-a',18,'e',35,
    '+e',53,'d',113,'a',331,'-e',9,'d',16,'e',175]
}
export function strokes(track){
 const events=new Map()
 let n=0
 const emit=(type,key,u,v)=>{
   if(!events.has(n))events.set(n,[])
   events.get(n).push({type,key,u,v})
 }
 for(const a of actions[track]){
   if(typeof a==='number'){n+=a;continue}
   if(a.trace){
     for(let i=0;i<=a.trace;i++){
       const t=2*Math.PI*i/a.trace
       emit('mouse',i?'move':'down',.056*Math.sin(t)**3,-.0034*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))-.009)
       n++
     }
     emit('mouse','up');continue
   }
   for(const key of a.split(' ')){
      const sign=key[0]
      if(sign==='+'||sign==='-')emit(sign==='+'?'down':'up',key.slice(1))
      else emit('press',key)
   }
 }
 return {n,events}
}
export async function send(page,events){
  for(const ev of events||[]){
    if(ev.type!=='mouse'){await page.keyboard[ev.type](ev.key);continue}
    if(ev.key==='up'){await page.mouse.up();continue}
    const [x,y]=await page.evaluate(({u,v})=>{
      const {engine:e,run:r}=paris
      if(!r.cooking.piping) throw Error('Lost soup at '+r.cooking.state)
      const bowl=e.crew.tools.platter.bowl
      const q=e.screen(bowl.localToWorld(bowl.position.clone().set(u,.071,v)))
      return [q.x*innerWidth,q.y*innerHeight]
    },ev)
    await page.mouse.move(x,y)
    if(ev.key==='down')await page.mouse.down()
  }
}
// One continuous run through the gutter and the kitchen window to the worktop.
const land=['r',1,'+w +Space',577,'-w -Space',4]
const palm=['+Enter',81,'e',14,'+w',43,'-w -Enter',161,'q',34,'+a',30,'-a +d',28,'-d',10,'q',36]
actions.bridge=[...land,'e',114,...palm,'e',37,'d',12,'+e',164,'-e']
actions.tilt=[...land,'+a',50,'-a',12,'e',98]
actions.ladle=['k','l',1,'+w',166,'-w',20,'e',60,'e',43,'e',127,'q',75]
actions.sprig=['k','l',1,'+w',68,'-w',25,'+e',55,'+a',36,'-a +d',46,'-d',76,'-e']
actions.baker=['k',12,'+d',83,'-d',16,'q',118,'+e',114,'-e',54]
actions.chef=['k',14,...palm,'e',37,'d',12,'+e',170,'-e']
