// What the bosses of the career have done to their cars, plain data. These are the very parts and
// programs of the workshops, see tuning.js, and every figure of theirs follows from them. These are the
// least they come with: against a quicker car of the player's raised() in field.js adds more for the race. E.Z is not here, his car never changes. Their tyres change with the race and the season, see `shod` below.
// `load` is what lies in the boot, in kg: potatoes, as Eduards says himself.
// `torque` is what no workshop sells: Mārtiņš's engine is worn, and in his own Golf Gatis has a program he
// keeps to himself. It is the only car stronger than a player can build it.
export const built={
 arvids:{torque:.95},
 velta:{},
 eduards:{ecu:5,load:400},
 anda:{hibrids:true,lielsprauslas:true,stage2:35},
 eriks:{turbo:true,ecu:10},
 tomass:{turbo:true,sprauslas:true,ecu:10},
 gatis:{hibrids:true,lielsprauslas:true,stage2:45,pilnpiedzina:true,torque:1.2},
 // Everything there is for his BMW, but still only two driven wheels.
 klavs:{hibrids:true,lielsprauslas:true,stage2:45,izputejs:true,konuss:true,riepas:'sporta',salons:true,kausi:true,stikli:true,karbons:true,amortizatori:true,stabilizatori:true,kluci:true,bremzuDiski:true},
 barons:{kompresors:true,ecu:15},
 // Vaiņode: the strongest cars of the last lot with nearly everything the workshops have.
 ralfs:{hibrids:true,lielsprauslas:true,stage2:35},
 skaidrite:{sadale:true,hibrids:true,lielsprauslas:true,stage2:44},
 komandieris:{hibrids:true,lielsprauslas:true,stage2:44}
};
/** The parts that come along when he loses his car: his tyres he keeps. */
export const given=id=>{const {torque,load,...rest}=built[id];return rest};
/**
 * The tyres every boss puts on, from the same shop as the player's: studs on snow, slicks for a drag and the
 * factory ones for a course through the town. The names are those of `tyres` in tuning.js.
 */
export const shod=(drag,snow)=>snow?{radzes:true}:drag?{riepas:'trases'}:{};
