// How people stand, walk, look, speak and feel: the acting of every scene, so that a new one only says what happens.
//   const man=body({path,lands}),eyes=glances([[0,[0,1.6,3]],[2,[1,1,1]]]),arms=hands({right:[[1,1.5,'rādīt']]}),mien=acting({feelings:[[0,'miers'],[2,'dusmas']],who,mouth});
//   const g=eyes(t);rig.pose({...man(t,{gaze:g,nod:mien.nod(t)}),...arms(t),floor});actor.look(...g.look(rig));actor.face(mien(t,{gaze:g}));
// or all of it at once: talk({...})(t,{rig,actor,floor}). Everything is worked out from the time alone, so seeking backwards gives the same picture.
import * as T from 'three';
import {clamp,drift,during,ease,footwork,keyed,mix,rise,turned} from './puppet.js';

const PI=Math.PI,v=(x,y,z)=>new T.Vector3(x,y,z);
/** Always the same number 0..1 for the same `i`. */
const dice=(i,seed=0)=>{const x=Math.sin(i*127.1+seed*311.7+.5)*43758.5453;return x-Math.floor(x)};
/** Starts and stops more softly than ease(), as a head does. */
const soft=u=>{u=clamp(u);return u*u*u*(u*(6*u-15)+10)};
const half=a=>Math.atan2(Math.sin(a),Math.cos(a));

// --- the face ---------------------------------------------------------------------------------------------
// smileLeft, cheek, frown, eyeWide, browLeft, chin and lipIn are only seen when the actor has them, so no feeling leans on them alone.
const FEELINGS={
 miers:{press:.06,squint:.06},
 smaids:{smile:.84,cheek:.50,squint:.30,browUp:.10,smileLeft:.10},
 smejas:{smile:.95,cheek:.85,squint:.58,jaw:.30,wide:.30,browUp:.16,browInner:.10},
 dusmas:{browDown:.92,squint:.50,press:.46,sneer:.30,frown:.28,chin:.18},
 bailes:{browUp:.72,browInner:.80,eyeWide:.80,wide:.28,jaw:.16,frown:.15},
 skumjas:{browInner:.88,frown:.55,press:.16,squint:.14,chin:.28,browUp:.08},
 'šaubas':{browLeft:.80,browUp:.22,browDown:.24,squint:.22,press:.26,frown:.34,chin:.45},
 'pārsteigums':{browUp:.95,eyeWide:.75,jaw:.26,round:.10},
 riebums:{sneer:.85,browDown:.50,squint:.46,frown:.42,chin:.30,press:.10},
 'viltība':{smile:.52,smileLeft:.40,browRight:.45,browDown:.14,squint:.36,cheek:.20,sneer:.05},
 lepnums:{smile:.24,press:.22,chin:.36,browUp:.20,squint:.20},
 'sāpes':{browDown:.62,browInner:.72,squint:.85,wide:.55,sneer:.45,jaw:.12,cheek:.45,frown:.25},
 'garlaicība':{blink:.24,browUp:.10,frown:.22,press:.08,chin:.10},
};
const plain=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''),named=Object.fromEntries(Object.entries(FEELINGS).map(([k,w])=>[plain(k),w]));
/** Weights for actor.face(), undefined for a name that is no feeling. */
export const feeling=name=>{const w=FEELINGS[name]||named[plain(name)];return w&&{...w}};
/** How soon it is on the face, how fast it comes: a fright is quicker than a grief. */
const SPEED={bailes:.55,'pārsteigums':.5,'sāpes':.6,smejas:.8,skumjas:1.7,'garlaicība':1.8,smaids:1.15,'viltība':1.2};
const EYES=new Set(['squint','eyeWide','blink']),BROWS=new Set(['browUp','browDown','browInner','browLeft','browRight']);
/** Small twitches that nobody decides on. */
const TWITCHES=[{browUp:.20},{squint:.24},{press:.28},{smileLeft:.16,smile:.05},{browDown:.18},{sneer:.13},{browInner:.22},{lipIn:.3,press:.12}];
/** Closed in .07 s, open again in twice the time. */
const lid=t=>during(t,0,.07,.095,.235);

/**
 * The face of one man through a scene. feelings [[from,name|weights,strength]]; mouth and who as from mouths() of voice.js; blinks: the seconds of
 * his blinks, without them he blinks by himself. `own`: t => weights that a scene has worked out itself, on top of the feelings. `stare` [[from,to]] holds the lids open. `jaw`: the widest he opens for a word.
 * `cuts`: seconds of cuts, a feeling that begins with one is there at once.
 * Returns (t,{gaze}) => weights, with .nod(t) and .beat(t): how he stresses his words with the head and with a hand, and .talks(t) 0..1.
 */
