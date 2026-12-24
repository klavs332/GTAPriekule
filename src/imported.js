// Cars modelled by others, converted by tools/car_model.mjs. The authors are named in the menu and README.
import * as T from 'three';
import {enamel,lacquer,plain,plate} from './car.js';
import bmw from '../data/cars/bmw.bin';
const files={bmw},open=new Map(),pi=Math.PI;
export const ready=kind=>kind in files;
function read(kind){
 if(!open.has(kind)){
  const raw=files[kind],data=raw.byteOffset%4?raw.slice():raw,n=new DataView(data.buffer,data.byteOffset).getUint32(0,true);
  open.set(kind,{...JSON.parse(new TextDecoder().decode(data.subarray(4,4+n))),data:data.subarray(4+n),maps:{},shapes:new Map()});
 }
 return open.get(kind);
}
const cut=(d,C,at,n)=>new C(d.data.buffer,d.data.byteOffset+at,n);
function shape(d,p,lod){
 const key=d.parts.indexOf(p)+' '+lod;
 if(!d.shapes.has(key)){
  const q=cut(d,Uint16Array,p.pos,p.count*3),pos=new Float32Array(q.length);
  for(let i=0;i<q.length;i++)pos[i]=p.lo[i%3]+(p.hi[i%3]-p.lo[i%3])*q[i]/65535;
  const [at,n,bytes]=p.lods[lod],g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(pos,3));
  g.setAttribute('normal',new T.BufferAttribute(cut(d,Int8Array,p.nor,p.count*3),3,true));
  if(p.uv!=null)g.setAttribute('uv',new T.BufferAttribute(cut(d,Float32Array,p.uv,p.count*2),2));
  g.setIndex(new T.BufferAttribute(cut(d,bytes===2?Uint16Array:Uint32Array,at,n),1));
  d.shapes.set(key,g);
 }
 return d.shapes.get(key).clone();
}
function picture(d,role){
 if(!d.pictures[role]||typeof Image==='undefined')return null;
 if(!d.maps[role]){
  const [at,n,type]=d.pictures[role],map=d.maps[role]=new T.Texture(),img=new Image(),url=URL.createObjectURL(new Blob([d.data.slice(at,at+n)],{type}));
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.flipY=false;map.anisotropy=4;map.userData.shared=true;
  img.onload=()=>{map.image=img;map.needsUpdate=true;URL.revokeObjectURL(url)};img.src=url;
 }
 return d.maps[role];
}
/** The outside and the wheels. The caller adds seats, dashboard and shadow. */
export function importedBody(kind,{spec,group,chassis,cabin,lights,lod,noSnow,tucked,change}){
 const d=read(kind),own=m=>noSnow(m),textured=(role,shine,specular,color=0xffffff)=>{const m=enamel(color,shine,specular);m.map=picture(d,role);return own(m)};
 const paint=own(lacquer(new T.Color(spec.color).getHex(),false,spec));
 const glass=own(lacquer(0x0a0f14,true));glass.transparent=true;glass.opacity=.62;glass.depthWrite=false;
 const clear=own(lacquer(0x9aa4ab,true));clear.transparent=true;clear.opacity=.16;clear.depthWrite=false;
 const tail=textured('tail',70,0x555555),lamp=own(enamel(0xb9c4c9,90,0xffffff));
 tail.emissive=new T.Color(0xff1408);tail.emissiveMap=tail.map;lamp.emissive=new T.Color(0xfff2d0);
 const follow=spec=>tucked(spec),mats={paint,glass,clear,tail,lamp,
  black:own(enamel(0x0c0d0f,26,0x2a2a2a)),chrome:own(lacquer(0xaeb4b8)),mirror:own(enamel(0x46525a,70,0x808080)),
  tyre:follow(textured('tyre',8,0x101010,0xb0b0b0)),tread:follow(textured('tread',6,0x0c0c0c,0x808080)),alloy:own(enamel(0xa9adb0,60,0xb0b0b0)),
  badge:textured('badge',60,0x444444),blinker:textured('blinker',70,0x666666),caliper:own(enamel(0x2a2c2e,20,0x333333))};
 const make=(p,parent)=>{const g=shape(d,p,lod),m=new T.Mesh(change?change(p,g):g,mats[p.role]);m.userData.hull=['paint','glass','black'].includes(p.role)&&p.group!=='wheel';if(p.role==='glass'||p.role==='clear')m.renderOrder=3;
  if(p.role==='tail')m.onBeforeRender=()=>{tail.emissiveIntensity=lights.value.x*1.1};
  if(p.role==='lamp')m.onBeforeRender=()=>{lamp.emissiveIntensity=lights.value.y*1.2};
  parent.add(m);return m};
 for(const p of d.parts)if(p.group==='body'||p.group==='cabin')make(p,p.group==='body'?chassis:cabin);
 const wheels=[-1,1].flatMap(side=>d.axles.map(z=>{
  const pivot=new T.Group(),rolling=new T.Group(),still=new T.Group();group.add(pivot);pivot.position.set(side*d.track,d.radius,z);pivot.add(rolling,still);
  // The file holds the right one. Turned round it fits the other side.
  const turned=new T.Group();rolling.add(turned);if(side<0)turned.rotation.y=still.rotation.y=pi;
  for(const p of d.parts)if(p.group==='wheel'||p.group==='still'){const m=make(p,p.group==='wheel'?turned:still);if(m.material.userData.follow)m.onBeforeRender=m.material.userData.follow}
  return {pivot,rolling,front:z<0};
 }));
 return {mats,wheels,model:d};
}
export const sign=text=>{const m=new T.Mesh(new T.PlaneGeometry(.52,.112),plate(text));m.material.side=T.FrontSide;return m};
