// The bar on the first screen. A small script in index.html draws it and already
// counts the download; from there on the game reports how far it has come.
import {breath} from './breath.js';
let drawn=-Infinity;
/** Shows the progress, 0..1, and lets the browser draw it before the work goes on. After a short piece of work it goes on
 * at once, except with `wait`: for loops that wait until the graphics card is done. */
export function progress(part,wait=false){
 globalThis.loadProgress?.(part);
 if(!wait&&performance.now()-drawn<60)return;
 if(!wait&&globalThis.document?.hidden)return breath();
 // Not requestAnimationFrame: it stops in a tab that is not on the screen.
 return new Promise(done=>setTimeout(()=>{drawn=performance.now();done()},17));
}
