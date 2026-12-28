// Where water stands on a wet road, for the game's own code, and what the wheels do to it: they push it aside, it
// closes behind them, and waves run off to both sides. The water itself is drawn by rain.js.
import {part} from './device.js';
import {aloft} from './jump.js';
import {showers} from './season.js';
import {footing} from './tread.js';

/** Hollows of the road in four numbers: the size of three noises and how much each of them counts. rain.js writes them into its shader. */
export const HOLLOWS={low:.565,high:.635,dried:.13};
// The graphics card counts in single precision, and this noise is made of the digits that get lost there. So round as it does.
const r=Math.fround,A=r(.1031),B=r(33.33),fract=v=>r(v-Math.floor(v));
function hash(x,y){
 const a=fract(r(r(x)*A)),b=fract(r(r(y)*A)),d=r(r(r(a*r(b+B))+r(b*r(a+B)))+r(a*r(a+B))),p=r(a+d);
 return fract(r(r(p+r(b+d))*p));
}
function noise(x,y){
 const i=Math.floor(x),k=Math.floor(y);let f=x-i,g=y-k;f*=f*(3-2*f);g*=g*(3-2*g);
 const a=hash(i,k),b=hash(i+1,k),c=hash(i,k+1),d=hash(i+1,k+1);
 return (a+(b-a)*f)*(1-g)+(c+(d-c)*f)*g;
}
const smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
/** How deep water stands at a place, 0..1, as wetPool() in rain.js. `wet` is how wet the streets are. */
export function puddleAt(x,z,wet){
 if(!(wet>0))return 0;
 const low=noise(x*.17,z*.17)*.52+noise(x*.46+19,z*.46+19)*.33+noise(x*1.9,z*1.9)*.15,dried=HOLLOWS.dried*(1-wet);
 return smooth(HOLLOWS.low+dried,HOLLOWS.high+dried,low)*smooth(0,.15,wet);
}

// ---- the wakes of the wheels ----

const {light,medium,plus,ultra}=part('pelkes');
/** Waves and thrown water are seen from "Parasta" upwards. The levels below neither draw nor work them out, they only hear the puddle. */
export const WADES=showers&&!light&&!medium;
const LIMIT=plus?16:ultra?12:10,LIFE=plus?3.4:ultra?3:2.6,LONG=7; // straight pieces, seconds until the water is still, metres
const line=new Float32Array(LIMIT*4),time=new Float32Array(LIMIT*4),count={value:0};
/** Straight pieces of the way of a wheel [x,z,x,z], and for each: seconds since both ends, strength, half the width of the tyre. */
export const wakeUniforms={wakeLine:{value:line},wakeTime:{value:time},wakes:count};
/** Asked only in standing water, and only while some wheel has just been in one. */
export const wakeCode=`uniform vec4 wakeLine[${LIMIT}],wakeTime[${LIMIT}];uniform float wakes;
/** What the wheels do to standing water: slope of the waves in xy, how far it is pushed aside in z, foam in w. */
vec4 wetWake(vec2 p){
 vec4 sum=vec4(0.);int n=int(wakes);float ragged=(wetNoise(p*9.)-.5)*.10;
 for(int i=0;i<${LIMIT};i++){
  if(i>=n)break;
  vec2 a=wakeLine[i].xy,way=wakeLine[i].zw-a,o=p-a;
  float h=clamp(dot(o,way)/(dot(way,way)+1e-4),0.,1.);o-=way*h;
  float d=length(o),t=mix(wakeTime[i].x,wakeTime[i].y,h);
  if(d>2.6||t>${LIFE.toFixed(1)})continue;
  float power=wakeTime[i].z,wide=wakeTime[i].w,q=d-wide-.8*t;
  // Two or three crests that run off sideways. The wheel passed later further on, so they open behind it like those of a boat.
  float wave=sin(q*19.)*exp(-q*q*9.-t*${plus?'1.0':ultra?'1.1':'1.25'});
  ${ultra?`// Finer ones ride on them for as long as the water is still wild.
  wave+=sin(q*47.+wetNoise(p*3.)*2.)*exp(-q*q*${plus?'5.':'8.'}-t*2.1)*${plus?'.42':'.28'};`:''}
  sum.xy+=o/max(d,.02)*wave*smoothstep(${LIFE.toFixed(1)},${(LIFE-.7).toFixed(1)},t)*power;
  sum.z=max(sum.z,smoothstep(wide*1.35,wide*.75,d+ragged)*(1.-smoothstep(.25,1.3,t))*min(1.,power*1.4));
  sum.w=max(sum.w,smoothstep(.12+.5*t,0.,abs(d-wide-.35*t)+ragged)*exp(-t*2.2)*power);
 }
 return sum;
}
`;

