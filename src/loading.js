// The bar on the first screen. A small script in index.html draws it and already
// counts the download; from there on the game reports how far it has come.
import {breath,sleep} from './breath.js';
let drawn=-Infinity;
/** Give the browser a turn after about a frame of work. Only sleep when polling the graphics card:
 * one fixed delay per batch of objects adds seconds to a large town even on a fast phone. */
export async function progress(part,wait=false){
 if(!wait&&performance.now()-drawn<12)return;
 globalThis.loadProgress?.(part);
 await (wait?sleep(17):breath());
 drawn=performance.now();
}
