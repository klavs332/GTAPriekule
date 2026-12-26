// Three saved games side by side. The first one lives under the keys the game always had, so
// everybody's old career is simply number 1. Settings (sound, wheel, name) belong to no slot.
export const SLOTS=3;
const ROOT='priekule.',ACTIVE='vieta';
/** What belongs to one saved game: the career, the chosen car, records and ghosts. */
export const progress=key=>/^(karjera|car|drift(\.vasara)?|best(\.ziema)?|(misija|spoks|ligo)\..+)$/.test(key);
const fallback={getItem(){return null},setItem(){throw Error('no storage')}};

/** `storage` is localStorage; it may be missing, full or forbidden. */
export function saves(storage){
 const at=(slot,key)=>ROOT+(slot>1&&progress(key)?'s'+slot+'.':'')+key;
 const get=key=>{try{return storage.getItem(key)}catch{return null}};
 const put=(key,value)=>{try{(storage||fallback).setItem(key,value);return true}catch{return false}};
 const stored=Number(get(ROOT+ACTIVE)),active=Number.isInteger(stored)&&stored>=1&&stored<=SLOTS?stored:1;
 let closed=false; // another account or guest takes over the storage, see account.js
 let sealed=false; // this game is over, the page is about to load another one
 return {
  active,
  /** Nothing more is stored by this page. */
  close(){closed=true},
  read:key=>get(at(active,key)),
  save(key,value){if(!closed&&!(sealed&&progress(key)))put(at(active,key),value)},
  /** The stored career of a slot, or null when nobody has played there. */
  career:slot=>get(at(slot,'karjera')),
  car:slot=>get(at(slot,'car')),
  /** The page has to be loaded again after this and the next one. False if nothing could be stored. */
  open(slot){return put(ROOT+ACTIVE,slot)},
  /** Clears one slot, all the others stay, and begins there with this career. */
  restart(slot,career){
   // First make sure that the browser stores anything at all.
   if(!put(ROOT+ACTIVE,slot))return false;
   if(slot===active)sealed=true;
   const head=ROOT+(slot>1?'s'+slot+'.':'');
   for(const key of Object.keys(storage))if(key.startsWith(head)&&progress(key.slice(head.length)))storage.removeItem(key);
   return put(at(slot,'karjera'),career);
  }
 };
}
