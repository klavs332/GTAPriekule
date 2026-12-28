import {createHash} from 'node:crypto';
// Tests of the accounts: several browsers against a real server. Nothing a player has driven may get lost on the way.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {after,test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {ACCOUNT,accounts,createServer} from '../server/server.mjs';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`export * from './account.js';export {saves} from './saves.js'`},bundle:true,write:false,format:'esm',platform:'node'});
const {account,travels,saves}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'konti-')),game=path.join(dir,'game.html');fs.writeFileSync(game,'<title>Priekule</title>');
const memory=(o={})=>Object.assign(Object.create({getItem(k){return Object.hasOwn(this,k)?this[k]:null},setItem(k,v){this[k]=String(v)},removeItem(k){delete this[k]}}),o);
after(()=>fs.rmSync(dir,{recursive:true,force:true}));
let folders=0;const folder=()=>path.join(dir,'d'+folders++);
/** A browser: `open` loads the page anew, as the game does. Its own address, so that the limits do not mix. */
function browser(konti,name,start={}){
 const b={storage:memory(start),online:true,said:[],reloads:0,after:null};
 b.open=()=>{
  const store=b.store=saves(b.storage);b.closed=false;
  b.konts=account({storage:b.storage,close(){b.closed=true;store.close()},flush(){},reload(){b.reloads++},changed(){},say:s=>b.said.push(s),available:false,
   ask:async m=>{if(!b.online)return {status:0};const [status,body]=await konti.ask(JSON.parse(JSON.stringify(m)),name);if(b.after){const f=b.after;b.after=null;f();return {status:0}}return {...body,status}}});
  return b;
 };
 b.money=()=>b.storage['priekule.karjera'];b.drive=v=>b.store.save('karjera',v);
 return b.open();
}
const MAIL='Janis@Epasts.lv',PASS='parole123';

