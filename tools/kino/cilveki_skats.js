// Jaunie cilvēki bez pilsētas: sejas, augumi un kustības vienā bildē.
//   node tools/shot.mjs tools/kino/cilveki_skats.js mape "kas=gatis,tomass&ko=seja" (seja | mimika | augums | kustiba&clip=walkCool)
import * as T from 'three';
import {person} from '../../src/kino/person.js';
import {clips} from '../../src/kino/clips.js';
import {probe,probeReady} from '../../src/car-finish.js';
let ready=null;
async function open(){
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(24,1,.03,60);
 renderer.shadowMap.enabled=true;renderer.toneMapping=T.ACESFilmicToneMapping;scene.background=new T.Color(0x8fa2ae);
 const sun=new T.DirectionalLight(0xfff0dc,2.8),floor=new T.Mesh(new T.PlaneGeometry(40,40).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x77746e,roughness:1}));
 sun.position.set(-3,5,4);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-3,right:3,bottom:-3,top:3,near:.1,far:14});sun.shadow.mapSize.setScalar(2048);sun.shadow.normalBias=.012;floor.receiveShadow=true;
 scene.add(sun,new T.HemisphereLight(0xd8e8ff,0xb8a890,1.5),floor);await probeReady;scene.environment=probe;scene.environmentIntensity=.5;
 return {renderer,scene,camera,all:await clips()};
}
const MOODS=[{},{jaw:.8,wide:.2},{smile:.9,squint:.4},{browDown:1,sneer:.4,squint:.5},{browUp:1,browInner:.6,jaw:.2},{round:1,jaw:.2},{blink:1},{smileLeft:.8,browUpLeft:1}];
export async function render(q){
 const {renderer,scene,camera,all}=await (ready??=open()),what=q.get('ko')||'seja',shots=[],W=Number(q.get('w')||420),H=Math.round(W*(what==='seja'||what==='mimika'?1.1:1.5)),cols=Number(q.get('cols')||4);
 for(const id of q.get('kas').split(',')){
  if(what==='mimika')MOODS.forEach(m=>shots.push({id,m}));
  else if(what==='kustiba'){const c=all[q.get('clip')];for(let i=0;i<cols;i++)shots.push({id,c,t:c.length*i/cols})}
  else shots.push({id,m:{}});
 }
 const out=document.createElement('canvas');out.width=cols*W;out.height=Math.ceil(shots.length/cols)*H;const x=out.getContext('2d');renderer.setSize(W,H,false);camera.aspect=W/H;let one=null,at='';
 for(const [i,s] of shots.entries()){
  if(at!==s.id){one?.dispose();one?.group.removeFromParent();one=await person(at=s.id);scene.add(one.group)}
  one.face(s.m||{});one.look(-.25,0);
  if(s.c){const p=s.c.at(s.t);for(const b of s.c.bones)one.bones[b].quaternion.copy(p[b]);one.bones.Hips.position.set(p.at[0],p.at[1],s.c.far?0:p.at[2])}
  const tall=one.height,close=what==='seja'||what==='mimika';
  if(close){camera.position.set(.34,tall-.13,1.15);camera.lookAt(0,tall-.15,0);camera.fov=22}else{camera.position.set(2.2,1.3,4.6);camera.lookAt(0,.95,0);camera.fov=26}
  camera.updateProjectionMatrix();renderer.render(scene,camera);x.drawImage(renderer.domElement,i%cols*W,Math.floor(i/cols)*H);
 }
 one.dispose();one.group.removeFromParent();
 return out;
}
