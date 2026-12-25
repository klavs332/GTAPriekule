// Everything yards.js, street-life.js and greenery.js put into the town, checked against the roads and
// races by its real outline and not by the rules it was placed with.   node tools/town_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {build} from 'esbuild';
const load=async more=>{
 const out=await build({stdin:{resolveDir:'src',contents:`export * from './town.js';export * from './clear.js';export {kinds} from './instances.js';export {routes} from './routes.js';
  export {obstacles} from './impacts.js';export {cornerAt,near,foot} from './corners.js';export {lotAt} from './places.js';export {verges} from './verges.js';export {props} from './props.js';export {schoolyard} from './schoolyard.js';
  export {yards} from './yards.js';export {streetLife} from './street-life.js';export {greenery} from './greenery.js';export {Scene,Matrix4,Vector3,Euler,Quaternion} from 'three';${more}`},
  bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
 return import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
};
// The painted canvases do not matter here.
const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='measureText'?()=>({width:10}):k==='getImageData'||k==='createImageData'?(a,b,w=a,h=b)=>({data:new Uint8ClampedArray(Math.max(4,w*h*4))}):()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}});
globalThis.document??={createElement:()=>({width:0,height:0,style:{},getContext:()=>ctx})};
const G=await load("export {soilAt} from './soil.js'"),{town}=G,scene=new G.Scene(),excluded=new Set();
G.verges(scene,town,excluded);G.props(scene,town);
const old=G.obstacles.length,updates=[];
const time={};for(const [name,make] of [['yards',G.yards],['streetLife',G.streetLife],['greenery',G.greenery]]){const t=performance.now();updates.push(make(scene,town,excluded));time[name]=Math.round(performance.now()-t)}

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
 for(const [id,r] of Object.entries(G.routes))for(let i=2;i<r.track.length-2;i+=2){
  const [x,z,half]=r.track[i],dir=r.heading(i);
  for(const s of [-1,-.5,0,.5,1]){
   const off=s*(half-1),X=x+Math.cos(dir)*off,Z=z+Math.sin(dir)*off;
   for(const o of G.obstacles.slice(old)){if(Math.abs(o.x-X)>12||Math.abs(o.z-Z)>12)continue;const [u,v]=G.foot(X,Z,[o.x,o.z],[o.x2,o.z2+1e-6]);assert.ok(Math.hypot(u-X,v-Z)>.95+o.radius,id+' '+o.kind+' '+o.x.toFixed(1)+', '+o.z.toFixed(1))}
  }
 }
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
