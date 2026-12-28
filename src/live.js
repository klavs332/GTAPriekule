// How many people are playing right now, in rooms and alone. Every open page says it is here, and the server
// answers with the count and the names (`presence` in server/server.mjs). A page in the background does not count.
const EVERY=20000,OFTEN=5000;
// The chat and presence connections share a random page id. It never appears in the player list.
export const pageId=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>(n%36).toString(36)).join('');
/**
 * Calls `show` with the number of players and [[name, car, 1 if it is this page, optional mark, and for the staff the player's number]], or with 0 and [] when the server
 * does not answer. `me` gives {name, kind} of this player. Returns `often(yes)`: ask now and more often, while the list is open.
 */
export function watchPlayers(me,show,id=pageId()){
 if(!/^https?:$/.test(location.protocol))return;
 // New for every page and kept nowhere, so it says nothing about who is playing.
 const url='/api/klat?id='+id;
 let timer=0,every=EVERY,turn=0;
 async function beat(){
  clearTimeout(timer);
  if(document.hidden)return;
  timer=setTimeout(beat,every);const mine=++turn;
  const stop=new AbortController(),late=setTimeout(()=>stop.abort(),5000);
  let n=0,who=[];
  try{const r=await fetch(url,{method:'POST',cache:'no-store',signal:stop.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(me())});if(r.ok){const m=await r.json();n=Number(m.n)||0;who=Array.isArray(m.who)?m.who:[]}}catch{}
  clearTimeout(late);if(mine===turn)show(n,who);
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);navigator.sendBeacon?.(url+'&prom')}else beat()});
 beat();
 return yes=>{every=yes?OFTEN:EVERY;if(yes)beat()};
}
