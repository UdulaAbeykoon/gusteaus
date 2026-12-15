// The atlas uses the same plan in metres as the room and city. Stroke
// widths are in display pixels, independent of the zoom of a particular leaf.
export const ink='#54372e',umber='#955438',paper='#f8eacb',claret='#8d2532',ocean='#508485'
export function pen(c,scale=1){
 const draw=(fill,outline,width)=>{
   if(fill){c.fillStyle=fill;c.fill()}
   if(outline){c.strokeStyle=outline;c.lineWidth=width/scale;c.stroke()}
 }
 function line(points,color=ink,width=1,fill){
    c.beginPath()
    for(const p of points)c.lineTo(p[0],p[1])
    if(fill)c.closePath()
    draw(fill,color,width)
 }
 function box(x,z,w,d,fill,outline,width=1,r=0){
    c.beginPath()
    if(r)c.roundRect(x-w*.5,z-d*.5,w,d,r)
    else c.rect(x-w*.5,z-d*.5,w,d)
    draw(fill,outline,width)
 }
 function dot(x,z,r,fill,outline,width=1){
    c.beginPath();c.arc(x,z,r,0,2*Math.PI)
    draw(fill,outline,width)
 }
 function hatch(x,z,w,d,size,color,thick=.5){
   c.save()
   c.beginPath();c.rect(x-w*.5,z-d*.5,w,d);c.clip()
   c.beginPath()
   const n=Math.ceil((w+d)/size)
   for(let i=0;i<=n;i++){
      const u=x-w*.5-d+i*size
      c.moveTo(u,z-d*.5);c.lineTo(u+d,z+d*.5)
   }
   c.strokeStyle=color;c.lineWidth=thick/scale;c.stroke()
   c.restore()
 }
 function word(text,x,y,size,color=ink,style='italic',align='center'){
    c.save()
    c.font=style+' '+size/scale+'px Georgia,serif'
    c.textAlign=align;c.textBaseline='middle'
    c.fillStyle=color;c.fillText(text,x,y)
    c.restore()
 }
 return {c,scale,line,box,dot,hatch,word}
}
export function worldPen(c,plan){
 const {w,h,scale:s,x,z,angle}=plan
 c.save()
 c.translate(w*.5,h*.5);c.rotate(angle);c.scale(s,s);c.translate(-x,-z)
 return pen(c,s)
}
export function compass(c,x,y,R,angle){
 const {line,dot,word}=pen(c)
 c.save();c.translate(x,y);c.rotate(angle)
 dot(0,0,R*.724,'#fff3d3a6',umber,.88)
 dot(0,0,R*.598,null,umber,.48)
 for(let k=0;k<32;k++){
    if(k%4)line([[0,-R*.722],[0,-R*.625]],umber,.61)
    c.rotate(Math.PI/16)
 }
 for(let k=0;k<8;k++){
    const r=k%2?R*.644:R
    line([[-.125*R,0],[0,-r],[.125*R,0]],k?ink:claret,.5,k?paper:claret)
    line([[0,0],[0,-r],[-.125*R,0]],k?ink:claret,.46,k?ink:claret)
    c.rotate(Math.PI/4)
 }
 dot(0,0,.128*R,paper,ink,.74)
 c.rotate(-angle)
 word('N',Math.sin(angle)*(R+7),-Math.cos(angle)*(R+7),10,claret,'bold')
 c.restore()
}
export function scaleBar(c,x,y,plan){
 const {scale,span}=plan,{box,word,line}=pen(c)
 const w=span*scale
 for(let i=0;i<4;i++)box(x+w*(i+.5)/4,y,w/4,2.81,i%2?paper:ink,ink,.68)
 for(const i of [0,1])line([[x+i*w,y+1.6],[x+i*w,y-4.21]],ink,.7)
 word(span+' m',x+w/2,y-9.73,10,ink,'normal')
}

