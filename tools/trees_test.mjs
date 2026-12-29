// Koku sarakstos ir vieta tikai tiem, ko var redzēt no vienas vietas: jauns ciems citur tos nepalielina (crowds failā src/crowds.js).
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {resolveObjectURL} from 'node:buffer';
import {runInNewContext} from 'node:vm';
import {crowds,countAhead} from '../src/crowds.js';
test('There is room for every tree that can be in reach, and a wood elsewhere takes none',()=>{
 let seed=7;const dice=()=>(seed=seed*16807%2147483647)/2147483647,wood=(x,z,n)=>Array.from({length:n},()=>[x+dice()*600,z+dice()*600,9]);
 const near=[...wood(0,0,900),...wood(-3000,2000,300)],kinds=n=>Uint8Array.from({length:n},(_,i)=>i%2),room=crowds(near,kinds(near.length),2);
 for(let i=0;i<300;i++){
  const x=dice()*700-50,z=dice()*700-50;
  for(const reach of [40,260])for(const type of [0,1]){
   const n=near.filter(([a,b],k)=>k%2===type&&Math.hypot(a-x,b-z)<=reach).length;assert(n<=room(type,reach),`${n} trees, room for ${room(type,reach)}`);
  }
 }
 const more=[...near,...wood(9000,9000,800)],again=crowds(more,kinds(more.length),2);
 for(const reach of [40,260])assert.equal(again(0,reach),room(0,reach));
 assert.equal(crowds([],new Uint8Array(),2)(0,40),1);
});

test('Detailed trees leave the view behind the camera and follow a falling trunk',async()=>{
 const {build}=await import('esbuild');
 const bundle=await build({stdin:{resolveDir:'src',contents:"export {vegetation} from './trees.js';export * as T from 'three'"},
  bundle:true,write:false,format:'esm',plugins:[{name:'flat-ground',setup(b){
   b.onLoad({filter:/[/\\]height\.js$/},()=>({contents:'export const H=()=>0'}));
   b.onLoad({filter:/[/\\]tree-pictures\.js$/},()=>({contents:'export const leafAtlas=()=>({image:{}}),barkPictures=()=>({})'}));
  }}]});
 const {vegetation,T}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
 const scene=new T.Scene(),trunk={},update=vegetation(scene,[[0,18,6]],[trunk]);
 const camera=new T.PerspectiveCamera(60,1,.1,100),view=new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix);
 update(0,0);
 const mesh=trunk.tree.drawn[0];
 // 113 thousand trees with a matrix and a colour each made every clean-up of the memory a quarter longer.
 assert.equal(trunk.tree.matrix,undefined);assert.ok(trunk.tree.packed instanceof Float32Array);
 assert.equal(mesh.geometry.attributes.glow.normalized,true);
 assert.equal(mesh.geometry.attributes.glow.array.BYTES_PER_ELEMENT,2);
 assert.equal(view.intersectsObject(mesh),false);
 // No travel, so only the impact can change the bounds.
 trunk.pose(Math.PI/2,0,-1,30,0);update(0,0);
 assert.equal(view.intersectsObject(mesh),true);
 const crown=mesh.geometry.boundingSphere.clone().applyMatrix4(trunk.tree.matrix);
 assert.ok(mesh.boundingSphere.center.distanceTo(crown.center)+crown.radius<=mesh.boundingSphere.radius);
 update(500,500);assert.equal(mesh.visible,false);
 update(0,0);assert.equal(view.intersectsObject(mesh),true);
});

