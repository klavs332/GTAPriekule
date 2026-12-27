// A fullscreen tab (including F11) is still a tab. Check how this window was opened,
// not whether the player once accepted an installation offer.
export const installed=(nav=navigator,media=window.matchMedia.bind(window))=>
 nav.standalone===true||media('(display-mode: standalone)').matches;

/** Which steps fit this browser. iPads call themselves Macs. */
export function platform(ua=navigator.userAgent,points=navigator.maxTouchPoints){
 const apple=/iPhone|iPad|iPod/.test(ua)||/Macintosh/.test(ua)&&points>1;
 if(/FBAN|FBAV|Instagram|Messenger|TikTok|musical_ly|Snapchat|Line\/|; wv\)/i.test(ua))return apple?'apple-inside':'android-inside';
 if(apple)return 'apple';
 if(/Android/i.test(ua))return 'android';
 if(/Macintosh/.test(ua)&&/Version\/.*Safari/.test(ua))return 'mac';
 return /Edg\//.test(ua)?'edge':'desktop';
}
const share='Safari nospied <b>Kopīgot</b> <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 15V3m-4 4 4-4 4 4M8 10H5v11h14V10h-3"/></svg>.';
const apple=['Izvēlies <b>Pievienot sākuma ekrānam</b> (Add to Home Screen).','Ja redzi <b>Atvērt kā tīmekļa lietotni</b>, ieslēdz to. Spied <b>Pievienot</b>.'];
const android=['Izvēlies <b>Pievienot sākuma ekrānam</b> vai <b>Instalēt lietotni</b>.','Spied <b>Instalēt</b>. Ar parastu saīsni nepietiek.'];
const steps={
 apple:[share+' Ja pogas nav, nospied <b>•••</b>.',...apple],
 android:['Pārlūkā Chrome augšā pa labi nospied <b>⋮</b>.',...android],
 'apple-inside':['Izvēlnē <b>•••</b> atver šo lapu pārlūkā <b>Safari</b>.',share,...apple],
 'android-inside':['Izvēlnē <b>⋮</b> atver šo lapu pārlūkā <b>Chrome</b>.','Chrome nospied <b>⋮</b>.',...android],
 mac:['Safari izvēlnē <b>Fails</b> izvēlies <b>Pievienot Dock joslai</b>.','Spied <b>Pievienot</b>. Ja šādas iespējas nav, atver lapu pārlūkā Chrome.'],
 edge:['Edge izvēlnē <b>•••</b> atver <b>Lietotnes</b>.','Izvēlies <b>Instalēt šo vietni kā lietotni</b> un apstiprini.'],
 desktop:['Atver šo lapu pārlūkā <b>Chrome</b> vai <b>Edge</b>.','Adreses joslā nospied instalēšanas ikonu un izvēlies <b>Instalēt</b>.','Ja ikonas nav, Chrome izvēlnē <b>⋮</b> pie kopīgošanas iespējām izvēlies <b>Instalēt lapu kā lietotni</b>.']
};
const $=id=>document.getElementById(id);
export function showInstall(){
 const root=$('front'),button=$('installNow'),list=$('installSteps'),status=$('installStatus');
 $('load').hidden=true;
 $('startScroll').hidden=$('startDock').hidden=$('startMenu').hidden=true;
 $('installIcon').src=document.querySelector('link[rel=icon]').href;
 $('install').hidden=root.hidden=false;
 if(location.protocol==='file:'||!window.isSecureContext){
  $('installLink').hidden=false;
  return;
 }
 list.innerHTML=steps[platform()].map(s=>'<li><span>'+s+'</span></li>').join('');
 const paint=()=>{button.hidden=!window.installOffer;list.hidden=!button.hidden};
 const done=()=>{
  window.installOffer=null;
  button.hidden=list.hidden=true;
  $('installTitle').textContent='Atver spēli no ikonas';
  status.textContent='Pēc instalēšanas aizver šo cilni un atrodi NFS Priekule ikonu savā ierīcē.';
 };
 button.onclick=async()=>{
  const offer=window.installOffer;if(!offer)return;
  window.installOffer=null;button.hidden=true;
  try{
   await offer.prompt();
   if((await offer.userChoice).outcome==='accepted')return done();
  }catch{}
  paint();
 };
 window.addEventListener('beforeinstallprompt',paint);
 window.addEventListener('appinstalled',done);
 // Chrome can move this same page into the new app window after installation.
 matchMedia('(display-mode: standalone)').addEventListener?.('change',e=>{if(e.matches)location.reload()});
 paint();
}
