// How strong the opponents are, chosen in the settings. Plain data; rivals.js and drift.js use it.
// `pace` multiplies the share of the grip a driver dares to use and `slip` how badly he misjudges a corner, `power`
// is his engine and `grip` his tyres. Both are needed: on snow and in the strongest cars the engine alone changes
// nothing. `miss` multiplies how often he gets a start or a gear wrong in a drag, `score` what he scores in a drift
// contest. 'normali' is what balance.js was made for.
// `chase` is what an opponent gets on top once he has fallen well behind the player, see COMEBACK in rivals.js: shares of
// engine power and of grip, of the courage in bends (`best` is how much of what he holds back until then he gives as well), and how much of his mistakes he leaves away. `wait` is the
// share of his pace and power he holds back when he is far ahead. On the hardest level only a little, so that there is somebody to fight with. `fight` is how much of what
// is missing to the boldest driver he gets when it comes to a place. `rally`: times the grip of E.Z's tyres on top of `grip`, dry and on snow.
// `full` is the same in a duel, see HELP in leader.js, where a gap ends the whole contest at once, and on snow, where they brake as
// carefully as ever: there it is larger.
export const levels={
 viegli:{name:'Viegli',say:'Pretinieki brauc piesardzīgāk un dragā biežāk kļūdās. Viņiem ir vājāki motori un sliktākas riepas. Ja esi tālu aiz viņiem, viņi tevi pagaida',pace:.72,slip:1.3,power:.94,grip:.93,miss:1.6,score:.7,
  chase:{power:.2,grip:.07,pace:.03,calm:.7,best:.3},full:{power:.8,grip:.32},wait:.34,fight:0,rally:[.77,.93]},
 normali:{name:'Normāli',say:'Pretinieki brauc tā, kā karjera iecerēta. Ja aizbrauc tālu, viņi spiež stiprāk, ja atpaliec, mazliet pagaida',pace:1,slip:1,power:1,grip:1,miss:1,score:1,
  chase:{power:.3,grip:.11,pace:.04,calm:1,best:.8},full:{power:1.4,grip:.55},wait:.16,fight:.35,rally:[1,1]},
 gruti:{name:'Grūti',say:'Pretinieki brauc uz robežas un dragā gandrīz nekļūdās. Viņiem ir stiprāki motori un labākas riepas. Atpalikuši viņi spiež vēl stiprāk un tevi gandrīz negaida',pace:1.01,slip:.6,power:1.02,grip:1.02,miss:.4,score:1.15,
  chase:{power:.38,grip:.14,pace:.05,calm:1,best:1},full:{power:1.7,grip:.62},wait:.1,fight:.6,rally:[1,1]}
};
export const NORMAL='normali';
/** What everybody begins with until he chooses, and where the choice is kept in the browser. It was 'grutiba' before the opponents learned to fight: with the new name nobody
 * is left on a level that has become much harder than the one he chose. */
export const FIRST='viegli',CHOICE='grutiba2';
/** The level a player has chosen, by what is kept under CHOICE. */
export const chosenLevel=kept=>Object.hasOwn(levels,kept)?kept:FIRST;
/** The figures of a level by its id, those of the normal one for anything unknown. */
export const levelOf=id=>Object.hasOwn(levels,id)?levels[id]:levels[NORMAL];
