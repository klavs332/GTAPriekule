// The player's car joined into few meshes: every corner is where it was, also with the wheels turned, in the driver's view and after a crash.
//   node tools/one_car_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const paper=()=>new Proxy(function(){},{apply:()=>paper(),get:(t,k)=>k==='measureText'?()=>({width:10}):k==='getImageData'||k==='createImageData'?(a,b,w=a,h=b)=>({width:w|0,height:h|0,data:new Uint8ClampedArray((w|0)*(h|0)*4)}):k===Symbol.toPrimitive?()=>0:paper(),set:()=>true});
globalThis.document={createElement:()=>({width:1,height:1,style:{},getContext:paper,toDataURL:()=>''})};
globalThis.location={search:'?viegls',hash:'',href:''};globalThis.matchMedia=q=>({matches:/coarse/.test(q),addEventListener(){}});
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export {makeCar} from './cars.js';export {specs} from './specs.js';export {oneCar} from './one-car.js';export {atOnce} from './steps.js';export {bodyDents} from './dents.js';export {scuffPaint} from './scuffs.js';export {Matrix4,ShaderLib,PerspectiveCamera,Vector3} from 'three'`},
 bundle:true,write:false,format:'esm',platform:'node',target:'es2022',loader:{'.jpg':'dataurl','.hdr':'binary','.bin':'binary'}});
const {makeCar,specs,oneCar,atOnce,bodyDents,scuffPaint,Matrix4,ShaderLib,PerspectiveCamera,Vector3}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const camera=new PerspectiveCamera();camera.position.set(3,1,-6);camera.updateMatrixWorld();
/** Every triangle the camera or a lamp gets, as a sum over its corners that no change of order alters. */
function seen({group},shadow){
 group.updateMatrixWorld(true);let draws=0,triangles=0;const sum=[0,0,0,0],v=new Vector3(),m=new Matrix4();
 const walk=o=>{
  if(!o.visible)return;
  if(o.isMesh&&o.layers.mask&1&&(!shadow||o.castShadow)){
   const g=o.geometry,joined=o.userData.joined,depth=o.customDepthMaterial;let get=()=>m.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld),position=g.attributes.position,knot=joined&&g.attributes.knot,uniforms;
   if(joined&&shadow){o.onBeforeShadow(null,o,camera,camera,g,depth);position=g.attributes.shade;knot=g.attributes.shadeKnot}
   const {start,count}=g.drawRange,from=start,to=Math.min(count,(g.index||position).count-start)+start;
   if(knot){
    const {vertexShader,fragmentShader}=ShaderLib[shadow?'depth':{MeshPhongMaterial:'phong',MeshBasicMaterial:'basic'}[o.material.type]||'standard'],shader={uniforms:{},vertexShader,fragmentShader};(shadow?depth:o.material).onBeforeCompile(shader);uniforms=shader.uniforms;
    if(!shadow)o.onBeforeRender(null,null,camera);
    get=i=>m.fromArray(uniforms.bones.value,knot.getX(i)*16);
   }
   let own=0;const p=[new Vector3(),new Vector3(),new Vector3()];
   for(let i=from;i<to;i+=3){
    for(let k=0;k<3;k++){const j=g.index?g.index.getX(i+k):i+k;p[k].fromBufferAttribute(position,j).applyMatrix4(get(j))}
    // A part that is hidden or drawn by itself has shrunk to a point.
    if(v.subVectors(p[1],p[0]).cross(p[2].clone().sub(p[0])).lengthSq()<1e-22)continue;
    own++;for(const q of p){sum[0]+=q.x;sum[1]+=q.y;sum[2]+=q.z;sum[3]+=q.lengthSq()}
   }
   triangles+=own;if(own)draws++;
   if(joined&&shadow)o.onAfterShadow();
  }
  o.children.forEach(walk);
 };
 walk(group);return {draws,triangles,sum};
}
const same=(a,b,what)=>{assert.equal(b.triangles,a.triangles,what+': triangles');a.sum.forEach((v,i)=>assert.ok(Math.abs(v-b.sum[i])<=1e-7*Math.abs(v)+.002*Math.sqrt(a.triangles),`${what}: ${v} ${b.sum[i]}`))};
const ready=(kind,options)=>{const auto=makeCar(kind,{phone:true,plate:'BEMBIS',ages:true,...options});scuffPaint(auto.chassis);auto.group.position.set(40,2,-7);auto.group.rotation.y=.7;return auto};

test('Every car is drawn in far fewer calls and none of its corners has moved',t=>{
 for(const kind of Object.keys(specs).filter(k=>k!=='getz')){
  const auto=ready(kind),one=oneCar(auto);
  // Standing, on the move and from the driver's seat: spokes dissolve, front wheels turn, the cabin goes away.
  const poses=[[0,0],[22,.3],[3,.1,true]],pose=([v,steer,inside])=>{auto.lean(v?.03:0,v?-.02:0);auto.update(.01,v,steer,false,inside);for(const w of auto.wheels)w.rolling.rotation.x=.4+v;one.update(.01)};
  const before=poses.map(p=>{pose(p);return [seen(auto),seen(auto,true)]});
  pose(poses[0]);atOnce(one.steps());
  const after=poses.map(p=>{pose(p);return [seen(auto),seen(auto,true)]});
  before.forEach((b,i)=>{same(b[0],after[i][0],kind+' '+poses[i]);same(b[1],after[i][1],kind+' shadow '+poses[i])});
  t.diagnostic(`${kind}: ${before[1][0].draws}+${before[1][1].draws} -> ${after[1][0].draws}+${after[1][1].draws}`);
  assert.equal(after[1][1].draws,1,kind+' one shadow');assert.ok(after[1][0].draws<=before[1][0].draws*.75,kind); // the Volvo and the vans have few to begin with
  one.release();pose(poses[1]);same(before[1][0],seen(auto),kind+' taken apart');auto.dispose();
 }
});
test('The cars of others on a phone are joined with their lamps',t=>{
 for(const kind of Object.keys(specs).filter(k=>k!=='getz')){
  const auto=makeCar(kind,{remote:true,plate:'BEMBIS'}),one=oneCar(auto),pose=()=>{auto.update(.01,22,.2,true);for(const w of auto.wheels)w.rolling.rotation.x=1};
  pose();const a=[seen(auto),seen(auto,true)];atOnce(one.steps());pose();one.update(.01);const b=[seen(auto),seen(auto,true)];
  same(a[0],b[0],kind);same(a[1],b[1],kind+' shadow');t.diagnostic(`${kind}: ${a[0].draws}+${a[1].draws} -> ${b[0].draws}+${b[1].draws}`);assert.ok(b[0].draws<=a[0].draws*.75,kind);auto.dispose();
 }
});
test('A dent shows at once, and a while later the car is joined again',()=>{
 const auto=ready('golf3'),dents=bodyDents(auto),one=oneCar(auto);atOnce(one.steps());auto.update(.01,0,0,false);one.update(.01);
 const calm=seen(auto).draws;
 dents.hit(.1,[{x:0,z:-2,nx:0,nz:1,speed:14}]);for(let i=0;i<400;i++){dents.hit(.02);one.update(.02)}
 const all=()=>{const s=seen(auto),d=seen(auto,true);one.release();const a=seen(auto),b=seen(auto,true);same(a,s,'dented');same(b,d,'dented shadow');return s.draws};
 assert.ok(all()<=calm);
 // And in the very frame of the next blow.
 atOnce(one.steps());dents.hit(.1,[{x:.8,z:1,nx:-1,nz:0,speed:12}]);for(let i=0;i<60;i++){dents.hit(.001);one.update(.001)}
 assert.ok(seen(auto).draws>calm);all();dents.dispose();auto.dispose();
});
test('New rims are joined too',()=>{
 const auto=ready('golf3'),one=oneCar(auto);atOnce(one.steps());auto.rims(1,'stars','#c02020');for(let i=0;i<300;i++){auto.update(.02,0,0,false);one.update(.02)}
 const s=seen(auto);one.release();const a=seen(auto);same(a,s,'rims');assert.ok(s.draws<a.draws*.62,`${a.draws} ${s.draws}`);auto.dispose();
});
