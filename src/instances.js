// Many small things of one kind with one draw call per material and distance. The list is filled
// once; while driving only what is within reach is copied into the instance buffers.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {H} from './height.js';
import {addObstacle} from './impacts.js';
import {fit,tighten} from './in-view.js';
import {plus} from './device.js';
import {BOARD,LOG,grained,grainOf,surfaceOf,weathered} from './street-surface.js';
import {plainBox} from './quick-shapes.js';

const CELL=48,MOVED=8; // metres between two refills, at most
let made=0;
/** Collects boxes, rods and other shapes with a colour each and joins them into one geometry. */
export function kit(){
 let stuff=null;
 const parts=[],tint=new T.Color(),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),one=new T.Vector3(1,1,1);
 const place=new T.Vector3();
 /** Takes over a shape without an index. */
 function put(g,color,[x,y,z]=[0,0,0],[a,b,c]=[0,0,0],shade=1){
  g.applyMatrix4(m.compose(place.set(x,y,z),q.setFromEuler(e.set(a,b,c)),one));
  for(const n of Object.keys(g.attributes))if(n!=='position'&&n!=='normal'&&n!=='grain')g.deleteAttribute(n);
  const p=g.attributes.position.array,rgb=new Float32Array(p.length);tint.set(color);
  let low=Infinity,high=-Infinity;
  for(let i=1;i<p.length;i+=3){low=Math.min(low,p[i]);high=Math.max(high,p[i])}
  for(let i=0;i<p.length;i+=3){const s=shade+(1-shade)*(p[i+1]-low)/Math.max(.001,high-low);rgb[i]=tint.r*s;rgb[i+1]=tint.g*s;rgb[i+2]=tint.b*s}
  g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g);return k;
 }
 const k={
  /** What the next parts are made of, see street-surface.js. Without it the colour decides. */
  as(kind=null){stuff=kind;return k},
  /** `shade` darkens the foot of the part, 1 is none. */
  add(geometry,color,at,turn,shade){
   if(grained&&!geometry.attributes.grain)geometry.setAttribute('grain',new T.BufferAttribute(grainOf(geometry,stuff??surfaceOf(color)),3));
   const g=geometry.index?geometry.toNonIndexed():geometry.clone();geometry.dispose();
   return put(g,color,at,turn,shade);
  },
  box:(w,h,d,color,at,turn,shade)=>grained?k.add(new T.BoxGeometry(w,h,d),color,at,turn,shade):put(plainBox(w,h,d),color,at,turn,shade),
  rod(r,[a,b,c],[d,f,g],color,sides=6){
   if(grained&&(sides>4||r>.03))sides=Math.min(16,Math.round(sides*1.8));
   const from=new T.Vector3(a,b,c),to=new T.Vector3(d,f,g),dir=to.clone().sub(from),shape=new T.CylinderGeometry(r,r,dir.length(),sides);
   if(grained){const kind=stuff??surfaceOf(color);shape.setAttribute('grain',new T.BufferAttribute(grainOf(shape,kind===BOARD?LOG:kind),3))}
   shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
   return k.add(shape,color,from.add(to).multiplyScalar(.5).toArray());
  },
  done(){const g=mergeGeometries(parts);for(const p of parts)p.dispose();return g}
 };
 return k;
}
/** Every kind there is, for tools/town_test.mjs: {name,near,items,flat}. */
export const kinds=[];
const shared={};
/**
 * The plain material of everything made with `kit`. `use` is '' for a mesh, 'many' for an instanced one and 'tinted' for one
 * with a colour for each: a material in turns on different kinds makes three.js look for its shader anew every time.
 */
export const plainMaterial=(use='')=>shared[use]??=weathered(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'kit');

const axis=new T.Vector3(),fall=new T.Quaternion(),turn=new T.Quaternion(),euler=new T.Euler(),at=new T.Vector3(),size=new T.Vector3(),matrix=new T.Matrix4();
/**
 * `near` and `far` are geometries (`far` may be null: then the near one is used all the way),
 * `least` an even simpler one from `last` metres on,
 * `lod` metres where they change, `reach` metres where the kind disappears, `shadow` metres with a sun shadow (or 0).
 * Returns {put,update,count}. Call update(x,z) every frame.
 */