test('What travels: the progress of all three games, not the settings or the ghosts',()=>{
 for(const k of ['karjera','s2.karjera','s3.ligo.main.auto','vieta','name','speletajs'])assert.ok(travels(k),k);
 for(const k of ['konts','viesis','mute','sture','spoks.arvids.t5','s2.spoks.a.b','spoks','versija','s4.karjera'])assert.ok(!travels(k),k);
});
test('A guest makes an account, goes on elsewhere, and both guests stay as they were',async()=>{
 const k=accounts(folder()),a=browser(k,'a',{'priekule.karjera':'A','priekule.mute':'yes','priekule.spoks.x.bmw':'ghost'});
 assert.equal(await a.konts.enter(true,MAIL,PASS),'');assert.equal(a.money(),'A');
 a.drive('A2');assert.equal(await a.konts.push(),true);
 const b=browser(k,'b',{'priekule.karjera':'B','priekule.s2.karjera':'B2','priekule.spoks.y.golf':'mine','priekule.mute':'no'});
 assert.match(await b.konts.enter(false,MAIL,'cita parole'),/Nepareizs/);assert.equal(b.money(),'B');
 assert.equal(await b.konts.enter(false,' janis@epasts.LV ',PASS),'');
 b.drive('late');assert.equal(b.money(),'A2','the page that closes cannot write over it');assert.equal(b.reloads,1);
 assert.equal(b.storage['priekule.s2.karjera'],undefined);assert.equal(b.storage['priekule.spoks.y.golf'],undefined);assert.equal(b.storage['priekule.mute'],'no');
 b.open();b.drive('A3');assert.equal(await b.konts.leave(),true);
 assert.deepEqual([b.money(),b.storage['priekule.s2.karjera'],b.storage['priekule.spoks.y.golf'],b.storage['priekule.konts'],b.storage['priekule.viesis']],['B','B2','mine',undefined,undefined]);
 // The first one had nothing new, so it simply takes what came after.
 a.open();await a.konts.check();assert.equal(a.money(),'A3');assert.equal(a.reloads,1);a.open();await a.konts.check();assert.equal(a.reloads,1,'only once');
 assert.equal(await a.konts.leave(),true);assert.equal(a.money(),'A','as when the account was made');
});
test('Two devices with new progress: nothing is overwritten until the player has chosen',async()=>{
 for(const mine of [true,false]){
  const k=accounts(folder()),a=browser(k,'a',{'priekule.karjera':'0'}),b=browser(k,'b');
  await a.konts.enter(true,MAIL,PASS);await b.konts.enter(false,MAIL,PASS);b.open();
  b.drive('B');assert.equal(await b.konts.push(),true);
  a.drive('A');assert.equal(await a.konts.push(),false);assert.ok(a.konts.conflict);assert.equal(a.money(),'A');assert.equal(a.said.length,1);
  a.drive('A+');assert.equal(await a.konts.push(),false);assert.equal(await a.konts.leave(),false);
  assert.equal(await a.konts.choose(mine),true);assert.equal(a.money(),mine?'A+':'B');
  b.open();await b.konts.check();assert.equal(b.money(),mine?'A+':'B');
 }
});
test('Without a connection the game goes on, and answers that got lost make no trouble',async()=>{
 const k=accounts(folder()),a=browser(k,'a',{'priekule.karjera':'0'});await a.konts.enter(true,MAIL,PASS);
 a.online=false;for(let i=0;i<40;i++){a.drive('offline'+i);assert.equal(await a.konts.push(),false)}
 assert.equal(await a.konts.leave(),false,'he is told first');a.online=true;
 assert.equal(await a.konts.push(),true);
 // The server has saved, but the page was gone before it answered.
 a.drive('last');a.after=()=>{};assert.equal(await a.konts.push(),false);
 a.open();await a.konts.check();assert.equal(a.konts.conflict,null);a.drive('next');assert.equal(await a.konts.push(),true);
 // The same, and then another device goes on from there.
 a.drive('last2');a.after=()=>{};await a.konts.push();
 const b=browser(k,'b');await b.konts.enter(false,MAIL,PASS);b.open();assert.equal(b.money(),'last2');b.drive('B');assert.equal(await b.konts.push(),true);
 a.open();await a.konts.check();assert.equal(a.konts.conflict,null);assert.equal(a.money(),'B');
});
test('Two tabs share one account, and the old tab cannot write into another career',async()=>{
 const k=accounts(folder()),a=browser(k,'a',{'priekule.karjera':'guest'}),tab=browser(k,'a');tab.storage=a.storage;tab.open();
 await a.konts.enter(true,MAIL,PASS);await tab.konts.push();await tab.konts.check();assert.equal(tab.closed,false,'a guest asks nothing');
 tab.open();a.drive('1');await a.konts.push();tab.drive('2');assert.equal(await tab.konts.push(),true);a.drive('3');assert.equal(await a.konts.push(),true);
 await a.konts.leave();assert.equal(await tab.konts.push(),false);assert.ok(tab.closed);tab.drive('stale');assert.equal(a.money(),'guest');
});
test('A signed-out device asks for the password and keeps what was driven',async()=>{
 const k=accounts(folder()),a=browser(k,'a',{'priekule.karjera':'0'});await a.konts.enter(true,MAIL,PASS);
 for(let i=0;i<ACCOUNT.devices;i++)await browser(k,'x'+i).konts.enter(false,MAIL,PASS);
 a.drive('more');assert.equal(await a.konts.push(),false);assert.ok(a.konts.expired);
 assert.match(await a.konts.enter(false,'cits@epasts.lv',PASS),/izej/);
 assert.equal(await a.konts.enter(false,MAIL,PASS),'');assert.equal(a.konts.expired,false);
 const b=browser(k,'b');await b.konts.enter(false,MAIL,PASS);assert.equal(b.money(),'more');
});
test('A browser that is full changes nothing',async()=>{
 const k=accounts(folder());await browser(k,'a',{'priekule.karjera':'big'}).konts.enter(true,MAIL,PASS);
 const b=browser(k,'b',{'priekule.karjera':'B'}),set=b.storage.setItem;
 for(const bad of ['priekule.viesis','priekule.karjera','priekule.konts']){
  Object.getPrototypeOf(b.storage).setItem=function(key,v){if(key===bad&&(bad!=='priekule.karjera'||v==='big'))throw Error('full');set.call(this,key,v)};
  assert.match(await b.konts.enter(false,MAIL,PASS),/neļauj/,bad);
  assert.equal(b.money(),'B',bad);assert.equal(b.konts.email,'');assert.equal(b.storage['priekule.konts'],undefined);assert.equal(b.storage['priekule.viesis'],undefined);assert.equal(b.closed,false);
 }
});
test('The server keeps accounts over a restart, without passwords or addresses in the file, and refuses the rest',async()=>{
 const data=folder(),s=createServer({game,data});await new Promise(r=>s.listen(0,'127.0.0.1',r));const at='http://127.0.0.1:'+s.address().port;
 const ask=async(m,origin=at)=>{const r=await fetch(at+'/api/konts',{method:'POST',headers:{origin},body:typeof m==='string'?m:JSON.stringify(m)});return [r.status,await r.json()]};
 const mark='aaaaaaaaaaaaaaaa',up={do:'jauns',email:MAIL,password:PASS,mark,data:{karjera:'ā'}};
 try{
  const [ok,{token}]=await ask(up);assert.equal(ok,200);assert.equal((await ask(up))[0],409);
  for(const m of ['{',{...up,email:'x'},{...up,email:'c@d.lv',password:'short'},{...up,email:'c@d.lv',data:{a:1}},{do:'glabat',token,mark,bases:null,data:{}}])assert.equal((await ask(m))[0],400);
  assert.equal((await ask(up,'http://cits.lv'))[0],403);assert.equal((await ask('x'.repeat(ACCOUNT.size+1)))[0],413);assert.equal((await fetch(at+'/api/konts')).status,405);
  for(const t of ['',null,'../../x',token.slice(0,-1)+(token.endsWith('0')?'1':'0')])assert.equal((await ask({do:'lasit',token:t}))[0],401);
  const again=accounts(data);assert.deepEqual((await again.ask({do:'lasit',token},'z'))[1].data,{karjera:'ā'});
  const text=fs.readdirSync(data+'/konti').map(f=>f+fs.readFileSync(data+'/konti/'+f,'utf8')).join();
  for(const secret of [PASS,'janis','epasts',token.split('.')[1]])assert.ok(!text.toLowerCase().includes(secret),secret);
  await ask({do:'iziet',token});assert.equal((await ask({do:'lasit',token}))[0],401);
  let last=0;for(let i=0;i<ACCOUNT.tries+1;i++)last=(await ask({do:'ienakt',email:MAIL,password:'x'}))[0];assert.equal(last,429);
 }finally{await s.stop()}
 assert.equal((await accounts('').ask(up,'z'))[0],503,'no folder, no accounts');
});