export function acting({feelings=[[0,'miers']],own:base,blinks,seed=0,mouth,who,stare=[],jaw=.48,micro=1,until=90,cuts=[]}={}){
 const keys=feelings.map(([t,name,strength=1])=>{
  const w=typeof name==='string'?feeling(name):name;if(!w)throw Error('Nezināma izjūta: '+name);
  return {t,w,strength,cut:cuts.some(c=>Math.abs(c-t)<.02),pace:SPEED[name]||1,hard:plain(name)==='dusmas'&&strength>.7};
 }),names=[...new Set(keys.flatMap(k=>Object.keys(k.w)))],group=names.map(n=>EYES.has(n)?0:BROWS.has(n)?1:2);
 const DELAY=[-.04,0,.15],TAKES=[.24,.32,.46];
 let track=null;
 /** What can be heard of the words, read off the mouth once: how loud, whether he speaks, and the stressed moments. */
 function listen(){
  if(track)return track;const step=.04,n=mouth?Math.ceil(until/step):0,open=new Float32Array(n),loud=new Float32Array(n),talk=new Float32Array(n),beats=[];
  for(let i=0;i<n;i++){const m=mouth(who,i*step);open[i]=m?(m.jaw||0)+.35*(m.round||0)+.2*(m.wide||0):0;talk[i]=m&&(m.jaw||0)+(m.round||0)+(m.closed||0)+(m.wide||0)+(m.bite||0)>.04?1:0}
  const blur=(from,to,r)=>{for(let i=0;i<n;i++){let s=0;for(let j=-r;j<=r;j++)s+=(from[i+j]||0)*(1-Math.abs(j)/(r+1));to[i]=s/(r+1)}};
  blur(open,loud,2);const wide=new Float32Array(n);blur(talk,wide,4);
  for(let i=2,last=-9,first=true;i<n-2;i++){
   if(!wide[i])first=true;
   if(loud[i]>.14&&loud[i]>=loud[i-1]&&loud[i]>loud[i+1]&&(i*step-last>(first?0:.42))){
    // Take the strongest sound within reach, not the first.
    let best=i;for(let j=i;j<Math.min(n,i+7);j++)if(loud[j]>loud[best])best=j;
    beats.push([best*step,clamp(loud[best]/.42,.35,1)]);last=best*step;first=false;i=best+3;
   }
  }
  return track={step,loud,talk:wide,beats};
 }
 const read=(a,t)=>{const x=t/listen().step,i=Math.floor(x);return i<0||i+1>=a.length?0:mix(a[i],a[i+1],x-i)};
 const talks=t=>mouth?clamp(read(listen().talk,t)*1.6):0;
 /** 0..1 at a stressed syllable. The body is a little ahead of the voice. */
 const beat=t=>{if(!mouth)return 0;let k=0;for(const [at,strong] of listen().beats)if(Math.abs(at-t)<.6)k=Math.max(k,strong*during(t,at-.20,at-.03,at+.04,at+.36));return k};
 const ends=[];let asked=false;
 const phrases=()=>{if(!asked&&mouth){asked=true;const {talk,step}=listen();for(let i=1;i<talk.length;i++)if(talk[i-1]&&!talk[i])ends.push(i*step-.12)}return ends};
 const lids=t=>{
  let k=0;if(blinks)for(const b of blinks)k=Math.max(k,lid(t-b));
  else{
   const every=3.1,i=Math.floor(t/every);
   for(let j=i-1;j<=i;j++){const at=(j+.1+.8*dice(j,seed))*every,deep=.86+.14*dice(j,seed+3);k=Math.max(k,deep*lid(t-at));if(dice(j,seed+5)<.16)k=Math.max(k,.9*lid(t-at-.33))}
   for(const e of phrases())k=Math.max(k,.95*lid(t-e));
  }
  return k;
 };
 function weights(t,{gaze}={}){
  const w={jaw:0},said=mouth?.(who,t),e=talks(t),beatNow=beat(t);
  let hard=0;
  for(let n=0;n<names.length;n++){
   const name=names[n],g=group[n];let x=0,from=0;
   // Begin with the last feeling that has fully arrived.
   for(let i=keys.length-1;i>0;i--)if(t>=keys[i].t+(keys[i].cut?0:DELAY[g]+TAKES[g]*keys[i].pace)){from=i;break}
   for(let i=from;i<keys.length;i++){
    const {t:at,w:to,strength,pace,cut}=keys[i],begins=at+DELAY[g],takes=TAKES[g]*pace;if(i&&t<(cut?at:begins))break;
    // It comes a little stronger than it stays.
    const since=t-begins-takes,fresh=i&&!cut?1+.12*during(since,-takes*.5,0,.1,1.4):1;
    x=mix(x,(to[name]||0)*strength*fresh,i&&!cut?ease((t-begins)/takes):1);
   }
   w[name]=x;
  }
  if(base){const more=base(t);for(const n in more)w[n]=(w[n]||0)+more[n]}
  for(const k of keys)if(k.hard&&t>=k.t)hard=rise(t,k.t,k.t+.3);else if(t>=k.t)hard*=1-rise(t,k.t,k.t+.3);
  for(const [a,b] of stare)hard=Math.max(hard,during(t,a,a+.2,b-.1,b));
  // Nothing on a living face stands still.
  const alive=micro*(1-.6*hard);
  for(const name in w)if(name!=='jaw'&&name!=='blink')w[name]*=1+.09*alive*drift(t*.55,seed+name.length*1.7+name.charCodeAt(0));
  if(alive>0){
   const every=2.3,i=Math.floor(t/every);
   for(let j=i-1;j<=i;j++){const at=(j+.75*dice(j,seed+11))*every,k=alive*(.55+.45*dice(j,seed+13))*during(t,at,at+.13,at+.30,at+.85)*(1-.7*e);
    if(k>0)for(const [name,x] of Object.entries(TWITCHES[Math.floor(dice(j,seed+17)*TWITCHES.length)]))w[name]=(w[name]||0)+x*k}
   w.sneer=(w.sneer||0)+.03*alive*breathing(t,seed);
  }
  // The words lie over the feeling: the lips need room for them, the eyes and the corners of the mouth go on telling it.
  if(said){
   const round=said.round||0,shut=said.closed||0,own=1-.75*e;
   for(const n of ['press','lipIn','puff','chin'])if(w[n])w[n]*=1-.85*e;
   if(w.frown)w.frown*=1-.45*e;if(w.sneer)w.sneer*=1-.35*e;
   for(const n of ['smile','smileLeft','smileRight'])if(w[n])w[n]*=(1-.28*e)*(1-.6*round);
   w.wide=(w.wide||0)*own*(1-round)+(said.wide||0)*(1-.4*Math.min(1,w.smile||0));w.round=(w.round||0)*own+round;
   w.closed=shut;w.bite=said.bite||0;w.tongue=said.tongue||0;
   // Wider than `jaw` the teeth show too much.
   const down=w.jaw*own*(1-shut)+(said.jaw||0)*(1+.12*beatNow);w.jaw=jaw*(1-Math.exp(-down/jaw));
  }
  // A stressed word lifts the brows of a calm man and knits those of an angry one.
  if(beatNow){const cross=clamp((w.browDown||0)*1.6);w.browUp=(w.browUp||0)+.22*beatNow*(1-cross);w.browDown=(w.browDown||0)+.14*beatNow*cross;w.squint=(w.squint||0)+.08*beatNow*cross}
  let shut=lids(t)*(blinks?1:1-hard);
  // The lids go along when the eyes jump far.
  if(gaze&&!blinks)shut=Math.max(shut,gaze.leap*lid(gaze.since)*(1-hard));
  w.blink=Math.max(w.blink||0,shut);
  for(const n in w)w[n]=clamp(w[n]);
  return w;
 }
 weights.nod=t=>.045*beat(t)-.012*talks(t);weights.beat=beat;weights.talks=talks;return weights;
}

