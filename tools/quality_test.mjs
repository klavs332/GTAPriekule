import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {appleScreen,effectSwitch,evenPace,pictureFor,pictureQuality,pictureSettings,screenWatch,viewShare} from '../src/quality.js';
import {frameBudget,gpuSample} from '../src/frame-budget.js';
import {betweenSteps,simulationClock} from '../src/timing.js';
import * as T from 'three';
import {packNormals,packSky} from '../src/memory.js';
import {bladeView,fit} from '../src/in-view.js';
import {hazeEnd} from '../src/haze.js';
import {temporal} from '../src/temporal.js';
import {Casters} from '../src/shadow-parts.js';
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
 const {lowest,rate}=pictureSettings[level],phone=known=>pictureQuality(lowest,known,rate,false,true);
 test(level+' phone keeps the full picture at 60 fps',()=>{
  const q=phone(.62);assert.equal(q.value,1);
  assert.equal(play(q,pixels(.012),120).changes,0);assert.equal(q.value,1);
 });
 test(level+' phone goes from 45 to 60 fps with a little less detail',()=>{
  const q=phone(),r=play(q,pixels(.018),10);assert.ok(r.dt<.0178,'frame '+r.dt);assert.ok(q.value>=.7);
 });
 test(level+' phone never goes below seven tenths',()=>{
  const q=phone(),cost=pixels(.05);let low=1;
  for(let i=0;i<4000;i++){q.frame(cost(q.value));low=Math.min(low,q.value)}
  assert.equal(low,.7);
 });
 test(level+' phone keeps the sharp picture when the processor is the limit',()=>{
  const r=play(phone(),()=>.022,300);assert.ok(r.average>.9,'average '+r.average);
 });
 test(level+' phone gets the sharp picture back',()=>{
  const q=phone(.8);assert.equal(q.value,.8);play(q,pixels(.010),120);assert.equal(q.value,1);
 });
}
/** Drives a phone with a screen of `hz` for `seconds`; cost(t) is the time a frame needs. Returns the shown intervals in ticks. */
function phoneScreen(pace,hz,cost,seconds){
 const tick=1000/hz,shown=[];let now=0,last=0;
 while(now<seconds*1000){
  let next=1;
  if(pace.due(now,hz)){shown.push(Math.round((now-last)/tick));last=now;next=Math.max(1,Math.ceil(cost(now/1000)*1000/tick-1e-6))}
  now+=next*tick;
 }
 return shown;
}
const uneven=l=>l.slice(1).filter((n,i)=>n!==l[i]).length/l.length;
test('Fast graphics draw every tick when the screen speeds up after the menu',()=>{
 for(const told of [0,60])for(const hz of [120,144]){
  const p=evenPace(true);
  for(let i=0;i<hz*60;i++)assert.ok(p.due(i*1000/hz,told,false));
 }
});
test('a phone whose menu was shown at 60 is even as well when its screen goes up to 120 in the drive',()=>{
 // Seven frames in ten need two ticks, as on the Xclipse 940.
 const busy=()=>{let seed=7;return ()=>(seed=seed*16807%2147483647)/2147483647<.7?.012:.007};
 for(const told of [0,60,72]){
  const raw=phoneScreen({due:()=>true},120,busy(),120),p=evenPace(),shown=phoneScreen({due:now=>p.due(now,told)},120,busy(),120).slice(600);
  assert.ok(uneven(raw)>.3,'without it '+uneven(raw));assert.ok(uneven(shown)<.05,'uneven '+uneven(shown));assert.equal(p.every,2);assert.equal(p.shows(told),120);
  // It goes back to 60 by itself: every frame of those is drawn.
  let now=2e5,drawn=0;for(let i=0;i<600;i++)drawn+=p.due(now+=1000/60,told);assert.equal(drawn,600);
 }
 // A screen of 60 whose calls come close together now and then stays one of 60, and so does an iPhone.
 const odd=evenPace(true);let now=0;for(let i=0;i<6000;i++)odd.due(now+=i%20===0?25.4:i%20===1?8:1000/60,60);assert.equal(odd.shows(60),60);assert.equal(odd.every,1);
 const apple=evenPace(false,false,true);for(let i=0;i<600;i++)apple.due(now+=i%2?8:25,60);assert.equal(apple.shows(60),60)});
test('a phone with a fast screen that keeps up shows every frame',()=>{const p=evenPace();phoneScreen(p,120,()=>.006,30);assert.equal(p.every,1)});
/** Safari: some calls come late and tell so, in whole milliseconds. Of the time with every second frame: frames a second and the share that stayed much too long. */
function safari(pace,hz,told,seconds=300){
 let seed=7,now=0,last=null;const random=()=>(seed=seed*16807%2147483647)/2147483647,tick=1000/hz,gaps=[];
 for(let k=0;now<seconds*1000;k++){now=Math.round(k*tick+(random()<.25?6:0));if(!pace.due(now,told,false))continue;if(last!==null&&pace.every===2)gaps.push(now-last);last=now}
 return {fps:1000*gaps.length/gaps.reduce((a,b)=>a+b,0),held:gaps.filter(g=>g>22).length/gaps.length};
}
test('an iPhone shows 60 or 120, whatever its late calls look like',()=>{
 for(const [measured,real] of [[0,0],[59,60],[66,60],[75,60],[105,120],[120,120],[167,120],[200,120]])assert.equal(appleScreen(measured),real);
 // Players had 54 frames a second, many of them too long, on a screen of 120 that was measured as 105.
 const before=safari(evenPace(false),120,105);assert.ok(before.fps<56&&before.held>.15,JSON.stringify(before));
 const now=safari(evenPace(false,false,true),120,appleScreen(105));assert.ok(now.fps>59&&now.fps<61,JSON.stringify(now));assert.ok(now.held<before.held*.8,JSON.stringify([before,now]));
 // Safari itself goes back to 60 calls to save power: none of them may be left out.
 const saving=safari(evenPace(false,false,true),60,120),left=safari(evenPace(false),60,105);assert.ok(left.fps<56,'without it '+left.fps);assert.ok(saving.fps>59.5,JSON.stringify(saving))});
