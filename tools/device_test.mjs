import test from 'node:test';
import assert from 'node:assert/strict';
import {isXbox} from '../src/xbox.js';
import {cardHelp,graphicsKinds,isIOS17} from '../src/graphics-choice.js';
import {gameContext,drawsAgain,pictureBack} from '../src/webgl.js';
import {basicFor,below,builtIn,hdFor,fallAt,newerPhone,onceADay,phoneDied,sceneWatch,crashedFrom,levelFor,middlingCard,modestCard,nameOf,noCard,setAside,oldCard,poorFor,plusFor,slowWatch,unevenWatch,wellWatch,strongCard,thriftyFor,ultraFor,weakCard} from '../src/device.js';
const android={touch:true,agent:'Mozilla/5.0 (Linux; Android 10; K) Chrome/140',memory:8,cores:8,now:1e12};
test('an ordinary Android phone gets the middle level',()=>{
 assert.equal(levelFor(android),'medium');assert.equal(levelFor({...android,memory:4}),'medium');
 assert.equal(levelFor({...android,memory:undefined}),'medium')});
test('weak phones, iPhones and phones that were too slow stay light',()=>{
 for(const odd of [{memory:2},{cores:4},{agent:'iPhone',memory:undefined},{slow:1e12-864e5}])assert.equal(levelFor({...android,...odd}),'light');
 assert.equal(levelFor({...android,slow:1e12-8*864e5}),'medium')});
test('the chip tells a cheap phone from an ordinary one',()=>{
 for(const name of ['PowerVR Rogue GE8320','ANGLE (Imagination Technologies, PowerVR Rogue GE8300, OpenGL ES 3.2)','Mali-G31','Mali-T830','Mali-400 MP','ANGLE (ARM, Mali-T720, OpenGL ES 3.1)','Adreno (TM) 306','Adreno (TM) 505','ANGLE (Qualcomm, Adreno (TM) 506, OpenGL ES 3.2)','Mali-G52 MC2','Mali-G57','ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2)','Mali-G68','Adreno (TM) 610','ANGLE (Qualcomm, Adreno (TM) 619, OpenGL ES 3.2)'])assert(weakCard(name),name);
 for(const name of ['Mali-G310','Mali-G510','Mali-G610','Mali-G76','Mali-G715','ANGLE (ARM, Mali-G78, OpenGL ES 3.2)','Adreno (TM) 620','Adreno (TM) 650','Adreno (TM) 740','Adreno (TM) 830','PowerVR Rogue GM9446','Apple GPU','Xclipse 920',''])assert(!weakCard(name),name);
 // The middle phones begin with the light level, but not with the cheapest.
 for(const name of ['Samsung Xclipse 530','ANGLE (Samsung Electronics Co., Ltd., Samsung Xclipse 540, OpenGL ES 3.2)','Adreno (TM) 710','ANGLE (Qualcomm, Adreno (TM) 710, OpenGL ES 3.2)','Mali-G72','Mali-G76','ANGLE (ARM, Mali-G77, OpenGL ES 3.2)']){
  const phone={...android,card:()=>name};assert(middlingCard(name));assert.equal(levelFor(phone),'light');assert(!poorFor({...phone,level:'light'}));
  assert.equal(levelFor({...phone,choice:'videja'}),'medium')}
 for(const name of ['Xclipse 920','Samsung Xclipse 940','Mali-G78','Mali-G710','Mali-G715','Adreno (TM) 740'])assert.equal(levelFor({...android,card:()=>name}),'medium',name);
 // Eight cores and four gigabytes, but a chip that cannot draw the middle level.
 const cheap={...android,memory:4,card:()=>'PowerVR Rogue GE8320'};
 assert.equal(levelFor(cheap),'light');assert(poorFor({...cheap,level:'light'}))});
