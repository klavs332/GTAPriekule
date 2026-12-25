// The driver's place of one car on an empty field, for tools/shot.mjs: "car=golf&w=1720&h=720&hour=22".
// More: head (compass degrees of the car), steer, look and up (degrees), at=x,y,z and pitch (a free camera inside the car), fov, rpm, kmh, fuel, gear, wheel (a real steering wheel, -1 to 1).
import * as T from 'three';
import {lights} from '../src/light.js';
import {makeCar} from '../src/cars.js';
import {setHour} from '../src/night.js';
import {texturesReady} from '../src/imported.js';
let renderer,scene,tick;
const cars={};
export async function render(q){
 const n=(k,d)=>q.has(k)?Number(q.get(k)):d,w=n('w',1720),h=n('h',720);
 if(!renderer){
  const canvas=document.createElement('canvas');document.body.append(canvas);
  renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
  renderer.debug.onShaderError=(gl,p,v,f)=>{throw Error(gl.getShaderInfoLog(v)+' '+gl.getShaderInfoLog(f))};
  scene=new T.Scene();tick=lights(scene,renderer);
  const floor=new T.Mesh(new T.PlaneGeometry(900,900).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0x6d6c69}));
  floor.receiveShadow=true;scene.add(floor);
  for(let i=0;i<26;i++){const a=i*2.4,r=26+i*3,house=new T.Mesh(new T.BoxGeometry(9,5+i%3*2,8),new T.MeshLambertMaterial({color:[0xb9a88c,0x8d4b3a,0xc9c4b8,0x5d7044][i%4]}));house.position.set(Math.sin(a)*r,2.5,Math.cos(a)*r);house.castShadow=house.receiveShadow=true;scene.add(house)}
 }
 setHour(n('hour',13));tick(0,0);
 const id=q.get('car')||'golf',from=performance.now(),auto=cars[id]??=makeCar(id),ms=performance.now()-from;
 await texturesReady(id==='e46t'?'bmw':id);
 for(const c of Object.values(cars))scene.remove(c.group);
 scene.add(auto.group);auto.group.rotation.y=-n('head',30)*Math.PI/180;
 const speed=n('kmh',52)/3.6,steer=n('steer',0);
 auto.update(.01,speed,steer,q.has('brake'),true,0,sceneNight(q)?1:.1,n('rpm',2150));
 const car={speed,steer,dir:0,km:n('km',12.4),fuelFraction:n('fuel',.62),engine:{gear:n('gear',3)-1,rpm:n('rpm',2150),manual:true},hand:q.has('hand'),wheel:q.has('wheel')?n('wheel',0):null};
 for(let i=0;i<30;i++)auto.instruments?.(.05,car,{night:sceneNight(q),hour:n('hour',13)},null);
 auto.group.updateMatrixWorld(true);
 const camera=new T.PerspectiveCamera(n('fov',66),w/h,.05,900);
 camera.position.copy(q.has('at')?new T.Vector3(...q.get('at').split(',').map(Number)):auto.cockpit).applyMatrix4(auto.chassis.matrixWorld);
 camera.quaternion.setFromRotationMatrix(auto.chassis.matrixWorld);
 camera.rotateY(-n('look',0)*Math.PI/180);camera.rotateX(q.has('pitch')?n('pitch',0)*Math.PI/180:-(auto.tilt??.07)+n('up',0)*Math.PI/180);
 renderer.setSize(w,h);renderer.render(scene,camera);
 let inside=0,calls=0;auto.group.traverse(o=>{let shown=o.isMesh;for(let p=o;p;p=p.parent)shown&&=p.visible;if(shown){inside+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;calls++}});
 let cabin=0,parts=0;auto.dash?.traverse?.(()=>0);
 for(const c of auto.chassis.children)if(c.name&&c.userData.cabin)c.traverse(o=>{if(o.isMesh){cabin+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;parts++}});
 fetch('/log',{method:'POST',body:`${id}: ${Math.round(inside)} triangles in ${calls} draws are seen from inside, ${Math.round(cabin)} in ${parts} are the cabin, built in ${ms.toFixed(0)} ms`});
 return renderer.domElement;
}
const sceneNight=q=>{const h=q.has('hour')?Number(q.get('hour')):13;return Math.min(1,Math.max(0,(h-19)/2))};
