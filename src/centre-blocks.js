// The blocks of flats round the centre and the garage at Dambja iela 4 that are built after the real ones, with their yards.
import * as dzirnavu from './centre-dzirnavu.js';
import * as vainodes from './centre-vainodes.js';
import * as uzvaras from './centre-uzvaras.js';
import * as dambja from './dambja-garage.js';
import {blocks} from './centre-kit.js';

const parts=[dzirnavu,vainodes,uzvaras,dambja];
export const designs=new Map(parts.flatMap(p=>[...p.designs]));
export const yardPlans=parts.map(p=>p.yard);
export const centreBlocks=(scene,town,excluded)=>blocks(scene,town,excluded,designs);
