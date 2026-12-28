import {lamps as shotLights} from '../../src/kino/person.js';
import {adapt} from './fit.js';
import * as T from 'three';
import {person,bare,lamps} from './person.js';
import {body} from '../../src/kino/body.js';
import {clips} from '../../src/kino/clips.js';
import {pose,EYE} from '../../src/film/scene02.js';

async function open(){
 const group=()=>new T.Group(),one=async id=>{const actor=await (id==='gatis'?person:bare)(id),man=body(actor);return {actor,man,rig:man.rig}};
 const men={gatis:await one('gatis'),tomass:await one('tomass')},stage={men,moves:await clips(),door(){},floor:()=>0,fans:[],legs:group(),mobile:group(),beer:{group:group(),cap:group()},loose:group(),fire:{group:group()},shades:[group(),group(),group()]};
 Object.assign(lamps,shotLights);await adapt(men.gatis.actor);
 return stage;
}
async function extract(){
 const stage=await open(),camera=new T.PerspectiveCamera(),scene=new T.Scene();scene.add(stage.men.gatis.actor.group);
 camera.aspect=16/9;camera.position.set(-.34,1.205,.27);camera.lookAt(-.857,1.164,-.089);camera.fov=31;camera.updateProjectionMatrix();camera.updateMatrixWorld();
 const meshes={};stage.men.gatis.actor.group.traverse(o=>{if(o.isMesh)meshes[({'Mati':'hair','Bārda un uzacis':'beard','gatis seja':'head','gatis ķermenis':'body'})[o.name]]=o});
 async function save(file,buf){
  let s='';let data=new Uint8Array(buf.buffer);for(let i=0;i<data.length;i+=32768)s+=String.fromCharCode(...data.subarray(i,i+32768));await window.dump('geo/'+file,btoa(s));
 }
 const info={camera:camera.matrixWorld.toArray(),fov:camera.fov};
 for(const [name,o] of Object.entries(meshes)){
  const g=o.geometry,idx=g.index.array,used=[...new Set(idx)].sort((a,b)=>a-b),map=new Map(used.map((p,i)=>[p,i]));
  o.userData.ids=used;
  info[name]=used.length;
  await save(name+'.tri',Uint32Array.from(idx,i=>map.get(i)));
  for(const a of ['position','uv','skinIndex','frontUV','color','normal']){
   const attr=g.attributes[a];if(!attr)continue;
   const d=new Float32Array(used.length*attr.itemSize);
   used.forEach((v,i)=>{for(let j=0;j<attr.itemSize;j++)d[i*attr.itemSize+j]=attr.array[v*attr.itemSize+j]});
   await save(name+'.'+a,d);
  }
 }
 await window.dump('geo/info.json',btoa(JSON.stringify(info)));
 const p=new T.Vector3();
 for(const k of [100,61,125,...Array.from({length:80},(_,i)=>i+56).filter(k=>![100,61,125].includes(k))]){
  pose(17.26+k/24,stage);scene.updateMatrixWorld(true);
  for(const [name,o] of Object.entries(meshes)){
   const ids=o.userData.ids,v=new Float32Array(ids.length*3);
   ids.forEach((id,i)=>o.getVertexPosition(id,p).applyMatrix4(o.matrixWorld).toArray(v,3*i));
   await save(name+k+'.xyz',v);
  }
  console.log('frame '+k)
 }
}
window.go=extract;