test('only weak phones and those that were too slow with the light level get the cheapest graphics',()=>{
 const phone={...android,level:'light',card:()=>'Mali-G78'};
 assert(!poorFor(phone));assert(poorFor({...phone,memory:2}));assert(poorFor({...phone,cores:4}));assert(!poorFor({...phone,memory:undefined}));
 const iphone={...phone,agent:'iPhone',memory:undefined,cores:4};
 assert(!poorFor(iphone));assert(poorFor({...iphone,slow:1e12-864e5}));assert(!poorFor({...iphone,slow:1e12-8*864e5}));
 for(const level of ['medium','full'])assert(!poorFor({...phone,memory:2,level}))});
test('the player of a phone can choose, and the address decides before that',()=>{
 for(const [choice,level,poor] of [['atra','light',true],['viegla','light',false],['videja','medium',false]]){
  assert.equal(levelFor({...android,memory:2,slow:1e12,choice}),level);assert.equal(poorFor({...android,memory:2,slow:1e12,level,choice}),poor)}
 assert.equal(levelFor({...android,query:'?atrs',choice:'videja'}),'light');assert(poorFor({...android,level:'light',query:'?ziema&atrs'}));
 assert(!poorFor({...android,memory:2,level:'light',query:'?viegls',choice:'atra'}));});
test('HD is a manual phone choice and keeps the usual town for each platform',()=>{
 for(const ios of [true,false]){
  const phone={...android,agent:ios?'iPhone':android.agent,choice:'hd'};
  const level=levelFor(phone),hd=hdFor(phone),kinds=graphicsKinds('',true,!ios);
  assert.equal(level,ios?'light':'medium');assert(!poorFor({...phone,level}));assert(hd);
  assert.equal(nameOf({level,hd}),'hd');assert.equal(kinds.at(-1),'hd');
  assert.equal(below('hd',ios),kinds.at(-2));assert.equal(kinds.includes('videja'),!ios);
  assert(!hdFor({...phone,choice:''}));
  for(const query of ['?atrs','?viegls','?videjs','?pilns','?ultra'])assert(!hdFor({...phone,query}));
 }
 assert(!graphicsKinds('',false).includes('hd'));assert(!hdFor({choice:'hd'}));
});
test('a computer gets everything and the address can force a level',()=>{
 assert.equal(levelFor({}),'full');
 for(const [q,l] of [['?viegls','light'],['?atrs','light'],['?ziema&videjs','medium'],['?pilns','full']])assert.equal(levelFor({...android,query:q}),l)});
test('only a long spell under 27 frames counts as too slow',()=>{
 const run=(dt,seconds)=>{let n=0;const w=slowWatch(()=>n++);for(let t=0;t<seconds;t+=dt)w(dt);return n};
 assert.equal(run(1/20,60),1);assert.equal(run(1/20,15),0);assert.equal(run(1/30,600),0);assert.equal(run(1/60,600),0);
 const known=(dt,hz)=>{let n=0;const w=slowWatch(()=>n++);for(let t=0;t<60;t+=dt)w(dt,hz);return n};
 assert.equal(known(1/40,60),1,'not smooth on a screen of 60');assert.equal(known(1/55,60),0);assert.equal(known(1/30,30),0);assert.equal(known(1/40,0),0)});
test('a computer with a screen of 60 gets lighter graphics also when every eighth frame is late for minutes',()=>{
 // Real computer with a Radeon RX Vega 10 and medium graphics: 86 % of the frames took one tick and 13 % two, 326 hitches a minute at 52 frames. The light ones had 1 % and 38.
 // It was played for two minutes at a time, so `pages` are loaded one after another.
 const drive=(share,seconds,{hz=60,pages=1,spell=()=>true,keep=null}={})=>{let seed=9,said=0,at=null,time=0,saved=keep||0;const kept={read:()=>saved,write(s){saved=s}};
  for(let page=0;page<pages;page++){const w=unevenWatch(()=>{said++;at??=time},kept);
   for(let t=0;t<seconds;){seed=seed*16807%2147483647;const dt=spell(time)&&seed/2147483647<share?1/30:1/60;w(dt,hz);t+=dt;time+=dt}}return {said,at,saved}};
 const vega=drive(.135,600);assert.equal(vega.said,1);assert.ok(vega.at>110&&vega.at<240,'after '+vega.at);
 const short=drive(.135,100,{pages:3});assert.equal(short.said,1,'the count goes on after a loading');
 assert.equal(drive(.135,300,{keep:vega.saved}).said,0,'not said again soon');
 for(const [why,r] of [['the light ones',drive(.01,1800)],['one in fourteen',drive(.07,1800)],['a minute in town',drive(.135,1800,{spell:t=>t%300<60})],
  ['nobody knows the screen',drive(.135,600,{hz:0})],['a fast screen',drive(.135,600,{hz:144})]])assert.equal(r.said,0,why)});
