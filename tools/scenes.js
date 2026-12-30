// World pictures for tools/shot.mjs. x/z in game metres, head = compass degrees.
import {car,spawn,surface,places,drive,route,points,addresses,addressStart} from '../src/town.js';
import {makeWorld} from '../src/world.js';
import {H} from '../src/height.js';
import {azimuth,comparisonCamera} from '../src/compare.js';
import {missions} from '../src/missions.js';
import {setHour,setRain,sky} from '../src/night.js';
import {thunder} from '../src/storm.js';
import {KINDS,show} from '../src/climate.js';
import {shops,spot} from '../src/places.js';
import {routes} from '../src/routes.js';
import {lineOf} from '../src/rivals.js';
import {trials} from '../src/ligo.js';
import {makeCap} from '../src/cap.js';
import {trackOf} from '../src/drift-tracks.js';
import {racePath,trialCourse,finish} from '../src/guide.js';
import {life,line,walkOn,streets,footways,stretches} from '../src/life.js';
let world,canvas;const caps=[];
/** life=1: a car about `cars` metres ahead of the camera (same=1 going away) and somebody about `walk` metres ahead. */
function passing(q,x,z,dir){
  const n=(k,d)=>Number(q.get(k)??d),seed=n('life',1);let t=seed*7919;const random=()=>(t=t*16807%2147483647)/2147483647,l=life({random});random();
  const at=(d,s=0)=>[x+Math.sin(dir)*d+Math.cos(dir)*s,z-Math.cos(dir)*d+Math.sin(dir)*s];
  if(n('cars',16)){
    const [u,v]=at(n('cars',16));let best=1e9,pick=null;
    for(const a of streets())for(const e of a.out)if(Math.cos(e.dir-dir)*(q.has('same')?1:-1)>0){
      const t=Math.min(1,Math.max(0,((u-e.a.p[0])*(e.b.p[0]-e.a.p[0])+(v-e.a.p[1])*(e.b.p[1]-e.a.p[1]))/e.len**2)),d=Math.hypot(e.a.p[0]+(e.b.p[0]-e.a.p[0])*t-u,e.a.p[1]+(e.b.p[1]-e.a.p[1])*t-v);
      if(d<best){best=d;pick=e}}
    const way=[...walkOn(pick,30,random,true),pick,...walkOn(pick,60,random)],path=line(way);let i=0;
    path.forEach((p,k)=>{if(Math.hypot(p.x-u,p.z-v)<Math.hypot(path[i].x-u,path[i].z-v))i=k});l.debug.setCar(way,path,Math.max(3,i),11).look=seed*7;
  }
  const [u,v]=at(n('walk',9),n('off',0));let best=1e9,run=null,i=0;
  if(n('walk',9))for(const way of footways())if(way.some(r=>r&&Math.hypot(r[0][0]-u,r[0][1]-v)<25))for(const s of stretches(way))s.forEach((p,k)=>{const d=Math.hypot(p.x-u,p.z-v);if(d<best){best=d;run=s;i=k}});
  if(run){const w=l.debug.setWalker(run,i,q.has('from')?-1:1);if(q.has('who'))w.look.kind=q.get('who');if(q.has('dog'))w.look.dog=true;w.far=n('step',.4);if(q.has('two')){l.debug.setWalker(run,Math.max(0,i-1.1),w.way,w)}}
  for(const o of [...l.cars,...l.people])o.id+=q.toString(); // new models for every picture
  return l;
}
export async function render(q){
  if(!world){
    canvas=document.createElement('canvas');document.body.append(canvas);
    world=await makeWorld(canvas);
  }
  for(const c of caps.splice(0))world.debug.scene.remove(c);
  world.debug.post.enable(q.get('post')!=='0'); // post=0 is without contact shadows and glow
  world.services.setShut((q.get('shut')||'').split(',')); // shut=placis2,placis3 are car lots whose boss is not beaten yet
  const n=(key,fallback)=>q.has(key)?Number(q.get(key)):fallback;
  if(q.has('view')){
    const shot=document.createElement('canvas');
    shot.width=n('w',1080);shot.height=n('h',690);
    world.picture(shot,...comparisonCamera(n('view')),n('hour',13));
    return shot;
  }
  setHour(n('hour',13)); // hour=22 is a dark evening, hour=20 sunset
  setRain(n('rain',/lietus/.test(location.search)?1:0),n('wet',n('rain',/lietus/.test(location.search)?1:0))); // rain=1 is a shower, rain=0&wet=.6 the street after it
  // laiks=negaiss is one of the kinds of climate.js, laiks=migla the morning fog; mist=, bow= and flash= set those alone (0..1).
  if(q.has('laiks')){const k=KINDS[q.get('laiks')]??KINDS.skaidrs;show({...k,wet:n('wet',q.get('laiks')==='pec'?.75:k.wet),mist:n('mist',q.get('laiks')==='migla'?1:0),bow:n('bow',q.get('laiks')==='pec'?1:0)});sky.flash=n('flash',0)}
  if(q.has('x')){
    const x=n('x'),z=n('z'),shot=document.createElement('canvas');
    shot.width=n('w',1200);shot.height=n('h',750);
    // The lawns grow once the ground is painted. That first time nobody looks, so it is tiny: the processor draws slowly.
    for(const small of [true,false]){
     shot.width=small?96:n('w',1200);shot.height=small?40:n('h',750);
     world.picture(shot,x,z,(n('head',0)-azimuth(x,z,0))*Math.PI/180,n('pitch',0),n('zoom',.9),n('hour',13),q.has('life')?passing(q,x,z,n('head',0)*Math.PI/180):null,n('up',2.45)); // up=90&pitch=-1.55 looks down from the air
    }
    return shot;
  }
  if(q.has('car'))world.setCar?.(q.get('car'));
  if(q.has('neon'))world.neon('#'+q.get('neon')); // neon=1f4bff is the light under the car
  if(q.has('height'))world.raise(n('height'),true); // height=-10..10 is the coilovers
  const errand=missions[n('errand',n('at',-1))],stop=q.has('pickup')?errand.pickup:errand;if(q.has('at'))spawn({x:stop.x,z:stop.z});
  else if(q.has('house'))spawn(addressStart(q.get('house')));else spawn(places[n('place',0)]);
  // shop=gatis parks in the zone, back=8 that many metres before it.
  if(q.has('stand')){const [x,z,dir=0]=q.get('stand').split(',').map(Number);Object.assign(car,{x,z,dir})} // stand=x,z,dir puts the car just there
  const shop=shops.find(s=>s.id===q.get('shop'));
  if(shop){const [x,z]=spot(shop,0,-n('back',0));Object.assign(car,{x,z,dir:shop.dir})}
  // race=klavs&m=400 stands on that course, so many metres after its start, with the arrows on the road; race=ligo is the time trial.
  let course=null;
  if(q.has('race')){
    const r=routes[q.get('race')],m=n('m',0);
    course=r?{path:racePath(r),from:m-1,to:m+1}:{...trialCourse(route,points,points.length-1),from:m-1,to:m+1};
    const i=course.path.findIndex(p=>p[2]>=m),[x,z]=course.path[i],[u,v]=course.path[i+3];
    Object.assign(car,{x,z,dir:Math.atan2(u-x,z-v),speed:n("kmh",0)/3.6}); // kmh=90 shows the colours at that speed
  }
  // drift=klavs2&m=100 stands between the walls of that contest, with its spectators.
  const field=q.has('drift')?trackOf(q.get('drift')):null;
  if(field){const i=Math.max(0,field.marks.findIndex(d=>d>=n('m',0))),[x,z]=field.track[i];Object.assign(car,{x,z,dir:field.heading(i)})}
  // side=5&on=2 moves the car that many metres to the right and ahead, for example onto the lawn.
  {const {x,z,dir}=car,a=n('side',0),b=n('on',0);car.x=x+Math.cos(dir)*a+Math.sin(dir)*b;car.z=z+Math.sin(dir)*a-Math.cos(dir)*b}
  world.resize(n('w',1200),n('h',750),1);world.reset(!q.has('house')&&!q.has('race')&&!field&&!n('place',0));
  while(world.view().mode!==n('mode',0))world.cycle();
  // The same view at any speed: kmh=150&blur=0 is without the motion blur.
  if(q.has('kmh')){car.speed=n('kmh')/3.6;world.reset(false)}
  world.setMotionBlur(n('blur',100)/100);
  // The screen and the seat of the settings: field=80 (per cent), up=3, back=-4 (cm), curve=1500 (radius of the screen).
  world.setFit({field:n('field',100),up:n('up',0),back:n('back',0),curve:n('curve',0)});
  if(q.has('inspect'))world.inspect(); // the parked car from the side, with the street mirrored in it
  const keys={forward:false,back:false,left:false,right:false,hand:false};
  let t=0;
  const tiny=()=>world.resize(120,50,1),whole=()=>world.resize(n('w',1200),n('h',750),1);tiny(); // frames that nobody sees
  for(const step of (q.get('drive')||'').split(',').filter(Boolean)){ // e.g. w3,wd1.5
    const [,names,seconds]=/^([a-z]*)([\d.]+)$/.exec(step);
    const input={...keys,forward:names.includes('w'),back:names.includes('s'),left:names.includes('a'),right:names.includes('d'),hand:names.includes('h')};
    for(let i=0;i<Number(seconds)*100;i++){
      drive(.01,input);t+=.01;
      if(i%4===3)world.draw(.04,surface().type,0,0,0);
    }
  }
  if(t){localStorage.clear();world.aim(0)} // this computer was too slow for the sharp picture
  // errand=0..2 shows its marker, at=0..2 parks at it, act=cig|beer|egg what happens there; pickup=1 is where it is
  // loaded and cargo=22 the eggs that are whole on the seat.
  // ahead=12,3 puts an oncoming car there; behind the camera nothing changes. With police=1 it has its blue lights on.
  const others=(q.get('ahead')||'').split(';').filter(Boolean).map((a,i)=>{const [d,s,turn=0,braking=0]=a.split(',').map(Number),f=Math.sin(car.dir),g=-Math.cos(car.dir);return {id:i+1,name:'Viesis',kind:q.get('who')||(q.has('police')?'superb':i?'bmw':'golf'),x:car.x+f*d-g*s,z:car.z+g*d+f*s,dir:car.dir+turn*Math.PI/180,speed:0,steer:0,slip:0,neon:q.has('neon')?'#'+q.get('neon'):undefined,braking:!!braking,police:q.has('police')}});
  const task={i:q.has('errand')?stop:-1,cargo:q.has('cargo')?{left:n('cargo'),load:0,lean:0,push:0}:null,act:q.get('act')||'',mood:n('mood',0),shop:q.get('shop')||''};
  if(q.has('spared')){car.spared={left:3,touch:false};for(const o of others)o.spared=true} // put back on the course: see-through
  const about=q.has('life')?passing(q,car.x,car.z,car.dir):null;
  for(let i=0;i<others.length;i++)world.draw(0,surface().type,0,0,0,others,task,[],course,field);
  for(let i=0;i<40&&(others.length||car.spared);i++){await new Promise(ok=>setTimeout(ok,50));world.draw(0,surface().type,0,0,0,others,task,[],course,field)} // a car is shown once its shaders are there
  world.draw(0,surface().type,0,0,0,others,task,[],course,field); // the lawns grow once the ground is painted
  if(q.has('act'))for(let i=0;i<60;i++)world.draw(.05,surface().type,0,0,0,others,task,[],course,field);
  // cap=9,0,40 puts the crown cap 9 m ahead, 0 m to the right, turned by 40 degrees. More after a semicolon.
  for(const a of (q.get('cap')||'').split(';').filter(Boolean)){const [d,s=0,turn=0]=a.split(',').map(Number),one=makeCap(),x=car.x+Math.sin(car.dir)*d+Math.cos(car.dir)*s,z=car.z-Math.cos(car.dir)*d+Math.sin(car.dir)*s;one.group.position.set(x,H(x,z),z);one.group.rotation.y=-car.dir;one.cap.rotation.y=turn*Math.PI/180;world.debug.scene.add(one.group);caps.push(one.group)}
  if(course)finish(course,car);
  // gate=start, gate=finish, gate=lap or gate=4 (the number of a checkpoint) shows it on the course of `race`, also with race=ligo.
  let gate=0;
  if(q.has('gate')){
    const r=routes[q.get('race')]||trials[0],k=q.get('gate'),g=r.gates[k==='finish'?r.gates.length-1:k==='lap'?r.gates.length/r.laps-1:Number(k)||0],kind=/finish|lap/.test(k)?k:'gate';
    gate={at:g.at||[g.x,g.z],dir:g.dir,half:g.half,radar:g.radar,kind,open:g.open,start:k==='start'?lineOf(r):null};
  }
  whole();
  if(q.has('bolt')){thunder.soon=true;world.draw(.001,surface().type,gate,0,0,others,task,[],course,field,about)} // bolt=1 with laiks=negaiss
  world.draw(q.has('bolt')?.03:t?.001:0,surface().type,gate,0,0,others,task,[],course,field,about);
  // eye=-3,-2,1.4&to=0,-5 looks from 3 m left, 2 m behind and 1.4 m up at a point 5 m behind the car.
  if(q.has('eye')){
    const {camera,post}=world.debug,f=Math.sin(car.dir),g=-Math.cos(car.dir),at=(s,d)=>[car.x-g*s+f*d,car.z+f*s+g*d];
    const [s,d,h]=q.get('eye').split(',').map(Number),[u,v]=(q.get('to')||'0,0').split(',').map(Number),[x,z]=at(s,d),[X,Z]=at(u,v);
    camera.position.set(x,H(x,z)+h,z);camera.lookAt(X,H(X,Z),Z);camera.fov=n('fov',50);camera.updateProjectionMatrix();post.render(camera);
  }
  // info=1 prints the milliseconds a frame takes, with the triangles and draw calls in it.
  if(q.has('info')){
    const {renderer}=world.debug,gl=renderer.getContext(),pixel=new Uint8Array(4),start=performance.now();
    for(let i=0;i<2;i++){world.draw(.016,surface().type,0,0,0,others,task,[],course,field,about);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)}
    const {triangles,calls}=renderer.info.render;
    await fetch('/log',{method:'POST',body:`${((performance.now()-start)/2).toFixed(0)} ms, ${triangles} triangles, ${calls} calls, ${weight(world.debug.scene)}`});
    world.draw(0,surface().type,0,0,0,others,task,[],course,field,about);
  }
  return canvas;
}
/** Megabytes of the shapes and of the pictures the whole town keeps, for phones with little memory. */
function weight(scene){
  const arrays=new Set(),pictures=new Set();
  scene.traverse(o=>{
    for(const g of [o.geometry])if(g)for(const a of [g.index,...Object.values(g.attributes)])if(a)arrays.add((a.data??a).array);
    if(o.instanceMatrix)arrays.add(o.instanceMatrix.array);
    for(const m of [o.material].flat())if(m)for(const v of Object.values(m))if(v?.isTexture&&v.image)pictures.add(v.source);
  });
  const mb=n=>(n/2**20).toFixed(0)+' MB';let shapes=0,seen=0;
  for(const a of arrays)shapes+=a?.byteLength||0;
  for(const {data:i} of pictures)seen+=(i.width||0)*(i.height||0)*(i.depth||1)*4*4/3;
  return `${mb(shapes)} of shapes, ${mb(seen)} of pictures, heap ${mb(performance.memory?.usedJSHeapSize||0)}`;
}
export {car,world};
