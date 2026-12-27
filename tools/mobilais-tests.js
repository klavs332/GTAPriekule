// Runs in the page of tools/mobilais-tests.mjs, before the game. The car drives the same stretch again and again, and only the draw calls change.
// Leaving draws out would also leave out their pixels, and the gain would look larger than joining can give. So there are pairs:
// in the first of a pair every repeat is still sent to the graphics card in full, but as one triangle, in the second it is not sent.
// Both show the same picture. What lies between them is the price of the draw calls alone.
{
const MODES=['parasti','šeideris, kontrole','šeideris, apvienots','materiāls, kontrole','materiāls, apvienots'],ROUNDS=8,BLOCK=2200,DROP=400,WARM=7000,SPEED=14,CARS=5,KINDS=['bmw','golf','s4','golf3','audi80'],
 STREET=[[-184.37,-848.78],[-262.04,-933.68],[-291.78,-966.17],[-308.09,-984.01],[-319.92,-996.94],[-353.84,-1034.01],[-356.66,-1037.09],[-413.5,-1099.23],[-426.47,-1113.4],[-540.03,-1234.01],[-579.01,-1275.41],[-586.91,-1283.8],[-633.29,-1336.36]]; // Liepājas iela, along the blocks of flats
const quick=location.hash==='#isi',rounds=quick?1:ROUNDS;
// A storage of its own: nothing here may reach the career of the player, and every run starts alike.
const box=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem(k,v){m.set(String(k),String(v))},removeItem(k){m.delete(k)},clear(){m.clear()},key:i=>[...m.keys()][i]??null,get length(){return m.size}}};
for(const name of ['localStorage','sessionStorage'])Object.defineProperty(window,name,{configurable:true,value:box()});
for(const [k,v] of [['priekule.sturesana','pogas'],['priekule.name','Tests'],['priekule.ekrans','60']])localStorage.setItem(k,v);
const load=window.fetch.bind(window);
window.fetch=(url,options)=>{const m=/^\/d\/([\w-]+)$/.exec(String(url));return m&&FILES.has(m[1])?load('d/'+FILES.get(m[1])+'.bin',{signal:options?.signal}):Promise.resolve(new Response('',{status:404}))};
navigator.sendBeacon=()=>true; // these odd frames do not belong to the statistics of the players
window.WebSocket=class extends EventTarget{constructor(){super();this.readyState=3}send(){}close(){}};
// Cars and scenes that nobody will see would be fetched in the middle of the drive.
Object.defineProperty(window,'loadBackground',{configurable:true,get:()=>()=>Promise.resolve(),set(){}});
try{history.replaceState(null,'','#brauc')}catch{location.hash='brauc'}

let work=0;const raf=window.requestAnimationFrame.bind(window);
window.requestAnimationFrame=f=>raf(now=>{const from=performance.now();try{f(now)}finally{work+=performance.now()-from}});

