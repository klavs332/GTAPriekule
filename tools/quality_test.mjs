import test from 'node:test';
import assert from 'node:assert/strict';
import {effectSwitch,pictureFor,pictureQuality,pictureSettings,screenWatch} from '../src/quality.js';
import {betweenSteps,simulationClock} from '../src/timing.js';
/** Plays `seconds` on a made-up device: cost(value) is the time a frame needs, `screen` the shortest frame it shows. */
function play(q,cost,seconds,screen=1/60){
 let t=0,changes=0,sum=0;while(t<seconds){const dt=Math.max(screen,cost(q.value));if(q.frame(dt))changes++;t+=dt;sum+=q.value*dt}
 return {changes,average:sum/t,dt:Math.max(screen,cost(q.value))};
}
const pixels=(full,rest=.004)=>v=>rest+full*v*v;
test('a fast device keeps the full picture',()=>{const q=pictureQuality(.55);assert.equal(play(q,pixels(.008),60).changes,0);assert.equal(q.value,1)});
test('a slow graphics card reaches 60 within ten seconds',()=>{
 for(const full of [.016,.02,.026,.032]){const q=pictureQuality(.55);const r=play(q,pixels(full),10);assert.ok(r.dt<.0178,full+' '+r.dt);assert.ok(q.value>=.55)}});
test('the size does not swing back and forth',()=>{const q=pictureQuality(.55);play(q,pixels(.022),10);const r=play(q,pixels(.022),300);assert.ok(r.changes<=14,'changes '+r.changes)});
test('a screen of 30 frames keeps the sharp picture',()=>{const q=pictureQuality(.55);const r=play(q,pixels(.005),300,1/30);assert.ok(r.average>.9,'average '+r.average)});
test('a slow processor keeps the sharp picture',()=>{const q=pictureQuality(.55);const r=play(q,()=>.026,300);assert.ok(r.average>.9,'average '+r.average)});
test('a few long frames change nothing',()=>{const q=pictureQuality(.55);let n=0;for(let i=0;i<3000;i++)if(q.frame(i%30?1/60:.08))n++;assert.equal(n,0)});
test('the picture gets sharp again when the load is gone',()=>{const q=pictureQuality(.5);play(q,pixels(.03),10);assert.ok(q.value<.8);play(q,pixels(.006),120);assert.equal(q.value,1)});
test('heavier streets lower the picture at once, also after failed attempts',()=>{
 const q=pictureQuality(.55);play(q,pixels(.022),400);const r=play(q,pixels(.032),8);assert.ok(r.dt<.0178,'still '+r.dt)});
test('an uneven screen of 30 frames is not left with the coarse picture',()=>{
 const q=pictureQuality(.55);let n=0,sum=0;
 for(let i=0;i<9000;i++){q.frame(i<400&&i%8===0?2/30:1/30);sum+=q.value;n++}
 assert.ok(sum/n>.85,'average '+sum/n)});
test('after a slow spell of the processor heavier drawing still counts',()=>{
 const q=pictureQuality(.55);play(q,()=>.022,20);const r=play(q,pixels(.034),15);assert.ok(r.dt<.0178,'still '+r.dt)});
test('no sharpness is given away when only a little is missing and pixels do not help',()=>{
 const q=pictureQuality(.55);play(q,v=>Math.max(.0181,.004+.02*v*v),30);assert.ok(q.value>.7,'value '+q.value)});
test('starts from what suited the device last time and still recovers',()=>{
 assert.equal(pictureQuality(.55,.7).value,.7);for(const odd of [0,.2,3,NaN,undefined])assert.equal(pictureQuality(.55,odd).value,1);
 const q=pictureQuality(.55,.7);play(q,pixels(.006),90);assert.equal(q.value,1)});
