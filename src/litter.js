import * as T from 'three';
import {H} from './height.js';
import {town,closest,blocked} from './town.js';
import {winter,december} from './season.js';
import {light} from './device.js';

const CELL=8,REACH=light?20:31,GRID=4; // metres; the ground mesh is made of 4 m squares
const palette=list=>list.map(c=>new T.Color(c));
const leaves=palette(december?[0x6b4a2a,0x7d5a33,0x5a4029,0x8a6a3d,0x4c3826,0x94713a]:[0x5d6b30,0x6f7433,0x7a6a35,0x4f5c2b,0x86703a,0xa38c44]);
const wood=palette([0x4d4034,0x5f5040,0x3d342b]),grit=palette([0x8b8780,0x746f68,0x9d9588,0x625d57]),sand=palette([0x957b5b,0x7d684c,0xa38c6a]);
/** Height of the drawn ground, which is flatter than H between its 4 m corners. */
function land(corners){
 const at=(i,j)=>{
  const id=i*10000+j;
  if(!corners.has(id))corners.set(id,H(i*GRID,j*GRID));
  return corners.get(id);
 };
 return (x,z)=>{
  const i=Math.floor(x/GRID),j=Math.floor(z/GRID),u=x/GRID-i,v=z/GRID-j,b=at(i,j+1),d=at(i+1,j);
  if(u+v<1){const a=at(i,j);return a+u*(d-a)+v*(b-a)}
  const c=at(i+1,j+1);return c+(1-u)*(b-c)+(1-v)*(d-c);
 };
}
function batch(scene,pos,index,middle){
 const flat=new T.BufferGeometry();
 flat.setAttribute('position',new T.Float32BufferAttribute(pos,3));flat.setIndex(index);flat.computeVertexNormals();
 const geo=new T.InstancedBufferGeometry().copy(flat);geo.instanceCount=0;
 let room=0,data,buffer;
 const material=new T.MeshLambertMaterial({side:T.DoubleSide});
 material.onBeforeCompile=shader=>{
  shader.uniforms.middle=middle;
  shader.vertexShader='attribute vec4 spot,form;attribute vec3 tint;uniform vec2 middle;varying vec3 litter;\nmat2 turned(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}\n'+shader.vertexShader
   .replace('#include <beginnormal_vertex>',`vec3 objectNormal=normal/max(form.xyz,vec3(.001));
   objectNormal.xy=turned(form.w)*objectNormal.xy;objectNormal.xz=turned(spot.w)*objectNormal.xz;objectNormal=normalize(objectNormal);`)
   .replace('#include <begin_vertex>',`
   // Pieces shrink to nothing towards the rim, so none of them pops up.
   vec3 transformed=position*form.xyz*(1.-smoothstep(${(REACH*.55).toFixed(1)},${(REACH*.96).toFixed(1)},distance(spot.xz,middle)));
   transformed.xy=turned(form.w)*transformed.xy;transformed.xz=turned(spot.w)*transformed.xz;
   transformed+=spot.xyz;litter=tint;`);
  shader.fragmentShader='varying vec3 litter;\n'+shader.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=litter;');
 };
 const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.visible=false;scene.add(mesh);
 /** Joins the pieces of all cells, 11 numbers each, into one buffer. */
 return lists=>{
  let size=0;for(const list of lists)size+=list.length;
  if(size>room){
   room=Math.ceil(size*1.4/1100)*1100;data=new Float32Array(room);
   if(buffer)geo.dispose();
   buffer=new T.InstancedInterleavedBuffer(data,11).setUsage(T.DynamicDrawUsage);
   for(const [name,n,o] of [['spot',4,0],['form',4,4],['tint',3,8]])geo.setAttribute(name,new T.InterleavedBufferAttribute(buffer,n,o));
  }
  let at=0;for(const list of lists){data.set(list,at);at+=list.length}
  geo.instanceCount=size/11;mesh.visible=size>0;
  if(size){buffer.clearUpdateRanges();buffer.addUpdateRange(0,size);buffer.needsUpdate=true}
 };
}

/**
 * Fallen leaves, twigs and grit along the road edges near the car. What lies on
 * a metre of kerb follows from the road alone, so it is the same on every visit.
 */
