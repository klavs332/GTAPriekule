// Smaller versions of the same car bodies. A colour palette and one indexed draw per bay.
import {build} from 'esbuild';
import fs from 'node:fs';
import {Vector3} from 'three';
const bundle=await build({entryPoints:['src/cars.js'],format:'esm',bundle:true,write:false,loader:{'.bin':'binary','.jpg':'dataurl','.hdr':'binary'}});
const {makeCar,garage}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const context=new Proxy({measureText:()=>({width:100})},{get:(target,key)=>target[key]||(()=>context)});
globalThis.document={createElement:()=>({getContext:()=>context})};
const blocks=[],index={};
let offset=0;
for(const {id,color} of garage){
 if(id==='t5')continue;
 const car=makeCar(id,{phone:true,remote:true,color:'#fe01cd'}),palette=[-1],v=new Vector3(),faces=[],xyz=[],vertices=new Map(),seen=new Set();
 car.group.updateMatrixWorld(true);
 car.group.traverseVisible(mesh=>{
  if(!mesh.isMesh||mesh.material.opacity<.18)return;
  const {geometry:g,material:m}=mesh,a=g.attributes.position;
  if(!a||m.transparent&&a.count<=6)return;
  let c=m.color?.getHex()??0x26374a;
  if(c===0xfe01cd||m.name==='paint'||m.color&&m.color===car.paint)c=-1;
  else if(/glass|window/i.test(mesh.name+' '+m.name)||m.transparent)c=0x203044;
  else if(c===0xffffff)c=0x78818b;
  if(!palette.includes(c)&&palette.length<255)palette.push(c);
  const slot=Math.max(0,palette.indexOf(c)),ix=g.index?.array;
  const mapped=new Int32Array(a.count).fill(-1);
  function vertex(i){
   if(mapped[i]>=0)return mapped[i];
   v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
   const key=[Math.round(v.x*12),Math.round(v.y*14),Math.round(v.z*12),slot].join();
   const p=[Math.round(v.x*99)+128,Math.round(v.y*98)+10,Math.round(v.z*44)+128,slot].map(n=>Math.max(0,Math.min(255,n)));
   if(!vertices.has(key)){vertices.set(key,xyz.length/4);xyz.push(...p)}
   return mapped[i]=vertices.get(key);
  }
  for(let i=0;i<(ix?.length??a.count);i+=3){
   const x=vertex(ix?ix[i]:i),y=vertex(ix?ix[i+1]:i+1),z=vertex(ix?ix[i+2]:i+2);
   if(x===y||x===z||y===z)continue;
   const key=[x,y,z].sort((a,b)=>a-b).join();
   if(!seen.has(key)){seen.add(key);faces.push(x,y,z)}
  }
 });
 if(xyz.length/4>65535)throw Error(id);
 index[id]={offset,count:xyz.length/4,n:faces.length,palette,color};
 blocks.push(Buffer.from(xyz),Buffer.from(Uint16Array.from(faces).buffer));
 offset+=xyz.length+faces.length*2;
 console.log(id,vertices.size,faces.length/3,xyz.filter((x,i)=>i%4===3&&!x).length);
 car.dispose();
}
const meta=Buffer.from(JSON.stringify(index)),prefix=Buffer.alloc(4+meta.length+meta.length%2,32);
prefix.writeUInt32LE(prefix.length);meta.copy(prefix,4);
fs.writeFileSync('data/cars/hangar.bin',Buffer.concat([prefix,...blocks]));