// --- the eyes and the head ----------------------------------------------------------------------------------
/**
 * What he looks at: [[from,place,{head}]], place [x,y,z], a vector or (t,ctx) => place. The eyes jump there and stand, the head comes after them and only
 * as far as it must, and while it turns the eyes turn back. `head` 0..1: how much of the way it goes.
 * (t,ctx) => {head(from,yaw): [turn,pitch] for the body to turn the head by, look(rig): [left,up,distance] for actor.look() once the body stands,
 *  chest: the same as head but later and for the chest, leap, since: how far and how long ago the eyes jumped}
 */
export function glances(list,{seed=0,head=1,restless=1,cuts=[]}={}){
 const EYE=.055,cut=list.map(([t])=>cuts.some(c=>Math.abs(c-t)<.02));
 // Behind his back there is no nearer side: the head goes back to the middle.
 const reach=(a,most)=>{const b=Math.abs(a);return Math.sign(a)*Math.min(b,most)*(1-ease((b-2.1)/(PI-2.1)))};
 const share=(a,free)=>a*Math.abs(a)/(Math.abs(a)+free);
 return (t,ctx)=>{
  let last=list.length-1;while(last&&t<list[last][0])last--;
  const known={},place=i=>known[i]||=(p=>{p=typeof p==='function'?p(t,ctx):p;return p.isVector3?p:v(...p)})(list[i][1]);
  /** Folds the jumps still under way into one value, each begun from wherever the one before it had come. */
  const fold=(late,takes,of)=>{
   let i=last;while(i>0&&!cut[i]&&t<list[i][0]+late+takes)i--;const x=of(i).slice();
   for(i++;i<=last;i++){const k=soft((t-list[i][0]-late)/takes);if(k<=0)continue;const to=of(i);for(let j=0;j<x.length;j++)x[j]=mix(x[j],to[j],k)}
   return x;
  };
  const turnTo=(from,yaw,free)=>i=>{const p=place(i),dx=p.x-from.x,dz=p.z-from.z,k=(list[i][2]?.head??1)*head;
   return [share(reach(half(Math.atan2(dx,dz)-yaw),1.3),free)*k,share(clamp(-Math.atan2(p.y-from.y,Math.hypot(dx,dz)),-.6,.8),.12)*.92*k]};
  const g={leap:0,since:cut[last]?9:t-list[last][0],
   head(from,yaw){
    // How far the last jump is decides how long the head needs for it.
    const of=turnTo(from,yaw,.10);let far=0;if(last){const a=of(last),b=of(last-1);far=Math.hypot(a[0]-b[0],a[1]-b[1])}
    g.leap=ease((far-.22)/.25);return fold(.05,.28+.30*Math.min(1,far),of);
   },
   chest(from,yaw){return fold(.16,.75,turnTo(from,yaw,.45))},
   look(rig,most=.56){
    const of=i=>{const p=place(i),[a,b]=rig.towards(p);return [clamp(a,-most,most),clamp(b,-.38,.36),clamp(rig.eyes().distanceTo(p),.35,60)]},x=fold(0,EYE,of);
    // Between the jumps they hop about on the thing itself: at a face from one eye to the other.
    const every=.62,slot=Math.floor(t/every),begun=j=>(j+.7*dice(j,seed+21))*every,now=t>=begun(slot)?slot:slot-1,k=soft((t-begun(now))/.04);
    const hop=(j,s)=>(dice(j,seed+s)-.5)*2,size=restless*Math.min(.021,.017/Math.sqrt(x[2])+.004);
    x[0]+=size*mix(hop(now-1,23),hop(now,23),k)+.0015*drift(t*2,seed);x[1]+=.6*size*mix(hop(now-1,29),hop(now,29),k);return x;
   }};
  return g;
 };
}

