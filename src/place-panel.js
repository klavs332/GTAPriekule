// Reporting a place: the picture is taken where the car stands, the player taps what looks wrong,
// and sends one picture and one text to whoever repairs it (the Draudzība page), or keeps them.
// Nothing leaves the game before the player presses the button.
import {describe} from './place-report.js';
import {touch} from './device.js';
const $=id=>document.getElementById(id);
const LONG=1600; // the longer side of the saved picture
// Where a report goes. A copy of the game opened from a file has nowhere to send it.
export const inbox=host=>host==='priekule.autobums.lv'?'https://draudziba.autobums.lv/api/zinojums':/^(localhost|127\.0\.0\.1)$/.test(host)?'http://'+host+':3091/api/zinojums':'';

/** A ring that shows on snow, on asphalt and on grass. */
function ring(g,x,y,r){
 for(const [color,width] of [['#0b1b26',.34],['#fff',.24],['#ff2f45',.13]]){
  g.strokeStyle=color;g.lineWidth=r*width;g.beginPath();g.arc(x,y,r,0,7);g.stroke();
 }
 g.fillStyle='#ff2f45';g.beginPath();g.arc(x,y,r*.1,0,7);g.fill();
}
const radius=(w,h)=>Math.max(Math.min(w,h)*.055,w*.022);
/** Breaks a text into rows. A link has no spaces and is cut where it must be. */
function rows(g,text,width){
 const out=[];
 for(const part of String(text).split('\n')){
  let row='';
  for(let word of part.split(' ')){
   if(row&&g.measureText(row+' '+word).width>width){out.push(row);row=''}
   while(g.measureText(word).width>width){
    let n=word.length-1;while(n>1&&g.measureText(word.slice(0,n)).width>width)n--;
    out.push(word.slice(0,n));word=word.slice(n);
   }
   row+=(row?' ':'')+word;
  }
  out.push(row);
 }
 return out;
}
/** The picture with the ring, and all the data in a dark strip below. */
export function sheet(shot,mark,{title,lines,link},note){
 const k=Math.min(1,LONG/Math.max(shot.width,shot.height)),w=Math.round(shot.width*k),h=Math.round(shot.height*k);
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
 const size=Math.round(Math.max(w/46,Math.min(w,h)/26,13)),pad=size,font=(weight,px)=>weight+' '+px+'px "Segoe UI",system-ui,sans-serif';
 const parts=[[title,font(700,Math.round(size*1.25)),'#ffbf56',1.65],...note?[['“'+note+'”',font(600,Math.round(size*1.1)),'#fff',1.5]]:[],...[...lines,link.slice(link.indexOf('#'))].map(l=>[l,font(400,size),'#d4dde2',1.36])];
 const set=parts.flatMap(([text,face,color,step])=>{g.font=face;return rows(g,text,w-2*pad).map(text=>({text,face,color,step:step*size}))});
 canvas.width=w;canvas.height=Math.ceil(h+2*pad*.8+set.reduce((s,r)=>s+r.step,0));
 g.fillStyle='#0f1e28';g.fillRect(0,0,canvas.width,canvas.height);
 g.drawImage(shot,0,0,w,h);
 if(mark)ring(g,mark[0]*w,mark[1]*h,radius(w,h));
 let y=h+pad*.8;g.textBaseline='middle';
 for(const r of set){g.font=r.face;g.fillStyle=r.color;g.fillText(r.text,pad,y+r.step/2);y+=r.step}
 return canvas;
}