test('phone graphics levels remember separate sizes and leave desktop settings alone',()=>{
 const {light,medium,full}=pictureSettings;
 assert.deepEqual(full,{key:'priekule.kvalitate',lowest:.55,rate:60});
 assert.notEqual(light.key,medium.key);
 for(const {key} of [light,medium])assert.ok(![full.key,'priekule.kvalitate.videja'].includes(key));
});
for(const level of ['light','medium']){
 const {lowest,rate}=pictureSettings[level],phone=known=>pictureQuality(lowest,known,rate);
 test(level+' phone keeps the full picture at 45 fps',()=>{
  const q=phone(.62);assert.equal(q.value,1);
  assert.equal(play(q,pixels(.018),120).changes,0);assert.equal(q.value,1);
 });
 test(level+' phone never goes below three quarters',()=>{
  const q=phone(),cost=pixels(.05);let low=1;
  for(let i=0;i<4000;i++){q.frame(cost(q.value));low=Math.min(low,q.value)}
  assert.equal(low,.75);
 });
 test(level+' phone gets the sharp picture back at 45 fps',()=>{
  const q=phone(.75);assert.equal(q.value,.75);play(q,pixels(.018),120);assert.equal(q.value,1);
 });
}
test('contact shadows go before the picture gets coarse and return only once',()=>{
 const on=effectSwitch();
 assert.equal(on(1),true);assert.equal(on(.94),true);
 assert.equal(on(.82),false);assert.equal(on(.94),false,'not until the picture is sharp again');assert.equal(on(1),true);
 assert.equal(on(.75),false);assert.equal(on(1),false,'the second time they stay away');
 assert.equal(effectSwitch()(.7),false,'a computer known to be slow starts without them');
});

test('only a computer with a fast screen aims for 140',()=>{
 for(const [level,screen,rate] of [['full',0,60],['full',60,60],['full',75,75],['full',144,140],['full',240,140],['light',120,44],['medium',120,44]])assert.equal(pictureFor(level,screen).rate,rate,level+screen);
 assert.notEqual(pictureFor('full',144).key,pictureFor('full').key)});
test('140 is reached by a card that is able to, and nothing is given away when the processor is the limit',()=>{
 const fast=()=>{const {lowest,rate}=pictureFor('full',144);return pictureQuality(lowest,1,rate)};
 let q=fast();assert.equal(play(q,pixels(.004,.002),60,1/144).changes,0);
 q=fast();const r=play(q,pixels(.012,.002),15,1/144);assert.ok(r.dt<.0077,'frame '+r.dt);assert.ok(q.value>=.55);
 q=fast();const slow=play(q,()=>.011,300,1/144);assert.ok(slow.average>.9,'average '+slow.average)});
test('the screen tells how fast it is, also with times in whole milliseconds',()=>{
 for(const hz of [60,75,120,144,240]){const s=screenWatch();for(let i=0;i<200;i++)s.see(Math.round(1000*i/hz));assert.ok(Math.abs(s.rate-hz)<=hz*.04,hz+' '+s.rate)}
 const s=screenWatch();for(let i=0;i<60;i++)s.see(i*1000/144+(i>20?300:0));assert.equal(s.rate,144)});
test('on a screen of 144 frames every frame moves the car equally far',()=>{
 const run=blend=>{const clock=simulationClock(),smooth=betweenSteps(),car={x:0,z:0,dir:3.1},seen=[];
  for(let i=0;i<300;i++){clock.tick(1000*i/144,t=>{smooth.before([car]);car.x+=20*t});const back=blend?smooth.show(clock.share,[car]):()=>{};seen.push(car.x);const x=car.x;back();assert.ok(car.x>=x-1e-9)}
  const d=seen.slice(10).map((x,i)=>x-seen[9+i]);return [Math.min(...d),Math.max(...d)]};
 const [stand,jump]=run(false),[least,most]=run(true);
 assert.ok(stand===0&&jump>.19,'without blending some frames stand still');assert.ok(least>.1388&&most<.139,least+' '+most)});
test('a jump across the map is not blended and turns take the short way',()=>{
 const s=betweenSteps(),far={x:0,z:0,dir:0},turn={id:'a',x:0,z:0,dir:3.1};s.before([far],[turn]);far.x=50;turn.dir=-3.1;
 const back=s.show(.5,[far],[turn]);assert.equal(far.x,50);assert.ok(Math.abs(Math.cos(turn.dir)+1)<1e-9);back();assert.equal(turn.dir,-3.1)});
