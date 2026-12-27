// Reporting a place: the picture is taken where the car stands, the player draws around what looks wrong
// (closer up, if needed), writes a word about each mark and sends one picture and one text to whoever repairs it (the Draudzība page), or keeps them.
// Nothing leaves the game before the player presses the button.
import {describe,summary} from './place-report.js';
import {touch} from './device.js';
import {MOST,colors,shape,measure,closeup} from './place-marks.js';
const $=id=>document.getElementById(id);
const LONG=1600; // the longer side of the saved picture
const HEAVY=2.6e6; // letters of base64, the inbox takes 2 MB
const NEAREST=10; // times closer
// Where a report goes. A copy of the game opened from a file has nowhere to send it.
export const inbox=host=>host==='nfspriekule.lv'||host==='priekule.autobums.lv'?'https://draudziba.autobums.lv/api/zinojums':/^(localhost|127\.0\.0\.1)$/.test(host)?'http://'+host+':3091/api/zinojums':'';

/** Where on a canvas a point of the picture falls: the picture's corner x, y and its whole width and height kx, ky. */
const put=({x,y,kx,ky})=>([u,v])=>[(u-x)*kx,(v-y)*ky];
/** The line of a pen, rounded between its points. */
function trace(g,points){
 g.beginPath();g.moveTo(...points[0]);
 for(let i=1;i<points.length-1;i++){const [a,b]=points[i],[c,d]=points[i+1];g.quadraticCurveTo(a,b,(a+c)/2,(b+d)/2)}
 g.lineTo(...points.at(-1));
}
/** One mark, in edges that show on snow, on asphalt and on grass. `unit` is the width of the line. */
function ink(g,mark,number,frame,unit,{chosen=false,bare=false}={}){
 const color=colors[mark.color][0],line=mark.points.map(put(frame)),point=mark.kind==='punkts';
 g.save();g.lineJoin=g.lineCap='round';
 if(point){g.beginPath();g.arc(...line[0],unit*6,0,7)}else trace(g,line);
 if(!point&&!bare&&mark.kind==='laukums'){g.globalAlpha=chosen?.2:.11;g.fillStyle=color;g.fill();g.globalAlpha=1}
 for(const [paint,width] of [['#15161b',2.9],['#fff',2.1],[color,1.15]]){g.strokeStyle=paint;g.lineWidth=unit*width;g.stroke()}
 if(point){g.fillStyle=color;g.beginPath();g.arc(...line[0],unit*.9,0,7);g.fill()}
 const {width:wide,height:tall}=g.canvas,shown=line.some(([x,y])=>x>=0&&y>=0&&x<=wide&&y<=tall);
 if(number&&!bare&&shown){
  // The number stands above the mark, but always inside the picture.
  const r=unit*(chosen?5:4.3),top=line.reduce((a,b)=>b[1]<a[1]?b:a);
  const x=Math.min(wide-r*1.2,Math.max(r*1.2,top[0]+(point?unit*8:0))),y=Math.min(tall-r*1.2,Math.max(r*1.2,top[1]-(point?unit*8:r*1.3)));
  g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=color;g.fill();g.strokeStyle='#15161b';g.lineWidth=unit*.8;g.stroke();
  g.fillStyle='#15161b';g.font='700 '+r*1.35+'px "Segoe UI",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(number,x,y+r*.06);
 }
 g.restore();
}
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
/** The picture with the marks, a close-up of each and all the data in a dark strip below. */
export function sheet(shot,marks,{title,lines,captions,link},note,close=()=>null){
 // A phone held upright has a narrow picture, too narrow for the words and the close-ups.
 const k=Math.max(Math.min(1,LONG/Math.max(shot.width,shot.height)),900/shot.width),w=Math.round(shot.width*k),h=Math.round(shot.height*k);
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
 const size=Math.round(Math.max(w/46,Math.min(w,h)/26,13)),pad=size,font=(weight,px)=>weight+' '+px+'px "Segoe UI",system-ui,sans-serif';
 const set=(parts,width)=>parts.flatMap(([text,face,color,step])=>{g.font=face;return rows(g,text,width).map(text=>({text,face,color,step:step*size}))});
 const tall=list=>list.reduce((s,r)=>s+r.step,0);
 const words=set([[title,font(700,Math.round(size*1.25)),'#ff7a45',1.65],...note?[['“'+note+'”',font(600,Math.round(size*1.1)),'#fff',1.5]]:[],...[...lines,link.slice(link.indexOf('#'))].map(l=>[l,font(400,size),'#dbdbdf',1.36])],w-2*pad);
 // Close-ups stand side by side, each with its number and what was written about it.
 const views=marks.map((mark,i)=>({mark,i,view:close(mark)})).filter(v=>v.view),across=w<h?3:views.length<2?1:2,cw=Math.floor((w-pad*(across+1))/across),ch=Math.round(cw*h/w);
 for(const v of views)v.words=set([[captions[v.i],font(700,size),colors[v.mark.color][0],1.5],...v.mark.note&&marks.length>1?[[v.mark.note,font(400,size),'#fff',1.36]]:[]],cw);
 const lots=[];for(let i=0;i<views.length;i+=across){const row=views.slice(i,i+across);lots.push({row,step:ch+Math.max(...row.map(v=>tall(v.words)))+pad*.6})}
 canvas.width=w;canvas.height=Math.ceil(h+2*pad*.8+(lots.length?pad*.2:0)+tall(lots)+tall(words));
 g.fillStyle='#1b1c20';g.fillRect(0,0,canvas.width,canvas.height);
 const write=(list,x,y)=>{g.textBaseline='middle';g.textAlign='left';for(const r of list){g.font=r.face;g.fillStyle=r.color;g.fillText(r.text,x,y+r.step/2);y+=r.step}};
 g.drawImage(shot,0,0,w,h);
 g.save();g.beginPath();g.rect(0,0,w,h);g.clip();
 marks.forEach((m,i)=>ink(g,m,i+1,{x:0,y:0,kx:w,ky:h},Math.max(2,Math.min(w,h)/260)));
 g.restore();
 let y=h+pad;
 for(const {row,step} of lots){
  row.forEach((v,c)=>{
   const x=pad+c*(cw+pad),{area,image}=v.view;
   g.drawImage(image,x,y,cw,ch);
   // Thin and empty here: what lies under the line is what matters.
   g.save();g.beginPath();g.rect(x,y,cw,ch);g.clip();g.translate(x,y);ink(g,v.mark,0,{x:area.x,y:area.y,kx:cw/area.w,ky:ch/area.w},Math.max(1,cw/640),{bare:true});g.restore();
   g.strokeStyle=colors[v.mark.color][0];g.lineWidth=2;g.strokeRect(x,y,cw,ch);
   write(v.words,x,y+ch);
  });
  y+=step;
 }
 write(words,pad,lots.length?y:h+pad*.8);
 return canvas;
}
/** The best quality that the inbox takes. */
function packed(canvas){
 let text='';
 for(const q of [.88,.78,.66,.5]){text=canvas.toDataURL('image/jpeg',q);if(text.length<HEAVY)break}
 return text.slice(text.indexOf(',')+1);
}

