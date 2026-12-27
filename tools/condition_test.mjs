// Tests of the state of a car: what breaks, the lamps, the drive and the program. `node tools/condition_test.mjs numbers` prints figures.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * from './condition.js';export {career} from './career.js';export {move} from './dynamics.js';export {specs} from './specs.js';
 export {tuned,stock,peak,tanks,parts} from './tuning.js';`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {career,move,specs,tuned,stock,peak,tanks,whole,strike,live,worn,lamps,strength,remapRange,stage2Range,costOf,restored,HEAT,systems,FLOOR,health}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const say=process.argv.includes('numbers')?console.log:()=>{};
const keys={forward:true,back:false,left:false,right:false,hand:false},fresh=(speed=0)=>({speed,slip:0,steer:0,turn:0,dir:0});
const front=speed=>({x:0,z:-2.1,nx:0,nz:1,speed}),side=speed=>({x:.85,z:-1.3,nx:-1,nz:0,speed});
const ids=c=>lamps(c).map(l=>l.id+(l.bad?'!':''));
const sprint=(spec,to=100)=>{const c=fresh();let t=0;while(c.speed*3.6<to&&t<90){move(c,.01,keys,0,0,spec);t+=.01}return t};
/** Flat out for so many seconds; the hottest it got. */
const thrash=(kind,t,c,secs=240)=>{const car=fresh(),factory=specs[kind];let top=0;for(let i=0;i<secs*50;i++){const spec=worn(tuned(factory,t),c);move(car,.02,keys,0,0,spec);live(c,.02,car.engine,factory,spec,car.speed);top=Math.max(top,c.temp)}return top};
const mighty=kind=>({...stock(),hibrids:true,lielsprauslas:true,kompresors:kind==='cls500'||kind==='e39',stage2:45});

test('A whole car is the very same car as before, with no lamp lit',()=>{
 for(const id in tanks){const spec=tuned(specs[id],stock());assert.equal(worn(spec,whole()),spec,id);}
 assert.deepEqual(lamps(whole()),[]);
 const c=career();assert.equal(c.spec('bmw'),tuned(specs.bmw,c.car('bmw')));
});
test('A blow breaks what is behind that place, and a scratch breaks nothing',()=>{
 const a=whole();assert.ok(!strike(a,front(5.9)));assert.deepEqual(a,whole());
 strike(a,front(20));assert.ok(a.dzese<a.motors&&a.motors<100&&a.ella<100&&a.riepas.every(p=>p===100)&&a.bremzes===100);
 const b=whole();strike(b,side(14));assert.ok(b.riepas[1]<99&&b.riepas[0]===100&&b.piekare<99.5&&b.greizs>0&&b.motors===100);
 const rear=whole();strike(rear,{x:0,z:2.2,nx:0,nz:-1,speed:20});assert.ok(rear.motors===100&&rear.dzese===100&&rear.piekare<100);
 for(const v of [8,14,20,28]){const c=whole();let n=0;while(!ids(c).length){strike(c,front(v));n++}say(Math.round(v*3.6)+' km/h pret sienu: pirmā lampiņa pēc '+n+'. trieciena ('+ids(c)+')')}
});
test('It takes many crashes: no lamp before the fifteenth at 50 km/h, wherever they hit',()=>{
 for(const at of [front,side,v=>({...front(v),x:.7})]){const c=whole();let n=0;while(!ids(c).length){strike(c,at(50/3.6));n++}assert.ok(n>=15&&n<60,n)}
});
test('One crash of several steps counts once, by its hardest blow',()=>{
 const c=career(),once=whole();strike(once,front(14));
 for(let i=0;i<8;i++)c.hurt('bmw',[front(i===0?14:9)]);assert.equal(c.car('bmw').stavoklis.dzese,once.dzese);
 const list=[front(14)],d=career();d.hurt('bmw',list);const was=d.car('bmw').stavoklis.dzese;d.step(1,'bmw',null);d.hurt('bmw',list);assert.equal(d.car('bmw').stavoklis.dzese,was,'the same blow is not felt twice');
});
test('Only hard landings wear the suspension, once per flight and within limits',()=>{
 const life=career(),c=life.car('bmw').stavoklis;
 for(const leap of [{time:.1,impact:8},{time:1,impact:3}])life.hurt('bmw',[],leap);
 assert.deepEqual(c,whole());
 const leap={time:1.5,impact:8};
 for(let i=0;i<6;i++)life.hurt('bmw',[],leap);
 assert.deepEqual(c,{...whole(),piekare:98.8});
 life.hurt('bmw',[],{time:3,impact:30});
 assert.equal(c.piekare,96.3);
 for(let i=0;i<100;i++)life.hurt('bmw',[],{...leap});
 assert.equal(c.piekare,FLOOR);
});
test('No whole car overheats, whatever is in it; a holed radiator is found out by a strong program first',()=>{
 for(const id in tanks){
  const hot=thrash(id,mighty(id),whole(),200);assert.ok(hot<HEAT.warn,id+' '+hot);
 }
 const holed=()=>({...whole(),dzese:55}),plain=thrash('bmw',stock(),holed()),strong=thrash('bmw',mighty('bmw'),holed());
 say('BMW ar 55 % dzesēšanu, 4 min pilnā gāzē: rūpnīcas '+plain.toFixed(0)+'°, Stage 2 '+strong.toFixed(0)+'°');
 assert.ok(plain<HEAT.warn&&strong>HEAT.bad,plain+' '+strong);
});
test('Nothing falls below the floor, a leak never turns a lamp red, and the worst car still drives',()=>{
 const c=whole();for(let i=0;i<1200;i++){strike(c,front(28));strike(c,side(28));strike(c,{...side(28),x:-.85,nx:1})}
 for(const id in systems)assert.ok(health(c,id)>=FLOOR,id);
 thrash('bmw',mighty('bmw'),c,900);assert.ok(c.motors>=FLOOR&&strength(c)>=.66,strength(c));
 const spec=tuned(specs.bmw,stock()),ruin=worn(spec,{...whole(),...Object.fromEntries(Object.keys(systems).map(id=>[id,FLOOR])),riepas:[FLOOR,FLOOR,FLOOR,FLOOR],temp:HEAT.most});
 say('BMW 0-100: vesels '+sprint(spec).toFixed(1)+' s, viss sabojāts '+sprint(ruin).toFixed(1)+' s');assert.ok(sprint(ruin)<sprint(spec)*1.7);
 for(const [id,o] of [['ella',{ella:59}],['riepas',{riepas:[74,100,100,100]}],['dzese',{dzese:59}]]){const d={...whole(),...o};thrash('bmw',stock(),d,3600);assert.ok(lamps(d).length&&!lamps(d).some(l=>l.bad),id)}
});
test('Faults are felt: power, brakes, grip and a pull to one side',()=>{
 const spec=tuned(specs.bmw,stock()),stop=s=>{const c=fresh(27.8);let d=0;for(let i=0;i<3000&&c.speed>.1;i++){move(c,.01,{...keys,forward:false,back:true},0,0,s);d+=c.speed*.01}return d};
 const drift=s=>{const c=fresh(22);let dir=0;for(let i=0;i<200;i++)dir+=move(c,.01,keys,0,0,s);return dir*180/Math.PI};
 for(const [name,o] of [['vesels',{}],['motors 60',{motors:60}],['motors 20',{motors:20}],['bremzes 30',{bremzes:30}],['riepa FL 30',{riepas:[30,100,100,100]}],['piekare 30, trieciens pa labi',{piekare:30,greizs:1}]]){
  const s=worn(spec,{...whole(),...o});say(name.padEnd(30)+' 0-100 '+sprint(s).toFixed(1)+' s, bremzē '+stop(s).toFixed(0)+' m, 2 s bez stūres '+drift(s).toFixed(1)+'°');
 }
 const s=o=>worn(spec,{...whole(),...o});
 assert.ok(sprint(s({motors:40}))>sprint(spec)*1.08);assert.ok(stop(s({bremzes:FLOOR}))>stop(spec)*1.04);
 assert.ok(Math.abs(drift(spec))<.1);assert.ok(drift(s({riepas:[FLOOR,100,100,100]}))<-.4);assert.ok(drift(s({riepas:[100,FLOOR,100,100]}))>.4);assert.ok(drift(s({piekare:FLOOR,greizs:1}))>.5);
 for(const id in specs)if(tanks[id]){const c=fresh();for(let i=0;i<1500;i++)move(c,.02,{...keys,left:i%300<100},0,0,worn(tuned(specs[id],stock()),{...whole(),motors:10,bremzes:0,piekare:0,greizs:-1,riepas:[0,60,20,90],temp:130}));assert.ok(Number.isFinite(c.speed+c.slip+c.turn)&&c.speed>3,id)}
});
test('What Gatis gets out of an engine depends on its state, and a sick one he sends away without taking money',()=>{
 assert.deepEqual(remapRange(whole()),{low:8,high:14});assert.deepEqual(stage2Range(whole()),{low:38,high:44});
 for(const [range,least] of [[remapRange,40],[stage2Range,70]]){let last={low:99,high:99},wide=0;for(let m=100;m>=least;m-=5){const r=range({...whole(),motors:m});say('motors '+m+' %: +'+r.low+' līdz +'+r.high+' %');assert.ok(r.low<=last.low&&r.high<=last.high&&r.high-r.low>=wide-1,'lower and wider');last=r;wide=Math.max(wide,r.high-r.low)}assert.ok(last.low>0&&wide>=9);assert.equal(range({...whole(),motors:least-1}),null)}
 assert.ok(remapRange({...whole(),dzese:30}).high<14,'water and oil count as well');
 const c=career();c.state.money=1e6;c.car('bmw').stavoklis.motors=30;assert.equal(c.remap('bmw').result,'sick');assert.equal(c.state.money,1e6);
 const best=motors=>{const c=career();let top=0;for(let i=0;i<3000;i++){c.state.money=1000;c.state.busy=0;c.car('bmw').stavoklis.motors=motors;top=Math.max(top,c.remap('bmw').n||0)}return top};
 assert.equal(best(100),14);assert.equal(best(65),remapRange({...whole(),motors:65}).high);
 const two=career();two.state.money=1e6;Object.assign(two.car('bmw'),{hibrids:true,lielsprauslas:true});two.car('bmw').stavoklis.motors=60;assert.equal(two.stage2('bmw').result,'sick');
 two.car('bmw').stavoklis.motors=76;for(let i=0;i<200;i++){const {n}=two.stage2('bmw');assert.ok(n>=stage2Range(two.car('bmw').stavoklis).low&&n<=stage2Range(two.car('bmw').stavoklis).high)}
});
test('Repairs have one price, and who cannot pay it gets a part for half of the money; all of it is stored',()=>{
 const ruin=()=>({motors:50,dzese:40,riepas:[30,100,100,100]}),c=career(),t=c.car('bmw');Object.assign(t.stavoklis,ruin());
 const full=c.mendCost('bmw');assert.equal(full,50*systems.motors.price+60*systems.dzese.price+70*systems.riepas.price);
 c.state.money=full;assert.equal(c.mend('bmw'),'ok');assert.equal(c.state.money,0);assert.deepEqual(ids(t.stavoklis),[]);assert.equal(c.mend('bmw'),'have');
 Object.assign(t.stavoklis,ruin());assert.equal(c.mend('bmw'),'money','nothing is for nothing');
 for(const money of [40,250,full-1]){Object.assign(t.stavoklis,ruin());c.state.money=money;assert.equal(c.mend('bmw'),'part');assert.equal(c.state.money,money-Math.floor(money/2));assert.ok(Math.abs(full-c.mendCost('bmw')-Math.floor(money/2))<=3)}
 let text='';const d=career({save:x=>text=x});d.car('bmw').stavoklis.ella=33;d.store();assert.equal(career({saved:text}).car('bmw').stavoklis.ella,33);
 assert.equal(d.state.remonts,false);d.state.remonts=true;d.store();assert.equal(career({saved:text}).state.remonts,true,'told once for good');
 for(const junk of [undefined,null,7,'x',{motors:'a',riepas:3,temp:NaN},{motors:-5,riepas:[1e9]}])assert.ok(Number.isFinite(costOf(restored(junk),'motors')+costOf(restored(junk),'riepas')));
 assert.equal(career({saved:'{"cars":{"bmw":{"shape":10}}}'}).mendCost('bmw'),0,'a car from before has no faults');
});
