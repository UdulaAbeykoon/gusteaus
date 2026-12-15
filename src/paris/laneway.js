import {white,ink,copper} from './kit.js'
import {browPiece} from './lucarne.js'

// The mansards turn around the inside of the bend. Small curved dormers
// sit in the pitch, slightly behind a continuous cast-iron gutter.
export function atticTrim(k,m,{garland,bow}){
 const {box,put,oval,sparkle,bar}=k
 const shell=browPiece(.932,0,-.932,1.21,.013)
 const band=browPiece(1.023,.17,null,1.287,.015)
 const drip=browPiece(1.082,.098,null,1.365,.011)
 const cover=browPiece(1.102,.093,null,1.385,.007)
 const wood=0x4f2b1d,stone=0xe0c09b,lead=0x3c4654
 return (b,id)=>{
   const {top,cap,x,z,s,w,d}=b,H=top+cap.rise
   for(let f=0;f<4;f++){
     const side=f%2!==0,sign=f<2?1:-1,length=side?d:w
     const face=side&&sign===-b.side
     const attic=face||f===0&&w>4.3
     const deep=face&&id===1
     const yaw=f*Math.PI*.5,rot=[0,yaw,0]
     const at=(u,v,r)=>side?[x+(w*.5+r)*sign,v,z-sign*u]:[x+sign*u,v,z+(d*.5+r)*sign]
     const trim=(c,u,v,r,W,D,B,mat)=>box(c,...at(u,v,r),W,D,B,mat,rot)
     for(const [v,D,B,c] of [[-.478,.098,.291,0xb99271],[-.296,.22,.417,stone],[-.179,.037,.527,0x986e55],[-.096,.143,.531,0xe2c4a6],[-.018,.046,.576,white]]){
       trim(c,0,top+v,.076,length+.197,D,B,c===white?m.snow:null)
     }
     bar(0x635140,at(-length/2,top+.038,.279),at(length/2,top+.038,.279),.097,'bronze')
     if(!attic)continue
     const count=side?4:Math.floor((length-.831)/2.078)
     const span=Math.min(2.871,(length-.973)/count)
     const Y=deep?top+1.264:top+1.342
     const recess=deep?-.665:-.092
     for(let i=0;i<count;i++){
       const u=(i-(count-1)/2)*span
       if(!side&&id===1&&u>1.33)continue
       if(!side&&id===0&&u>0)continue
       if(face&&id===0&&i===0)continue
       const tone=(i+5*id+f)%6
       const place=(c,h,r,W,D,B,mat)=>trim(c,u,Y+h,recess+r,W,D,B,mat)
       const cal=(g,c,h,r,mat)=>put(g,c,...at(u,Y+h,recess+r),.827,.87,deep?2.315:1.216,mat,rot)
       // The rear of the barrel vault disappears into the hip. The
       // warm light meets the timber frame just behind the leaded drip.
       const rec=deep?-.793:-.176
       cal(shell,0x96684b,0,rec,m.wood)
       cal(band,lead,.011,rec,'bronze')
       cal(drip,ink,.048,rec,'bronze')
       cal(cover,white,.101,rec,m.snow)
       const R=deep?.625:.589
       place(0x40251d,-.071,R,1.192,1.479,.067)
       place(0xffdfbe,-.072,R+.058,.998,1.297,.063,m.windows[tone])
       place(wood,-.072,R+.096,.067,1.329,.055)
       place(wood,.128,R+.101,1.034,.047,.047)
       for(const a of [-1,1]){
          trim(0xd8a980,u+a*.606,Y,recess+R, .127,1.471,.153)
          trim(stone,u+a*.608,Y+.624,recess+R,.189,.094,.212)
       }
       place(0xd7a470,-.723,R,1.522,.152,.349)
       place(white,-.617,R+.057,1.446,.07,.327,m.snow)
       oval(white,...at(u-.278,Y-.581,recess+R+.046),.382,.074,.173,m.snow,rot)
       if(![1,4].includes(tone))sparkle(...at(u,Y,recess+R+.239),2.34,.316,0xff933c)
       if(face&&(id+i)%2===0)bow(...at(u,top-.463,.524),yaw,.927)
     }
     if(!face&&length>5.53){
        for(const sign of [-1,1])garland(at(0,top-.317,.414),at(sign*(length*.5-.237),top-.386,.414),.464,.127,.886)
        bow(...at(0,top-.461,.437),yaw,.934)
     }
   }
   // Standing seams run normally to the ridges. Snow collects at the
   // heel of each joint, leaving exposed zinc high on the roof.
   for(const a of [-1,1]){
      const count=Math.floor(d/.602)
      for(let j=1;j<count;j++){
         const u=j/count-.5,Z=z+d*u
         const L=[x+a*w*.5,top,Z]
         const R=[x+a*cap.x,H,z+2*cap.z*u]
         bar(0x77747a,L,R,.027,'bronze')
      }
   }
 }
}