test('one that does not keep up shows even frames, and tries again only now and then',()=>{
 let n=0;const cost=()=>++n%3?.006:.011,p=evenPace(),shown=phoneScreen(p,120,cost,300);
 assert.ok(uneven(shown)<.04,'uneven '+uneven(shown));assert.ok(shown.filter(k=>k===2).length>shown.length*.9);
 let m=0;const raw=phoneScreen({due:()=>true},120,()=>++m%3?.006:.011,300);assert.ok(uneven(raw)>.6,'without it '+uneven(raw))});
test('a computer with a fast screen shows even frames as well, and is not slowed down for a trifle',()=>{
 // Real laptop with 144 Hz: 47 % of the frames took one tick, 46 % two and the rest three.
 const busy=()=>{let seed=7;return ()=>{seed=seed*16807%2147483647;const r=seed/2147483647;return r<.47?.006:r<.93?.011:.018}};
 const raw=phoneScreen({due:()=>true},144,busy(),120),p=evenPace(false,true),shown=phoneScreen(p,144,busy(),120);
 assert.ok(uneven(raw)>.5,'without it '+uneven(raw));assert.equal(p.every,2);assert.ok(uneven(shown)<.17,'uneven '+uneven(shown));
 let n=0;const quick=evenPace(false,true);phoneScreen(quick,144,()=>++n%7?.006:.011,60);assert.equal(quick.every,1,'one in seven is late');
 const burst=evenPace(false,true);phoneScreen(burst,144,t=>t%10>9.6?.011:.004,60);assert.equal(burst.every,1,'a street is being prepared');
 const once=evenPace(false,true);phoneScreen(once,144,()=>.011,30);assert.equal(once.every,2);phoneScreen(once,144,()=>.004,90);assert.equal(once.every,1,'the load is gone');
 // The menu took it for a screen of 60.
 for(const [told,hz] of [[60,144],[0,120],[72,144]]){const q=evenPace(false,true);assert.ok(uneven(phoneScreen({due:now=>q.due(now,told)},hz,busy(),120))<.17);assert.equal(q.every,2)}
 for(const hz of [60,75,90,100]){const q=evenPace(false,true);phoneScreen(q,hz,()=>.018,60);assert.equal(q.every,1,hz+' is left alone')}
 const monitor=evenPace(false,true);phoneScreen(monitor,240,()=>.011,30);assert.equal(monitor.every,3);
 for(const hz of [120,144,165])for(const cost of [.011,.03]){const q=evenPace(false,true);phoneScreen(q,hz,()=>cost,60);assert.equal(q.every,2,hz+' never below 60 before settle()')}
});
test('a cheap computer with a screen of 60 shows 30 even frames once fewer pixels are of no more use, and nobody else does',()=>{
 let n=0;const slow=()=>[.012,.022,.014,.028,.013][n++%5];
 const raw=phoneScreen({due:()=>true},60,slow,120),p=evenPace(true,true),shown=phoneScreen(p,60,slow,120);
 assert.ok(uneven(raw)>.5,'without it '+uneven(raw));assert.ok(uneven(shown.slice(600))<.12,'uneven '+uneven(shown.slice(600)));assert.equal(p.every,2);assert.ok(p.low);
 phoneScreen(p,60,()=>.006,400);assert.equal(p.every,1,'the load is gone');assert.ok(!p.low);
 for(const [why,q,hz,cost] of [['it keeps up',evenPace(true,true),60,()=>.012],['the screen itself shows 30',evenPace(true,true),30,()=>.012],['finer graphics',evenPace(false,true),60,slow],['a screen of 75',evenPace(true,true),75,slow]]){phoneScreen(q,hz,cost,60);assert.equal(q.every,1,why);assert.ok(!q.low,why)}
 const pixels=evenPace(true,true);let now=0;for(let i=0;i<4000;i++){pixels.due(now,60,false);now+=1000*Math.ceil(slow()*60)/60}assert.equal(pixels.every,1,'the picture can still get coarser');
 for(const [hz,every] of [[120,2],[144,2],[240,3]]){const q=evenPace(true,true);phoneScreen(q,hz,()=>.011,60);assert.equal(q.every,every,hz+' keeps up with more than 60');assert.ok(!q.low)}});
test('the same computer with a fast screen shows 40 or 30 even frames instead of 60, 40 and 30 by turns',()=>{
 // Real laptop with UHD Graphics and 120 Hz: of the frames meant for 60 a third came in time, a third took three ticks and the rest more, for 82 minutes.
 const laptop=()=>{let seed=9;return ()=>{seed=seed*16807%2147483647;const r=seed/2147483647;return (r<.35?1.6:r<.69?2.6:r<.86?3.6:r<.95?4.6:6.6)/120}};
 const raw=phoneScreen({due:()=>true},120,laptop(),300),p=evenPace(true,true),shown=phoneScreen(p,120,laptop(),300).slice(900);
 assert.ok(uneven(raw)>.65,'without it '+uneven(raw));assert.equal(p.every,4);assert.equal(p.low,30);assert.ok(uneven(shown)<.32,'uneven '+uneven(shown));
 phoneScreen(p,120,()=>.006,700);assert.equal(p.every,1,'the load is gone');assert.equal(p.low,0);
 for(const [hz,cost,low] of [[120,.022,40],[144,.019,48],[165,.017,55]]){const q=evenPace(true,true);phoneScreen(q,hz,()=>cost,60);assert.equal(q.low,low);
  const plan=pictureFor('poor',low,false,true,false,q.every);assert.equal(plan.rate,low);assert.notEqual(plan.key,pictureFor('poor',0,false,true).key)}
 const pixels=evenPace(true,true);let now=0;for(let i=0;i<9000;i++){now+=1000/120*(pixels.due(now,120,false)?3:1)}assert.equal(pixels.every,2,'the picture can still get coarser');
 // A heavy start does not keep a quick one at few frames.
 const start=evenPace(true,true);phoneScreen(start,120,()=>.03,20);assert.ok(start.low);phoneScreen(start,120,()=>.006,100);assert.equal(start.low,0)});
