// Chair numbers advance clockwise in the local frame. The seat, place
// setting, service and character are always keyed to the same place.
export const tableside=[
 {id:'elderly-man',table:2,chair:1,pair:1,phase:2.83,meal:'dessert'},
 {id:'elderly-woman',table:2,chair:3,pair:0,phase:5.41,meal:'dessert'},
 {id:'judge',table:11,chair:1,pair:3,phase:4.71,meal:'soup',order:true},
 {id:'teacher',table:11,chair:2,pair:2,phase:.36,meal:'soup'},
 {id:'business-woman',table:12,chair:1,pair:5,phase:1.87,meal:'menu'},
 {id:'man',table:12,chair:2,pair:4,phase:3.14,meal:'menu'}
]
// A reservation owns a unique voice, face, jacket and pose. Body types
// describe a single cut of clothing and its matching hand grips.
for (const guest of tableside)guest.model=guest.id
function couple(table,meal,delay,first,second){
 const start=tableside.length
 for(const [i,[id,model,phase]] of [first,second].entries()){
    tableside.push({id,model,phase,delay,meal,table,chair:i?(table>9?2:3):1,pair:start+1-i})
 }
}
couple(0, 'menu',3.23,    ['iris','business-woman',4.46],['lucien','man',3.08])
couple(1, 'dessert',3.08, ['celine','elderly-woman',2.14],['arnaud','elderly-man',5.08])
couple(3, 'soup',6.37,    ['marin','teacher',1.56],['louise','judge',4.83])
couple(4, 'savoury',6.92, ['henri','man',3.86],['nicole','judge',1.67])
couple(7, 'menu',1.27,    ['aline','business-woman',1.32],['oscar','man',5.61])
couple(8, 'dessert',2.56, ['louis','elderly-man',6.22],['yselle','elderly-woman',3.79])
couple(10,'soup',3.74,    ['celestin','teacher',2.63],['solange','judge',1.04])
couple(13,'savoury',3.59, ['violette','judge',6.04],['jules','man',1.62])
// Leave the place opposite an open menu free for service. The waiter
// can deliver to the same places as the chef.
for(const guest of tableside)guest.service=!!guest.order||guest.meal==='menu'&&guest.model==='man'
export const occupied=(index,chair)=>tableside.find(p=>p.table===index&&p.chair===chair)
// Keep the chairs clear of the fluted columns and the dismount lane
// opposite the table where the waiter opens his silver cover.
export const chairAngle={1:-.7052,4:-.2933,5:.2937,13:.094}
export function seatRadius(table,i){
 return table.r+(occupied(table.index,i)?.383:.318+.011*Math.cos(i*13+table.x))
}
