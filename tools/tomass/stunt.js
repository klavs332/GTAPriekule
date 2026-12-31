// The performer stays in his own +Z facing space. World trajectory and cuts are in director.py.
import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {castActor} from '../../src/film/actors.js';
import {detail,fittings} from './airframe.js';
import {aircraft} from '../../src/film/flight.js';
import {puppet,rise} from '../../src/film/puppet.js';

import {perform} from './performance.js';
async function output(name,object,animations=[]){
 const glb=await new GLTFExporter().parseAsync(object,{binary:true,animations,onlyVisible:true});
 let s='',u=new Uint8Array(glb);
 for(let i=0;i<u.length;i+=32000)s+=String.fromCharCode(...u.subarray(i,i+32000));
 await window.save(name+'.glb',btoa(s));
}
function kit({Head,Spine2}){
 const fabric=new T.MeshStandardMaterial({color:0x1d2125,roughness:.72}),brass=new T.MeshStandardMaterial({color:0xd07223,metalness:.72}),
 chrome=new T.MeshStandardMaterial({color:0x36332b,metalness:.87,roughness:.18}),
 smoked=new T.MeshStandardMaterial({color:0x705543,metalness:.96,roughness:.058});
 function part(base,m,shape,x,y,z,ry=0,rx=0){
  const o=new T.Mesh(shape,m);o.position.set(x,y,z);o.rotation.set(rx,ry,0);base.add(o);return o;
 }
 const bar=(base,m,x,y,z,w,h,d,r=0,a=0)=>part(base,m,new RoundedBoxGeometry(w,h,d,3,Math.min(w,h,d)*.28),x,y,z,r,a);
 bar(Spine2,fabric,0,-.013,-.156,.375,.517,.20);
 bar(Spine2,brass,0,.098,-.259,.32,.022,.012);
 for(const s of [-1,1]){
  bar(Spine2,fabric,.126*s,-.03,.168,.056,.431,.028,0,-.12);
  bar(Spine2,brass,.126*s,.019,.172,.062,.047,.021);
  bar(Spine2,fabric,.126*s,.177,.015,.056,.043,.31);
  bar(Spine2,fabric,.126*s,-.224,.035,.057,.044,.326);
  const x=.036*s;
  part(Head,chrome,new T.TorusGeometry(.030,.00195,8,48),x,.094,.133,-s*.245).scale.set(1.05,.81,1);
  part(Head,smoked,new T.SphereGeometry(1,36,24),x,.094,.133,-s*.245).scale.set(.032,.0245,.005);
  bar(Head,chrome,s*.074,.102,.056,.004,.006,.144,-s*.115);
 }
 bar(Head,chrome,0,.106,.141,.029,.003,.004);
 bar(Head,chrome,0,.113,.139,.046,.002,.003);
}
function aircraftDetail(){
 const jet=aircraft();
 jet.traverse(o=>{if(!o.isMesh)return;
  const m=o.material;
  if(m.map){
   o.name='Livery';
   if(Math.abs(o.position.x)>1){
    const side=Math.sign(o.position.x),g=new T.PlaneGeometry(7.5,1.26,1,24);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
     const a=.623+p.getY(i)/1.85;
     p.setXYZ(i,side*1.858*Math.cos(a),1.858*Math.sin(a),o.position.z-side*p.getX(i));
    }
    g.computeVertexNormals();
    o.position.set(0,0,0);o.rotation.set(0,0,0);o.geometry=g;
   }
  }
  o.material=new T.MeshStandardMaterial({color:m.color,map:m.map,transparent:m.transparent,side:T.DoubleSide,
   metalness:m.shininess>70?.34:.07,roughness:m.shininess>70?.235:.37});
 });
 for(const s of [-1,1]){
  const fan=new T.MeshStandardMaterial({color:0x465564,metalness:.7,roughness:.36});
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16,o=new T.Mesh(new T.BoxGeometry(.091,.91,.032),fan);
   o.position.set(s*5.45-.74*Math.sin(a),-1.98+.74*Math.cos(a),-5.996);o.rotation.set(.04,.44,a+.21,'ZXY');jet.add(o);
  }
 }
 detail(jet);
 return jet;
}
window.recordJump=async()=>{
 await output('Jet',aircraftDetail());
 const actor=await castActor('tomass'),rig=puppet(actor),tracks=[],timeline=[],time=[],saved=[];
 for(const m of actor.group.children.slice())if(m.isMesh){
  if(/hair ends|glasses|lens/.test(m.name)){actor.group.remove(m);continue}
  m.material.name=m.name;
  if(m.material.map?.image instanceof ImageData){
   let c=document.createElement('canvas'),i=m.material.map.image;c.width=i.width;c.height=i.height;
   c.getContext('2d').putImageData(i,0,0);m.material.map.image=c;
  }
  const map=m.material.bumpMap||m.material.normalMap;
  if(map&&/skin|clothes/.test(m.name)){
   const tile=document.createElement('canvas'),image=map.image;tile.width=image.width;tile.height=image.height;
   const ctx=tile.getContext('2d');
   if(image instanceof ImageData)ctx.putImageData(image,0,0);else ctx.drawImage(image,0,0);
   await window.save(m.name.endsWith('skin')?'skin-detail.png':'suit-detail.png',tile.toDataURL().split(',')[1]);
  }
  if(m.material.normalMap)m.material.normalMap=null;
  m.material.roughnessMap=null;
  if(m.morphTargetInfluences)saved.push([m,'morphTargetInfluences',[]]);
 }
 kit(actor.bones);
 const pull=fittings(actor.bones);
 saved.push([pull,'position',[]]);
 for(const bone of Object.values(actor.bones))saved.push([bone,'quaternion',[]]);
 saved.push([actor.bones.Hips,'position',[]]);
 for(let f=1;f<=312;f++){
  const k=rise(f,149,154)*(1-rise(f,157,166));
  pull.position.set(-.132-.088*k,-.039-.142*k,.205+.092*k);
  time.push((f-1)/24);timeline.push(perform(actor,rig,f));
  for(const [o,k,a] of saved)a.push(...(o[k].toArray?.()||o[k]));
 }
 for(const [o,k,a] of saved){
  const Track=k==='quaternion'?T.QuaternionKeyframeTrack:k==='position'?T.VectorKeyframeTrack:T.NumberKeyframeTrack;
  tracks.push(new Track(o.uuid+'.'+k,time,a));
 }
 await window.save('anchors.json',btoa(JSON.stringify(timeline)));
 await output('Tomass',actor.group,[new T.AnimationClip('Lēciens',-1,tracks)]);
};