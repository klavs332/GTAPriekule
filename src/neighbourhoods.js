// The street is the fallback for a verge, never for a house on the same
// block. Buildings are keyed by footprint, including negative VZD ids.
import a from './survey-a.js';
import b from './survey-b.js';
import c from './survey-c.js';
import d from './survey-d.js';

export const surveys=[...a,...b,...c,...d];
const streets=new Map(),houses=new Map(),empty={};
for(const section of surveys){
  streets.set(section.street,section);
  for(const [id,house] of Object.entries(section.houses||{}))houses.set(+id,house);
}
export const streetStyle=name=>streets.get(name)||empty;
export const houseStyle=b=>houses.get(b.i)||empty;

/** Is this street unpaved at the height `z` on the map, by what the pictures of it show? */
export function gravelAt(r,z){
 const all=streetStyle(r.name),style={...all,...all.sections?.[r.i]},cut=style.gravelNorth??style.gravelSouth;
 return cut===undefined?!!(style.track||(style.dirt??r.dirt)):style.gravelNorth!==undefined?z<=cut:z>=cut;
}