export function litter(scene){
 if(winter)return ()=>{};
 const middle={value:new T.Vector2()};
 // A pointed leaf folded along its rib, and a lump that makes both stones and twigs.
 const showLeaves=batch(scene,[0,.10,-.5, 0,.02,.5, .33,.17,-.12, .22,.06,.24, -.33,.22,-.12, -.22,.04,.24, 0,0,.02],
  [0,6,2, 2,6,3, 3,6,1, 0,4,6, 4,5,6, 5,1,6],middle);
 const showBits=batch(scene,[-.5,.3,-.1, .5,.35,.12, .05,.9,-.12, .1,.1,.5, -.12,.1,-.5],[0,3,2, 3,1,2, 1,4,2, 4,0,2],middle);
 const roads=town.roads.filter(r=>r.w>=3&&!r.bridge),trees=new Map(),cells=new Map(),key=(i,j)=>i*10000+j;
 for(const [x,z] of town.trees){
  const id=key(Math.floor(x/CELL),Math.floor(z/CELL));
  if(!trees.has(id))trees.set(id,[]);
  trees.get(id).push([x,z]);
 }
 function shade(x,z){
  const i=Math.floor(x/CELL),j=Math.floor(z/CELL);let sum=0;
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const [u,v] of trees.get(key(a,b))||[])sum+=Math.max(0,1-Math.hypot(u-x,v-z)/8);
  return Math.min(1,sum);
 }
 function fill(ci,cj){
  const flat=[],bits=[],height=land(new Map()),mx=(ci+.5)*CELL,mz=(cj+.5)*CELL;
  let seed=0;
  const random=()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
  const pick=list=>list[Math.floor(random()*list.length)];
  for(const r of roads){
   const near=CELL*.71+r.w/2+1;
   if(mx<r.box[0]-near||mx>r.box[2]+near||mz<r.box[1]-near||mz>r.box[3]+near)continue;
   const kerb=(r.w>=6||r.one&&r.k==='primary')&&!r.dirt;
   for(let k=1;k<r.p.length;k++){
    const [ax,az]=r.p[k-1],[bx,bz]=r.p[k],len=Math.hypot(bx-ax,bz-az);
    if(len<.3)continue;
    const fx=(bx-ax)/len,fz=(bz-az)/len,along=(mx-ax)*fx+(mz-az)*fz;
    if(Math.abs((mz-az)*fx-(mx-ax)*fz)>near)continue;
    const n=Math.ceil(len),step=len/n;
    for(let m=Math.max(0,Math.floor((along-near)/step));m<Math.min(n,(along+near)/step);m++)for(const side of [-1,1]){
     const d=(m+.5)*step,ex=ax+fx*d-fz*side*r.w/2,ez=az+fz*d+fx*side*r.w/2;
     if(Math.floor(ex/CELL)!==ci||Math.floor(ez/CELL)!==cj)continue;
     seed=Math.imul(r.i,374761393)^Math.imul(k*4096+m*2+(side+1)/2,668265263);
     // Wind and water gather everything into loose drifts.
     const drift=.3+1.4*Math.max(0,Math.sin(ex*.83+2*Math.sin(ez*.31))*Math.sin(ez*.77+ex*.21)+.25),under=shade(ex,ez),few=light?.4:1;
     const count=mean=>Math.floor(mean*few*drift+random());
     const place=(list,wide,y,sx,sy,sz,tilt,c)=>{
      const q=random(),e=q<.42?-((q/.42)**2)*wide*.55:((q-.42)/.58)**1.7*wide,o=side*(r.w/2+(kerb?0:.08)+e),g=(m+random())*step;
      const x=ax+fx*g-fz*o,z=az+fz*g+fx*o,way=random()*6.283,dim=.72+.5*random();
      const near=closest(x,z);
      if(near.s&&near.d<near.s.r.w/2-.6||blocked(x,z,.06,false,false))return;
      list.push(x,height(x,z)+y,z,way,sx,sy,sz,tilt,c.r*dim,c.g*dim,c.b*dim);
     };
     for(let a=count((december?6:2.8)+under*(december?32:19));a>0;a--){
      const s=.055+.06*random();
      place(flat,1+under*1.4,.008+.02*random(),s*(.8+.5*random()),s*(.5+random()),s*1.25,(random()-.5)*.4,pick(leaves));
     }
     for(let a=count(light?0:.3+under*2);a>0;a--)place(bits,1.2,.002,.10+.28*random()**2,.012,.011+.008*random(),0,pick(wood));
     for(let a=count(r.dirt?9:kerb?7:9);a>0;a--){
      const s=.018+.045*random()**3;
      place(bits,r.dirt?.9:.6,-.001,s*1.5,s*.8,s*1.2,0,pick(r.dirt||random()<.3?sand:grit));
     }
    }
   }
  }
  return {flat,bits};
 }
 let ci=1e9,cj=1e9,queue=[];
 return (x,z)=>{
  middle.value.set(x,z);
  const i0=Math.floor(x/CELL),j0=Math.floor(z/CELL);
  let changed=false,budget=1;
  if(i0!==ci||j0!==cj){
   if(Math.hypot(i0-ci,j0-cj)>5)budget=Infinity;
   ci=i0;cj=j0;queue=[];
   const n=Math.ceil(REACH/CELL),wanted=new Set();
   for(let i=ci-n;i<=ci+n;i++)for(let j=cj-n;j<=cj+n;j++){
    const far=Math.hypot(i-ci,j-cj);
    if(far>n+.8)continue;
    wanted.add(key(i,j));if(!cells.has(key(i,j)))queue.push([far,i,j]);
   }
   queue.sort((a,b)=>b[0]-a[0]);
   for(const id of cells.keys())if(!wanted.has(id)){cells.delete(id);changed=true}
  }
  while(queue.length&&budget-->0){const [,i,j]=queue.pop();cells.set(key(i,j),fill(i,j));changed=true}
  if(!changed)return;
  const all=[...cells.values()];
  showLeaves(all.map(c=>c.flat));showBits(all.map(c=>c.bits));
 };
}
