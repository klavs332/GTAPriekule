// The number plates of the player's own cars: two letters, a dash and four digits, all drawn at random.
const valid=/^[A-Z]{2}-\d{4}$/;
/** A stored or received number, or null when it is not one. */
export const plateOf=text=>typeof text==='string'&&valid.test(text)?text:null;
export function newPlate(random=Math.random){
 const below=n=>Math.floor(random()*n),letter=()=>String.fromCharCode(65+below(26));
 return letter()+letter()+'-'+String(below(10000)).padStart(4,'0');
}
// A save from before the plates is read several times until it is stored again. All of them must find the same number.
const drawn=new Map();
export function firstPlate(kind){if(!drawn.has(kind))drawn.set(kind,newPlate());return drawn.get(kind)}