// --- the body ------------------------------------------------------------------------------------------------
/** 0 empty .. 1 full. In a little quicker than out. */
const breathing=(t,seed=0,rate=.27)=>{let u=t*rate+seed*.37;u-=Math.floor(u);return u<.42?ease(u/.42):1-ease((u-.42)/.52)};
/** Which leg carries him while he stands, -1 the right .. 1 the left. He changes it now and then. */
function leaning(t,seed){
 const every=4.6,i=Math.floor(t/every),of=j=>((j&1)*2-1)*(.45+.55*dice(j,seed+31)),at=(i+.55*dice(i,seed+37))*every;
 return mix(of(i-1),of(i),soft((t-at)/1.5));
}
const numbers=(f,n)=>typeof f==='function'?t=>{const x=f(t);return typeof x==='number'?[x]:x}:()=>f;
/**
 * A man on his feet. path: t => [x,z,yaw,half the stance,how far the left foot is ahead] or one such place; facing: t => yaw, when it is not in the path;
 * lands: when his soles come down, left and right in turn; lean: t => [forward,turned,to his right] or [..]; low: t => metres (hips 1 m high) he goes down;
 * fold: how much of the lean the hips take, more when he bends down; tilt: t => [turned,down,to his right], what the head does on top; energy 0 still .. 1 .. 1.6 upset,
 * a number or t => number; run: 1 bends the arms of one who runs. Returns (t,{gaze,nod}) => {chest,hips,head,at,drop,feet,breath,gait,left,right} for rig.pose().
 */
export function body({path=[0,0,0],facing,lands=[-2,-1],lean=[0,0,0],low=0,fold=.36,tilt,seed=0,energy=1,run=0}={}){
 const way=typeof path==='function'?path:()=>path,face=facing===undefined?null:numbers(facing),bend=numbers(typeof lean==='number'?[lean]:lean),sink=typeof low==='function'?low:()=>low,share=typeof fold==='function'?fold:()=>fold,vigour=typeof energy==='function'?energy:()=>energy,rate=.25+.07*(typeof energy==='number'?energy:1);
 const heading=t=>face?face(t)[0]??face(t):way(t)[2]||0,ground=t=>{const p=way(t);return [p[0],p[1],heading(t),p[3]??.105,p[4]??.03]},feet=footwork(ground,lands);
 /** Half turns of the legs, whole when the left sole lands. In a long wait they stand and only the last step counts. */
 const phase=t=>{let i=0;while(i<lands.length-2&&t>=lands[i+1])i++;const a=lands[i],b=lands[i+1],takes=Math.min(b-a,.62);return (i+clamp((t-b+takes)/takes))/2};
 const speed=t=>{const a=way(t-.07),b=way(t+.07);return [(b[0]-a[0])/.14,(b[1]-a[1])/.14]};
 const pose=(t,{gaze,nod=0}={})=>{
  const [x,z]=way(t),yaw=heading(t),sy=Math.sin(yaw),cy=Math.cos(yaw),[fwd=0,twist=0,side=0]=bend(t),V=speed(t),fast=Math.hypot(...V),pace=clamp(fast/1.25,0,1.25),still=1-clamp(fast/.35);
  const ahead=u=>{const w=speed(u);return w[0]*sy+w[1]*cy};
  // He falls into the first step before he takes it, leans back to stop, and comes to rest a moment after.
  const was=ahead(t-.22),rush=clamp(ahead(t+.14)-was,-1.4,1.4),rest=clamp(ahead(t-.34)-ahead(t-.68),-1.4,1.4),push=clamp(ahead(t-.06)-ahead(t-.30),-1.4,1.4);
  const force=vigour(t),p=2*PI*phase(t),c=Math.cos(p),s=Math.sin(p),air=breathing(t,seed,rate),leg=still*leaning(t,seed)*clamp(force*1.3),away=still*Math.min(1.3,.15+.85*force);
  const bent=fwd+.05*rush-.022*rest+.02*pace+away*.010*drift(t*.5,seed+1)-.012*air;
  // The hip over the carrying leg stands out and higher, the shoulders tip the other way.
  const shift=.022*leg+pace*.020*Math.sin(p-.25)+away*.005*drift(t*.8,seed+2),roll=side+.034*leg+pace*.050*s;
  const hips=turned(heading(t-.05)+.35*twist-.10*pace*c+.05*leg,share(t)*bent,roll);
  const e=gaze?v(x+sy*(.10+.5*fwd),1.60-.22*fwd*fwd-sink(t),z+cy*(.10+.5*fwd)):null,[follow]=gaze?gaze.chest(e,yaw):[0];
  const chest=turned(yaw+twist+.22*follow+.105*pace*Math.cos(p-.12)+away*.018*drift(t*.45,seed+3),bent,side*1.15-.035*leg-pace*.020*s);
  // The head stays level and calm over all of it.
  const [turn,pitch]=gaze?gaze.head(e,yaw):[twist*.8,fwd*.25],[sideways=0,down=0,cocked=0]=tilt?tilt(t):[];
  const head=turned(yaw+turn+sideways+away*.012*drift(t*.7,seed+4),pitch+nod+down+.010*pace*Math.cos(2*p)+away*.012*drift(t*.6,seed+5),.35*side+.02*leg+away*.028*drift(t*.38,seed+6)+.05*turn*still+cocked);
  return {chest,hips,head,at:{x:x+cy*shift-sy*.20*fwd,z:z-sy*shift-cy*.20*fwd},drop:sink(t)+.010+.034*pace+.016*pace*Math.cos(2*p-.35)+.004*Math.abs(leg),feet:[feet(1,t),feet(-1,t)],knees:.16+.06*still,breath:air*(.6+.5*force),
   gait:{phase:p,pace,push,t,seed,run:run*clamp((fast-1.2)/1)},left:free,right:free};
 };
 pose.feet=feet;pose.phase=phase;return pose;
}

