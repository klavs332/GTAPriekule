// Plays the acted scenes of the career in the game itself. A scene (scene02.js) works out everything from the time, this
// file keeps the time, the camera, the colours, the black bars, the words below and the sound, and puts all of it back.
//   film.prepare(name) builds a scene behind the loading screen, false when it cannot be shown on this device
//   film.play(name,{done}) ... step(dt) and paint(...) with every frame ... done(skipped)
// Nothing here knows about money, fuel or the career: game.js holds the car while `active`.
import * as T from 'three';
import {LENS} from '../view-fit.js';
import {receipt} from './stamp.js';
import {decode,schedule} from './mix.js';
import {skyTime} from '../light.js';
import * as scene00 from './scene00.js';
import * as scene01 from './scene01.js';
import * as scene02 from './scene02.js';
import * as scene03 from './scene03.js';
import * as scene04 from './scene04.js';
import * as scene05 from './scene05.js';
import {career} from './scenes-career.js';

const all=Object.fromEntries([scene00,scene01,scene02,scene03,scene04,scene05,...career].map(s=>[s.id,s]));
export {all as scenes};
export const FPS=24,WIDE=16/9;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;

/** The colours of 2005: warm light, cool shadows, fine grain, and a lens that is sharp in one place. */
const GRADE=LENS+`
 #define FILM
 uniform float lensGrade,lensTime,lensStop,lensLift;uniform vec4 lensFocus,lensSight;uniform highp sampler2D lensDepth;uniform sampler2D lensCut; // lensFocus: metres, how shallow, height of the picture 0..1, width
 float filmDice(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 float filmFar(vec2 at){return lensSight.x*lensSight.y/(lensSight.y-texture2D(lensDepth,at).r*(lensSight.y-lensSight.x));}
 float filmSoft(float z){return clamp((abs(1./max(z,.12)-1./lensFocus.x)-.055)*.012*lensFocus.y*lensFocus.z,0.,.019);}
 float filmCut(vec2 at,float wide){ // the figure, cut out with blunt scissors
  float m=0.;vec2 h=vec2(textureSize(image,0));h=vec2(h.y/h.x,1.);
  vec2 cell=floor(at/h*34.);at+=(vec2(filmDice(cell),filmDice(cell+7.))-.5)*.010*h;
  for(int i=0;i<14;i++){float a=float(i)*2.39996,r=wide*sqrt((float(i)+.5)/14.);m=max(m,texture2D(lensCut,at+vec2(cos(a),sin(a))*r*h).r);}
  return m;
 }
 vec3 film(vec2 at,vec3 c){
  vec2 whole=vec2(textureSize(image,0));
  if(lensFocus.y>0.){
   float z=filmFar(at),r=filmSoft(z),turn=6.2832*filmDice(gl_FragCoord.xy);
   // Look a little further than the own softness, so that a soft edge reaches over a sharp one.
   float reach=max(r,.0045*min(1.,lensFocus.y));vec3 sum=c;float weight=1.;
   if(reach*whole.y>1.)for(int i=0;i<18;i++){
    float a=turn+float(i)*2.39996,d=sqrt((float(i)+.5)/18.)*reach;vec2 p=at+vec2(cos(a),sin(a))*d*vec2(whole.y/whole.x,1.);
    float zs=filmFar(p),rs=filmSoft(zs),w=zs>z+.08*z?min(rs,r):rs;w=smoothstep(d*.75,d*1.05+.0004,w);
    vec3 s=texture2D(image,p).rgb;w*=1.+2.*smoothstep(.8,1.,max(s.r,max(s.g,s.b)));sum+=s*w;weight+=w;
   }
   c=mix(c,sum/weight,min(1.,lensGrade*4.));
  }
  c=mix(c,pow(max(c,0.),vec3(1./(1.+lensLift))),lensGrade); // more light for faces in the shade
  float l=dot(c,vec3(.3,.59,.11));vec3 g=mix(vec3(l),c,.90);
  g*=mix(vec3(.85,.96,1.03),vec3(1.055,1.01,.92),smoothstep(.08,.70,l));
  // Keep the detail on the lit cheek and in the dark folds of the overalls.
  g=clamp(g,0.,1.);g=mix(g,g*g*(3.-2.*g),.26)+vec3(.016,.022,.024)*(1.-g);
  vec2 q=(at*2.-1.)/lensFocus.wz;g*=1.-.17*smoothstep(.34,1.85,dot(q,q));
  float n=filmDice(floor(gl_FragCoord.xy*(720./whole.y))+floor(lensTime*24.)*vec2(17.3,9.1))-.5;g+=n*(.040-.022*smoothstep(.2,.9,l));
  c=mix(c,g,lensGrade);
  if(lensStop>0.){
   float ink=dot(c,vec3(.3,.59,.11)),in0=filmCut(at,.0045),rim=filmCut(at,.019);
   vec2 dot0=fract(mat2(.707,.707,-.707,.707)*(gl_FragCoord.xy/whole.y*150.))-.5;float print=smoothstep(.0,.16,ink*1.05-dot(dot0,dot0)*1.5+.02);
   vec3 back=mix(vec3(.050,.085,.062),vec3(.60,.47,.20),print*.62+.18*ink);
   vec3 man=clamp((c-.04)*1.32,0.,1.);
   vec3 cut=mix(mix(back,vec3(.90,.87,.77)*(.9+.12*n),step(.5,rim)),man,step(.5,in0));
   c=mix(c,cut,lensStop);
  }
  return clamp(c,0.,1.);
 }`;

