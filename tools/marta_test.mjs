// Tests of the calls and voice messages of Marta: when they come, whether they are true, and the recordings.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const root=new URL('../',import.meta.url),file=name=>fs.readFileSync(new URL(name,root),'utf8');
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('src/',root)),contents:`
 export * from './marta.js';export {shops} from './places.js';export {REWARD} from './caps.js';export {parts,remap,tyres} from './tuning.js';
 export {career,events,ladder,rounds,lots,ROOM,DRIFT} from './career.js'`},bundle:true,write:false,logLevel:'silent',format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const T=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const {messages,inbox,WAIT}=T,said=id=>messages.find(m=>m.id===id).text;
const beginner={won:0,ready:false,beaten:0,cars:1,tuned:false,fuel:1,shape:1,heat:0,winter:false,free:true};
/** Drives for so many seconds: which messages came, each of them answered at once. */
function drive(box,seconds,now={}){
 const came=[];for(let i=0;i<seconds*10;i++){const m=box.step(.1,{...beginner,...now});if(m){came.push(m.id);box.arrive(true)}}return came;
}

test('A beginner is told everything once, and first how to earn money',()=>{
 const box=inbox();assert.deepEqual(drive(box,WAIT.first-1),[]);assert.deepEqual(drive(box,2),['nauda']);
 assert.deepEqual(drive(box,WAIT.next-3),[]);
 const rest=drive(box,3600);assert.deepEqual(rest,messages.filter(m=>!m.only&&m.id!=='nauda').map(m=>m.id));
 assert.deepEqual(drive(box,60,{winter:true}),['ziema'],'winter only in winter');assert.deepEqual(drive(box,3600,{winter:true}),[]);
});
test('What the moment asks for comes before the others',()=>{
 for(const [id,now] of [['degviela',{fuel:.2}],['remonts',{shape:.5}],['policija',{heat:45}],['bosi',{ready:true}],['ziema',{winter:true}]]){
  const box=inbox();assert.deepEqual(drive(box,WAIT.first+1,now),['nauda']);assert.deepEqual(drive(box,WAIT.apt-3,now),[]);assert.deepEqual(drive(box,4,now),[id]);
 }
});
test('Nobody is told what he has found out himself',()=>{
 const came=drive(inbox(),3600,{won:3,tuned:true,cars:2,beaten:1});for(const id of ['nauda','uzlabot','pirkt','bosi'])assert.ok(!came.includes(id),id);
});
test('She is silent while anything else goes on, and calls again when it cut her off',()=>{
 const box=inbox();assert.deepEqual(drive(box,600,{free:false}),[]);
 let m=null;while(!m)m=box.step(.1,beginner);assert.equal(box.step(500,beginner),null,'one at a time');
 box.later();assert.deepEqual(box.sent,[]);assert.deepEqual(drive(box,WAIT.apt-1),[]);assert.deepEqual(drive(box,2),['nauda']);
});
test('What was missed waits in the list, also after a reload, and she can be switched off',()=>{
 let kept=null;const box=inbox(null,t=>{kept=t});assert.ok(box.fresh);
 while(!box.step(.1,beginner));box.arrive(false);assert.deepEqual(box.unheard,['nauda']);
 const again=inbox(kept,t=>{kept=t});assert.ok(!again.fresh);assert.deepEqual([again.sent,again.unheard],[['nauda'],['nauda']]);
 again.heard('nauda');again.heard('garazas');assert.deepEqual(inbox(kept).unheard,[]);assert.ok(!drive(inbox(kept),3600).includes('garazas'),'heard in the list before');
 assert.equal(again.switch(),false);assert.deepEqual(drive(inbox(kept),3600),[]);
 for(const bad of ['','{','[]','{"sent":7,"unheard":["x"]}','null'])assert.deepEqual([inbox(bad).sent,inbox(bad).unheard],[[],[]],bad);
 const old=inbox();old.settle();assert.deepEqual(drive(old,3600,{winter:true}),[]);assert.deepEqual(old.unheard,[]);
});
test('What she says is so',()=>{
 const career=T.career(),shop=id=>T.shops.find(s=>s.id===id);
 assert.match(said('nauda'),/simt piecdesmit eiro/);assert.equal(T.REWARD,150);for(const e of T.events)assert.ok(e.prize>e.again&&(e.boss||e.lost>0),e.id);
 assert.match(said('uzlabot'),/četrsimt piecdesmit/);assert.equal(T.remap.price,450);assert.ok(Math.min(T.parts.turbo.price,T.parts.sprauslas.price)>450);
 assert.match(said('pirkt'),/trīs auto plači.*Pie Kvantas/);assert.equal(T.lots.length,3);assert.equal(shop(T.lots[0].id).short,'Pie Kvantas');assert.equal(T.lots[0].boss,'arvids');assert.ok(!career.lotOpen(T.lots[0]));
 for(const e of T.ladder)assert.equal(T.rounds(e).length,['ligo','gatis','klavs'].includes(e.id)?3:2); // twice, she says; E.Z, Gatis and Klāvs have a third one since that was recorded
 assert.match(said('garazas'),/četriem auto.*tūkstoš/);assert.equal(career.state.boxes.length,4);assert.equal(T.ROOM.first,1000);
 assert.match(said('ziema'),/simt piecdesmit eiro dienā/);assert.equal(T.DRIFT.day,150);assert.ok(T.tyres.radzes.snow);
 const salt=T.career(),dry=T.career(),was=dry.car('golf3t').rusa;salt.corrode('golf3t',1000,true);dry.corrode('golf3t',1000,false);assert.ok(Math.abs((salt.car('golf3t').rusa-was)/(dry.car('golf3t').rusa-was)-3)<1e-6,'three times');
 for(const m of messages)for(const id of m.go||[])assert.ok(shop(id),m.id+' leads to '+id);
});
test('Every message has its recording, 48 kb/s mono and as long as its text',()=>{
 const code=file('src/marta-voices.js'),folder=new URL('src/marta-voices/',root);
 assert.deepEqual(fs.readdirSync(folder).sort(),messages.map(m=>m.id+'.mp3').sort());
 for(const m of messages){
  assert.ok(code.includes('./marta-voices/'+m.id+'.mp3'),m.id);
  const b=fs.readFileSync(new URL(m.id+'.mp3',folder)),pace=m.text.length/(b.length/6000);
  // Every frame of the first second: MPEG layer 3, 48 kb/s, one channel.
  for(let i=0,n=0;n<20;n++){assert.ok(b[i]===255&&(b[i+1]&0xe6)===0xe2,m.id+' '+n);const first=(b[i+1]>>3&3)===3,rate=[44100,48000,32000][b[i+2]>>2&3]/(first?1:2);assert.equal(b[i+2]>>4,first?3:6,m.id);assert.equal(b[i+3]>>6,3,m.id);i+=Math.floor((first?144:72)*48000/rate)+(b[i+2]>>1&1)}
  assert.ok(pace>6&&pace<25,m.id+' '+pace.toFixed(1)+' letters a second');
 }
});

test('Silent calls on a phone keep all words in order, two lines at a time',()=>{
 for(const {text} of messages){
  const show=T.subtitles(text,line=>line.length<=32),pages=new Set();
  for(let i=0;i<=1000;i++)pages.add(show(i/1000));
  for(const page of pages){
   const lines=page.split('\n');assert.ok(lines.length<=2);
   assert.ok(lines.every(line=>line.length<=32));
  }
  assert.equal([...pages].join(' ').replaceAll('\n',' '),text);
  assert.equal(show(2),show(1));
 }
});
