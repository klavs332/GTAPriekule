// Aina “Pie Getza loga” bez pilsētas: ātra pārbaude, kā kustas cilvēki.
//   node tools/shot.mjs tools/film_look.js mape "t=2,3,4&cols=3"                 no spēlētāja acīm
//   node tools/shot.mjs tools/film_look.js mape "t=2,3,4&cols=3&cam=mala"        no malas (arī cam=prieksa)
// Viena bilde no vairākiem brīžiem; `w` ir viena kadra platums.
import * as T from 'three';
import * as film from '../src/film/scene02.js';
import {makeCar} from '../src/cars.js';
import {probe,probeReady} from '../src/car-finish.js';
import {texturesReady} from '../src/imported.js';
const WIDE=2.39,cams={mala:[[-4.6,1.5,2.6],[-1.7,1.0,-1.0],38],prieksa:[[-3.2,1.55,-3.4],[-1.25,1.05,-.15],34],taka:[[-9,1.7,1.5],[-3.2,1.0,-2.6],40]};
let ready=null;
async function open(){
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(40,WIDE,.03,200);
 renderer.shadowMap.enabled=true;renderer.toneMapping=T.ACESFilmicToneMapping;scene.background=new T.Color(0x9fb4c4);
 const sun=new T.DirectionalLight(0xfff0dc,2.6),floor=new T.Mesh(new T.PlaneGeometry(80,80).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x77746e,roughness:1}));
 sun.position.set(3,8,-7);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-7,right:7,bottom:-7,top:7,near:.1,far:30});sun.shadow.mapSize.setScalar(2048);sun.shadow.normalBias=.012;floor.receiveShadow=true;
 scene.add(sun,sun.target,new T.HemisphereLight(0xd8e8ff,0xb8a890,1.9),floor);
 await probeReady;scene.environment=probe;scene.environmentIntensity=.5;
 const getz=makeCar('getz',{}),golf=makeCar('golf',{remote:true,color:'#8b9298'});await Promise.all([texturesReady('getz'),texturesReady('golf')]);
 golf.group.position.set(-3.5,0,-5.3);scene.add(getz.group,golf.group);
 const stage=await film.build({seat:()=>getz,golf:()=>golf,floor:()=>0});scene.add(stage.set);
 scene.updateMatrixWorld(true);stage.fix(getz.group.matrixWorld);
 return {renderer,scene,camera,getz,stage};
}
export async function render(q){
 const {renderer,scene,camera,getz,stage}=await (ready??=open()),times=q.get('t').split(',').map(Number),cols=Number(q.get('cols')||times.length),w=Number(q.get('w')||480),h=Math.round(w/WIDE),out=document.createElement('canvas');
 out.width=cols*w;out.height=Math.ceil(times.length/cols)*h;const x=out.getContext('2d');renderer.setSize(w,h,false);x.font='12px sans-serif';
 times.forEach((t,i)=>{
  const v=film.view(t),c=cams[q.get('cam')];film.pose(t,stage,v);
  if(c){camera.position.set(...c[0]);camera.up.set(0,1,0);camera.lookAt(...c[1]);camera.fov=c[2]}
  else if(v.eye){camera.position.set(...v.eye);camera.up.set(0,1,0);camera.lookAt(...v.at);camera.rotateZ(v.roll);camera.fov=v.fov}
  else{const p=getz.cockpit;camera.position.set(p.x+v.x,p.y+v.y,p.z+v.z);camera.quaternion.identity();camera.rotateY(v.left);camera.rotateX(-v.down);camera.rotateZ(v.roll);camera.fov=v.fov}
  getz.update(0,0,0,false,!c&&!v.eye,0,.1);camera.updateProjectionMatrix();renderer.render(scene,camera);const at=[i%cols*w,Math.floor(i/cols)*h];x.drawImage(renderer.domElement,...at);x.fillStyle='#fff';if(!q.has('tirs'))x.fillText(t.toFixed(2),at[0]+5,at[1]+14);
 });
 return out;
}
