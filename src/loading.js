// The bar on the first screen. A small script in index.html draws it and already
// counts the download; from there on the game reports how far it has come.
/** Shows the progress, 0..1, and lets the browser draw it before the work goes on. */
export function progress(part){
 globalThis.loadProgress?.(part);
 // Not requestAnimationFrame: it stops in a tab that is not on the screen.
 return new Promise(done=>setTimeout(done,17));
}