test('only a strong graphics card, the settings or the address give ultra',()=>{
 for(const name of ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 (0x00002484) Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (AMD, AMD Radeon RX 6800 XT Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (NVIDIA, NVIDIA GeForce GTX 1080 Ti Direct3D11)','NVIDIA GeForce GTX 980, or similar','ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Max, Unspecified Version)'])assert(strongCard(name),name);
 for(const name of ['ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)','ANGLE (NVIDIA, NVIDIA GeForce GTX 750 Ti Direct3D11)','ANGLE (AMD, AMD Radeon RX 550 Direct3D11)','ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device), SwiftShader driver)',''])assert(!strongCard(name),name);
 const card=()=>'RTX 4080',now=1e12;
 assert(ultraFor({card,now}));assert(!ultraFor({card,now,level:'light'}));assert(!ultraFor({card,now,query:'?pilns'}));
 assert(!ultraFor({card,now,slow:now-864e5}));assert(ultraFor({card,now,slow:now-864e5,choice:'ultra'}));assert(!ultraFor({card,now,choice:'pilna'}));
 assert(ultraFor({now,query:'?ultra'}));assert(!ultraFor({now,card(){return ''}}))});

test('the player of a computer can choose every level',()=>{
 for(const [choice,name] of [['atra','atra'],['viegla','viegla'],['videja','videja'],['pilna','pilna'],['ultra','ultra']]){
  const level=levelFor({choice});assert.equal(nameOf({level,poor:poorFor({level,choice}),ultra:ultraFor({level,choice})}),name)}});
test('a computer with an old card or one that was too slow gets the middle, and after that the light one',()=>{
 for(const name of ['ANGLE (Intel, Intel(R) HD Graphics 4000 Direct3D11 vs_5_0 ps_5_0)','ANGLE (NVIDIA, NVIDIA GeForce GT 730 Direct3D11)','ANGLE (AMD, AMD Radeon HD 7700 Series Direct3D11)','ANGLE (AMD, AMD Radeon(TM) R5 Graphics Direct3D11)'])assert(oldCard(name),name);
 for(const name of ['ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)','ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11)','NVIDIA GeForce GTX 980, or similar','ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Direct3D11)','ANGLE (AMD, AMD Radeon RX 580 Direct3D11)','Apple M2',''])assert(!oldCard(name),name);
 const now=1e12,day=864e5;
 assert.equal(levelFor({now,card:()=>'GeForce GT 730'}),'medium');assert.equal(levelFor({now,card:()=>'GeForce GT 730',choice:'pilna'}),'full');
 assert.equal(levelFor({now,slow:now-day}),'medium');assert.equal(levelFor({now,slow:now-8*day}),'full');assert.equal(levelFor({now,slow:now-day,slower:now-day}),'light')});
test('what is built into an Intel processor begins with the cheapest graphics, and so does a computer too slow for the light ones',()=>{
 const now=1e12,day=864e5,start=o=>{const level=levelFor({now,...o,slow:0,slower:o.slower||0});return nameOf({level,poor:poorFor({now,...o,level})})};
 for(const name of ['ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (Intel, Intel(R) UHD Graphics 605 Direct3D11)','ANGLE (Intel, Intel(R) HD Graphics 630 Direct3D11)','Mesa Intel(R) UHD Graphics 620 (KBL GT2)']){
  const card=()=>name;assert(builtIn(name),name);assert.equal(start({card}),'atra');
  for(const choice of ['viegla','videja','pilna'])assert.equal(start({card,choice}),choice,'the player has the last word')}
 for(const name of ['ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11)','ANGLE (Intel, Intel(R) Arc(TM) A750 Graphics Direct3D11)','Intel(R) HD Graphics 400, or similar','ANGLE (AMD, AMD Radeon(TM) Vega 8 Graphics Direct3D11)','ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 Direct3D11)','Apple M2',''])assert(!builtIn(name),name);
 assert.equal(start({slower:now-day}),'viegla');
 const last={now,slower:now-day},level=levelFor(last);assert(poorFor({now,level,slow:now-day}));assert(!poorFor({now,level,slow:now-8*day}));assert(!poorFor({now,level:'medium',slow:now-day}))});
test('a faster card that is built in begins with the middle level drawn the cheap way, and is never taken for a strong one',()=>{
 const now=1e12,day=864e5,start=o=>{const all={now,...o},level=levelFor(all);return nameOf({level,poor:poorFor({...all,level,slow:0}),ultra:ultraFor({...all,level,slow:0})})};
 for(const name of ['ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (Intel, Intel(R) Iris(R) Plus Graphics Direct3D11)','ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)',
  'ANGLE (AMD, AMD Radeon(TM) RX Vega 10 Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (AMD, AMD Radeon(TM) Vega 8 Graphics Direct3D11)','ANGLE (AMD, AMD Radeon(TM) 610M Direct3D11)','AMD Radeon Graphics (radeonsi, renoir, LLVM 17.0.6)']){
  const card=()=>name;assert(modestCard(name),name);assert(!strongCard(name),name);assert.equal(start({card}),'videja',name);assert(thriftyFor({level:'medium',card}));
  assert.equal(start({card,slower:now-day}),'viegla');for(const choice of ['viegla','pilna','ultra'])assert.equal(start({card,choice}),choice,'the player has the last word')}
 for(const name of ['ANGLE (AMD, AMD Radeon RX Vega Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (AMD, Radeon RX Vega 64 Direct3D11)','ANGLE (AMD, AMD Radeon RX 6600 Direct3D11)','Radeon R9 200 Series, or similar'])assert(!modestCard(name),name);
 for(const name of ['ANGLE (AMD, AMD Radeon 780M Graphics Direct3D11)','ANGLE (AMD, AMD Radeon(TM) 740M Graphics Direct3D11)','ANGLE (NVIDIA, NVIDIA GeForce GTX 750 Ti Direct3D11)','Apple M2','']){assert(!modestCard(name),name);assert.equal(start({card:()=>name}),'pilna',name)}
 assert(strongCard('ANGLE (AMD, Radeon RX Vega 64 Direct3D11)'))});
test('a browser without a graphics card begins with the cheapest graphics whatever was chosen for the card, and gives that back with the card',()=>{
 const now=1e12,none='ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)',real='ANGLE (NVIDIA, NVIDIA GeForce GT 1030 Direct3D11)';
 const start=(name,choice)=>{const o={now,choice,card:()=>name},level=levelFor(o);return nameOf({level,poor:poorFor({...o,level}),ultra:ultraFor({...o,level}),plus:plusFor(o)})};
 for(const name of [none,'Microsoft Basic Render Driver','llvmpipe (LLVM 15.0.7, 256 bits)','ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device), SwiftShader driver)']){assert(noCard(name,false),name);assert(!oldCard(name));assert.equal(start(name,''),'atra')}
 for(const name of [real,''])assert(!noCard(name,false),name);
 assert(!noCard('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device), SwiftShader driver)',true),'the game that is only tested draws all of the town');
 for(const [agent,address] of [['Chrome/140.0 Safari/537.36','chrome://settings/system'],['Chrome/140.0 Safari/537.36 Edg/140.0','edge://settings/system'],['Chrome/140.0 Safari/537.36 OPR/120.0','opera://settings/system'],['Gecko/20100101 Firefox/146.0','about:preferences']])assert.equal(cardHelp(agent).address,address);
 let state={choice:'ultraplus',kept:null};const next=name=>state=setAside(name,state.choice,state.kept);
 assert.deepEqual(next(real),{choice:'ultraplus',kept:null});assert.deepEqual(next(none),{choice:'',kept:'ultraplus'});assert.equal(start(none,state.choice),'atra');
 state.choice='viegla';assert.deepEqual(next(none),{choice:'viegla',kept:'ultraplus'},'what he picks meanwhile counts');assert.equal(start(none,state.choice),'viegla');
 assert.deepEqual(next(''),{choice:'viegla',kept:'ultraplus'},'nobody knows the card');assert.deepEqual(next(real),{choice:'ultraplus',kept:null});
 state={choice:'',kept:null};next(none);assert.deepEqual(state,{choice:'',kept:''});assert.deepEqual(next(real),{choice:'',kept:null})});
test('a mark left behind is a crash, but not that of another window still open',()=>{
 const now=1e12,mark=(who,ago)=>JSON.stringify([who,now-ago]);
 assert(crashedFrom(mark('a',1000),'a',now),'the same tab');assert(crashedFrom(mark('b',60000),'a',now),'the computer went down');
 assert(!crashedFrom(mark('b',3000),'a',now),'a second window');for(const odd of [null,undefined,'','{}','[1]'])assert(!crashedFrom(odd,'a',now),String(odd));
 assert.equal(below('ultra'),'pilna');assert.equal(below('pilna'),'videja');assert.equal(below('viegla'),'atra');assert.equal(below('atra'),'')});
test('a phone that has died in the acted scene does not get it again, one that was only closed does',()=>{
 const kept=new Map(),store={getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v),removeItem:k=>kept.delete(k)};
 const page=()=>{const p={hidden:false,addEventListener(_,f){p.turn=on=>{p.hidden=on;f()}}};return p};
 const seen=sceneWatch(store,page());assert(seen.begin());seen.end();assert(sceneWatch(store,page()).begin(),'seen to the end');
 assert(!sceneWatch(store,page()).begin(),'died in the middle');kept.clear();
 const p=page(),away=sceneWatch(store,p);assert(away.begin());p.turn(true);assert(sceneWatch(store,page()).begin(),'closed in the background');
 assert(sceneWatch({getItem(){throw Error('no')}},page()).begin(),'without storage it is simply shown')});
