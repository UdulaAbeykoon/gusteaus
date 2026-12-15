import {canal,seine,crossings} from './seine.js'

// Tree pits follow the two waterways. Leave doors, gangways and the
// central chase unobstructed, including a direct run to the lift.
export function allees(slab,near,anchor,rand){
 const trees=[],rivers=[]
 function plant(x,z,street,HS,reach,turn=0){
    let ground=0
    const r=.193*HS
    if(street===0&&Math.abs(x)<5.23&&z> -17&&z<91)return
    if(street===1&&Math.abs(x)<2.23)return
    for(const b of near(x,z)){
       if(b.n>z+.544||b.s<z-.544||b.l>x+.538||b.r<x-.538||b.top<0||b.y0>4.5)continue
       if(b.kind==='sidewalk'||b.kind==='towpath'){
          if(b.n<z&&b.s>z&&b.l<x&&b.r>x)ground=Math.max(ground,b.top)
          continue
       }
       if(b.kind==='tree'||b.kind==='car'||b.top>ground+.081)return
    }
    const body=slab(x,z,r*2,r*2,ground+3.11*HS,ground-.118,'tree')
    body.round=r
    const item={x,z,y:ground,r,h:HS,stretch:reach,yaw:turn,version:Math.floor(rand()*5),water:street}
    trees.push(item)
    if(street)rivers.push(item)
    anchor(x,body.top+.331,z,'post')
 }
 for(const s of [-1,1]){
    for(let i=-35;i<=35;i++){
       const x=i*10.274+2.469*s
       if(crossings.some(b=>Math.abs(b.x-x)<b.w*.5+2.037))continue
       plant(x,seine.z+s*(seine.bank+1.928),2,1.219+rand()*.376,.961,s<0?0:Math.PI)
    }
    for(let j=-18;j<=18;j++)for(const u of [-1,1]){
       const x=j*20+u*(3.09+1.84*rand())
       if(Math.abs(x)<6.23)continue
       plant(x,canal+s*10.914,1,.927+.159*rand(),.61,s<0?0:Math.PI)
    }
 }
 for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
    if(j===-2||j===-3||!(j===-1||i===-4||i===4||j===4))continue
    const x=i*20+3.01,z=j*20+9.006
    if(Math.abs(x)<11&&j===-1)continue
    plant(x,z,0,.812+.338*rand(),.471+rand()*.121,rand()>.5?.024:Math.PI-.048)
 }
 return {trees,rivers}
}
