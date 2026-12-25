// How strong the opponents are, chosen in the settings. Plain data; rivals.js and drift.js use it.
// `pace` multiplies the share of the grip a driver dares to use and `slip` how badly he misjudges a corner, `power`
// is his engine and `grip` his tyres. Both are needed: on snow and in the strongest cars the engine alone changes
// nothing. `miss` multiplies how often he gets a start or a gear wrong in a drag, `score` what he scores in a drift
// contest. 'normali' is what balance.js was made for.
export const levels={
 viegli:{name:'Viegli',say:'Pretinieki brauc piesardzīgāk un dragā biežāk kļūdās. Viņiem ir vājāki motori un sliktākas riepas',pace:.95,slip:1.3,power:.94,grip:.93,miss:1.6,score:.7},
 normali:{name:'Normāli',say:'Pretinieki brauc tā, kā karjera iecerēta',pace:1,slip:1,power:1,grip:1,miss:1,score:1},
 gruti:{name:'Grūti',say:'Pretinieki brauc uz robežas un dragā gandrīz nekļūdās. Viņiem ir stiprāki motori un labākas riepas',pace:1.01,slip:.6,power:1.05,grip:1.06,miss:.4,score:1.15}
};
export const NORMAL='normali';
/** The figures of a level by its id, those of the normal one for anything unknown. */
export const levelOf=id=>Object.hasOwn(levels,id)?levels[id]:levels[NORMAL];
