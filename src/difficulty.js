// How strong the opponents are, chosen in the settings. Plain data; rivals.js and drift.js use it.
// `pace` multiplies the share of the grip a driver dares to use and `slip` how badly he misjudges a corner, `power`
// is his engine and `grip` his tyres. Both are needed: on snow and in the strongest cars the engine alone changes
// nothing. `miss` multiplies how often he gets a start or a gear wrong in a drag, `score` what he scores in a drift
// contest. 'normali' is what balance.js was made for.
// `chase` is what an opponent gets on top once he has fallen well behind the player, see COMEBACK in rivals.js: shares of
// engine power and of grip, of the courage in bends, and how much of his mistakes he leaves away. `wait` is the
// share of his pace and power he holds back when he is far ahead. Nobody waits on the hardest level.
export const levels={
 viegli:{name:'Viegli',say:'Pretinieki brauc piesardzīgāk un dragā biežāk kļūdās. Viņiem ir vājāki motori un sliktākas riepas. Ja esi tālu aiz viņiem, viņi tevi pagaida',pace:.95,slip:1.3,power:.94,grip:.93,miss:1.6,score:.7,
  chase:{power:.20,grip:.08,pace:.03,calm:.5},wait:.16},
 normali:{name:'Normāli',say:'Pretinieki brauc tā, kā karjera iecerēta. Ja aizbrauc tālu, viņi spiež stiprāk, ja atpaliec, mazliet pagaida',pace:1,slip:1,power:1,grip:1,miss:1,score:1,
  chase:{power:.35,grip:.15,pace:.05,calm:.8},wait:.11},
 gruti:{name:'Grūti',say:'Pretinieki brauc uz robežas un dragā gandrīz nekļūdās. Viņiem ir stiprāki motori un labākas riepas. Atpalikuši viņi spiež vēl stiprāk un tevi negaida',pace:1.01,slip:.6,power:1.05,grip:1.06,miss:.4,score:1.15,
  chase:{power:.40,grip:.18,pace:.06,calm:1},wait:0}
};
export const NORMAL='normali';
/** The figures of a level by its id, those of the normal one for anything unknown. */
export const levelOf=id=>Object.hasOwn(levels,id)?levels[id]:levels[NORMAL];
