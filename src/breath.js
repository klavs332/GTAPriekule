// Pauses between two pieces of work. A browser lets the timers of a tab that is not on the screen run once a second, and after
// five minutes once a minute: what takes half a minute would take half an hour. A message to oneself is not slowed down.
let post=null;const waiting=[];
/** Lets the browser do its own work and goes on at once, also in a hidden tab. */
export const breath=()=>new Promise(done=>{
 if(!post){const {port1,port2}=new MessageChannel();port1.onmessage=()=>waiting.shift()?.();post=()=>port2.postMessage(0)}
 waiting.push(done);post();
});
/** Waits, but no longer than until the tab comes into sight. */
export const sleep=ms=>new Promise(done=>{
 const end=()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',end);done()},timer=setTimeout(end,ms);
 if(document.hidden)document.addEventListener('visibilitychange',end);
});