// --- the hands -------------------------------------------------------------------------------------------------
/** The curl of a hand at rest: the little finger folds most. */
const LOOSE=[.28,[.30,.36,.26],[.40,.42,.30],[.48,.46,.32],[.54,.48,.34]],OPEN=[.02,[.02,.10,.06],[.06,.14,.08],[.12,.18,.10],[.20,.24,.14]],FIST=[.95,.98,1,1,1];
/** An arm that hangs and swings: from the shoulder, the elbow a little behind it and the wrist behind the elbow. */
function swinging(t,side,o){
 const {phase=0,pace=0,push=0,seed=0,run=0}=o.gait||{},s=side==='Left'?1:-1,at=late=>-s*Math.cos(phase-late),a=at(.10),b=at(.45),c=at(.85),idle=1-clamp(pace*2);
 const up=.03+pace*(.30*a+.02)+run*(.18*a-.18)-.10*push+idle*.018*drift(t*.55,seed+s),bow=.24+pace*(.10+.15*(b+.6))+1.15*run+.05*push+idle*.02*drift(t*.4,seed+s+7),low=up+bow,wrist=low+.05+pace*.16*c;
 return {on:'arm',at:[.135-.015*pace*Math.max(0,a),-.5*Math.cos(up)-.5*Math.cos(low),.5*Math.sin(up)+.5*Math.sin(low)],pole:[.18,-.35,-1],f:[-.10,-Math.cos(wrist),Math.sin(wrist)],palm:[-.93,-.05,-.36],curl:LOOSE,life:1};
}
/** Free arms: they hang while he stands and swing while he walks. */
export const free=(side,o,resolve)=>resolve(side,swinging(o.gait?.t||0,side,o),o);
/**
 * Poses that are ready to use, in the metres of the body (see resolve() in puppet.js): at, f and palm are [out,up,ahead], the same for both hands.
 * A pose may be (t,side,o) => pose.
 */
