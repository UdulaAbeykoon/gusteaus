const {scan,rows,sizes,video,thumbs,captures,masks}=/*DATA*/
const $=id=>document.getElementById(id),v=$('film'),times=scan.frames
const scenes=[
 ['The service trolley','Over the plate','The clip opens mid-jump. The short hop from the service trolley clears the stack of plates on the way to the counter. Let go of the movement keys as the feet land.'],
 ['The window station','A closer look','The head dips towards the vegetables. The forepaws rest on the porcelain and the nose hovers above the dish. In free roam, the rat smells the food and leaves it in place.'],
 ['The window station','The first scent','After the dip, the nose lifts and the eyelids close. Watch how the shoulders settle before the paws and whiskers come to rest.'],
 ['The rooftops','Out into the snow','The recording cuts to a low chase view with the tower above the runner. The playable roof has room to turn around, stop, or leave the path.'],
 ['The rooftops','Past the flowers','Warm windows, plants and a lantern pass close to the camera. The path between the pots gives a clear line towards the pipe.'],
 ['The rooftops','Over the pipe','The rat clears the low copper pipe on the roof of the covered passage. The tail lifts as the hind paws tuck over the pipe.'],
 ['The rooftops','Find a stride','The paws reach for the slate and the hips settle. A low camera keeps the city visible above the rat’s ears.'],
 ['The gutter','Into the slide','The slide follows the slope of the roof. The body sinks and turns as the tail drifts sideways. Steer to change the line through the gutter.'],
 ['The gutter','Under the ice','The icicles cross the upper edge of the view. Reflections stretch along the wet channel as it starts to turn down towards the street.'],
 ['The gutter','Down the chute','The curve of the metal carries the rat towards the illuminated sign. Look at the centre of the channel to anticipate the jump.'],
 ['The lights','The long reach','The leap rises towards a string of lights above the street. The arms extend just before the paws meet the cable.'],
 ['The lights','Hang on','Both paws take hold while the hind feet swing forward. The camera follows the pendulum through its lowest point.'],
 ['The lights','Let go','The body peels away from the lights beside the big letter G. Watch the tail curl around as the hind feet swing through.'],
 ['The awning','On the canvas','Snow gives way to stripes on the way up the sloping awning. The canvas leads to an opening in the restaurant wall.'],
 ['The kitchen window','Through the sill','A jump at the top of the awning carries the rat inside. Cool moonlight gives way to the kitchen lamps during the arc.'],
 ['The window station','Along the steel','After the window crossing in the recording, the camera follows a counter beside the cooks. Use the window station shortcut to try the same run.'],
 ['The window station','The cook’s hands','The cook works above the board while the rat moves past at counter height. You can keep going to the sink or turn back towards the dish.']
]
const steps={
  hop:['Try the short hop','Press 1, then W and Space together. Release them on landing and hold X to smell the dish.','trolley'],
  sniff:['Visit the window station','Press L, then hold X while standing beside the plate. Drag to adjust the view.','counter'],
  run:['Run along the counter','Press L and hold W. Pass the bread, tomatoes and steaming copper pot.','counter'],
  vault:['Play the rooftop run','Press R and hold W + Space. Follow the lights to the kitchen and release on the prep table.','home']
}
const num=v=>String(v).padStart(2,'0'),frac=x=>x.toFixed(2)+'%',centre=s=>Math.round(s.x*100)+'% · '+Math.round(s.y*100)+'%'
let frame=0,shot=-1,callback=0
function compareShape(){
 const canvas=$('outlines'),ctx=canvas.getContext('2d')
 const {width:w,height:h}=canvas
 ctx.clearRect(0,0,w,h)
 if(!masks[shot])return
 const {a,b}=masks[shot],coverage=new Uint8Array(w*h)
 for(let i=0;i<a.length;i+=2)coverage.fill(1,a[i],a[i]+a[i+1])
 for(let i=0;i<b.length;i+=2)for(let j=b[i];j<b[i]+b[i+1];j++)coverage[j]|=2
 const rgba=[[0,0,0,0],[109,184,242,245],[255,164,90,246],[248,240,216,222]]
 const bitmap=ctx.createImageData(w,h)
 for(let i=0;i<coverage.length;i++)if(coverage[i])bitmap.data.set(rgba[coverage[i]],4*i)
 ctx.putImageData(bitmap,0,0)
 $('ratio').textContent=rows[shot].shared?.toFixed(1)+'%'
 canvas.setAttribute('aria-label','Shot '+(shot+1)+'. Overlap of the two silhouettes '+$('ratio').textContent+'. Blue for recording, gold for game, ivory for both.')
}
function change(i){
 frame=Math.min(Math.max(i,0),times.length-1)
 const time=times[frame]
 $('seek').value=frame
 $('time').textContent=time.toFixed(3)+' s'
 $('line').style.left=(100*frame/(times.length-1))+'%'
 $('counter').textContent='Frame '+(frame+1)+' of '+times.length
 const index=Math.max(0,rows.findLastIndex((r,j)=>time>=(j===3?3.55:j?(r.at+rows[j-1].at)/2:0)))
 if(shot===index)return
 shot=index
 if($('monitor').classList.contains('shape'))compareShape()
 const [location,beat,note]=scenes[shot],row=rows[shot]
 $('location').textContent=location;$('number').textContent=num(1+shot)
 $('beat').textContent=beat;$('note').textContent=note
 $('still').src=captures[shot];$('still').alt=beat+' in the playable scene'
 const [title,move,target]=steps[row.mode]
 $('go').firstChild.textContent=title+' ';$('go').href='Paris.html?place='+target
 $('move').textContent=move
 $('stamp').textContent=row.at.toFixed(3)+' s'
 const scale=Math.max(row.source.area,row.game.area,3)*1.07
 for(const [el,value] of [[$('barRef'),row.source.area],[$('barGame'),row.game.area]]){
    el.querySelector('i').style.width=value/scale*100+'%'
    el.lastElementChild.textContent=frac(value)
 }
 for(const [j,b] of Array.from($('contact').children).entries()){
   b.setAttribute('aria-pressed',String(j===shot))
   if(j===shot){
     const r=b.getBoundingClientRect(),box=$('contact').getBoundingClientRect()
     if(r.x<box.x||r.right>box.right)$('contact').scrollLeft+=r.x+r.width/2-box.x-box.width/2
   }
 }
}
function seek(i){
 v.pause()
 change(i)
 if(v.readyState)v.currentTime=times[frame]+.001
}
function play(){if(v.paused){if(frame===times.length-1)seek(0);v.play().catch(()=>{})}else v.pause()}
for(const [i,r] of rows.entries()){
 const btn=document.createElement('button'),row=document.createElement('tr'),name=num(i+1)+' '+scenes[i][1]
 btn.title=name+' · '+r.at.toFixed(3)+' s'
 btn.setAttribute('aria-label',btn.title)
 btn.innerHTML='<img src="'+thumbs[i]+'" alt=""><b>'+num(1+i)+'</b>'
 btn.onclick=()=>seek(r.frame)
 $('contact').appendChild(btn)
 const cells=[r.at.toFixed(3)+' s',r.time.toFixed(3)+' s',frac(r.source.area),frac(r.game.area),Number.isFinite(r.shared)?frac(r.shared):"—",Number.isFinite(r.rawOverlap)?frac(r.rawOverlap):'Same',centre(r.source),centre(r.game)]
 row.innerHTML='<td><button>'+name+'</button></td>'+cells.map(c=>'<td>'+c+'</td>').join('')
 row.querySelector('button').onclick=()=>{seek(r.frame);$('review').scrollIntoView({block:'start'})}
 $('rows').appendChild(row)
}
$('seek').max=times.length-1
$('seek').oninput=e=>seek(+e.target.value)
$('back').onclick=()=>seek(frame-1);$('next').onclick=()=>seek(frame+1)
$('play').onclick=v.onclick=play
$('speed').onchange=e=>v.playbackRate=+e.target.value
const modes=['pair','over','shape']
$('shape').hidden=masks.some(m=>!m)
for(const id of modes)$(id).onclick=()=>{
 const match=id==='shape'
 $('monitor').classList.toggle('overlay',id==='over')
 $('monitor').classList.toggle('shape',match)
 $('shared').hidden=!match
 $('gameLabel').textContent=match?'Both outlines':'Game capture'
 $('explanation').innerHTML=(match?'Blue for source, gold for game, ivory for both.':'Approximate silhouette area at the selected marker.')+' <a href="#method">Method</a>'
 if(match)compareShape()
 for(const k of modes)$(k).setAttribute('aria-pressed',String(id===k))
}
$('split').oninput=e=>$('monitor').style.setProperty('--wipe',e.target.value+'%')
const key=e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('button,select,input,summary,a'))return
 if(!['ArrowLeft','ArrowRight','Space'].includes(e.code))return
 e.preventDefault()
 if(e.code==='Space')play()
 else if(e.shiftKey)seek(rows[Math.min(16,Math.max(0,shot+(e.code==='ArrowLeft'?-1:1)))].frame)
 else seek(frame+(e.code==='ArrowLeft'?-1:1))
}
document.addEventListener('keydown',key)
const peak=Math.max(...scan.change)
$('graph').setAttribute('d','M0 44 '+scan.change.map((y,x)=>'L'+x+' '+(43-43*Math.sqrt(y/peak)).toFixed(1)).join(' ')+' L748 44 Z')
function progress(){
 if(v.paused)return
 change(times.findLastIndex(t=>t<=v.currentTime+.0005))
 callback=requestAnimationFrame(progress)
}
function label(){
 const txt=(v.paused?'Play':'Pause')+' recording'
 $('play').setAttribute('aria-label',txt);$('play').title=txt
 $('play').querySelector('use').setAttribute('href',v.paused?'#start':'#pause')
}
v.onplay=()=>{label();progress()}
v.onpause=()=>{label();cancelAnimationFrame(callback)}
v.onended=()=>change(times.length-1)
const {rat,china,prep,kitchen,dining,tables,seats}=sizes
for(const [name,n] of [['Nose to rump',rat.body],['Tail',rat.tail],['On all fours',rat.low],['Standing',rat.high],['Plate diameter',china],['Prep surface',prep]]){
 const box=document.createElement('div')
 box.className='scaleList'
 box.innerHTML=name+'<div><i style="width:'+n*100+'%"></i></div><span>'+(100*n).toFixed(1)+' cm</span>'
 $('sizes').appendChild(box)
}
const room=v=>v.slice(0,2).map(a=>a.toFixed(1)).join(' × ')+' m'
$('roomSize').textContent='The kitchen measures '+room(kitchen)+'. The '+room(dining)+' dining room seats '+seats+' at '+tables+' tables.'
change(rows[2].frame)
v.onloadedmetadata=()=>{v.playbackRate=+$('speed').value;seek(frame)}
v.src=URL.createObjectURL(new Blob([Uint8Array.from(atob(video),c=>c.charCodeAt(0))],{type:'video/mp4'}))
