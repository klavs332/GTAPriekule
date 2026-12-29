// Which things go into a shadow map, and into which part of it when several frames share the work. See lights() in light.js.
import {Frustum} from 'three';
import {basic,plus} from './device.js';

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
 divide(casters,parts,extra=null){
  this.parts=1;this.share.clear();
  if(!plus){
   const all=extra?casters.concat(extra):casters,work=new Array(parts).fill(0),list=[];
   for(const o of all)if(this.intersectsObject(o))list.push([o,triangles(o)]);
   for(const [o,n] of list.sort((a,b)=>b[1]-a[1])){const least=work.indexOf(Math.min(...work));work[least]+=n;this.share.set(o,least)}
   return work;
  }
  const work=new Array(parts).fill(0),list=this.order??=[];
  // Keep the original order for ties. Reuse the weights without retaining any
  // object after its part has been assigned, even if a district is unloaded.
  let count=0;
  for(let i=0,end=casters.length+(extra?.length||0);i<end;i++){
   const o=i<casters.length?casters[i]:extra[i-casters.length];
   if(!this.intersectsObject(o))continue;
   const entry=list[count++]??={};entry.object=o;entry.weight=triangles(o);
  }
  list.length=count;list.sort((a,b)=>b.weight-a.weight);
  for(const entry of list){
   let least=0;
   for(let i=1;i<parts;i++)if(work[i]<work[least])least=i;
   work[least]+=entry.weight;
   this.share.set(entry.object,least);entry.object=null;
  }
  return work;
 }
}
