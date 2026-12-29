// Tests of the guide a new game shows: the order of its steps, what Marta waits for, whether it is true, and her recordings.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const root=new URL('../',import.meta.url),file=name=>fs.readFileSync(new URL(name,root),'utf8');
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('src/',root)),contents:`
 export * from './tour.js';export {drop} from './story.js';export {shops,row} from './places.js';export {places,car,spawn,town} from './town.js';export {labels} from './gamepad.js';export {actions} from './key-binds.js';export {padActions} from './pad-binds.js';
 export {missions} from './missions.js';export {fits} from './tuning.js';export {career,events,ladder,rounds,lots,FAVOUR} from './career.js'`},bundle:true,write:false,logLevel:'silent',format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const T=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const {steps,tips,lines,tour}=T,index=id=>steps.findIndex(s=>s.id===id),long=()=>2;
const gaisma={x:T.drop.x,z:T.drop.z};T.spawn(T.places[0]);const gates={x:T.car.x,z:T.car.z};
/** A guide with a player: `now` is what the game tells it, `said` the lines begun so far. */
function begin(from,where=gaisma){
 const t=tour(long,from),said=[],now={speed:0,panel:'',view:0,busy:false,...where};
 return {t,now,said,get id(){return t.now?.id},
  wait(seconds=.1){for(let left=seconds;left>1e-6;left-=.1)if(t.step(.1,now))said.push(t.line[0])},
  /** What the step asks for. */
  obey(){
   const s=t.now;
   if(s.until==='fast')now.speed=9;else if(s.until==='still')now.speed=0;else if(s.until==='camera')now.view++;
   else if(s.until==='open'){now.panel=s.panel;now.shop=s.go?.[0]||''}else if(s.until==='close')now.panel='';
  }};
}
const forward=p=>{if(['open','close'].includes(p.t.now.until)){p.obey();p.wait()}else if(p.t.now.until){p.obey();p.wait(2.1)}else p.wait(2.1)};
/** Straight to the step `id`, whose line has begun. The panel it belongs to is open. */
function reach(id){
 const p=begin(0);p.wait();
 for(let n=0;p.id!==id;n++){assert.ok(n<99,id);forward(p)}
 return p;
}

