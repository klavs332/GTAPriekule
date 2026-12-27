// What a player hands over about a spot that looks wrong: a short caption for the
// picture and a plain text from which a developer finds the place in the code.
// No DOM here, and nothing about the player: no name, room code or browser.
import {town,car as own,closest,inside,places,surface,wrap,H} from './town.js';
import {localityAt,validPosition} from './extent.js';
import {azimuth,gps,mapsLink} from './compare.js';
import {obstacles} from './impacts.js';
import {parking} from './parking.js';
import {bounds,colors,facing} from './place-marks.js';
const near=12;
const n=(v,d=2)=>Number.isFinite(v)?String(+v.toFixed(d)):'?';
const at=(...p)=>p.map(v=>n(v)).join(', ');
const ground=['asfalts','grants','ārpus ceļa','aizsalis dīķis','māls','izšķūrēts ledus'];
const cameras=['aiz auto','vadītāja vieta','no augšas'];
const kinds={tree:'koks',fence:'žogs',hedge:'dzīvžogs',sign:'zīme vai stabiņš',lamp:'laterna vai stabs',rail:'margas'};
const clock=h=>{if(!Number.isFinite(h))return '?';const m=Math.round(h*60)%1440;return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};
/** Distance from a point to the segment a-b. */
function reach(x,z,[a,b],[c,d]){
 const u=c-a,v=d-b,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/Math.max(1e-4,u*u+v*v)));
 return Math.hypot(a+u*t-x,b+v*t-z);
}
function along(x,z,p){let best=Infinity;for(let i=1;i<p.length;i++)best=Math.min(best,reach(x,z,p[i-1],p[i]));return best}
const nearest=(list,count,limit=Infinity)=>list.filter(o=>o.d<=limit).sort((a,b)=>a.d-b.d).slice(0,count);
/** Buildings by the distance to their walls, 0 inside. */
const houses=(x,z)=>town.buildings.map((b,index)=>({b,index,d:inside(x,z,b.p)?0:along(x,z,[...b.p,b.p[0]])}));
const label=b=>[b.name,b.address,b.shop].filter((v,i,all)=>v&&all.indexOf(v)===i).join(' · ');
function around(x,z){
 const list=obstacles.map(o=>({d:reach(x,z,[o.x,o.z],[o.x2,o.z2]),
  text:(kinds[o.kind]||o.kind)+' ('+o.kind+') '+at(o.x,o.z)+(o.x2!==o.x||o.z2!==o.z?' līdz '+at(o.x2,o.z2):'')+', augstums '+n(o.height,1)+' m'+(o.down?', nogāzts':'')}));
 for(const [i,p] of town.fences.entries())list.push({d:along(x,z,p),text:'žoga līnija town.fences['+i+']'});
 for(const [id,p] of town.streetYards.fences)list.push({d:along(x,z,p),text:'žoga līnija town.streetYards.fences, id '+id});
 for(const [a,b,h,r] of town.streetYards.shrubs)list.push({d:Math.hypot(a-x,b-z),text:'krūms (town.streetYards.shrubs) '+at(a,b)+', augstums '+n(h,1)+' m, rādiuss '+n(r,1)+' m'});
 for(const [a,b,c,d,h] of town.lowPlants.rows)list.push({d:reach(x,z,[a,b],[c,d]),text:'stādījumu rinda (town.lowPlants.rows) '+at(a,b)+' līdz '+at(c,d)+', augstums '+n(h,1)+' m'});
 for(const p of parking)if(p.used)list.push({d:Math.hypot(p.x-x,p.z-z),text:'stāvošs auto (src/parking.js) '+at(p.x,p.z)});
 return nearest(list,8,near);
}
function road(x,z){
 const {q,r,type}=surface({x,z}),named=r?.name?q:closest(x,z,true,r=>!!r.name),name=named.s?.r.name||'';
 return {name,d:named.d,type,text:'segums '+ground[type]+(r?'; tuvākais ceļš '+(r.name||'bez nosaukuma')+' ('+[r.k,r.ref,'id '+r.i,'platums '+n(r.w,1)+' m'].filter(Boolean).join(', ')+'), līdz asij '+n(q.d,1)+' m':'')+
  (name&&name!==r?.name?'; tuvākā iela '+name+', '+n(named.d,0)+' m':'')};
}
/** The page address of this very spot, see parsePlace. */
export function placeLink(car,winter,origin=''){
 return String(origin).replace(/[?#].*$/s,'')+(winter?'?ziema':'')+'#skats='+[+car.x.toFixed(2),+car.z.toFixed(2),+wrap(car.dir).toFixed(3)].join(',');
}
/** [x, z, direction] out of the address, or null. Some chats encode the commas. */
export function parsePlace(hash){
 const m=/^#skats=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(String(hash??'').replace(/%2C/gi,','));
 if(!m)return null;
 const [x,z,dir]=m.slice(1).map(Number);
 return validPosition(x,z)&&Number.isFinite(dir)?[x,z,wrap(dir)]:null;
}
const building=house=>'- b.i '+house.b.i+' (town.buildings['+house.index+']), '+(label(house.b)||'bez adreses')+', '+(house.d?n(house.d,1)+' m':'punkts ir ēkas kontūrā')+', centrs '+at(house.b.x,house.b.z)+', '+n(house.b.l,1)+' x '+n(house.b.w,1)+' m';
/** Where on the walls of the building: which side, how far along it and how high. */
function wall({b},{x,y,z}){
 let best=null;
 for(const [i,p] of b.p.entries()){
  const j=(i+1)%b.p.length,q=b.p[j],d=reach(x,z,p,q);
  if(!best||d<best.d){const long=Math.hypot(q[0]-p[0],q[1]-p[1])||1;best={d,i,j,long,far:Math.min(long,Math.max(0,((x-p[0])*(q[0]-p[0])+(z-p[1])*(q[1]-p[1]))/long))}}
 }
 return 'Vieta pie ēkas b.i '+b.i+': mala p['+best.i+'] līdz p['+best.j+'], '+n(best.far)+' m no p['+best.i+'] (mala '+n(best.long)+' m), '+n(best.d)+' m no tās, '+n(y-H(x,z))+' m virs zemes';
}
const percent=v=>Math.round(v*100);
/** One row for each mark: what was said, which file draws it and where, so that the repair can start at once. */
function brief({target,things=[],note,kind},i){
 const all=things.length?things:target?[{what:target.what||'nav zināms',first:target,share:1,stands:target.at?[target.at]:[]}]:[];
 // The ground is behind almost everything, so what stands on it comes first.
 const back=t=>t.what==='debesis'?2:/src\/ground\.js/.test(t.what)?1:0,list=all.filter(t=>t.share>.1&&t.first).sort((a,b)=>back(a)-back(b)||b.share-a.share).slice(0,2);
 return (i+1)+'. '+(note?.trim()?'“'+note.trim()+'”':'(bez piezīmes, '+(kind||'punkts')+')')+' -> '+(list.map(t=>{const [x,,z]=t.stands[0]||[t.first.x,0,t.first.z];return cut(t.what,70)+' pie x '+n(x)+', z '+n(z)}).join('; ')||'debesis');
}
const cut=(text,most=90)=>text.length>most?text.slice(0,most-1)+'…':text;
// A tap or a letter in a note must not search the town again for the marks that are already there.
const kept=new WeakMap();
function told(mark,i){
 const old=kept.get(mark);
 if(old?.main!==!i)kept.set(mark,{main:!i,rows:search(mark,i)});
 return [(i+1)+'. ATZĪME, '+colors[mark.color||0][1]+', '+(mark.kind||'punkts'),...kept.get(mark).rows];
}
/** Everything around the first mark, for the others only what is close. */
function search(mark,i){
 const {target,things=[],path=[],size}=mark,box=mark.points&&bounds(mark.points),main=!i,all=target?houses(target.x,target.z):[],[house]=nearest(all,1,1.5),line=[];
 const rows=[];
 if(box&&main)rows.push('Bildē: no kreisās malas '+percent(box.x)+' līdz '+percent(box.x+box.w)+' %, no augšas '+percent(box.y)+' līdz '+percent(box.y+box.h)+' %');
 if(!target)return [...rows,'Tur ir tikai debesis',''];
 const spot=road(target.x,target.z);
 rows.push('Vidus x, y, z: '+at(target.x,target.y,target.z)+' ('+n(target.y-H(target.x,target.z))+' m virs zemes, '+n(target.distance,1)+' m no kameras)');
 if(size)rows.push('Izmērs skatā vidus attālumā: '+size.map(v=>n(v,1)).join(' x ')+' m (platums x augstums)');
 rows.push('Objekts: '+[target.what||'nav zināms',facing(target.normal)].filter(Boolean).join(', '));
 if(target.at)rows.push('Šis objekts stāv: '+at(...target.at));
 if(things.length>1)rows.push('Kas vēl ir atzīmē:',...things.slice(0,main?5:2).map(t=>'- '+percent(t.share)+' % '+cut(t.what)+(t.first?', piemēram, '+at(t.first.x,t.first.y,t.first.z):'')+(t.stands.length?', stāv '+t.stands.map(p=>at(p[0],p[2])).join(' un '):'')));
 for(const p of path.filter((_,k)=>main||k%2<1))line.push(p?[p.x,p.y,p.z].map(v=>n(v,1)).join(' '):'debesis');
 if(line.length)rows.push((mark.kind==='laukums'?'Apvilktā mala':'Līnija')+' (x y z): '+line.join('; '));
 if(house)rows.push(wall(house,target));
 const close=main?addressed(all).slice(0,4):[],stuff=around(target.x,target.z).slice(0,main?8:3);
 return [...rows,'Ceļš: '+spot.text,'GPS: '+gps(target.x,target.z).map(v=>v.toFixed(6)).join(', '),
  'Tuvākās ēkas:',...nearest(all,main?3:1).map(building),
  ...close.length?['Tuvākās adreses:',...close.map(({b,d})=>'- '+label(b)+', '+n(d,1)+' m')]:[],
  'Šķēršļi un augi '+near+' m apkārt:',...stuff.length?stuff.map(o=>'- '+o.text+', '+n(o.d,1)+' m'):['- nav'],''];
}
function addressed(all){
 const seen=new Set();
 return nearest(all.filter(({b})=>b.address||b.name),40).filter(({b})=>!seen.has(label(b))&&seen.add(label(b)));
}
/** The command that draws the same view again, see tools/scenes.js. */
function again(view,[w,h],winter,hour){
 return 'node tools/shot.mjs tools/scenes.js .work/vieta "'+[winter&&'season=winter','x='+n(view.x),'z='+n(view.z),'head='+n(azimuth(view.x,view.z,view.dir),1),'pitch='+n(view.pitch,3),'up='+n(view.y-H(view.x,view.z)),
  'zoom='+n(.94*h/w/Math.tan(view.fov*Math.PI/360),3),'w='+w,'h='+h,Number.isFinite(hour)&&'hour='+n(hour,1)].filter(Boolean).join('&')+'"';
}
/**
 * `marks` are drawn on the picture, see measure() in place-marks.js, each with a colour and maybe a note.
 * `note` is about all of them.
 */
export function describe({car=own,view=null,marks=[],note='',version='',hour,winter=false,size=[],level='',origin=''}){
 const target=marks.find(m=>m.target)?.target||null;
 const [x,z]=target?[target.x,target.z]:[car.x,car.z],spot=road(x,z),under=target?road(car.x,car.z):spot;
 const all=houses(x,z),[house]=nearest(all,1,1.5),close=addressed(all);
 const known=house&&label(house.b)?house:close[0]?.d<=40?close[0]:null;
 const place=nearest(places.map(p=>({name:p.name,d:Math.hypot(p.x-x,p.z-z)})),1)[0];
 const title=known?known.b.address||known.b.name:spot.name&&spot.d<60?spot.name:place.d<400?'Pie: '+place.name:localityAt(x,z);
 const link=placeLink(car,winter,origin),turn=azimuth(car.x,car.z,car.dir),kmh=Math.abs(car.speed||0)*3.6;
 const look=view||{x:car.x,z:car.z,dir:car.dir},way=target?Math.atan2(target.x-look.x,look.z-target.z):look.dir;
 const season=winter?'ziema':'vasara';
 const lines=[
  target?'Vieta: x '+n(target.x,1)+', z '+n(target.z,1)+' · '+n(target.distance,0)+' m no kameras':'',
  house?'Ēka '+house.b.i:'Segums: '+ground[spot.type]+(spot.name&&spot.name!==title&&spot.d<60?' · '+spot.name:''),
  'Auto: x '+n(car.x,1)+', z '+n(car.z,1)+' · '+n(turn,0)+'° · '+n(kmh,0)+' km/h',
  [version&&'Versija '+version,season,clock(hour)].filter(Boolean).join(' · ')
 ].filter(Boolean);
 // What each mark says under its own close-up.
 const captions=marks.map((m,i)=>(i+1)+' · '+(m.kind||'punkts')+(m.size?' '+m.size.map(v=>n(v,1)).join(' x ')+' m':'')+(m.target?' · x '+n(m.target.x,1)+', z '+n(m.target.z,1):' · debesis'));
 const text=[
  'NFS Priekule: vieta, kas jāizlabo',
  'Piezīme: '+(cut(summary(marks,note),marks.length>1?100:200)||'nav'),
  'Vieta: '+title,
  'Atvērt spēlē: '+link, // near the top: the inbox cuts a text that is too long
  'Koordinātas ir metros: x uz austrumiem, z uz dienvidiem, y uz augšu. Virziens radiānos: 0 ir ziemeļi (-z), pi/2 ir austrumi (+x).',
  ...marks.length?['Bildē ir '+marks.length+(marks.length>1?' atzīmes ar numuriem':' atzīme ar numuru')+'. Zem kopskata ir tuvplāni.']:[],
  ...marks.length?['','KO LABOT (piezīme -> kas to zīmē un kur)',...marks.map(brief)]:[],
  '',
  ...target?[]:['PUNKTS NAV NORĀDĪTS (debesis vai nav pieskarts), tālāk viss ir par auto vietu'],
  ...marks.flatMap(told),
  ...target?[]:told({target:{x:car.x,y:H(car.x,car.z),z:car.z,distance:Math.hypot(look.x-car.x,look.z-car.z)}},0).filter(l=>!/^(1\. ATZĪME|Vidus|Objekts)/.test(l)),
  'AUTO',
  car.kind+', x, z: '+at(car.x,car.z)+', virziens '+n(wrap(car.dir),3)+' rad ('+n(turn,0)+'° pēc kompasa), '+n(kmh,0)+' km/h',
  'Ceļš: '+under.text,
  'GPS: '+gps(car.x,car.z).map(v=>v.toFixed(6)).join(', '),
  '',
  ...view?['KAMERA',(view.inspecting?'apskate apkārt auto':cameras[view.mode]||'?')+', x, y, z: '+at(view.x,view.y,view.z)+', virziens '+n(view.dir,3)+' rad, slīpums '+n(view.pitch,3)+' rad, fov '+n(view.fov,1)+'°',
   ...size.length===2?['Tas pats skats bez auto: '+again(view,size,winter,hour)]:[],''] : [],
  'Spēle: '+[version&&'versija '+version,season,'plkst. '+clock(hour),size.length===2&&'ekrāns '+size.map(v=>n(v,0)).join('x'),level&&'grafika '+level].filter(Boolean).join(', '),
  'Google Street View: '+mapsLink(look.x,look.z,azimuth(look.x,look.z,way))
 ].join('\n');
 return {title,lines,captions,text,link};
}
/** All that was written, in one line. */
export function summary(marks,note=''){
 const said=marks.map((m,i)=>[i+1,String(m.note??'').trim()]).filter(([,t])=>t),own=String(note??'').trim();
 return [own,...said.map(([i,t])=>marks.length>1?i+': '+t:t)].filter(Boolean).join('; ');
}
