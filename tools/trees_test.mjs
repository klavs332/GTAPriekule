// Koku sarakstos ir vieta tikai tiem, ko var redzēt no vienas vietas: jauns ciems citur tos nepalielina (crowds failā src/crowds.js).
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {crowds} from '../src/crowds.js';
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