test('The code of the guide has nothing the compiler warns about',()=>{
 assert.deepEqual(out.warnings.filter(w=>w.location?.file.includes('tour')).map(w=>w.text+' '+w.location.line),[]);
});
test('Every step comes once and in order when the player does what is asked',()=>{
 const p=begin(0);assert.equal(p.t.now,steps[0]);p.wait();
 for(let n=0;!p.t.over;n++){assert.ok(n<99,p.id);assert.equal(p.t.now,steps[p.t.at]);forward(p)}
 assert.deepEqual(p.said,steps.map(s=>s.id+(s.go?'gatis':'')));
 assert.equal(p.t.now,null);assert.equal(p.t.step(1,p.now),false,'silent afterwards');
});
test('Nothing goes on by itself where something has to be done',()=>{
 for(const s of steps){
  const p=reach(s.id);if(s.until==='fast')p.now.speed=8;if(s.until==='still')p.now.speed=1;
  p.wait(1);assert.equal(p.id,s.id,'the line is heard to its end');p.wait(60);
  if(s.until){assert.equal(p.id,s.id);assert.equal(p.said.at(-1),p.t.line[0]);p.obey();p.wait();assert.notEqual(p.id,s.id)}
  else assert.notEqual(p.id,s.id);
 }
});
test('Whoever closes a panel early goes on after everything that is told in it',()=>{
 for(const s of steps.filter(s=>s.inside)){
  const p=reach(s.id),after=steps.find((x,i)=>i>index(s.id)&&x.inside!==s.inside);
  p.now.panel='';p.wait();assert.equal(p.id,after.id,s.id);assert.equal(p.said.at(-1),p.t.line[0]);assert.ok(!p.t.quiet);
 }
});
test('Another panel or something busy makes her silent, and then she says it again',()=>{
 for(const s of steps)for(const how of ['panel','busy']){
  const p=reach(s.id),own=p.now.panel,n=p.said.length;p.wait(1);
  if(how==='panel')p.now.panel='menu';else p.now.busy=true;
  p.wait(60);assert.ok(p.t.quiet,s.id+how);assert.equal(p.id,s.id);assert.equal(p.said.length,n);
  p.now.panel=own;p.now.busy=false;p.wait();assert.ok(!p.t.quiet);assert.equal(p.said.length,n+1);assert.equal(p.said.at(-1),p.t.line[0]);
  p.wait(1);assert.equal(p.id,s.id,'from the beginning of the line');
 }
});
test('Who already does what she asks for still hears the whole line',()=>{
 for(const id of ['gas','brake','camera']){const p=reach(id);p.obey();p.wait(1.5);assert.equal(p.id,id);p.wait(.7);assert.notEqual(p.id,id)}
 const p=reach('gas');p.now.speed=9;p.wait(.5);p.now.speed=3;p.wait(2);assert.equal(p.id,'brake','30 km/h once are enough');
});
test('Only the workshops she leads to count, and the goal stays the same on the way',()=>{
 const p=reach('go');Object.assign(p.now,{panel:'shop',shop:'degviela'});p.wait(5);assert.ok(p.id==='go'&&p.t.quiet);
 Object.assign(p.now,{panel:'',...gates});p.wait();assert.equal(p.t.shop,'gatis');
 Object.assign(p.now,{panel:'shop',shop:'turbo'});p.wait();assert.equal(p.id,'shop');
});
test('A panel looked into while something else goes on does not use up what is told in it',()=>{
 for(const id of ['map','career']){
  const p=reach(id);Object.assign(p.now,{panel:id,busy:true});p.wait(3);p.now.panel='';p.wait();p.now.busy=false;p.wait();assert.equal(p.id,id);
 }
});
test('A race started out of the career goes undisturbed, and she goes on after it',()=>{
 const p=reach('races'),n=p.said.length;p.now.panel='intro';p.wait(5);Object.assign(p.now,{panel:'',busy:true});p.wait(90);assert.ok(p.id==='races'&&p.t.quiet);
 p.now.panel='results';p.now.busy=false;p.wait(5);assert.equal(p.said.length,n);p.now.panel='';p.wait();assert.equal(p.id,'go');
});
test('A game continues where it stopped, at a step that opens its panel',()=>{
 for(const [i,s] of steps.entries()){
  const p=begin(i);p.wait();assert.ok(!p.t.quiet);
  if(!s.inside)assert.equal(p.id,s.id);
  else assert.ok(p.t.now.until==='open'&&p.t.now.panel===s.inside&&p.t.at<i,s.id);
  assert.equal(begin(String(i)).t.at,p.t.at,'as text out of the storage');
 }
 for(const bad of [undefined,null,'',NaN,'ja','abc',-1,-99,{},[]])assert.equal(begin(bad).t.at,0,String(bad));
 for(const far of [steps.length,1e9,'500',Infinity])assert.ok(begin(far).t.now,String(far));
});
test('She leads to the nearer of the two workshops',()=>{
 for(const [where,shop] of [[gaisma,'gatis'],[gates,'turbo']]){
  const p=begin(index('go'),where);p.wait();assert.equal(p.t.shop,shop);assert.deepEqual(p.t.line,['go'+shop,steps[index('go')].text[shop]]);
 }
 assert.equal(begin(0).t.shop,'');
});
test('The button "Tālāk" works at every step and gets to the end',()=>{
 const p=begin(0);for(let n=0;!p.t.over;n++){assert.ok(n<=steps.length);p.wait();p.t.next()}
 assert.ok(p.said.includes('end'));p.t.next();assert.ok(p.t.over);
 for(const s of steps){const q=reach(s.id),at=q.t.at;q.t.next();assert.ok(q.t.over||q.t.at===at+1,s.id)}
});
test('What lights up, the pins, the panels and the keys are all in the game',()=>{
 const html=file('src/index.html'),pad=T.labels();
 for(const s of steps){
  if(s.light)assert.ok(html.includes('id="'+s.light+'"'),s.light);
  for(const p of s.pins||[])assert.ok(T.shops.includes(p),s.id);
  for(const id of s.go||[])assert.ok(T.shops.some(p=>p.id===id)&&s.text[id],id);
  for(const name of [s.panel,s.inside])if(name)assert.ok(html.includes('id="'+name+'"'),name);
 }
 assert.ok(T.fits('golf3','turbo'),'the first car has something to buy there');
 for(const s of [...Object.values(tips),...steps])for(const [what,key,button] of s.keys||[]){
  for(const k of key.split(' '))if(k)assert.ok(T.actions.some(a=>a.keys[0]==='Key'+k),what+' '+k);
  assert.ok(!button||button==='b'||button in pad&&T.padActions.some(a=>a.keys[0]===button),what+' '+button);
  // In an open panel the cross moves the mark. Only B closes any of them, and View the map.
  if(s.until==='close')assert.ok(button==='b'||button==='view'&&s.panel==='map',s.id+' is closed with '+button);
 }
});
test('What she promises is so',()=>{
 const said=id=>steps[index(id)].text,at=id=>T.shops.find(s=>s.id===id);
 assert.match(said('garages'),/četriem auto/);assert.equal(T.row.count,4);
 const bread=T.events.find(e=>!e.boss);assert.match(said('races'),/divsimt piecdesmit/);assert.equal(bread.by,'arvids');assert.equal(bread.after,0);assert.equal(bread.prize,250);
 const c=T.career(),had=c.state.money;c.finish(bread.id,true,99);assert.equal(c.state.money,had+250);
 assert.match(said('bosses'),/Desmit bosi.*divreiz.*nauda/);const ten=T.ladder.filter(e=>!e.town);assert.equal(ten.length,10);
 for(const e of ten){assert.equal(T.rounds(e).length,['ligo','gatis','klavs'].includes(e.id)?3:2);assert.deepEqual([!!e.wins,T.lots.some(l=>l.boss===e.id)],{gatis:[true,true],eriks:[false,false],ligo:[false,false],klavs:[false,false],arvids:[false,true],eduards:[false,true]}[e.id]||[true,false],e.id)}
 assert.match(said('lots'),/trīs/);assert.equal(T.lots.length,3);assert.deepEqual(steps[index('lots')].pins.map(p=>p.id),T.lots.map(l=>l.id));
 assert.ok(T.missions.some(m=>m.name==='Piegāde Veltai')&&T.FAVOUR.first[1]>0);
 // North is up on the map, where z is smaller. The middle of the town is around the house of culture.
 const middle=T.places.find(p=>p.name==='Kultūras nams').z;assert.ok(at('degviela').z>middle+500&&at('gatis').z<middle-300);
 const paint=at('krasotava'),turbo=at('turbo'),garage=T.town.buildings.find(b=>b.i===659613513);
 assert.ok(Math.hypot(paint.x-at('garazas').x,paint.z-at('garazas').z)<60);
 assert.deepEqual(steps[index('turbo')].pins.map(p=>p.id),['turbo','krasotava']);
 assert.equal(turbo.name,'H.G. · Svilpe');assert.equal(turbo.short,'H.G.');assert.ok(Math.hypot(garage.x-turbo.x,garage.z-turbo.z)<40,'Dambja iela 4');
});