test('a phone whose page has died is told apart from one whose game was swept away',()=>{
 const now=1e12,mark=(who,ago)=>JSON.stringify([who,now-ago,1]);
 assert.equal(phoneDied(mark('a',7000),'a',now),'died','the browser has started it again');
 assert.equal(phoneDied(mark('a',3600e3),'a',now),'strike','the same tab, much later');
 assert.equal(phoneDied(mark('b',3600e3),'a',now),'strike','a new tab');assert.equal(phoneDied(mark('b',3600e3),'a',now,now-7200e3),'died','twice in a day');
 assert.equal(phoneDied(mark('b',3600e3),'a',now,now-2*864e5),'strike');assert.equal(phoneDied(mark('b',3000),'a',now),'','a second window');
 for(const odd of [null,undefined,'','{}','[1]'])assert.equal(phoneDied(odd,'a',now),'',String(odd))});
test('Ultra+ is opt-in on computers and falls back to Ultra',()=>{
 const choice='ultraplus',query='?lietus&ultraplus';
 assert(!plusFor({card:()=>'NVIDIA RTX 5060'}));
 assert(!plusFor({choice,query:'?ultra'}));assert(!plusFor({choice,query:'?pilns'}));
 assert(!plusFor({...android,query}));assert.equal(levelFor({...android,query}),'medium');
 for(const device of [{choice},{query,choice:'atra'}]){
  const level=levelFor(device),ultra=ultraFor({...device,level}),plus=plusFor(device);
  assert(ultra&&plus);assert.equal(nameOf({level,ultra,plus}),choice);
 }
 assert.equal(below(choice),'ultra');
});
test('Xbox Edge starts light unless the player picked a level',()=>{
 const agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox One) Chrome/133.0 Edg/133.0';
 assert.equal(levelFor({agent}),'light');
 assert.equal(levelFor({query:'?ziema&xbox'}),'light');
 assert.equal(levelFor({query:'?istaba=XBOX'}),'full');
 assert.equal(levelFor({agent,choice:'videja'}),'medium');
 assert.equal(levelFor({agent,query:'?xbox&pilns'}),'full');
});

