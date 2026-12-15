// Plane, sill and upper rail of each bay. Keep the dimensions here so
// the ironwork and physical steps stay together, including on the inward
// side of the bend. X grows east, a positive side faces west.
export function balconyPlan(wings,slab){
 const bays=[]
 for(const id of [1,3,4,5]){
    const b=wings[id],s=b.side
    const levels=Math.round((b.top-b.y0-2.069)/3.29)
    const step=(b.top-b.y0-1.152)/levels,last=levels-1
    for(const floor of [last-1,last]){
      if(floor!==last&&(id===3||id===1))continue
      const y=b.y0+(floor+.5)*step
      const rail=y-step*.332+.634
      for(let j=-2;j<=2;j++){
        if(id===1&&j===2||id===3&&j>0||floor!==last&&j%2!==0)continue
        const z=b.z+j*2.202
        const existing=floor===last&&j%2===0
        const bright=(id>=4&&(j%2!==0||!existing)||id===3&&j===-1)&&!(floor===last-1&&id===5&&j!==0)
        const height=.818+.021*Math.cos(j*1.88+floor*3.14)
        const trim=bright||existing
        const top=rail-height+.0815
        const deck=slab(b.edge-s*.4,z,.883,1.946,top,rail-height-.089,'balcony')
        deck.snowKind=1;deck.snowSide=s
        deck.hood={axis:'x',face:-s,lip:.85,rise:1.321}
        const lip=trim?.984:.771
        const front=slab(b.edge-s*(lip+.711)/2,z,lip-.711,1.817,rail+(trim?.085:.051),top,'balustrade')
        front.snowKind=trim?2:3;front.snowSide=s
        front.hood={axis:'x',face:-s,lip:lip-.8415,rise:.248}
        const window=slab(b.edge-s*.181,z,.367,1.493,y+step*.393,top,'casement')
        for(const sign of [-1,1])slab(b.edge-s*.493,z+.869*sign,.508,.045,rail+.035,top,'balustrade')
        bays.push({b,id,s,z,j,floor,existing,bright,rail,height,deck,front,window})
      }
    }
 }
 return bays
}


// Continuous snow skins on the shelf and the handrail. The clear path
// runs between a small windrow by the window and the cast-iron posts.
export function powderHeight(kind,u,v){
 const x=Math.min(1,Math.max(-1,u)),z=Math.min(1,Math.max(-1,v))
 const ripple=Math.sin(6.87*x+7.94*z)*Math.sin(9.73*z-.113*x)+.38*Math.sin(x*14.87-z*29.13)
 const tip=(1-x**12)*(1-z**16)
 if(kind===2)return tip*(.061+.017*ripple+.031*Math.cos(3.25*z)**2)-.009
 if(kind===3)return tip*(.039+.004*ripple)-.012
 return (.014+.0033*ripple+.029*Math.max(0,x+.364)**2+.037*z**6)*(1-x**16)*(1-z**20)-.006
}
export function balconyY(b,x,z){
 const u=b.snowSide*(x-b.x)*2/b.w,v=b.snowSide*(z-b.z)*2/b.d
 return b.top+powderHeight(b.snowKind,u,v)
}


// Each corner lamp hangs on the pier between windows. A projecting zinc
// head above the outside sash gathers snow, with room to land on top.
export function lanternPlan(wings,slab){
 const list=[]
 for(const b of wings)for(const end of [-1,1]){
    const s=b.side,y=b.top-1.173,z=b.z+end*4.404
    const shelf=slab(b.edge-s*.336,z,.716,1.922,y,y-.209,'canopy')
    shelf.hood={axis:'x',face:-s,lip:.331,rise:.641}
    shelf.snowSide=s;shelf.snowKind=3
    const x=b.edge-s*.604,center=b.top-2.576,axis=b.z+end*3.303
    const lantern=slab(x,axis,.418,.418,center+.519,center-.317,'lantern')
    lantern.round=.207
    const arm=slab(b.edge-s*.339,axis,.699,.117,center+.554,center+.49,'bracket')
    arm.hood={axis:'x',face:-s,lip:.313,rise:.568}
    list.push({b,s,shelf,arm,lantern,center})
 }
 return list
}