export function instances(scene,{name,near,far=null,material=null,depthMaterial,lod=45,least=null,last=0,reach=150,shadow=0}){
 const columns=new Map(),items=[],layers=[];
 let first=Infinity,lastColumn=-Infinity;
 // Every kind has a distance of its own, or all of them would be filled again in the same frame.
 const again=(MOVED-2.6*(++made*.618%1))**2;
 let X=Infinity,Z=Infinity,dirty=false,built=false;
 /** {x,z,y?,yaw?,pitch?,roll?,scale?,sy?,color?,solid?}. `solid` is an obstacle for impacts.js without x and z, e.g.
  * {kind:'sign',radius:.2,height:1}; or with x,z,x2,z2 for a long one. It then falls over when hit. */
 function put({x,z,y=H(x,z),yaw=0,pitch=0,roll=0,scale=1,sy=scale,color=null,solid=null}){
  const o={x,z,y,pose:null,rest:null,color:color===null?null:new T.Color(color),q:new T.Quaternion().setFromEuler(euler.set(pitch,yaw,roll,'YXZ')),scale,sy};
  // Keep only occupied cells in the same x then z order as a walk over the full grid.
  const i=Math.floor(x/CELL),j=Math.floor(z/CELL);
  let column=columns.get(i);
  if(!column){columns.set(i,column=[]);first=Math.min(first,i);lastColumn=Math.max(lastColumn,i)}
  let at=column.length;while(at&&column[at-1].j>=j)at--;
  if(column[at]?.j!==j)column.splice(at,0,{j,cell:[]});
  column[at].cell.push(o);items.push(o);dirty=true;
  if(solid)o.obstacle=addObstacle({x,z,...solid,pose(angle,dx,dz,shift,lift){
   o.pose=angle||shift||lift?[angle,dx,dz,shift,lift]:null;dirty=true;
  }});
  return o;
 }
 function build(){
  built=true;if(!items.length)return;
  // The most that can be in reach at once, from the fullest neighbourhood.
  const most=r=>{let n=1;const k=Math.ceil(r/CELL)+1;
   for(const [x,column] of columns)for(const {j} of column){
    let sum=0;
    for(let i=x-k;i<=x+k;i++){
     const row=columns.get(i);if(!row)continue;
     for(const other of row){
      if(other.j>j+k)break;
      if(other.j>=j-k)sum+=other.cell.length;
     }
    }
    n=Math.max(n,sum);
   }
   return Math.min(items.length,n)};
  const tinted=items.some(o=>o.color),stuff=material||plainMaterial(tinted?'tinted':'many');
  const layer=(g,from,to,cast,suffix)=>{
   const mesh=new T.InstancedMesh(g,stuff,most(to+MOVED));
   if(depthMaterial)mesh.customDepthMaterial=depthMaterial;
   mesh.name='Priekule · '+name+suffix;mesh.castShadow=cast;mesh.receiveShadow=true;mesh.count=0;mesh.matrixAutoUpdate=false;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   if(tinted)mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*3).fill(1),3).setUsage(T.DynamicDrawUsage);
   scene.add(mesh);layers.push({mesh,from,to});
  };
  const cuts=[...new Set([0,shadow&&Math.min(shadow,reach),far&&Math.min(lod,reach),least&&Math.min(last,reach),reach].filter(v=>v===0||v))].sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++)layer(least&&cuts[i]>last?least:far&&cuts[i]>lod?far:near,cuts[i-1],cuts[i],cuts[i]<=shadow,i>1?' '+i:'');
 }
 function place(o){
  turn.copy(o.q);at.set(o.x,o.y,o.z);
  if(o.pose){
   const [angle,dx,dz,shift,lift]=o.pose;
   turn.premultiply(fall.setFromAxisAngle(axis.set(dz,0,-dx),angle));at.x+=dx*shift;at.y+=lift;at.z+=dz*shift;
  }
  return matrix.compose(at,turn,size.set(o.scale,o.sy,o.scale));
 }
 let pending=0;
 function update(x,z){
  if(!built)build();
  if(!layers.length)return;
  if(!dirty&&(X-x)**2+(Z-z)**2<again){
   // Refills already have the full cost of copying the instances. On the
   // following frames tighten one distance band at a time, farthest first.
   if(pending){
    const {mesh,padding}=layers[--pending];
    if(mesh.count>2)tighten(mesh,padding);
   }
   return;
  }
  X=x;Z=z;dirty=false;
  for(const l of layers)l.n=0;
  const k=reach+MOVED,low=Math.floor((z-k)/CELL),high=Math.floor((z+k)/CELL),end=Math.min(lastColumn,Math.floor((x+k)/CELL));
  for(let i=Math.max(first,Math.floor((x-k)/CELL));i<=end;i++){
   const column=columns.get(i);if(!column)continue;
   for(let p=0;p<column.length;p++){
    const {j,cell}=column[p];if(j<low)continue;if(j>high)break;
    // Corners of the search square can miss every distance band.
    if(plus){
     const dx=Math.max(0,i*CELL-x,x-(i+1)*CELL),dz=Math.max(0,j*CELL-z,z-(j+1)*CELL);
     if(dx*dx+dz*dz>=reach*reach)continue;
    }
    for(let c=0;c<cell.length;c++){
     const o=cell[c],dx=o.x-x,dz=o.z-z,d=dx*dx+dz*dz;let l=null;
     for(let q=0;q<layers.length;q++)if(d<layers[q].to*layers[q].to){l=layers[q];break}
     if(!l||l.n>=l.mesh.instanceMatrix.count)continue;
     // What stands as it was put has the same matrix every time.
     const to=l.mesh.instanceMatrix.array,at=l.n*16;
     if(o.pose)place(o).toArray(to,at);
     else{const from=o.rest??=new Float32Array(place(o).elements);for(let q=0;q<16;q++)to[at+q]=from[q]}
     if(l.mesh.instanceColor){const {r,g,b}=o.color||white,to=l.mesh.instanceColor.array;to[l.n*3]=r;to[l.n*3+1]=g;to[l.n*3+2]=b}
     l.n++;
    }
   }
  }
  pending=plus?layers.length:0;
  for(const layer of layers){
   const {mesh,n}=layer;
   mesh.count=n;mesh.visible=n>0;if(!n)continue;
   layer.padding=fit(mesh);
   for(const a of [mesh.instanceMatrix,mesh.instanceColor])if(a){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
  }
 }
 kinds.push({name,near,items});
 return {put,update,items,get count(){return items.length}};
}
const white=new T.Color(1,1,1);