test('Edge can see the Xbox pointer as coarse without a touch screen',()=>{
 const edge='Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/133.0 Edg/133.0';
 assert.equal(isXbox(edge,'',true,0),true);
 assert.equal(isXbox(edge,'',true,5),false);
 assert.equal(isXbox(edge,'',false,0),false);
 assert.equal(isXbox(edge,'',false,0,'Xbox'),true);
 assert.equal(isXbox(android.agent,'',true,0),false);
 assert.equal(isXbox(edge,'?istaba=XBOX'),false);
 assert.equal(isXbox(edge,'?Xbox'),true);
 assert.equal(levelFor({agent:edge,consoleMode:true}),'light');
});
test('Xbox keeps a working WebGL 2 context and retries refused attributes only once',()=>{
 const gl={},calls=[];
 const canvas={getContext(kind,options){calls.push([kind,options]);return options?null:gl}};
 assert.equal(gameContext(canvas,{antialias:true,xbox:true}),gl);
 assert.deepEqual(calls,[['webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'}],['webgl2',undefined]]);
 let attempts=0;
 assert.equal(gameContext({getContext(){attempts++;return gl}},{antialias:false,xbox:true}),gl);
 assert.equal(attempts,1);
 assert.equal(gameContext({getContext(){throw Error()}},{antialias:false,xbox:true}),null);
 assert.equal(gameContext({getContext:()=>null},{antialias:false,xbox:true}),null);
});
test('iOS 17 in Safari, on the home screen and on an iPad in desktop mode',()=>{
 const phone='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148';
 const mac='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) Version/17.6 Safari/605.1.15';
 assert(isIOS17(phone));assert(isIOS17(phone.replace('17_0','17_7_2')+' Safari/604.1'));
 assert(isIOS17('Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X)'));
 assert(isIOS17(mac,5));assert(!isIOS17(mac,0));
 for(const agent of [android.agent,phone.replace('17_0','18_0'),mac.replace('17.6','16.6')])assert(!isIOS17(agent,5));
});
test('iOS keeps the first usable WebGL 2 context or reports loss to phone recovery',()=>{
 const gl={},calls=[];
 const canvas={getContext(kind,options){calls.push([kind,options]);if(options?.powerPreference)throw Error();return gl}};
 assert.equal(gameContext(canvas,{antialias:false,xbox:false}),gl);
 assert.deepEqual(calls.map(c=>c[0]),['webgl2','webgl2']);
 assert.deepEqual(calls[1][1],{antialias:false});
 assert.equal(gameContext({getContext:(kind,options)=>options?null:gl},{antialias:false,xbox:false}),gl);
 assert.throws(()=>gameContext({getContext:()=>null},{antialias:false,xbox:false}),/WebGL context/);
});
test('a phone that was too slow once gets another try after a day, twice only after a week',()=>{
 const day=864e5,now=1e12,poor=(at,then)=>then-at<7*day;
 const first=fallAt(0,now);assert(poor(first,now)&&poor(first,now+.9*day)&&!poor(first,now+1.1*day));
 const again=fallAt(first,now+3*day);assert(poor(again,now+9*day)&&!poor(again,now+10.1*day));
 const later=fallAt(first,now+30*day);assert(!poor(later,now+31.1*day),'long ago is forgotten')});
