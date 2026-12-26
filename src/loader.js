import {library} from './stream.js';

// The inline script runs before the list of parts has been parsed.
let files;
const catalog=()=>files??=library([...document.querySelectorAll('.dati')]);
window.dati=name=>catalog().data(name);
window.song=name=>catalog().song(name);
window.loadGame=async code=>{
 const early=document.createElement('link');early.rel='preload';early.as='script';early.href=code;document.head.append(early);
 try{
  await catalog().start(f=>window.loadProgress(.35*f));
  window.loadBackground=()=>{
   try{sessionStorage.removeItem('priekule.velreiz')}catch{}
   return files.background();
  };
  await new Promise((ok,no)=>{const s=document.createElement('script');s.src=code;s.onload=ok;s.onerror=()=>no(Error('code'));document.body.append(s)});
 }catch{window.loadFailure()}
};
window.loadFailure=()=>{
 // A new release may have replaced a file while this page was loading.
 let again=false;try{again=!sessionStorage.getItem('priekule.velreiz');sessionStorage.setItem('priekule.velreiz','1')}catch{}
 if(again)return location.reload();
 document.body.classList.add('failed');
 document.getElementById('status').textContent='Neizdevās ielādēt spēli. Pārbaudi internetu un atver lapu vēlreiz.';
};