export const GESTURES={
 'brīvi':swinging,
 'rādīt':{on:'chest',at:[-.02,-.06,.50],pole:[.5,-.6,-.1],f:[-.10,.04,1],palm:[-.62,-.78,0],curl:[[.5,.5,.4],[.0,.03,.02],[.80,.85,.6],[.88,.9,.65],[.92,.92,.7]],thumb:.5,beats:.5},
 'plaukstas uz augšu':{on:'chest',at:[.27,-.27,.27],pole:[.45,-.75,-.25],f:[.42,.10,.9],palm:[.12,.98,-.12],curl:OPEN,spread:.4,shrug:.26,beats:1},
 'runā':t=>({on:'chest',at:[.06+.012*drift(t*.9,3),-.325+.014*drift(t*.8,5),.30+.012*drift(t*.7,7)],pole:[.45,-.8,-.2],f:[-.22,.20,.95],palm:[-.62,.72,.12],curl:[.12,[.10,.20,.12],[.16,.26,.16],[.24,.30,.18],[.32,.34,.2]],spread:.25,beats:1.3}),
 'rokas sānos':{on:'hips',at:[.215,.085,.035],pole:[.9,-.55,-.35],f:[-.55,-.42,.72],palm:[-.62,-.40,-.62],curl:[.1,.28,.32,.36,.40],spread:.2},
 'rokas kabatās':{on:'hips',at:[.185,-.045,.045],pole:[.42,-.5,-.75],f:[-.38,-.92,.10],palm:[-.90,.38,-.1],curl:[.1,.2,.22,.25,.3],spread:-.8,thumb:-.3},
 'roka kabatā':{on:'hips',at:[.200,-.030,.012],pole:[.55,-.45,-.70],f:[-.10,-.98,-.02],palm:[-.99,.10,.0],curl:[.15,.25,.28,.3,.3],spread:-.8,thumb:-.5}, // one, for slim jeans
 'sakrustotas rokas':(t,side)=>side==='Left'?{on:'chest',at:[-.115,-.235,.255],pole:[.42,-.62,.12],f:[-.93,.22,-.28],palm:[-.22,-.10,-.97],curl:[.1,.35,.38,.42,.46]}:{on:'chest',at:[-.085,-.285,.215],pole:[.42,-.66,.10],f:[-.90,.26,-.18],palm:[-.15,-.25,-.95],curl:[.2,.3,.34,.38,.42]},
 'mājiens':t=>{const a=Math.sin(t*8.6),b=Math.sin(t*8.6-.7);return {on:'chest',at:[.29+.055*a,.10,.23],pole:[.62,-.6,.05],f:[.10+.38*b,1,.10],palm:[-.10,-.08,1],curl:[.05,.05,.07,.10,.14],spread:.7}},
 'pirksts gaisā':{on:'chest',at:[.10,-.09,.31],pole:[.5,-.72,-.1],f:[-.08,.98,.18],palm:[-.55,-.10,.83],curl:[[.6,.7,.6],[.0,.04,.02],[.88,.95,.8],[.92,.98,.8],[.95,1,.8]],thumb:.7,beats:1.2},
 'dūre':{on:'chest',at:[.02,-.20,.34],pole:[.45,-.75,-.15],f:[-.15,.45,.88],palm:[-.93,.10,-.25],curl:FIST,thumb:.9,beats:1},
 'sakostas dūres':(t,side,o)=>({...swinging(t,side,o),curl:FIST,thumb:.9}),
 'roka pie zoda':{on:'head',at:[.045,-.215,.060],pole:[.30,-.85,.25],f:[-.50,.80,.28],palm:[-.62,-.10,-.76],curl:[.15,[.35,.45,.3],[.75,.8,.6],[.85,.9,.6],[.9,.9,.6]],thumb:.2},
 'klusā stāja':(t,side)=>side==='Left'?{on:'hips',at:[.088,-.095,.205],pole:[.42,-.55,-.62],f:[-.80,-.58,.12],palm:[-.10,-.12,-1],curl:[.2,.34,.40,.45,.50]}:{on:'hips',at:[.080,-.070,.170],pole:[.42,-.55,-.62],f:[-.80,-.58,.10],palm:[-.10,-.12,-1],curl:[.3,.42,.46,.5,.52]},
};
/** The hand of a stretched arm shows to a place of the room, or (t) => place. */
export const pointAt=place=>(t,side,o,resolve)=>{
 const {joint}=resolve(side,{on:'arm',at:[0,-1,0],palm:[-1,0,0]},o),p=typeof place==='function'?place(t):place,q=p.isVector3?p.toArray():p,d=q.map((a,i)=>a-joint[i]),l=Math.hypot(...d);
 const f=d.map(a=>a/l),h=resolve(side,{...GESTURES['rādīt'],on:'arm',at:[0,0,0]},o);
 return {...h,at:joint.map((a,i)=>a+f[i]*.50*(o.size||1)),f,palm:[f[2]*(side==='Left'?-.6:.6),-.8,-f[0]*(side==='Left'?-.6:.6)]};
};
const X=v(1,0,0),Y=v(0,1,0),many=c=>Array.isArray(c)?c:[c,c,c,c,c],three=c=>Array.isArray(c)?c:[c,c,c];
// Turn the whole hand together. Blending the two axes separately can flip the palm.
const frameOf=h=>{const x=v(...h.f).normalize(),z=x.clone().cross(v(...h.palm)).normalize(),y=z.clone().cross(x);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))};
/** Where the elbow points, seen along the arm: carried over from the arm to `at` onto one that goes along `way`. */
const elbow=(h,j,way)=>{const w=v(...h.at).sub(j).normalize(),out=v(...h.pole).sub(j);out.addScaledVector(w,-out.dot(w)).normalize();return out.applyQuaternion(new T.Quaternion().setFromUnitVectors(w,way))};
const line=(a,b,k)=>a.map((n,i)=>mix(n,b[i],k));
/** From one pose of a hand to another. u 0..1: the elbow leads, the wrist turns later and the fingers come last. `start` and `end` hold the turn of moving hands. */
export function between(a,b,u,{start=a,end=b,easy=0}={}){
 if(u<=0)return a;if(u>=1)return b;
 const lead=ease(u*1.12),turn=ease((u-.06)/.94),grip=ease((u-.18)/.82),swell=clamp((u-.55)/.45),k=easy?mix(ease(u),ease(u/.82)+.035*Math.sin(PI*swell)**2,easy):ease(u);
 let at=line(a.at,b.at,k);
 if(easy&&(b.joint||a.joint)){ // round the shoulder, not straight through
  const j=v(...(b.joint||a.joint)),p=v(...a.at).sub(j),q=v(...b.at).sub(j),far=mix(p.length(),q.length(),k),way=v(...at).sub(j),l=way.length();
  if(l>.05)at=j.addScaledVector(way,mix(1,far/l,.55*easy)).toArray();
 }
 const Q=frameOf(start).slerp(frameOf(end),turn),ca=many(a.curl??.25),cb=many(b.curl??.25);
 const some=(n,k)=>mix(a[n]||0,b[n]||0,k);
 let pole;
 if(b.joint||a.joint){ // the elbow goes round the line from the shoulder to the hand, never through it
  const j=v(...(b.joint||a.joint)),way=v(...at).sub(j).normalize(),p=elbow(a,j,way),q=elbow(b,j,way),turn=Math.atan2(p.clone().cross(q).dot(way),p.dot(q));
  pole=p.applyAxisAngle(way,turn*lead).add(j).addScaledVector(way,.2).toArray();
 }else pole=line(a.pole,b.pole,lead);
 return {at,pole,joint:b.joint||a.joint,turns:[start,end,turn],f:X.clone().applyQuaternion(Q).toArray(),palm:Y.clone().applyQuaternion(Q).toArray(),
  curl:ca.map((c,i)=>{const p=three(c),q=three(cb[i]);return [mix(p[0],q[0],grip),mix(p[1],q[1],grip),mix(p[2],q[2],grip)]}),
  spread:some('spread',grip),thumb:some('thumb',grip),shrug:some('shrug',lead),reach:some('reach',lead),hang:some('hang',k)};
}
/**
 * What the hands do: {left:[[begins,arrives,pose],...],right:[...]}, a pose is a name of `poses` or of GESTURES, a pose, or (t,side,o,resolve) => pose,
 * in the room or `on` his body. Before the first they are free. `beat`: t => 0..1, the stressed words. Returns t => {left,right} for rig.pose().
 */
