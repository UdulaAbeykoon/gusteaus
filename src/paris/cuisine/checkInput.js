import {atRail,canRead,nextAction,specials} from './tickets.js'
const $=name=>document.getElementById(name)
const set=(n,text)=>{if(n.textContent!==text)n.textContent=text}
export function checkInput(r,resetInput){
 const book=r.cooking.tickets
 const read=$('checkReader'),button=$('checks'),title=button.querySelector('strong'),note=button.querySelector('small')
 const pin=$('pinCheck').querySelector('span')
 let touch=false,pad=false,start=null
 const sync=()=>{
    const opened=book.open
    if(read.hidden===opened){
       read.hidden=!opened
       document.body.classList.toggle('tickets',opened)
       if(opened)read.focus({preventScroll:true})
       else $('scene').focus({preventScroll:true})
    }
    if(!opened)return
    const t=book.selected,pinned=t===book.pin
    const state=pinned?'Pinned':book.memory.has(t.id)?'Served':''
    set($('checkLabel'),[t.name,'Table '+t.table,t.dish,...t.lines,state].join('. '))
    set($('checkStep'),(book.index+1)+'  /  '+specials.length+(state?'  ·  '+state:''))
    set(pin,pinned?'Unpin order':'Pin order')
    for(const [id,key,controller] of [['prevCheck','A','←'],['nextCheck','D','→'],['pinCheck','E','A'],['putBack','Q','B']])
       set($(id).querySelector('kbd'),pad?controller:key)
 }
 function toggle(choose=false){
    if(book.open)book.close(r,choose)
    else if(!book.read(r))return false
    resetInput();sync()
    return true
 }
 const turn=dir=>{book.turn(r,dir);sync()}
 button.onclick=()=>toggle()
 $('putBack').onclick=()=>toggle()
 $('pinCheck').onclick=()=>toggle(true)
 $('nextCheck').onclick=()=>turn(1)
 $('prevCheck').onclick=()=>turn(-1)
 read.onpointerdown=e=>{
    if(e.target!==read)return
    start={x:e.clientX,y:e.clientY}
    read.setPointerCapture(e.pointerId)
 }
 read.onpointerup=e=>{
    if(!start)return
    const delta=e.clientX-start.x,y=e.clientY-start.y
    start=null
    if(Math.abs(delta)>Math.max(32,Math.abs(y)*.74))turn(delta>0?-1:1)
    else if(Math.abs(y)<11&&Math.abs(delta)<11){
       const dx=(e.clientX-innerWidth/2)/Math.min(innerHeight,innerWidth)
       if(Math.abs(dx)>.29)turn(Math.sign(dx))
    }
 }
 read.onpointercancel=()=>{start=null}
 return {
    get open(){return book.open},
    rail(secondary){return atRail(r,secondary)&&toggle()},
    key(e){
       const c=e.code
       if(c==='Tab'&&!e.shiftKey&&(book.open||document.activeElement===document.body||document.activeElement===$('scene'))){
          if(e.repeat)return true
          if(toggle())return true
       }
       if(!book.open)return false
       if(e.repeat)return true
       if(['KeyA','ArrowLeft'].includes(c))turn(-1)
       else if(['KeyD','ArrowRight'].includes(c))turn(1)
       else if(['Space','Enter','KeyE'].includes(c))toggle(true)
       else if(['KeyQ','Escape','KeyP','Backspace'].includes(c))toggle()
       return true
    },
    pad(p){
       if(!book.open)return !!(p.across&&canRead(r)&&toggle())
       if(p.back||p.pause)toggle()
       else if(p.across)turn(p.across)
       else if(p.jump)toggle(true)
       return true
    },
    update(padMode,finger,welcome){
       pad=padMode;touch=finger&&!pad
       sync()
       if(book.open)return
       const t=book.pin,ready=canRead(r)
       button.hidden=!ready&&!(t&&r.cooking.active&&r.cooking.active.type!=='table')
       if(button.hidden)return
       button.disabled=!ready
       button.classList.toggle('idle',!t&&!welcome)
       button.classList.toggle('pinned',!!t)
       set(title,t?t.name+'  ·  Table '+t.table:'Orders')
       set(button.querySelector('kbd'),pad?'← →':'Tab')
       const hint=touch?'Read kitchen orders':pad?'Kitchen orders (D-pad left or right)':'Kitchen orders (Tab)'
       if(button.title!==hint)button.title=hint
       note.hidden=!t
       if(t)set(note,nextAction(r,t))
    }
 }
}

