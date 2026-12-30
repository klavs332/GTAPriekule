// Everything yards.js, street-life.js and greenery.js put into the town, checked against the roads and
// races by its real outline and not by the rules it was placed with.   node tools/town_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {build} from 'esbuild';
const load=async more=>{
 const out=await build({stdin:{resolveDir:'src',contents:`export * from './town.js';export * from './clear.js';export {kinds} from './instances.js';export {routes} from './routes.js';
  export {obstacles} from './impacts.js';export {cornerAt,near,foot} from './corners.js';export {lotAt} from './places.js';export {verges} from './verges.js';export {props} from './props.js';export {schoolyard} from './schoolyard.js';
  export {yards} from './yards.js';export {liepajasYards,refused} from './liepajas-yards.js';export * as yard from './liepajas-map.js';export {yardDoors} from './liepajas-doors.js';export {yardE46,e46Cars} from './e46-yard.js';export {H} from './height.js';export {missions} from './missions.js';export {streets} from './life.js';export {streetLife} from './street-life.js';export {greenery} from './greenery.js';export {Scene,Matrix4,Vector3,Euler,Quaternion} from 'three';${more}`},
  bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
 return import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
};
// The painted canvases do not matter here.
const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='measureText'?()=>({width:10}):k==='getImageData'||k==='createImageData'?(a,b,w=a,h=b)=>({data:new Uint8ClampedArray(Math.max(4,w*h*4))}):()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}});
globalThis.document??={createElement:()=>({width:0,height:0,style:{},getContext:()=>ctx})};
const G=await load("export {schoolOval,stadiumPoint} from './stadium.js';export {soilAt} from './soil.js'"),{town}=G,scene=new G.Scene(),excluded=new Set();
G.verges(scene,town,excluded);G.props(scene,town);
const old=G.obstacles.length,updates=[];
const time={};for(const [name,make] of [['yardE46',s=>G.yardE46(s)],['liepajasYards',G.liepajasYards],['yards',G.yards],['streetLife',G.streetLife],['greenery',G.greenery]]){const t=performance.now();updates.push(make(scene,town,excluded));time[name]=Math.round(performance.now()-t)}

