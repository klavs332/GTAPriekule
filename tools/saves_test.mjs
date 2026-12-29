// Tests of the saved games: slots stay apart, a restart clears only its own.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`export * from './saves.js';export {career,fresh,ladder,rounds} from './career.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {saves,progress,SLOTS,career,fresh,ladder,rounds}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
/** Like localStorage: the values are its own keys, the methods are not. */
const memory=(o={})=>Object.assign(Object.create({getItem(k){return Object.hasOwn(this,k)?this[k]:null},setItem(k,v){this[k]=String(v)},removeItem(k){delete this[k]}}),o);

test('What a player already has is the first saved game, under the same keys',()=>{
 const m=memory({'priekule.karjera':'{"money":777}','priekule.car':'bmw','priekule.mute':'yes'}),s=saves(m);
 assert.equal(s.active,1);assert.equal(s.read('karjera'),'{"money":777}');assert.equal(s.career(1),'{"money":777}');assert.equal(s.career(2),null);
 s.save('drift',5);assert.equal(m['priekule.drift'],'5');
});
test('Progress is kept apart, settings are shared',()=>{
 for(const k of ['karjera','limenis','car','drift','drift.vasara','best','best.ziema','ligo.main','ligo.joker.ziema','ligo.gonka','ligo.gonka.ziema.auto','misija.0','misija.abas.ziema','spoks.arvids.t5'])assert.ok(progress(k),k);
 for(const k of ['spoki','mute','sture','name','versija','resume','spoks','vieta','testi','motionBlur'])assert.ok(!progress(k),k);
 const m=memory(),one=saves(m);one.save('car','bmw');one.save('mute','yes');assert.ok(one.open(2));
 one.save('karjera','late');assert.equal(m['priekule.karjera'],'late','the page that closes still writes to its own game');
 const two=saves(m);assert.equal(two.active,2);assert.equal(two.read('car'),null);assert.equal(two.read('mute'),'yes');
 two.save('car','golf');assert.equal(saves(m).read('car'),'golf');two.open(1);assert.equal(saves(m).read('car'),'bmw');
});
test('A restart clears one game only, and the old one cannot come back',()=>{
 for(let slot=1;slot<=SLOTS;slot++){
  const m=memory({'priekule.mute':'yes','priekule.spoks':'no'});
  for(let i=1;i<=SLOTS;i++){m['priekule.vieta']=String(i);const s=saves(m);for(const k of ['karjera','car','best','misija.0','spoks.arvids.t5'])s.save(k,k+i)}
  m['priekule.vieta']=String(slot);const s=saves(m);assert.ok(s.restart(slot,'new'));
  s.save('karjera','old');s.save('car','old');s.save('name','A');
  const now=saves(m);assert.equal(now.active,slot);assert.equal(now.read('karjera'),'new');for(const k of ['car','best','misija.0','spoks.arvids.t5'])assert.equal(now.read(k),null);
  assert.ok(now.read('mute')==='yes'&&now.read('spoks')==='no'&&now.read('name')==='A');
  for(let i=1;i<=SLOTS;i++)if(i!==slot){assert.equal(now.career(i),'karjera'+i);assert.equal(now.car(i),'car'+i)}
 }
});
test('A new game begins with easy opponents, a career from before keeps its difficulty',()=>{
 const m=memory(),s=saves(m);assert.equal(s.level,'viegli');assert.deepEqual(Object.keys(m),[],'looking stores nothing');
 s.save('karjera','{}');assert.equal(saves(m).level,'viegli');s.save('limenis','gruti');s.save('karjera','{"money":1}');assert.equal(saves(m).level,'gruti');
 const early=memory();saves(early).save('limenis','normali');saves(early).save('karjera','{}');assert.equal(saves(early).level,'normali','chosen before the first drive');
 // Who has played before: what he had chosen, or the normal one he never touched.
 for(const [old,now] of [[undefined,'normali'],['viegli','viegli'],['gruti','gruti'],['toString','normali']]){
  const m=memory({'priekule.karjera':'A','priekule.s2.karjera':'B',...(old?{'priekule.grutiba':old}:{})}),one=saves(m);
  assert.equal(one.level,now);one.save('karjera','A2');assert.equal(saves(m).level,now);
  // Another game has its own: a new one is easy, and neither that nor a restart touches the rest.
  one.open(3);assert.equal(saves(m).level,'viegli');saves(m).restart(3,'{}');assert.equal(saves(m).level,'viegli');
  saves(m).restart(1,'{}');assert.equal(saves(m).level,'viegli');saves(m).save('limenis','gruti');saves(m).open(2);assert.equal(saves(m).level,now);
 }
});
test('Without storage, or with rubbish in it, the game goes on',()=>{
 const full=memory();Object.getPrototypeOf(full).setItem=()=>{throw Error('full')};
 for(const s of [saves(null),saves(full)]){assert.equal(s.active,1);assert.equal(s.read('car'),null);s.save('car','x');assert.equal(s.open(2),false);assert.equal(s.restart(1,'x'),false)}
 for(const v of ['0','4','x','1.5'])assert.equal(saves(memory({'priekule.vieta':v})).active,1);
});
test('A new career begins at the beginning, or for testing right before any boss',()=>{
 const start=career({saved:fresh()});assert.ok(start.state.money===250&&start.state.beaten===0&&!start.ready&&start.state.story===0);assert.deepEqual(start.cars,['golf3']);
 ladder.forEach((e,i)=>{
  const c=career({saved:fresh(i+1)});assert.ok(c.state.beaten===i&&c.ready&&c.next()===e&&c.state.money===100000,e.id);
  assert.ok(rounds(e).every(r=>c.open(r.id)&&!c.state.wins[r.id]));assert.ok(ladder.slice(0,i).every(b=>(!b.wins||c.owns(b.wins))&&rounds(b).every(r=>c.state.wins[r.id]===1)));
  assert.equal(rounds(e).map(r=>c.finish(r.id,true,90)).at(-1).car,e.wins||null);
 });
 const all=career({saved:fresh(ladder.length+1)});assert.ok(all.done&&ladder.every(e=>!e.wins||all.owns(e.wins))&&all.car(ladder.find(e=>e.id==='gatis').wins).ecu===15);
});