test('a cheap computer that is late every fifth time for minutes does not tremble for ever, one in eight is left alone',()=>{
 // Real laptop with UHD Graphics at its coarsest picture: 78 % of the frames took one tick, 20 % two and the rest more.
 const laptop=(two,more)=>{let seed=11;return ()=>{seed=seed*16807%2147483647;const r=seed/2147483647;return r<more?.045:r<more+two?.028:.012}};
 const raw=phoneScreen({due:()=>true},60,laptop(.2,.023),480),p=evenPace(true,true),shown=phoneScreen(p,60,laptop(.2,.023),480);
 assert.ok(uneven(raw)>.3,'without it '+uneven(raw));assert.ok(uneven(shown)<.1,'uneven '+uneven(shown));
 const some=evenPace(true,true);phoneScreen(some,60,laptop(.09,.03),480);assert.equal(some.every,1)});
test('a computer with finer graphics shows even frames once they have proved too heavy, see slowWatch()',()=>{
 // Real computer with a built-in Radeon and full graphics: 49 % of the frames took one tick, 48 % two and the rest more, for forty minutes.
 const radeon=()=>{let seed=5;return ()=>{seed=seed*16807%2147483647;const r=seed/2147483647;return r<.03?.04:r<.51?.022:.012}};
 const p=evenPace(false,true),before=phoneScreen(p,60,radeon(),40);assert.equal(p.every,1);assert.ok(uneven(before)>.4,'before '+uneven(before));
 p.settle();const after=phoneScreen(p,60,radeon(),300);assert.equal(p.every,2);assert.ok(p.low);assert.ok(uneven(after)<.12,'after '+uneven(after));
 phoneScreen(p,60,()=>.008,400);assert.equal(p.every,1,'the heavy place is behind');assert.ok(!p.low);
 for(const hz of [75,100]){const q=evenPace(false,true);q.settle();phoneScreen(q,hz,radeon(),60);assert.equal(q.every,1,hz+' is left alone')}
 const fast=evenPace(false,true);fast.settle();phoneScreen(fast,144,()=>.011,60);assert.equal(fast.every,2,'it keeps up with 72');assert.ok(!fast.low);
 assert.match(fs.readFileSync('src/game.js','utf8'),/onHeavy\(uneven\)\{tooHeavy\(\);if\(uneven!==true\)steady\.settle\(\)\}/)});
test('once the load is gone the fast screen is used again',()=>{const p=evenPace();phoneScreen(p,120,()=>.011,30);assert.equal(p.every,2);phoneScreen(p,120,()=>.005,90);assert.equal(p.every,1)});
test('a screen of 60 is left alone, also when a fast one slows down by itself',()=>{
 for(const hz of [0,60]){const p=evenPace();for(let i=0;i<600;i++)assert.equal(p.due(i*1000/60*(i%2?1.2:1),hz),true)}
 const p=evenPace();phoneScreen(p,120,()=>.011,5);assert.equal(p.every,2);for(let i=1;i<100;i++)assert.equal(p.due(1e5+i*1000/60,120),true)});
/** Drives a phone with a screen of 90 as world.js does. `need(size)` is the time of an ordinary frame in ms: now and then one takes longer, as in the
 * town. `real` is what the screen shows. Returns the last `seconds`: the share of uneven frames, frames a second and the mean size. */
function phone90(need,{level='poor',real=90,told=90,seconds=60,before=60,pace=evenPace(),plans=new Map()}={}){
 let seed=7;const random=()=>(seed=seed*16807%2147483647)/2147483647,tick=1000/real,shown=[];let now=0,last=0,sizes=0,time=0,at,size=1;
 while(now<(before+seconds)*1000){
  let next=1;
  if(pace.due(now,told,at?.spent)){
   const picture=pictureFor(level,pace.shows(told),false,false,false,pace.every);
   if(!plans.has(picture.key))plans.set(picture.key,pictureQuality(picture.lowest,1,picture.rate,false,true));at=plans.get(picture.key);at.ticks=pace.every;
   const dt=(now-last)/1000;if(dt<.5)at.frame(dt);
   if(now>before*1000){shown.push(Math.round((now-last)/tick));sizes+=at.value*dt;time+=dt}
   last=now;size=at.value;next=Math.max(1,Math.ceil(need(size)*(.8+.4*random()+(random()<.02?1:0))/tick-1e-6));
  }
  now+=next*tick;
 }
 const usual=shown.toSorted((a,b)=>a-b)[shown.length>>1];
 return {late:shown.filter(k=>k!==usual).length/shown.length,fps:shown.length/time,size:sizes/time,every:pace.every,rate:pace.shows(told)};
}
test('a phone with a screen of 90 gets all of them with a little less detail',()=>{
 for(const level of ['poor','light','medium']){
  const raw=phone90(v=>4+6.6*v*v,{level,pace:{due:()=>true,shows:()=>60,every:1}}),r=phone90(v=>4+6.6*v*v,{level});
  assert.ok(raw.late>.2,'without it '+raw.late);assert.equal(r.every,1);assert.ok(r.late<.13,level+' late '+r.late);assert.ok(r.fps>80,'fps '+r.fps);assert.ok(r.size>=.7,'size '+r.size)}});
