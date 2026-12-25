// What a player hands over about a spot that looks wrong: a short caption for the
// picture and a plain text from which a developer finds the place in the code.
// No DOM here, and nothing about the player: no name, room code or browser.
import {town,car as own,closest,inside,places,surface,wrap,H} from './town.js';
import {azimuth,gps,mapsLink} from './compare.js';
import {obstacles} from './impacts.js';
import {parking} from './parking.js';
const LIMIT=6000,near=12;
const n=(v,d=2)=>Number.isFinite(v)?String(+v.toFixed(d)):'?';
const at=(...p)=>p.map(v=>n(v)).join(', ');
const ground=['asfalts','grants','ārpus ceļa','aizsalis dīķis'];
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
 return Math.abs(x)<=LIMIT&&Math.abs(z)<=LIMIT&&Number.isFinite(dir)?[x,z,wrap(dir)]:null;
}
export function describe({car=own,view=null,target=null,note='',version='',hour,winter=false,size=[],level='',origin=''}){
 const [x,z]=target?[target.x,target.z]:[car.x,car.z],spot=road(x,z),under=target?road(car.x,car.z):spot;
 const all=houses(x,z),[house]=nearest(all,1,1.5),seen=new Set();
 const close=nearest(all.filter(({b})=>b.address||b.name),40).filter(({b})=>!seen.has(label(b))&&seen.add(label(b))).slice(0,4);
 const known=house&&label(house.b)?house:close[0]?.d<=40?close[0]:null;
 const place=nearest(places.map(p=>({name:p.name,d:Math.hypot(p.x-x,p.z-z)})),1)[0];
 const title=known?known.b.address||known.b.name:spot.name&&spot.d<60?spot.name:place.d<400?'Pie: '+place.name:'Priekule';
 const link=placeLink(car,winter,origin),turn=azimuth(car.x,car.z,car.dir),kmh=Math.abs(car.speed||0)*3.6;
 const look=view||{x:car.x,z:car.z,dir:car.dir},way=target?Math.atan2(target.x-look.x,look.z-target.z):look.dir;
 const season=winter?'ziema':'vasara',earth=(a,b)=>gps(a,b).map(v=>v.toFixed(6)).join(', ');
 const lines=[
  target?'Vieta: x '+n(target.x,1)+', z '+n(target.z,1)+' · '+n(target.distance,0)+' m no kameras':'',
  house?'Ēka '+house.b.i:'Segums: '+ground[spot.type]+(spot.name&&spot.name!==title&&spot.d<60?' · '+spot.name:''),
  'Auto: x '+n(car.x,1)+', z '+n(car.z,1)+' · '+n(turn,0)+'° · '+n(kmh,0)+' km/h',
  [version&&'Versija '+version,season,clock(hour)].filter(Boolean).join(' · ')
 ].filter(Boolean);
 const building=({b,index,d})=>'- b.i '+b.i+' (town.buildings['+index+']), '+(label(b)||'bez adreses')+', '+(d?n(d,1)+' m':'punkts ir ēkas kontūrā')+', centrs '+at(b.x,b.z)+', '+n(b.l,1)+' x '+n(b.w,1)+' m';
 const things=around(x,z);
 const text=[
  'Priekule pie stūres: vieta, kas jāizlabo',
  'Piezīme: '+(String(note??'').trim()||'nav'),
  'Vieta: '+title,
  'Koordinātas ir metros: x uz austrumiem, z uz dienvidiem, y uz augšu. Virziens radiānos: 0 ir ziemeļi (-z), pi/2 ir austrumi (+x).',
  '',
  target?'NORĀDĪTAIS PUNKTS':'PUNKTS NAV NORĀDĪTS (debesis vai nav pieskarts), tālāk viss ir par auto vietu',
  ...target?['x, y, z: '+at(target.x,target.y,target.z)+' ('+n(target.y-H(x,z))+' m virs zemes, '+n(target.distance,1)+' m no kameras)',
   'Objekts: '+(target.what||'nav zināms')]:[],
  'Ceļš: '+spot.text,
  'GPS: '+earth(x,z),
  'Tuvākās ēkas:',...nearest(all,3).map(building),
  'Tuvākās adreses:',...close.map(({b,d})=>'- '+label(b)+', '+n(d,1)+' m'),
  'Šķēršļi un augi '+near+' m apkārt:',...things.length?things.map(o=>'- '+o.text+', '+n(o.d,1)+' m'):['- nav'],
  '',
  'AUTO',
  car.kind+', x, z: '+at(car.x,car.z)+', virziens '+n(wrap(car.dir),3)+' rad ('+n(turn,0)+'° pēc kompasa), '+n(kmh,0)+' km/h',
  'Ceļš: '+under.text,
  'GPS: '+earth(car.x,car.z),
  '',
  ...view?['KAMERA',(view.inspecting?'apskate apkārt auto':cameras[view.mode]||'?')+', x, y, z: '+at(view.x,view.y,view.z)+', virziens '+n(view.dir,3)+' rad, slīpums '+n(view.pitch,3)+' rad, fov '+n(view.fov,1)+'°',''] : [],
  'Spēle: '+[version&&'versija '+version,season,'plkst. '+clock(hour),size.length===2&&'ekrāns '+size.map(v=>n(v,0)).join('x'),level&&'grafika '+level].filter(Boolean).join(', '),
  'Atvērt spēlē: '+link,
  'Google Street View: '+mapsLink(look.x,look.z,azimuth(look.x,look.z,way))
 ].join('\n');
 return {title,lines,text,link};
}
