import test from 'node:test';
import assert from 'node:assert/strict';
import {isXbox} from '../src/xbox.js';
import {graphicsKinds,isIOS17} from '../src/graphics-choice.js';
import {gameContext} from '../src/webgl.js';
import {below,hdFor,fallAt,newerPhone,phoneDied,sceneWatch,crashedFrom,levelFor,nameOf,oldCard,poorFor,plusFor,slowWatch,wellWatch,noCard,smallCard,softFor,strongCard,tinyCard,ultraFor,weakCard} from '../src/device.js';
const android={touch:true,agent:'Mozilla/5.0 (Linux; Android 10; K) Chrome/140',memory:8,cores:8,now:1e12};
test('an ordinary Android phone gets the middle level',()=>{
 assert.equal(levelFor(android),'medium');assert.equal(levelFor({...android,memory:4}),'medium');
 assert.equal(levelFor({...android,memory:undefined}),'medium')});
test('weak phones, iPhones and phones that were too slow stay light',()=>{
 for(const odd of [{memory:2},{cores:4},{agent:'iPhone',memory:undefined},{slow:1e12-864e5}])assert.equal(levelFor({...android,...odd}),'light');
 assert.equal(levelFor({...android,slow:1e12-8*864e5}),'medium')});
test('the chip tells a cheap phone from an ordinary one',()=>{
 for(const name of ['PowerVR Rogue GE8320','ANGLE (Imagination Technologies, PowerVR Rogue GE8300, OpenGL ES 3.2)','Mali-G31','Mali-T830','Mali-400 MP','ANGLE (ARM, Mali-T720, OpenGL ES 3.1)','Adreno (TM) 306','Adreno (TM) 505','ANGLE (Qualcomm, Adreno (TM) 506, OpenGL ES 3.2)'])assert(weakCard(name),name);
 for(const name of ['Mali-G52 MC2','Mali-G57','Mali-G310','Mali-G715','ANGLE (ARM, Mali-G78, OpenGL ES 3.2)','Adreno (TM) 610','Adreno (TM) 650','Adreno (TM) 740','Adreno (TM) 830','PowerVR Rogue GM9446','Apple GPU','Xclipse 920',''])assert(!weakCard(name),name);
 // Eight cores and four gigabytes, but a chip that cannot draw the middle level.
 const cheap={...android,memory:4,card:()=>'PowerVR Rogue GE8320'};
 assert.equal(levelFor(cheap),'light');assert(poorFor({...cheap,level:'light'}))});
test('only weak phones and those that were too slow with the light level get the cheapest graphics',()=>{
 const phone={...android,level:'light',card:()=>'Mali-G57'};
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
 for(const name of ['Intel(R) HD Graphics 400, or similar','ANGLE (AMD, AMD Radeon(TM) Vega 8 Graphics Direct3D11)','ANGLE (AMD, AMD Radeon(TM) RX Vega 10 Graphics Direct3D11)','ANGLE (NVIDIA, NVIDIA GeForce GT 730 Direct3D11)','ANGLE (AMD, AMD Radeon HD 7700 Series Direct3D11)','ANGLE (AMD, AMD Radeon(TM) R5 Graphics Direct3D11)'])assert(oldCard(name),name);
 for(const name of ['ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)','ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11)','NVIDIA GeForce GTX 980, or similar','ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Direct3D11)','ANGLE (AMD, AMD Radeon RX 580 Direct3D11)','Apple M2',''])assert(!oldCard(name),name);
 const now=1e12,day=864e5;
 assert.equal(levelFor({now,card:()=>'NVIDIA GeForce GT 730'}),'medium');assert.equal(levelFor({now,card:()=>'Intel(R) HD Graphics 520',choice:'pilna'}),'full');
 assert.equal(levelFor({now,slow:now-day}),'medium');assert.equal(levelFor({now,slow:now-8*day}),'full');assert.equal(levelFor({now,slow:now-day,slower:now-day}),'light')});