/**
 * `host`: {world, sound, fits, $, save, read, floor(x,z), golf()}.
 * `world.film(reel)` hands over the camera, see world.js.
 */
export function films(host){
 const scenes=host.scenes||all;
 const {world,sound,$}=host,{renderer,scene,camera,post}=world.debug;
 const uniforms={lensGrade:{value:0},lensTime:{value:0},lensStop:{value:0},lensLift:{value:0},lensFocus:{value:new T.Vector4(5,0,1,1)},lensSight:{value:new T.Vector4()},lensDepth:{value:null},lensCut:{value:null},lensBend:{value:world.bend}};
 const lens={uniforms,glsl:GRADE};
 const stages=new Map(),gone=[];
 let now=null,stage=null,t=0,done=null,running=false,held=false,cutout=null,stampFor=null,shown='',seen=0,at0=null,cover='',away=false;
 let words=host.read('subtitri')!=='ne';
 let pending=false,waited=0,late=0,settled=0,last=0;const PATIENCE=6,LATE=8; // seconds: for the sound to begin, and for its recordings to come
 const SMOOTH=100,TRIES=8; // the first pictures of a scene are slow: the clock starts after one that took fewer milliseconds, or after so many
 // --- the sound
 let buffers=null,wanted=null,stop=null,began=0;
 // The recordings come while the scene is being built. Asked for only when it begins, they kept the loading screen up for as long again.
 const early=new Map();
 function listen(name){if(sound?.ctx&&!early.has(name))early.set(name,decode(sound.ctx,scenes[name].clips))}
 function load(){
  if(!sound?.ctx||!now||wanted===now)return;
  wanted=now;buffers=null;const mine=now;listen(now.id);early.get(now.id).then(b=>{if(wanted===mine)buffers=b},()=>{if(wanted===mine)buffers={}});
 }
 function silence(){stop?.();stop=null}
 function hear(){ // from the present second
  silence();if(!buffers||!sound.ctx)return;
  const at=sound.ctx.currentTime+.04;stop=schedule(sound.ctx,sound.film(),buffers,now,t,at);began=at-t;
 }
 const heard=()=>stop&&sound.ctx.state==='running'&&!sound.muted?sound.ctx.currentTime-began:null;

 // Black for the car around the player, white for the figure. The town's own shaders bring thirty thousand letters of night and haze along, these a few lines.
 const ink=(level,side)=>new T.ShaderMaterial({uniforms:{level:{value:level}},side,fragmentShader:'uniform float level;void main(){gl_FragColor=vec4(vec3(level),1.);}',vertexShader:`
  #include <common>
  #include <morphtarget_pars_vertex>
  #include <skinning_pars_vertex>
  void main(){
   #include <begin_vertex>
   #include <morphinstance_vertex>
   #include <morphtarget_vertex>
   #include <skinbase_vertex>
   #include <skinning_vertex>
   #include <project_vertex>
  }`}),black=ink(0,T.FrontSide),white=ink(1,T.DoubleSide);
 /** Hands their shaders over while the scene is being built. In the middle of it the picture stood still for them, for seconds with some drivers. */
 function inks(star){
  const twins=[],add=(root,material)=>root.traverse(o=>{if(o.isMesh)twins.push(Object.create(o,{material:{value:material}}))}),target=renderer.getRenderTarget();
  add(world.seat().group,black);for(const o of star)add(o,white);
  cutout??=new T.WebGLRenderTarget(1,1,{samples:4});
  try{renderer.setRenderTarget(cutout);renderer.compile({traverse:f=>twins.forEach(f),traverseVisible(){}},camera,scene)}finally{renderer.setRenderTarget(target)}
 }
 /** Only what is of him and what stands before him, white on black, once for the frozen picture. */
 function cut(){
  cutout??=new T.WebGLRenderTarget(1,1,{samples:4});cutout.setSize(Math.round(renderer.domElement.width/2),Math.round(renderer.domElement.height/2));
  const layers=camera.layers.mask,back=scene.background,over=scene.overrideMaterial,{autoClear}=renderer,shadows=renderer.shadowMap.autoUpdate,color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha(),marked=[];
  const mark=(root,n)=>root.traverseVisible(o=>{if(o.isMesh&&![].concat(o.material).some(m=>m.transparent&&!m.userData.cut||m.visible===false)){marked.push([o,o.layers.mask]);o.layers.set(n)}});
  try{
   // three.js draws the next shadows under as many lamps as the last picture had. Without any it would build all their shaders once more.
   scene.traverseVisible(o=>{if(o.isLight){marked.push([o,o.layers.mask]);o.layers.enable(29);o.layers.enable(30)}});
   mark(world.seat().group,29);for(const o of stage.star)mark(o,30);
   scene.background=null;renderer.shadowMap.autoUpdate=false;renderer.setClearColor(0,1);renderer.setRenderTarget(cutout);renderer.autoClear=true;
   camera.layers.set(29);scene.overrideMaterial=black;renderer.render(scene,camera);
   renderer.autoClear=false;camera.layers.set(30);scene.overrideMaterial=white;renderer.render(scene,camera);
  }finally{
   renderer.setRenderTarget(null);renderer.setClearColor(color,alpha);renderer.autoClear=autoClear;renderer.shadowMap.autoUpdate=shadows;scene.background=back;scene.overrideMaterial=over;camera.layers.mask=layers;for(const [o,m] of marked)o.layers.mask=m;
  }
  uniforms.lensCut.value=cutout.texture;
 }
 /** The bars, the receipt and the words. */
 function print(v){
  const {clientWidth:W,clientHeight:H}=$('scene'),high=Math.min(H,W/WIDE),wide=Math.min(W,H*WIDE),y=(H-high)/2*v.bars,x=(W-wide)/2*v.bars,css=[y,x].map(n=>n.toFixed(1)).join();
  if(css!==shown){shown=css;const s=$('film').style;s.setProperty('--bar',y.toFixed(1)+'px');s.setProperty('--side',x.toFixed(1)+'px');s.setProperty('--high',high.toFixed(0)+'px')}
  // `rec` is the print of a dashcam, `veil` 0..1 is black, `phone` the frame of a phone held upright round the picture, `title` the name of what follows.
  const m=now.sign,cloth=[v.veil||0,v.rec||'',!!v.cracked,m&&t>=m.from&&t<m.to?1:0].join();
  if(cloth!==cover){cover=cloth;$('filmVeil').style.opacity=(v.veil||0).toFixed(3);$('filmRec').hidden=!v.rec;$('filmRec').classList.toggle('cracked',!!v.cracked);$('filmRec').textContent=v.rec||'';$('filmTitle').hidden=!cloth.endsWith('1');if(cloth.endsWith('1'))$('filmTitle').textContent=m.text}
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
  const tell=done,was=now;silence();early.delete(was.id);done=null;running=false;now=null;wanted=null;buffers=null;
  skyTime.free();world.film(null);uniforms.lensGrade.value=uniforms.lensLift.value=uniforms.lensStop.value=uniforms.lensFocus.value.y=0;cutout?.dispose();cutout=null;uniforms.lensCut.value=uniforms.lensDepth.value=null;
  $('film').hidden=true;$('filmText').textContent='';$('filmStamp').hidden=$('filmRec').hidden=$('filmTitle').hidden=true;$('filmVeil').style.opacity=0;cover='';$('scene').style.filter='';document.body.classList.remove('filming');shown='';
  stage.leave();stages.delete(was.id);if(stage.set.parent)gone.push({stage,at:at0});stage=null;
  tell?.(skipped,was.id);
 }
 const film={lens,FPS,
  get active(){return !!now||pending},get time(){return t},get length(){return now?.length||0},get running(){return running},get hour(){return now?now.hour??10:null},
  /** The picture moves, or it waits for the first tap. */
  get begun(){return !!now&&(running||locked())},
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
   let made;listen(name);
   try{
    stages.get(name)?.dispose();stages.delete(name);
    made=await s.build({golf:host.golf,floor:host.floor,seat:()=>world.seat(),vehicle:host.vehicle,services:world.services,renderer,scene});
    made.name=name;scene.add(made.set);
    // Everything is in its place once, so that its shaders and shadows are ready with the rest of the town.
    // The flight looks down onto the other sets. Show each only on its own turn.
    made.fix(world.seat().group.matrixWorld);made.set.visible=false;
    if(s.stamp&&post.bends)inks(made.star);
    // A workshop runs after the town has warmed up. Its actor is ready before the sound clock starts.
    if(s.shop)await world.rehearse?.(made.set);
    stages.set(name,made);return true;
   }catch(e){made?.dispose();early.delete(name);console.warn('Aina '+name+' nav pieejama: '+e.message);return false}
  },
  /**
   * Builds the scenes one after the other behind a black picture and plays them, in the middle of the game. `then(skipped,shown)` comes
   * when all are over, also when one could not be built. The game stands still for as long as `active` says.
   */
  async act(names,then){
   if(film.active)return;pending=true;const veil=$('curtain').style,cover=host.cover;let skipped=false,shown=0;
   try{
    for(const name of names){
     veil.opacity=1;
     // The building holds the page up: first the loading screen has to be seen.
     if(cover){cover.wait('Sagatavo ainu…',()=>film.begun);await new Promise(ok=>setTimeout(ok,40))}
     if(!film.ready(name)&&!await film.prepare(name))continue;
     await world.rehearse?.(stages.get(name).set); // hidden until then, or the next frame would stop for its shaders
     shown++;skipped=await new Promise(ok=>{film.play(name,{done:ok});requestAnimationFrame(()=>requestAnimationFrame(()=>{veil.opacity=0}))});
    }
   }finally{pending=false;veil.opacity=0;cover?.hide();then?.(skipped,shown)}
  },
  /** Those that will not be shown any more. */
  drop(which){for(const [name,s] of stages)if(s!==stage&&(!which||which===name)){s.dispose();stages.delete(name);early.delete(name)}},
  play(name,{done:tell}={}){
   if(!film.ready(name))return false;
   now=scenes[name];stage=stages.get(name);stage.set.visible=true;away=false;t=0;waited=late=settled=0;done=tell;running=false;seen=performance.now();at0=null;stampFor=null;
   world.film(film);$('film').hidden=false;document.body.classList.add('filming');load();carry();return true;
  },
  skip(){if(now)end(true)},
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
   if(!running){if(sound?.ctx)waited+=dt;if(locked())return;if(sound?.ctx&&!sound.muted&&sound.ctx.state==='running'&&!buffers&&(late+=dt)<LATE)return;
    // They stay behind the loading screen, or the sound would run away from them.
    if(host.cover?.on){const now=performance.now(),quick=now-last<SMOOTH;last=now;if(++settled<3||!quick&&settled<TRIES)return}
    running=true;seen=performance.now()}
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
   away=!!v.away;
   if(v.eye){ // a camera of its own, in the metres of the scene
    const set=stage.set.matrixWorld;cam.position.set(...v.eye).applyMatrix4(set);cam.up.set(0,1,0).transformDirection(set);cam.lookAt(aim.set(...v.at).applyMatrix4(set));cam.up.set(0,1,0);cam.rotateZ(v.roll||0);if(v.shake){cam.rotateX(v.shake[0]);cam.rotateY(v.shake[1])}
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
  frozen(){if(film.halt&&!uniforms.lensStop.value&&post.bends){cam0();cut();uniforms.lensStop.value=1}},
  /** What stays at the roadside after a scene goes once the player is far away. */
  tidy(x,z){for(let i=gone.length;i--;){const {stage,at}=gone[i];if(!at||Math.hypot(at.elements[12]-x,at.elements[14]-z)>110){stage.dispose();gone.splice(i,1)}}},
  get stage(){return stage},get scene(){return now}
 };
 const aim=new T.Vector3(),cam0=()=>{camera.updateMatrixWorld(true);scene.updateMatrixWorld(true)};
 return film;
}
