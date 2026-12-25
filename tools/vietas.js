// The page of tools/vietas.mjs.
import {town,addresses,inside,aabb} from '../src/town.js';
import {shops,isFuel,LOT,kings,apron,spot,local} from '../src/places.js';
const $=id=>document.getElementById(id),canvas=$('map'),c=canvas.getContext('2d');
const colours=['#46c7ff','#c08bff','#24dcc9','#ff785f','#ff9f3f','#ff6fb5','#b6e04a','#f4ec5a'];
const items=shops.map((s,i)=>({id:s.id,name:s.name,short:s.short,fuel:isFuel(s),x:s.x,z:s.z,dir:s.dir,from:{x:s.x,z:s.z,dir:s.dir,fuel:isFuel(s)},note:'',colour:colours[i]}));
let chosen=items.find(i=>i.id==='gatis'),view={x:0,z:-350,k:.55},drag=null,dirty=false;
const photo=new Image();photo.onload=draw;photo.src='/foto.jpg';
const square=[[-LOT,-LOT],[LOT,-LOT],[LOT,LOT],[-LOT,LOT]];
const corners=s=>(s.fuel?apron:square).map(([u,v])=>spot(s,u,v));
const size=()=>[canvas.clientWidth,canvas.clientHeight];
const toWorld=(px,py)=>{const [w,h]=size();return [view.x+(px-w/2)/view.k,view.z+(py-h/2)/view.k]};
const toScreen=(x,z)=>{const [w,h]=size();return [(x-view.x)*view.k+w/2,(z-view.z)*view.k+h/2]};
/** The nearest point of a street that cars use. */
function street(x,z){
 let best={d:Infinity};
 for(const r of town.roads){if(r.w<3||kings.drives.includes(r.i))continue;for(let i=1;i<r.p.length;i++){
  const [a,b]=r.p[i-1],[p,q]=r.p[i],n=(p-a)**2+(q-b)**2||1,t=Math.max(0,Math.min(1,((x-a)*(p-a)+(z-b)*(q-b))/n)),u=a+t*(p-a),v=b+t*(q-b),d=Math.hypot(x-u,z-v);
  if(d<best.d)best={d,x:u,z:v,r};
 }}
 return best;
}
function turnToStreet(s){
 const n=street(s.x,s.z);if(!(n.d>.5&&n.d<150))return;
 const x=s.x-n.x,z=s.z-n.z;s.dir=s.fuel?Math.atan2(z,x):Math.atan2(x,-z);
}
/** What stands in the way of a lot, in words. */
function trouble(s){
 const own=corners(s),probe=[],[x,z,X,Z]=aabb(s.fuel?apron:square);
 // Sample inside the paved area. The two entrances lap onto the highway edge.
 for(let u=Math.ceil(x);u<=X;u+=3)for(let v=Math.ceil(z);v<=Z;v+=3){
  if(!s.fuel||inside(u,v,apron))probe.push(spot(s,u,v));
 }
 const out=[];
 if(town.buildings.some(b=>{
  if(s.fuel&&(b.i===kings.store||b.i===kings.canopy))return false;
  return b.p.some(([x,z])=>inside(x,z,own))||probe.some(([x,z])=>inside(x,z,b.p));
 }))out.push('uz mājas');
 if(town.roads.some(r=>r.w>=3&&!(s.fuel&&kings.drives.includes(r.i))&&probe.some(([x,z])=>r.p.some((p,i)=>{if(!i)return false;const [a,b]=r.p[i-1],n=(p[0]-a)**2+(p[1]-b)**2||1,t=Math.max(0,Math.min(1,((x-a)*(p[0]-a)+(z-b)*(p[1]-b))/n));return Math.hypot(x-a-t*(p[0]-a),z-b-t*(p[1]-b))<r.w/2-.5}))))out.push('uz ielas');
 return out;
}
const moved=s=>Math.hypot(s.x-s.from.x,s.z-s.from.z);
function path(p,close){c.beginPath();for(const [x,z] of p)c.lineTo(x,z);if(close)c.closePath()}
function label(text,x,y,colour='#fff',font='600 13px "Segoe UI"'){c.font=font;c.lineWidth=4;c.strokeStyle='#0b1820d0';c.lineJoin='round';c.textAlign='center';c.strokeText(text,x,y);c.fillStyle=colour;c.fillText(text,x,y)}
function draw(){
 const [w,h]=size(),dpr=devicePixelRatio||1;
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
 c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#22343d';c.fillRect(0,0,w,h);
 c.save();c.translate(w/2,h/2);c.scale(view.k,view.k);c.translate(-view.x,-view.z);
 // The aerial photo covers 4000 x 3850 m, as in src/ground.js.
 if(photo.naturalWidth)c.drawImage(photo,-1500,-2500,4000,3850);
 c.lineCap=c.lineJoin='round';
 for(const r of town.roads){path(r.p);c.lineWidth=Math.max(r.w,1.2/view.k);c.strokeStyle=r.w<3?'#ffffff40':'#f3efe08c';c.stroke()}
 for(const b of town.buildings){path(b.p,true);c.fillStyle='#8f3f2caa';c.fill();c.lineWidth=.8/view.k;c.strokeStyle='#fff9';c.stroke()}
 for(const s of items){
  if(moved(s)>2){c.setLineDash([6/view.k,5/view.k]);c.lineWidth=2/view.k;c.strokeStyle=s.colour;path([[s.from.x,s.from.z],[s.x,s.z]]);c.stroke();path(corners(s.from),true);c.stroke();c.setLineDash([])}
  const p=corners(s);path(p,true);c.fillStyle=s.colour+'b0';c.fill();c.lineWidth=(s===chosen?4:2)/view.k;c.strokeStyle=s===chosen?'#fff':'#0b1820';c.stroke();
  c.lineWidth=Math.max(2.2,5/view.k);c.strokeStyle='#ffd23f';
  for(const entry of s.fuel?[[p.at(-1),p[0]],[p[8],p[9]]]:[[p[0],p[1]]]){path(entry);c.stroke()}
 }
 c.restore();
 // Names in screen pixels, each street once per view.
 const seen=new Set();
 if(view.k>.35)for(const r of town.roads){
  if(!r.name||seen.has(r.name))continue;
  const at=r.p.map(([x,z])=>toScreen(x,z)).find(([x,y])=>x>60&&y>30&&x<w-60&&y<h-30);if(!at)continue;
  seen.add(r.name);label(r.name,at[0],at[1],'#ffe9b8');
 }
 if(view.k>2.2)for(const [name,a] of addresses){const [x,y]=toScreen(a.x,a.z);if(x>0&&y>0&&x<w&&y<h)label(name.replace(/^.*\s(?=\d)/,''),x,y,'#fff','600 12px "Segoe UI"')}
 for(const s of items){const [x,y]=toScreen(s.x,s.z),r=Math.max(16,LOT*1.45*view.k);
  if(LOT*view.k<9){c.beginPath();c.arc(x,y,9,0,7);c.fillStyle=s.colour;c.fill();c.lineWidth=2;c.strokeStyle='#fff';c.stroke()}
  label(s.short,x,y-r,s.colour,'700 14px "Segoe UI"')}
}
function list(){
 $('list').replaceChildren(...items.map(s=>{
  const b=document.createElement('button'),dot=document.createElement('i'),small=document.createElement('small'),bad=trouble(s),n=street(s.x,s.z).r?.name;
  b.className='item';b.setAttribute('aria-pressed',String(s===chosen));dot.style.background=s.colour;
  small.textContent=(moved(s)>2?'Pārvietots '+Math.round(moved(s))+' m':'Kā tagad spēlē')+(n?' · '+n:'')+(bad.length?' · stāv '+bad.join(' un '):'');
  small.className=bad.length?'bad':'';b.append(dot,s.name,small);
  b.onclick=()=>{chosen=s;view={x:s.x,z:s.z,k:Math.max(view.k,1.6)};refresh()};return b;
 }));
 if($('note').value!==chosen.note)$('note').value=chosen.note;
}
function refresh(){list();draw()}
function changed(){dirty=true;$('state').textContent='Vēl nav saglabāts';refresh()}
const hit=(x,z)=>items.toReversed().find(s=>{const [u,v]=local(s,x,z);return Math.max(Math.abs(u),Math.abs(v))<12/view.k||inside(u,v,s.fuel?apron:square)});
canvas.onpointerdown=e=>{
 const [x,z]=toWorld(e.offsetX,e.offsetY),s=hit(x,z);canvas.setPointerCapture(e.pointerId);
 if(s){chosen=s;drag={s,dx:s.x-x,dz:s.z-z,moved:false};list()}else drag={px:e.offsetX,py:e.offsetY,vx:view.x,vz:view.z};
 draw();
};
canvas.onpointermove=e=>{
 if(!drag){const [x,z]=toWorld(e.offsetX,e.offsetY);canvas.style.cursor=hit(x,z)?'move':'grab';return}
 if(drag.s){const [x,z]=toWorld(e.offsetX,e.offsetY);Object.assign(drag.s,{x:x+drag.dx,z:z+drag.dz});drag.moved=true}
 else{view.x=drag.vx-(e.offsetX-drag.px)/view.k;view.z=drag.vz-(e.offsetY-drag.py)/view.k}
 draw();
};
canvas.onpointerup=canvas.onpointercancel=()=>{const d=drag;drag=null;if(d?.s&&d.moved){turnToStreet(d.s);changed()}};
canvas.onwheel=e=>{
 e.preventDefault();const [x,z]=toWorld(e.offsetX,e.offsetY),[w,h]=size();
 view.k=Math.min(8,Math.max(.18,view.k*Math.exp(-e.deltaY*(e.deltaMode?.05:.0015))));
 view.x=x-(e.offsetX-w/2)/view.k;view.z=z-(e.offsetY-h/2)/view.k;draw();
};
const turn=a=>()=>{chosen.dir+=a*Math.PI/180;changed()};
$('left').onclick=turn(-15);$('right').onclick=turn(15);
$('road').onclick=()=>{turnToStreet(chosen);changed()};
$('undo').onclick=()=>{Object.assign(chosen,chosen.from);view.x=chosen.x;view.z=chosen.z;changed()};
$('note').oninput=()=>{chosen.note=$('note').value;dirty=true;$('state').textContent='Vēl nav saglabāts'};
$('save').onclick=async()=>{
 const body=items.map(s=>({id:s.id,name:s.name,x:+s.x.toFixed(1),z:+s.z.toFixed(1),dir:+Math.atan2(Math.sin(s.dir),Math.cos(s.dir)).toFixed(4),moved:Math.round(moved(s)),street:street(s.x,s.z).r?.name||'',trouble:trouble(s),note:s.note}));
 try{const r=await fetch('/vietas',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error(r.status);dirty=false;$('state').textContent='Saglabāts. Uzraksti Claude: gatavs'}
 catch{$('state').textContent='Neizdevās saglabāt. Pasaki Claude.'}
};
addEventListener('beforeunload',e=>{if(dirty)e.preventDefault()});
{ // Start with every place in sight.
 const xs=items.map(s=>s.x),zs=items.map(s=>s.z),a=Math.min(...xs),b=Math.max(...xs),d=Math.min(...zs),e=Math.max(...zs),[w,h]=size();
 view={x:(a+b)/2,z:(d+e)/2,k:Math.max(.18,Math.min(w/(b-a+260),h/(e-d+200)))};
}
new ResizeObserver(draw).observe(canvas);
fetch('/vietas').then(r=>r.json()).then(old=>{for(const o of old||[]){const s=items.find(i=>i.id===o.id);if(s)Object.assign(s,{x:o.x,z:o.z,dir:o.dir,note:o.note||''})}if(old)$('state').textContent='Ielādētas iepriekš saglabātās vietas';refresh()}).catch(refresh);
window.__vietas={items,view:()=>view,toScreen};