export function hands({left=[],right=[]}={},poses={},{seed=0,beat}={}){
 const lists={Left:left,Right:right},get=name=>{const p=typeof name==='string'?poses[name]??GESTURES[name]:name;if(!p)throw Error('Nav tādas rokas: '+name);return p};
 for(const l of [left,right])for(const [,,name] of l)get(name);
 const one=t=>(side,o,resolve)=>{
  const list=lists[side],give=(name,t,now=t)=>{
   let h=get(name);if(typeof h==='function')h=h(t,side,o,resolve);const own=!!h.on,strong=h.beats&&beat?h.beats*beat(now):0;
   if(strong)h={...h,at:[h.at[0],h.at[1]-.032*strong,h.at[2]+.018*strong],f:[h.f[0],h.f[1]-.16*strong,h.f[2]]};
   return [resolve(side,h,o),own];
  };
  let i=list.length-1;while(i>=0&&t<list[i][0])i--;
  const last=i>0?list[i-1][2]:'brīvi';let out,own;
  if(i<0)[out,own]=give('brīvi',t);
  else{const [a,b,name]=list[i];[out,own]=give(name,t);
   if(t<b){const [from,his]=give(last,t);out=between(from,out,(t-a)/(b-a),{start:give(last,a,t)[0],end:give(name,b,t)[0],easy:own&&his?1:0});own=own||his}}
  if(own){ // fingers never rest quite still
   const s=side==='Left'?0:9;out={...out,curl:many(out.curl??.25).map((c,i)=>{const d=.035*drift(t*.8,seed+s+i*1.3);return Array.isArray(c)?[c[0]+d,c[1]+d*.8,c[2]+d*.5]:c+d})};
  }
  return out;
 };
 return t=>{const h=one(t);return {left:h,right:h}};
}

// --- all of it ---------------------------------------------------------------------------------------------------
/**
 * A man who stands, walks, looks, speaks and feels. Everything of body(), acting() and glances() under one roof: {path,facing,lands,lean,low,energy, feelings,blinks,
 * stare,mouth,who,speech, glances:[[t,place]], hands:{left,right},poses,seed}. Without `hands` he talks with them himself while the lines of `speech` last.
 * Returns (t,{rig,actor,floor,ctx,more}) that poses him; `more` goes over the pose. Its parts: .body .face .eyes .hands
 */
export function talk({glances:places=[[0,[0,1.6,4]]],hands:plan,poses,speech=[],seed=0,gestures=1,...rest}={}){
 const face=acting({...rest,seed}),eyes=glances(places,{seed}),man=body({...rest,seed});
 if(!plan){
  plan={left:[],right:[]};
  if(gestures)speech.filter(l=>l.who===rest.who&&l.end-l.t>.9).forEach((l,i)=>{const both=dice(i,seed+41)<.3,side=dice(i,seed+43)<.7?'right':'left';for(const s of both?['left','right']:[side])plan[s].push([l.t-.25,l.t+.30,both?'plaukstas uz augšu':'runā'],[l.end+.05,l.end+.75,'brīvi'])});
 }
 const arms=hands(plan,poses,{seed,beat:face.beat});
 const play=(t,{rig,actor,floor,ctx,more}={})=>{
  const g=eyes(t,ctx);rig.pose({...man(t,{gaze:g,nod:face.nod(t)}),...arms(t),floor,...more});actor.look(...g.look(rig));actor.face(face(t,{gaze:g}));
 };
 return Object.assign(play,{body:man,face,eyes,hands:arms});
}