test('where fewer pixels do not do, it shows every second one, even and sharp',()=>{
 for(const need of [v=>11.5+.5*v*v,v=>9+7*v*v]){const r=phone90(need,{seconds:240});assert.ok(r.late<.08,'late '+r.late);assert.ok(r.fps>42&&r.fps<50,'fps '+r.fps);assert.ok(r.size>.93,'size '+r.size)}});
test('one that keeps up stays as it is, and one that shows 60 to save power is not taken for a slow one',()=>{
 const good=phone90(()=>6);assert.equal(good.size,1);assert.equal(good.every,1);assert.ok(good.fps>85,'fps '+good.fps);
 const saving=phone90(()=>9,{real:60});assert.equal(saving.rate,60);assert.ok(saving.late<.05,'late '+saving.late);assert.ok(saving.fps>57,'fps '+saving.fps);assert.equal(saving.size,1);
 const pace=evenPace(),plans=new Map();phone90(()=>9,{real:60,pace,plans});assert.equal(phone90(()=>6,{pace,plans}).rate,90,'the screen is back at 90');
 for(const told of [0,60]){const r=phone90(v=>4+6.6*v*v,{told});assert.equal(r.rate,90,'the menu was shown at 60');assert.ok(r.late<.13,'late '+r.late);
  assert.equal(phone90(()=>9,{told,real:60}).rate,60);assert.equal(phone90(()=>5,{told,real:120}).rate,120,'not a screen of 90')}});
test('the cheapest graphics show 30 even frames where even the least picture comes unevenly, and 60 or 90 again when they can',()=>{
 for(const [real,need] of [[60,()=>17],[90,()=>25]]){
  const raw=phone90(need,{real,told:real,pace:evenPace()}),r=phone90(need,{real,told:real,pace:evenPace(true),before:100,seconds:300});
  assert.ok(raw.late>.2,'without it '+raw.late);assert.ok(r.late<.1,real+' late '+r.late);assert.ok(r.fps>28&&r.fps<37,'fps '+r.fps);assert.ok(r.size>.93,'size '+r.size)}
 for(const real of [60,90]){const pace=evenPace(true),plans=new Map();phone90(()=>real===60?17:25,{real,told:real,pace,plans});assert.ok(pace.every>1);
  const r=phone90(()=>6,{real,told:real,pace,plans,before:400});assert.equal(r.every,1);assert.ok(r.fps>real-3,'fps '+r.fps)}});
test('at the end of the cheapest graphics every fourth late frame is too many, and an easy street does not bring the uneven ones back for long',()=>{
 const some=phone90(()=>15.1,{real:60,told:60,pace:evenPace(true),before:100,seconds:300}),raw=phone90(()=>15.1,{real:60,told:60});
 assert.ok(raw.late>.2&&raw.late<.3,'without it '+raw.late);assert.ok(some.late<.1,'late '+some.late);assert.ok(some.fps>28&&some.fps<37,'fps '+some.fps);
 // A minute and a half of town and then a minute of easier road, over and over.
 const pace=evenPace(true);let ups=0,was=1,now=0;
 while(now<1800e3){const heavy=now%150e3<9e4;if(pace.due(now,60,true)){if(pace.every<was)ups++;was=pace.every}now+=1000/60*(pace.every===1&&heavy&&Math.floor(now/50)%2?2:1)}
 assert.ok(ups<=8,'back to 60 '+ups+' times in half an hour')});
test('a phone too slow for a finer level shows 30 even frames for the rest of the drive, not before',()=>{
 for(const level of ['light','medium','hd'])for(const [real,need] of [[60,()=>17],[90,()=>25]]){
  const pace=evenPace(),plans=new Map(),drive={level,real,told:real,pace,plans},raw=phone90(need,drive);
  assert.ok(raw.late>.2,level+' '+raw.late);assert.equal(raw.every,real===60?1:2);if(real===60)assert.ok(pace.quick,'the screen shows 60');pace.settle();pace.rest();
  const r=phone90(need,{...drive,before:100,seconds:300});assert.ok(r.late<.1,level+' '+real+' late '+r.late);assert.ok(r.fps>28&&r.fps<37,'fps '+r.fps);assert.ok(r.size>.93,'size '+r.size);
  pace.rest();const free=phone90(()=>6,{...drive,before:800});assert.equal(free.every,1);assert.ok(free.fps>real-3,'fps '+free.fps)}});
test('nobody is put to 30 who shows 60 with an odd late frame, whose screen shows 30 by itself, or who has a cheaper level left',()=>{
 for(const need of [()=>9,()=>12]){const r=phone90(need,{real:60,told:60,pace:evenPace(true)});assert.equal(r.every,1);assert.ok(r.fps>54,'fps '+r.fps)}
 const p=evenPace(true);for(let i=0;i<3000;i++)assert.equal(p.due(i*1000/30,60),true);assert.equal(p.every,1);assert.ok(!p.quick);
 assert.equal(phone90(()=>15,{real:60,told:60}).every,1)});
test('a phone with a screen of 90 remembers a size for each pace and the others are left as they were',()=>{
 const keys=['poor','light','medium','hd'].flatMap(level=>[1,2].map(every=>pictureFor(level,90,false,false,false,every)));
 assert.equal(new Set([...keys,...Object.values(pictureSettings)].map(p=>p.key)).size,keys.length+Object.keys(pictureSettings).length);assert.deepEqual(keys.map(p=>p.rate),[90,45,90,45,90,45,90,45]);
 for(const hz of [0,60,120])assert.equal(pictureFor('poor',hz,false,false),pictureSettings.poor);assert.equal(pictureFor('light',90,false,true).rate,90)});
