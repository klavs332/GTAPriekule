// How many people are playing right now, in rooms and alone. Every open page says it is here, and the server
// answers with the count (`presence` in server/server.mjs). A page in the background does not count.
const EVERY=20000;
/** Calls `show` with the number of players, or with 0 when the server does not answer. */
export function watchPlayers(show){
 if(!/^https?:$/.test(location.protocol))return;
 // New for every page and kept nowhere, so it says nothing about who is playing.
 const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>(n%36).toString(36)).join(''),url='/api/klat?id='+id;
 let timer=0;
 async function beat(){
  clearTimeout(timer);
  if(document.hidden)return;
  timer=setTimeout(beat,EVERY);
  const stop=new AbortController(),late=setTimeout(()=>stop.abort(),5000);
  let n=0;
  try{const r=await fetch(url,{method:'POST',cache:'no-store',signal:stop.signal});if(r.ok)n=Number((await r.json()).n)||0}catch{}
  clearTimeout(late);show(n);
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);navigator.sendBeacon?.(url+'&prom')}else beat()});
 beat();
}
