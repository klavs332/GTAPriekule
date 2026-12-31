// Online the HTML contains only the directory of /d/ parts. On disk it
// also carries their bytes. Keep the synchronous path for the city and
// for the self-contained page, and share a single request per part.
// The developer tools bundle the same imports as ordinary byte arrays
// and URLs. Only the server-backed build needs to wait for them.

export const asset=file=>file?.load?file.load():file;

function decode(text){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text);
 const str=atob(text),bytes=new Uint8Array(str.length);
 for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i);
 return bytes;
}
// The opening can start on the very first tap. Get its voices before
// unused cars, portraits and videos. The film clock waits for decode().
const order=name=>name.startsWith('src/film/voices/')&&!name.includes('/sarunas/')?0:
 name.startsWith('src/voices/')?1:name.startsWith('data/cars/')?2:3;
// Pictures that only some levels of graphics show. The others never ask for them.
const ULTRA=/^data\/materials\/(?:apmetums_n|kiegeli_n|dakstini|dakstini_n|concrete_pavers_height|priekule_\w+)\.jpg$/;
const SMALL=/^data\/web\/priekule_\w+\.webp$/,CLOUDS='data/materials/makoni.jpg';
export const levelled=name=>ULTRA.test(name)||SMALL.test(name)||name===CLOUDS;
/** What will be needed at once although the game asks for it later: the pictures of the graphics level `grafika`, a name
 * from device.js, and the cars `cars`. A wrong guess costs only time. */
export const guess=({grafika,teksturas='',cars=[]})=>{
 const full=grafika==='ultra'||grafika==='ultraplus',photo=teksturas?teksturas==='ultra':full;
 return name=>ULTRA.test(name)?/priekule_/.test(name)?photo:full:SMALL.test(name)?!photo:
  name===CLOUDS?full||grafika==='pilna'||grafika==='hd':cars.some(c=>name==='data/cars/'+c+'.bin');
};
const music=name=>name.startsWith('src/music/');
// The pictures of the questions, see buj.js. Most players never open them, so they are not fetched ahead.
// Neither are the cars of the bosses, see boss-shots.js: one is needed after each boss.
const asked=name=>name.startsWith('bildes/buj/')||name.startsWith('data/bosi/');
export const later=name=>levelled(name)||asked(name)||name.startsWith('src/film/')||name.startsWith('src/kino/')||name.endsWith('.mp3')||
 name.startsWith('data/cars/')&&name.endsWith('.bin');

const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function idle(){
 return new Promise(ok=>{
  if(globalThis.requestIdleCallback)requestIdleCallback(ok,{timeout:1500});
  else setTimeout(ok,80);
 });
}

// How long a file may stand still, in milliseconds, how many come at once at the start, and how often one is asked for again:
// for some twenty seconds, as the server is away for a moment at every release.
const STALL=30000,AT_ONCE=6,TRIES=7;

