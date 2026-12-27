// Which things go into a shadow map, and into which part of it when several frames share the work. See lights() in light.js.
import {Frustum} from 'three';
import {basic} from './device.js';

/** Meshes that are never left out, because their instances may be anywhere. three.js would draw them into every map. */
export const boundless=new Set();
const triangles=o=>{const g=o.geometry;return Math.min(g.drawRange.count,(g.index||g.attributes.position).count)/3*(o.isInstancedMesh?o.count:g.isInstancedBufferGeometry?g.instanceCount:1)};
/** Shadow casters are either the moving ones or everything else, and that may be drawn a part at a time. */
export class Casters extends Frustum{
 constructor(moving){super();this.moving=moving;this.parts=1;this.part=0;this.share=new Map()}
 intersectsObject(o){
  // What has come into the scene since the work was shared out belongs to the last part.
  if(basic&&this.moving)return false; // the dark spot under each car is enough there
  return !!o.userData.moves===this.moving&&(this.parts===1||(this.share.get(o)??this.parts-1)===this.part)&&(boundless.has(o)||super.intersectsObject(o));
 }
 /** Shares out those of `casters` that are in the map, so that every part has about as many triangles. */
 divide(casters,parts){
  this.parts=1;this.share.clear();
  const work=new Array(parts).fill(0),list=[];
  for(const o of casters)if(this.intersectsObject(o))list.push([o,triangles(o)]);
  for(const [o,n] of list.sort((a,b)=>b[1]-a[1])){const least=work.indexOf(Math.min(...work));work[least]+=n;this.share.set(o,least)}
  return work;
 }
}