// --- for tools/studija.mjs ------------------------------------------------------------------------------------------
/** Walks `far` metres from `start` seconds on, a step every `every` seconds. Returns {path,lands}. */
export function stroll({from=[0,0],to=[0,3],start=.6,every=.52,step=.70,yaw=Math.atan2(to[0]-from[0],to[1]-from[1])}={}){
 const far=Math.hypot(to[0]-from[0],to[1]-from[1]),n=Math.max(1,Math.round(far/step)),end=start+every*n,lands=[-2,-1];for(let i=1;i<=n;i++)lands.push(start+every*i);lands.push(end+every*.8);
 // Up to speed within the first step, and out of it within the last.
 const soften=every*(.55+.7*clamp(step/every-1.5)),T0=end-start,V=1/(T0-soften),go=t=>{const u=clamp(t-start,0,T0),a=Math.min(u,soften),b=clamp(u-(T0-soften),0,soften);return V*(a*a/(2*soften)+Math.max(0,Math.min(u,T0-soften)-soften)+b-b*b/(2*soften))};
 return {path:t=>{const k=go(t);return [mix(from[0],to[0],k),mix(from[1],to[1],k),yaw]},lands,end};
}
const say=(mouthing=>(who,t)=>mouthing(t))(t=>{ // words of no language, for the studio
 const k=during(t,.5,.6,2.0,2.1)+during(t,2.6,2.7,4.6,4.7),a=Math.sin(t*13+1.5*Math.sin(t*2.3)),b=Math.sin(t*8.1+2);
 return {jaw:k*Math.max(0,.30+.30*a)*(.75+.25*Math.sin(t*4.2)),wide:k*Math.max(0,.3*b),round:k*Math.max(0,-.55*b-.1),closed:k*clamp(-a*3-1.9),bite:0,tongue:k*.3*Math.max(0,b)};
});
const FRONT=[0,1.55,4],lazy=make=>{let play;return (t,stage)=>(play||=make())(t,stage)};
const motion=(length,make)=>({length,pose:lazy(make)});
export const MOTIONS={
 'stāv':motion(8,()=>talk({seed:2,glances:[[0,FRONT],[2.6,[2.2,1.2,3]],[4.1,FRONT],[6.4,[-1.4,1.5,3]]]})),
 'domā':motion(6,()=>talk({seed:9,feelings:[[0,'šaubas',.35]],glances:[[0,[-1.2,3.1,2.6]]],hands:{left:[[-1,0,'roka kabatā']],right:[[-1,0,'roka pie zoda']]}})),
 'klausās':motion(7,()=>talk({seed:5,feelings:[[0,'miers'],[1.8,'šaubas',.8],[4.2,'miers'],[5,'smaids',.4]],lean:[.03,0,.03],glances:[[0,[.5,1.6,2]],[2.9,[1.2,.9,2]],[3.7,[.5,1.6,2]]],hands:{left:[[-1,0,'sakrustotas rokas']],right:[[-1,0,'sakrustotas rokas'],[1.5,2.2,'roka pie zoda'],[4.6,5.4,'sakrustotas rokas']]}})),
 'runā':motion(6,()=>talk({seed:7,who:'x',mouth:say,until:6,feelings:[[0,'miers'],[2.5,'viltība']],glances:[[0,FRONT],[2.2,[1.5,1.0,2.5]],[2.9,FRONT]],hands:{right:[[.3,.8,'runā'],[2.5,2.95,'plaukstas uz augšu'],[4.8,5.5,'brīvi']],left:[[2.45,2.95,'plaukstas uz augšu'],[4.7,5.4,'brīvi']]}})),
 'smejas':motion(5,()=>{const ha=t=>during(t,.7,1.1,3.2,4.2)*Math.max(0,Math.sin(t*21))**1.5;
  const play=talk({seed:9,feelings:[[0,'smaids',.7],[.6,'smejas'],[3.5,'smaids']],lean:t=>[-.05*during(t,.5,1,1.6,2.1)+.16*during(t,1.7,2.3,3.1,3.9)+.022*ha(t),0,.03]});
  return (t,s)=>play(t,{...s,more:{breath:.4+3.2*ha(t)}})}),
 'dusmojas':motion(6,()=>talk({seed:11,energy:1.5,who:'x',mouth:say,until:6,feelings:[[0,'miers'],[.4,'dusmas']],lean:keyed([[0,0,0,0],[.5,0,0,0],[1.1,.10,0,0],[6,.10,0,0]]),path:keyed([[0,0,0,0],[2.35,0,0,0],[2.85,.03,.30,0]]),lands:[-2,-1,2.8,3.15],hands:{right:[[.3,.7,'pirksts gaisā'],[2.45,2.8,'rādīt'],[4.7,5.2,'dūre']],left:[[.5,1.0,'sakostas dūres']]}})),
 iet:motion(4.4,()=>{const w=stroll({from:[0,-2.0],to:[0,1.4],start:.5,every:.50,step:.68});return talk({seed:3,...w})}),
 skrien:motion(2.6,()=>{const w=stroll({from:[0,-3.2],to:[0,1.6],start:.2,every:.35,step:.86});return talk({seed:3,energy:1.5,run:1,lean:[.14,0,0],...w})}),
 'apgriežas':motion(4.5,()=>talk({seed:4,path:[0,0],facing:keyed([[0,0],[1.05,0],[1.75,1.7,'go'],[2.45,PI]]),lands:[-2,-1,1.45,1.8,2.15,2.5],glances:[[0,FRONT],[.8,[3,1.5,-1.2]],[1.7,[0,1.6,-4]]]})),
 'rāda':motion(5,()=>talk({seed:6,glances:[[0,FRONT],[.7,[2.6,1.3,3]],[2.6,FRONT]],lean:keyed([[0,0,0],[.7,0,0],[1.2,.05,.12],[3.6,.05,.12],[4.3,0,0]]),hands:{left:[[.85,1.4,pointAt([2.6,1.3,3])],[3.5,4.2,'brīvi']]}})),
 'māj':motion(4,()=>talk({seed:8,feelings:[[0,'smaids',.8]],hands:{right:[[.4,1.0,'mājiens'],[3,3.6,'brīvi']]}})),
 // Both sides of a hand, a second for each shape.
 rokas:motion(8,()=>{const shapes=[{curl:0},{curl:LOOSE},{curl:FIST,thumb:.9},{curl:OPEN,spread:1},{curl:OPEN,spread:-1,thumb:-.5},GESTURES['rādīt'],{curl:.6,thumb:1},{curl:[1,0,0,1,1],spread:.8,thumb:1}],show=(t,side)=>({on:'chest',at:[.20,-.50,.33],pole:[.5,-.7,-.2],f:[-.05,1,.1],palm:[0,.1,side==='Left'?1:-1],curl:shapes[Math.min(7,Math.floor(t))].curl,spread:shapes[Math.min(7,Math.floor(t))].spread,thumb:shapes[Math.min(7,Math.floor(t))].thumb});
  return talk({hands:{left:[[-1,0,show]],right:[[-1,0,show]]}})}),
 stājas:motion(9,()=>talk({seed:12,hands:{left:[[-1,0,'klusā stāja'],[1.5,2.1,'rokas sānos'],[3.3,3.9,'rokas kabatās'],[5.1,5.8,'sakrustotas rokas'],[7,7.6,'plaukstas uz augšu']],right:[[-1,0,'klusā stāja'],[1.5,2.1,'rokas sānos'],[3.3,3.9,'rokas kabatās'],[5.1,5.8,'sakrustotas rokas'],[7,7.6,'plaukstas uz augšu']]}})),
};
