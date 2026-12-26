// Plays the acted scenes of the career in the game itself. A scene (scene02.js) works out everything from the time, this
// file keeps the time, the camera, the colours, the black bars, the words below and the sound, and puts all of it back.
//   film.prepare(name) builds a scene behind the loading screen, false when it cannot be shown on this device
//   film.play(name,{done}) ... step(dt) and paint(...) with every frame ... done(skipped)
// Nothing here knows about money, fuel or the career: game.js holds the car while `active`.
import * as T from 'three';
import {GRADE,sunlight} from './grade.js';
import {receipt} from './stamp.js';
import {decode,schedule} from './mix.js';
import {skyTime} from '../light.js';
import {all} from './scenes.js';

export {all as scenes};
export const FPS=24,WIDE=16/9,SHUTTER=1/48; // the shutter stays open half of a picture
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;

/**
 * `host`: {world, sound, fits, $, save, read, floor(x,z), golf()}.
 * `world.film(reel)` hands over the camera, see world.js.
 */
export function films(host){
 const scenes=host.scenes||all;
 const {world,sound,$}=host,{renderer,scene,camera,post}=world.debug;
 const uniforms={lensGrade:{value:0},lensTime:{value:0},lensStop:{value:0},lensLift:{value:0},lensFocus:{value:new T.Vector4(5,0,1,1)},lensSight:{value:new T.Vector4()},lensDepth:{value:null},lensCut:{value:null},lensMove:{value:new T.Matrix4()},lensShutter:{value:0},lensSun:{value:new T.Vector4()},lensPlate:{value:new T.Vector2(1,1)},lensBend:{value:world.bend}};
 const lens={uniforms,glsl:GRADE};
 const stages=new Map(),gone=[];
 let now=null,stage=null,t=0,done=null,running=false,held=false,cutout=null,stampFor=null,shown='',seen=0,at0=null,cover='',away=false;
 let words=host.read('subtitri')!=='ne';
 let pending=false,waited=0;const PATIENCE=6; // seconds
 // --- the sound
 let buffers=null,wanted=null,stop=null,began=0;
 function load(){
  if(!sound?.ctx||!now||wanted===now)return;
  wanted=now;buffers=null;const mine=now;decode(sound.ctx,now.clips).then(b=>{if(wanted===mine)buffers=b},()=>{if(wanted===mine)buffers={}});
 }
 function silence(){stop?.();stop=null}
 function hear(){ // from the present second
  silence();if(!buffers||!sound.ctx)return;
  const at=sound.ctx.currentTime+.04;stop=schedule(sound.ctx,sound.film(),buffers,now,t,at);began=at-t;
 }
 const heard=()=>stop&&sound.ctx.state==='running'&&!sound.muted?sound.ctx.currentTime-began:null;

 /** Only what is of him and what stands before him, white on black, once for the frozen picture. */
 function cut(){
  const w=Math.round(renderer.domElement.width/2),h=Math.round(renderer.domElement.height/2);
  cutout?.dispose();cutout=new T.WebGLRenderTarget(w,h,{samples:4});
  const layers=camera.layers.mask,back=scene.background,over=scene.overrideMaterial,{autoClear}=renderer,shadows=renderer.shadowMap.autoUpdate,color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
  const black=new T.MeshBasicMaterial({color:0,fog:false}),white=new T.MeshBasicMaterial({color:0xffffff,fog:false,side:T.DoubleSide}),marked=[];
  const mark=(root,n)=>root.traverseVisible(o=>{if(o.isMesh&&![].concat(o.material).some(m=>m.transparent&&!m.userData.cut||m.visible===false)){marked.push([o,o.layers.mask]);o.layers.set(n)}});
  try{
   mark(world.seat().group,29);for(const o of stage.star)mark(o,30);
   scene.background=null;renderer.shadowMap.autoUpdate=false;renderer.setClearColor(0,1);renderer.setRenderTarget(cutout);renderer.autoClear=true;
   camera.layers.set(29);scene.overrideMaterial=black;renderer.render(scene,camera);
   renderer.autoClear=false;camera.layers.set(30);scene.overrideMaterial=white;renderer.render(scene,camera);
  }finally{
   renderer.setRenderTarget(null);renderer.setClearColor(color,alpha);renderer.autoClear=autoClear;renderer.shadowMap.autoUpdate=shadows;scene.background=back;scene.overrideMaterial=over;camera.layers.mask=layers;for(const [o,m] of marked)o.layers.mask=m;
   black.dispose();white.dispose();
  }
  uniforms.lensCut.value=cutout.texture;
 }
 /** The bars, the receipt and the words. */
 function print(v){
  const {clientWidth:W,clientHeight:H}=$('scene'),high=Math.min(H,W/WIDE),wide=Math.min(W,H*WIDE),y=(H-high)/2*v.bars,x=(W-wide)/2*v.bars,css=[y,x].map(n=>n.toFixed(1)).join();
  if(css!==shown){shown=css;const s=$('film').style;s.setProperty('--bar',y.toFixed(1)+'px');s.setProperty('--side',x.toFixed(1)+'px');s.setProperty('--high',high.toFixed(0)+'px')}
  // `rec` is the print of a dashcam, `veil` 0..1 is black, `phone` the frame of a phone held upright round the picture, `title` the name of what follows.
  const m=now.sign,cloth=[v.veil||0,v.phone?1:0,v.rec||'',m&&t>=m.from&&t<m.to?1:0].join();
  if(cloth!==cover){cover=cloth;$('filmVeil').style.opacity=(v.veil||0).toFixed(3);$('filmPhone').hidden=!v.phone;$('filmRec').hidden=!v.rec;$('filmRec').textContent=v.rec||'';$('filmTitle').hidden=!cloth.endsWith('1');if(cloth.endsWith('1'))$('filmTitle').textContent=m.text}
  if(v.phone){const {clock,still,part}=v.phone;$('filmClock').textContent=clock;$('filmPlay').hidden=!still;$('filmPart').style.width=(part*100).toFixed(1)+'%'}
  const s=now.stamp,on=!!s&&t>=s.from&&t<s.to;
  if(on){
   if(stampFor!==now){stampFor=now;$('filmStamp').replaceChildren(receipt(s))}
   // It comes down hard and stays.
   const k=clamp((t-s.from)/.085),q=1-(1-k)**3;$('filmStamp').style.transform=`translate(${(1-q)*7}%,${(1-q)*-9}%) rotate(${-5-(1-q)*7}deg) scale(${(1.55-.55*q).toFixed(3)})`;$('filmStamp').style.opacity=clamp(k*3).toFixed(2);
  }
  $('filmStamp').hidden=!on;
  const line=words?now.speech.find(l=>t>=l.t&&t<l.end+.15)?.text||'':'';if($('filmText').textContent!==line)$('filmText').textContent=line;
  $('filmSkip').classList.toggle('quiet',running&&performance.now()-seen>3200);
  $('filmStart').hidden=running||!locked();
  if(!post.bends)$('scene').style.filter=v.grade>.01?`contrast(${mix(1,1.10,v.grade)}) saturate(${mix(1,.90,v.grade)}) sepia(${mix(0,.09,v.grade)})${on?' grayscale(.8) contrast(1.5)':''}`:'';
 }
 /** The browser lets nobody hear anything before the first key or tap: the scene waits for it. */
 // A gamepad or the start of a touch does not count for it: the sound is there but stands still. It gets a few seconds to begin.
 const locked=()=>!!sound&&!sound.failed&&!sound.muted&&(!sound.ctx||sound.ctx.state!=='running'&&waited<PATIENCE);
 /** Some scenes put the player's own car somewhere, or drive it. It gets its place back. */
 let kept=null;
 const carry=()=>{if(now?.car&&host.put){kept??=host.at();host.put(now.car(t))}};
 function end(skipped){
  if(!now)return;
  if(pending)$('curtain').style.opacity=1; // black until the next one, or until everything is back
  if(kept){host.put(kept);kept=null}
  const tell=done,was=now;silence();done=null;running=false;now=null;wanted=null;buffers=null;
  skyTime.free();world.film(null);uniforms.lensGrade.value=uniforms.lensLift.value=uniforms.lensStop.value=uniforms.lensShutter.value=uniforms.lensSun.value.w=uniforms.lensFocus.value.y=0;cutout?.dispose();cutout=null;uniforms.lensCut.value=uniforms.lensDepth.value=null;
  $('film').hidden=true;$('filmText').textContent='';$('filmStamp').hidden=$('filmPhone').hidden=$('filmRec').hidden=$('filmTitle').hidden=true;$('filmVeil').style.opacity=0;cover='';$('scene').style.filter='';document.body.classList.remove('filming');shown='';
  stage.leave();stages.delete(was.id);if(stage.set.parent)gone.push({stage,at:at0});stage=null;
  tell?.(skipped,was.id);
 }
 const film={lens,FPS,
  get active(){return !!now||pending},get time(){return t},get length(){return now?.length||0},get running(){return running},get hour(){return now?now.hour??10:null},
  /** 0..1, how far the player's foot is on the gas. */
  get rev(){return now?.pedal?.(t)||0},
  get subtitles(){return words},
  set subtitles(on){words=!!on;host.save('subtitri',on?'ja':'ne')},
  /** The scene is built and ready to be shown. */
  ready:name=>stages.has(name),
  /** The scene in the picture is seen from outside the car of the player: it is not drawn when the scene has cars of its own. */
  get outside(){return !!now&&!!now.view(t).eye},
  get away(){return !!now&&away},
  /** Builds it. The caller adds nothing: the figures hang in the world from now on. */
  async prepare(name){
   const s=scenes[name];if(!s||!host.fits)return false;
   let made;
   try{
    stages.get(name)?.dispose();stages.delete(name);
    made=await s.build({golf:host.golf,floor:host.floor,seat:()=>world.seat(),vehicle:host.vehicle,services:world.services,renderer,scene});
    // A workshop runs after the town has warmed up. Compile its actor before starting the sound clock.
    if(s.shop)await renderer.compileAsync(made.set,camera,scene);
    made.name=name;scene.add(made.set);
    // Everything is in its place once, so that its shaders and shadows are ready with the rest of the town.
    // The flight looks down onto the other sets. Show each only on its own turn.
    made.fix(world.seat().group.matrixWorld);made.set.visible=false;stages.set(name,made);return true;
   }catch(e){made?.dispose();console.warn('Aina '+name+' nav pieejama: '+e.message);return false}
  },
  /**
   * Builds the scenes one after the other behind a black picture and plays them, in the middle of the game. `then(skipped,shown)` comes
   * when all are over, also when one could not be built. The game stands still for as long as `active` says.
   */
  async act(names,then){
   if(film.active)return;pending=true;const veil=$('curtain').style;let skipped=false,shown=0;
   try{
    for(const name of names){
     veil.opacity=1;if(!film.ready(name)&&!await film.prepare(name))continue;
     const {set}=stages.get(name);set.visible=true;await Promise.race([Promise.resolve(renderer.compileAsync?.(set,camera,scene)).catch(()=>{}),new Promise(ok=>setTimeout(ok,2500))]);
     shown++;skipped=await new Promise(ok=>{film.play(name,{done:ok});requestAnimationFrame(()=>requestAnimationFrame(()=>{veil.opacity=0}))});
    }
   }finally{pending=false;veil.opacity=0;then?.(skipped,shown)}
  },
  /** Those that will not be shown any more. */
  drop(which){for(const [name,s] of stages)if(s!==stage&&(!which||which===name)){s.dispose();stages.delete(name)}},
  play(name,{done:tell}={}){
   if(!film.ready(name))return false;
   now=scenes[name];stage=stages.get(name);stage.set.visible=true;away=false;t=0;waited=0;done=tell;running=false;seen=performance.now();at0=null;stampFor=null;
   world.film(film);$('film').hidden=false;document.body.classList.add('filming');load();carry();return true;
  },
  skip(){if(now)end(true)},
  /** For the tools: another version of a scene, or a new one, takes the place of what is shown. */
  async swap(scene){
   done=null;const old=stage;if(now)end(true);old?.dispose();film.tidy(Infinity,0);scenes[scene.id]=scene;
   if(!await film.prepare(scene.id))throw Error('Aina '+scene.id+' nav uzbūvēta');return film.play(scene.id);
  },
  /** A key, a button of the gamepad or the button on the screen. */
  press(){
   if(!now)return;const first=(running?t:waited)<.7; // the key that woke it up
   seen=performance.now();
   if(!first)film.skip();
  },
  wake(){seen=performance.now()},
  /** A panel is open: everything waits. */
  hold(on){if(on===held)return;held=on;if(on)silence()},
  /** Tools set the time by hand. */
  seek(to){t=clamp(to,0,now.length);running=true;carry()},
  step(dt){
   if(!now||held)return;
   load();
   if(!running){if(sound?.ctx)waited+=dt;if(locked()||sound?.ctx&&!sound.muted&&sound.ctx.state==='running'&&!buffers)return;running=true;seen=performance.now()}
   t+=dt;
   if(buffers&&sound.ctx.state==='running'){
    if(!stop)hear();
    // The picture follows the sound. After a stall it catches up, and a sound that has run away begins anew.
    const h=heard();if(h!==null){if(h<t-.35)hear();else t=Math.abs(h-t)>.12?Math.max(t,h):t+(h-t)*.2}
   }
   if(t>=now.length)end(false);else carry();
  },
  /**
   * Called by world.js while it draws the driver's view: `seat` {eye: the usual place of the eyes in the car, down: how far he looks down,
   * matrix: of the car, group: the car}, `shape` width by height, `slope` the usual view. Returns the slope of the view to draw.
   */
  paint(cam,{seat,shape,slope}){
   // 24 pictures a second, until the last moments, which must flow into the game.
   const s=t>now.length-1.3?t:Math.floor(t*FPS+.001)/FPS,v=now.view(s),m=seat.group.matrixWorld;
   if(!at0||m.elements.some((e,i)=>Math.abs(e-at0.elements[i])>1e-4)){at0=m.clone();stage.fix(m)}
   now.pose(s,stage,v);skyTime.hold((now.clouds||0)+(film.sky||0)+s*.2); // hardly any drift: the sun stays on the faces
   const k=v.steady,free=1-k;
   away=!!v.away;uniforms.lensShutter.value=0;
   if(v.eye){ // a camera of its own, in the metres of the scene
    const set=stage.set.matrixWorld,place=(c,v)=>{c.position.set(...v.eye).applyMatrix4(set);c.up.set(0,1,0).transformDirection(set);c.lookAt(aim.set(...v.at).applyMatrix4(set));c.up.set(0,1,0);c.rotateZ(v.roll||0)};
    place(cam,v);
    const u=now.view(s-SHUTTER);
    if(u.eye&&!v.still&&Math.hypot(...u.eye.map((c,i)=>c-v.eye[i]))<1.2){ // not across a cut
     place(before,u);before.updateMatrixWorld(true);cam.updateMatrix();moved.copy(before.matrixWorld).invert().multiply(cam.matrix);
     if(before.quaternion.angleTo(cam.quaternion)<.12)uniforms.lensShutter.value=1;
    }
    if(v.shake){cam.rotateX(v.shake[0]);cam.rotateY(v.shake[1])}
   }else{
   cam.position.set(seat.home.x+v.x*free+seat.move.x*k,seat.home.y+v.y*free+seat.move.y*k,seat.home.z+v.z*free+seat.move.z*k).applyMatrix4(seat.matrix);
   cam.quaternion.setFromRotationMatrix(seat.matrix);cam.rotateY(v.left*free);cam.rotateX(-mix(v.down,seat.down,k));cam.rotateZ(v.roll*free);
   }
   const tall=Math.tan(v.fov*Math.PI/360)*Math.max(1,WIDE/shape),halt=now.stamp&&s>=now.stamp.from&&s<now.stamp.to;
   const high=Math.min(1,shape/WIDE);
   uniforms.lensGrade.value=v.grade;uniforms.lensLift.value=v.lift||0;uniforms.lensTime.value=s%60;uniforms.lensFocus.value.set(v.focus,v.open*v.grade,high,Math.min(1,WIDE/shape));
   film.halt=halt;if(!halt)uniforms.lensStop.value=0;
   print(v);return mix(tall,slope,k);
  },
  /** After the camera is set, before the picture is drawn. */
  frozen(){
   if(uniforms.lensGrade.value>0&&!uniforms.lensLift.value&&sun.intensity>1)sunlight(uniforms,camera,sun,SHADED);else uniforms.lensSun.value.w=0; // a scene that lifts the faces plays in the shade
   if(uniforms.lensShutter.value)uniforms.lensMove.value.copy(camera.projectionMatrix).multiply(moved).multiply(back.copy(camera.projectionMatrix).invert());
   if(film.halt&&!uniforms.lensStop.value&&post.bends){cam0();cut();uniforms.lensStop.value=1}},
  /** What stays at the roadside after a scene goes once the player is far away. */
  tidy(x,z){for(let i=gone.length;i--;){const {stage,at}=gone[i];if(!at||Math.hypot(at.elements[12]-x,at.elements[14]-z)>110){stage.dispose();gone.splice(i,1)}}},
  get stage(){return stage},get scene(){return now}
 };
 const SHADED=3.5,sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow),aim=new T.Vector3(),before=new T.PerspectiveCamera(),moved=new T.Matrix4(),back=new T.Matrix4(),cam0=()=>{camera.updateMatrixWorld(true);scene.updateMatrixWorld(true)};
 return film;
}
