import * as T from 'three';
import {settledSnow} from './frost.js';
import {poor,touch} from './device.js';
import {xbox} from './xbox.js';
import {seasonOf} from './season-link.js';
export {rememberRain,seasonLink} from './season-link.js';
// The season is fixed while the page is open: Priekule.html?ziema. Shaders and
// textures are built for one season, so the other costs nothing at run time.
const now=typeof location==='undefined'?{}:seasonOf(location.search);
export const winter=!!now.winter;
// The snow-free December view keeps the normal road physics and multiplayer rules.
export const december=!!now.december;
export const festive=winter||december;
export const rainy=!!now.rainy;
/** Whether it can rain here at all. How much it rains right now is in `sky` of night.js, see weather.js. The weakest phones only
 * have the shaders for it when their player chose the rain. */
export const showers=!festive&&(rainy||!poor);
/** Clouds, drizzle, storms and morning fog, see climate.js: on computers only. Whoever chose the rain keeps just that. */
export const changeable=showers&&!rainy&&!touch&&!xbox;
// Snow settles on every upward facing surface that a lit material draws.
// Cars opt out with the NO_SNOW define, the ground has its own snow layer.
if(winter){
 T.ShaderChunk.normal_fragment_maps+=settledSnow;
 // Crystals flash in whatever light has arrived, by day, under the lamps and in the headlights.
 T.ShaderChunk.lights_fragment_end+=`
#ifdef RE_Direct
 reflectedLight.directDiffuse*=1.+snowGlint*6.;
#endif
`;
}
