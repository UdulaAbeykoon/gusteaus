import * as T from 'three'
import {texture} from '../materials.js'
import {random} from '../map.js'
// The label unwraps at the centre of the tasting notes, opposite the
// engraving. Keep the print continuous either side of the UV seam.
const {sin,cos,PI}=Math
export function etiquette(m,red){
 const ink=red?'#511723':'#243d29',gold=red?'#b27a39':'#96783a',paper=red?'#f1ddb6':'#efe4c2'
 const rng=random(red?1181:7281)
 const atlas=texture(2048,704,(c,w,h)=>{
    c.fillStyle=paper;c.fillRect(0,0,w,h)
    function line(x,y,X,Y,colour=ink,n=1){
       c.beginPath();c.moveTo(x,y);c.lineTo(X,Y)
       c.strokeStyle=colour;c.lineWidth=n;c.stroke()
    }
    function set(text,x,y,size,style='',colour=ink,limit=1024){
       c.fillStyle=colour;c.font=style+' '+size+'px Georgia,serif'
       c.textAlign='center';c.fillText(text,x,y,limit)
    }
    function oval(x,y,w,h,angle,fill,stroke,width=1){
       c.beginPath();c.ellipse(x,y,w,h,angle,0,2*PI)
       if(fill){c.fillStyle=fill;c.fill()}
       if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
    }
    function crest(x,y,r,mark,star=false){
       c.save();c.translate(x,y);c.scale(r/100,r/100)
       for(let i=0;i<36;i++){
          c.rotate(PI/18);oval(0,-91,8,11,0,gold)
       }
       oval(0,0,95,95,0,paper,ink,2)
       oval(0,0,85,85,0,ink,gold,3)
       oval(0,0,77,77,0,null,paper,1)
       set(mark,0,22,mark.length===1?81:58,'bold italic',paper)
       if(star)for(const k of [-1,1]){
          line(-36,k*37,36,k*37,gold,3)
          oval(0,k*37,6,6,0,paper,gold)
       }
       c.restore()
    }
    function vineyard(x,y){
       c.save();c.translate(x,y)
       oval(0,0,189,89,0,paper,gold,4)
       oval(0,0,179,81,0,null,ink,1.7);c.clip()
       for(let i=-6;i<=6;i++){
          const t=i*9
          line(-197,t,99+71*rng(),t,ink,.5+rng())
       }
       for(const sign of [-1,1]){
          c.save();c.scale(sign,1)
          for(let i=0;i<16;i++)line(0,39+i*3,181,1+i*3,ink,i%5?.9:1.9)
          for(let i=0;i<12;i++)line(49+i*6,18,45+17*i,79,gold,1.2)
          for(const xx of [114,132,159]){
             const v=rng()*30+16
             line(xx,34,xx,-24,ink,2)
             oval(xx,8-v*.5,6+rng()*5,v,0,ink)
             for(let i=0;i<13;i++)line(xx-7,9-i*2,xx+rng()*5,7-i*2,gold,.9)
          }
          c.restore()
       }
       function wing(X,W,Y,R,tower=false){
          c.fillStyle=paper;c.fillRect(X-W/2,Y,W,36-Y)
          c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(X-W/2,Y,W,36-Y)
          c.beginPath();c.moveTo(X-W/2-4,Y);c.lineTo(X+W/2+4,Y);c.lineTo(X+W*R,Y-21);c.lineTo(X-W*R,Y-21)
          c.closePath();c.fillStyle=ink;c.fill()
          for(let i=1;i<=4;i++)line(X-W*.23,Y-4*i,X+W*.396,Y-4*i,gold,1)
          for(let i=0;i<5;i++)line(X+W*.5-3*i,Y,X+W*.5-3*i,36,ink,1)
          const n=tower?3:8
          for(let i=0;i<n;i++){
             const x=X+W*((i+.5)/n-.5)
             for(let a=Y+6;a<30;a+=16){
                c.fillStyle=ink;c.fillRect(x-2.7,a,5.4,9)
                line(x-4,a+11,x+4,a+11,ink,1)
             }
          }
          if(tower)line(X,Y-19,X,Y-29,ink,2)
       }
       wing(0,162,-8,.391)
       for(const k of [-77,77])wing(k,39,-21,.22,true)
       wing(0,51,-34,.041,true)
       line(-186,36,181,36,ink,3)
       for(let i=0;i<20;i++)line(-155+rng()*30,37+3*i,154-rng()*63,37+3*i,ink,.93)
       c.restore()
    }
    for(const y of [0,h]){
       const k=y? -1:1
       line(0,y+k*24,w,y+k*24,ink,8)
       line(0,y+k*39,w,y+k*39,gold,3)
       line(0,y+k*51,w,y+k*51,gold,1)
       for(let j=0;j<64;j++)oval(j*32,y+40*k,6,3.4,0,gold)
    }
    for(const x of [0,w]){
       set('M A I S O N   G U S T E A U',x,142,32,'bold')
       set(red?'La réserve du chef':'Huile de Provence',x,216,59,'bold italic')
       line(x-208,245,x+208,245,gold,3)
       const lines=red?['Un vin ample et souple,','aux notes de cerise noire,','de prune et d’épices douces.','Il accompagne les viandes','rôties et les plats mijotés.']:
          ['Récoltées à la main, les olives','de notre domaine donnent','une huile fruitée et poivrée.','À verser en filet sur les légumes','et le pain encore chaud.']
       for(let j=0;j<lines.length;j++)set(lines[j],x,307+j*43,34,'italic')
       line(x-166,521,x+166,521,gold,2)
       set('F R A N C E',x,594,32,'bold')
    }
    const x=w/2
    vineyard(x,173)
    set('Gusteau’s',x,393,150,'bold italic',ink,722)
    set(red?'B O R D E A U X':'P R O V E N C E',x,478,59,'bold')
    line(x-257,509,x+257,509,gold,2)
    set(red?'Réserve   •   Vin rouge':'Huile d’olive vierge extra',x,561,42,'italic')
    set('P  A  R  I  S',x,623,29,'bold',gold)
    for(const s of [-1,1]){
       crest(x+s*294,186,53,s<0?'G':red?'76':'O',true)
       crest(x+s*501,349,84,'G')
       for(const v of [-1,1])for(let i=0;i<9;i++){
          const a=i*.18
          const j=x+s*(501+26*sin(2*a)),k=349+v*(111+18*i)
          for(const u of [-1,1])oval(j+u*13,k,5,16,u*.927,0,gold,2.4)
       }
    }
    // Rag paper fibres and the occasional dark fleck in the cream stock.
    for(let j=0;j<43500;j++){
       const u=rng(),v=rng()
       c.fillStyle=j%3?'rgba(255,253,226,.237)':'rgba(83,34,3,.142)'
       c.fillRect(w*u,h*v,.8+3.72*rng(),.55+1.46*rng())
    }
 })
 atlas.anisotropy=8
 return m.light(new T.MeshStandardMaterial({map:atlas,roughness:.731,bumpMap:atlas,bumpScale:.000069}))
}