test('No camera misses a tree it can see, and one looking ahead leaves out those behind',async()=>{
 const {build}=await import('esbuild');
 const bundle=await build({stdin:{resolveDir:'src',contents:"export {vegetation} from './trees.js';export * as T from 'three'"},
  bundle:true,write:false,format:'esm',plugins:[{name:'flat-ground',setup(b){
   b.onLoad({filter:/[/\\]height\.js$/},()=>({contents:'export const H=()=>0'}));
   b.onLoad({filter:/[/\\]tree-pictures\.js$/},()=>({contents:'export const leafAtlas=()=>({image:{}}),barkPictures=()=>({})'}));
  }}]});
 const {vegetation,T}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
 let seed=11;const dice=()=>(seed=seed*16807%2147483647)/2147483647;
 const trees=Array.from({length:2500},()=>[dice()*900-450,dice()*900-450,5+dice()*22]),trunks=trees.map(()=>({}));
 const scene=new T.Scene(),update=vegetation(scene,trees,trunks),renderer={getRenderTarget:()=>null,domElement:{width:800,height:450}};
 const meshes=scene.children.filter(m=>m.isInstancedMesh),camera=new T.PerspectiveCamera(51,16/9,.05,705),mirror=new T.PerspectiveCamera(40,2,.1,700);
 // A list for every kind would be a draw of its own in every frame, for a few pictures of two triangles each.
 const pictured=new Set();assert.equal(meshes.filter(m=>m.plate).length,3);
 // Leaves are dear: they come after the houses (0), so that none is worked out behind a wall, the near ones first, and before the ground (.5).
 const order=[...new Set(meshes.map(m=>m.renderOrder))].sort();assert.equal(order.length,3);assert.ok(order[0]>0&&order[2]<.5);
 assert.ok(meshes.every(m=>m.renderOrder===order[m.plate?2:m.castShadow?0:1]));
 const frustum=new T.Frustum(),matrix=new T.Matrix4(),at=new T.Vector3(),size=new T.Vector3(),turn=new T.Quaternion(),ball=new T.Sphere(),counts=new Map();
 /** Draws one view as three.js does and looks for trees it left out. */
 function look(camera,what){
  camera.updateMatrixWorld();camera.updateProjectionMatrix();
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  let shown=0,all=0;
  for(const m of meshes)if(m.visible){
   const whole=m.count;m.onBeforeRender(renderer,scene,camera);counts.set(m,m.count);shown+=m.count;all+=whole;
   m.onAfterRender();assert.equal(m.count,whole);
  }
  for(const {tree} of trunks)if(tree.generation)for(let k=0;k<tree.count;k+=2){
   const m=tree.drawn[k],i=tree.drawn[k+1];if(i<counts.get(m)||tree.drawn[k].group.generation!==tree.generation)continue;
   if(m.plate){assert.equal(m.plate.array[i*2],tree.type);assert.ok(m.plate.array[i*2+1]>0);pictured.add(tree.type)}
   m.getMatrixAt(i,matrix);matrix.decompose(at,turn,size);
   // A ball that is surely inside the crown, and the whole trunk when it lies.
   for(const h of [.1,.5,.9]){ball.center.set(0,h,0).applyMatrix4(matrix);ball.radius=.23*Math.min(size.x,size.z);assert.ok(!frustum.intersectsSphere(ball),what+': a tree is missing')}
  }
  return shown/all;
 }
 let x=0,z=0,dir=0,ahead=1;
 update(x,z);
 for(let i=0;i<500;i++){
  const kind=i%50;
  dir+=(dice()-.4)*.3;const step=dice()*2.2;x+=Math.sin(dir)*step;z-=Math.cos(dir)*step;
  if(kind===30){x=dice()*400-200;z=dice()*400-200}
  if(kind===20)trunks.map(o=>[o,Math.hypot(o.tree.x-x,o.tree.z-z)]).sort((a,b)=>a[1]-b[1])[0][0].pose(Math.PI/2,Math.sin(dir),-Math.cos(dir),dice()*8,0);
  const away=kind===40?Math.PI:kind>43?dice()*6:0,pitch=kind===45?-1.3:kind===46?.6:-.12,back=4+dice()*9;
  camera.fov=45+dice()*45;camera.aspect=.6+dice()*1.6;
  camera.position.set(x-Math.sin(dir+away)*back,1+dice()*6,z+Math.cos(dir+away)*back);camera.rotation.set(pitch,-dir-away,kind===47?.4:0,'YXZ');
  update(x,z);
  mirror.position.copy(camera.position);mirror.rotation.set(0,-dir+Math.PI,0,'YXZ');
  look(mirror,'mirror '+i);look(camera,'view '+i);
 }
 assert.ok(pictured.size>8,'each distant tree shows a picture of its own kind');
 // Standing still and looking on, the lists settle within a few frames. Also after a jump ahead, where the old wedge still holds the view.
 camera.fov=51;camera.aspect=16/9;x=0;z=200;
 for(const turn of [0,0,1.5,3,4.5]){
  for(let i=0;i<5;i++){update(x,z);camera.position.set(x-Math.sin(turn)*7,3,z+Math.cos(turn)*7);camera.rotation.set(-.1,-turn,0,'YXZ');ahead=look(camera,'turn '+turn)}
  assert.ok(ahead<.5,'draws '+ahead.toFixed(2)+' of the trees around');z=-100;
 }
});