/** `host`: {world, car, facts(): {version,hour,winter,level,origin}, to: address of the inbox or ''}. */
export function placePanel({world,car,facts,to=''}){
 const picture=$('spotPicture'),note=$('spotNote'),pen=picture.getContext('2d');
 let shot=null,seen=null,report=null,image=null,timer=0,sent=false,busy=false;
 // What is drawn, which mark the words belong to, and the words that belong to none.
 let marks=[],chosen=null,general={note:''};
 // The part of the picture on the screen {x,y,w}, and that part drawn anew in full detail.
 let part=null,sharp=null,sharpen=0;
 const fingers=new Map();let stroke=null,grip=null;
 const open=()=>!$('spot').hidden;
 function say(text){$('spotSay').textContent=text}
 const aspect=()=>shot.width/shot.height,words=()=>summary(marks,general.note),slot=()=>chosen||general;
 const frame=()=>({x:part.x,y:part.y,kx:picture.width/part.w,ky:picture.height/part.w});
 /** One pixel of the page in pixels of the canvas. */
 const dot=()=>picture.width/(picture.getBoundingClientRect().width||picture.width);
 function paint(f,unit){
  pen.drawImage(shot,-f.x*f.kx,-f.y*f.ky,f.kx,f.ky);
  if(sharp)pen.drawImage(sharp.image,(sharp.x-f.x)*f.kx,(sharp.y-f.y)*f.ky,sharp.w*f.kx,sharp.w*f.ky);
  marks.forEach((m,i)=>ink(pen,m,i+1,f,unit,{chosen:m===chosen&&marks.length>1}));
  if(stroke)ink(pen,{points:stroke.points,color:free(),kind:'līnija'},0,f,unit);
 }
 function show(){
  const f=frame(),unit=dot()*2;
  paint(f,unit);
  if(!stroke?.touch)return;
  // A finger hides what it draws on, so the opposite corner shows it closer up.
  const [x,y]=put(f)(stroke.points.at(-1)),r=Math.min(picture.width,picture.height)*.21,cx=x<picture.width/2?picture.width-r*1.12:r*1.12,cy=r*1.12,k=2.4;
  pen.save();pen.beginPath();pen.arc(cx,cy,r,0,7);pen.clip();pen.translate(cx-x*k,cy-y*k);
  paint({...f,kx:f.kx*k,ky:f.ky*k},unit*1.5);
  pen.restore();pen.beginPath();pen.arc(cx,cy,r,0,7);pen.strokeStyle='#fff';pen.lineWidth=unit*1.4;pen.stroke();
 }
 /** The colour that no mark has. */
 const free=()=>colors.findIndex((_,i)=>!marks.some(m=>m.color===i));
 /** The buttons under the picture. */
 function tools(){
  $('spotUndo').disabled=!marks.length;$('spotDrop').hidden=$('spotMarks').hidden=marks.length<2;
  $('spotOut').disabled=part.w>=1;$('spotIn').disabled=part.w<=1/NEAREST;$('spotScale').textContent=(1/part.w).toFixed(part.w<.99&&part.w>.101?1:0).replace('.',',')+'×';
  $('spotMarks').replaceChildren(...marks.map((m,i)=>{
   const b=document.createElement('button');
   b.textContent=i+1;b.style.setProperty('--mark',colors[m.color][0]);b.setAttribute('aria-label',(i+1)+'. atzīme');b.setAttribute('aria-current',String(m===chosen));
   b.onclick=()=>{choose(m);show()};
   return b;
  }));
  $('spotDrop').textContent='Dzēst '+(marks.indexOf(chosen)+1)+'.';
  const what=marks.length>1?(marks.indexOf(chosen)+1)+'. atzīme: kas te nav labi?':'Kas te nav labi?';
  note.placeholder=what;note.setAttribute('aria-label',what);
 }
 function choose(mark){chosen=mark;note.value=slot().note;tools()}
 /** After the marks have changed. */
 function changed(){tools();show();update();settle();soon(250)}
 function add(points){
  if(marks.length>=MOST)return void(show(),say('Vienā ziņojumā der '+MOST+' atzīmes. Nosūti šo un taisi nākamo'));
  const mark={...shape(points,aspect()),color:free(),note:''};
  Object.assign(mark,measure(mark,world.look,seen.view,aspect()));
  // Words written before the first mark are about it.
  if(!marks.length){mark.note=general.note;general.note=''}
  marks.push(mark);choose(mark);say(mark.target?'':'Tur ir tikai debesis');changed();
 }
 function drop(mark){
  const i=marks.indexOf(mark);if(i<0)return;
  marks.splice(i,1);
  if(!marks.length)general.note=mark.note;
  choose(marks.includes(chosen)?chosen:marks.at(-1)||null);say('');changed();
 }
 /** Closer or farther, with the point `at` of the picture staying under the spot [cx,cy] of the canvas. */
 function view(w,at,[cx,cy]=[.5,.5]){
  w=Math.min(1,Math.max(1/NEAREST,w));if(w>.985)w=1;
  const keep=v=>Math.min(1-w,Math.max(0,v));
  part={x:keep(at[0]-cx*w),y:keep(at[1]-cy*w),w};
  tools();show();clearTimeout(sharpen);sharpen=setTimeout(detail,170);
 }
 function detail(){
  if(!open()||part.w>=1)return;
  if(fingers.size)return void(sharpen=setTimeout(detail,170));
  sharp={...part,image:world.snapshot(part)};show();
 }
 const middle=()=>[part.x+part.w/2,part.y+part.w/2];
 /** The close-up of a mark for the sent picture. Kept, as each costs a frame. */
 function close(mark){
  if(mark.close===undefined){
   const area=closeup(mark);
   if(area&&!open())return null;
   mark.close=area&&{area,image:world.snapshot(area)};
  }
  return mark.close;
 }
 /** The data for what is marked and written now. It takes a while on a phone, so not at every letter. */
 function settle(){
  clearTimeout(timer);
  if(report)return;
  report=describe({...seen,marks,note:general.note,size:[shot.width,shot.height]});
  $('spotTitle').textContent=report.title;$('spotText').textContent=report.text;
 }
 /** Not while a finger draws: the close-ups cost a frame each. */
 function soon(wait){clearTimeout(timer);timer=setTimeout(()=>fingers.size?soon(250):make(),wait)}
 /** The picture is made ahead: a phone opens its share sheet only straight from the tap. */
 function make(){
  settle();
  const mine={blob:null};
  mine.done=new Promise((resolve,reject)=>sheet(shot,marks,report,words(),close).toBlob(b=>b?resolve(mine.blob=b):reject(Error('no picture')),'image/png'));
  mine.done.catch(()=>{});image=mine;
  return mine;
 }
 function update(){
  report=image=null;sent=false;button();soon(300);
 }
 const fresh=()=>image||make();
 function button(){const b=$('spotSend');b.disabled=busy||sent;b.textContent=busy?'Sūta…':sent?'Nosūtīts':'Nosūtīt'}
 /** One tap: the picture with the marks, the notes and the data. The same report does not go twice. */
 async function send(){
  if(busy||sent)return;
  settle();
  const what=report,said=words().slice(0,200),picture=packed(sheet(shot,marks,what,words(),close));
  busy=true;button();say('');
  const stop=new AbortController(),late=setTimeout(()=>stop.abort(),30000);
  let text='Nosūtīts. Paldies!';
  try{
   // With the cookie a friend who is signed in there keeps the report under his own name.
   const r=await fetch(to,{method:'POST',credentials:'include',signal:stop.signal,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({vieta:what.title.slice(0,60),piezime:said,dati:what.text.slice(0,12000),bilde:picture})});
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
  const at=marks.find(m=>m.target)?.target||seen.car,name='priekule-'+Math.round(at.x)+'_'+Math.round(at.z)+'.png';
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
  settle();if(!image)soon(50);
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
 /** Where on the canvas, 0..1. A stroke may leave it, the mark may not. */
 function spot(e){
  const b=picture.getBoundingClientRect(),within=(v,from,size)=>Math.min(1,Math.max(0,(v-from)/size));
  return [within(e.clientX,b.left,b.width),within(e.clientY,b.top,b.height)];
 }
 const onPicture=([cx,cy])=>[part.x+cx*part.w,part.y+cy*part.w];
 /** Two fingers, or the mouse with the right button, hold the picture itself. */
 function hold(){
  const at=[...fingers.values()],c=at.length>1?[(at[0][0]+at[1][0])/2,(at[0][1]+at[1][1])/2]:at[0];
  return {c,apart:at.length>1?Math.max(.02,Math.hypot((at[0][0]-at[1][0])*aspect(),at[0][1]-at[1][1])):1};
 }
 function grab(){const h=hold();grip={at:onPicture(h.c),apart:h.apart,w:part.w}}
 picture.onpointerdown=e=>{
  if(e.pointerType==='mouse'&&e.button>2||fingers.size>1)return;
  e.preventDefault();try{picture.setPointerCapture(e.pointerId)}catch{}
  if(document.activeElement===note)note.blur();
  fingers.set(e.pointerId,spot(e));
  if(fingers.size>1||e.button){stroke=null;grab();show()}
  else if(!grip){stroke={points:[onPicture(spot(e))],from:[e.clientX,e.clientY],touch:false,finger:e.pointerType==='touch',moved:false};show()}
 };
 picture.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return;
  fingers.set(e.pointerId,spot(e));
  if(grip){const h=hold();return view(grip.w*grip.apart/h.apart,grip.at,h.c)}
  if(!stroke)return;
  // A finger never stays quite still during a tap.
  if(!stroke.moved&&Math.hypot(e.clientX-stroke.from[0],e.clientY-stroke.from[1])<(stroke.finger?9:4))return;
  stroke.moved=true;stroke.touch=stroke.finger;
  const all=e.getCoalescedEvents?.()||[];
  for(const p of all.length?all:[e])stroke.points.push(onPicture(spot(p)));
  show();
 };
 function lift(e,done){
  if(!fingers.delete(e.pointerId))return;
  const line=stroke;stroke=null;
  // The finger that is left after a pinch does not draw.
  if(grip){if(fingers.size)grab();else grip=null;return}
  if(line&&done)add(line.moved?line.points:line.points.slice(0,1));else show();
 }
 picture.onpointerup=e=>lift(e,true);picture.onpointercancel=e=>lift(e,false);
 picture.addEventListener('wheel',e=>{
  e.preventDefault();if(fingers.size)return;
  const at=spot(e);view(part.w*Math.exp(Math.min(120,Math.max(-120,e.deltaY*(e.deltaMode?30:1)))*.0022),onPicture(at),at);
 },{passive:false});
 $('spotIn').onclick=()=>view(part.w/1.6,middle());$('spotOut').onclick=()=>view(part.w*1.6,middle());
 $('spotUndo').onclick=()=>drop(marks.at(-1));$('spotDrop').onclick=()=>drop(chosen);
 document.addEventListener('keydown',e=>{
  if(open()&&(e.ctrlKey||e.metaKey)&&e.code==='KeyZ'&&e.target!==note){e.preventDefault();drop(marks.at(-1))}
 });
 note.oninput=()=>{slot().note=note.value;say('');update()};
 note.onchange=()=>{if(!report){settle();soon(50)}};
 note.onkeydown=e=>{if(e.key==='Enter')note.blur()};
 $('spotHow').textContent=touch?'Apvelc ar pirkstu, kas nav labi. Tuvini ar diviem pirkstiem.':'Apvelc ar peli to, kas nav labi, vai noklikšķini uz punkta. Tuvini ar ritenīti, bīdi ar labo pogu.';
 $('spotSend').hidden=!to;$('spotSend').onclick=send;$('spotSave').classList.toggle('gold',!to);
 $('spotTold').textContent=to?'“Nosūtīt” aizsūta bildi, piezīmi un datus spēles labotājiem. Tavs vārds klāt ir tikai tad, ja esi ienācis Draudzības lapā.':'Nekas netiek nosūtīts. Bildi un datus iedod tam, kas labo spēli.';
 $('spotSave').onclick=save;$('spotCopy').onclick=copyText;$('spotCopyImage').onclick=copyImage;
 $('spotCopyImage').hidden=!(window.ClipboardItem&&navigator.clipboard?.write);
 return {
  /** Before the panel opens: the picture, the view and the car of this very moment. */
  take(){
   shot=world.snapshot();seen={...facts(),view:world.view(),car:{...car}};
   marks=[];chosen=stroke=grip=sharp=null;general={note:''};fingers.clear();part={x:0,y:0,w:1};
   picture.width=shot.width;picture.height=shot.height;
   choose(null);$('spotData').open=false;say('');show();update();settle();soon(300);
  }
 };
}
