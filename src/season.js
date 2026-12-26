import * as T from 'three';
import {settledSnow} from './frost.js';
import {poor} from './device.js';
// The season is fixed while the page is open: Priekule.html?ziema. Shaders and
// textures are built for one season, so the other costs nothing at run time.
export const winter=typeof location!=='undefined'&&/[?&]ziema\b/.test(location.search);
// The snow-free December view keeps the normal road physics and multiplayer rules.
export const december=!winter&&typeof location!=='undefined'&&new URLSearchParams(location.search).has('decembris');
export const festive=winter||december;
// Rain all the time is a choice for the summer, remembered on this device: ?lietus or the menu. It changes nothing about driving.
const RAIN='priekule-laiks';
const wanted=()=>{try{return localStorage.getItem(RAIN)==='lietus'}catch{return false}};
export const rainy=!festive&&typeof location!=='undefined'&&(new URLSearchParams(location.search).has('lietus')||wanted());
/** Whether it can rain here at all. How much it rains right now is in `sky` of night.js, see weather.js. The weakest phones only
 * have the shaders for it when their player chose the rain. */
export const showers=!festive&&(rainy||!poor);
export function rememberRain(on){try{on?localStorage.setItem(RAIN,'lietus'):localStorage.removeItem(RAIN)}catch{}}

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

/** Page address for the same place in the other season. */
export function seasonLink(snow,hash='',morning=false,rain=false){
 const query=new URLSearchParams(location.search);
 query.delete('ziema');
 query.delete('decembris');
 query.delete('lietus');
 if(morning&&!snow)query.set('decembris','1');
 if(rain&&!snow&&!morning)query.set('lietus','1');
 const rest=query.toString();
 return location.pathname+(snow?'?ziema'+(rest?'&'+rest:''):rest?'?'+rest:'')+hash;
}
