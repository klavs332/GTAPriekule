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
// Everybody sees these, but only once the ground is laid: the code and half of the town need not wait for them.
const SURFACE=/^data\/(?:web\/\w+\.webp|materials\/(?:lawn\.jpg|\w+\.hdr))$/;
const SMALL=/^data\/web\/priekule_\w+\.webp$/,CLOUDS='data/materials/makoni.jpg';
export const levelled=name=>ULTRA.test(name)||SMALL.test(name)||name===CLOUDS;
/** What will be needed at once although the game asks for it later: the pictures of the graphics level `grafika`, a name
 * from device.js, and the cars `cars`. A wrong guess costs only time. */
export const guess=({grafika,teksturas='',cars=[]})=>{
 const full=grafika==='ultra'||grafika==='ultraplus',photo=teksturas?teksturas==='ultra':full;
 return name=>ULTRA.test(name)?/priekule_/.test(name)?photo:full:SMALL.test(name)?!photo:SURFACE.test(name)||
  (name===CLOUDS?full||grafika==='pilna'||grafika==='hd':cars.some(c=>name==='data/cars/'+c+'.bin'));
};
const music=name=>name.startsWith('src/music/');
// The pictures of the questions, see buj.js. Most players never open them, so they are not fetched ahead.
const asked=name=>name.startsWith('bildes/buj/');
export const later=name=>levelled(name)||SURFACE.test(name)||asked(name)||name.startsWith('src/film/')||name.startsWith('src/kino/')||name.endsWith('.mp3')||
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
 async function download(part,priority,progress){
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
    if(error.gone||attempt>=TRIES)throw error;
    clearTimeout(timer);
    await sleep(Math.min(4000,500*2**attempt));
   }finally{clearTimeout(timer)}
  }
 }
 // While the cars of the start are on their way, its pictures wait: the town begins with the cars, see start().
 let queued=null,cars=null;
 function get(part,priority='high',progress){
  if(part.bytes||!part.left)return Promise.resolve();
  const wait=queued?.has(part)?cars:null,fetched=()=>download(part,priority,progress);
  return part.pending??=(wait?wait.then(fetched):fetched()).finally(()=>{part.pending=null});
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
 /** `code` is the download of the game itself: the guesses wait for it as well. */
 async function start(report=()=>{},soon=()=>false,code=null){
  online=true;
  // Only synchronous imports hold up the script. Start the biggest ones first. The guesses come after all of them and the
  // code: side by side they would share the line, and the script would start as late as if it waited for everything.
  // Of the guesses the cars come first, the town is begun with them and needs the pictures only for the ground.
  // A real request for a car or a picture joins its download through get().
  const core=parts.filter(p=>!later(p.first)).sort((a,b)=>b.size-a.size);
  const guesses=parts.filter(p=>later(p.first)&&soon(p.first)),isCar=p=>p.first.startsWith('data/cars/');
  const first=guesses.filter(isCar),rest=guesses.filter(p=>!isCar(p));
  let open;
  if(first.length){queued=new Set(rest);cars=new Promise(ok=>{open=()=>{queued=null;ok()}})}
  const size=core.reduce((n,p)=>n+p.size,0);
  let have=0;
  async function anticipate(list){
   await Promise.all(Array.from({length:AT_ONCE},async()=>{for(let p;p=list.shift();)try{await get(p)}catch{}})); // demand can retry
  }
  await Promise.all(Array.from({length:AT_ONCE},async()=>{
   try{
    for(let p;p=core.shift();)await get(p,'high',n=>report((have+=n)/size));
   }catch(e){core.length=0;throw e}
  }));
  const go=async()=>{if(open){await anticipate(first);open()}await anticipate(rest)};
  if(code)code.then(go,go);else void go();
 }
 /** Without `keep` the bytes stay only in the cache of the browser: a phone has no memory for what may never be shown. */
 async function background(keep=true){
  if(!online||globalThis.navigator?.connection?.saveData)return;
  // Leave the network and the main thread available for a car or a film
  // selected by the player. A failed prefetch does not stop the queue.
  const queue=parts.filter(p=>later(p.first)&&!music(p.first)&&!levelled(p.first)&&!asked(p.first)).sort((a,b)=>order(a.first)-order(b.first));
  for(const p of queue){
   if(p.bytes||!p.left||p.pending)continue;
   await idle();
   while(globalThis.document?.hidden)await new Promise(ok=>document.addEventListener('visibilitychange',ok,{once:true}));
   if(p.bytes||!p.left||p.pending)continue;
   if(!keep){try{const r=await fetchFile(url(p),{priority:'low'});if(r.ok)await r.arrayBuffer()}catch{}continue}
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
