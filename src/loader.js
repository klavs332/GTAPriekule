import './old-browser.js';
import './move-in.js';
import {guess,library} from './stream.js';
import {xbox,consoleXbox} from './xbox.js';
import {installed,showInstall} from './install.js';
import {touch,ios17} from './graphics-choice.js';
import {skipStart,startPage} from './start-page.js';

// tools/build.mjs puts the facts here. The page is null when the game starts at once, see start-page.js.
if(consoleXbox)document.querySelector('link[rel=manifest]').href='manifest.webmanifest?xbox';
// Check before startPage can follow an invitation, a hash or a saved reload. The same check guards the single-file build.
const canPlay=window.canPlay=consoleXbox||installed();
if(!canPlay)showInstall();
else if(!consoleXbox){
 // If the app is moved back into a browser tab, check again. In-game fullscreen is still allowed.
 matchMedia('(display-mode: browser)').addEventListener?.('change',e=>{if(e.matches&&!installed())location.reload()});
}
const start=canPlay?startPage(START_FACTS):null;
window.skipStart=skipStart;
if(start){
 window.startPage=start;
 const bar=window.loadProgress;
 window.loadProgress=part=>{bar(part);start.progress(part/.35)};
}

// The inline script runs before the list of parts has been parsed.
let files;
const catalog=()=>files??=library([...document.querySelectorAll('.dati')]);
window.dati=name=>catalog().data(name);
window.song=name=>catalog().song(name);
// Before the game runs nobody knows the graphics and the car for sure: those of the last time, or the usual ones.
function soon(){
 let grafika='',car='';try{grafika=localStorage.getItem('priekule-grafika-pedeja')||'';car=localStorage.getItem('priekule.car')||''}catch{}
 // The aerial photos are only sampled by the WebGL 2 shader. Wait for the actual renderer on Xbox.
 if(xbox)return name=>name==='data/cars/golf.bin'||name==='data/cars/bmw.bin';
 return guess({grafika:grafika||(touch?'viegla':'pilna'),cars:['golf','bmw',{golf3t:'golf3',e46t:'bmw'}[car]||car||'golf3']});
}
window.loadGame=async code=>{
 if(!canPlay)return;
 const early=document.createElement('link');early.rel='preload';early.as='script';early.href=code;document.head.append(early);
 try{
  await catalog().start(f=>window.loadProgress(.35*f),soon());
  window.loadBackground=()=>{
   try{sessionStorage.removeItem('priekule.velreiz')}catch{}
   // Even a cache-only fetch temporarily buffers a whole file. Leave spare cars and scenes on the server on iOS 17 and Xbox.
   if(ios17||xbox)return Promise.resolve();
   return files.background(!touch);
  };
  // Running the code holds the page up for a moment, so not while the player is typing.
  await start?.quiet();start?.running();
  await new Promise((ok,no)=>{const s=document.createElement('script');s.src=code;s.onload=ok;s.onerror=()=>no(Error('code'));document.body.append(s)});
  // A browser that cannot read the code is silent about it, and the bar would stand still for ever.
  if(!window.gameRuns)window.loadFailure('Šī pārlūka versija spēli nevar palaist. Atjauno telefona vai datora sistēmu un pārlūku, tad mēģini vēlreiz.');
 }catch(e){console.error(e);window.loadFailure()}
};
const say=text=>{
 document.getElementById('load').hidden=false; // it waits behind the start page
 document.getElementById('status').textContent=text;
};
/** Whether the server gives the page again. Without that a reload would end on the error page of the web server, which never tries again. */
async function awake(){
 for(const end=Date.now()+60000;Date.now()<end;){
  try{if((await fetch(location.pathname,{method:'HEAD',cache:'no-store',signal:globalThis.AbortSignal?.timeout?.(8000)})).ok)return true}catch{}
  await new Promise(ok=>setTimeout(ok,2000));
 }
 return false;
}
let failing=false;
window.loadFailure=async(why='Neizdevās ielādēt spēli. Pārbaudi internetu un pieskaries, lai mēģinātu vēlreiz.')=>{
 if(failing)return;failing=true;
 // A new release may have replaced a file while this page was loading.
 let again=false;try{again=!sessionStorage.getItem('priekule.velreiz');sessionStorage.setItem('priekule.velreiz','1')}catch{}
 if(again){
  say('Savienojums pārtrūka vai iznāca jauna versija. Ielādē vēlreiz…');
  if(await awake())return location.reload();
 }
 document.body.classList.add('failed');
 say(why);
 // From the home screen of a phone there is no other way to load the page again.
 document.getElementById('load').onclick=()=>location.reload();
};
