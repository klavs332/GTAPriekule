// The keys the player can change: src/key-binds.js, and whether the page and the game know every action.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {actions,free,keyBinds,label} from '../src/key-binds.js';
const file=name=>fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');
const fresh=saved=>{const b=keyBinds({saved,save:t=>b.text=t});return b};
/** Every key does one thing and every thing is found by its key. */
const sound=b=>{const all=actions.flatMap(a=>b.keys(a.id).filter(Boolean).map(code=>[code,a.id]));assert.equal(new Set(all.map(x=>x[0])).size,all.length);for(const [code,id] of all)assert.equal(b.action(code),id)};

test('Without changes everything is where it always was',()=>{
 const b=fresh(null);sound(b);
 for(const [code,id] of Object.entries({KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowLeft:'left',KeyD:'right',Space:'hand',KeyQ:'up',KeyZ:'down',KeyE:'enter',KeyM:'map',KeyO:'career',KeyP:'pause',KeyT:'trial',F2:'spot',F3:'fps'}))assert.equal(b.action(code),id);
 assert.ok(!b.changed);assert.equal(b.action('Escape'),undefined);for(const a of actions)assert.ok(free(a.keys[0]),a.id);
});
test('A key that is in use changes places, one put into an empty place is taken away',()=>{
 const b=fresh(null);
 assert.equal(b.set('camera',0,'KeyM'),'map');assert.deepEqual([b.keys('camera')[0],b.keys('map')[0]],['KeyM','KeyC']);sound(b);
 assert.equal(b.set('hand',1,'KeyH'),'clean');assert.equal(b.label('clean'),'');assert.equal(b.label('hand'),'Atstarpe');sound(b);
 assert.equal(b.set('gas',0,'ArrowUp'),null);assert.deepEqual(b.keys('gas'),['ArrowUp','KeyW']);sound(b);
 assert.equal(b.set('up',0,'ShiftLeft'),null);assert.equal(b.action('KeyQ'),undefined);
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
