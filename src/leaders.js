// The leaderboard shared by everyone who plays from the server. The server keeps the best result of every player,
// see BOARDS in server/server.mjs. A new board needs a line there and one in `boards` here.
const $=id=>document.getElementById(id);
const put=(parent,tag,text='')=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e};
const online=()=>/^https?:$/.test(location.protocol);

/** Asks the server. Null without a connection, or when it knows nothing of leaderboards. */
async function ask(body){
 if(!online())return null;
 const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),4000);
 try{
  const r=await fetch('/api/tabula',{cache:'no-store',signal:stop.signal,...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
  const table=r.ok?await r.json():null;
  return table?.boards?table:null;
 }catch{return null}finally{clearTimeout(timer)}
}
/** Known only to this browser: whoever has it may change the name and the results of this player. */
const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>'ABCDEFGHJKLMNPRSTUVWXYZabcdefghj'[n%32]).join('');
let made='';
/** The secret id of this browser, made when first asked for. The server also tells guests apart by it (`playerNumbers` in server/server.mjs). */
export function secretId(read,save){let id=read('speletajs');if(!id&&online())save('speletajs',id=made||=newId());return id}
/** The player's own records, as the server takes them: {board: [result, car]}. The car of an old record is not known. */
export const own=(keys,read)=>Object.fromEntries(keys.map(k=>[k,[Number(read(k)),read(k+'.auto')||null]]).filter(([,[v]])=>v>0));

/** `host`: {read, save, trials, winter, clock(seconds), carName(id), start(trial)}. A trial with `laps` is the race with other players, for which `start` invites them. */
export function leaderPanel({read,save,trials,winter,clock,carName,start}){
 const keys=trials.flatMap(t=>['','.ziema'].map(s=>'ligo.'+t.key+s));
 let trial=trials[0],snow=winter,table=null,turn=0;
 async function sync(again){
  const id=read('name')?secretId(read,save):read('speletajs');
  const send=()=>ask(read('name')&&{id,name:read('name'),results:own(keys,read)});
  const mine=++turn;let got=await send();
  // A new version may just be starting the server anew.
  if(!got&&again&&online()){await new Promise(r=>setTimeout(r,6000));got=await send()}
  if(mine===turn&&got)table=got;
  return got;
 }
 function draw(state=''){
  for(const b of $('leaderTracks').children)b.setAttribute('aria-pressed',String(b.dataset.key===trial.key));
  for(const b of $('leaderSeasons').children)b.setAttribute('aria-pressed',String((b.dataset.key==='ziema')===snow));
  const key='ligo.'+trial.key+(snow?'.ziema':''),board=table?.boards[key],rows=$('leaderRows'),best=Number(read(key))||0;
  rows.replaceChildren();
  const row=(place,name,time,car,me)=>{
   const li=put(rows,'li');if(me)li.className='me';
   put(li,'i',place+'.');put(li,'b',name+(me?' · tu':''));put(li,'em',clock(time));put(li,'small',car&&carName(car)||'');
  };
  board?.top.forEach(([name,time,car],i)=>row(i+1,name,time,car,i+1===board.place));
  if(board&&board.place>board.top.length&&best)row(board.place,read('name'),best,read(key+'.auto'),true);
  $('leaderSay').textContent=!online()?'Tabula ir redzama, kad spēle atvērta no servera, nevis no faila datorā.'
   :!board?state||'Serveris neatbild. Tavs rekords ir saglabāts un tabulā nonāks vēlāk.'
   :!board.count?'Te vēl neviena nav. Esi pirmais!'
   :!board.place?trial.laps?'Tevis te vēl nav. Pabeidz gonku!':'Tevis te vēl nav. Izbrauc apli!':'';
  $('leaderName').hidden=!online();$('leaderGo').textContent=trial.laps?'Aicināt uz gonku':'Braukt · '+trial.name;$('leaderGo').disabled=snow!==winter||!!trial.laps&&!online();
 }
 const pick=(box,key,text,go)=>{const b=put($(box),'button',text);b.dataset.key=key;b.onclick=()=>{go();draw()}};
 for(const t of trials)pick('leaderTracks',t.key,t.name,()=>{trial=t});
 pick('leaderSeasons','vasara','Vasara',()=>{snow=false});pick('leaderSeasons','ziema','Ziema',()=>{snow=true});
 $('leaderGo').onclick=()=>start(trial);
 sync();
 return {
  /** Sends the player's records and brings the table. `again` tries once more when there is no answer. */
  sync,
  /** The panel has been opened, at `t` if it is being driven. */
  async open(t){if(t)trial=t;snow=winter;draw('Ielādē…');await sync();draw()}
 };
}