test('A crown costs no more looks at its pictures than it needs, in summer and with bare twigs',async()=>{
 const {build}=await import('esbuild');
 const bundle=await build({stdin:{resolveDir:'src',contents:"export {vegetation} from './trees.js';export * as T from 'three'"},
  bundle:true,write:false,format:'esm',plugins:[{name:'flat-ground',setup(b){
   b.onLoad({filter:/[/\\]height\.js$/},()=>({contents:'export const H=()=>0'}));
   b.onLoad({filter:/[/\\]tree-pictures\.js$/},()=>({contents:'export const leafAtlas=()=>({image:{}}),barkPictures=()=>({})'}));
  }}]});
 const code=Buffer.from(bundle.outputFiles[0].contents).toString('base64'),before=globalThis.location;
 try{
  for(const search of ['?atrs','?viegls','?videjs','?pilns','?atrs&ziema','?viegls&ziema','?videjs&ziema','?pilns&ziema']){
   globalThis.location={search};
   const {vegetation,T}=await import('data:text/javascript;base64,'+code+'#'+search),scene=new T.Scene();
   vegetation(scene,[[0,18,6]],[{}]);
   const trees=scene.children.filter(m=>m.isInstancedMesh),bare=trees.some(m=>Array.isArray(m.material));
   assert.equal(bare,search.endsWith('ziema'),search);
   for(const tree of trees)for(const material of [tree.material].flat()){
    const {vertexShader,fragmentShader}=T.ShaderLib.lambert,shader={uniforms:{},vertexShader,fragmentShader};material.onBeforeCompile(shader);const f=shader.fragmentShader;
    if(tree.plate){
     // The pictures have no anisotropy, so the slopes would tell the card nothing more than the level does.
     assert.ok(f.includes('t=textureLod(map,to,level),d=textureLod(second,to,level)')&&!f.includes('textureGrad('),search);
    }else{
     // Only a strong computer looks at a leaf along its slope, and nobody at the bark where there is none.
     assert.equal(f.includes('t=texture2D(map,vMapUv'),search.startsWith('?pilns'),search);
     assert.match(f,/skin=vec4\(\.5\);if\(leafy<\.5\)skin=texture(Lod|Grad)\(bark,vBark/);assert.ok(!f.includes('texture(bark'),search);
    }
   }
  }
 }finally{if(before===undefined)delete globalThis.location;else globalThis.location=before}
});

test('Tree counts use the same cells and never wait for the worker',async t=>{
 const trees=[[-100,0],[-75,0],[-75.00000001,0],[0,200],[20,205]],kinds=new Uint8Array([0,0,1,1,1]);
 const reaches=[1,45,300],expected=crowds(trees,kinds,2);
 const check=room=>{for(const r of reaches)for(let i=0;i<2;i++)assert.equal(room(i,r),expected(i,r))};
 const original=globalThis.Worker;
 t.after(()=>{if(original===undefined)delete globalThis.Worker;else globalThis.Worker=original});
 let w;
 globalThis.Worker=class{
  constructor(url){w=this;this.source=resolveObjectURL(url).text()}
  postMessage(data,transfer){this.data=structuredClone(data,{transfer})}
  terminate(){this.stopped=true}
 };
 const start=()=>countAhead(trees,kinds,2,reaches);
 const prepared=start(),scope={postMessage:data=>w.onmessage({data})};
 runInNewContext(await w.source,scope);
 scope.onmessage({data:w.data});assert.ok(w.stopped);check(prepared());
 const late=start();check(late());assert.ok(w.stopped);
 const failed=start();w.onerror();check(failed());assert.ok(w.stopped);
 globalThis.Worker=class{constructor(){throw Error('disabled')}};
 check(start()());
});
