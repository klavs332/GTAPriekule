// Rooms anyone may drive into. Whoever makes a room decides whether it is listed here; the others are reached with
// a link or a code. The server answers with the rooms in which somebody is (`/api/istabas` in server/server.mjs).
const EVERY=5000;
/** `wanted()` tells whether the list is still on the screen, `join(code)` drives into a room. Returns `look()`: ask now and keep asking. */
export function roomList({$,available,wanted,join}){
 let timer=0,turn=0,shown='';
 function draw(rooms){
  const text=JSON.stringify(rooms);if(text===shown)return; // a button that is being pressed stays where it is
  shown=text;
  $('roomsSay').hidden=!!rooms?.length;
  $('roomsSay').textContent=rooms?'Tagad neviena nav. Izveido savu, un citi to redzēs šeit.':'Serveris neatbild.';
  $('rooms').replaceChildren(...(rooms||[]).map(({code,title,snow,players,most,host})=>{
   const li=document.createElement('li'),div=document.createElement('div'),b=document.createElement('b'),small=document.createElement('small'),go=document.createElement('button');
   b.textContent=title||'Istaba '+code;small.textContent=players+'/'+most+' · '+(snow?'ziema':'vasara')+' · saimnieks '+host;
   go.type='button';go.disabled=players>=most;go.textContent=go.disabled?'Pilna':'Iebraukt';go.setAttribute('aria-label',go.textContent+': '+b.textContent);go.onclick=()=>join(code);
   div.append(b,small);li.append(div,go);return li;
  }));
 }
 async function look(){
  clearTimeout(timer);const mine=++turn;
  if(!available||!wanted())return;
  let rooms=null;
  if(!document.hidden){
   const stop=new AbortController(),late=setTimeout(()=>stop.abort(),4000);
   try{const r=await fetch('/api/istabas',{cache:'no-store',signal:stop.signal});if(r.ok)rooms=(await r.json()).rooms}catch{}
   clearTimeout(late);if(mine!==turn)return;
   draw(rooms);
  }
  timer=setTimeout(look,EVERY);
 }
 return look;
}
