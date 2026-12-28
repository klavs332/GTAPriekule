// Trašu zīmētāja (tools/trases.html) karte: ceļi, mazie ceļi, mājas, sacīkšu starti un sprintu un dragu saraksts, kādi tie ir spēlē.
//   node tools/trases_karte.mjs          pārraksta karti zīmētājā
//   node tools/trases_karte.mjs --salidzini   tikai pasaka, cik daudz atpaliek
// Bunkas, Purmsātu, Gramzdas, Paplakas un Vaiņodes ielas ir visas, jo citādi spēle starp punktiem izvēlētos citu ceļu
// nekā zīmētājs. Šo vietu māju, celiņu un startu zīmētājā nav.
import fs from 'node:fs';
import {load,furnish} from './segums.mjs';
console.warn=()=>{};
const file=new URL('./trases.html',import.meta.url);
const G=await load(`export {town,surface} from './town.js';export {plans,raceLanes} from './routes.js';export {localityAt} from './extent.js';
 export {events,ladder,rounds} from './career.js';export {raceSpots} from './race-spots.js';export {kindOf,kinds} from './race-kinds.js';
 export {trackOf} from './drift-tracks.js';export {arenas} from './leader.js';
 export {circuit,launch,firstLap} from './vecpils.js';export {iceLoop,iceWidth} from './gramzda-ice.js';`);
furnish(G);
const {town,surface}=G,cents=p=>p.map(v=>Math.round(v*100)/100),halves=p=>p.map(v=>Math.round(v*2)/2);
/** The village or town a point is in, but not Priekule. Paplaka has no sheet of its own in the game. */
const away=([x,z])=>{const n=G.localityAt(x,z);return n!=='Priekule'?n:x<-2600&&z>-1500&&z<-300?'Paplaka':''};
const wide=r=>r.w>=4.7&&!['track','raceway','airfield'].includes(r.k); // as routes.js picks them
/** Where the wheels feel gravel on these points: for each piece, or 1 when it is all the way. */
const gravel=p=>{const g=p.slice(1).map((b,i)=>+(surface({x:(b[0]+p[i][0])/2,z:(b[1]+p[i][1])/2}).type===1));return g.some(Boolean)?{g:g.every(Boolean)?1:g}:{}};
const roads=[],small=[];
for(const r of town.roads){
 if(r.k==='raceway'||r.k==='airfield')continue;
 const place=away(r.p[r.p.length>>1]),name=r.name||'';
 if(!wide(r)){if(r.w>=2.4&&!place)small.push({w:Math.round(r.w*10)/10,d:+!!r.dirt,p:r.p.map(halves)});continue}
 roads.push({n:place&&/ iela$/.test(name)?name+', '+place:name,w:r.w,one:+!!r.one,...r.dirt?{d:1}:{},...gravel(r.p),p:r.p.map(cents)});
}
const houses=town.buildings.filter(b=>b.p&&!away([b.x,b.z])).map(b=>b.p.map(p=>p.map(Math.round)));
// The lanes a race may take: `lanes` in a plan of routes.js. The yard of the old station is not among the roads, so it is drawn too.
const lanes=G.raceLanes().map(({p,w,on})=>({w:Math.round(w*10)/10,...gravel(p),...on?{on:1}:{},p:p.map(cents)})),drawn=new Set(town.roads.map(r=>r.p));
for(const {p,w,on} of G.raceLanes())if(!on&&!drawn.has(p))small.push({w,d:0,p:p.map(halves)});
const GEO={roads,small,lanes,houses};

const page=fs.readFileSync(file,'utf8'),known=new Function(page.match(/^const SIGN=[\s\S]*?^return \{kinds,drawSign\}\}\)\(\);/m)[0]+';return SIGN.kinds')();
const round=v=>Math.round(v*10)/10,at=({x,z,dir})=>[round(x),round(z),Math.round(dir*1000)/1000],starts=[];
for(const b of G.ladder)if(!b.town)for(const e of G.rounds(b)){
 const k=G.kindOf(e),t=e.type==='drifts'&&G.trackOf(e.id),q=t?t.grid()[0]:(G.arenas[e.id]||G.routes[e.id])?.start;
 if(q&&!away([q.x,q.z])&&known[k])starts.push({n:b.name+' · '+(e.course||G.arenas[e.id]?.name||(t?t.name:G.routes[e.id]?.name)||G.kinds[k].name),k,b:1,...e.night?{g:1}:{},p:at(q)});
}
for(const s of G.raceSpots())if(known[s.kind]&&!away([s.x,s.z]))starts.push({n:s.event.name,k:s.kind,...s.night?{g:1}:{},p:at(s)});

// The sprints and drags of the game, to begin a drawing from.
const EXTRA=new Function(page.match(/^const EXTRA=.*$/m)[0]+';return EXTRA')(),listOf=kind=>{
 const names=new Map;for(const b of G.ladder)if(!b.town)for(const e of G.rounds(b))names.set(e.id,b.name+' · ');for(const e of G.events)if(!e.boss)names.set(e.id,'');
 return [...names].flatMap(([id,who])=>{const e=G.events.find(q=>q.id===id)||G.ladder.flatMap(G.rounds).find(q=>q.id===id),r=G.plans.find(q=>q.id===(e.route||id));
  return !r||G.kindOf(e)!==kind||r.laps||r.via.some(away)?[]:[{name:who+(who||r.name===e.name?r.name:e.name+' · '+r.name),via:r.via,skip:r.skip||0,len:r.length||0,...r.gates&&{gates:r.gates},night:!!(r.night||e.night)}]})};
EXTRA.plans.aplis=listOf('sprints');EXTRA.plans.drags=listOf('drags'); // the page takes its sprints from under the name `aplis`
// The closed tracks besides Līgo: `grid` is the lane of the start where it has its own, `first` the metres of the first lap.
const meters=p=>p.slice(1).reduce((t,q,i)=>t+Math.hypot(q[0]-p[i][0],q[1]-p[i][1]),0),flat=p=>p.map(cents);
EXTRA.vecpils={main:flat(G.circuit.p),grid:flat(G.launch.p),w:G.circuit.w,gw:G.launch.w,first:meters(G.firstLap)};
EXTRA.gramzda={main:flat(G.iceLoop),grid:[],w:G.iceWidth,first:meters(G.iceLoop)};

const put=(text,name,value)=>{const from=text.indexOf('\nconst '+name+'=')+1,to=text.indexOf('\n',from);if(!from)throw Error('Zīmētājā nav '+name);return text.slice(0,from)+'const '+name+'='+JSON.stringify(value)+';'+text.slice(to)};
const fresh=put(put(put(page,'GEO',GEO),'STARTS',starts),'EXTRA',EXTRA),long=l=>l.reduce((s,r)=>s+r.p.slice(1).reduce((t,q,i)=>t+Math.hypot(q[0]-r.p[i][0],q[1]-r.p[i][1]),0),0)/1000;
const old=new Function(page.match(/^const GEO=.*$/m)[0]+';return GEO')();
console.log(`Zīmētājā bija ${long(old.roads).toFixed(1)} km ceļu un ${old.houses.length} mājas, spēlē ir ${long(roads).toFixed(1)} km un ${houses.length}. Starti: ${starts.length}. Fails ${Math.round(fresh.length/1024)} kB.`);
if(fresh===page)console.log('Karte jau ir jaunākā.');
else if(!process.argv.includes('--salidzini')){fs.writeFileSync(file,fresh);console.log('Karte atjaunota.')}
process.exit();