export function library(parts,fetchFile=fetch){
 const entries=new Map();
 for(const part of parts){
  part.size=part.left=0;
  for(const file of part.dataset.files.split(',')){
   const at=file.lastIndexOf(' '),name=file.slice(0,at),length=+file.slice(at+1);
   entries.set(name,{name,part,offset:part.size,length});
   part.size+=length;part.left++;
   part.first??=name;
  }
 }
 const url=part=>'/d/'+part.dataset.id;
 async function download(part,priority,progress,once=false){
  for(let attempt=0;;attempt++){
   let got=0,timer=0;
   // On a slow phone the start may well take longer than any fixed time. What counts is whether something still comes.
   const stop=new AbortController(),moving=ms=>{clearTimeout(timer);timer=setTimeout(()=>stop.abort(),ms)};
   try{
    moving(progress?STALL:90000);
    const response=await fetchFile(url(part),{priority,cache:attempt?'reload':'default',signal:stop.signal});
    if(!response.ok)throw Object.assign(Error('HTTP '+response.status),{gone:response.status===404});
    let bytes;
    if(progress){
     bytes=new Uint8Array(part.size);
     const reader=response.body.getReader();
     for(;;){
      const {done,value}=await reader.read();if(done)break;
      bytes.set(value,got);got+=value.length;progress(value.length);moving(STALL);
     }
    }else{
     // Native buffering, no parsing or per-chunk work in a driving frame.
     bytes=new Uint8Array(await response.arrayBuffer());
    }
    if(bytes.length!==part.size||progress&&got!==part.size)throw Error('Incomplete file');
    part.bytes=bytes;
    return;
   }catch(error){
    progress?.(-got);
    if(once||error.gone||attempt>=TRIES)throw error;
    clearTimeout(timer);
    await sleep(Math.min(4000,500*2**attempt));
   }finally{clearTimeout(timer)}
  }
 }
 function get(part,priority='high',progress){
  if(priority==='high')part.wanted=true;
  if(part.bytes||!part.left)return Promise.resolve();
  return part.pending??=download(part,priority,progress).finally(()=>{part.pending=null});
 }
 function unpack(entry){
  if(entry.value!==undefined)return entry.value;
  const {part,offset,length,name}=entry;
  if(!part.bytes){
   if(!part.textContent)throw Error('Trūkst faila '+name);
   part.bytes=decode(part.textContent);
   if(part.dataset.packed)part.bytes=globalThis.inflatePart(part.bytes,{out:new Uint8Array(part.size)});
   part.textContent='';
  }
  // A car shares a buffer with its shadows. Avoid a second large
  // copy when a garage first needs it.
  const bytes=length===part.size?part.bytes:part.bytes.subarray(offset,offset+length);
  if(!--part.left)part.bytes=null;
  const text=()=>new TextDecoder().decode(bytes);
  return entry.value=name.endsWith('.json')?JSON.parse(text()):name.endsWith('.txt')?text():
   /\.(jpg|webp)$/.test(name)?URL.createObjectURL(new Blob([bytes],{type:name.endsWith('.jpg')?'image/jpeg':'image/webp'})):bytes;
 }
 let online=false;
 function data(name){
  const entry=entries.get(name),{part,length}=entry;
  if(!online||!later(name)){
   const value=unpack(entry);entries.delete(name);return value;
  }
  return entry.handle??={
   length,
   get ready(){return entry.value!==undefined||!!part.bytes},
   get value(){return unpack(entry)},
   async load(){if(entry.value===undefined)await get(part);return unpack(entry)}
  };
 }
 async function start(report=()=>{},soon=()=>false){
  online=true;
  // Only synchronous imports hold up the script. Start the biggest ones first and use freed slots
  // for guesses. A real request for a car or a picture joins its download through get().
  const core=parts.filter(p=>!later(p.first)).sort((a,b)=>b.size-a.size);
  const guesses=parts.filter(p=>later(p.first)&&soon(p.first));
  const size=core.reduce((n,p)=>n+p.size,0);
  let have=0;
  async function anticipate(){
   for(let p;p=guesses.shift();)try{await get(p)}catch{} // demand can retry
  }
  await Promise.all(Array.from({length:AT_ONCE},async()=>{
   try{
    for(let p;p=core.shift();)await get(p,'high',n=>report((have+=n)/size));
   }catch(e){core.length=guesses.length=0;throw e}
   void anticipate();
  }));
 }
 /** Without `keep` the bytes stay only in the cache of the browser: a phone has no memory for what may never be shown. */
 async function background(keep=true){
  if(!online||globalThis.navigator?.connection?.saveData)return;
  // Leave the network and the main thread available for a car or a film
  // selected by the player. A failed prefetch does not stop the queue.
  const queue=parts.filter(p=>later(p.first)&&!music(p.first)&&!levelled(p.first)&&!asked(p.first)).sort((a,b)=>order(a.first)-order(b.first));
  // Bound speculative traffic even when new cars and films are added.
  // Count decoded bytes (the same lengths as the /d/ catalog) and attempts.
  let remaining=(keep?8:2)*1024*1024,slots=keep?24:8;
  for(const p of queue){
   if(!slots||!remaining)break;
   if(p.size>remaining)continue;
   if(p.bytes||!p.left||p.pending)continue;
   await idle();
   while(globalThis.document?.hidden)await new Promise(ok=>document.addEventListener('visibilitychange',ok,{once:true}));
   if(p.bytes||!p.left||p.pending)continue;
   remaining-=p.size;slots--;
   if(!keep){
    // Share an in-flight phone prefetch with a real selection, but let
    // the browser alone cache unused bytes. A failed guess is disposable.
    try{
     p.pending=download(p,'low',null,true).catch(error=>{
      if(!p.wanted)throw error;
      return download(p,'high');
     }).finally(()=>{p.pending=null});
     await p.pending;
     if(!p.wanted)p.bytes=null;
    }catch{} // demand can retry
    continue;
   }
   try{await get(p,'low')}catch{} // demand can retry
  }
 }
 async function song(name){
  const entry=entries.get(name);
  if(!online)return unpack(entry);
  const response=await fetchFile(url(entry.part));
  if(!response.ok)throw Error('HTTP '+response.status);
  return new Uint8Array(await response.arrayBuffer());
 }
 return {data,start,background,song};
}
