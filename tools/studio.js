// One car on a plain floor for tools/shot.mjs: "car=bmw&angle=35&height=1.2&distance=6".
import * as T from 'three';
import {lights} from '../src/light.js';
import {makeCar} from '../src/cars.js';
const cars={};
let renderer,scene;
export async function render(q){
 const n=(k,d)=>q.has(k)?Number(q.get(k)):d,w=n('w',1000),h=n('h',620);
 if(!renderer){
  const canvas=document.createElement('canvas');document.body.append(canvas);
  renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
  renderer.debug.onShaderError=(gl,p,v,f)=>{throw Error(gl.getShaderInfoLog(v)+' '+gl.getShaderInfoLog(f))};
  scene=new T.Scene();lights(scene,renderer)(0,0);
  scene.traverse(o=>{if(o.isDirectionalLight){o.position.set(71,86,-90);o.target.position.set(0,0,0)}});
  const floor=new T.Mesh(new T.PlaneGeometry(400,400).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0x8b8a86}));
  floor.receiveShadow=true;scene.add(floor);
  scene.children.find(o=>o.renderOrder===-5)?.position.set(0,0,0);
 }
 renderer.setSize(w,h);
 const id=q.get('car')||'bmw';cars[id]??=makeCar(id);
 for(const c of Object.values(cars))scene.remove(c.group);
 const car=cars[id];scene.add(car.group);
 car.update(.01,0,n('steer',0),q.has('brake'),q.has('cockpit'));
 const camera=new T.PerspectiveCamera(n('fov',32),w/h,.05,900),a=n('angle',35)*Math.PI/180,d=n('distance',8.5);
 // 0 degrees looks at the nose, 90 at the right flank, 180 at the tail.
 camera.position.set(Math.sin(a)*d,n('height',1.5),-Math.cos(a)*d);
 camera.lookAt(n('tx',0),n('ty',.62),n('tz',0));
 if(q.has('cockpit')){camera.fov=66;camera.position.copy(car.cockpit);camera.rotation.set(-.07,0,0);camera.updateProjectionMatrix()}
 renderer.render(scene,camera);
 return renderer.domElement;
}