test('the cheapest graphics may get coarser than the others and keep a size of their own',()=>{
 const {poor,light}=pictureSettings;assert.notEqual(poor.key,light.key);assert.equal(pictureFor('poor'),poor);
 const q=pictureQuality(poor.lowest,1,poor.rate),cost=pixels(.09);let low=1;
 for(let i=0;i<4000;i++){q.frame(cost(q.value));low=Math.min(low,q.value)}
 assert.equal(low,.55)});
/** A phone of 60 whose graphics chip works on one frame while the next is prepared: a little too much shows as a few late frames a second.
 * `full` and `rest` are ms of the chip with and without the pixels, `busy` the share of frames for which the processor is late. The town is heavier here and lighter there. */
function chip(even,{full=14,rest=7,busy=.004,seconds=1200,hz=60,every=1,ticks=every}={}){
 const {lowest,rate}=pictureFor('poor',hz,false,false,false,every),q=pictureQuality(lowest,1,rate,false,even),tick=1000/hz;if(even)q.ticks=ticks;
 let seed=11,now=0,last=0,done=0,late=0,n=0,sizes=0;const random=()=>(seed=seed*16807%2147483647)/2147483647;
 while(now<seconds*1000){
  const dt=now-last;last=now;if(dt)q.frame(dt/1000);
  if(now>60000){n++;sizes+=q.value;if(dt>(every+.5)*tick)late++}
  const t=now/1000,town=1+.25*(Math.sin(t/17)*.5+Math.sin(t/41+2)*.3+Math.sin(t/6+4)*.2),ours=3+.6*random()+(random()<busy?30*random():0);
  done=Math.max(now+ours,done)+(rest+full*q.value**2)*town*(1+.12*(random()+random()-1));
  now=Math.max(now+every*tick,Math.ceil(Math.max(now+ours,done-every*tick)/tick-1e-6)*tick);
 }
 return {late:late/n*60,size:sizes/n}; // late frames a second
}
test('a phone gives up a little sharpness for the few frames a second that come late',()=>{
 for(const heavy of [{},{full:12,rest:5}]){
  const was=chip(false,heavy),is=chip(true,heavy);
  assert.ok(was.late>1,'without it '+was.late);assert.ok(is.late<was.late*.6,was.late+' '+is.late);assert.ok(is.size>was.size-.08,was.size+' '+is.size)}
 const strong=chip(true,{full:6,rest:4});assert.equal(strong.size,1)});
test('it sees them as well when a frame takes two or three ticks of the screen',()=>{
 for(const [hz,every] of [[60,2],[90,2],[90,3],[120,2],[120,4]])for(const [full,rest] of [[14,7],[12,5]]){
  const slower=60/hz*every,heavy={full:full*slower,rest:rest*slower,hz,every},was=chip(true,{...heavy,ticks:1}),is=chip(true,heavy);
  assert.ok(was.late>1.5,'without it '+was.late);assert.ok(is.late<was.late*.6,hz+' '+every+': '+was.late+' '+is.late);assert.ok(is.size>was.size-.08,was.size+' '+is.size);
  assert.equal(chip(true,{full:6*slower,rest:4*slower,hz,every}).size,1)}});
test('it stays sharp where the processor makes them late',()=>{
 for(const busy of [.03,.05]){const r=chip(true,{full:6,rest:4,busy});assert.ok(r.late>.8,'late '+r.late);assert.ok(r.size>.95,busy+' size '+r.size)}});
test('contact shadows go before the picture gets coarse and return only once',()=>{
 const on=effectSwitch();
 assert.equal(on(1),true);assert.equal(on(.94),true);
 assert.equal(on(.82),false);assert.equal(on(.94),false,'not until the picture is sharp again');assert.equal(on(1),true);
 assert.equal(on(.75),false);assert.equal(on(1),false,'the second time they stay away');
 assert.equal(effectSwitch()(.7),false,'a computer known to be slow starts without them');
});

