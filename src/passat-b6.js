import {buildBora} from './bora.js';
// Holds the place of the real body, which is made separately: the Bora under another name.
export function buildB6(options){const car=buildBora(options);car.group.name='VW Passat B6';return car}
