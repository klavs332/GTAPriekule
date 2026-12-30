// Where the shaders find the weather among the numbers that every lit material shares (nightState in night.js).
// On its own because the materials of the town are needed before night.js is.
import {pick} from './device.js';
import {showers} from './season.js';

export const BEAMS=pick(2,2,3);
export const SUN=3+BEAMS*2;
/** The place of: clouds, wet streets, falling drops, each 0..1, in a storm up to 1.5 drops. */
export const RAIN=SUN+3;
/** Shader code for the clouds of rain, and for a value that changes with them. */
export const gloom=showers?`nightState[${RAIN}].x`:'0.';
export const veer=(dry,rain)=>showers?`mix(${dry},${rain},${gloom})`:dry;
