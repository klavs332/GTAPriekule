// Which button of the gamepad does what on the road. The player can change it, see key-setup.js.
// In an open panel A, B, the cross, the sticks and the shoulders stay what they are, see pad-menu.js,
// and Menu is always the pause. The names of the buttons are those of gamepad.js.
export const padGroups=[
 ['Braukšana',[
  ['gas','Gāze','rt'],['brake','Bremzes un atpakaļgaita','lt'],['hand','Rokasbremze','a','rb'],
  ['up','Manuālā kārba: augstāk','rb'],['down','Manuālā kārba: zemāk','lb'],['gears','Automātiskā vai manuālā kārba'],['abs','Ieslēgt vai izslēgt ABS'],
  ['enter','Darbnīca vai uzpilde','x'],['ride','Iekāpt kā pasažierim vai izkāpt'],['camera','Kamera','y'],['behind','Skats atpakaļ (turēt)','rs'],['reset','Atpakaļ uz ceļa','down'],['look','Apskatīt stāvošu auto'],['scenic','Ainaviskā kamera stāvot']]],
 ['Izvēlnes',[
  ['map','Karte','view'],['career','Karjera un sacīkstes','up'],['missions','Stāsts','left'],
  ['garage','Garāžas un gadalaiks','right'],['clean','Paslēpt rādītājus']]]
];
export const padActions=padGroups.flatMap(([,list])=>list).map(([id,name,...keys])=>({id,name,keys:[keys[0]??null,keys[1]??null]}));
export const padFree=n=>['a','b','x','y','lb','rb','lt','rt','view','up','down','left','right','ls','rs'].includes(n);
/** One button may be the handbrake and a gear: with the manual gearbox it changes gears, otherwise it is the handbrake. */
export const padShare=(a,b)=>a==='hand'&&gear(b)||b==='hand'&&gear(a);
const gear=id=>id==='up'||id==='down';
/** What moves about in the panels. Such a button does nothing else there. */
export const inMenus=n=>!['x','y','lt','rt','view','ls','rs'].includes(n);
