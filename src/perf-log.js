// A record of where the time of every frame goes, for whoever works on the speed of the game. Off until somebody starts it, see perf-panel.js.
// The main thread is always in one section: to(name) closes the last one and opens the next. `node tools/zurnals.mjs <file>` reads the saved file.
// While there is no record the same calls feed the light counter of everybody's long frames, see hitch-count.js.
const ROOM=2048,SECTIONS=72,LONGEST=600000; // frames in one block of memory, most sections, and milliseconds in one record
export const COLUMNS=['t','dt','late','cpu','gap','gpu','draws','uploadKB','bufferKB','programs','heapMB','x','z','speed','cars','players'];
const [T,DT,LATE,CPU,GAP,GPU,DRAWS,UPLOAD,BUFFER,PROGRAMS,HEAP,X,Z,SPEED,CARS,PLAYERS]=COLUMNS.keys(),HEAD=COLUMNS.length,WIDE=HEAD+SECTIONS;
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100;

/** The frames that anybody would feel: clearly longer than the usual one around them, on a fast screen as well as on a slow one. */
export function hitches(dt,block=120){
 const found=[];
 for(let from=0;from<dt.length;from+=block){
  const near=Array.from(dt.slice(Math.max(0,from-block),from+2*block)).filter(v=>v>0).sort((a,b)=>a-b),usual=near[near.length>>1];
  for(let i=from;i<Math.min(dt.length,from+block);i++)if(dt[i]>Math.max(usual*1.7,usual+8))found.push(i);
 }
 return found;
}
/** Which frames are kept whole: around the marks of the player first, then around the longest frames. Pairs of the first and the one past the last. */
export function windows(dt,marks,most){
 const keep=new Uint8Array(dt.length);let kept=0;
 const add=(i,before,after)=>{
  if(kept>=most)return;
  let from=i,to=i;
  for(let ms=0;from>0&&ms<before;)ms+=dt[--from];
  for(let ms=0;to<dt.length-1&&ms<after;)ms+=dt[++to];
  for(let k=from;k<=to;k++)if(!keep[k]){keep[k]=1;kept++}
 };
 for(const i of marks)add(Math.min(i,dt.length-1),3000,500);
 for(const i of hitches(dt).sort((a,b)=>dt[b]-dt[a]))add(i,700,250);
 const list=[];
 for(let i=0;i<dt.length;i++)if(keep[i]&&!keep[i-1])list.push([i,i+1]);else if(keep[i])list.at(-1)[1]=i+1;
 return list;
}