/** Follows the wheels through the puddles. `splash(x,z,side,car,depth,rear)` is told of every wheel that stands in one. */
export function wading(splash,at=puddleAt,ground=footing){
 const pieces=Array.from({length:LIMIT},()=>({x:0,z:0,u:0,v:0,from:LIFE,to:LIFE,power:0,half:0,f:0,g:0})),cars=new Map();let turn=0;
 function begin(x,z,mine){
  let old=null;
  for(const p of pieces)if(!old||p.to>old.to)old=p;
  if(!mine&&old.to<LIFE)return null; // other cars do not wipe out what the player sees behind his own
  old.x=old.u=x;old.z=old.v=z;old.from=old.to=old.power=0;return old;
 }
 function car(id,c,size,wet,mine,waves){
  let own=cars.get(id);if(!own)cars.set(id,own={open:[null,null],turn});own.turn=turn;
  const v=Math.abs(c.speed);if(v<.4){own.open.fill(null);return}
  const slip=c.slip||0,f=Math.sin(c.dir),g=-Math.cos(c.dir),F=Math.sin(c.dir+slip),G=-Math.cos(c.dir+slip),way=c.speed<0?-1:1,single=size.half<.5;
  for(let i=0;i<(single?1:2);i++){
   const s=single?0:i?1:-1,a=s*size.half*.86;
   for(let rear=0;rear<2;rear++){
    const k=(rear?-size.rear:size.front)*.6*way,x=c.x+f*k-g*a,z=c.z+g*k+f*a;
    let deep=at(x,z,wet);
    if(deep>.05&&ground(x,z)>=2)deep=0; // a lawn drinks it
    if(deep>.05)splash(x,z,s||(Math.random()<.5?-1:1),c,deep,rear);
    if(rear||!waves)continue;
    let p=own.open[i];
    if(deep<=.05){own.open[i]=null;continue}
    // In a bend the way is a chain of straight pieces.
    if(p&&(p.to>.3||(p.u-x)**2+(p.v-z)**2>9))p=null;
    if(!p||p.f*F+p.g*G<.992||(p.x-x)**2+(p.z-z)**2>LONG*LONG){
     const u=p?p.u:x,w=p?p.v:z,since=p?p.to:0;p=begin(u,w,mine);
     if(p){p.f=F;p.g=G;p.half=single?.06:.13;p.from=since}
     own.open[i]=p;
    }
    if(p){p.u=x;p.v=z;p.to=0;p.power=Math.max(p.power,deep*Math.min(1,.22+v/16))}
   }
  }
 }
 return (dt,wet,list)=>{
  turn++;
  for(const p of pieces)if(p.to<LIFE){p.from+=dt;p.to+=dt}
  // A piece belongs to the wheel that is writing it. Once it is still, the next one may have it.
  if(dt>0&&wet>0)for(const o of list)car(o.id,o.car,o.size,wet,o.mine,o.waves);
  if(dt>0)for(const [id,own] of cars)if(own.turn!==turn)cars.delete(id);
  let n=0;
  for(const p of pieces)if(p.to<LIFE){
   const i=n++*4;line[i]=p.x;line[i+1]=p.z;line[i+2]=p.u;line[i+3]=p.v;time[i]=p.from;time[i+1]=p.to;time[i+2]=p.power;time[i+3]=p.half;
  }
  count.value=wet>0?n:0;
  return n;
 };
}

// ---- what is heard, with every level of graphics ----

/** Tells once of each puddle that the front wheels of the player's car run into: how deep it is and how many metres of it lie ahead. */
export function entering(at=puddleAt,ground=footing){
 let inside=false,since=9;const told={deep:0,long:0};
 return (dt,wet,c)=>{
  since+=dt;
  const v=Math.abs(c.speed);
  if(!(wet>.05)||v<1.5||aloft(c)?.flying){inside=false;return null}
  const way=c.speed<0?-1:1,f=Math.sin(c.dir),g=-Math.cos(c.dir);
  const deep=m=>{let most=0;for(const s of [-.72,.72]){const x=c.x+f*m*way-g*s,z=c.z+g*m*way+f*s,d=at(x,z,wet);if(d>most&&ground(x,z)<2)most=d}return most};
  const now=deep(1.3);
  if(inside){if(now<.12)inside=false;return null}
  if(now<.45||since<1.2)return null;
  inside=true;let m=1.8;told.deep=now;
  for(;m<9.3;m+=.75){const d=deep(m);if(d<.12)break;told.deep=Math.max(told.deep,d)}
  // One after the other they are less of a surprise.
  told.deep*=.55+.45*Math.min(1,since/3);told.long=m-1.3;since=0;
  return told;
 };
}
