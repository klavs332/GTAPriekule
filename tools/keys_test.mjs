// The keys and the buttons of the gamepad the player can change: src/key-binds.js, src/pad-binds.js, and whether the page and the game know every action.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {actions,free,keyBinds,label} from '../src/key-binds.js';
import {inMenus,padActions,padFree,padShare} from '../src/pad-binds.js';
import {buttons,gamepad,labels} from '../src/gamepad.js';
import {typed,WORD} from '../src/cheat.js';
const file=name=>fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');
const fresh=saved=>{const b=keyBinds({saved,save:t=>b.text=t});return b};
/** Every key does one thing and every thing is found by its key. */
const sound=b=>{const all=actions.flatMap(a=>b.keys(a.id).filter(Boolean).map(code=>[code,a.id]));assert.equal(new Set(all.map(x=>x[0])).size,all.length);for(const [code,id] of all)assert.equal(b.action(code),id)};

test('Without changes everything is where it always was',()=>{
 const b=fresh(null);sound(b);
 for(const [code,id] of Object.entries({KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowLeft:'left',KeyD:'right',Space:'hand',KeyQ:'up',KeyZ:'down',KeyE:'enter',KeyV:'behind',KeyM:'map',KeyO:'career',KeyP:'pause',F2:'spot',F3:'fps'}))assert.equal(b.action(code),id);
 assert.ok(!b.changed);assert.equal(b.action('Escape'),undefined);assert.equal(b.action('KeyT'),undefined,'no key throws the car onto the race track');for(const a of actions)assert.ok(free(a.keys[0]),a.id);
});
test('A key that is in use changes places, one put into an empty place is taken away',()=>{
 const b=fresh(null);
 assert.deepEqual(b.set('camera',0,'KeyM'),['map']);assert.deepEqual([b.keys('camera')[0],b.keys('map')[0]],['KeyM','KeyC']);sound(b);
 assert.deepEqual(b.set('hand',1,'KeyH'),['clean']);assert.equal(b.label('clean'),'');assert.equal(b.label('hand'),'Atstarpe');sound(b);
 assert.deepEqual(b.set('gas',0,'ArrowUp'),[]);assert.deepEqual(b.keys('gas'),['ArrowUp','KeyW']);sound(b);
 assert.deepEqual(b.set('up',0,'ShiftLeft'),[]);assert.equal(b.action('KeyQ'),undefined);
 b.clear('hand',0);assert.equal(b.label('hand'),'H');assert.equal(b.action('Space'),undefined);sound(b);
});
test('The menus and the browser keep their keys',()=>{
 for(const code of ['Escape','Enter','NumpadEnter','Tab','Backspace','Delete','ControlLeft','AltRight','MetaLeft','F5','F11','F12','Unidentified','',null,undefined,7]){const b=fresh(null);assert.ok(!free(code),String(code));b.set('gas',0,code);assert.ok(!b.changed)}
 for(const code of ['F1','F4','F10','Numpad8','Comma','ShiftRight','Digit1'])assert.ok(free(code),code);
});
test('Only the changes are kept, they survive a restart and broken ones are dropped',()=>{
 const b=fresh(null);b.set('gas',0,'KeyI');b.clear('mute',0);
 assert.deepEqual(JSON.parse(b.text),{gas:['KeyI','ArrowUp'],news:['KeyW',null],mute:[null,null]});
 const again=fresh(b.text);sound(again);assert.equal(again.action('KeyI'),'gas');assert.equal(again.label('mute'),'');assert.ok(again.changed);
 again.reset();assert.equal(again.text,'{}');assert.ok(!again.changed);sound(again);
 for(const bad of ['','{','null','[]','7','{"gas":7,"x":["KeyA"]}'])assert.ok(!fresh(bad).changed,bad);
 // A key he already uses is not given to an action that came with a later version.
 const later=fresh('{"gas":["KeyO","KeyO"],"hand":["Enter","KeyO"]}');sound(later);assert.deepEqual([later.keys('gas'),later.keys('hand'),later.keys('career')],[['KeyO',null],[null,null],[null,null]]);
});
test('Every action is used in the game and every key named on the page belongs to one',()=>{
 const game=file('src/game.js'),html=file('src/index.html'),ids=new Set(actions.map(a=>a.id));
 for(const {id} of actions)assert.ok(game.includes("act==='"+id+"'")||game.includes("down('"+id+"')"),id);
 for(const [,id] of html.matchAll(/data-(?:bind|tip|key)="([^"]*)"/g))assert.ok(ids.has(id),id);
 for(const [,id,text] of html.matchAll(/<kbd[^>]*data-bind="([^"]*)"[^>]*>([^<]*)</g))assert.equal(text,label(actions.find(a=>a.id===id).keys[0]),id);
 assert.ok(!/['"]Key[A-Z]['"]/.test(game.replace("'Key'+letter",'')),'no key is written into the game itself');
 assert.deepEqual(['KeyQ','Digit4','Numpad8','Space','ArrowUp','F2','Home'].map(label),['Q','4','Num 8','Atstarpe','↑','F2','Home']);
});

const pads=saved=>{const b=keyBinds({saved,save:t=>b.text=t,list:padActions,ok:padFree,share:padShare,name:n=>labels()[n]||''});return b};
/** A button does one thing, or is the handbrake and a gear. */
const single=b=>{for(const n of Object.keys(buttons)){const ids=padActions.filter(a=>b.keys(a.id).includes(n)).map(a=>a.id);assert.ok(ids.length<2||ids.length===2&&padShare(...ids),n+': '+ids)}};
test('The gamepad begins with its usual buttons, Menu stays the pause',()=>{
 const b=pads(null);single(b);assert.ok(!b.changed);
 assert.deepEqual([b.keys('hand'),b.keys('up'),b.keys('down'),b.keys('gas'),b.keys('map')],[['a','rb'],['rb',null],['lb',null],['rt',null],['view',null]]);
 for(const n of ['menu','start','',null,undefined])assert.deepEqual(b.set('gas',0,n),[]);assert.ok(!b.changed);
 for(const n of Object.keys(buttons))assert.ok(labels()[n]&&labels('DualSense')[n]&&(n==='menu'||padFree(n)),n);
 assert.ok(inMenus('a')&&!inMenus('view'));
});
test('Buttons change places, and only the handbrake and a gear share one',()=>{
 const b=pads(null);
 assert.deepEqual(b.set('camera',0,'x'),['enter']);assert.equal(b.label('enter'),'Y');single(b);
 // RB is the handbrake, too, so it cannot be given to the camera in return.
 assert.deepEqual(b.set('up',0,'x'),['camera']);assert.equal(b.label('camera'),'');single(b);
 assert.deepEqual(b.set('up',0,'a'),[]);assert.deepEqual(b.keys('hand'),['a','rb']);assert.equal(b.label('hand'),'RB','the one that is only the handbrake');single(b);
 assert.deepEqual(b.set('gas',0,'a').sort(),['hand','up']);single(b);
 const again=pads(b.text);for(const a of padActions)assert.deepEqual(again.keys(a.id),b.keys(a.id),a.id);
 b.reset();assert.ok(!b.changed);single(b);
});
test('The car is driven with the chosen buttons',()=>{
 const none={forward:false,back:false,left:false,right:false,hand:false},p={id:'Xbox',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
 const b=pads(null),pad=gamepad(()=>[p],b.keys),set=(n,v)=>{p.buttons[buttons[n]]={pressed:v>.1,value:v};pad.poll()};pad.poll();
 b.set('gas',0,'a');b.set('hand',0,'ls');b.set('brake',1,'b');
 set('rt',1);assert.equal(pad.drive(none,10).forward,0);set('a',1);assert.equal(pad.drive(none,10).forward,1);assert.equal(pad.drive(none,10).hand,b.keys('hand').includes('rt'));
 pad.release();assert.equal(pad.drive(none,10).forward,0,'held since a panel');set('a',0);set('rt',0);
 set('b',1);assert.equal(pad.drive(none,10).back,1);set('b',0);set('ls',1);assert.ok(pad.drive(none,10).hand);set('ls',0);
 b.reset();assert.ok(!pad.holds('behind'));set('rs',1);assert.ok(pad.holds('behind'),'looks back while held');set('rs',0);assert.ok(!pad.holds('behind'));
 set('rb',1);assert.ok(pad.drive(none,10).hand&&!pad.drive(none,10,true).hand,'with the manual gearbox it is a gear');set('rb',0);
 b.set('up',0,'a');set('a',1);assert.ok(pad.drive(none,10).hand&&!pad.drive(none,10,true).hand);
});
test('Every action of the gamepad is used in the game and every one named on the page exists',()=>{
 const game=file('src/game.js'),html=file('src/index.html'),ids=new Set(padActions.map(a=>a.id));
 for(const {id} of padActions)assert.ok(['gas','brake','hand'].includes(id)||game.includes("pad.holds('"+id+"')")||game.includes("does('"+id+"')")||game.includes("padBinds.keys('"+id+"')"),id);
 for(const [,id,text] of html.matchAll(/data-button="([^"]*)"[^>]*>([^<]*)</g)){assert.ok(ids.has(id),id);assert.equal(text,labels()[padActions.find(a=>a.id===id).keys[0]])}
 for(const [,list,text] of html.matchAll(/data-pad="([^"]*)"[^>]*>([^<]*)</g))assert.equal(text,list.split(' ').map(n=>labels()[n]).join(' / '));
});
test('The cheat word is heard only whole and in time, and only its later letters are taken from the game',()=>{
 const type=(word,gap=100,c=typed(),t=5000)=>[...word].map((l,i)=>c.key('Key'+l,t+i*gap));
 assert.deepEqual(type(WORD),['first','next','next','next','next','next','done']);
 assert.ok(!type(WORD,1600).includes('done')&&!type('HESOYEM').includes('done'));
 assert.equal(type('HH'+WORD.slice(1)).at(-1),'done','a slip on the first letter');
 assert.ok(type('ESOYAMWASD').every(x=>x===''),'the keys work as ever');
 const c=typed();assert.equal(type(WORD,100,c).at(-1),'done');assert.equal(type(WORD,100,c,9000).at(-1),'done','as often as he likes');
 const d=typed();type('HES',100,d);assert.equal(d.key('ShiftLeft',5300),'');assert.equal(d.key('KeyO',5400),'next');
});
