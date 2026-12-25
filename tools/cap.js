// The crown cap for tools/shot.mjs: "angles=0,38,90,180&w=1600&h=900", "flat=1" is only the printed face.
import * as T from 'three';
import {lights} from '../src/light.js';
import {capFace,makeCap} from '../src/cap.js';
let renderer,scene,one;
export async function render(q){
 const n=(k,d)=>q.has(k)?Number(q.get(k)):d,w=n('w',1600),h=n('h',900);
 if(q.has('flat'))return capFace(1024).image;
 if(!renderer){
  const canvas=document.createElement('canvas');document.body.append(canvas);
  renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
  scene=new T.Scene();lights(scene,renderer)(0,0);
  scene.traverse(o=>{if(o.isDirectionalLight){o.position.set(-60,80,90);o.target.position.set(0,0,0)}});
  scene.background=null;scene.fog=null;renderer.setClearColor(0x5d7a6b,1);for(const o of scene.children)if(o.renderOrder===-5)o.visible=false;
  one=makeCap({halo:q.has('halo')});scene.add(one.group);
 }
 renderer.setSize(w,h);renderer.setScissorTest(true);
 const angles=(q.get('angles')||'0,38,90,180').split(',').map(Number),cols=n('cols',4),rows=Math.ceil(angles.length/cols),W=w/cols,H=h/rows;
 angles.forEach((a,i)=>{
  const camera=new T.PerspectiveCamera(24,W/H,.05,900);camera.position.set(0,1.05+n('up',.25),n('distance',3.6));camera.lookAt(0,1.05,0);one.cap.rotation.y=a*Math.PI/180;
  const x=i%cols*W,y=h-(1+Math.floor(i/cols))*H;renderer.setViewport(x,y,W,H);renderer.setScissor(x,y,W,H);renderer.render(scene,camera);
 });
 const c=renderer.domElement;let triangles=0;one.cap.traverse(o=>triangles+=(o.geometry?.index?.count||0)/3);
 await fetch('/log',{method:'POST',body:triangles+' triangles'});return c;
}
