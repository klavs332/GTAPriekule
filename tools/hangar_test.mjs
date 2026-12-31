// The room behind the garage doors has lamps of its own, so a car needs other shaders there than in the street. Nobody may wait for them.
//   node tools/hangar_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const paper=()=>new Proxy(function(){},{apply:()=>paper(),get:(t,k)=>k==='measureText'?()=>({width:10}):k==='getImageData'||k==='createImageData'?(a,b,w=a,h=b)=>({width:w|0,height:h|0,data:new Uint8ClampedArray((w|0)*(h|0)*4)}):k===Symbol.toPrimitive?()=>0:paper(),set:()=>true});
globalThis.document={createElement:()=>({width:1,height:1,style:{},getContext:paper,toDataURL:()=>''})};
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export {workshops} from './workshops.js';export {shops} from './places.js';export {isRow} from './places.js';export {garageStudio} from './garage-studio.js';export {perf} from './perf-log.js';export {Scene} from 'three'`},
 bundle:true,write:false,format:'esm',platform:'node',target:'es2022',loader:{'.jpg':'dataurl','.hdr':'binary','.bin':'binary'}});
const {workshops,shops,isRow,garageStudio,perf,Scene}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));

test('Passing the garages only prepares parked cars, one shader step per frame even before they are visible',()=>{
 const shop=shops.find(isRow),calls=[];
 let frame=0;
 const {boxes}=workshops(new Scene(),()=>{const steps=[];calls.push(steps);return ()=>steps.push(frame)>=20});
 const update=distance=>{frame++;boxes.update(1/60,shop.x+distance,shop.z)};
 const mine={kind:'golf3',away:true},parked={kind:'golf'};
 boxes.set([mine,parked,null,null]);
 for(let i=0;i<2000&&!calls.length;i++)update(100);
 assert.equal(calls.length,1);
 for(let i=0;i<10;i++)update(100);
 assert.equal(calls[0].length,11,'work continues before the doors come into view');
 for(let i=0;i<600;i++)update(0);
 assert.equal(new Set(calls[0]).size,20);
 assert.equal(calls.length,1,'no second copy of the car on the road');
 assert.ok(boxes.cars[1]);assert.equal(boxes.cars[0],null);
 const idle=boxes.ahead();
 for(let i=0;i<2000&&!idle.next().done;i++)update(0);
 assert.equal(calls.length,2,'idle work can finish the spare model between driving frames');
 boxes.wait({kind:'bmw'});assert.equal(calls.length,2,'no synchronous build when selecting an overflow car');
 for(let i=0;i<2000&&calls.length===2;i++)update(0);
 assert.equal(calls.length,3);
});

test('In the hangar a plain shape stands in for a car until its shaders for the lamps in there are ready',()=>{
 const asked={town:[],hall:[]},ready={town:false,hall:false,room:false};let room=null,drawn=0;
 const ask=place=>group=>{asked[place].push(group);return ()=>ready[group===room?'room':place]};
 const prepare=Object.assign(ask('town'),{within(scene,camera){assert.equal(room,null,'one room');assert.ok(camera.isPerspectiveCamera);room=scene;return ask('hall')}});
 const {boxes}=workshops(new Scene(),prepare),shop=shops.find(isRow),kinds=['bmw','golf'];
 const frames=(n,look=()=>{})=>{for(let i=0;i<n;i++){boxes.update(1/60,shop.x,shop.z);boxes.interior({render(scene){if(ready.room){assert.equal(scene,room);look()}else{drawn++;assert.ok(scene!==room&&!scene.children.length&&scene.background.equals(room.background),'only the dark before the room has its shaders')}}},1.6,1/60)}};
 const inside=group=>{for(let o=group;o;o=o.parent)if(o===room)return group.visible;return false};
 // Behind the loading screen, with nobody in it: its own shaders begin.
 boxes.room();assert.deepEqual(asked.hall,[room]);assert.equal(boxes.interior(null,1,0),false);
 boxes.inventory(kinds.map(kind=>({kind,nose:false})));boxes.focus(0);frames(300);assert.equal(drawn,300);assert.deepEqual(asked.hall,[room],'no car before the room');ready.room=true;frames(600);
 const [first]=asked.hall.slice(1);assert.ok(first,'the first car is built');
 assert.equal(asked.hall.length,2,'the next one waits for it');assert.equal(asked.town.length,0,'and nobody asks for the street yet');
 assert.ok(!inside(first));
 boxes.depart=kinds[0];ready.hall=true;frames(30);
 assert.ok(!inside(first));assert.equal(asked.hall.length,2,'no more previews while preparing to drive out');
 boxes.focus(0);assert.equal(boxes.depart,null);frames(600);
 assert.equal(asked.hall.length,3);for(const group of asked.hall.slice(1))assert.ok(inside(group));
 // With nothing else to do: he may drive out next.
 assert.equal(asked.town[0],first);ready.town=true;frames(60);assert.deepEqual(asked.town,asked.hall.slice(1));
 boxes.focus(-1);assert.ok(!inside(first));assert.equal(boxes.interior(null,1,0),false);
 boxes.focus(0);frames(1);assert.ok(inside(first),'the second time at once');assert.equal(asked.hall.length,3);
});

test('The counter of long frames tells building a car in the hangar apart from waiting for its shaders, and passing by has neither name',()=>{
 const said=[],shop=shops.find(isRow),prepare=Object.assign(()=>()=>true,{within:()=>()=>()=>true}),{boxes}=workshops(new Scene(),prepare);
 const frames=n=>{said.length=0;for(let i=0;i<n;i++)boxes.update(1/60,shop.x,shop.z);return new Set(said)};
 perf.count({to(name){said.push(name)},rest(){}});
 try{
  boxes.set([{kind:'golf'},null,null,null]);boxes.inventory([{kind:'golf',nose:false},{kind:'bmw',nose:false}]);
  assert.equal(frames(60).size,0);
  boxes.focus(0);assert.deepEqual([...frames(600)].sort(),['angārs, būve','angārs, šeideri']);
  // With every car there nothing is built any more.
  assert.deepEqual([...frames(60)],['angārs, šeideri']);
  // The server takes no other names, see `stutters` in server/server.mjs.
  for(const name of ['angārs, būve','angārs, šeideri','angārs, auto maiņa','angārs, studija','angārs, zīmēšana','asuma maiņa'])assert.match(name,/^[\p{Ll}\p{Lu}\d .,-]{1,60}$/u);
 }finally{perf.count(null)}
});

test('Where every new shader stops the picture, two of his cars get those of the street and of the hall before the drive',()=>{
 const town=[],hall=[];let waits=3;
 const prepare=Object.assign(g=>{town.push(g);return ()=>true},{within:()=>g=>{hall.push(g);return ()=>g!==hall[0]||--waits<0}});
 const {boxes}=workshops(new Scene(),prepare);
 for(const _ of boxes.early([{kind:'golf'}]));
 assert.equal(town.length,1);assert.deepEqual(hall.slice(1),town,'the start page does not know his cars yet');
 boxes.set([{kind:'bmw',away:true},{kind:'e36'},{kind:'golf3'},null]);
 for(const _ of boxes.early());
 assert.equal(town.length,3);assert.deepEqual(hall.slice(1),town);
 // What errands() would have done at his first stop has nothing left to ask for these two.
 const idle=boxes.ahead();let cars=0;for(const small of idle)if(!small)cars++;
 assert.equal(cars,1);
});

test('The studio is built in small steps and drawn only with all its shaders, and its mirror uses those of the screen',()=>{
 const asked=[],drawn=[];let ready=false,rooms=0;
 const studio=garageStudio({extensions:{has:()=>true},render:scene=>drawn.push(scene)},scene=>{rooms++;return group=>{asked.push(group);return ()=>ready}});
 const wait=()=>{const n=asked.length;let frames=0;while(asked.length===n){assert.equal(studio.ready(0),false);assert.ok(++frames<9999)}return frames};
 studio.show('golf3',{});assert.ok(wait()>10,'a car a little at a time');
 assert.equal(studio.ready(0),false);ready=true;assert.equal(studio.ready(0),true);
 const parts=[];asked[0].traverse(o=>parts.push(o));
 for(const part of parts)for(let o=part;o;o=o.parent)assert.ok(o.visible,'nothing is built for what is hidden');
 assert.equal(parts.filter(o=>o.isLight).length,5);
 const {isXRRenderTarget,texture}=parts.find(o=>o.getRenderTarget).getRenderTarget();
 assert.ok(isXRRenderTarget&&texture.colorSpace==='srgb');
 studio.draw(1.6);const [scene]=drawn,cars=()=>scene.children.filter(o=>o.isGroup).length;assert.equal(cars(),1);
 // The next car stands in the same room, and one that is left half built never gets there.
 ready=false;studio.show('bmw',{});assert.equal(cars(),0);studio.ready(0);studio.show('golf',{});wait();assert.equal(cars(),1);assert.equal(rooms,1);
 studio.clear();assert.equal(cars(),0);
});

test('On a phone, finishing a car in the street before the first visit does not prepare it for the hangar',()=>{
 const town=[],hall=[];let ready=false;
 const prepare=Object.assign(g=>{town.push(g);return ()=>true},{within:()=>g=>{hall.push(g);return ()=>g===hall[0]||ready}});
 const {boxes}=workshops(new Scene(),prepare),stock=[{kind:'bmw',nose:false}];
 boxes.set(stock);boxes.inventory(stock);boxes.now(0);assert.ok(boxes.finish());
 assert.equal(town.length,1);assert.equal(hall.length,0);
 boxes.focus(0);const shop=shops.find(isRow);
 const draw=()=>{boxes.update(.25,shop.x,shop.z);boxes.interior({render(){}},1.6,1/60)};
 draw();assert.equal(hall.length,2);assert.equal(hall[1],town[0]);
 const shown=()=>{for(let g=town[0];g;g=g.parent)if(g===hall[0])return true;return false};
 assert.ok(!shown());ready=true;draw();assert.ok(shown());
});

test('Cars for sale are whole only close by: from afar a full lot is a few draw calls',t=>{
 const camera={position:{x:0,y:2,z:0},fov:51},scene=new Scene(),services=workshops(scene,undefined,camera);
 const drawn=root=>{let n=0;root.updateWorldMatrix(true,true);const walk=o=>{if(!o.visible)return;if(o.isMesh&&o.layers.mask&1)n++;o.children.forEach(walk)};walk(root);return n};
 for(const id of ['placis2','turbo']){
  const site=services.sites.find(s=>s.shop.id===id),{shop,sale}=site,see=away=>{camera.position.x=shop.x+away;camera.position.z=shop.z;services.update(.1,shop.x+away,shop.z,0,'')};
  for(let i=0;i<9999&&site.cars.length<sale.length;i++)see(100);
  assert.equal(site.cars.length,sale.length);see(100);
  const far=site.cars.map(drawn);see(4);const near=site.cars.map(drawn);t.diagnostic(id+' '+near.join(' ')+' -> '+far.join(' '));
  far.forEach((n,i)=>assert.ok(n>0&&n<=8&&n<near[i]/3,`${id}: ${near[i]} -> ${n}`));
  see(100);assert.deepEqual(site.cars.map(drawn),far);
 }
 // Where new shaders stop the picture the cars stand there without any of their own, until there is time for them.
 let time=false;const later=workshops(new Scene(),group=>()=>time||!group.userData.sale||!(group.userData.waits=true),camera),lot=later.sites.find(s=>s.shop.id==='placis2');
 const pass=()=>{camera.position.x=lot.shop.x+9;camera.position.z=lot.shop.z;later.update(.1,camera.position.x,lot.shop.z,0,'')};
 for(let i=0;i<9999&&lot.cars.length<lot.sale.length;i++)pass();pass();
 assert.equal(lot.cars.length,lot.sale.length);assert.ok(later.waits&&lot.cars.every(c=>drawn(c)<=2),lot.cars.map(drawn).join());
 time=true;for(let i=0;i<20;i++)later.finish();pass();assert.ok(!later.waits&&lot.cars.every(c=>drawn(c)>20),lot.cars.map(drawn).join());
 // The wreck in the yard of Gatis is there from the start.
 const site=services.sites.find(s=>s.shop.id==='gatis'),look=away=>{camera.position.x=site.shop.x+away;camera.position.z=site.shop.z;services.update(.1,camera.position.x,camera.position.z,0,'');return drawn(site.group)};
 const near=look(5),far=look(150);t.diagnostic('gatis '+near+' -> '+far);assert.ok(far<near-25);
});
