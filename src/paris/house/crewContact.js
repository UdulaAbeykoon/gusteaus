// Positions in each cook's own frame, measured on the posed figures.
// The stool, feet, short trousers, jacket and moving hat have separate
// heights. A rat can dart between the shoes or land on the heel.
const uniforms={
 baker:{
   ankle:[.134,-.044,.991],legs:[.118,.059,.617],hips:[.192,-.04],waist:.982,
   coat:[.167,-.023,1.399],arm:[.182,.047,.069,1.072,1.381],
   head:[[0,.077,.142,1.381,1.697]]},
 elder:{
   ankle:[.205,-.022,1],legs:[.196,.074,.415],hips:[.234,.012],waist:.941,
   coat:[.227,.063,1.446],arm:[.248,.137,.087,1.111,1.438],
   head:[[0,.134,.121,1.398,1.611],[-.012,.193,.121,1.536,1.803]]},
 commis:{
   ankle:[.138,-.075,.913],legs:[.13,.06,.482],hips:[.256,-.038],waist:.927,
   coat:[.203,-.023,1.287],arm:[.201,.041,.078,.987,1.298],
   head:[[0,.061,.145,1.262,1.511],[-.036,.122,.164,1.48,1.751],[-.087,.216,.219,1.657,1.993]]}
}
export function crewContact(chefs,add,disk){
 const stool=chefs.commis.size*.316
 add(chefs.commis.x,chefs.commis.z,.562,.421,0,stool,'step')
 for(const [role,cut] of Object.entries(uniforms)){
    const {x,z,sign=1}=chefs[role]
    const floor=role==='commis'?stool:0
    const [foot,distance,s]=cut.ankle,[calf,r,hem]=cut.legs
    const put=(label,u,v,r,start,end)=>{
       const b=disk(x+u*sign,z+v*sign,r,start,end-start,label)
       if(b){b.person=role;b.precise=true}
    }
    const torso=(u,v,r,start,end)=>put('chef',u,v,r,start,end)
    for(const side of [-1,1]){
       for(const j of [0,1,2]){
          put('shoe',side*(foot+s*.007*j),distance+s*(.067*j-.006),s*(j===2?.064:.069),floor,floor+s*(.134-j*.023))
       }
       put('leg',side*calf,distance+.016,r,floor+.101*s,hem+.03)
       torso(side*cut.arm[0],...cut.arm.slice(1))
    }
    torso(0,cut.hips[1],cut.hips[0],hem,cut.waist)
    torso(0,cut.coat[1],cut.coat[0],cut.waist-.011,cut.coat[2])
    for(const segment of cut.head)torso(...segment)
 }
}

