// Ziņas un teksti uz ekrāna braucot: pārlūks nedrīkst to dēļ katru reizi pārskatīt visu lapu.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {write} from '../src/text.js';
const read=name=>fs.readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
test('No rule with ":has" of the whole page or the whole HUD ends in "every child": one note would cost a look at everything in it',()=>{
 const css=read('style.css').replace(/\/\*[\s\S]*?\*\//g,''),open=[],bad=[];let from=0,rules=0;
 for(let i=0;i<css.length;i++){
  if(css[i]===';')from=i+1;
  else if(css[i]==='{'){
   const own=css.slice(from,i).trim(),up=open.at(-1)||'',at=own.startsWith('@');from=i+1;rules++;open.push(at?up:own.includes('&')?own.replaceAll('&',up):up?up+' '+own:own);
   if(!at&&/(#hud|body)[^\s,>~+]*:has\(/.test(open.at(-1))&&/\*\)?$/.test(own))bad.push(open.at(-1).slice(0,200));
  }else if(css[i]==='}'){open.pop();from=i+1}
 }
 assert.ok(rules>900,'the style sheet was read: '+rules);assert.deepEqual(open,[]);assert.deepEqual(bad,[]);
});
test('The rolling road writes its figures without new text nodes and draws the graph only when it has something new',()=>{
 const code=read('career-mode.js'),from=code.indexOf(' function paintTest(){'),body=code.slice(from,code.indexOf('\n }',from));
 assert.ok(from>0);const every=body.slice(body.indexOf("write('dynoState'"));
 assert.match(every,/write\('dynoPower'/);assert.doesNotMatch(every,/textContent|innerHTML/);assert.match(every,/if\(test\.shown!==.*graph\(\)\}/);
});
test('Text that changes keeps its node, and the same words are not written again',()=>{
 let made=0,wrote=0;const node={nodeType:3,get data(){return this.is},set data(v){wrote++;this.is=v},is:'1'};
 const el={firstChild:node,lastChild:node,get textContent(){return node.is},set textContent(v){made++}};
 write(el,'1');assert.equal(wrote,0);write(el,2);assert.equal(node.is,'2');assert.equal(wrote,1);assert.equal(made,0);
 write(el,'');assert.equal(made,1);
});
