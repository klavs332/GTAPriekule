import {row} from './places.js';
// Heights of the hangar, for its doors (garages.js) and for the brick and the roof round them (pulvera-garages.js).
const {count,wide,door,back}=row,end=count/2*wide;
export const OPEN=2.85; // metres of headroom
/** Height of the opening above the lowest point of the lot; the floor follows the ground. `ground` takes the axes of its lot. */
export const headroom=ground=>Math.max(...[-end,0,end].flatMap(u=>[ground(u,door),ground(u,back)]))+OPEN;
/** The edge of its roof. */
export const roofOf=ground=>headroom(ground)+.95;
