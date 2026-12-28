// One car on a plain floor for tools/shot.mjs: "car=bmw&angle=35&height=1.2&distance=6".
// More: steer, brake, speed (m/s, for the blur of the spokes), spin (-speed: handbrake), lamps (headlight glow), roll, pitch, heave, cockpit, rpm, dark (night),
// color=8a1a20, rust=0..1, neon=1f4bff, height10=-10..10 (coilovers), rims=-2..2 (inches), plate=AB-12, livery=anda, kind=light|remote (phone and other players' models), side (orthographic), views=0,90,180 (contact sheet).
import * as T from 'three';
import {lights} from '../src/light.js';
import {makeCar} from '../src/cars.js';
import {texturesReady} from '../src/imported.js';
const cars={};
let renderer,scene,shades;
function model(id,kind,color,plate,rust,neon,patrol,livery){
 const key=id+kind+(patrol||'')+(color??'')+(rust||'')+(neon||'')+(livery||'');
 if(cars[key])return cars[key];
 const from=performance.now(),car=cars[key]=makeCar(id,{remote:kind==='remote',phone:kind==='light',color,plate,rust,neon,patrol,livery});
 const ms=performance.now()-from;let triangles=0,draws=0,pixels=0;const maps=new Set();
 car.group.traverse(o=>{
  const g=o.geometry;if(!g)return;
  triangles+=(g.index?.count??g.attributes.position.count)/3;draws++;
  if(o.material.map)maps.add(o.material.map);
  if(o.material.userData?.finish)maps.add(o.material.userData.finish);
 });
 for(const m of maps)pixels+=(m.image?.width||0)*(m.image?.height||0);
 fetch('/log',{method:'POST',body:`${id} ${kind}: ${Math.round(triangles)} triangles, ${draws} meshes (with the hidden dashboard), ${(pixels/1e6).toFixed(2)} Mpx of textures, built in ${ms.toFixed(0)} ms`});
 return car;
}
export async function render(q){
 const n=(k,d)=>q.has(k)?Number(q.get(k)):d,w=n('w',1000),h=n('h',620);
 if(!renderer){
  const canvas=document.createElement('canvas');document.body.append(canvas);
  renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
  renderer.debug.onShaderError=(gl,p,v,f)=>{throw Error(gl.getShaderInfoLog(v)+' '+gl.getShaderInfoLog(f))};
  scene=new T.Scene();lights(scene,renderer)(0,0);shades=[];
  scene.traverse(o=>{
   if(o.isDirectionalLight){o.position.set(71,86,-90);o.target.position.set(0,0,0)}
   if(o.isLight)shades.push([o,o.intensity]);
  });
  const floor=new T.Mesh(new T.PlaneGeometry(400,400).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0x8b8a86}));
  floor.receiveShadow=true;scene.add(floor);
  scene.children.find(o=>o.renderOrder===-5)?.position.set(0,0,0);
 }
 for(const [o,v] of shades)o.intensity=v*(q.has('dark')?.08:1);
 renderer.setSize(w,h);
 const id=q.get('car')||'bmw',car=model(id,q.get('kind')||'full',q.has('color')?parseInt(q.get('color'),16):undefined,q.get('plate')||undefined,Number(q.get('rust'))||0,q.has('neon')?'#'+q.get('neon'):undefined,q.has('patrol'),q.get('livery')||undefined);
 await texturesReady(id==='e46t'?'bmw':id);
 for(const c of Object.values(cars))scene.remove(c.group);
 scene.add(car.group);
 car.update(.01,q.has('reverse')?-1:n('speed',0),n('steer',0),q.has('brake'),q.has('cockpit'),n('spin',0),n('lamps',.1),q.has('rpm')?n('rpm'):undefined);
 // live: the instruments show what a drive would, for a cockpit.
 if(q.has('live'))car.instruments?.(.2,{engine:{gear:3,manual:true,rpm:n('rpm',2500)},speed:n('speed',14),fuelFraction:.6,km:12.4,dir:0},{hour:12,night:q.has('dark')?1:0},{width:0});
 car.raise(n('height10',0),true);car.rims(n('rims',0));
 car.lean(n('roll',0),n('pitch',0),n('heave',0));
 const views=(q.get('views')||q.get('angle')||'35').split(',').map(Number),cols=Math.ceil(Math.sqrt(views.length)),rows=Math.ceil(views.length/cols);
 renderer.setScissorTest(true);
 views.forEach((degrees,i)=>{
  const W=w/cols,H=h/rows,a=degrees*Math.PI/180,d=n('distance',8.5),at=[n('tx',0),n('ty',.62),n('tz',0)];
  const span=n('side',2.5),camera=q.has('side')?new T.OrthographicCamera(-span,span,span*H/W,-span*H/W,.05,900):new T.PerspectiveCamera(n('fov',32),W/H,.05,900);
  // 0 degrees looks at the nose, 90 at the right flank, 180 at the tail.
  camera.position.set(at[0]*(q.has('orbit')?1:0)+Math.sin(a)*d,n('height',q.has('side')?at[1]:1.5),at[2]*(q.has('orbit')?1:0)-Math.cos(a)*d);
  camera.lookAt(...at);
  if(q.has('cockpit')){
   car.group.updateMatrixWorld(true);
   camera.fov=66;camera.position.copy(car.cockpit);camera.rotation.set(-.07,0,0);camera.updateProjectionMatrix();
   camera.updateMatrix();camera.matrix.premultiply(car.chassis.matrixWorld).decompose(camera.position,camera.quaternion,camera.scale);
  }
  renderer.setViewport(i%cols*W,h-(1+Math.floor(i/cols))*H,W,H);renderer.setScissor(i%cols*W,h-(1+Math.floor(i/cols))*H,W,H);
  renderer.render(scene,camera);
 });
 return renderer.domElement;
}