test('only a computer with a fast screen aims for 140',()=>{
 for(const [level,screen,rate] of [['full',0,60],['full',60,60],['full',75,75],['full',144,140],['full',240,140],['light',120,60],['medium',120,60]])assert.equal(pictureFor(level,screen).rate,rate,level+screen);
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
test('the packed sky shows the same light to within what a screen can tell apart',()=>{
 const half=T.DataUtils.toHalfFloat,from=T.DataUtils.fromHalfFloat,data=new Uint16Array(4*600);
 for(let i=0;i<600;i++)data.set([half(2**(i/40-9)),half(2**(i/40-9)*.63),half(i%7?.2:0),half(1)],i*4);
 data.set([half(65504),half(65504),half(300),0],0);
 const t=packSky(new T.DataTexture(data,600,1,T.RGBAFormat,T.HalfFloatType)),out=t.image.data;
 assert.equal(out.byteLength*2,data.byteLength);assert.equal(t.type,T.UnsignedInt5999Type);
 for(let i=0;i<600;i++){
  const scale=2**((out[i]>>>27)-24),most=Math.max(...[0,1,2].map(k=>from(data[i*4+k])));
  for(let k=0;k<3;k++)assert.ok(Math.abs((out[i]>>>9*k&511)*scale-from(data[i*4+k]))<=most/400,i+' '+k);
 }});
test('normals are packed only where nothing bends them later',()=>{
 const still=new T.SphereGeometry(1,30,20),falls=still.clone();falls.attributes.normal.setUsage(T.DynamicDrawUsage);
 const g=new T.Group().add(new T.Mesh(still),new T.Mesh(falls)),was=still.attributes.normal.clone();packNormals(g);
 assert.ok(still.attributes.normal.array instanceof Int8Array);assert.ok(falls.attributes.normal.array instanceof Float32Array);
 for(let i=0;i<was.count;i++)assert.ok(Math.abs(was.getY(i)-still.attributes.normal.getY(i))<.005)});
test('every blade of grass in the picture is there, the others are not drawn',()=>{
 const N=40,STEP=.5,at=new Float32Array(N*N*4),all=new T.InstancedBufferAttribute(at,4);
 for(let i=0;i<N*N;i++)at.set([(i%N-N/2+.5)*STEP,0,(Math.floor(i/N)-N/2+.5)*STEP,i%5?3.5:-1],i*4);
 all.needsUpdate=true;const geo=new T.InstancedBufferGeometry();geo.setAttribute('spot',all);
 const scene=new T.Scene();scene.add(new T.Mesh(geo));const view=bladeView(scene),camera=new T.PerspectiveCamera(51,1.6,.05,700);
 camera.position.set(0,2,4);camera.lookAt(0,0,-6);camera.updateMatrixWorld();view(camera,0,0);
 const listed=()=>{const p=geo.attributes.spot.array;return new Set(Array.from({length:geo.instanceCount},(_,i)=>p[i*4]+','+p[i*4+2]))};
 let shown=listed();const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 assert.ok(shown.size<N*N*.6,'left '+shown.size);
 for(let i=0;i<N*N;i++){const [x,y,z,w]=at.subarray(i*4,i*4+4);
  if(w<0)assert.ok(!shown.has(x+','+z));
  else if(Math.hypot(x,z)<N*STEP/2*.98&&frustum.containsPoint(new T.Vector3(x,y,z)))assert.ok(shown.has(x+','+z),x+' '+z)}
 const before=geo.attributes.spot.version;view(camera,0,0);assert.equal(geo.attributes.spot.version,before,'nothing new, nothing sent');
 // Just before the list is made anew: turned and moved as far as it lets the camera go.
 for(const turn of [-.044,.044])for(const [dx,dz] of [[.41,.41],[-.41,.41],[.41,-.41],[-.41,-.41]]){
  camera.position.set(0,2,4);camera.lookAt(0,0,-6);camera.updateMatrixWorld();all.needsUpdate=true;view(camera,0,0);
  const kept=geo.attributes.spot.version;camera.position.x+=dx;camera.position.z+=dz;camera.rotateOnWorldAxis(new T.Vector3(0,1,0),turn);camera.updateMatrixWorld();
  view(camera,0,0);assert.equal(geo.attributes.spot.version,kept,'the same list');
  shown=listed();frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(let i=0;i<N*N;i++){const [x,y,z,w]=at.subarray(i*4,i*4+4);
   if(w>0&&Math.hypot(x,z)<N*STEP/2*.94&&frustum.containsPoint(new T.Vector3(x,y,z)))assert.ok(shown.has(x+','+z),'missing at the edge '+x+' '+z)}
 }
 // A phone turned on its side.
 view(camera,0,0);const narrow=geo.instanceCount;camera.aspect=2.6;camera.updateProjectionMatrix();view(camera,0,0);assert.ok(geo.instanceCount>narrow);
 at.fill(-1);all.needsUpdate=true;view(camera,0,0);assert.equal(geo.instanceCount,0)});
test('behind the haze low things go first and houses the later the taller they are',()=>{
 const scene=new T.Scene();scene.fog=new T.Fog(0,40,235);
 const put=(source,x,height)=>{const m=new T.Mesh(new T.BoxGeometry(4,height,4));m.position.x=x;m.userData.source='src/'+source+'.js';scene.add(m);return m};
 const near=put('props',200,3),sign=put('props',270,3),house=put('shops',270,8),far=put('shops',400,8),tower=put('landmarks',400,30),other=put('light',900,3);
 const thin=hazeEnd(scene);thin(0,0);assert.deepEqual([near,sign,house,far,tower,other].map(m=>m.visible),[true,false,true,false,true,true]);
 // Back again: nothing stays away, but what its own module has hidden is left alone.
 near.visible=false;thin(250,0);assert.deepEqual([near,sign,house,far].map(m=>m.visible),[false,true,true,true]);
 thin(-900,0);thin(250,0);assert.deepEqual([near,sign,house,far,tower].map(m=>m.visible),[false,true,true,true,true])});
test('instances know where they are, so another map can leave them out',()=>{
 const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),3);
 for(const [i,x] of [0,10,20].entries())mesh.setMatrixAt(i,new T.Matrix4().makeScale(2,2,2).setPosition(x,0,5));
 fit(mesh,0);for(const x of [-1,21])assert.ok(mesh.boundingSphere.containsPoint(new T.Vector3(x,1,5)));
 assert.ok(mesh.boundingSphere.radius<13);mesh.count=1;fit(mesh,0);assert.ok(mesh.boundingSphere.radius<2)});

test('the lower levels of a computer aim for 60, and 30 is only held when the player asks',()=>{
 for(const level of ['poor','light','medium']){
  const own=pictureFor(level,0,false,true);assert.equal(own.rate,60);assert.notEqual(own.key,pictureFor(level).key);assert.equal(pictureFor(level).rate,60);
  assert.equal(pictureFor(level,144,false,true).rate,140)}
 const calm=pictureFor('full',30);assert.equal(calm.rate,30);
 const q=pictureQuality(calm.lowest,1,calm.rate);for(let i=0;i<4000;i++)q.frame(1/30);assert.equal(q.value,1,'thirty pictures are no reason for a coarse one')});