const lanes=G.near(24);
for(const r of town.roads)if(r.w>=2)for(let i=1;i<r.p.length;i++)lanes.add(r.p[i-1],r.p[i],r.w/2+4,{a:r.p[i-1],b:r.p[i],half:r.w/2,r});
const races=G.near(24);
for(const [id,r] of Object.entries(G.routes))for(let i=1;i<r.track.length;i++)races.add(r.track[i-1],r.track[i],9,{a:r.track[i-1],b:r.track[i],half:Math.max(r.track[i][2],r.track[i-1][2]),id});
/** Metres from the nearest asphalt, negative on it. */
const gap=(grid,x,z)=>{let d=9;for(const {a,b,half} of grid.at(x,z)){const [u,v]=G.foot(x,z,a,b);d=Math.min(d,Math.hypot(u-x,v-z)-half)}return d};
const flat=/lapas/i; // fallen leaves lie flat, they may reach the edge
/** Corners of what stands lower than a lorry, as seen from above. */
function outline(kind){
 const p=kind.near.attributes.position;let a=1e9,b=1e9,c=-1e9,d=-1e9;
 for(let i=0;i<p.count;i++)if(p.getY(i)<4.2){a=Math.min(a,p.getX(i));c=Math.max(c,p.getX(i));b=Math.min(b,p.getZ(i));d=Math.max(d,p.getZ(i))}
 return a>c?[]:[[a,b],[c,b],[c,d],[a,d],[(a+c)/2,(b+d)/2]];
}
test('Nothing new reaches a road, a rounded corner, a car lot or a race',t=>{
 t.diagnostic('ms '+JSON.stringify(time));const bad=[];let count=0;
 for(const kind of G.kinds){
  const corners=outline(kind),v=new G.Vector3();let least=9;
  for(const o of kind.items){count++;
   for(const [x,z] of corners){
    v.set(x*o.scale,0,z*o.scale).applyQuaternion(o.q);const X=o.x+v.x,Z=o.z+v.z,d=gap(lanes,X,Z);least=Math.min(least,d);
    const need=flat.test(kind.name)?-.3:0;
    if(d<need||gap(races,X,Z)<need||!flat.test(kind.name)&&(G.cornerAt(X,Z)||G.lotAt(X,Z,.5)))bad.push(`${kind.name} ${o.x.toFixed(1)}, ${o.z.toFixed(1)}: ${d.toFixed(2)}`);
   }
  }
  t.diagnostic(`${kind.name}: ${kind.items.length}, tuvākais ${least.toFixed(2)} m, ${(kind.near.index?.count??kind.near.attributes.position.count)/3} trijstūri`);
 }
 assert.equal(bad.length,0,bad.length+' on the road:\n'+bad.slice(0,25).join('\n'));
 assert.ok(count>1500,'only '+count);
});
test('New obstacles stay a car width off the lanes and out of the start places',()=>{
 for(const o of G.obstacles.slice(old))for(const k of [0,.5,1]){
  const x=o.x+(o.x2-o.x)*k,z=o.z+(o.z2-o.z)*k;
  assert.ok(gap(lanes,x,z)-o.radius>.25,`${o.kind} ${x.toFixed(1)}, ${z.toFixed(1)}: ${gap(lanes,x,z).toFixed(2)}`);
 }
 for(const p of G.places){const [x,z]=p.start||[p.x,p.z],q=G.closest(x,z,true);assert.ok(!G.blocked(q.x,q.z,1.6),p.name)}
});
test('Hedges leave the pavements free, trees stand beside them, lamps and signs are not in houses',()=>{
 const bad=[];
 for(const o of G.obstacles){
  const x=(o.x+o.x2)/2,z=(o.z+o.z2)/2,at=`${o.kind} ${x.toFixed(1)}, ${z.toFixed(1)}`;
  // Mapped hedges may follow the edge of a square. The planted strip in front of the Kultūras nams is there in reality.
  if(o.kind==='hedge'&&[[0,0],[1.1,0],[-1.1,0],[0,1.1],[0,-1.1]].every(([u,v])=>G.soilAt(x+u,z+v)===0)&&Math.hypot(x+62,z+496)>8)bad.push(at+' on paving');
  if((o.kind==='lamp'||o.kind==='sign')&&town.buildings.some(b=>Math.hypot(b.x-x,b.z-z)<b.l&&G.inside(x,z,b.p)))bad.push(at+' in a house');
 }
 // The pollarded limes at the shop and the firs of the town square stand in paving in reality.
 for(const t of town.trees)if(!t.pollard&&!t.spruce&&G.soilAt(t[0],t[1])===0)bad.push(`tree ${t[0]}, ${t[1]} on paving`);
 assert.deepEqual(bad,[]);
});
test('The camera behind the car has room where a player starts at an address',()=>{
 let tight=0;
 for(const name of G.addresses.keys()){G.spawn(G.addressStart(name));const {x,z,dir}=G.car;if([1.8,2.4].some(d=>G.blocked(x-Math.sin(dir)*d,z+Math.cos(dir)*d,.25,true)))tight++}
 assert.equal(tight,0);
});
test('Every place along every race and named street is as open as before',()=>{
 const around=G.near(24);
 for(const o of G.obstacles.slice(old)){assert.ok([o.x,o.z,o.x2,o.z2,o.radius].every(Number.isFinite),o.kind+' has no place');around.add([o.x,o.z],[o.x,o.z],12.1,o)}
 for(const [id,r] of Object.entries(G.routes))for(let i=2;i<r.track.length-2;i+=2){
  const [x,z,half]=r.track[i],dir=r.heading(i);
  for(const s of [-1,-.5,0,.5,1]){
   const off=s*(half-1),X=x+Math.cos(dir)*off,Z=z+Math.sin(dir)*off;
   for(const o of around.at(X,Z)){if(Math.abs(o.x-X)>12||Math.abs(o.z-Z)>12)continue;const [u,v]=G.foot(X,Z,[o.x,o.z],[o.x2,o.z2+1e-6]);assert.ok(Math.hypot(u-X,v-Z)>.95+o.radius,id+' '+o.kind+' '+o.x.toFixed(1)+', '+o.z.toFixed(1))}
  }
 }
});
test('The yards on Liepājas iela: gravel, asphalt and grass where they are, and room to turn a car in every one',t=>{
 const kind=(x,z)=>G.surface({x,z}).type;
 for(const [x,z,type,name] of [[-341.5,-940,0,'the drive of 7'],[-311.5,-930,0,'the drive of 1'],[-279,-880,0,'the drive of 3'],[-410,-945,0,'the garages'],[-530,-1090,1,'the lot of 11C'],[-378,-790,1,'in front of 7A'],[-301,-808,1,'the gable of 5B'],
  [-300,-880,2,'behind 1'],[-335,-842,2,'the lawn north of 5B'],[-365,-844,1,'the sand of the playground'],[-440,-890,1,'the potatoes'],[-380,-870,2,'round the store']])assert.equal(kind(x,z),type,name);
 // Every car traced from the air found its place.
 // Only the one beside the finish of a race through the yard of 7 has made room for it.
 const made=G.yard.yardCars.filter(([x,z])=>!G.blocked(x,z,1.1));assert.ok(made.length<=1&&made.every(([x,z])=>Object.values(G.routes).some(r=>r.track.some(([u,v,h])=>Math.hypot(u-x,v-z)<h+2.5))),'no car at '+made.join(' | '));
 // A door that cannot be reached is no door.
 const fresh=G.obstacles.slice(old),apart=(q,a,b,d)=>q<Math.min(a,b)-d||q>Math.max(a,b)+d; // far from the whole obstacle, no need to measure
 const own=o=>!fresh.some(p=>{if(apart(o[0],p.x,p.x2,p.radius+.31)||apart(o[1],p.z,p.z2,p.radius+.31))return false;const [u,v]=G.foot(...o,[p.x,p.z],[p.x2,p.z2+1e-6]);return Math.hypot(u-o[0],v-o[1])<p.radius+.3});
 for(const {b,list} of G.yardDoors())for(const [x,z,u,v] of list)for(const d of [.9,1.5,2.2])assert.ok(own([x+u*d,z+v*d]),b.address+': something stands '+d+' m before the door '+x+', '+z);
 // The longest car goes round in a circle of 5.6 m or through in both directions.
 const open=(x,z,dir)=>!G.carBlocked(x,z,dir,'bmw')&&own([x,z]);
 for(const [name,x,z] of [['11C',-522,-1098],['garāžas',-412,-946],['7A',-374,-789],['3 un 5B',-290,-842]]){
  let best=0;for(let a=-6;a<=6;a+=2)for(let b=-6;b<=6;b+=2){let n=0;for(let i=0;i<24;i++){const q=i*Math.PI/12;if(open(x+a+Math.cos(q)*5.6,z+b+Math.sin(q)*5.6,q+Math.PI))n++}best=Math.max(best,n)}
  t.diagnostic(name+': '+best+' no 24 vietām aplī');assert.ok(best>=18,name+' '+best);
 }
 for(const [name,...p] of [['misija',[-326,-827.8],[-300,-829.2]],['1',[-311.5,-960],[-311.6,-880]],['3',[-279.4,-890],[-281.6,-850]],['7',[-342,-960],[-342,-900]],['5B',[-396,-829],[-330,-829]],['5',[-312,-796.6],[-276,-797.4]]]){
  const [[x,z],[u,v]]=p,n=Math.hypot(u-x,v-z),dir=Math.atan2(u-x,z-v);
  for(let d=0;d<=n;d+=1){let ok=false;for(let s=-1.6;s<=1.6;s+=.4)ok||=open(x+(u-x)*d/n+Math.cos(dir)*s,z+(v-z)*d/n+Math.sin(dir)*s,dir);assert.ok(ok,name+' is closed at '+(x+(u-x)*d/n).toFixed(1)+', '+(z+(v-z)*d/n).toFixed(1))}
 }
 // Where the mission with the eggs starts and ends.
 const {x,z,r}=G.yard.yardStop,solid=[];
 for(const o of G.obstacles){const [u,v]=G.foot(x,z,[o.x,o.z],[o.x2,o.z2+1e-6]);if(Math.hypot(u-x,v-z)<r-.5+o.radius)solid.push(o.kind+' '+o.x.toFixed(1)+', '+o.z.toFixed(1))}
 for(let a=-9;a<=9;a++)for(let b=-9;b<=5;b++)if(Math.hypot(a,b)<r-1.5&&G.blocked(x+a,z+b,.5))solid.push('siena '+(x+a)+', '+(z+b));
 assert.deepEqual(solid,[]);
 t.diagnostic('bez vietas: '+G.refused.length);assert.ok(G.refused.length<35);
});
test('Liepājas iela 7A has no cellar entrance at its end and no letter boxes in front, as in reality',()=>{
 for(const [x,z] of [[-337.4,-777.2],[-337.3,-776.3]])assert.ok(!G.blocked(x,z,.5),'something stands at '+x+', '+z);
 const rows=G.kinds.find(k=>k.name==='pastkastīšu rindas').items;assert.ok(rows.length);
 assert.deepEqual(rows.filter(o=>o.x>-405&&o.x<-330&&o.z>-792&&o.z<-755).map(o=>[o.x,o.z]),[]);
});
test('The new things do not stand in each other',()=>{
 const list=G.obstacles.slice(old),grid=G.near(12);let clash=[];
 for(const o of list){
  for(const p of grid.at(o.x,o.z)){const d=Math.min(...[[o.x,o.z],[o.x2,o.z2]].map(([x,z])=>{const [u,v]=G.foot(x,z,[p.x,p.z],[p.x2,p.z2+1e-6]);return Math.hypot(u-x,v-z)}));
   if(d<(o.radius+p.radius)*.7&&p.kind!==o.kind)clash.push(`${o.kind} · ${p.kind} ${o.x.toFixed(1)}, ${o.z.toFixed(1)}`)}
  grid.add([o.x,o.z],[o.x2,o.z2],4,o);
 }
 assert.equal(clash.length,0,clash.slice(0,20).join('\n'));
});
test('Driving on costs next to nothing and never overfills a buffer',t=>{
 let worst=0,all=0,n=0;
 for(const [x,z] of G.routes.barons.track.filter((_,i)=>i%2===0)){const s=performance.now();for(const u of updates)u(x,z);const d=performance.now()-s;if(n++)worst=Math.max(worst,d);all+=d}
 let calls=0,triangles=0,most=0;
 scene.traverse(o=>{if(o.isInstancedMesh&&o.visible){assert.ok(o.count<=o.instanceMatrix.count);calls++;triangles+=o.count*(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});
 t.diagnostic(`${(all/n).toFixed(2)} ms vidēji, ${worst.toFixed(1)} ms ilgākais, ${calls} instanču izsaukumi, ${Math.round(triangles)} trijstūri trases beigās`);
 assert.ok(all/n<4,'mean '+all/n);
});
test('Three BMW E46 stand in the drive of Baznīcas iela 16, clear of everything and solid',t=>{
 const cars=G.e46Cars,[show]=updates;
 assert.deepEqual(cars.map(c=>c.kind).sort(),['bmw','bmw','e46t']);
 const shade=c=>{const n=parseInt(c.color.slice(1),16);return [n>>16,n>>8&255,n&255]},black=c=>Math.max(...shade(c))<32,blue=c=>{const [r,g,b]=shade(c);return b>100&&b>1.6*Math.max(r,g)},zinc=c=>{const v=shade(c);return Math.min(...v)>120&&Math.max(...v)<175&&Math.max(...v)-Math.min(...v)<20};
 assert.ok(cars.find(c=>c.kind==='bmw'&&black(c))&&cars.find(c=>c.kind==='bmw'&&blue(c))&&zinc(cars.find(c=>c.kind==='e46t')));
 // Points every 20 cm along the outline of each car.
 const rim=({outline:p})=>p.flatMap(([x,z],i)=>{const [u,v]=p[(i+1)%4],n=Math.ceil(Math.hypot(u-x,v-z)/.2);return Array.from({length:n},(_,k)=>[x+(u-x)*k/n,z+(v-z)*k/n])});
 const house=town.buildings.filter(b=>Math.hypot(b.x-48,b.z+368)<40),toRim=(p,x,z)=>Math.min(...p.map(([a,b],i)=>{const [u,v]=G.foot(x,z,[a,b],p[(i+1)%p.length]);return Math.hypot(u-x,v-z)}));
 for(const c of cars){
  const others=cars.filter(o=>o!==c),name=c.kind+' '+c.color;
  for(const [x,z] of rim(c)){
   for(const o of others)assert.ok(!G.inside(x,z,o.outline)&&toRim(o.outline,x,z)>.5,name+' touches another');
   for(const b of house)assert.ok(!G.inside(x,z,b.p)&&toRim(b.p,x,z)>.6,name+' in '+b.address);
   for(const o of G.obstacles){if(Math.hypot(o.x-x,o.z-z)>12)continue;const [u,v]=G.foot(x,z,[o.x,o.z],[o.x2,o.z2+1e-6]);assert.ok(Math.hypot(u-x,v-z)>o.radius+.3,`${name} in ${o.kind} ${o.x.toFixed(1)}, ${o.z.toFixed(1)}`)}
   assert.equal(G.surface({x,z}).type,0,name+' off the asphalt');
   for(const r of town.roads)if(r.name)for(let i=1;i<r.p.length;i++){const [u,v]=G.foot(x,z,r.p[i-1],r.p[i]);assert.ok(Math.hypot(u-x,v-z)>r.w/2+3,name+' on '+r.name)}
   for(const [id,r] of Object.entries(G.routes))for(const [u,v,half] of r.track)assert.ok(Math.hypot(u-x,v-z)>half+5,name+' on '+id);
  }
  for(const m of G.missions)assert.ok(Math.hypot(m.x-c.x,m.z-c.z)>30);
  // The drive is a road of its own there: an ordinary fence would be open on it.
  for(const [x,z] of rim(c))assert.ok(G.blocked(x,z,.2),name+' is open at '+x.toFixed(1)+', '+z.toFixed(1));
  assert.ok(G.carBlocked(c.x,c.z,c.dir,'golf'),name);
 }
 // Baznīcas iela and the way in from it stay open, and a car starts at the address as before.
 const at=G.addressStart('Baznīcas iela 16');assert.ok(!G.carBlocked(at.x,at.z,at.dir,'bmw'));assert.ok(!G.blocked(45.3,-377.6,1));
 for(const a of G.streets())for(const e of a.out)for(const c of cars){const [u,v]=G.foot(c.x,c.z,e.a.p,e.b.p);assert.ok(Math.hypot(u-c.x,v-c.z)>7,'traffic')}
 // The finished models are only there close by, and are built when somebody comes near.
 const near=()=>scene.getObjectByName('BMW E46 pagalmā'),far=()=>scene.children.filter(o=>o.name==='BMW E46 tālumā');
 show(cars[1].x-500,cars[1].z);assert.ok(!near()&&far().every(m=>!m.visible));
 show(cars[1].x-120,cars[1].z);assert.ok(!near()&&far().every(m=>m.visible));
 for(let i=0;i<9999&&!near();i++)show(cars[1].x-10,cars[1].z); // a few milliseconds in each frame
 show(cars[1].x-10,cars[1].z);
 const shown=near();assert.ok(shown.visible&&far().every(m=>!m.visible));
 assert.deepEqual(shown.children.map(g=>[g.name,g.userData.color]),cars.map(c=>[c.kind==='bmw'?'BMW E46':'BMW E46 Touring',c.color]));
 const weigh=()=>{let calls=0,triangles=0;shown.traverseVisible(o=>{if(o.isMesh){calls++;triangles+=(o.geometry.index||o.geometry.attributes.position).count/3}});return {calls,triangles}},close=weigh();
 for(const g of shown.children){
  const paint=[];g.traverse(o=>{if(o.isMesh&&o.material.name==='paint')paint.push('#'+o.material.color.getHexString())});assert.deepEqual([...new Set(paint)],[g.userData.color]);
  const {x,z}=cars[shown.children.indexOf(g)],y=g.matrixWorld.elements;assert.ok(Math.abs(y[12]-x)+Math.abs(y[14]-z)<.01&&Math.abs(y[13]-G.H(x,z))<.12,'height');
 }
 const [one,two]=shown.children;assert.ok(one.children.find(o=>o.material.name==='paint').geometry===two.children.find(o=>o.material.name==='paint').geometry,'both saloons share their shapes');
 show(cars[1].x-50,cars[1].z);const away=weigh();
 let distant=0;for(const m of far())distant+=m.count*m.geometry.index.count/3;
 t.diagnostic(`blakus ${close.calls} izsaukumi un ${close.triangles} trijstūri, 50 m ${away.calls} un ${away.triangles}, tālumā ${far().length} un ${distant}`);
 assert.ok(close.calls<165&&close.triangles<100000&&away.calls<110&&far().length===2);
 show(cars[1].x-90,cars[1].z);assert.ok(!near().visible&&far().every(m=>m.visible));
});
test('Baznīcas iela 16 is solid where the cottage, its porch and the garage really stand',()=>{
 const of=i=>town.buildings.find(b=>b.i===i),house=of(659613552),garage=of(659613559);
 const long=p=>p.map(([x,z],i)=>{const [u,v]=p[(i+1)%p.length];return Math.hypot(u-x,v-z)});
 assert.ok(Math.abs(Math.max(...long(house.p))-8.6)<.01&&Math.abs(Math.max(...long(garage.p))-14.5)<.01);
 assert.ok(G.blocked(51,-365,.1),'porch');assert.ok(!G.blocked(50.4,-369.2,.3),'the corner in front of the porch');
 assert.ok(G.blocked(58,-363,.1),'the back of the cottage');assert.ok(G.blocked(54.5,-345,.1),'the far end of the garage');
 // A car can stand before the garage doors. Neither building reaches the drive to the tyre shop.
 assert.ok(!G.blocked(52.8,-359.6,.8));
 for(const b of [house,garage])for(const [x] of b.p)assert.ok(x<63);
});
test('The stripped E46 stands behind Baznīcas iela 16 and the old tractor spot is clear',()=>{
 const [show]=updates,tractors=G.kinds.find(k=>k.name==='traktoriņš').items;
 assert.ok(!tractors.some(o=>Math.hypot(o.x-57.11,o.z+355.27)<6));
 assert.ok(!G.blocked(57.11,-355.27,1),'old tractor collision');
 assert.ok(tractors.some(o=>Math.hypot(o.x-33.8,o.z+349)<.2),'neighbour at No. 14');
 const x=60.68,z=-355.58;
 show.finish(x,z);show(x,z);
 const shell=scene.getObjectByName('BMW E46 uz klučiem'),m=shell.matrixWorld.elements;
 assert.ok(shell.visible&&Math.hypot(m[12]-x,m[14]-z)<.1);
 assert.ok(G.carBlocked(x,z,-.54,'golf3'));
 const paint=shell.children.find(o=>o.material.name==='paint');
 assert.ok(paint.material.color.r>5*Math.max(paint.material.color.g,paint.material.color.b));
 assert.ok(paint.position.y>.15&&paint.geometry.index.count>0);
 // Only the four stacks under the sills may touch the ground. Both axles must be clear.
 const feet=new Set();
 for(const o of shell.children){
  if(o.userData.contactShadow)continue;
  const p=o.geometry.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)+o.position.y<.1){
   assert.ok(Math.abs(p.getZ(i))<1.1&&Math.abs(p.getX(i))>.45,'outside a jacking point');
   feet.add(Math.sign(p.getX(i))+','+Math.sign(p.getZ(i)));
  }
 }
 assert.equal(feet.size,4);
 assert.ok(!shell.children.some(o=>/tyre|wheel|tread|glass/i.test(o.material.name)));
 show(x+300,z);assert.ok(!shell.visible);
});

test('The school oval has clear asphalt on both bends and straights, grass in the middle',()=>{
 for(const offset of [-2,0,2]){
  const p=G.schoolOval(offset);
  for(let i=1;i<p.length;i++){
   const [a,b]=p[i-1],[u,v]=p[i],n=Math.ceil(Math.hypot(u-a,v-b)*2);
   for(let j=0;j<n;j++){
    const x=a+(u-a)*j/n,z=b+(v-b)*j/n;
    assert.equal(G.surface({x,z}).type,0);
    assert.equal(G.lookAt(x,z),0);
    assert.ok(!G.blocked(x,z,.95),'obstacle at '+x+', '+z);
   }
  }
 }
 assert.equal(G.surface({x:-567.5,z:7.4}).type,2);
 for(const [u,v,type] of [[-63,28,0],[0,28.5,0],[50,0,0],[50,-19,1],[-56,7,1],[-55,-4,2]]){
  const [x,z]=G.stadiumPoint(u,v);
  assert.equal(G.surface({x,z}).type,type,'stadium surface at '+u+', '+v);
  assert.ok(!G.blocked(x,z,.95),'obstacle at '+x+', '+z);
 }
});
