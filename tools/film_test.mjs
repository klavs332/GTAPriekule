// Tests of the acted scenes: the time line, the steps, skipping, putting everything back, and seeing one again without a reward.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {decode} from '../src/film/mix.js';
import {team} from '../src/film/team/profiles.js';
import {original,sameModel,sculpt,shapes} from '../src/film/team/appearance.js';
import {motion} from '../src/film/team/motion.js';
import {fingers} from '../src/film/team/fingers.js';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * as workshop from './film/scene05.js';export * as tyres from './film/scene04.js';export * as jump from './film/scene00.js';export * as scene from './film/scene02.js';export * as yard from './film/scene01.js';export * as ditch from './film/scene03.js';export {films} from './film/player.js';export * from './film/puppet.js';export {bare} from './kino/person.js';export {body as figure} from './kino/body.js';export {clips as recordings} from './kino/clips.js';export {career as scenes} from './film/scenes-career.js';export {AFTER,BEFORE} from './career-mode.js';export {script,said} from './calls.js';export * as T from 'three';
 export {career,fresh,TOLD,ladder} from './career.js'`},bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl','.png':'dataurl','.webp':'dataurl','.mp3':'binary','.glb':'binary'},
 plugins:[{name:'nobody',setup(b){b.onLoad({filter:/film[\\/]actors\.js$/},()=>({contents:'export const castActor=async()=>null'}));b.onResolve({filter:/\/actors\.js$/},()=>({path:'/film/actors.js'}))}}]});
const M=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64')),{scene,films,T,yard,ditch,jump}=M;

test('Trying on a different face or outfit leaves the original profiles intact',()=>{
 for(const [index,profile] of team.entries()){
  const style=original(index),base=structuredClone(profile.shape);
  assert.deepEqual(sculpt(style),base);
  for(let form=1;form<shapes.length;form++){
   const other={...style,form};
   assert(!sameModel(style,other));
   assert.notDeepEqual(sculpt(other),base);
  }
  assert.deepEqual(profile.shape,base);
  const next=(index+1)%team.length;
  for(const field of ['face','hair','top','pants'])assert(!sameModel(style,{...style,[field]:next}));
  assert(sameModel(style,{...style,skin:0,eyes:1,hairColor:0,topColor:0,pantsColor:0,shoeColor:0}));
 }
});

test('Portraits blink fully, keep breathing and look away from a camera behind them',()=>{
 const group=new T.Group(),Head=new T.Bone(),Spine2=new T.Bone(),shirt=new T.Group();
 group.add(Spine2);Spine2.add(Head);
 for(const side of [-1,1]){
  const eye=new T.Group();eye.position.x=.032*side;eye.userData.turn={};Head.add(eye);
 }
 let expression,gaze;
 const actor={group,bones:{Spine2,Head},pose(){},face:w=>expression=w,look:(...v)=>gaze=v};
 const animate=motion(0,actor,shirt,0,team[0],()=>{}),lens=new T.Vector3(0,0,1);
 animate(0,0,0,0,lens);
 const height=Spine2.position.y,rest=expression.smile;
 assert.equal(expression.blink,0);
 animate(2.16,0,0,1,lens);
 assert.equal(expression.blink,1);assert(expression.smile>rest);
 assert.notEqual(Spine2.position.y,height);
 animate(2.5,Math.PI,0,0,lens);
 assert.equal(expression.blink,0);assert(Math.abs(gaze[0])<.02);
 animate(0,0,0,0,lens);
 assert.equal(Spine2.position.y,height);
});

test('Finger flexion respects hand contact and never accumulates across frames',()=>{
 const bones={LeftHand:new T.Bone()};
 for(const name of ['Thumb','Index','Middle','Ring','Pinky']){
  for(let n=1;n<=3;n++)bones['LeftHand'+name+n]=new T.Bone();
 }
 const [free,folded,pocket]=['free','folded','pocket'].map(p=>fingers(bones,'Left',p));
 const joint=bones.LeftHandIndex2,rest=joint.quaternion.clone();
 free(1.9,0);
 const curled=joint.quaternion.clone(),angle=curled.angleTo(rest);
 assert(angle>.07);
 free(5.75,0);assert(joint.quaternion.angleTo(curled)>angle);
 free(1.9,0);assert.deepEqual(joint.quaternion.toArray(),curled.toArray());
 for(const move of [folded,pocket]){
  move(1.9,0);assert(joint.quaternion.angleTo(rest)<angle*.4);
 }
});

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
 let a=scene.gazeOf(0);for(let t=1/60;t<=29;t+=1/60){const b=scene.gazeOf(t);assert.ok(Math.abs(b.left-a.left)<.06&&Math.abs(b.down-a.down)<.06&&Math.abs(b.fov-a.fov)<.7,'jump at '+t.toFixed(2));a=b}
 // Between two cuts the camera never jumps, and no shot is over before it can be read.
 const jumps=[0,...scene.cuts,29];for(let i=1;i<jumps.length;i++)assert.ok(jumps[i]-jumps[i-1]>.5,'too short before '+jumps[i]);
 let was=scene.view(0);for(let t=1/60;t<=29;t+=1/60){const now=scene.view(t);if(!scene.cuts.some(c=>c>t-1/60-1e-9&&c<=t+1e-9)){
  assert.equal(!!now.eye,!!was.eye,'cut at '+t.toFixed(2));assert.ok(Math.abs(now.fov-was.fov)<.7&&Math.abs(now.left-was.left)<.06);
  if(now.eye)assert.ok(Math.hypot(...now.eye.map((q,i)=>q-was.eye[i]))<.05&&Math.hypot(...now.at.map((q,i)=>q-was.at[i]))<.09,'the camera jumps at '+t.toFixed(2))}was=now}
 const e=scene.view(29);assert.equal(e.steady,1);assert.equal(e.grade,0);assert.equal(e.bars,0);
 assert.ok(scene.pedal(16.6)>.5&&scene.pedal(16)===0&&scene.pedal(17)===0);
 assert.deepEqual(scene.view(9.3),scene.view(9.3));
});
test('A foot on the ground stands still',()=>{
 for(const s of [1,-1])for(let t=.5;t<27;t+=.02){const a=scene.feet(s,t),b=scene.feet(s,t+.02);if(!a.lift&&!b.lift)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.02,'slides at '+t.toFixed(2))}
});
for(const [s,cuts] of [...M.scenes.map(s=>[s,s.cuts]),[yard,[yard.OUT,yard.KEY]],[ditch,[]]]){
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
 // The last race of a boss is always the second one, so its scene needs no condition.
 assert.ok(!M.BEFORE.barons&&M.BEFORE.barons2[0][1]({wins:{}})&&M.BEFORE.gatis[0][1]({wins:{}}));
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
 assert.ok(Math.hypot(x+.35,z+15.27)<.02&&Math.abs(yaw)<.01);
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

test('H.G.: the socket stays on the bolt as the handle turns, then the car returns',()=>{
 let face,gaze;
 const {workshop}=M,actor={...bones(),face:w=>face=w,look:(...v)=>gaze=v},group=()=>new T.Group();
 const stage={actor,rig:M.puppet(actor),car:{group:group()},head:group(),bay:group(),tool:group(),feet:group(),floor:()=>0,services:{hide(){}}};
 const frame=t=>{
  const {eye,at,fov,away}=workshop.view(t);
  workshop.pose(t,stage);
  const a=[...eye,...at,fov,...gaze,...Object.values(face),...stage.head.position.toArray(),...stage.tool.position.toArray(),...stage.tool.quaternion.toArray()];
  assert.ok(away&&a.every(Number.isFinite),'pose at '+t);
  assert.notEqual(stage.car.group.visible,stage.bay.visible);
  return a;
 };
 assert.equal(workshop.shop.id,'turbo');assert.equal(workshop.title,'Svilpe · H.G.');
 let last=0;
 for(const c of workshop.cues){assert.ok(c.t>=last&&c.t<workshop.length&&workshop.clips[c.clip]?.length>200,c.clip);last=c.t}
 const before=frame(2),socket=stage.tool.position.clone(),angle=stage.tool.rotation.y;
 const work=face;
 frame(2.23);assert.ok(stage.bay.visible&&stage.tool.position.distanceTo(socket)<.001&&stage.tool.rotation.y-angle>.6);
 frame(5.8);assert.equal(face.blink,1);
 frame(6.1);
 assert.ok(face.blink===0&&face.smile>work.smile&&face.press<work.press);
 assert.ok(Math.abs(gaze[2]-stage.head.position.distanceTo(new T.Vector3(...workshop.view(6.1).eye)))<1e-6);
 for(let i=0;i<workshop.length*24;i++)frame(i/24);
 assert.ok(stage.car.group.visible);
 assert.deepEqual(frame(2),before);
});

test('Ašās riepas: the wheel comes off, a new one goes on, the old one hits the camera',async()=>{
 let face;
 const {tyres}=M,actor={...bones(),face(weights){face=weights},look(){}},group=()=>new T.Group();
 const stage={actor,rig:M.puppet(actor),car:{group:group()},shadow:{position:new T.Vector3(),material:{}},gun:group(),hub:group(),lift:group(),
  cap:group(),stripes:group(),feet:group(),patch:new T.Mesh(),scatter(){},loose:group(),pivot:group(),floor:()=>0,services:{hide(){}}};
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
  const before=frame(3.49);assert.ok(stage.hub.visible&&stage.loose.position.z>.35);
  for(let i=0;i<tyres.length*24;i++)frame(i/24);
  frame(6.2);assert.ok(stage.pivot.visible&&!stage.loose.visible);
  frame(8.45);assert.ok(stage.loose.visible&&stage.loose.position.distanceTo(new T.Vector3(...tyres.view(8.45).eye))<.43);
  frame(9.31);const start=stage.cap.quaternion.clone();
  frame(9.75);const nod=stage.cap.quaternion.clone();
  assert.ok(start.angleTo(nod)>.10,'Klāvs turns and nods');
  frame(10.14);frame(9.75);assert.ok(nod.angleTo(stage.cap.quaternion)<1e-6,'same gesture after seeking');
  assert.deepEqual(frame(tyres.stamp.from),frame(tyres.length-.01));
  assert.deepEqual(frame(3.49),before);
 }
 const [line]=tyres.speech;
 assert.equal(line.who,'klavs');
 assert.equal(line.text,tyres.sign.text);
 assert.ok(line.end+.15<=tyres.stamp.from,'the line and subtitle finish before the receipt');
 frame(line.t+1.72);assert.ok(face.closed>.8,'lips close for the P in Priekulē');
 frame(line.t+2.35);assert.ok(face.jaw>.2,'the final vowel is animated');
 frame(tyres.stamp.from);assert.equal(face.jaw,0);
 assert.equal(tyres.stamp.to,tyres.sign.from);
 assert.equal(tyres.sign.to,tyres.length);
 assert.equal(tyres.sign.text,'Āšākās riepas Priekulē');
 assert.equal(tyres.view(tyres.sign.from).veil,1);
 const clips=await decode({createBuffer:(_,n)=>{const a=new Float32Array(n);return {getChannelData:()=>a}},decodeAudioData:b=>b},tyres.clips);
 for(const c of [...tyres.cues,...tyres.speech])assert.ok(c.t>=0&&c.t<tyres.length&&clips[c.clip]);
 assert.ok(clips.airGun.getChannelData(0).some(x=>Math.abs(x)>.05));
});

test('Turning away, looking back and passing the bottle never flip a head or a wrist',async()=>{
 const group=()=>new T.Group(),person=async id=>{const actor=await M.bare(id),man=M.figure(actor);return {actor,man,rig:man.rig}};
 const men={gatis:await person('gatis'),tomass:await person('tomass')},stage={men,moves:await M.recordings(),door(){},floor:()=>0,fans:[],legs:group(),mobile:group(),
  beer:{group:group(),cap:group()},loose:group(),fire:{group:group()},shades:[group(),group(),group()]};
 let last;
 for(let frame=0;frame<24*scene.length;frame++){
  const t=frame/24;scene.pose(t,stage);
  const {rig:g}=men.gatis,rotations=[g.skull(),men.tomass.rig.skull(),g.turn('Left'),g.turn('Right')];
  if(last)rotations.forEach((q,i)=>assert.ok(q.angleTo(last[i])<(i<2?.36:.7),'joint '+i+' at '+t.toFixed(2)));
  last=rotations;
 }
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
test('Recordings that never come do not hold the scene for ever',async()=>{
 const o=theatre();o.sound.muted=false;o.sound.ctx={state:'running',currentTime:0,decodeAudioData:()=>new Promise(()=>{})};o.play.clips={x:new Uint8Array(4)};
 await o.film.prepare('proba');o.film.play('proba');for(let i=0;i<300;i++)o.film.step(.02);assert.equal(o.film.time,0);
 for(let i=0;i<150;i++)o.film.step(.02);assert.ok(o.film.time>0);
});
test('Nobody sees a scene in the middle of the game before its shaders are ready',async()=>{
 const o=theatre(),tick=()=>new Promise(ok=>setTimeout(ok,0)),{requestAnimationFrame:frames}=globalThis;let set=null,ready=null,over=null;
 globalThis.requestAnimationFrame=f=>setTimeout(f,0);
 try{
  o.world.rehearse=s=>{assert.equal(s.parent,o.world.debug.scene);set=s;return new Promise(ok=>ready=ok)};
  const done=o.film.act(['proba'],(skipped,shown)=>over=[skipped,shown]);
  for(let i=0;i<200&&!set;i++)await tick();
  assert.ok(o.film.active&&set&&!set.visible);assert.equal(o.film.begun,false,'the loading screen stays');
  for(let i=0;i<5;i++)await tick();assert.equal(set.visible,false);assert.equal(o.world.reel,null);
  ready();await tick();assert.equal(set.visible,true);assert.equal(o.world.reel,o.film);
  o.film.skip();await done;assert.deepEqual(over,[true,1]);for(let i=0;i<5;i++)await tick();
 }finally{globalThis.requestAnimationFrame=frames}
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
