import './old-browser.js';
import './move-in.js';
import {guess,library} from './stream.js';
import {xbox,consoleXbox} from './xbox.js';
import {setupInstall} from './install.js';
import {touch,ios17,graphicsChoice,phoneChoice,lastGraphics} from './graphics-choice.js';
import {partChoice} from './graphics-parts.js';
import {saves} from './saves.js';
import {skipStart,startPage} from './start-page.js';
import {bujHTML,bujPictures} from './buj.js';

// tools/build.mjs puts the facts here. The page is null when the game starts at once, see start-page.js.
if(consoleXbox)document.querySelector('link[rel=manifest]').href='manifest.webmanifest?xbox';
if(!xbox)setupInstall();
const start=startPage(START_FACTS);
window.skipStart=skipStart;
// The same questions in the pause menu.
{const box=document.getElementById('bujList');box.innerHTML=bujHTML(START_FACTS.buj);bujPictures(box,START_FACTS.buj)}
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
 // The aerial photos are only sampled by the WebGL 2 shader. Wait for the actual renderer on Xbox.
 if(xbox)return name=>name==='data/cars/golf.bin'||name==='data/cars/bmw.bin';
 let car;try{car=saves(localStorage).read('car')}catch{}
 const grafika=(touch?phoneChoice:graphicsChoice).value||lastGraphics.value||(touch?'viegla':'pilna');
 return guess({grafika,teksturas:partChoice.value.teksturas,cars:['golf','bmw',{golf3t:'golf3',e46t:'bmw'}[car]||car||'golf3']});
}
window.loadGame=async code=>{
 const early=document.createElement('link');early.rel='preload';early.as='script';early.href=code;
 let arrived;const here=new Promise(ok=>{early.onload=early.onerror=arrived=ok});document.head.append(early);
 try{
  // Cached responses can deliver hundreds of chunks before the browser paints the bar once.
  let painted=-Infinity;
  await catalog().start(f=>{
   const now=performance.now();
   if(f===1||now-painted>=16){painted=now;window.loadProgress(.35*f)}
  },soon(),here);
  let background;
  window.loadBackground=()=>{
   try{sessionStorage.removeItem('priekule.velreiz')}catch{}
   // Even a cache-only fetch temporarily buffers a whole file. Leave spare cars and scenes on the server on iOS 17 and Xbox.
   if(ios17||xbox)return Promise.resolve();
   return background??=files.background(!touch);
  };
  // Running the code holds the page up for a moment, so not while the player is typing.
  await start?.quiet();start?.running();
  await new Promise((ok,no)=>{const s=document.createElement('script');s.src=code;s.onload=ok;s.onerror=()=>no(Error('code'));s.addEventListener('load',arrived);document.body.append(s)});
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
