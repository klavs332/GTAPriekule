// Spēle sākuma ekrānā: atveras bez pārlūka joslām. Pirmajā reizē telefonā parāda, kā to izdarīt.
import {touch} from './device.js';
let offer=null; // Android Chrome piedāvā savu uzstādīšanas logu
export const installed=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches&&!document.fullscreenElement;
/** Which steps fit this browser. iPads call themselves Macs. */
export function platform(ua=navigator.userAgent,points=navigator.maxTouchPoints){
 const apple=/iPhone|iPad|iPod/.test(ua)||/Macintosh/.test(ua)&&points>1;
 // Pages opened inside other apps cannot be added.
 if(/FBAN|FBAV|Instagram|Messenger|TikTok|musical_ly|Snapchat|Line\/|; wv\)/i.test(ua))return apple?'apple-inside':'android-inside';
 return apple?'apple':'android';
}
const steps={
 apple:['Nospied <b>Kopīgot</b> <svg viewBox="0 0 24 24"><path d="M12 15V3m-4 4 4-4 4 4M8 10H5v11h14V10h-3"/></svg>. Ja pogas nav, vispirms nospied <b>•••</b>.','Paritini uz leju un izvēlies <b>Pievienot sākuma ekrānam</b> (Add to Home Screen).','Nospied <b>Pievienot</b> un turpmāk atver spēli no ikonas.'],
 android:['Augšā labajā stūrī nospied <b>⋮</b>.','Izvēlies <b>Pievienot sākuma ekrānam</b> vai <b>Instalēt lietotni</b>.','Apstiprini un turpmāk atver spēli no ikonas.'],
 'apple-inside':['Šī lapa ir atvērta citā lietotnē. Nospied <b>•••</b> un izvēlies <b>Atvērt pārlūkā</b> vai Safari.','Safari nospied <b>Kopīgot</b> <svg viewBox="0 0 24 24"><path d="M12 15V3m-4 4 4-4 4 4M8 10H5v11h14V10h-3"/></svg>.','Izvēlies <b>Pievienot sākuma ekrānam</b> (Add to Home Screen).'],
 'android-inside':['Šī lapa ir atvērta citā lietotnē. Nospied <b>⋮</b> un izvēlies <b>Atvērt pārlūkā</b> vai Chrome.','Chrome nospied <b>⋮</b>.','Izvēlies <b>Pievienot sākuma ekrānam</b> vai <b>Instalēt lietotni</b>.']
};
const $=id=>document.getElementById(id);
const paint=()=>{$('installNow').hidden=!offer;$('installSteps').hidden=!!offer};
/** `close` hides the panel. Returns whether the panel makes sense here at all. */
export function setupInstall(close){
 if(!touch||installed()||!/^https?:/.test(location.protocol))return false;
 $('goInstall').hidden=$('goInstallKey').hidden=false;
 $('installSteps').innerHTML=steps[platform()].map(s=>'<li><span>'+s+'</span></li>').join('');
 paint();
 window.addEventListener('appinstalled',()=>{offer=null;$('goInstall').hidden=$('goInstallKey').hidden=true;paint();close()});
 $('installNow').onclick=async()=>{const o=offer;offer=null;try{o.prompt();if((await o.userChoice).outcome==='accepted')return close()}catch{}paint()};
 return true;
}
// It can come before the game has loaded.
if(typeof window!=='undefined')window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();offer=e;paint()});