export function perfLog({clock=()=>performance.now(),heap=()=>globalThis.performance?.memory?.usedJSHeapSize||0,Observer=globalThis.PerformanceObserver}={}){
 let on=false,counter=null,renderer=null,firsts=null,gl=null,undo=[],watcher=null,timer=null,queries=[],spare=[],query=null;
 let blocks=[],count=0,row=null,base=0,open=false,last=null,started=0,ended=0,first=0,shaders=0;
 let names=[],ids=new Map(),now=0,since=0,events=[],marks=[];
 const at=i=>[blocks[i>>11],(i&ROOM-1)*WIDE];
 const id=name=>{let i=ids.get(name);if(i===undefined){i=names.length<SECTIONS-1?names.length:SECTIONS-1;if(i===names.length)names.push(i===SECTIONS-1?'pārējais':name);ids.set(name,i)}return i};
 function to(name){
  if(!on)return counter?counter.to(name):null;
  if(!open)return null;
  const t=clock(),before=names[now];row[base+HEAD+now]+=t-since;since=t;now=id(name);return before;
 }
 const event=(kind,text='')=>{if(on&&events.length<20000)events.push([Math.round(clock()-started),count-(open?1:0),kind,String(text).slice(0,160)])};
 /** Hangs on to the calls that can hold a frame up. They are put back when the record ends. */
 function hook(){
  const wrap=(name,make)=>{const own=Object.hasOwn(gl,name),old=gl[name];if(typeof old!=='function')return;gl[name]=make(old);undo.push(()=>{if(own)gl[name]=old;else delete gl[name]})};
  const timed=(name,section,note)=>wrap(name,old=>function(...a){if(!open)return old.apply(gl,a);const back=to(section);try{return old.apply(gl,a)}finally{note?.(a);to(back)}});
  const size=v=>v?.byteLength??(typeof v==='number'?v:0);
  const picture=(w,h,bytes)=>{const kb=(bytes||w*h*4)/1024;row[base+UPLOAD]+=kb;if(kb>=256)event('attēls',w+'x'+h+', '+Math.round(kb)+' KB')};
  for(const n of ['compileShader','linkProgram','getProgramParameter','getShaderParameter','getProgramInfoLog','getShaderInfoLog','getActiveUniform','getActiveAttrib','getUniformLocation','getAttribLocation'])timed(n,'GL šeideri');
  // With a picture the short form has its size in the picture itself.
  const short=v=>[v?.width||v?.videoWidth||0,v?.height||v?.videoHeight||0];
  timed('texImage2D','GL attēli',a=>{if(a.length>6){if(a[8])picture(a[3],a[4],a[8].byteLength)}else picture(...short(a[5]))});
  timed('texSubImage2D','GL attēli',a=>a.length>7?picture(a[4],a[5],a[8]?.byteLength):picture(...short(a[6])));
  timed('compressedTexSubImage2D','GL attēli',a=>picture(a[4],a[5],size(a[7])));timed('texSubImage3D','GL attēli',a=>picture(a[5],a[6]*a[7],size(a[10])));
  timed('texStorage2D','GL attēli');timed('generateMipmap','GL attēli');
  timed('bufferData','GL buferi',a=>{row[base+BUFFER]+=size(a[1])/1024});
  timed('bufferSubData','GL buferi',a=>{row[base+BUFFER]+=(a[4]?a[4]*(a[2].BYTES_PER_ELEMENT||1):size(a[2]))/1024});
  for(const n of ['readPixels','clientWaitSync','finish','getError','checkFramebufferStatus'])timed(n,'GL gaida videokarti');
  for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])wrap(n,old=>function(...a){if(open)row[base+DRAWS]++;return old.apply(gl,a)});
  const {shadowMap}=renderer,shade=shadowMap.render;
  shadowMap.render=(...a)=>{const back=to('ēnas');try{return shade.apply(shadowMap,a)}finally{to(back)}};undo.push(()=>{shadowMap.render=shade});
 }
 function ask(){
  if(!timer||queries.length>8)return;
  query=spare.pop()||gl.createQuery();gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
 }
 /** The graphics card answers a few frames later. */
 function answers(){
  if(!timer)return;
  const broken=gl.getParameter(timer.GPU_DISJOINT_EXT);
  while(queries.length&&gl.getQueryParameter(queries[0][0],gl.QUERY_RESULT_AVAILABLE)){
   const [q,i]=queries.shift(),[b,o]=at(i);b[o+GPU]=broken?-1:gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;spare.push(q);
  }
 }
 function end(){
  if(!open)return;
  if(query){gl.endQuery(timer.TIME_ELAPSED_EXT);queries.push([query,count-1]);query=null}
  const programs=renderer?.info?.programs;
  if(programs&&programs.length!==shaders){
   if(programs.length>shaders){row[base+PROGRAMS]=programs.length-shaders;event('šeideris',programs.slice(shaders).map(p=>p.name||p.type||String(p.cacheKey).slice(0,40)).join(', '))}
   shaders=programs.length;
  }
  to('');open=false;ended=clock();row[base+CPU]=ended-first;
 }
 const api={
  get on(){return on},get frames(){return count},get marks(){return marks.length},
  get seconds(){return on?(clock()-started)/1000:0},get full(){return on&&clock()-started>LONGEST},
  /** Whether anybody listens to to(). */
  get parts(){return on||!!counter},
  attach(r,first){renderer=r;firsts=first;counter?.attach(r,first)},to,event,
  end(){if(on)end();else counter?.end()},
  /** What the counter of everybody's frames tells besides them, see hitch-count.js. */
  tell(name,n,value){counter?.tell(name,n,value)},
  /** How many milliseconds the graphics card needed for one frame, now and then. */
  gpu(ms){counter?.gpu(ms)},
  /** The milliseconds of the game's own work in a usual frame. */
  get work(){return counter?.work||0},
  /** Who counts while there is no record, or null. */
  count(c){counter?.rest();counter=c;if(c&&renderer)c.attach(renderer,firsts)},
  start(){
   if(on)return;
   counter?.rest();blocks=[];count=0;names=[];ids=new Map();events=[];marks=[];queries=[];spare=[];query=null;open=false;last=null;row=null;
   gl=renderer?.getContext?.()||null;timer=gl?.getExtension('EXT_disjoint_timer_query_webgl2')||null;
   shaders=renderer?.info?.programs?.length||0;started=clock();on=true;id('');if(gl)hook();
   if(Observer){
    const kind=['long-animation-frame','longtask'].find(k=>Observer.supportedEntryTypes?.includes(k));
    if(kind){
     watcher=new Observer(list=>{for(const e of list.getEntries())if(e.startTime>=started)events.push([Math.round(e.startTime-started+e.duration/2),-1,'garš darbs',(Math.round(e.duration)+' ms'+(e.scripts?.length?': '+[...e.scripts].sort((a,b)=>b.duration-a.duration).slice(0,2).map(s=>s.invoker+' '+(s.sourceFunctionName||'')+'@'+s.sourceCharPosition+' '+Math.round(s.duration)+' ms').join('; '):'')).slice(0,240)])});
     watcher.observe({type:kind});
    }
   }
  },
  stop(){
   if(!on)return;
   end();on=false;for(const f of undo.reverse())f();undo=[];watcher?.disconnect();watcher=null;
   for(const [q] of queries)gl.deleteQuery(q);for(const q of spare)gl.deleteQuery(q);queries=[];spare=[];
  },
  /** A new frame. `stamp` is what requestAnimationFrame told, `came` when its work began, `cover` whether the loading screen lies over it. */
  begin(stamp,came=clock(),cover=false){
   if(!on)return counter?.begin(stamp,came,cover);
   end();
   if(last!==null&&row){row[base+DT]=stamp-last;row[base+GAP]=came-ended}
   if(!(count&ROOM-1))blocks.push(new Float32Array(ROOM*WIDE));
   [row,base]=at(count++);row[base+T]=stamp-started;row[base+LATE]=came-stamp;row[base+GPU]=-1;row[base+HEAP]=heap()/1048576;
   last=stamp;first=since=came;now=id('vadība');open=true;answers();ask();
  },
  where(x,z,speed,cars,players,task,early){if(!on)counter?.where(x,z,task==='brauc'&&Math.abs(speed)<1?'stāv':task,early);else if(open){row[base+X]=x;row[base+Z]=z;row[base+SPEED]=speed*3.6;row[base+CARS]=cars;row[base+PLAYERS]=players}},
  /** How many ticks of the screen a frame takes from now on, see hitch-count.js. */
  pace(ticks){counter?.pace(ticks)},
  /** The next frame does not follow on this one: a menu, or a car at rest. */
  rest(){if(on){end();last=null}else counter?.rest()},
  mark(){if(on){marks.push(Math.max(0,count-1));event('atzīme')}},
  /** Everything as plain data: three numbers of every frame, sums of every second, and whole frames only around the hitches. */
  data(info={},most=9000){
   const get=(i,c)=>{const [b,o]=at(i);return b[o+c]},all=c=>Array.from({length:count},(_,i)=>get(i,c)),dt=all(DT),seconds=[];
   const sections=names.length,used=[];
   for(let i=0;i<count;){
    const from=i,sum=new Float64Array(HEAD+sections);let ms=0,n=0,g=0;
    for(let more=true;more&&i<count&&ms<1000;i++){const [b,o]=at(i);ms+=b[o+DT];more=b[o+DT]>0;n++;if(b[o+GPU]>=0)g++;for(let c=0;c<HEAD+sections;c++)sum[c]+=c===GPU?Math.max(0,b[o+c]):b[o+c]}
    const mean=c=>sum[c]/n;
    seconds.push([Math.round(get(from,T)),from,n,r2(mean(CPU)),g?r2(sum[GPU]/g):-1,Math.round(mean(DRAWS)),Math.round(sum[UPLOAD]),Math.round(sum[BUFFER]),Math.round(mean(HEAP)),Math.round(get(from,X)),Math.round(get(from,Z)),Math.round(mean(SPEED)),Math.round(mean(CARS)),Math.round(mean(PLAYERS)),
     Array.from({length:sections},(_,s)=>r2(mean(HEAD+s)))]);
   }
   for(const [from,past] of windows(dt,marks,most))used.push({from,rows:Array.from({length:past-from},(_,k)=>{
    const i=from+k,parts=[];for(let s=0;s<sections;s++){const v=get(i,HEAD+s);if(v>=.05)parts.push(s,r2(v))}
    return [...COLUMNS.map((_,c)=>c===T?Math.round(get(i,c)):c===DT||c===LATE||c===CPU||c===GAP||c===GPU?r2(get(i,c)):r1(get(i,c))),parts]})});
   // The browser tells of long work only later. It belongs to the frame that was waiting for the next one in the middle of it.
   const during=t=>{let a=0,b=count-1;while(a<b){const m=a+b+1>>1;if(get(m,T)<=t)a=m;else b=m-1}return a};
   events=events.map(e=>e[1]<0?[e[0],during(e[0]),e[2],e[3]]:e);
   return {format:1,info,columns:COLUMNS,sections:names,secondColumns:['t','from','n','cpu','gpu','draws','uploadKB','bufferKB','heapMB','x','z','speed','cars','players','sections'],
    dt:dt.map(r1),cpu:all(CPU).map(r1),gpu:all(GPU).map(r1),seconds,detail:used,events,marks};
  }
 };
 return api;
}
/** The one of the game. */
export const perf=perfLog();
