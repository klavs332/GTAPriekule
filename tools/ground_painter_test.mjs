// Zemes krāsotājs: ko pasaka pildspalvai, to pašu un tajā pašā secībā audeklam pasaka otrs pavediens, un attēls atnāk joslās.
//   node tools/ground_painter_test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {brush,recorder,groundPainter} from '../src/ground-painter.js';
const CALLS=['beginPath','save','restore','moveTo','lineTo','fill','fillRect','drawImage','setLineDash','createLinearGradient','putImageData','getImageData'],SETTINGS=['fillStyle','globalAlpha'];
/** The worker without a thread: a canvas that keeps a list of what it was told. Its pixels tell their row. */
function worker(){
 const log=[],sent=[],asked=[],scope={postMessage:m=>sent.push(m)};
 globalThis.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h}getContext(kind,how){
  asked.push(how);
  const canvas=this,c={getImageData:(x,y,w,h)=>{const data=new Uint8ClampedArray(w*h*4);for(let i=0;i<data.length;i++)data[i]=canvas.width===8?[165,186,100,255][i%4]:y+Math.floor(i/w/4);return {data}},
   createLinearGradient:(...at)=>{const g={at,stops:[],addColorStop:(...s)=>g.stops.push(s)};return g}};
  for(const n of CALLS)c[n]??=(...a)=>log.push([n,...a]);
  for(const n of SETTINGS)Object.defineProperty(c,n,{set:v=>log.push([n,v])});
  return c}};
 // As a string, the way the browser gets it: nothing from outside may be used.
 new Function('self','('+brush+')(self)')(scope);
 return {log,sent,asked,tell:data=>scope.onmessage({data:structuredClone(data)})};
}
test('The canvas is told the same in the same order, also in parts',()=>{
 const stamp={width:4,height:4},r=recorder({calls:CALLS,settings:SETTINGS},[stamp]),w=worker();
 w.tell({names:r.names,images:[{width:4,height:4}]});assert.equal(w.sent.pop().ready,true);w.log.length=0;
 for(let id=1;id<3;id++){ // the second picture starts with empty lists
  r.clear();w.tell({id,size:512});
  const {pen}=r;pen.save();pen.fillStyle='#fff';pen.moveTo(1.5,-2);pen.fill('evenodd');w.tell({id,...r.take()});
  pen.fillStyle='#fff';pen.globalAlpha=.25;pen.setLineDash([.6,5.3]);pen.setLineDash([]);
  const g=pen.createLinearGradient(0,1,2,3);g.addColorStop(0,'red');g.addColorStop(1,'blue');pen.fillStyle=g;pen.drawImage(stamp,1,2,3,4);pen.restore();w.tell({id,...r.take()});
  assert.equal(r.take(),null);
  const said=w.log.splice(0);
  assert.deepEqual(said.slice(0,8),[['save'],['fillStyle','#fff'],['moveTo',1.5,-2],['fill','evenodd'],['fillStyle','#fff'],['globalAlpha',.25],['setLineDash',[.6,5.3]],['setLineDash',[]]]);
  assert.deepEqual([said[8][1].at,said[8][1].stops],[[0,1,2,3],[[0,'red'],[1,'blue']]]);
  assert.equal(said[9][1].width,4);assert.deepEqual(said[9].slice(2),[1,2,3,4]);assert.deepEqual(said[10],['restore']);
 }
});
test('A long list keeps every number',()=>{
 const r=recorder({calls:CALLS,settings:SETTINGS},[]),w=worker();w.tell({names:r.names,images:[]});w.log.length=0;w.tell({id:1,size:16});
 for(let i=0;i<9000;i++)r.pen.lineTo(i,-i/3);w.tell({id:1,...r.take()});
 assert.equal(w.log.length,9000);assert.deepEqual(w.log[8999],['lineTo',8999,-8999/3]);
});
test('The strips go from the lowest row up and none is missing',()=>{
 const r=recorder({calls:CALLS,settings:SETTINGS},[]),w=worker();w.tell({names:r.names,images:[]});w.sent.length=0;
 w.tell({id:7,size:200});w.tell({id:7,finish:true,keep:true});w.tell({id:6,finish:true}); // another picture is no longer wanted
 const [whole,...strips]=w.sent;assert.equal(whole.pixels.length,200*200*4);assert.equal(whole.pixels[0],0);
 const rows=strips.flatMap(s=>Array.from({length:s.rows},(_,k)=>s.data[k*200*4]));
 assert.deepEqual(rows,Array.from({length:200},(_,k)=>199-k));assert.equal(strips.at(-1).last,true);
});
test('No picture of the worker lies on the graphics card: each tree would be read back from it',()=>{
 const w=worker();w.tell({names:[],images:[{width:4,height:4}]});w.tell({id:1,size:16});
 assert.ok(w.asked.length>1);assert.ok(w.asked.every(how=>how?.willReadFrequently),JSON.stringify(w.asked))});
test('Without a worker the game paints by itself',()=>assert.equal(groundPainter([]),null));

test('Small writes wait for the last flush and expand to the same paths and shadows',()=>{
 const stamp={width:3,height:3},r=recorder({calls:CALLS,settings:SETTINGS},[stamp]),w=worker();
 w.tell({names:r.names,images:[stamp]});w.log.length=0;w.tell({id:1,size:512});
 r.pen.path([]);r.pen.path([[.1,-.3],[23,4]]);r.pen.shadow(10,11,2,.58);
 assert.equal(r.take(4096),null);
 r.pen.lineTo(-1,4);r.pen.fillStyle='#ffe';r.pen.fill();
 w.tell({id:1,...r.take()});
 assert.deepEqual(w.log.slice(0,5),[['beginPath'],['beginPath'],['lineTo',.1,-.3],['lineTo',23,4],['globalAlpha',.58]]);
 assert.equal(w.log[5][0],'drawImage');assert.equal(w.log[5][1].width,3);
 assert.deepEqual(w.log[5].slice(2),[8,9,4,4]);
 assert.deepEqual(w.log.slice(6),[['lineTo',-1,4],['fillStyle','#ffe'],['fill']]);
});
