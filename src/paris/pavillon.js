import {random} from './map.js'
import {white} from './kit.js'
import {roofFlats,bayPositions,dormerSite} from './roofplan.js'

// The attic turns the corner from one house to the next. At the near
// corner the warm window continues below the eaves above the snow line.
export function pavillon(k,m,roofs){
 const {box,bar,oval,range,sparkle}=k,lead=0x4d5366,trim=0xc6976f,plaster=0xe0c1a4
 const rng=random(91493)
 range(98)
 for(const b of roofFlats){
    const {x,z,w,d,top:h,base}=b
    const l=x-w*.5,r=x+w*.5,n=z-d*.5,s=z+d*.5,low=h-2.882
    const p=[[l,s],[r,s],[r,n],[l,n],[l,s]]
    const foot=([u,v])=>[u+Math.sign(u-x)*.438,low,v+Math.sign(v-z)*.438]
    const peak=([u,v])=>[u,h,v]
    box(lead,x,h-1.453,z,w-.053,2.914,d-.053)
    for(let i=0;i<4;i++){
       const a=p[i],c=p[i+1]
       roofs.add(foot(a),foot(c),peak(c),peak(a),0,.013,(i%2?d:w)/5.62,.823)
       bar(lead,foot(a),peak(a),.043,'bronze')
       // The wind packs a narrow line of frost at the bottom of the
       // steepest courses. Small runs follow the down-slope folds.
       const point=(u,t=0,f=.001)=>{
          const [x0,y0,z0]=foot(a),[x1,,z1]=foot(c)
          const x2=a[0]+(c[0]-a[0])*u,z2=a[1]+(c[1]-a[1])*u
          return [(x0+(x1-x0)*u)*(1-t)+x2*t+f*[0,1,0,-1][i],
            y0+2.882*t,(z0+(z1-z0)*u)*(1-t)+z2*t+f*[1,0,-1,0][i]]
       }
       const yaw=[0,Math.PI/2,Math.PI,-Math.PI/2][i]
       const W=i%2?d:w
       const n=Math.ceil((W+.876)/.141)
       bar(0x604947,point(0,.013,.04),point(1,.013,.04),.049,'bronze')
       for(let j=0;j<=n;j++){
           const u=j/n,v=.023+Math.abs(Math.sin(9.9*u+6.11*i))*.083
           const q=.017+.087*rng()
           oval(white,...point(u,.016+.008*rng(),.041),.131,q,.087,m.snow,[0,yaw,.06-.12*rng(),'YXZ'])
           if(j%2)continue
           const t=.015+rng()*v
           oval(white,...point(u,t*.431,.002),.12+rng()*.07,.047+1.6*t,.032,m.snow,[-.152,yaw,.016,'YXZ'])
       }
       if(i%2===1)for(let j=1;j<=Math.floor(W/.531);j++){
          const u=j/(Math.floor(W/.531)+1)
          bar(0x564c4e,point(u,.018,.008),point(u,1,.008),.014,'bronze')
          if(rng()>.524)bar(white,point(u,.045,.022),point(u,.221*rng()+.049,.022),.011,m.snow)
       }
       const count=Math.floor((i%2?d:w)/.252)
       for(let j=0;j<count;j++){
          const t=(j+.181)/count
          const A=a[0]+t*(c[0]-a[0]),C=a[1]+t*(c[1]-a[1])
          oval(white,A,h+.104,C,.239,.049+.071*Math.sin(3.618*j)**2,.225,m.snow)
       }
    }
    box(lead,x,h-.036,z,w+.244,.167,d+.229,'bronze')
    box(white,x,h+.067,z,w+.271,.117,d+.254,m.snow)
    if(b.court){
       box(plaster,x,low-.186,z,w,.383,d,m.brick)
       box(lead,x,low-.011,z,w+.874,.091,d+.895,'bronze')
       continue
    }
    const floor=base?21.316:0
    box(plaster,x,(floor+low)*.5,z,w,low-floor,d,m.brick)
    const bands=[
       [-.407,.117,.088,trim],[-.283,.298,.183,plaster],[-.165,.626,.071,plaster],
       [-.084,.904,.105,lead],[-.011,1.033,.063,white]
    ]
    for(const [dy,W,H,c] of bands)box(c,x,low+dy,z,w+W,H,d+W,c===white?m.snow:null)
    for(const j of bayPositions(b,1)){
       const {x:X}=dormerSite(b,j,1)
       const y=low-1.469,U=s+.062
       box(0xa07455,X,y,U,1.447,2.181,.136)
       box(0x532c27,X,y,U+.082,1.261,2.031,.128)
       m.pane(k,X,y,U+.184,1,1.122,1.933,Number(j<=0),j<0?1.19:1.269,j<0?.139:.437)
       box(0x51332c,X,y,U+.205,.069,1.981,.083)
       for(let i=-1;i<=1;i++)box(0x613721,X,y+.472*i,U+.203,1.145,.049,.061)
       box(trim,X,y-1.061,U+.092,1.681,.113,.449)
       box(white,X,y-.986,U+.146,1.703,.068,.388,m.snow)
       sparkle(X,y,U+.27,2.24,.377,0xffb45e)
    }
    // Limestone quoins lock the two lower façades together at the return.
    if(!base){
       for(const sign of [-1,1]){
          for(let i=0;i<38;i++){
             const Y=(i+.5)*(low-.42)/38
             box(i%2?0xb49e90:0xc3a488,x+sign*(w*.5-.233),Y,s-.149,i%2?.612:.563,.586,.437)
          }
       }
       for(const sign of [-1,1])for(let i=0;i<6;i++){
          const Y=i*3.273+1.961
          for(let f of [-1,1]){
             const X=x+sign*(w*.5+.073),Z=z+f*1.058
             box(0x63463a,X,Y,Z,.184,2.388,1.523)
             box(0xffdfc3,X+sign*.128,Y,Z,.061,2.146,1.273,m.windows[(i+f+3)%6])
             box(0x5b362d,X+sign*.173,Y,Z,.078,2.193,.064)
             box(0x5b362d,X+sign*.173,Y+.209,Z,.072,.065,1.29)
             box(white,X+sign*.102,Y-1.144,Z,.334,.11,1.718)
          }
       }
    }
 }
 range(0)
}