test('Only DEV and CM read the statistics of all accounts, and nothing else of them',async()=>{
 const hash=s=>createHash('sha256').update(s).digest('hex'),at=folder(),badges=new Map([[hash('dev@example.org'),true],[hash('cm@example.org'),'cm']]);
 const save=(time,o={})=>JSON.stringify({money:777,beaten:2,korki:[1,4],stats:{time},...o});
 let k=accounts(at,badges);const sign=async(who,data)=>(await k.ask({do:'jauns',email:who+'@example.org',password:PASS,mark:'aaaaaaaa',data},who))[1].token;
 const dev=await sign('dev',{name:'Izstrādātājs'}),cm=await sign('cm',{}),anna=await sign('anna',{name:'Anna',karjera:save(60),'s3.karjera':save(5)});
 await sign('bojats',{name:'Bojāts',karjera:'{'});await sign('liels',{name:'Liels',karjera:save(1,{stats:{x:'x'.repeat(9000)}})});await sign('vecs',{name:'Vecs',karjera:'{"money":5}'});
 const all=(token,q)=>k.ask({do:'statistika',token,q},'x');
 assert.deepEqual(await all(anna),[403,{}]);assert.equal((await all(hash('dev@example.org')+'.'+'0'.repeat(64)))[0],401);assert.equal((await all())[0],401);
 k=accounts(at,badges); // after a restart it comes from the files
 for(const token of [dev,cm]){
  const [status,body]=await all(token);assert.equal(status,200);assert.deepEqual([body.all,body.found,body.players.length],[1,1,1]);
  const {at:when,...anna}=body.players[0];assert.ok(when>0);assert.deepEqual(anna,{name:'Anna',games:[{slot:1,beaten:2,caps:2,stats:{time:60}},{slot:3,beaten:2,caps:2,stats:{time:5}}]});
  assert.doesNotMatch(JSON.stringify(body),/777|example|[0-9a-f]{64}/);
 }
 await k.ask({do:'glabat',token:anna,mark:'bbbbbbbb',bases:['aaaaaaaa'],data:{name:'Anna',karjera:save(90)}},'anna');
 await sign('janis',{name:'Jānis',karjera:save(7)});
 assert.deepEqual((await all(dev,' ANN '))[1].players[0].games.map(g=>g.stats.time),[90],'a new save is there at once');
 assert.deepEqual([(await all(dev))[1].all,(await all(dev,'nav'))[1].found],[2,0]);
 await k.ask({do:'iziet',token:dev},'dev');assert.equal((await all(dev))[0],401);
});

test('The developer badge belongs to the account, is single use and expires on logout',async()=>{
 const key=createHash('sha256').update(MAIL.toLowerCase()).digest('hex');
 const k=accounts(folder(),new Map([[key,true],[createHash('sha256').update('cm@example.org').digest('hex'),'cm']]));
 const sign=async email=>(await k.ask({do:'jauns',email,password:PASS,mark:'aaaaaaaa',data:{}},'local'))[1].token;
 const token=await sign(MAIL),other=await sign('other@example.org');
 const ticket=async token=>(await k.ask({do:'zime',token},'local'))[1].ticket;
 assert.equal(await ticket(other),undefined);
 assert.equal(await ticket(key+'.'+'0'.repeat(64)),undefined);
 assert.equal(k.takeBadge('DEV'),false);
 const first=await ticket(token);
 assert.equal(k.takeBadge(first),true);assert.equal(k.takeBadge(first),false);
 assert.equal(k.takeBadge(await ticket(await sign('cm@example.org'))),'cm');
 const second=await ticket(token);
 await k.ask({do:'iziet',token},'local');
 assert.equal(k.takeBadge(second),false);
});
