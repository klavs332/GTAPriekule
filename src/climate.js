// The weather of a summer on a computer. A handful of values glide all the time: clouds, falling water, mist, wind and how
// wet the streets are. What we call the weather is only a set of goals for them, so one kind grows out of the other.
// Phones and the Xbox keep the plain showers of weather.js. Winter, December and the chosen rain have a weather of their own.
// Only what is seen and heard changes, the grip stays that of the summer.
import {changeable} from './season.js';
import {setWeather} from './night.js';
import {windForce} from './wind.js';

/** Shows this weather: the sky, the streets and the wind in everything that grows. */
export const show=w=>{setWeather(w);windForce.value=.75*w.wind};

/** `lasts`: seconds, `next`: what may follow and how likely. The rest are the goals, 0..1. Rain of 1 is a shower, a storm brings more. */
export const KINDS={
 skaidrs:{clouds:0,fall:0,wet:0,wind:0,storm:0,lasts:[240,360],next:{makonains:1}},
 makonains:{clouds:.8,fall:0,wet:0,wind:.25,storm:0,lasts:[120,200],next:{skaidrs:.5,smidzina:.25,lietus:.25}},
 smidzina:{clouds:.93,fall:.22,wet:.42,wind:.1,storm:0,lasts:[120,180],next:{makonains:.45,lietus:.3,pec:.25}},
 lietus:{clouds:1,fall:1,wet:1,wind:.3,storm:0,lasts:[120,200],next:{pec:.5,negaiss:.3,smidzina:.2}},
 negaiss:{clouds:1,fall:1.5,wet:1,wind:1,storm:1,lasts:[120,170],next:{pec:.6,lietus:.4}},
 pec:{clouds:.12,fall:0,wet:0,wind:.1,storm:0,lasts:[150,220],next:{skaidrs:.75,makonains:.25}}
};
// Seconds of driving in which a value gets from 0 to 1.
const PACE={clouds:28,fall:14,wind:20,storm:14,mist:40,bow:20},SOAKS=9,DRIES=150;
/** Fog lies from four to about eight in the morning, on one dry morning in three and on most of those after rain. */
export const FOGGY=.35,DAMP=.8;
/** How much fog there may be while somebody races: the next bend has to be seen in time. */
export const RACING=.35;
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const near=(a,b,most)=>a+Math.max(-most,Math.min(most,b-a));
export const morning=h=>smooth(3.4,5,h)*(1-smooth(6.8,8.6,h));
/** ?laiks=negaiss holds one weather, to look at it. ?laiks=migla is the fog at any hour. */
export const heldBy=search=>{const k=new URLSearchParams(search).get('laiks');return k==='migla'||Object.hasOwn(KINDS,k)?k:''};

/** Call the result once a frame with the hour of the game. Whoever starts to play has a clear sky for the first minutes. */
export function climate({random=Math.random,set=show,changes=changeable,held=typeof location==='undefined'?'':heldBy(location.search)}={}){
 const now={clouds:0,fall:0,wet:0,mist:0,wind:0,storm:0,bow:0};
 let kind='skaidrs',left=0,foggy=false,last=null,started=false;
 const begin=k=>{kind=k;const [a,b]=KINDS[k].lasts;left=a+(b-a)*random()};
 const follow=()=>{let r=random();const list=Object.entries(KINDS[kind].next);for(const [k,share] of list)if((r-=share)<0)return k;return list.at(-1)[0]};
 function step(dt,hour,{racing=false}={}){
  if(!changes)return;
  if(!started){started=true;begin(held&&held!=='migla'?held:'skaidrs')}
  if(!held&&(left-=dt)<=0)begin(follow());
  // The night decides about its morning, also one that was slept through.
  const early=hour>=3&&hour<9;
  if(early&&last===false)foggy=!KINDS[kind].fall&&random()<(kind==='pec'||now.wet>.2?DAMP:FOGGY);
  last=early;
  const goal=KINDS[kind],fog=held?+(held==='migla'):foggy?morning(hour):0,go=(key,to)=>{now[key]=near(now[key],to,held&&dt?1:dt/PACE[key])};
  go('clouds',now.fall>.05?Math.max(.8,goal.clouds):goal.clouds);go('wind',goal.wind*(1-.8*now.mist));
  // Nothing falls out of a sky that is still open, and it does not clear up while it pours.
  go('fall',now.clouds>.75?goal.fall:0);go('storm',now.clouds>.9?goal.storm:0);
  go('mist',Math.min(racing?RACING:1,fog*(1-Math.min(1,now.fall))));
  if(held)now.wet=kind==='pec'?.75:goal.wet;
  else now.wet=now.fall>.1&&now.wet<goal.wet?near(now.wet,goal.wet,dt*now.fall/SOAKS):near(now.wet,now.fall>.1?goal.wet:0,dt/DRIES);
  // The rainbow stands in the last drops before the sun, see heaven.js. Only a low sun lifts it above the houses.
  go('bow',kind==='pec'&&now.wet>.35?1:0);
  set(now);
 }
 step.now=now;Object.defineProperty(step,'kind',{get:()=>kind});
 return step;
}
