// Whether an error that the window reports comes from the game. Browsers inside other apps (Facebook, Messenger, Instagram) run scripts
// of their own in every page, on an iPhone they often fail as soon as a text field is touched, and Safari reports a late ResizeObserver
// the same way. None of that may cover the game with the loading screen.
/** `file` is the address of the code of the game, '' where it lies in the page itself. */
export function ownError({error,filename},file=''){
 if(!error||typeof error!=='object')return false;
 return !file||!filename||filename===file||String(error.stack||'').includes(file);
}
/** Whether to go on after a frame that broke off: up to `most` times in `span` milliseconds, then the fault does not go away by itself. */
export function retries(most=5,span=10000,clock=()=>performance.now()){
 let times=[];
 return ()=>{const now=clock();times=times.filter(t=>now-t<span);if(times.length>=most)return false;times.push(now);return true};
}
/** What `work` gives, or `other` when it takes longer than `most` milliseconds: for what the game can do without. */
export const within=(work,most,other)=>{let timer;return Promise.race([work,new Promise(done=>{timer=setTimeout(done,most,other)})]).finally(()=>clearTimeout(timer))};
