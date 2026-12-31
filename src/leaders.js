// The player's own records at Līgo, as the saved game has always kept them. The server puts them on the boards of all courses
// (track-leaders.js), where one without a power and a day gets a dash. The page of the start still shows them as they are, see BOARDS in server/server.mjs.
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
/** The player's own records, as the server takes them: {board: [result, car]}. The car of an old record is not known. */
export const own=(keys,read)=>Object.fromEntries(keys.map(k=>[k,[Number(read(k)),read(k+'.auto')||null]]).filter(([,[v]])=>v>0));

/** `host`: {read, save, trials}. */
export function ligoRecords({read,save,trials}){
 const keys=trials.flatMap(t=>['','.ziema'].map(s=>'ligo.'+t.key+s));
 /** Sends the player's records and brings {boards, same}: his places, and whether somebody else has his name. `again` tries once more when there is no answer. */
 async function sync(again){
  const name=read('name');let id=read('speletajs');
  if(name&&online()&&!id)save('speletajs',id=newId());
  const send=()=>ask(read('name')&&{id,name:read('name'),results:own(keys,read)}),got=await send();
  if(got||!again||!online())return got;
  // A new version may just be starting the server anew.
  await new Promise(r=>setTimeout(r,6000));return send();
 }
 sync();
 return {sync};
}
