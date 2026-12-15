// The kitchen approach runs along the parapet of a recessed attic court.
// The opening starts and ends at complete courses of stone. At the east
// edge the player can step onto the gutter or jump down to the glazing.
export const deck={l:-8,r:8,n:72,s:88,level:23,columns:53,rows:50}
export const court={l:24/53,r:280/53,n:72.64,s:82.24,floor:20.023}
export const inCourt=(x,z)=>x>court.l&&x<court.r&&z>court.n&&z<court.s
export const lips=[
 [deck.l,court.l,deck.n,deck.s],[court.r,deck.r,deck.n,deck.s],
 [court.l,court.r,deck.n,court.n],[court.l,court.r,court.s,deck.s]
]
export const curb={x:court.l+.072,y:22.973,z0:court.n+.064,z1:court.s-.087,r:.064}
export const glasshouse={x:2.852,z:78.953,w:2.964,d:5.023,top:20.246,rise:.734,hx:.043,hz:1.607}
export const northLoft={x:2.846,z:73.614,w:4.586,d:1.814,base:court.floor,top:23.263,j:3,pair:true,loft:true,court:true}

export function terracePlan(slab,anchor){
 for(const [l,r,n,s] of lips){
    const b=slab((l+r)/2,(n+s)/2,r-l,s-n,deck.level,court.floor,'building')
    b.drift='home'
 }
 const {x,z,w,d,top,rise,hx,hz}=glasshouse
 const glass=slab(x,z,w,d,top,court.floor,'skylight')
 glass.cap={x:hx,z:hz,rise}
 anchor(x,top+rise,z,'ridge')
 // A planter rests on a slate bracket cantilevered over the pipe.
 slab(.391,75.7,.448,.443,23,22.966,'ledge')
}