/** An MP3 frame by frame: its seconds, and what is not 48 kb/s mono. */
function listen(b){
 let i=0,seconds=0;const odd=new Set();
 if(b.toString('latin1',0,3)==='ID3')i=10+(b[6]<<21|b[7]<<14|b[8]<<7|b[9]);
 while(i+4<=b.length){
  if(b[i]!==255||(b[i+1]&0xe6)!==0xe2){odd.add('no frame at '+i);break}
  const kind=b[i+1]>>3&3,first=kind===3,rate=[44100,48000,32000][b[i+2]>>2&3]/({3:1,2:2,0:4})[kind];
  const kb=(first?[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160])[b[i+2]>>4];
  if(!kb||!rate){odd.add('bad frame at '+i);break}
  if(kb!==48)odd.add(kb+' kb/s');if(b[i+3]>>6!==3)odd.add('stereo');
  seconds+=(first?1152:576)/rate;i+=Math.floor((first?144:72)*kb*1000/rate)+(b[i+2]>>1&1);
 }
 return {seconds,odd:[...odd]};
}
test('Every line has a name of its own and a recording, and there is none too many',()=>{
 assert.equal(new Set(lines.map(l=>l[0])).size,lines.length);
 const want=lines.map(([id])=>id+'.mp3').sort();assert.deepEqual(fs.readdirSync(new URL('src/tour-voices',root)).sort(),want);
 for(const f of want)assert.ok(fs.statSync(new URL('src/tour-voices/'+f,root)).size>5000,f);
});
test('The game brings every recording along',()=>{
 const code=file('src/tour-voices.js');for(const [id] of lines)assert.ok(code.includes('./tour-voices/'+id+'.mp3'),id);
});
test('The recordings are 48 kb/s mono, so that their bytes tell the seconds',()=>{
 const folder=new URL('src/tour-voices/',root),text=Object.fromEntries(lines);
 for(const f of fs.readdirSync(folder)){
  const b=fs.readFileSync(new URL(f,folder)),{seconds,odd}=listen(b),pace=(text[f.slice(0,-4)]?.length||0)/seconds;
  assert.deepEqual(odd,[],f);assert.ok(Math.abs(b.length/6000-seconds)<.15,f+' '+seconds);
  assert.ok(pace>6&&pace<25,f+' has '+pace.toFixed(1)+' letters a second: cut short, or not this line');
 }
});
