// Kādas pēdas atstāj ritenis: uz zāles, grants un asfalta, ripojot, slīdot un spolējot. Bez pārlūka.
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:`export * from './tread.js';export {gamepad} from './gamepad.js';export {marks} from './marks.js';export {car,spawn,places,drive,surface,town} from './town.js';export {route,edges} from './ligo.js';export {walls} from './vecpils.js';export {cushioned,berm} from './cushion.js';
 export {specs} from './specs.js';export {patch} from './clear.js';export {walks} from './sidewalks.js';export {Scene,PerspectiveCamera} from 'three'`},
 bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){},data:[]})})})};
const G=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const {imprint,rubbing,carry,footing,car,specs}=G,{RUBBER,GRAVEL,TURF,CARRIED}=G;
test('Rolling presses the grass, a spinning or sliding wheel tears it down to the soil',()=>{
 const roll=imprint(2,.02,.2),slide=imprint(2,.5,6,0,{}),spin=imprint(2,8,6,0,{});
 assert.equal(roll.sort,TURF);assert.ok(roll.press>.3&&roll.dig===0&&roll.wide===0);
 assert.ok(slide.dig>.7&&spin.dig===1&&spin.wide>slide.wide,'on the spot it digs wider');
 assert.ok(imprint(2,.2,3).dig<slide.dig,'deeper the harder it slides');
});
test('Gravel gets lines and furrows, asphalt only rubber, ice nothing',()=>{
 assert.equal(imprint(1,0,0).sort,GRAVEL);assert.equal(imprint(1.5,.6,5).sort,GRAVEL);assert.ok(imprint(1.5,.6,5).dig>.9);
 const calm=imprint(0,.02,.3,0,{}),skid=imprint(0,1,12,0,{}),mud=imprint(0,.02,.3,.6,{}),both=imprint(0,1,12,.6,{});
 assert.equal(calm.press,0);assert.ok(skid.sort===RUBBER&&skid.press>.4&&skid.dig===0);
 assert.ok(mud.sort===CARRIED&&mud.press>.5);assert.equal(both.sort,RUBBER);assert.equal(imprint(3,1,9).sort,-1);
});
test('A wheel sees the ground that surface() tells, on every road and on both race tracks',()=>{
 const seen=new Set();
 for(const p of [...G.town.roads.map(r=>r.p),...G.edges.map(e=>e.line),...G.walls.map(w=>w.line)])for(const [a,b] of p)for(const d of [-5,0,5]){
  const {look,r}=G.surface({x:a+d,z:b-d*.7}),want=look===1&&r?.k==='raceway'?1.5:look;assert.equal(footing(a+d,b-d*.7),want,[a,b,d]);seen.add(want);
 }
 for(const type of [0,1,1.5,2])assert.ok(seen.has(type),'saw '+type);
});
test('Every tyre wall and bank of both tracks stands where it is drawn',()=>{
 for(const {line,bank,give} of [...G.edges,...G.walls])for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1].map((v,k)=>(v+line[i][k])/2);assert.ok(G.cushioned(x,z,.3),[x,z]);if(bank)assert.ok(G.berm(x,z)>(give?.2:.4),[x,z]);
 }
});
test('Mud from the lawn wears off the tyres within some tens of metres of asphalt',()=>{
 let load=0;for(let i=0;i<10;i++)load=carry(load,2,1,.34);assert.equal(load,1);
 let far=0;for(;load>.04;far+=.34)load=carry(load,0,0,.34);
 assert.ok(far>12&&far<35,far.toFixed(1)+' m');
 load=0;for(let i=0;i<20;i++)load=carry(load,2,0,.5);assert.ok(load>.1&&load<.35,'just rolling over it takes little');
});
test('Each axle rubs by itself: spinning, locked and sliding wheels',()=>{
 const axles=[-1.36,1.36],still={speed:10,slip:0,turn:0,steer:0,gas:1,spin:0};
 assert.deepEqual(rubbing(still,axles,specs.bmw).map(v=>Math.abs(v)<.01),[true,true,true,true]);
 assert.deepEqual(rubbing({...still,spin:5},axles,specs.bmw).map(Math.round),[0,0,5,0]);
 assert.deepEqual(rubbing({...still,spin:5},axles,specs.golf3).map(Math.round),[5,0,0,0]);
 assert.equal(rubbing({...still,hand:true},axles,specs.bmw)[2],-10,'the handbrake holds the rear wheels');
 const drift=rubbing({...still,slip:-.5},axles,specs.bmw);assert.ok(Math.abs(drift[3])>4.5);
});
test('Yards are not lawns',()=>{
 assert.equal(footing(-277,77),0,'the walk at the roundabout');assert.equal(footing(200,-520),2,'a lawn');assert.equal(footing(...G.route[40]),1.5,'the race track');
 const r=G.town.roads.find(r=>r.name==='Parka iela'&&r.k==='residential'),i=r.p.length>>1,at=[(r.p[i][0]+r.p[i-1][0])/2,(r.p[i][1]+r.p[i-1][1])/2];assert.equal(footing(...at),1,'a street that is painted as gravel');
});
test('The gamepad tingles on gravel, thumps on grass and is still on asphalt',()=>{
 const said=[],pad=G.gamepad(()=>[{index:0,id:'x',mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:i===7,value:+(i===7)})),vibrationActuator:{playEffect:(_,o)=>{said.push(o)}}}]);
 pad.poll();pad.road(0,15);assert.equal(said.length,0);
 pad.road(1,15);pad.road(1,15);assert.equal(said.length,1,'not in every frame');assert.ok(said[0].weakMagnitude>said[0].strongMagnitude&&said[0].weakMagnitude<.35);
});
/** Drives with the keys and lays the marks, as world.js does. Returns what is in the buffer. */
function drive(place,side,steps){
 G.spawn(G.places[place]);car.x+=Math.cos(car.dir)*side;car.z+=Math.sin(car.dir)*side;
 const scene=new G.Scene(),land={look:{},pressed:0,press(){this.pressed++}},m=G.marks(scene,land),camera=new G.PerspectiveCamera(),shape={axles:[-1.36,1.36],track:.744};camera.position.set(car.x,2,car.z);
 for(const [keys,seconds] of steps)for(let i=0;i<seconds*100;i++){
  G.drive(.01,{forward:false,back:false,left:false,right:false,hand:false,...keys},undefined,false);
  if(i%2){m.add(car,shape,0,.02);m.others(.02,[],()=>null,camera,700)}
 }
 const data=m.mesh.geometry.attributes.trace.data.array,quads=[];
 for(let i=0;i<m.count;i++){const o=i*48+24;quads.push({x:data[o],y:data[o+1],z:data[o+2],press:data[o+7],dig:data[o+8],sort:data[o+9],half:data[o+10]})}
 return {m,quads,land,scene};
}
test('Pulling away hard on a lawn leaves two ruts, and clods fly',()=>{
 const {quads,land,scene}=drive(0,9,[[{forward:true},2]]),torn=quads.filter(q=>q.sort===TURF&&q.dig>.5);
 assert.ok(torn.length>4,quads.length+' '+torn.length);assert.ok(land.pressed>4);assert.ok(quads.every(q=>Object.values(q).every(Number.isFinite)));
 assert.ok(scene.children.some(o=>o.isPoints&&o.geometry.drawRange.count>5));
});
test('On asphalt a calm start leaves nothing, the handbrake two black lines',()=>{
 const {quads,m}=drive(7,0,[[{forward:.35},3]]);assert.equal(quads.filter(q=>q.press>.02).length,0,JSON.stringify(quads[0]));
 const slid=drive(7,0,[[{forward:true},4],[{hand:true,right:true},1.2]]).quads.filter(q=>q.sort===RUBBER&&q.press>.2);assert.ok(slid.length>20,slid.length);
 m.clear();assert.equal(m.count,0);
});
test('The ring holds a whole lap of drifting and costs little',()=>{
 // The quickest of a few runs: a busy computer slows single ones down, but not all of them.
 let ms=Infinity,quads;
 for(let i=0;i<5&&(i<1||ms>=1);i++){const t=performance.now();({quads}=drive(6,0,[[{forward:true},8],[{forward:true,right:true},4]]));ms=Math.min(ms,(performance.now()-t)/600)}
 assert.ok(quads.some(q=>q.sort===GRAVEL&&q.dig>.3));assert.ok(ms<1,ms.toFixed(2)+' ms a frame with the driving');
 if(process.env.SHOW){
  // The marks alone, with the player and five opponents sliding side by side.
  const m=G.marks(new G.Scene(),{look:{}}),camera=new G.PerspectiveCamera(),shape={axles:[-1.36,1.36],track:.744},[x,z]=G.route[40],list=Array.from({length:5},(_,i)=>({id:i,kind:'golf',x:x+i*3,z,dir:0,speed:12,steer:.1,slip:.3}));
  camera.position.set(x,2,z);for(let k=0;k<2;k++){const t=performance.now();for(let i=0;i<1000;i++){for(const o of list)o.z=z-i%300*.2;m.add({...list[0],id:9,x:x-4},shape,1,.016);m.others(.016,list,()=>shape,camera,700)}console.log('marks of six cars '+((performance.now()-t)/1000).toFixed(3)+' ms a frame')}
 }
 if(process.env.SHOW)console.log(quads.length+' quads in 12 s, '+ms.toFixed(3)+' ms a frame with the physics');
});
test('Opponents and friends near the camera leave marks as well, those far away do not',()=>{
 const scene=new G.Scene(),m=G.marks(scene,{look:{}}),camera=new G.PerspectiveCamera(),shape={axles:[-1.36,1.36],track:.744},[x,z]=G.route[40];
 const go=(id,far)=>{camera.position.set(x+far,2,z);for(let i=0;i<60;i++)m.others(.02,[{id,kind:'golf',x,z:z-i*.2,dir:0,speed:10,steer:0,slip:.4,hand:false}],()=>shape,camera,700);return m.count};
 assert.equal(go(1,500),0);assert.ok(go(2,10)>20);
 const n=m.count;m.others(.02,[{id:3,kind:'golf',ghost:true,x,z,dir:0,speed:10,steer:0,slip:.4}],()=>shape,camera,700);assert.equal(m.count,n);
});
test('Cars that slide side by side leave what each of them would leave alone',()=>{
 const shape={axles:[-1.36,1.36],track:.744},[x,z]=G.route[40],camera=new G.PerspectiveCamera();camera.position.set(x,2,z);
 const cars=[{id:1,kind:'golf',x,z,dir:0,speed:10,steer:0,slip:.4,hand:false},{id:2,kind:'bmw',x:x+4,z:z+3,dir:.3,speed:16,steer:.2,slip:-.5,gas:1,spin:8},{id:3,kind:'golf',x:x-4,z:z-5,dir:3,speed:-5,steer:0,slip:0}];
 const laid=list=>{
  const m=G.marks(new G.Scene(),{look:{}}),data=m.mesh.geometry.attributes.trace.data.array;
  for(let i=0;i<60;i++)m.others(.02,list.map(c=>({...c,x:c.x+Math.sin(c.dir+c.slip)*c.speed*.02*i,z:c.z-Math.cos(c.dir+c.slip)*c.speed*.02*i})),()=>shape,camera,700);
  return Array.from({length:m.count},(_,i)=>data.slice(i*48,i*48+48).join());
 };
 const alone=cars.flatMap(c=>laid([c]));assert.ok(alone.length>40,alone.length);assert.deepEqual(laid(cars).sort(),alone.sort());
});
test('The ground of each wheel can be handed over as a list',()=>{
 const m=G.marks(new G.Scene(),{look:{}}),shape={axles:[-1.36,1.36],track:.744};
 for(let i=0;i<40;i++)m.add({kind:'bmw',x:200,z:-520-i*.2,dir:0,speed:10,steer:0,slip:0,hand:false},shape,[3,3,3,3],.02);assert.equal(m.count,0);
 for(let i=0;i<40;i++)m.add({kind:'bmw',x:200,z:-528-i*.2,dir:0,speed:10,steer:0,slip:0,hand:false},shape,[0,1,0,1],.02);assert.ok(m.count>5);
});