test('small chips of Intel start with what they can draw smoothly',()=>{
 const now=1e12,day=864e5,of=(name,more={})=>{const d={now,card:()=>name,...more},level=levelFor(d);return nameOf({level,poor:poorFor({...d,level,slow:more.poorly})})};
 for(const n of ['HD Graphics 630','HD Graphics 520','HD Graphics 4600','UHD Graphics 620','UHD Graphics','UHD Graphics 770'])assert.equal(of(`ANGLE (Intel, Intel(R) ${n} (0x00005912) Direct3D11 vs_5_0 ps_5_0, D3D11)`),'viegla',n);
 for(const n of ['UHD Graphics 605','UHD Graphics 600','UHD Graphics 610','HD Graphics 500','HD Graphics 505','HD Graphics 400','HD Graphics 4000','HD Graphics 610'])assert.equal(of(`ANGLE (Intel, Intel(R) ${n} (0x00003184) Direct3D11 vs_5_0 ps_5_0, D3D11)`),'atra',n);
 for(const n of ['Intel(R) HD Graphics 400, or similar','AMD Radeon(TM) Vega 8 Graphics'])assert.equal(of(n),'videja',n);
 for(const n of ['Intel(R) Iris(R) Xe Graphics','AMD Radeon(TM) Graphics'])assert.equal(of(n),'pilna',n);
 // The choice of the player is kept, and one that was too slow with the light level gets the cheapest for a week.
 for(const choice of ['atra','viegla','videja','pilna'])assert.equal(nameOf({level:levelFor({now,card:()=>'UHD Graphics 605',choice}),poor:poorFor({level:levelFor({choice}),choice,card:()=>'UHD Graphics 605'})}),choice);
 assert.equal(of('Intel(R) HD Graphics 630',{poorly:now-day}),'atra');assert.equal(of('Intel(R) HD Graphics 630',{poorly:now-8*day}),'viegla')});
test('without a graphics card the cheapest level comes at once, but not in our own tests',()=>{
 for(const name of ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)','ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0)','llvmpipe (LLVM 15.0.7, 256 bits)','llvmpipe, or similar']){
  assert(noCard(name)&&!oldCard(name)&&!strongCard(name),name);
  const d={card:()=>name},level=levelFor(d),poor=poorFor({...d,level});assert.equal(nameOf({level,poor}),'atra');assert(softFor({...d,poor}));
  const own={...d,agent:'Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/140.0.0.0'};
  assert.equal(levelFor(own),'full');assert(!poorFor({...own,level:'light'}));assert(!softFor({...own,poor:true}));
  assert.equal(levelFor({...d,choice:'pilna'}),'full');assert(!softFor({...d,poor:false}));
  assert(softFor({...d,poor:poorFor({...d,level:'light',choice:'atra'})}),'chosen by the player')}
 for(const name of ['','Apple M2','Intel(R) UHD Graphics 605'])assert(!noCard(name),name);
 assert(smallCard('Intel(R) UHD Graphics 605')&&tinyCard('Intel(R) UHD Graphics 605')&&!tinyCard('Intel(R) HD Graphics 630'));
 assert.equal(levelFor({query:'?bezkartes'}),'light');assert(poorFor({query:'?bezkartes'}));assert(softFor({query:'?bezkartes',poor:true}));
 assert(!softFor({query:'?bezkartes',poor:true,touch:true}))});
test('a computer far too slow for its level waits ten seconds, not thirty',()=>{
 const run=(dt,seconds,room)=>{let n=0;const w=slowWatch(()=>n++);for(let t=0;t<seconds;t+=dt)w(dt,0,room);return n};
 assert.equal(run(1/6,14,3.3),1,'six frames, no picture is small enough');assert.equal(run(1/6,14),0,'a phone still waits');
 assert.equal(run(1/20,14,3.3),0,'fewer pixels may do');assert.equal(run(1/20,14,1),1,'there are none left to spare');
 assert.equal(run(1/40,60,1),0);assert.equal(run(.8,20,1),1,'more than half a second for each');
 let n=0;const w=slowWatch(()=>n++);for(let i=0;i<4000;i++)w(i%200?1/60:3,0,1);assert.equal(n,0,'single pauses')});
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
