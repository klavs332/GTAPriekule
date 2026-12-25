// The yellow Getz: the car that is driven, its accident and the wreck in the ditch.
//   node tools/getz_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * from './town.js';export {H,roadHeight} from './height.js';export * from './ditch.js';export * from './tumble.js';
 export {parked,strandedPose} from './parked.js';export {getzBody} from './getz.js';export {garage,makeCar} from './cars.js';
 export {crashView} from './crash-view.js';export {dimensions} from './vehicle-dimensions.js';export {Vector3,Quaternion,Euler,Scene,PerspectiveCamera,Object3D} from 'three'`},
 bundle:true,write:false,format:'esm',target:'es2022',loader:{'.jpg':'dataurl','.hdr':'binary','.bin':'binary'}});
const g=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const {H,atGetz,getz,tumble,hullPoints,strandedPose,getzBody,closest,blocked,carBlocked,Vector3,Quaternion,Euler}=g;
const ground=g.roadHeight(),points=hullPoints(getzBody(true,'')),end=strandedPose(),road=closest(getz.x,getz.z,true).s.dir;
const turnOf=p=>new Quaternion().setFromEuler(new Euler(p.pitch,-p.dir,p.roll,'YXZ'));
// [along the road from the wreck, across, km/h, towards town]
const starts=[[40,-3.4,90],[50,-3.4,130],[50,-6.4,20],[25,-6.4,60],[12,-3.4,45],[6,-3.4,130],[-30,-6.4,80,true],[-48,-3.4,110,true],[-15,-5,50,true]];
const begin=([u,v,kmh,back])=>{
 const [x,z]=atGetz(u,v),dir=back?road:road-Math.PI,f=Math.sin(dir),k=-Math.cos(dir);
 return {x,z,y:H(x,z)+.027,dir,way:dir,speed:kmh/3.6,pitch:Math.atan((H(x+f*1.185,z+k*1.185)-H(x-f*1.27,z-k*1.27))/2.455),roll:Math.atan((H(x-k*.84,z+f*.84)-H(x+k*.84,z-f*.84))/1.68)};
};
const deg=180/Math.PI;

test('The accident ends in exactly the place and pose of the wreck',()=>{
 const scene=new g.Scene();g.parked(scene);
 const wreck=scene.getObjectByName('Hyundai Getz 2008');wreck.updateMatrixWorld(true);
 const body=new g.Object3D(),a=new Vector3(),b=new Vector3();
 for(const s of starts){
  const run=tumble(begin(s),end,ground,points),p=run.at(run.time+1);
  body.position.set(p.x,p.y,p.z);body.rotation.set(p.pitch,-p.dir,p.roll,'YXZ');body.updateMatrixWorld(true);
  for(const [x,y,z] of [[0,0,0],[.8,0,1.9],[-.8,1.4,-1.9],[.3,1.4,1]])
   assert.ok(a.set(x,y,z).applyMatrix4(wreck.matrixWorld).distanceTo(b.set(-x,y,-z).applyMatrix4(body.matrixWorld))<1e-6,String(s));
  // No jump into that pose either.
  const q=run.at(run.time-1/60);
  assert.ok(Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)<.01&&turnOf(q).angleTo(turnOf(p))*deg<.5,String(s));
 }
});

test('It starts where the car is, without a jump in place, turn or speed, and never jerks',()=>{
 for(const s of starts){
  const from=begin(s),run=tumble(from,end,ground,points),p=run.at(0);
  assert.ok(Math.hypot(p.x-from.x,p.y-from.y,p.z-from.z)<1e-6&&turnOf(p).angleTo(turnOf(from))<1e-5,String(s));
  assert.ok(Math.abs(p.v-from.speed)<from.speed*.12,s+' '+p.v*3.6+' km/h');
  let last=p;
  for(let t=1/60;t<=run.time;t+=1/60){
   const q=run.at(t),step=Math.hypot(q.x-last.x,q.z-last.z);
   assert.ok(step<Math.max(from.speed,1.6*run.length/run.time)/60*1.1+.01&&Math.abs(q.y-last.y)<.14&&turnOf(q).angleTo(turnOf(last))*deg<11,s+' at '+t.toFixed(2));
   last=q;
  }
 }
});

test('It rolls at least one and a half times in three to five seconds, with hard and fading blows',()=>{
 for(const s of starts){
  const run=tumble(begin(s),end,ground,points),rolled=Math.abs(run.at(run.time-.01).roll)*deg;
  assert.ok(run.time>3&&run.time<5&&rolled>500&&rolled<600,s+' '+run.time+' s '+rolled);
  assert.ok(run.hits.length>=3&&run.hits.length<12&&run.hits.every(h=>h.strength>0&&h.strength<=1));
  assert.ok(Math.max(...run.hits.map(h=>h.strength))>.5&&run.hits.at(-1).strength<.5,String(s));
  let slide=0;for(let t=0;t<run.trip;t+=.05)slide=Math.max(slide,run.at(t).slide);if(run.length>20)assert.ok(slide>.7,'broadside '+s);
 }
});

test('The body is never under the ground nor floats once it has come to rest',()=>{
 const p=getzBody(false,'').attributes.position,v=new Vector3();
 for(const s of starts){
  const run=tumble(begin(s),end,ground,points);let deep=0,high=0;
  for(let t=0;t<=run.time;t+=1/30){
   const at=run.at(t),turn=turnOf(at);let low=Infinity;
   for(let i=0;i<p.count;i+=5){v.fromBufferAttribute(p,i).applyQuaternion(turn);low=Math.min(low,at.y+v.y-ground(at.x+v.x,at.z+v.z))}
   deep=Math.min(deep,low);high=Math.max(high,low);
   if(t<run.trip-.3||t>run.over+.35)assert.ok(low<.12,`${s} floats ${low.toFixed(2)} m at ${t.toFixed(2)}`);
  }
  assert.ok(deep>-.08,s+' sinks '+deep);assert.ok(high<2,s+' flies '+high);
 }
});

test('Without the wreck its place in the ditch is free, with it solid again',()=>{
 const {x,z}=getz;
 assert.ok(blocked(x,z)&&blocked(...atGetz(0,-1.67),.1));
 g.wreck(false);assert.ok(!blocked(x,z)&&!blocked(...atGetz(0,-1.67),.1)&&!carBlocked(x,z,getz.dir,'getz'));
 g.wreck(true);g.wreck(true);assert.ok(blocked(x,z));
 g.wreck(false);assert.ok(!blocked(x,z),'switched on twice, off once');g.wreck(true);assert.ok(blocked(x,z));
 const scene=new g.Scene(),show=g.parked(scene),obj=scene.getObjectByName('Hyundai Getz 2008');
 show(x,z);assert.ok(obj.visible);show.wreck(false);assert.ok(!obj.visible);show(x+5,z);assert.ok(!obj.visible,'distance does not bring it back');
 show.wreck(true);show(x,z);assert.ok(obj.visible);show(x+300,z);assert.ok(!obj.visible);
});

test('The Getz can be driven but not chosen, and stands on its own wheels',()=>{
 assert.ok(!g.garage.some(c=>c.id==='getz'));
 const {engine,mass}=g.specs.getz;assert.equal(engine.fuel,'petrol');assert.ok(Math.abs(mass.a+mass.b-2.455)<.001);
 for(const options of [{},{phone:true},{remote:true},{remote:true,phone:true,color:0x203050}]){
  const car=g.makeCar('getz',options);car.group.updateMatrixWorld(true);
  car.update(.1,10,.3,true,false,0,1,3000);car.lean(.02,.01,0);car.lean();
  let low=Infinity,front=Infinity,rear=-Infinity;const v=new Vector3();
  car.group.traverse(o=>{if(!o.isMesh||!o.castShadow||car.cockpit&&o.parent.parent===null)return;const p=o.geometry.attributes.position;
   for(let i=0;i<p.count;i+=3){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);low=Math.min(low,v.y);front=Math.min(front,v.z);rear=Math.max(rear,v.z)}});
  assert.ok(low>-.01&&low<.02,'on the road '+low);assert.ok(rear-front>3.75&&rear-front<3.95,'length '+(rear-front));
  assert.ok(Math.abs(car.axles[1]-car.axles[0]-2.455)<.001);
  car.update(0,0,0,false,true);if(!options.remote)assert.ok(!car.chassis.children[0].visible,'inside only the dashboard');
  car.dispose();
 }
});

test('The view of the accident reports each blow once and holds the camera clear of the car',()=>{
 for(const reducedMotion of [false,true]){
  const view=g.crashView(new g.Scene(),{reducedMotion}),camera=new PerspectiveCameraOf(),body=new g.Object3D();
  assert.equal(view.progress,null);view.begin(begin(starts[0]));assert.equal(view.progress,0);
  let n=0,filmed=0;
  for(let i=0;i<330;i++){
   const p=view.step(1/60);body.position.set(p.x,p.y,p.z);body.rotation.set(p.pitch,-p.dir,p.roll,'YXZ');body.updateMatrixWorld(true);
   n+=view.hits().length;
   if(!view.film(1/60,camera,800,body))continue;
   filmed++;const {x,y,z}=camera.position;camera.updateMatrixWorld();camera.updateProjectionMatrix();
   assert.ok(y>H(x,z)+.5&&!blocked(x,z,.2,true)&&Math.hypot(x-p.x,z-p.z)>4);
   const seen=new Vector3(p.x,p.y+.3,p.z).project(camera);assert.ok(Math.abs(seen.x)<.75&&Math.abs(seen.y)<.75&&seen.z<1,'in the picture at '+i);
  }
  assert.equal(view.progress,1);assert.ok(filmed>250&&n===tumble(begin(starts[0]),end,ground,points).hits.length);
  view.stop();assert.equal(view.progress,null);
 }
});
function PerspectiveCameraOf(){return new g.PerspectiveCamera(51,16/9,.05,700)}

test('The three blows buckle the Getz in order, even at low frame rates, and a replay starts whole',()=>{
 const scene=new g.Scene(),view=g.crashView(scene),car=g.makeCar('getz',{remote:true});
 const body=car.group,hull=body.getObjectByName('Hyundai Getz'),whole=hull.geometry,camera=PerspectiveCameraOf();
 const show=g.parked(scene);show(getz.x,getz.z);
 const parked=scene.getObjectByName('Hyundai Getz 2008').geometry.attributes.position;
 const p=whole.attributes.position;
 for(const rate of [15,60]){
  view.begin(begin(starts[0]));
  const stages=[];
  for(let i=0;i<rate*6&&view.progress<1;i++){
   const dt=1/rate,pose=view.step(dt);
   body.position.set(pose.x,pose.y,pose.z);body.rotation.set(pose.pitch,-pose.dir,pose.roll,'YXZ');body.updateMatrixWorld(true);
   view.film(dt,camera,720,body);
   for(const hit of view.hits())if(hit.stage)stages.push(hit.stage);
   assert.equal(hull.material.userData.wear.value,stages.at(-1)??0);
   if(!stages.length)assert.equal(hull.geometry,whole);
  }
  assert.equal(view.progress,1);assert.deepEqual(stages,[1,2,3]);
  // The upper panels precede the wheels in both meshes. The roof folds down,
  // and it has the same shape when seen again after the story.
  const bent=hull.geometry.attributes.position;
  let drop=0;
  for(let i=0;i<p.count;i++)if(p.getY(i)>1.3){
   drop=Math.max(drop,p.getY(i)-bent.getY(i));
   assert.ok(Math.abs(bent.getY(i)-parked.getY(i))<1e-5);
  }
  assert.ok(drop>.19);
  view.stop();
  assert.equal(hull.geometry,whole);assert.equal(hull.material.userData.wear.value,0);
  assert.ok(!scene.getObjectByName('Priekule · tvaiks').visible);
 }
 car.dispose();
});