test('only an iPhone from the 12 on draws more points',()=>{
 const phone=(width,height,ratio=3,apple=true)=>newerPhone({apple,ratio,width,height});
 assert(phone(390,844));assert(phone(844,390),'lying');assert(phone(430,932));
 for(const old of [[375,812],[414,896,2],[375,667,2],[820,1180,2]])assert(!phone(...old),old.join());
 assert(!phone(412,915,3,false),'an Android phone')});
test('a phone put to the cheapest graphics shows once in three weeks that it can do more',()=>{
 const day=864e5,now=1e12,run=(last,dt,whole,seconds=400)=>{let n=0;const w=wellWatch(()=>n++,last,()=>now);for(let t=0;t<seconds;t+=dt)w(dt,whole);return n};
 assert.equal(run(0,1/60,true),1);assert.equal(run(0,1/60,true,200),0,'five minutes, not a good moment');
 assert.equal(run(0,1/60,false),0,'not with a coarse picture');assert.equal(run(0,1/45,true),0);assert.equal(run(0,1/30,true),0);
 assert.equal(run(now-20*day,1/60,true),0);assert.equal(run(now-22*day,1/60,true),1);
 // The next failure after such a try counts as the second one: the whole week.
 const kept=now-7*day,again=fallAt(kept,now+1e6);assert.equal(again,now+1e6)});

