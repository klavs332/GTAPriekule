// Counts the long frames of everybody who plays, and what they were busy with, so that the next work on the speed goes where it is felt.
// Always on and therefore light: perf.to() costs one look at the clock, and nothing here leaves garbage while the car is driven.
// The sums go to the server without a name or an id (`stutters` in server/server.mjs), and `node tools/ravieni.mjs` reads them.
// The whole record of one drive is perf-log.js. While that one runs, this one waits: it holds the frames up itself.
import {idle} from './idle.js';
const SECTIONS=96,NEAR=120,FIRST=20,SPOT=60,ASLEEP=10000,STILL=120,SWEPT=50; // sections, frames that make the usual one, frames before the first verdict, metres of a place, what is no frame any more, from how many lost milliseconds the picture stood still, and up to how many a sweep of the memory explains them
/** The upper ends of the columns of the frame times, in milliseconds. One more column holds the rest. The server knows how many there are. */
export const EDGES=[6,8,10,13,15,18,21,26,35,50,75,120,250];
/** The loading screen in the middle of the game (cover.js): how often, how long together and the longest. Nobody sees the frames under it, so they are no long ones. */
export const COVER='ielādes ekrāns';
/** After it comes what it hid, `what` in cover.js: a start, a scene, another car. Up to 0.634 there was only the word itself. */
export const isCover=name=>name===COVER||name.startsWith(COVER+', ');
/**
 * What to call a shader: the name of its material, or else the end of its key (`customProgramCacheKey`), as "Lambert" alone may be any wall, tree or road.
 * With neither, the number three.js makes of its switches (fog, both sides, see-through) goes with the kind: that tells one plain material from another.
 */
export const shaderName=({name,type,cacheKey})=>{const key=String(cacheKey||'');return String(name||/[\p{L}][\p{L}\d .-]*$/u.exec(key.slice(-40))?.[0]||[type,/,(\d+),srgb,[^,]*$/.exec(key)?.[1]].filter(Boolean).join(' '))};
const short=program=>shaderName(program).replace(/^Mesh|Material(?= |$)/g,'').replace(/[^\p{L}\d .-]/gu,' ').slice(0,18); // the server takes 60 letters in all
/**
 * Tells once a frame whether the browser has swept its memory since the frame before. Safari does not tell: its code just stands still in the middle of anything.
 * Two things that nobody holds are looked at by turns, as looking keeps one alive until the frame is over. Once they are gone, the memory has been swept.
 * Only for Safari: Chrome leaves them there when it sweeps a little, as it mostly does.
 */
