// The game has moved from priekule.autobums.lv to nfspriekule.lv, and a browser keeps the progress apart for every address.
// The page at the old address (`movePage` in server/server.mjs) hands everything over behind the # of the link, which never
// reaches a server. Whoever comes straight to the new address the first time is sent there and back once.
// This runs before anything else reads the storage or the address, see src/loader.js.
import {installed} from './install.js';
export const OLD='https://priekule.autobums.lv',NEW='https://nfspriekule.lv';
const HEAD='#parcelt=',DONE='priekule-parcelts'; // no dot: src/news.js takes any `priekule.` for an old player
/** A career or an account: that is never written over. */
export const played=storage=>Object.keys(storage).some(k=>/^priekule\.(s[23]\.)?(karjera|konts)$/.test(k));
const ghost=key=>/^priekule\.(s[23]\.)?spoks\./.test(key);

/** Takes what the old address sent. Returns the # that the link had before, or null when nothing came. */
export function receive({hash,referrer,storage}){
 if(!hash.startsWith(HEAD))return null;
 let back='',sent;
 try{
  sent=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(hash.slice(HEAD.length).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
  if(typeof sent.h==='string')back=sent.h;
 }catch{return ''}
 try{
  // Anyone can write such a link, only the old address may fill the storage.
  if(new URL(referrer).origin!==OLD)return back;
  storage.setItem(DONE,'1');
  if(played(storage))return back;
  const all=Object.entries(sent.d||{}).filter(([k,v])=>/^priekule[.-]/.test(k)&&typeof v==='string');
  // The ghosts last: if there is no room, only they are missing.
  for(const [k,v] of all.sort(([a],[b])=>ghost(a)-ghost(b)))try{storage.setItem(k,v)}catch{}
 }catch{}
 return back;
}
/** Whether this browser should ask the old address first. Only once, so that nobody goes round in circles. */
export function ask({origin,agent,storage}){
 try{
  if(origin!==NEW||/bot|crawl|spider|facebookexternalhit|preview/i.test(agent)||storage.getItem(DONE)||played(storage))return false;
  storage.setItem(DONE,'1');return true;
 }catch{return false}
}
/** The home screen stays at the old address with `ikona` in the link. A browser that got such a link goes on without it, null when all is well. */
export function plain({origin,search,installed}){
 const query=new URLSearchParams(search);
 if(origin!==OLD||installed||!query.has('ikona'))return null;
 query.delete('ikona');return [...query].length?'?'+query:'';
}

if(typeof location!=='undefined'&&typeof document!=='undefined'){
 let storage=null;try{storage=localStorage}catch{}
 const strip=plain({origin:location.origin,search:location.search,installed:installed()}),back=receive({hash:location.hash,referrer:document.referrer,storage});
 if(strip!==null)location.replace(location.pathname+strip+location.hash);
 else if(back!==null)history.replaceState(null,'',location.pathname+location.search+back);
 else if(!installed()&&ask({origin:location.origin,agent:navigator.userAgent,storage})){
  // The game goes on loading meanwhile. If the old address does not answer at once, nobody waits for it.
  const stop=new AbortController();setTimeout(()=>stop.abort(),3000);
  fetch(OLD+'/parcelt',{cache:'no-store',credentials:'omit',signal:stop.signal}).then(r=>{
   if(r.ok&&!played(storage))location.replace(OLD+'/parcelt?uz='+encodeURIComponent(location.pathname+location.search+location.hash));
  }).catch(()=>{});
 }
}