const $=id=>document.getElementById(id);
const tests=window.__tests={on:false,mode:0,cars:0,others:()=>[]};
let plan=[],step=-1,since=0,last=null,line=null,got=[],drawn=0,renderer=null,level='',model='',platform='',ended=false,idle=[],seen=0;
// The pace of the screen itself, while the start page stands still.
{let was=null;const see=now=>{if(was!==null)idle.push(now-was);was=now;if(!$('tStart')?.hidden)raf(see)};raf(see)}
const shuffled=l=>{l=[...l];for(let i=l.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l};
function makePlan(){
 for(const cars of [0,CARS]){
  plan.push({cars,mode:0,ms:quick?3000:WARM,warm:true});
  for(let r=0;r<rounds;r++)for(const mode of shuffled([0,1,2,3,4]))plan.push({cars,mode,round:r,ms:BLOCK,gaps:[],work:0,frames:0,draws:0});
 }
}
/** Skips or shrinks the repeats of one shader or one material within one pass. */
function hook(r){
 renderer=r;const draw=r.renderBufferDirect,gl=r.getContext(),ids=new WeakMap(),kinds=new Map(),same=new Set(),alike=new Set();let next=1,view=null,frame=-1,tiny=false;
 const calls=[['drawElements',1],['drawArrays',2],['drawElementsInstanced',1],['drawArraysInstanced',2]];
 for(const [k,at] of calls){const f=gl[k];gl[k]=function(...a){drawn++;if(tiny)a[at]=Math.min(3,a[at]);return f.apply(gl,a)}}
 const id=o=>{let v=ids.get(o);if(!v)ids.set(o,v=next++);return v};
 const kind=g=>{let v=ids.get(g);if(!v){const k=Object.entries(g.attributes).map(([k,a])=>k+a.itemSize+a.array.constructor.name+a.normalized).sort().join()+!!g.index;if(!kinds.has(k))kinds.set(k,next++);ids.set(g,v=kinds.get(k))}return v};
 r.renderBufferDirect=function(c,s,g,m,o,group){
  const now=r.info.render.frame,mode=tests.mode;if(c!==view||now!==frame){view=c;frame=now;same.clear();alike.clear()}
  let a=false,b=false;
  if(o.isMesh&&!o.isInstancedMesh&&!g.isInstancedBufferGeometry&&!o.isSkinnedMesh&&!m.transparent){
   const p=r.properties.get(m).currentProgram,shader=((p?id(p):0)*4096+kind(g))*64+(o.receiveShadow?1:0)+(o.renderOrder*8|0)*2,material=shader*65536+id(m);
   a=same.has(material);b=alike.has(shader);same.add(material);alike.add(shader)}
  const repeat=mode>2?a:mode&&b;
  if(repeat&&!(mode&1))return;
  tiny=repeat;try{return draw.call(this,c,s,g,m,o,group)}finally{tiny=false}};
}
function makeLine(){
 const legs=[];let all=0;
 for(let i=1;i<STREET.length;i++){const [a,b]=STREET[i-1],[c,d]=STREET[i],n=Math.hypot(c-a,d-b);legs.push([all,n,a,b,c,d]);all+=n}
 return m=>{const at=(m+all)%all,[s,n,a,b,c,d]=legs.findLast(l=>l[0]<=at),k=(at-s)/n;return {x:a+(c-a)*k,z:b+(d-b)*k,dir:Math.atan2(c-a,b-d)}};
}
tests.frame=(now,car,world)=>{
 if(!line){line=makeLine();hook(world.debug.renderer);makePlan();since=now;step=0;tests.on=true;tests.mode=0;tests.cars=0}
 if(ended)return;
 let p=plan[step];
 if(last!==null&&now>last&&!p.warm&&last-since>=DROP){p.gaps.push(now-last);p.work+=work;p.draws+=drawn;p.frames++}
 work=drawn=0;last=now;
 // The cars of others are made ready one by one. Without them the second half would measure the first again.
 const seeing=()=>Array.from({length:p.cars},(_,i)=>world.peer(1000+i)).filter(o=>o?.group.visible).length,want=Math.min(p.cars,level.includes('ātra')?3:5);
 if(now-since>=p.ms&&!(p.warm&&p.cars&&seeing()<want&&now-since<30000)){if(p.warm&&p.cars)seen=seeing();since=now;step++;p=plan[step];if(!p){ended=true;tests.mode=0;tests.cars=0;car.speed=0;setTimeout(finish,50);return}tests.mode=p.mode;tests.cars=p.cars}
 const at=(now-since)%BLOCK/1000*SPEED;Object.assign(car,line(at),{speed:SPEED});
 tests.others=()=>Array.from({length:tests.cars},(_,i)=>({id:1000+i,name:'Bots '+(i+1),kind:KINDS[i],color:undefined,rust:0,neon:undefined,height:0,doing:0,...line(at+10+i*9),speed:SPEED,steer:0,slip:0,braking:false,hand:false,popping:false}));
 const left=plan.slice(step).reduce((s,q)=>s+q.ms,0)-(now-since);$('tNow').textContent='Tests '+(step+1)+' / '+plan.length+', atlikušas '+Math.max(1,Math.ceil(left/1000))+' s. Ekrānu neaiztiec.';
};
// The phone switched to another app or was locked: the times are of no use.
document.addEventListener('visibilitychange',()=>{if(document.hidden&&tests.on&&!ended){ended=true;tests.mode=0;$('tNow').textContent='Tests pārtraukts, jo lapa bija aizvērta. Pārlādē lapu un sāc vēlreiz.'}});

const mean=l=>l.reduce((a,b)=>a+b,0)/l.length;
/** Without the longest frames: those are streets being prepared. */
const usual=l=>mean([...l].sort((a,b)=>a-b).slice(0,Math.max(1,Math.ceil(l.length*.95))));
const spread=l=>l.length<2?NaN:Math.sqrt(l.reduce((s,v)=>s+(v-mean(l))**2,0)/(l.length-1)/l.length);
const n=(v,d=1)=>Number.isFinite(v)?v.toFixed(d).replace('.',','):'–';
const pm=(v,e)=>n(v,2)+' ms (±'+n(e,2)+')';
function part(cars){
 const list=plan.filter(p=>!p.warm&&p.cars===cars&&p.gaps.length>5),of=m=>list.filter(p=>p.mode===m);
 const rows=MODES.map((name,m)=>{const l=of(m);return {name,frame:mean(l.map(p=>usual(p.gaps))),work:mean(l.map(p=>p.work/p.frames)),draws:mean(l.map(p=>p.draws/p.frames))}});
 const pair=(control,joined)=>{const d=[],w=[];for(let r=0;r<rounds;r++){const a=list.find(p=>p.round===r&&p.mode===control),b=list.find(p=>p.round===r&&p.mode===joined);if(a&&b){d.push(usual(a.gaps)-usual(b.gaps));w.push(a.work/a.frames-b.work/b.frames)}}return {frame:mean(d),frameErr:spread(d),work:mean(w),workErr:spread(w)}};
 return {rows,shader:pair(1,2),material:pair(3,4)};
}
function device(){
 const ua=navigator.userAgent,gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info'),size=gl.drawingBufferWidth+'×'+gl.drawingBufferHeight;
 const ipad=/iPad/.test(ua)||/Macintosh/.test(ua)&&navigator.maxTouchPoints>1,ios=ipad||/iPhone/.test(ua),system=ios?(ipad?'iPad':'iPhone')+', Safari '+(/Version\/([\d.]+)/.exec(ua)?.[1]||'?'):platform||/Android [\d.]+/.exec(ua)?.[0]||'dators';
 return {name:$('tModel').value.trim()||model||'nav norādīts',system,card:String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)),screen:screen.width+'×'+screen.height+' @'+devicePixelRatio,size,cores:navigator.hardwareConcurrency||'?',memory:navigator.deviceMemory||'?',multi:gl.getExtension('WEBGL_multi_draw')?'ir':'nav',ua};
}
function finish(){
 const calm=idle.slice(5).sort((a,b)=>a-b),tick=calm[calm.length>>1]||1000/60,parts=[['Viens pats',part(0)],['Ar citiem auto ('+seen+')',part(CARS)]],d=device(),out=[],lines=[];
 for(const [name,p] of parts){
  const normal=p.rows[0],control=p.rows[1],capped=[tick,1000/120,1000/90,1000/60].some(t=>Math.abs(control.frame/t-1)<.05),gain=capped?p.shader.work:p.shader.frame,err=capped?p.shader.workErr:p.shader.frameErr,share=gain/normal.frame*100;
  const sure=!Number.isNaN(err)&&gain>2*err;
  const verdict=!sure?'Ieguvumu nevar atšķirt no mērījuma izkliedes.':share>=5?'Apvienot ir vērts.':'Ieguvums ir par mazu.';
  lines.push({name,verdict,share,gain,capped,normal,p});
  out.push('',name+': '+verdict,'Parasti: '+n(1000/normal.frame,0)+' FPS, kadrs '+n(normal.frame,2)+' ms, procesors '+n(normal.work,2)+' ms, zīmējumi '+n(normal.draws,0),
   'Apvienojot vienu šeideri: kadrs īsāks par '+pm(p.shader.frame,p.shader.frameErr)+', procesors par '+pm(p.shader.work,p.shader.workErr)+', zīmējumi '+n(control.draws,0)+' → '+n(p.rows[2].draws,0),
   'Apvienojot vienu materiālu: kadrs īsāks par '+pm(p.material.frame,p.material.frameErr)+', procesors par '+pm(p.material.work,p.material.workErr)+', zīmējumi '+n(p.rows[3].draws,0)+' → '+n(p.rows[4].draws,0),
   capped?'Ekrāna griesti sasniegti, tāpēc skaties procesora laiku.':'Ekrāna griesti nav sasniegti, tāpēc skaties kadra laiku.');
 }
 const text=['Priekules zīmējumu tests '+BUILD,'Ierīce: '+d.name+', '+d.system,'Videokarte: '+d.card,'Ekrāns: '+d.screen+', ap '+n(1000/tick,0)+' Hz, bilde '+d.size+', grafika '+level,'Kodoli '+d.cores+', atmiņa '+d.memory+' GB, multi_draw '+d.multi,...out,'',d.ua].join('\n');
 tests.result={text,parts:lines};
 $('tCards').replaceChildren(...lines.map(l=>{const a=document.createElement('article'),h=document.createElement('h2'),b=document.createElement('b'),q=document.createElement('p');h.textContent=l.name;b.textContent=l.verdict;q.textContent=n(1000/l.normal.frame,0)+' FPS. Ieguvums '+n(l.gain,2)+' ms jeb '+n(l.share,1)+' % no kadra'+(l.capped?' (procesora laiks)':'')+'.';a.append(h,b,q);return a}));
 $('tText').value=text;$('tNow').hidden=true;$('tEnd').hidden=false;$('tests').className='page';
}
tests.level=v=>{level=v};
tests.ready=go=>{
 navigator.userAgentData?.getHighEntropyValues?.(['model','platformVersion']).then(v=>{model=v.model||'';platform=v.platform+' '+v.platformVersion;if(!$('tModel').value)$('tModel').value=model}).catch(()=>{});
 $('tGo').onclick=()=>{$('tStart').hidden=true;$('tests').className='bar';$('tNow').hidden=false;$('tNow').textContent='Ielādē spēli. Pēc tam tests sāksies pats.';navigator.wakeLock?.request('screen').catch(()=>{});go()};
 $('tCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('tText').value);$('tCopy').textContent='Nokopēts'}catch{$('tText').focus();$('tText').select();$('tCopy').textContent='Iezīmēts, nokopē ar roku'}};
 $('tAgain').onclick=()=>location.reload();
};
// Panels of the game that open by themselves would stop the car.
setInterval(()=>{if(ended)return;const over=$('overlay');if($('load')?.hidden&&over&&!over.hidden)[...over.children].find(e=>!e.hidden)?.querySelector('[data-close],#newsDone,.gold')?.click()},700);
}