export function sweepWatch(){
 if(typeof WeakRef==='undefined')return null;
 const plant=()=>new WeakRef({}),pair=[plant(),plant()];let turn=0,again=false; // again: the other one may have outlived that sweep and would then stay for long
 return ()=>{turn^=1;const gone=pair[turn].deref()===undefined;if(gone||again)pair[turn]=plant();again=gone;return gone};
}
/** `swept`: see sweepWatch(). */
export function hitchCount({clock=()=>performance.now(),swept=null}={}){
 const names=[''],ids=new Map([['',0]]),spent=new Float64Array(SECTIONS),usual=new Float64Array(SECTIONS),near=new Float32Array(NEAR),sorted=new Float32Array(NEAR);
 const columns=new Uint32Array(EDGES.length+1),causes=new Map(),spots=new Map();
 let info=null,card='',open=false,last=null,since=0,now=0,cpu=0,own=0,seen=0,middle=0,late=0,mine=0,frames=0,time=0,x=0,z=0,asked=0,busy=0,full=0; // asked, busy, full: how many frames the card was timed in, its milliseconds there, and in how many it needed nearly the whole frame or more
 let programs=0,textures=0,shader=0,picture=false,fresh=0,which='',doing='',soon=false; // what the card has got; `shader` is 2 in the frame of a new one and 1 in the next, `fresh` how many came, `which` the last of them
 let given=0,owner=''; // shaders handed over for a car, and whose it was, '' for any other new shader
 let firsts=null,drawn=0,drew=0; // see attach(); `drew` is 3 in the frame of a first drawing and 1 in the second one after it, as the card is a little behind the game
 let built=-Infinity,sent=-Infinity,turned=-Infinity; // when the card last got a shader and a picture, and when he last went to another window or came back
 let step=0,sweep=false; // how many ticks of the screen a frame takes now, and whether the memory was swept during the last one
 let covered='',hidden=0; // what the loading screen over this frame hides, '' without one, and for how long already
 const MANY=10; // so many at once are not one new thing but the town or a car made anew for another light or picture
 const id=name=>{let i=ids.get(name);if(i===undefined){i=Math.min(names.length,SECTIONS-1);if(i===names.length)names.push(i===SECTIONS-1?'pārējais':name);ids.set(name,i)}return i};
 function to(name){
  if(!open)return null;
  const t=clock();spent[now]+=t-since;since=t;now=id(name);return null;
 }
 function end(){
  if(!open)return;
  to('');open=false;cpu=0;for(let i=1;i<names.length;i++)cpu+=spent[i];
  if(!covered)own+=cpu;if(shader)shader--;if(drew)drew--;picture=false;
  if(firsts){const n=firsts.count();if(n>drawn){drawn=n;drew=3}}
  if(info){const p=info.programs?.length||0,t=info.memory.textures;if(p>programs){fresh=(shader?fresh:0)+p-programs;shader=2;which=short(info.programs[p-1]);const n=firsts?.handed?.()||0;owner=n>given?firsts.owner():'';given=n}picture=t>textures;if(p>programs)built=clock();if(picture)sent=clock();programs=p;textures=t}
 }
 function cause(over,waited,dt){
  let extra=cpu,most=0,part=0;
  for(let i=1;i<names.length;i++){const more=spent[i]-usual[i];extra-=usual[i];if(more>most){most=more;part=i}}
  // The driver finishes a shader at the first drawing with it, see first-draws.js. That is another pause than the one for handing it over.
  if(drew&&over>30)return 'pirmais zīmējums'+(doing&&', '+doing)+(soon?', agri':'')+(firsts.whose?.()?', '+firsts.whose():'')+', '+short(firsts.last());
  // The browser may stop for a new shader in the frame it came in or in the next one, wherever something waits for the card.
  if(shader&&over>30)return ('jauns šeideris'+(fresh<MANY?'':', daudz')+(doing&&', '+doing)+(soon?', agri':'')+(owner&&', '+owner)+(which&&', '+which)).slice(0,60);
  if(sweep&&over<SWEPT)return 'atmiņas tīrīšana';
  if(extra>=over*.4)return names[part]+(picture?', jauns attēls':'')+(sweep?', tīrīšana':'');
  const kind=waited-late>=over*.4?'cits darbs pārlūkā':'ārpus koda';
  if(over<STILL)return kind;
  // Nothing of ours took that long, so it is told what had come just before: the card may still be busy with it.
  const from=clock()-dt-1000;
  return kind+', ilgi'+(turned>from?', cits logs':built>from?', pēc šeidera':sent>from?', pēc attēla':'')+(doing&&', '+doing);
 }
 /** Something that happened once, not a long frame: told first in the next report. With `n` 0 it is not counted with the long frames either, and `value` goes where the longest one is told. */
 const tell=(name,n=1,value=0)=>{causes.set(name,{n,lost:0,worst:value,first:1})};
 function add(map,key,over,dt){const c=map.get(key);if(c){c.n++;c.lost+=over;c.worst=Math.max(c.worst,dt)}else map.set(key,{n:1,lost:over,worst:dt})}
 /** The loading screen has gone. The server takes no more milliseconds than there were of driving. */
 function uncover(){const name=COVER+', '+covered,c=causes.get(name)||{n:0,lost:0,worst:0,first:1};c.n++;c.lost+=hidden;c.worst=Math.max(c.worst,hidden);causes.set(name,c);hidden=0}
 /** The frame that is over took `dt`. The browser let it wait `mine` milliseconds before its work began, and the next one `next`. */
 function judge(dt,next){
  const waited=Math.max(mine,next);
  if(!(dt>0)||dt>ASLEEP)return;
  let k=0;while(k<EDGES.length&&dt>EDGES[k])k++;
  columns[k]++;frames++;time+=dt;
  if(middle&&dt>Math.max(middle*1.7,middle+8)){
   const over=dt-middle;add(causes,cause(over,waited,dt),over,dt);add(spots,Math.round(x/SPOT)*SPOT+','+Math.round(z/SPOT)*SPOT,over,dt);
  }else{
   const share=seen<FIRST?.3:.03;late+=(waited-late)*share;
   for(let i=1;i<names.length;i++)usual[i]+=(spent[i]-usual[i])*share;
  }
  near[seen++%NEAR]=dt;
  if(seen===FIRST||seen%60===0){const n=Math.min(seen,NEAR);sorted.fill(Infinity);for(let i=0;i<n;i++)sorted[i]=near[i];sorted.sort();middle=sorted[n>>1]}
 }
 return {
  get seconds(){return time/1000},
  get card(){return card},
  /** The milliseconds of the game's own work in a usual frame. */
  get work(){let ms=0;for(let i=1;i<names.length;i++)ms+=usual[i];return ms},
  /** The name of the card is asked here, while loading: later the question itself could hold a frame up. `first`: how many first drawings there were, the shader of the last and whose car it was for, and the same for those handed over, see shader-work.js. */
  attach(renderer,first=null){
   firsts=first;drawn=first?.count()||0;given=first?.handed?.()||0;drew=0;info=renderer?.info||null;programs=info?.programs?.length||0;textures=info?.memory.textures||0;
   try{const gl=renderer.getContext(),names=gl.getExtension('WEBGL_debug_renderer_info');card=String(gl.getParameter(names?names.UNMASKED_RENDERER_WEBGL:gl.RENDERER))}catch{}
  },
  to,end,tell,
  /** A frame of the graphics card took so long. Told by computers, now and then. A clock that has gone wrong says nothing. */
  gpu(ms){if(ms>0&&ms<1000){asked++;busy+=ms;if(middle&&ms>middle*.9)full++}},
  /** He has gone to another window or come back from it. */
  turn(){turned=clock()},
  /** As in perf-log.js: `stamp` is what requestAnimationFrame told, `came` when its work began, `cover` what the loading screen over this frame hides. */
  begin(stamp,came=clock(),cover=''){
   end();if(swept)sweep=swept();
   if(covered){if(last!==null&&stamp-last<=ASLEEP)hidden+=stamp-last;if(cover!==covered)uncover()}
   else if(last!==null)judge(stamp-last,came-stamp);
   covered=cover;
   mine=came-stamp;spent.fill(0);last=stamp;since=came;now=id('vadība');open=true;
  },
  /** Every second frame is shown from now on, or every one again: what was usual no longer is. Else some hundred even frames would count as long ones. */
  pace(ticks){if(ticks!==step){step=ticks;seen=middle=0}},
  /** `task`: a word for what he does, `early`: not everything is ready for the drive yet. A new shader is told together with both. */
  where(atX,atZ,task='',early=false){x=atX;z=atZ;doing=task;soon=early},
  /** A menu over the loading screen takes that away at once: then its time says nothing. */
  rest(){end();last=null;covered='';hidden=0},
  /** The sums since the last time, or null when there was hardly any driving. They begin again from nothing. */
  take(least=20){
   if(time<least*1000)return null;
   const whole=Math.floor(time/100)*100; // no single number is larger than all the driving, the server would refuse the report
  const list=(map,most,row)=>[...map].sort((a,b)=>(b[1].first||0)-(a[1].first||0)||b[1].lost-a[1].lost).slice(0,most).map(row),r=Math.round;
   const sums={s:r(time/100)/10,n:frames,j:r(own),h:[...columns],c:list(causes,24,([k,c])=>[k,c.n,...[c.lost,c.worst].map(v=>r(Math.min(v,whole)))]),p:list(spots,12,([k,c])=>[...k.split(',').map(Number),c.n,r(c.lost)])};
   if(asked)sums.g=[asked,r(busy),full];
   columns.fill(0);causes.clear();spots.clear();frames=time=own=asked=busy=full=0;return sums;
  }
 };
}
const EVERY=120; // seconds of driving in one report
/**
 * Sends the sums of `counter` every two minutes of driving and when the page is left. `info` tells of the game.
 * Returns what sends at once.
 */
export function sendHitches(counter,info,{page=document,screen=globalThis,nav=navigator,place=location,every=f=>setInterval(f,15000)}={}){
 if(!/^https?:$/.test(place.protocol)||!nav.sendBeacon)return null;
 const send=least=>{
  const sums=counter.take(least);if(!sums)return false;
  try{return nav.sendBeacon('/api/ravieni',JSON.stringify({...info(),...sums}))}catch{return false}
 };
 every(()=>{if(counter.seconds>=EVERY)idle(()=>send(EVERY))});
 for(const k of ['blur','focus'])screen.addEventListener(k,()=>counter.turn());
 page.addEventListener('visibilitychange',()=>{if(page.hidden)send(20)});screen.addEventListener('pagehide',()=>send(20));
 return send;
}