/** `host`: {world, car, facts(): {version,hour,winter,level,origin}, to: address of the inbox or ''}. */
export function placePanel({world,car,facts,to=''}){
 const picture=$('spotPicture'),note=$('spotNote');
 let shot=null,seen=null,mark=null,target=null,report=null,image=null,timer=0,sent=false,busy=false;
 function say(text){$('spotSay').textContent=text}
 const words=()=>note.value.trim();
 function show(){
  const g=picture.getContext('2d');
  g.drawImage(shot,0,0);
  if(mark)ring(g,mark[0]*shot.width,mark[1]*shot.height,radius(shot.width,shot.height));
 }
 /** The data for what is marked and written now. It takes a while on a phone, so not at every letter. */
 function settle(){
  clearTimeout(timer);
  if(report)return;
  report=describe({...seen,target,note:words(),size:[shot.width,shot.height]});
  $('spotTitle').textContent=report.title;$('spotText').textContent=report.text;
 }
 /** The picture is made ahead: a phone opens its share sheet only straight from the tap. */
 function make(){
  settle();
  const mine={blob:null};
  mine.done=new Promise((resolve,reject)=>sheet(shot,mark,report,words()).toBlob(b=>b?resolve(mine.blob=b):reject(Error('no picture')),'image/png'));
  mine.done.catch(()=>{});image=mine;
  return mine;
 }
 function update(){
  report=image=null;sent=false;button();clearTimeout(timer);timer=setTimeout(make,300);
 }
 const fresh=()=>image||make();
 function button(){const b=$('spotSend');b.disabled=busy||sent;b.textContent=busy?'Sūta…':sent?'Nosūtīts':'Nosūtīt'}
 /** One tap: the picture with the ring, the note and the data. The same report does not go twice. */
 async function send(){
  if(busy||sent)return;
  settle();
  const what=report,said=words(),picture=sheet(shot,mark,what,said).toDataURL('image/jpeg',.85);
  busy=true;button();say('');
  const stop=new AbortController(),late=setTimeout(()=>stop.abort(),30000);
  let text='Nosūtīts. Paldies!';
  try{
   // With the cookie a friend who is signed in there keeps the report under his own name.
   const r=await fetch(to,{method:'POST',credentials:'include',signal:stop.signal,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({vieta:what.title.slice(0,60),piezime:said,dati:what.text.slice(0,12000),bilde:picture.slice(picture.indexOf(',')+1)})});
   if(!r.ok)text=(await r.json().catch(()=>({}))).error||'Neizdevās nosūtīt. Mēģini vēlreiz vai saglabā bildi';
   // Something else may be marked by now, and that has not been sent.
   else if(report===what)sent=true;
  }catch{text='Neizdevās nosūtīt. Pārbaudi internetu vai saglabā bildi'}
  clearTimeout(late);busy=false;button();say(text);
 }
 function download(blob,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);say('Bilde saglabāta');
 }
 async function save(){
  const at=target||seen.car,name='priekule-'+Math.round(at.x)+'_'+Math.round(at.z)+'.png';
  try{
   const made=fresh(),blob=made.blob||await made.done;
   if(touch&&navigator.canShare){
    const files=[new File([blob],name,{type:'image/png'})];
    if(navigator.canShare({files}))try{return await navigator.share({files})}catch(e){if(e.name==='AbortError')return}
   }
   download(blob,name);
  }catch{say('Bildi neizdevās saglabāt')}
 }
 /** Without the clipboard, as on a plain http address, the old way still works. */
 function copyOld(text){
  const area=document.createElement('textarea');
  area.value=text;area.style.cssText='position:fixed;opacity:0';document.body.append(area);area.select();
  let ok=false;try{ok=document.execCommand('copy')}catch{}
  area.remove();return ok;
 }
 async function copyText(){
  settle();if(!image)timer=setTimeout(make,50);
  const {text}=report;let ok=false;
  try{await navigator.clipboard.writeText(text);ok=true}catch{ok=copyOld(text)}
  say(ok?'Dati nokopēti':'Neizdevās nokopēt. Dati ir redzami zemāk');
  if(!ok){$('spotData').open=true;$('spotSay').scrollIntoView({block:'start'})}
 }
 async function copyImage(){
  // The promise goes in as it is: Safari allows the copy only within the click.
  try{await navigator.clipboard.write([new ClipboardItem({'image/png':fresh().done})]);say('Bilde nokopēta')}
  catch{say('Bildi neizdevās nokopēt. Spied “Saglabāt bildi”')}
 }
 picture.onclick=e=>{
  const b=picture.getBoundingClientRect(),part=(v,from,size)=>Math.min(1,Math.max(0,(v-from)/size));
  mark=[part(e.clientX,b.left,b.width),part(e.clientY,b.top,b.height)];
  target=world.look(...mark);say(target?'':'Tur ir tikai debesis');
  show();update();settle();timer=setTimeout(make,50);
 };
 note.oninput=()=>{say('');update()};
 note.onchange=()=>{if(!report){settle();timer=setTimeout(make,50)}};
 note.onkeydown=e=>{if(e.key==='Enter')note.blur()};
 $('spotSend').hidden=!to;$('spotSend').onclick=send;$('spotSave').classList.toggle('gold',!to);
 $('spotTold').textContent=to?'“Nosūtīt” aizsūta bildi, piezīmi un datus spēles labotājiem. Tavs vārds klāt ir tikai tad, ja esi ienācis Draudzības lapā.':'Nekas netiek nosūtīts. Bildi un datus iedod tam, kas labo spēli.';
 $('spotSave').onclick=save;$('spotCopy').onclick=copyText;$('spotCopyImage').onclick=copyImage;
 $('spotCopyImage').hidden=!(window.ClipboardItem&&navigator.clipboard?.write);
 return {
  /** Before the panel opens: the picture, the view and the car of this very moment. */
  take(){
   shot=world.snapshot();seen={...facts(),view:world.view(),car:{...car}};mark=target=null;
   picture.width=shot.width;picture.height=shot.height;
   note.value='';$('spotData').open=false;say('');show();update();settle();timer=setTimeout(make,300);
  }
 };
}
