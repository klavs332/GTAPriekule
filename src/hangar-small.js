import * as T from 'three';
import packed from '../data/cars/hangar.bin';

// The overview needs no cabin controls, tyres in motion or paint shaders.
let data,models,pending,base;
export function preload(){
 if(data||pending)return;
 function open(bytes){
  data=bytes.byteOffset%2?bytes.slice():bytes;
  base=new DataView(data.buffer,data.byteOffset).getUint32(0,true);
  models=JSON.parse(new TextDecoder().decode(data.subarray(4,base)));
 }
 if(!packed.load)return open(packed);
 if(packed.ready)return open(packed.value);
 pending=packed.load().then(open,()=>{pending=null});
}
export function silhouettes(){
 const kept=new Map(),material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 let made=false;
 function model(o){
  const info=models?.[o.kind];if(!info)return;
  const old=kept.get(o.kind);
  if(old&&old.paint===o.color)return old;
  if(made)return old;
  made=true;
  const {count,n,offset,palette,color}=info,at=base+offset;
  const colors=palette.map(c=>new T.Color(c===-1?o.color??color??'#6e7990':c));
  const pos=new Float32Array(count*3),rgb=new Uint8Array(count*3);
  for(let i=0;i<count;i++){
   const j=at+4*i,k=3*i;
   pos[k]=(data[j]-128)/99;pos[k+1]=(data[j+1]-10)/98;pos[k+2]=(data[j+2]-128)/44;
   const c=colors[data[j+3]];
   rgb[k]=255*c.r;rgb[k+1]=255*c.g;rgb[k+2]=255*c.b;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(pos,3));
  g.setAttribute('color',new T.BufferAttribute(rgb,3,true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(data.buffer,data.byteOffset+at+4*count,n),1));
  g.computeVertexNormals();
  const group=new T.Mesh(g,material);group.matrixAutoUpdate=false;
  if(old){old.auto.group.removeFromParent();old.auto.group.geometry.dispose()}
  const item={auto:{group},paint:o.color};
  kept.set(o.kind,item);return item;
 }
 return {material,begin(){made=false},model};
}