test('a computer waits for the 3D view the browser has taken away, but not for ever',async()=>{
 let asked=0,slept=0;const sleep=async ms=>{slept+=ms};
 assert.equal(await pictureBack({draws:()=>++asked===4,sleep}),true);assert.equal(slept,20000);
 slept=0;assert.equal(await pictureBack({draws:()=>false,sleep}),false);assert.equal(slept,180000);
 assert.equal(drawsAgain(()=>({getContext:()=>null})),false);assert.equal(drawsAgain(()=>({getContext(){throw Error()}})),false);
 let freed=0;assert.equal(drawsAgain(()=>({getContext:()=>({isContextLost:()=>false,getExtension:()=>({loseContext(){freed++}})})})),true);assert.equal(freed,1)});
test('the simplest graphics are only for who asks, by the settings or the address',()=>{
 const of=o=>{const level=levelFor(o),poor=poorFor({...o,level});return [level,poor,basicFor(o),nameOf({level,poor,basic:basicFor(o)})].join()};
 for(const o of [{touch:true,choice:'vienkarsa'},{choice:'vienkarsa'},{...android,choice:'vienkarsa'},{touch:true,query:'?vienkarss'}])assert.equal(of(o),'light,true,true,vienkarsa');
 assert.equal(of({touch:true,choice:'atra'}),'light,true,false,atra');assert(!basicFor({choice:'vienkarsa',query:'?viegls'}));
 assert.equal(below('vienkarsa'),'');assert.equal(below('atra'),'');assert(graphicsKinds('',true,false).includes('vienkarsa'))});

test('only the middle level of a computer with a built-in card is drawn the cheap way',()=>{
 const card=()=>'ANGLE (Intel, Intel(R) UHD Graphics (0x00009BC4) Direct3D11 vs_5_0 ps_5_0, D3D11)',strong=()=>'ANGLE (NVIDIA, NVIDIA GeForce RTX 5060 Direct3D11)';
 assert(thriftyFor({level:'medium',card}));for(const level of ['light','full'])assert(!thriftyFor({level,card}));
 assert(!thriftyFor({level:'medium',card:strong}));assert(!thriftyFor({level:'medium',touch:true,card}));
 assert(thriftyFor({level:'medium',query:'?videjs&iebuveta',card:strong}))});
test('what only the player can change is told once a day, each thing on its own',()=>{
 const kept={},was=globalThis.localStorage;Object.defineProperty(globalThis,'localStorage',{configurable:true,writable:true,value:{getItem:k=>kept[k]??null,setItem(k,v){kept[k]=String(v)}}});
 try{const now=1.8e12,hour=36e5;assert(onceADay('a',now));assert(!onceADay('a',now+hour));assert(onceADay('b',now+hour));assert(onceADay('a',now+25*hour))}
 finally{Object.defineProperty(globalThis,'localStorage',{configurable:true,writable:true,value:was})}
 assert(onceADay('a'),'also where nothing can be kept')});
