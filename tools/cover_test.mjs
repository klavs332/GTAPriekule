// The loading screen in the middle of the game, see src/cover.js.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {cover} from '../src/cover.js';
function page(){
 const all={},$=id=>all[id]??={hidden:true,textContent:'',classList:{add(){},remove(){}}};
 return {$,c:cover($)};
}
test('A jump: the first frame is not drawn, and it ends once the frames come quickly',()=>{
 const {$,c}=page();c.jump('Pārceļamies…','Aizputes 14A');
 assert(!$('load').hidden&&c.still);assert.equal(c.what,'pārcelšanās');assert.equal($('loadWhere').textContent,'Aizputes 14A');
 assert(c.first());assert(!c.first());
 let t=1000;c.step(t);c.step(t+=900);assert(c.on,'the slow frame is not the end');
 c.step(t+=16);c.step(t+=16);assert(c.on);c.step(t+=16);assert(!c.on&&$('load').hidden);
});
test('A quick jump does not flash, a slow device does not wait for ever, a menu comes first',()=>{
 const {c}=page();let t=0;c.jump('a');for(;t<440;t+=16)c.step(t);assert(c.on);c.step(t+=16);assert(!c.on);
 c.jump('a');t=0;for(;t<2500;t+=200)c.step(t);assert(c.on);c.step(t);c.step(t+=200);assert(!c.on);
 c.jump('a');c.step(1,true);assert(!c.on);
});
test('Another car in the story: until its shaders are there, longer than any jump',()=>{
 const all={},$=id=>all[id]??={hidden:true,textContent:'',classList:{add(){},remove(){}}};let there=false;
 const c=cover($,()=>there);let t=0;c.jump('Sagatavo auto…','',8000);for(;t<6000;t+=16)c.step(t);assert(c.still);
 there=true;c.step(t+=16);assert(!c.on);
 there=false;c.jump('a');for(t=0;t<2520;t+=16)c.step(t);assert(!c.on);
 c.jump('b','',8000);for(t=0;t<8020;t+=16)c.step(t);assert(!c.on,'never for ever');
});
test('A scene: until it runs, above a panel only when asked',()=>{
 const {$,c}=page();let runs=false;c.wait('Sagatavo ainu…',()=>runs);assert(!c.still&&!c.first());
 assert(c.blind);c.step(0,true);assert($('load').hidden&&c.on&&!c.blind,'the town is there again behind a menu');c.step(1,false);assert(!$('load').hidden&&c.blind);
 runs=true;c.step(2,false);assert(!c.on&&!c.blind&&$('load').hidden);c.jump('a');assert(!c.blind,'a jump waits for the pictures of the town');c.hide();
 c.wait('b',()=>false,true);c.step(3,true);assert(!$('load').hidden);c.until(()=>true);c.step(4,false);assert(!c.on);
});
test('A weak phone gets that screen for another car of the story, whether or not it shows the acted scenes',async()=>{
 const {readFileSync}=await import('node:fs'),game=readFileSync(new URL('../src/game.js',import.meta.url),'utf8'),veil=/veil\(\)\{if\((.*?)\)return;/.exec(game)?.[1];
 assert(veil,'game.js hands veil() to the story');assert(/!poor/.test(veil)&&/film\.active/.test(veil));assert(!/noFilms/.test(veil),'0.492 gave the scenes to weak phones, and the screen was gone');
});
