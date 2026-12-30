// The number plates of the player's own cars. Each gets two letters, a dash and four digits, all drawn at random. For money the
// council registers whatever he writes: letters, also Latvian ones, and digits, with single dashes or spaces between them.
export const LONGEST=8;
const valid=/^(?=.{2,8}$)[A-Z0-9ĀČĒĢĪĶĻŅŠŪŽ]+(?:[ -][A-Z0-9ĀČĒĢĪĶĻŅŠŪŽ]+)*$/;
/** A stored or received number, or null when it is not one. */
export const plateOf=text=>typeof text==='string'&&valid.test(text)?text:null;
/** One that is not in `taken`, a Set of those his other cars have. */
/** What he has typed, as it would stand on the plate. */
export const written=text=>String(text).normalize('NFC').toLocaleUpperCase('lv').replace(/\s+/g,' ').trim();
export function newPlate(taken){
 const below=n=>Math.floor(Math.random()*n),letter=()=>String.fromCharCode(65+below(26));
 let plate;do plate=letter()+letter()+'-'+String(below(10000)).padStart(4,'0');while(taken.has(plate));
 return plate;
}
// A save from before the plates is read several times until it is stored again. All of them must find the same number.
const drawn=new Map();
export function firstPlate(kind,taken){if(!drawn.has(kind)||taken.has(drawn.get(kind)))drawn.set(kind,newPlate(taken));return drawn.get(kind)}