test('the parts of a shadow map together hold every caster once and weigh about the same',()=>{
 const camera=new T.OrthographicCamera(-50,50,50,-50,.5,300);camera.position.z=100;camera.updateMatrixWorld();
 const all=new Casters(false).setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const make=(n,x=0)=>{const m=new T.Mesh(new T.PlaneGeometry(1,1,n,1));m.position.x=x;m.updateMatrixWorld();return m};
 const town=[400,300,90,80,70,60,50,40,30,20,10].map((n,i)=>make(n,i*4-20)),far=make(500,400),wheel=make(9);wheel.userData.moves=true;
 const work=all.divide([...town,far,wheel],4);
 assert.equal(work.reduce((a,b)=>a+b,0),2*1150);assert.equal(Math.max(...work),800,'no more than the largest one alone');
 const late=make(5),drawn=new Map();all.parts=4;
 for(all.part=0;all.part<4;all.part++)for(const o of [...town,far,wheel,late])if(all.intersectsObject(o))drawn.set(o,(drawn.get(o)||0)+1);
 assert.equal(drawn.size,town.length+1);assert.ok([...town,late].every(o=>drawn.get(o)===1));
});

/** Drives with this view: cost(share) is the time of a frame, `spent` whether fewer pixels are of no more use. */
const look=(v,cost,seconds,spent=true)=>{let t=0,sum=0,changes=0;while(t<seconds){const dt=cost(v.value);if(v.frame(dt,spent))changes++;t+=dt;sum+=dt*v.value}return {changes,average:sum/t}};
test('the haze comes nearer only when fewer pixels do not help, and no farther than needed',()=>{
 let v=viewShare();look(v,()=>1/60,300);assert.equal(v.value,1);
 v=viewShare();look(v,()=>.022,60,false);assert.equal(v.value,1,'the picture has its turn first');
 const cost=s=>Math.max(1/60,.006+.015*s);
 v=viewShare();look(v,cost,20);assert.ok(cost(v.value)<.0182&&v.value>.7,'share '+v.value);
 const r=look(v,cost,600);assert.ok(r.changes<=14,'changes '+r.changes);
 look(v,()=>1/60,900);assert.equal(v.value,1,'back when the load is gone')});
test('a screen of 30 frames keeps the far view',()=>{const r=look(viewShare(),()=>1/30,900);assert.ok(r.average>.95,'average '+r.average)});
test('Ultra+ keeps its own render scale and reconstructs until the computer needs a bigger saving',()=>{
 assert.notEqual(pictureFor('full',0,true,true,true).key,pictureFor('full',0,true).key);
 const enabled=effectSwitch(.68);
 assert(enabled(.75));assert(!enabled(.6));assert(enabled(1));
});
test('temporal samples reproject the previous view, leave the camera intact and reset on cuts and resizing',()=>{
 const camera=new T.PerspectiveCamera(54,16/9,.05,705),projection=camera.projectionMatrix.clone();
 const taa=temporal({shader:u=>u,paint:(u,t)=>assert.notEqual(u.history.value,t.texture),image:{},depth:{}});
 const render=use=>{
  taa.begin(camera,960,540);
  assert.equal(taa.resolve.reuse.value,use);
  assert.equal(camera.projectionMatrix.equals(projection),!use);
  taa.restore(camera);assert(camera.projectionMatrix.equals(projection));
  return taa.combine(camera,null);
 };
 taa.prepare(1280,720);
 const a=render(false);assert.equal(a.image.width,1280);
 camera.position.x=1;const b=render(true);
 assert.notEqual(a,b);assert.equal(taa.resolve.history.value,a);
 const here=new T.Vector3(1,0,-10).project(camera).applyMatrix4(taa.resolve.previous.value);
 assert(Math.abs(here.x-projection.elements[0]/10)<1e-8);
 camera.position.x=20;render(false);
 camera.rotation.y=1;render(false);
 taa.free();taa.prepare(800,450);assert.equal(render(false).image.width,800);taa.free();
});
test('a phone that saves power shows 30 whatever is drawn, and that is not slowness',()=>{
 const saving=pictureQuality(.7);play(saving,pixels(.005),60,1/30);assert(saving.capped);
 const slow=pictureQuality(.7);play(slow,pixels(.05),60);assert(!slow.capped);
 const fast=pictureQuality(.7);play(fast,pixels(.005),60);assert(!fast.capped)});

test('a hot iPhone that misses some of its 30 turns is not taken for a slow one',()=>{
 // Real iPhone 402x874 with the cheapest graphics: 24 frames a second, 2 % under 26 ms, 20 % to 35, 68 % to 50 and the rest longer, however few pixels were drawn.
 // An older one that could not keep up had as many long frames, but 7 % quick ones.
 const drive=(quick,saver)=>{let seed=5,capped=0,n=0;const q=pictureQuality(.7,1,60,false,true,saver);
  for(let t=0;t<90;n++){seed=seed*16807%2147483647;const r=seed/2147483647,dt=r<quick?.0167:r<quick+.2?.0333:r<.93?.043:.06;q.frame(dt);t+=dt;if(t>30&&q.capped)capped+=dt}return capped/60};
 assert(drive(.01,true)>.8,'hot '+drive(.01,true));assert.equal(drive(.01,false),0,'only Safari tells so');assert(drive(.12,true)<.1,'too much for it '+drive(.12,true));
 const heavy=pictureQuality(.7,1,60,false,true,true);play(heavy,pixels(.037),60);assert(!heavy.capped,'fewer pixels help');
});

