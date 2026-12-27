// What the cars of the others can look like, as far as it needs shaders of its own. A shader that is new in the middle of a drive stops the
// picture, so on a computer world.js makes each of these once before anybody meets it.
import {kits} from './kits.js';
import {styles} from './rim-styles.js';
import {bosses} from './rivals.js';

/** Rust, neon and rims from the workshop on one car: none of them changes the shaders of another. */
const WORN={rust:.4,neon:0x00ff00,rims:1,rimStyle:styles[0].id};
/**
 * A list of {kind, and the options of makeCar}, and `ghost` for a see-through one. First every model as it left the works, as those are met most.
 * `few`: only these, for a device without the memory for more.
 */
export function everyOutfit(kinds,few=false){
 const plain=kinds.map(kind=>({kind}));if(few)return plain;
 return [...plain,...kinds.slice(0,2).map(kind=>({kind,ghost:true})),...kinds.map(kind=>({kind,...WORN})),
  ...kinds.flatMap(kind=>(kits[kind]||[]).map(({id})=>({kind,kit:id}))),
  ...Object.values(bosses).filter(b=>b.livery&&kinds.includes(b.kind)).map(({kind,livery})=>({kind,livery}))];
}
