// Tests of the acted scenes: the time line, the steps, skipping, putting everything back, and seeing one again without a reward.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {decode} from '../src/film/mix.js';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * as tyres from './film/scene04.js';export * as jump from './film/scene00.js';export * as scene from './film/scene02.js';export * as yard from './film/scene01.js';export * as ditch from './film/scene03.js';export {films} from './film/player.js';export * from './film/puppet.js';export * as kit from './film/kit.js';export {all} from './film/scenes.js';export {career as scenes} from './film/scenes-career.js';export {AFTER,BEFORE} from './career-mode.js';export {script,said} from './calls.js';export * as T from 'three';
 export {career,fresh,TOLD,ladder} from './career.js'`},bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl','.png':'dataurl','.webp':'dataurl','.mp3':'binary','.glb':'binary'},
 plugins:[{name:'nobody',setup(b){b.onLoad({filter:/film[\\/]actors\.js$/},()=>({contents:'export const castActor=async id=>globalThis.castFor?.(id)??null'}));b.onResolve({filter:/\/actors\.js$/},()=>({path:'/film/actors.js'}))}}]});
const M=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64')),{scene,films,T,yard,ditch,jump}=M;

test('Words and noises follow each other inside the scene',()=>{
 assert.equal(scene.length,29);let last=0;
 for(const s of scene.speech){assert.ok(s.t>=last&&s.end>s.t&&s.end<scene.length&&scene.clips[s.clip]&&s.text,s.clip);last=s.end}
 for(const c of scene.cues)assert.ok(c.t>=0&&c.t<scene.length&&scene.clips[c.clip]?.length>200,c.clip);
 for(const s of scene.cues.filter(c=>/^solis/.test(c.clip)))assert.ok(scene.LANDS.some(t=>Math.abs(t-scene.shown(s.t)-.06)<.011),'a sole lands at '+s.t);
});
test('The picture stops under the receipt long enough to read it and never runs back',()=>{
 let last=-1;for(let t=0;t<=29;t+=.01){const s=scene.shown(t);assert.ok(s>=last-1e-9&&s<=t+1e-9);last=s}
 assert.equal(scene.shown(5.7),scene.shown(7.05));assert.equal(scene.shown(9),8);assert.ok(Math.abs(scene.stamp.to-scene.stamp.from-1.5)<1e-9);
});
test('The view moves without jumps and ends as the view of the driver',()=>{
 let a=scene.view(0);for(let t=1/60;t<=29;t+=1/60){const b=scene.view(t);assert.ok(Math.abs(b.left-a.left)<.06&&Math.abs(b.down-a.down)<.06&&Math.abs(b.fov-a.fov)<.7,'jump at '+t.toFixed(2));a=b}
 const e=scene.view(29);assert.equal(e.steady,1);assert.equal(e.grade,0);assert.equal(e.bars,0);
 assert.ok(scene.pedal(16.6)>.5&&scene.pedal(16)===0&&scene.pedal(17)===0);
 assert.deepEqual(scene.view(9.3),scene.view(9.3));
});
test('A foot on the ground stands still',()=>{
 for(const s of [1,-1])for(let t=.5;t<27;t+=.02){const a=scene.feet(s,t),b=scene.feet(s,t+.02);if(!a.lift&&!b.lift)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.02,'slides at '+t.toFixed(2))}
});
for(const [s,cuts] of [...M.scenes.map(s=>[s,s.cuts]),[yard,[yard.AGAIN,yard.HAND,yard.OUT,yard.KEY]],[ditch,[]]]){
 test('“'+s.title+'” keeps its times, and nobody slides or jumps',()=>{
  let last=0;for(const l of s.speech){assert.ok(l.t>=last&&l.end>l.t&&l.end<=s.length&&s.clips[l.clip]&&l.text,l.clip);last=l.end}
  last=0;for(const c of s.cues){assert.ok(c.t>=last&&c.t<s.length&&s.clips[c.clip]?.length>200&&(!c.at||c.at in s.where),c.clip);last=c.t}
  let a=s.view(0);for(let t=1/60;t<=s.length;t+=1/60){const b=s.view(t);
   if(a.eye&&b.eye&&!cuts.some(c=>Math.abs(c-t)<.02)){for(const k of ['eye','at'])assert.ok(Math.hypot(...a[k].map((v,i)=>v-b[k][i]))<.5,k+' jumps at '+t.toFixed(2));assert.ok(Math.abs(a.fov-b.fov)<2&&Math.abs(a.roll-b.roll)<.1,'jump at '+t.toFixed(2))}a=b}
  for(const side of [1,-1])for(let t=.5;t<s.length;t+=.02){if(cuts.some(c=>Math.abs(c-t-.01)<.025))continue;const p=s.feet(side,t),q=s.feet(side,t+.02);if(!p.lift&&!q.lift)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.03,'slides at '+t.toFixed(2))}
  for(const {who} of s.speech)if(s.mouth)assert.ok(s.mouth(who,s.length-.01));
  assert.deepEqual(s.view(7.3),s.view(7.3));
 });
}
test('The ditch ends in black, without a word on it',()=>{assert.equal(ditch.view(ditch.length).veil,1);assert.equal(ditch.sign,undefined)});
test('Every boss with a scene has it, and each of them can be seen again',()=>{
 const ids=M.scenes.map(s=>s.id),wired=[...Object.values(M.AFTER).flat(),...Object.values(M.BEFORE).flat().map(([id])=>id),'atlikums','atlikums-golfs','pirma-vizite'];
 assert.deepEqual([...new Set(wired)].sort(),[...ids].sort());assert.equal(new Set(ids).size,ids.length);
 for(const id of [...Object.keys(M.AFTER),...Object.keys(M.BEFORE).map(k=>k.replace(/2$/,''))])assert.ok(M.ladder.some(e=>e.id===id),id);
 const first=s=>M.BEFORE.barons.filter(([,when])=>when(s)).length;assert.equal(first({wins:{}}),0);assert.equal(first({wins:{barons2:1}}),1);
});
test('The calls of a race: his face at the start, a laugh when he passes, and Tomass does not give himself away too early',()=>{
 const g=M.script('gatis');assert.equal(g({what:'start'}),'g_iet');assert.deepEqual([1,2,3].map(()=>g({what:'passing',who:'Gatis'})),['g_garam1','g_garam2','g_garam1']);assert.equal(g({what:'side',who:'Gatis'}),null);
 assert.equal(M.script('velta'),null);const d=M.script('dubults');assert.equal(d({what:'passed',who:'Ēriks'}),null);for(let i=0;i<3;i++)assert.equal(d({what:'passed',who:'Tomass'}),'t_aiz2');
 assert.equal(M.script('barons')({what:'passed',who:'Barons'}),'t_aiz1');for(const [clip,[who,text,,reply]] of Object.entries(M.said))assert.ok(text&&/^(Gatis|Tomass)$/.test(who)&&(!reply||M.said[reply]),clip);
});
/** A skeleton with the names of actors.js. */
function bones(){
 const J={Hips:[null,0,1,0],Spine:['Hips',0,1.1,0],Spine1:['Spine',0,1.22,0],Spine2:['Spine1',0,1.34,0],Neck:['Spine2',0,1.52,0],Head:['Neck',0,1.62,0]};
 for(const [n,s] of [['Left',1],['Right',-1]]){Object.assign(J,{[n+'Shoulder']:['Spine2',.06*s,1.46,0],[n+'Arm']:[n+'Shoulder',.2*s,1.46,0],[n+'ForeArm']:[n+'Arm',.49*s,1.46,0],[n+'Hand']:[n+'ForeArm',.76*s,1.46,0],[n+'UpLeg']:['Hips',.1*s,.95,0],[n+'Leg']:[n+'UpLeg',.1*s,.52,.01],[n+'Foot']:[n+'Leg',.1*s,.09,0],[n+'ToeBase']:[n+'Foot',.1*s,.03,.13]});
  for(const [f,z] of [['Index',.03],['Middle',.01],['Pinky',-.03]])J[n+'Hand'+f+'1']=[n+'Hand',.85*s,1.46,z]}
 const group=new T.Group(),out={};for(const [n,[p,x,y,z]] of Object.entries(J)){const b=out[n]=new T.Bone(),q=p?J[p]:[0,0,0,0];b.position.set(x-q[1]*!!p,y-q[2]*!!p,z-q[3]*!!p);(p?out[p]:group).add(b)}
 return {group,bones:out};
}
test('Hands and feet get where they are sent, however the body leans',()=>{
 const actor=bones(),rig=M.puppet(actor),at=n=>{actor.group.updateMatrixWorld(true);return actor.bones[n].getWorldPosition(new T.Vector3())},near=(p,q,what)=>assert.ok(p.distanceTo(new T.Vector3(...q))<.004,what+' '+p.toArray().map(v=>v.toFixed(3)));
 const left={at:[.35,1.1,.4],pole:[.6,.6,0],f:[0,0,1],palm:[0,-1,0]},right={at:[-.3,1.2,.35],pole:[-.6,.7,0],f:[.3,0,.9],palm:[1,0,-.3]};
 rig.pose({chest:M.turned(.2,.3),hips:M.turned(0,.1),head:M.turned(.1,-.1),at:{x:0,y:.9,z:0},held:0,feet:[{x:.15,z:.1,yaw:.1,lift:0,roll:0},{x:-.15,z:-.1,yaw:-.1,lift:.05,roll:0}],left,right});
 near(at('LeftHand'),left.at,'left hand');near(at('RightHand'),right.at,'right hand');near(at('LeftFoot'),[.15,.09,.1],'left foot');near(at('RightFoot'),[-.15,.14,-.1],'right foot');
 const e=[.05,1.5,.4];rig.pose({chest:M.turned(0,.6),head:M.turned(0,0),at:{x:0,y:.9,z:0},held:1,eyes:{x:e[0],y:e[1],z:e[2]},feet:[{x:.15,z:0,yaw:0,lift:0},{x:-.15,z:0,yaw:0,lift:0}],left,right});
 const eye=rig.eyes();assert.ok(eye.distanceTo(new T.Vector3(...e))<.01,'the eyes '+eye.toArray());
});

test('Tomass lands, walks to the boot of the Getz and opens it, and the Getz stays where it stands',()=>{
 const actor={...bones(),face(){},look(){}},rig=M.puppet(actor),group=()=>new T.Group(),car={group:group(),chassis:group(),wheels:[]};
 car.group.position.set(-.35,0,-12.96);let angle=0,open=0;
 const stage={actor,rig,car,man:group(),jet:group(),shadow:{position:new T.Vector3(),material:{}},floor:()=>0,boot:{open:a=>angle=a},chute:{group:group(),show(_,t,k){open=k}}};
 const frame=t=>{
  jump.pose(t,stage);
  const {eye,at,fov,away}=jump.view(t);
  assert.ok(away&&[...eye,...at,fov,...stage.man.position.toArray(),...rig.eyes().toArray()].every(Number.isFinite),'pose at '+t);
  return [...stage.man.position.toArray(),...rig.eyes().toArray(),angle,open,car.group.position.z];
 };
 const descent=frame(5);
 for(let i=0;i<jump.length*24;i++){
  const t=i/24;frame(t);
  if(t>2.6&&t<4)assert.ok(stage.man.position.y>20&&open===0);
  if(t>=5&&t<8)assert.ok(stage.man.position.y>0&&open===1);
  if(t>8.3&&t<11.2)assert.equal(stage.man.position.y,0);
  if(t<15.4)assert.equal(angle,0);
  if(t>16.2)assert.ok(angle>1.3);
  assert.deepEqual(car.group.position.toArray(),[-.35,0,-12.96]);
  const [x,,z]=stage.man.position.toArray();
  if(t>=jump.CAR)assert.ok(Math.abs(x+.35)>1.2||z< -15.1,'beside the car, never through it, at '+t);
 }
 // Scene 01 has him at the same place, looking the other way round.
 const [x,z,yaw]=[stage.man.position.x,stage.man.position.z,stage.man.rotation.y];
 assert.ok(Math.hypot(x+.35,z+15.19)<.02&&Math.abs(yaw)<.01);
 for(const side of [1,-1])for(let t=8.7;t<jump.length;t+=.02){
  if(Math.abs(t-jump.CAR)<.03)continue;
  const p=jump.feet(side,t),q=jump.feet(side,t+.02);if(!p.lift&&!q.lift)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.03,'slides at '+t.toFixed(2));
 }
 assert.deepEqual(frame(5),descent,'the same picture when seeking backwards');
 const speed=t=>(jump.journey(t-.01).y-jump.journey(t).y)*100;
 assert.ok(speed(4)>speed(5)&&speed(5)>speed(8.2),'deployment and flare brake the fall');
});
test('The jump has a synthesized flyby and timed sound cues',async()=>{
 const clips=await decode({createBuffer:(_,n)=>{const a=new Float32Array(n);return {getChannelData:()=>a}},decodeAudioData:b=>b},jump.clips);
 const samples=clips.air.getChannelData(0);
 assert.ok(samples.every(Number.isFinite)&&samples.some(x=>Math.abs(x)>.05));
 for(const c of jump.cues)assert.ok(c.t>=0&&c.t<jump.length&&clips[c.clip]&&c.at in jump.where);
});

test('Ašās riepas: the wheel comes off, a new one goes on, the old one hits the camera',async()=>{
 const {tyres}=M,actor={...bones(),face(){},look(){}},group=()=>new T.Group();
 const stage={actor,rig:M.puppet(actor),car:{group:group()},shadow:{position:new T.Vector3(),material:{}},gun:group(),hub:group(),lift:group(),
  cap:group(),stripes:group(),feet:group(),patch:{position:new T.Vector3(),material:{}},loose:group(),pivot:group(),floor:()=>0,services:{hide(){}}};
 const frame=t=>{
  const {eye,at,fov,away}=tyres.view(t);
  tyres.pose(t,stage);
  const a=[...eye,...at,fov,...stage.rig.eyes().toArray(),...stage.gun.position.toArray(),...stage.loose.position.toArray()];
  assert.ok(away&&a.every(Number.isFinite),'pose at '+t);
  assert.notEqual(stage.pivot.visible,stage.hub.visible);
  if(!stage.pivot.visible)assert.ok(stage.loose.visible&&stage.car.group.position.y>.25);
  return a;
 };
 for(const r of [.29,.36]){
  stage.radius=r;
  const before=frame(2.42);assert.ok(stage.hub.visible&&stage.loose.position.z>.35);
  for(let i=0;i<tyres.length*24;i++)frame(i/24);
  frame(4);assert.ok(stage.pivot.visible&&!stage.loose.visible);
  frame(5.45);assert.ok(stage.loose.visible&&stage.loose.position.distanceTo(new T.Vector3(...tyres.view(5.45).eye))<.43);
  assert.deepEqual(frame(tyres.stamp.from),frame(tyres.length-.01));
  assert.deepEqual(frame(2.42),before);
 }
 const clips=await decode({createBuffer:(_,n)=>{const a=new Float32Array(n);return {getChannelData:()=>a}},decodeAudioData:b=>b},tyres.clips);
 for(const c of [...tyres.cues,...tyres.speech])assert.ok(c.t>=0&&c.t<tyres.length&&clips[c.clip]);
 assert.ok(clips.airGun.getChannelData(0).some(x=>Math.abs(x)>.05));
});

test('Turning away, looking back and passing the bottle never flip a head or a wrist',()=>{
 const group=()=>new T.Group(),person=()=>{
  const actor={...bones(),face(){},look(){}};
  return {actor,rig:M.puppet(actor)};
 };
 const men={gatis:person(),tomass:person()},stage={men,door(){},floor:()=>0,fans:[],legs:group(),mobile:group(),
  beer:{group:group(),cap:group()},loose:group(),fire:{group:group()},shades:[group(),group(),group()]};
 let last;
 for(let frame=0;frame<24*scene.length;frame++){
  const t=frame/24;scene.pose(t,stage);
  const {rig:g}=men.gatis,rotations=[g.skull(),men.tomass.rig.skull(),g.turn('Left'),g.turn('Right')];
  if(last)rotations.forEach((q,i)=>assert.ok(q.angleTo(last[i])<(i<2?.36:.7),'joint '+i+' at '+t.toFixed(2)));
  last=rotations;
 }
});

// --- the men as they really are: the bones of the .bin files, without skin
const books={};
function man(id){
 const {bones:rows,eyes}=books[id]||=(b=>JSON.parse(b.subarray(4,4+b.readUInt32LE(0))))(fs.readFileSync(new URL('../src/film/actors/'+id+'.bin',import.meta.url)));
 const group=new T.Group(),out={},list=[],actor={id,group,bones:out,face(w){actor.mien={...w}},look(...a){actor.gaze=a},dispose(){}};
 for(const [name,parent,x,y,z,...q] of rows){const b=out[name]=new T.Bone();b.position.set(x,y,z);b.quaternion.fromArray(q);list.push(b);(parent<0?group:list[parent]).add(b)}
 for(const [x,y,z] of eyes){const e=new T.Group();e.position.set(x,y,z);e.userData.turn={};out.Head.add(e)}
 return actor;
}
const JOINTS=['Hips','Spine2','Head',...['Left','Right'].flatMap(s=>['Arm','ForeArm','Hand','HandIndex3','Leg','Foot','ToeBase'].map(n=>s+n))];
const seen=actor=>{actor.group.updateWorldMatrix(true,true);return Object.fromEntries(JOINTS.map(n=>[n,{p:actor.bones[n].getWorldPosition(new T.Vector3()),q:actor.bones[n].getWorldQuaternion(new T.Quaternion())}]))};
const FACE=new Set('jaw closed round wide bite tongue smile press sneer browDown browUp browInner squint blink smileLeft smileRight frown eyeWide puff cheek browLeft browRight lipIn chin'.split(' '));
/** Between two frames of the film nothing may jerk: [metres a joint may leave its course by, radians it may turn]. A hand may be thrown, a head may not. */
const CALM={Hips:[.07,.27],Spine2:[.07,.30],Head:[.07,.36]},QUICK=[.25,.80];
/** Watches the men of a scene through every frame. `at(t)` poses them, `cuts` are the seconds, or [from,to], at which they may jump. */
function watch(title,length,at,men,{cuts=[],plan}={}){
 const rest=men.map(a=>{const r=man(a.id);return seen(r)}),keep=[],wrong=[],need=(ok,what)=>{if(!ok)wrong.push(what)};let a=null,b=null;
 for(let i=0;i<length*24-1;i++){
  const t=i/24;at(t);
  const now=men.map(m=>m.group.visible===false?null:seen(m)),cut=cuts.some(c=>{const [from,to]=Array.isArray(c)?c:[c,c];return t>=from-.001&&t<to+2.1/24});
  now.forEach((s,k)=>{
   if(!s)return;const who=title+', '+men[k].id+' at '+t.toFixed(2);
   for(const n of JOINTS)assert.ok(Number.isFinite(s[n].p.x+s[n].q.w),n+' is lost: '+who);
   const turn=(n,m)=>{const of=x=>s[x].q.clone().multiply(rest[k][x].q.clone().invert());return of(n).angleTo(of(m))};
   need(turn('Head','Spine2')<1.45,'the neck, '+who);need(turn('Hips','Spine2')<1.1,'the back, '+who);
   for(const side of ['Left','Right']){
    const p=n=>s[side+n].p,fore=p('Hand').clone().sub(p('ForeArm')).normalize(),r=rest[k],fingers=(x,o)=>o.p.clone().sub(x.p).normalize();
    need(Math.abs(turn(side+'Hand',side+'ForeArm'))<2.2,side+' wrist '+turn(side+'Hand',side+'ForeArm').toFixed(2)+', '+who);
    need(p('Arm').distanceTo(p('Hand'))<r[side+'Arm'].p.distanceTo(r[side+'ForeArm'].p)+r[side+'ForeArm'].p.distanceTo(r[side+'Hand'].p)+1e-4,'the arm, '+who);
   }
   const w=men[k].mien;for(const n in w)need(FACE.has(n)&&w[n]>=0&&w[n]<=1,n+' '+w[n]+' of the face, '+who);
   if(cut||!a?.[k]||!b?.[k])return;
   for(const n of JOINTS){
    const [far,round]=CALM[n]||QUICK,off=s[n].p.clone().addScaledVector(b[k][n].p,-2).add(a[k][n].p).length(),turned=s[n].q.angleTo(b[k][n].q);
    need(off<far,n+' jerks '+(off*1000).toFixed(0)+' mm, '+who);need(turned<round,n+' turns '+turned.toFixed(2)+', '+who);
   }
   if(plan&&!k)for(const side of [1,-1]){ // what the sole stands on does not move, neither under the toes nor under the heel
    const f=plan(side,t),g=plan(side,t-1/24),n=(side>0?'Left':'Right')+'ToeBase';
    if(!f.lift&&!g.lift&&!f.drag&&f.roll>=0&&g.roll>=0&&s[n].p.y<.06)need(s[n].p.distanceTo(b[k][n].p)<.012,n+' slides '+(s[n].p.distanceTo(b[k][n].p)*1000).toFixed(0)+' mm, '+who);
   }
  });
  if(i%97===50)keep.push([t,now.map(s=>s&&JOINTS.map(n=>[...s[n].p.toArray(),...s[n].q.toArray()])),men.map(m=>m.group.visible===false?null:m.mien)]);
  a=b;b=now;
 }
 assert.equal(wrong.slice(0,+process.env.FAULTS||12).join('\n'),'',wrong.length+' faults');
 for(const [t,was,mien] of keep.reverse()){at(t);assert.deepEqual(men.map(m=>m.group.visible===false?null:(s=>JOINTS.map(n=>[...s[n].p.toArray(),...s[n].q.toArray()]))(seen(m))),was,title+' is another picture when seeking back to '+t.toFixed(2));mien.forEach((w,k)=>w&&assert.deepEqual(men[k].mien,w))}
}
const FINGERS=['Thumb','Index','Middle','Ring','Pinky'].flatMap(n=>[1,2,3].map(i=>n+i));
/** What a hand holds or touches is really in it: `touches` of a scene is [{who, side:'Left'|'Right', from, to, at:(t,stage)=>Vector3 in the room of the scene, far=.06}]. */
function held(s,stage,men){
 const wrong=[],p=new T.Vector3();
 for(const {who,side,from,to,at,far=.06} of s.touches||[]){
  const actor=men.find(m=>m.id===who);assert.ok(actor,who+' plays in '+s.title);let worst=0,when=from;
  for(let t=from;t<=to+1e-6;t+=1/24){
   s.pose(t,stage,s.view(t));actor.group.updateWorldMatrix(true,true);const q=at(t,stage).clone();stage.set?.updateWorldMatrix(true,false);if(stage.set)q.applyMatrix4(stage.set.matrixWorld);
   const d=Math.min(...FINGERS.map(n=>actor.bones[side+'Hand'+n]?.getWorldPosition(p).distanceTo(q)??9));if(d>worst){worst=d;when=t}
  }
  if(worst>far)wrong.push(`${side} hand of ${who} is ${(worst*1000).toFixed(0)} mm away at ${when.toFixed(2)} (from ${from} to ${to})`);
 }
 assert.equal(wrong.join('\n'),'',s.title);
}
/** A page without a canvas: whatever is drawn, nothing happens. */
async function blind(work){
 globalThis.Image??=class{set src(_){this.width=this.height=8;queueMicrotask(()=>this.onload?.())}decode(){return Promise.resolve()}};
 const had=globalThis.document,any=()=>new Proxy(function(){},{get:(_,k)=>k===Symbol.toPrimitive?()=>0:k==='data'?new Uint8ClampedArray(4<<22):k==='width'?100:any(),apply:()=>any(),set:()=>true});
 globalThis.document={createElement:()=>({width:0,height:0,style:{},getContext:any,toDataURL:()=>''}),fonts:{load:async()=>{}}};
 try{await work()}finally{globalThis.document=had}
}
for(const s of Object.values(M.all))test('In “'+s.title+'” nobody jerks, slides, breaks a joint or depends on the frame before',()=>blind(async()=>{
 const men=[],place={group:new T.Group()};globalThis.castFor=id=>{const m=man(id);men.push(m);return m};
 try{
  const stage=await s.build({vehicle:()=>({kind:'golf3',look:{}}),services:{hide(){}},seat:()=>place,golf:()=>null,floor:()=>0,renderer:null,scene:new T.Scene()});stage.fix?.(new T.Matrix4());
  assert.ok(men.length,'somebody plays');
  watch(s.title,s.length,t=>s.pose(t,stage,s.view(t)),men,{cuts:s.cuts,plan:s.feet&&((side,t)=>s.feet(side,s.shown?s.shown(t):t))});
  held(s,stage,men);
 }finally{globalThis.castFor=null}
}));

// --- the kit
const {kit}=M;
test('Every feeling has a face of its own, an unknown one has none',()=>{
 const names=['miers','smaids','smejas','dusmas','bailes','skumjas','šaubas','pārsteigums','riebums','viltība','lepnums','sāpes','garlaicība'],faces=names.map(n=>kit.feeling(n));
 faces.forEach((w,i)=>{for(const n in w)assert.ok(FACE.has(n)&&w[n]>=0&&w[n]<=1,names[i]+' '+n)});
 assert.equal(new Set(faces.map(w=>JSON.stringify(w))).size,names.length);assert.equal(kit.feeling('nav tādas'),undefined);
});
test('The motions of the kit are smooth for both men',()=>{
 for(const [name,{length,pose}] of Object.entries(kit.MOTIONS))if(name!=='rokas')for(const id of ['gatis','tomass']){const actor=man(id),rig=M.puppet(actor);watch(name,length,t=>pose(t,{rig,actor,floor:()=>0}),[actor])}
});
/** As much of a page and of the world as the player of films touches. */
function theatre({fits=true,breaks=false,ctx=true}={}){
 const el={},make=()=>({hidden:true,style:{setProperty(){},filter:''},textContent:'',clientWidth:1280,clientHeight:720,classList:{toggle(){}},replaceChildren(){}}),$=id=>el[id]||=make(),body=new Set();
 globalThis.document={body:{classList:{add:c=>body.add(c),remove:c=>body.delete(c)}},createElement(){throw Error('no canvas')}};
 const world={reel:null,film(f){world.reel=f},seat:()=>({group:new T.Group()}),bend:[0,0,0,0],debug:{renderer:{},scene:new T.Scene(),camera:new T.PerspectiveCamera(),post:{bends:false}}},saved={};
 const log=[],play={id:'proba',length:2,hour:9,clips:{},cues:[],speech:[{t:.5,end:1,who:'x',text:'Vārdi',clip:'x'}],crowd:()=>1,view:()=>({left:0,down:0,roll:0,x:0,y:0,z:0,fov:40,focus:1,open:0,steady:0,grade:1,bars:1}),pose:t=>log.push(t),
  async build(){if(breaks)throw Error('no model');return {set:new T.Group(),star:[],fix(){},leave(){log.push('leave')},dispose(){log.push('dispose')}}}};
 const sound={ctx:ctx?{state:'suspended',decodeAudioData:async()=>null}:null,muted:ctx,failed:false};
 const film=films({world,sound,$,fits,save:(k,v)=>saved[k]=v,read:k=>saved[k]??null,floor:()=>0,golf:()=>null,scenes:{proba:play}});
 return {film,world,el:$,body,log,saved,sound,play};
}
const seat={group:new T.Group(),home:{x:0,y:1,z:0},move:{x:0,y:0,z:0},down:.07,matrix:new T.Matrix4()};
test('It plays to its end, tells it once and gives everything back',async()=>{
 const o=theatre(),told=[];assert.equal(o.film.play('proba'),false,'not before it is built');assert.equal(await o.film.prepare('proba'),true);
 assert.equal(o.film.play('proba',{done:(skipped,id)=>told.push([skipped,id])}),true);assert.ok(o.film.active&&o.world.reel===o.film&&o.body.has('filming')&&!o.el('film').hidden);assert.equal(o.film.hour,9);
 for(let i=0;i<35;i++)o.film.step(.02);o.film.paint(new T.PerspectiveCamera(),{seat,shape:16/9,slope:.6});assert.equal(o.el('filmText').textContent,'Vārdi');
 o.film.hold(true);const t=o.film.time;for(let i=0;i<50;i++)o.film.step(.02);assert.equal(o.film.time,t,'waits behind a panel');o.film.hold(false);
 for(let i=0;i<90;i++)o.film.step(.02);
 assert.deepEqual(told,[[false,'proba']]);assert.ok(!o.film.active&&o.world.reel===null&&!o.body.has('filming')&&o.el('film').hidden&&o.el('scene').style.filter===''&&o.el('filmText').textContent==='');assert.equal(o.film.rev,0);
 assert.equal(o.film.play('proba'),false,'built anew for the next time');
});
test('It can be skipped, but not by the key that woke it up',async()=>{
 const o=theatre(),told=[];await o.film.prepare('proba');o.film.play('proba',{done:s=>told.push(s)});
 o.film.press();assert.ok(o.film.active,'the first key only starts it');for(let i=0;i<50;i++)o.film.step(.02);o.film.press();
 assert.deepEqual(told,[true]);assert.ok(!o.film.active&&o.world.reel===null&&!o.body.has('filming'));o.film.skip();assert.equal(told.length,1);
});
test('Before the first gesture it waits, because the browser is silent until then',async()=>{
 const o=theatre({ctx:false});await o.film.prepare('proba');o.film.play('proba');for(let i=0;i<300;i++)o.film.step(.02);assert.equal(o.film.time,0);
 o.sound.muted=true;o.film.step(.02);assert.ok(o.film.time>0,'with the sound off there is nothing to wait for');
});
test('A sound that stands still gets a few seconds to begin, then the scene goes on without it',async()=>{
 const o=theatre();o.sound.muted=false;await o.film.prepare('proba');o.film.play('proba');for(let i=0;i<200;i++)o.film.step(.02);assert.equal(o.film.time,0,'after a gamepad the browser still waits for a key');
 for(let i=0;i<120;i++)o.film.step(.02);assert.ok(o.film.time>0);
 const p=theatre();p.sound.muted=false;await p.film.prepare('proba');p.film.play('proba');p.film.step(.02);p.film.press();assert.ok(p.film.active);for(let i=0;i<50;i++)p.film.step(.02);p.film.press();assert.ok(!p.film.active,'it can be skipped while it waits');
});
test('A weak phone or a missing model leaves the talk',async()=>{
 for(const how of [{fits:false},{breaks:true}]){const o=theatre(how),{warn}=console;console.warn=()=>{};try{assert.equal(await o.film.prepare('proba'),false)}finally{console.warn=warn}assert.equal(o.film.play('proba'),false);assert.equal(o.world.reel,null)}
});
test('The choice about subtitles is remembered',()=>{const o=theatre();assert.equal(o.film.subtitles,true);o.film.subtitles=false;assert.equal(o.saved.subtitri,'ne')});

test('What he has seen is kept apart from what he has won, and old careers go on',()=>{
 let kept='';const old=JSON.stringify({version:3,money:1234,beaten:1,story:2}),c=M.career({saved:old,save:s=>kept=s});assert.deepEqual(c.state.films,[]);assert.equal(c.seen('getza-logs'),false);
 const before=JSON.stringify({...c.state,films:0});c.saw('getza-logs');c.saw('getza-logs');assert.equal(JSON.stringify({...c.state,films:0}),before,'nothing is paid and the story stands');
 const again=M.career({saved:kept});assert.deepEqual(again.state.films,['getza-logs']);assert.ok(again.seen('getza-logs'));assert.equal(again.state.money,c.state.money);
 assert.deepEqual(M.career({saved:JSON.stringify({story:2,films:[1,null,'<b>','ok','ok']})}).state.films,['ok']);assert.deepEqual(M.career({saved:JSON.stringify({story:2,films:'x'})}).state.films,[]);
});