test('Ultra+ keeps full sharpness after a brief load but still scales down under sustained load',()=>{
 const old=pictureQuality(.5),guarded=pictureQuality(.5,1,60,true);
 for(let i=0;i<60;i++){
  const dt=i<12?1/30:1/60;
  old.frame(dt);guarded.frame(dt);
 }
 assert(old.value<1);assert.equal(guarded.value,1);
 for(let i=0;i<60;i++)guarded.frame(i<12?1/30:1/60);
 assert(guarded.value<1,'recurring bursts still trigger a resize');
 const slow=pictureQuality(.5,1,60,true);
 for(let i=0;i<60;i++)slow.frame(i<48?1/30:1/60);
 assert(slow.value<1);
});
test('Ultra+ reuses both display textures at a new internal scale but discards the old samples',()=>{
 const camera=new T.PerspectiveCamera(),taa=temporal({shader:u=>u,paint(){},image:{},depth:{}});
 const next=(w,h)=>{taa.begin(camera,w,h);taa.restore(camera);return taa.combine(camera,null)};
 taa.prepare(1920,1080);
 const a=next(1920,1080),b=next(1920,1080);
 assert(taa.resolve.reuse.value);
 taa.prepare(1920,1080);
 assert.equal(next(1536,864),a);assert(!taa.resolve.reuse.value);
 assert.equal(next(1536,864),b);
 taa.prepare(1280,720);
 assert.notEqual(next(1280,720),a);assert(!taa.resolve.reuse.value);taa.free();
});
test('Ultra+ reacts to repeated misses at the selected rate and eases back in stages',()=>{
 for(const rate of [30,60,120,140]){
  const guard=frameBudget(rate),step=1/rate;
  for(let i=0;i<rate*6;i++)guard.frame(step);
  assert.equal(guard.slices,5,'without a timer do not speculate about spare capacity');
  guard.frame(.6);guard.frame(2*step);
  for(let i=0;i<9;i++)guard.frame(step);
  assert.equal(guard.slices,5);
  for(let i=0;i<3;i++)guard.frame(2*step);
  assert.equal(guard.slices,4);
  for(let i=0;i<rate;i++)guard.frame(2*step);
  assert.equal(guard.slices,3);assert.equal(guard.reflectionDelay,1/24);
  for(let i=0;i<rate*3+2;i++)guard.frame(step);
  assert.equal(guard.slices,4);
  for(let i=0;i<rate*4;i++)guard.frame(step);
  assert.equal(guard.slices,5);
 }
});
test('Ultra+ can spend spare GPU time at full resolution and back off before a missed frame',()=>{
 const guard=frameBudget(60),tick=1/60;
 const run=(seconds,full)=>{for(let i=0;i<60*seconds;i++)guard.frame(tick,i%7?0:.010,full)};
 run(5,false);assert.equal(guard.slices,5);
 run(1,true);assert.equal(guard.slices,5);
 run(5,true);assert.equal(guard.slices,6);
 guard.frame(tick,.016);assert.equal(guard.slices,6);
 guard.frame(tick,.016);assert.equal(guard.slices,5);
 run(5,true);assert.equal(guard.slices,6);
 for(let i=0;i<21;i++)guard.frame(tick);
 assert.equal(guard.slices,5,'stale readings no longer justify more work');
 guard.frame(tick,.016);guard.rest();guard.frame(tick,.016);assert.equal(guard.slices,5);
});
test('Ultra+ immediately reverses an expensive boost and waits longer to retry',()=>{
 const guard=frameBudget(60),tick=1/60;
 const spare=n=>{for(let i=0;i<n;i++)guard.frame(tick,i%7?0:.01)};
 spare(242);assert.equal(guard.slices,6);
 for(let i=0;i<8;i++)guard.frame(i===0||i===4||i===7?tick*1.2:tick);
 assert.equal(guard.slices,5);
 spare(300);assert.equal(guard.slices,5);
 spare(185);assert.equal(guard.slices,6);
});
test('GPU timer has one outstanding query, never reads a pending result and ignores disjoint times',()=>{
 assert.equal(gpuSample({getExtension:()=>null}),null);
 let active=false,ready=false,broken=false,starts=0,reads=0;
 const gl={getExtension:()=>({TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2}),createQuery:()=>({}),
  QUERY_RESULT_AVAILABLE:3,QUERY_RESULT:4,getParameter:()=>broken,
  beginQuery(){assert(!active);active=true;starts++},endQuery(){assert(active);active=false},
  getQueryParameter(q,k){if(k===3)return ready;assert(ready);reads++;return 10e6}};
 const timer=gpuSample(gl),step=()=>{const t=timer.read();timer.begin();timer.end();return t};
 for(let i=0;i<8;i++)assert.equal(step(),0);
 assert.equal(starts,1);ready=true;assert.equal(step(),.01);
 broken=true;for(let i=0;i<10;i++)assert.equal(step(),0);
 assert.equal(reads,1);
 broken=false;for(let i=0;i<20&&starts<4;i++)step();assert.equal(starts,4);
 timer.rest();for(let i=0;i<4;i++)assert.equal(step(),0);
 assert(!active);
});

test('Ultra on a fast screen stays sharp and keeps its shadows, the levels below may still go coarser',()=>{
 for(const plus of [false,true]){
  const {lowest,rate}=pictureFor('full',144,true,true,plus);assert.equal(rate,140);assert.equal(lowest,.75);
  const q=pictureQuality(lowest,.5,rate,plus),on=effectSwitch(.68);let effects=true;
  for(let i=0;i<9000;i++){q.frame(pixels(.012)(q.value));effects&&=on(q.value);assert.ok(q.value>=.75)}
  assert.ok(effects);
 }
 // With 140 on a screen of 180 the picture got sharper until every fifth frame stayed twice as long.
 for(const [ultra,hz,rate] of [[true,165,160],[true,180,175],[true,240,140],[false,180,140]])assert.equal(pictureFor('full',hz,ultra,true).rate,rate);
 assert.equal(pictureFor('full',144).lowest,.55)});
