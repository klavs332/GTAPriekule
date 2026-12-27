// Cik videokartei maksā katra ainas daļa: laiks, zīmējumi un trijstūri vienā kadrā, dārgākais pirmais.
//   node tools/shot.mjs tools/izmaksas.js .work/izmaksas "season=ultraplus&spot=centrs" "spot=liepajas" ...
// season: poor, light, medium, full = Parasta, ultra, ultraplus; ar winter vai rain kopā, piemēram, rainultraplus.
// spot: vieta no SPOTS vai x=&z=&dir=; mode=1 ir vadītāja vieta; w=&h= bildes izmērs; hour=, rain=; frames= mērāmie kadri; full=1 rāda visas rindas.
// Laiku dod videokartes taimeris. Linux bez videokartes zīmē procesors, un laiks ir ap to pašu darbu, tikai daudz lēnāk: tur salīdzini
// tikai "bija, ir" vienā datorā, un nekas cits tikmēr nedrīkst strādāt. Bilde blakus ir attēla salīdzināšanai (tools/starpiba.mjs).
import {car,surface} from '../src/town.js';
import {makeWorld} from '../src/world.js';
import {setHour,setRain} from '../src/night.js';
import {cardName} from '../src/device.js';
import {skyTime} from '../src/light.js';
const SPOTS={centrs:[-240,-180,.6],liepajas:[-180,-840,.6],dzirnavu:[120,600,.6],ligo:[2100,-1300,.6],vainode:[5508,673,.6],bunka:[-4777,-5975,.6],purmsati:[-3094,2944,.6]};
const log=body=>fetch('/log',{method:'POST',body}),sleep=ms=>new Promise(r=>setTimeout(r,ms));
let world,canvas;
/** Atbildes videokarte dod vēlāk, tāpēc pieprasījumus sakrāj un nolasa beigās. */
function clock(gl){
 const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2'),open=[];
 // Bez taimera pēc katras daļas nolasa vienu pikseli no savas mazas bildes: atbilde nāk tikai tad, kad viss pirms tās ir uzzīmēts.
 const own=gl.createFramebuffer(),dot=gl.createTexture(),pixel=new Uint8Array(4),bound=gl.getParameter(gl.TEXTURE_BINDING_2D),target=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
 gl.bindTexture(gl.TEXTURE_2D,dot);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindTexture(gl.TEXTURE_2D,bound);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,own);gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,dot,0);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,target);
 const wait=()=>{const was=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,own);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,was)};
 return {ok:!!ext,
  time(work,done){
   if(!ext){wait();const from=performance.now();work();wait();return done(performance.now()-from)}
   const q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
   try{work()}finally{gl.endQuery(ext.TIME_ELAPSED_EXT);open.push([q,done])}
  },
  async settle(){
   gl.flush();
   for(const [q,done] of open){
    for(let i=0;!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)&&i<4000;i++)await sleep(5);
    done(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q);
   }
   open.length=0;
  }};
}
export async function render(q){
 const n=(k,d)=>q.has(k)?Number(q.get(k)):d;
 if(!world){canvas=document.createElement('canvas');document.body.append(canvas);world=await makeWorld(canvas)}
 const {renderer,camera}=world.debug,gl=renderer.getContext(),timer=clock(gl),W=n('w',960),HH=n('h',540),frames=n('frames',5);
 setHour(n('hour',13));const wet=n('rain',/lietus/.test(location.search)?1:0);setRain(wet,wet);
 skyTime.hold(100); // mākoņi stāv, citādi to ēnas katrā bildē ir citur
 const [x,z,dir]=SPOTS[q.get('spot')||'centrs']||[0,0,0];Object.assign(car,{x:n('x',x),z:n('z',z),dir:n('dir',dir),speed:0});
 world.reset();while(world.view().mode!==n('mode',0))world.cycle();
 const draw=dt=>world.draw(dt,surface().type,0,0,0);
 world.resize(120,50,1);for(let i=0;i<60;i++){draw(.03);if(!(i%6))await sleep(20)} // zeme, zāle, ēnas un atspulgi nostājas vietā
 world.resize(W,HH,1);for(let i=0;i<10;i++)draw(.03);
 for(let i=0;i<100&&!world.near;i++){draw(0);await sleep(50)}
 const whole=[];
 for(let i=0;i<frames;i++){timer.time(()=>draw(.13),ms=>whole.push(ms));await timer.settle()}
 const direct=renderer.renderBufferDirect,rows=new Map();let count=0,tri=0;
 renderer.renderBufferDirect=function(view,scene,geometry,material,object,group){
  const pass=scene===null?'ēnas':view===camera?'skats':material.isShaderMaterial&&!object.parent?.parent?'pilnekrāns':'citi skati';
  let node=object;while(node.parent&&!node.parent.isScene&&!node.userData.source)node=node.parent;
  const name=pass==='pilnekrāns'?(/uniform[^;]*;\s*(?:uniform[^;]*;\s*)*/.exec(material.fragmentShader)?.[0]||'').match(/\w+(?=[;,\[])/g)?.slice(0,5).join(',')+' '+(renderer.getRenderTarget()?.width||'ekrāns'):node.userData.source||node.name||material.name||material.type+' '+String(material.customProgramCacheKey?.()||'').slice(-40).replace(/\s+/g,' ');
  const key=pass+' / '+name,row=rows.get(key)||{ms:0,calls:0,tri:0};rows.set(key,row);
  const {render}=renderer.info,c=render.calls,t=render.triangles;
  timer.time(()=>direct.call(this,view,scene,geometry,material,object,group),ms=>{row.ms+=ms});
  row.calls+=render.calls-c;row.tri+=render.triangles-t;count+=render.calls-c;tri+=render.triangles-t;
 };
 try{for(let i=0;i<frames;i++){draw(.13);await timer.settle()}}finally{renderer.renderBufferDirect=direct}
 whole.sort((a,b)=>a-b);const list=[...rows].sort((a,b)=>b[1].ms-a[1].ms||b[1].calls-a[1].calls),sum=list.reduce((s,[,r])=>s+r.ms,0)/frames;
 await log(`${q}, ${cardName()||'nezināma videokarte'}\n${renderer.domElement.width}x${renderer.domElement.height}, kadrs ${whole.length?whole[whole.length>>1].toFixed(2)+' ms (vidējais no '+frames+')':'?'}, daļas kopā ${sum.toFixed(2)} ms, ${(count/frames).toFixed(0)} zīmējumi, ${(tri/frames/1000).toFixed(0)} tūkst. trijstūru\n`+
  list.slice(0,q.has('full')?999:22).map(([k,r])=>`${(r.ms/frames).toFixed(2).padStart(9)} ms ${(r.calls/frames).toFixed(1).padStart(6)} zīm. ${(r.tri/frames/1000).toFixed(1).padStart(7)} tk  ${k}`).join('\n')+'\n');
 draw(0);return canvas;
}
