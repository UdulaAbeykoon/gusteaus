// Skin fracture, fibrous centre, little wet transients and the flexibility of a
// slice. Frequencies are in Hz. The three strokes follow the animated jaw.
const textures=new Map([
   ['Courgette',    [3690,.68,1740,.54,.38]],
   ['Tomato',       [2370,.19, 689,1,  .73]],
   ['Aubergine',    [1750,.07, 842,.26,.96]],
   ['Carrot',       [4980,1,  2864,.08,0  ]],
   ['Yellow squash',[2910,.4, 1217,.43,.62]],
   ['Red onion',    [5840,.72,2252,.25,.18]],
   ['Mushroom',     [1330,.06, 522,.07,1  ]]
])
export function crunch({name,shape},puff,ring,round,rand){
   if(shape&&shape!=='cut')return false
   const params=textures.get(name)
   if(!params)return false
   const [edge,brittle,core,juice,soft]=params
   for(let j=0;j<3;j++){
      const t=j*.214,volume=1-j*.211,side=.077*(j%2?1:-1)
      const pitch=.931+.125*rand()
      // The first stroke breaks the skin. The next two are muffled.
      const skin=brittle*volume*(j?.64:1)
      puff(edge*pitch,.167*skin,.04+.055*soft,t,side,.586,.952,.0013)
      if(skin>.165){
         const layers=name==='Red onion'?3:2
         for(let k=0;k<layers;k++){
            const delay=t+.008+.005*rand()+k*(layers===3?.024:.011)
            puff(edge*(.61+.521*rand()),(.121-k*.022)*skin,.028,delay,-side,.818,1.36,.001)
         }
      }
      puff(core*pitch,(.112+.058*soft)*volume,.072+.116*soft,t+.012,side,.64,.977,.006+.018*soft)
      puff(489+rand()*126,.159*volume,.116+.038*soft,t+.031,0,2.07,1.289,.009)
      if(juice>.17){
         puff(832,.129*juice*volume,.114,t+.039,-side,2.836,1.49,.017)
         // Short air releases inside the flesh, kept below the crunch.
         ring(405+126*rand(),.043*juice*volume,.052,round,t+.043+rand()*.02,-side,2.05)
         if(juice>.7)puff(1611,.088*volume,.068,t+.084,side,.362,1.481,.004)
      }
   }
   return true
}
