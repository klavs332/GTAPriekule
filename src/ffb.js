// Force feedback for steering wheels. The Gamepad API cannot push a wheel, WebHID (Chrome and Edge on a
// computer) can: MOZA bases and many others take the forces of the USB standard "PID" (usage page 0x0F).
// The numbers of the reports differ between wheels and Windows does not tell their names, so every
// report is recognised by the fields it has.
const P=0x0f0000,U={block:P|0x22,duration:P|0x50,gain:P|0x52,directed:P|0x56,magnitude:P|0x70,period:P|0x72,phase:P|0x71,offset:P|0x6f,
 constant:P|0x26,start:P|0x79,stop:P|0x7b,loops:P|0x7c,power:P|0x7e,enable:P|0x97,halt:P|0x99,reset:P|0x9a,loaded:P|0x8c,pool:P|0x80};
// More than this and a wheel let go could start to swing: found by simulating one whose push arrives 40 to 60 ms late.
export const MOST=.55;
const X=0x010030,ORDINAL=0x0a,LAST=2000,AGAIN=800,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const usagesOf=i=>i.isRange?Array.from({length:Math.min(256,i.usageMaximum-i.usageMinimum+1)},(_,n)=>i.usageMinimum+n):[...i.usages||[]];

/** One report: its fields with their place in it. */
function layout(report){
 let bit=0;const fields=[];
 for(const i of report.items||[]){
  const usages=usagesOf(i),{reportSize:size,reportCount:count,logicalMinimum:min,logicalMaximum:max}=i;
  if(!i.isConstant&&usages.length){
   // A choice from a list: the value is the place in it. Windows gives the list in any order, the standard goes upwards.
   if(i.isArray||count===1&&size>1&&usages.length>1)fields.push({bit,size,min,max,choice:usages.sort((a,b)=>a-b)});
   else for(let n=0;n<count;n++)fields.push({bit:bit+n*size,size,min,max,usage:usages[Math.min(n,usages.length-1)],exponent:i.unitExponent||0,timed:!!i.unitFactorTimeExponent});
  }
  bit+=size*count;
 }
 const has=u=>fields.some(f=>f.usage===u||f.choice?.includes(u));
 return {id:report.reportId,bytes:Math.ceil(bit/8),fields,has,get:u=>fields.find(f=>f.usage===u||f.choice?.includes(u))};
}
function put(data,{bit,size},value){
 let v=BigInt.asUintN(size,BigInt(Math.round(value)));
 for(let n=0;n<size;n++,v>>=1n){const at=bit+n;if(v&1n)data[at>>3]|=1<<(at&7);else data[at>>3]&=~(1<<(at&7))}
}
function take(data,{bit,size}){let v=0;for(let n=0;n<size;n++)if(data[(bit+n)>>3]>>((bit+n)&7)&1)v+=2**n;return v}

/** The reports needed for a constant force, or null when the device cannot do it. */
export function reports(collections){
 const found={outputReports:new Map(),featureReports:new Map()};
 // Elsewhere than on Windows the parts of a report are spread over nested collections; the outer one has them all.
 const walk=list=>{for(const c of list||[]){
  for(const kind in found)for(const r of c[kind]||[]){const l=layout(r),old=found[kind].get(l.id);if(!old||l.fields.length>old.fields.length)found[kind].set(l.id,l)}
  walk(c.children);
 }};
 walk(collections);
 const out=[...found.outputReports.values()],feature=[...found.featureReports.values()],kinds=r=>r.fields.some(f=>f.choice?.some(u=>u>=U.constant&&u<=(P|0x43)));
 const set={
  effect:out.find(r=>r.has(U.block)&&r.has(U.duration)),
  force:out.find(r=>r.has(U.block)&&r.has(U.magnitude)&&!r.has(U.period)&&!r.has(U.phase)&&!r.has(U.offset)),
  run:out.find(r=>r.has(U.block)&&r.has(U.start)),
  control:out.find(r=>r.has(U.enable)),power:out.find(r=>r.has(U.power)),
  pool:feature.find(r=>r.has(U.pool)),create:feature.find(kinds),loaded:feature.find(r=>r.has(U.block)&&r.has(U.loaded))};
 if(!set.effect||!set.force||!set.run||!set.create||!set.loaded)return null;
 return set.force.get(U.magnitude).min<0?set:null;
}
/** The bytes of a report. `values` are [usage, value]; a listed usage is chosen with true. */
export function bytes(report,values){
 const data=new Uint8Array(report.bytes);
 for(const [u,value] of values){
  const f=report.get(u);if(!f)continue;
  // A switch is one bit. MOZA gives it the range 0 to 0, so held to its range it could never be turned on.
  put(data,f,f.choice?(f.min||(f.max?0:1))+f.choice.indexOf(u):f.size===1?(value?1:0):Math.max(f.min,Math.min(f.max,value===true?1:value)));
 }
 return data;
}
// Logitech wheels of this list do not follow the standard. They take seven bytes instead, as in Linux hid-lg4ff.
const LOGITECH=new Set([0xc294,0xc298,0xc299,0xc29a,0xc29b,0xc24f]);
function logitech(d){
 if(d.vendorId!==0x046d||!LOGITECH.has(d.productId))return null;
 const rep=d.collections.flatMap(c=>c.outputReports||[])[0];
 return rep?{classic:true,id:rep.reportId}:null;
}
const share=(f,part)=>f.min+(f.max-f.min)*part;

/**
 * `turned` returns where the wheel is, -1 to 1 or null, `facing` the axis it is read from and which way that counts.
 * The way of the push is remembered for that axis. On another axis it is unknown, and a wrong one would make the
 * damping drive the wheel to its end, so there is no force until it is found out again: state 'check'. `saved`/`save` keep the settings as text.
 * `state`: 'none' (this browser cannot), 'off', 'busy', 'on', or what went wrong: 'wheel', 'unsupported', 'still', 'failed', 'check'.
 */
export function ffb({hid=globalThis.navigator?.hid,turned=()=>null,facing=()=>({axis:'-',sign:1}),saved=null,save=()=>{},wait=sleep,changed=()=>{}}={}){
 let set={on:false,strength:.4,way:0,axis:'',wheel:''},state=hid?'off':'none',device=null,r=null,block=0,playing=false,since=0,last=null,sending=false,model='';
 try{const o=JSON.parse(saved);if(o&&typeof o==='object')set={on:o.on===true,strength:Number.isFinite(o.strength)?Math.max(.1,Math.min(MOST,o.strength)):.4,way:o.way===1||o.way===-1?o.way:0,axis:String(o.axis||''),wheel:String(o.wheel||'')}}catch{}
 const store=()=>save(JSON.stringify(set)),to=s=>{state=s;changed()},nameOf=d=>d.vendorId+':'+d.productId;
 const send=(rep,values)=>device.sendReport(rep.id,bytes(rep,values));
 const seven=(...b)=>device.sendReport(r.id,Uint8Array.from({length:7},(_,i)=>b[i]||0));
 const level=v=>{
  if(r.classic){const x=Math.max(0,Math.min(255,Math.round(128+v*127)));return x===128?seven(0x13):seven(0x11,8,x,0x80)}
  const f=r.force.get(U.magnitude);return send(r.force,[[U.block,block],[U.magnitude,v>=0?v*f.max:v*-f.min]])};
 const start=()=>r.classic?Promise.resolve():send(r.run,[[U.block,block],[U.start,true],[U.loops,1]]),halt=()=>r.classic?seven(0x13):send(r.run,[[U.block,block],[U.stop,true]]);
 async function prepare(){
  if(!device.opened)await device.open();
  // Its own pull to the middle would fight the game's.
  if(r.classic){await seven(0xf5);await level(0);block=1;last=0;playing=false;return}
  if(r.control){
   for(const u of [U.reset,U.halt,U.enable]){await send(r.control,[[u,true]]);await wait(60)}
  }
  if(r.power)await send(r.power,[[U.power,r.power.get(U.power).max]]);
  // Working drivers ask how much room there is before they create an effect.
  if(r.pool)await device.receiveFeatureReport(r.pool.id).catch(()=>{});
  const kind=r.create.get(U.constant)||r.create.fields.find(f=>f.choice);
  await device.sendFeatureReport(r.create.id,bytes(r.create,[[kind.choice.includes(U.constant)?U.constant:kind.choice[0],true]]));
  block=0;
  for(let n=0;n<20&&!block;n++){
   await wait(15);
   const view=await device.receiveFeatureReport(r.loaded.id);let got=new Uint8Array(view.buffer,view.byteOffset,view.byteLength);
   if(r.loaded.id&&got[0]===r.loaded.id)got=got.subarray(1); // the number of the report comes first
   const f=r.loaded.get(U.loaded),status=f.choice?f.choice[take(got,f)-f.min]:take(got,f)?U.loaded:0;
   if(status===U.loaded)block=take(got,r.loaded.get(U.block));
  }
  if(!block)throw Error('no room for the effect');
  const e=r.effect,long=e.get(U.duration),direct=e.get(U.directed),compass=e.fields.find(f=>f.usage>>>16===ORDINAL);
  // The force ends by itself after two seconds, should the game ever stop answering.
  const values=[[U.block,block],[U.constant,true],[U.duration,LAST*(long.timed?10**(-3-long.exponent):1)],[U.gain,e.get(U.gain)?.max||0]];
  if(direct)values.push([U.directed,1]);else values.push([X,1]);
  const effect=bytes(e,values);if(direct&&compass)put(effect,compass,share(compass,.25));
  await device.sendReport(e.id,effect);
  await level(0);last=0;playing=false;
 }
 /** Which way does a push turn this wheel? A wrong guess would throw it to the side. */
 async function feelOut(){
  // Hands on the wheel, or a wheel still rolling, would give a wrong answer.
  const steady=async()=>{
   let was=null,calm=0;
   for(let n=0;n<80;n++){const v=turned();calm=v!==null&&was!==null&&Math.abs(v-was)<.002?calm+1:0;was=v;if(calm>3)return v;await wait(50)}
   return null};
  const nudge=async push=>{
   const was=await steady();if(was===null)return 0;
   await level(push);await start();let by=0;
   for(let n=0;n<16&&Math.abs(by)<.03;n++){await wait(25);by=(turned()??was)-was}
   await level(0);await halt();await wait(200);
   return Math.abs(by)>=.012?Math.sign(by*push):0;
  };
  const f=facing();if(!f||turned()===null&&await steady()===null)return 'wheel';
  for(const push of [.16,-.16,.3,-.3,.5]){
   // Only believed when a push back turns it back.
   const way=await nudge(push);if(!way||await nudge(-push)!==way)continue;
   const now=facing();if(now?.axis!==f.axis||now.sign!==f.sign)return 'still';
   set.way=way*f.sign;set.axis=f.axis;return '';
  }
  return 'still';
 }
 async function use(d,ask){
  device=d;model=d.productName||'';r=logitech(d)||reports(d.collections);
  if(!r){device=null;return to('unsupported')}
  to('busy');
  try{
   await prepare();
   if(set.wheel!==nameOf(d)||!set.way||ask){set.way=0;const bad=await feelOut();if(bad){await close();return to(bad)}}
   set.wheel=nameOf(d);set.on=true;store();to('on');
  }catch(e){console.warn('Force feedback:',e);await close();to('failed')}
 }
 async function close(){
  const d=device;playing=false;if(!d)return;
  try{if(d.opened&&block)await halt();if(d.opened&&r?.control)await send(r.control,[[U.halt,true]])}catch{}
  device=null;block=0;try{await d.close()}catch{}
 }
 hid?.addEventListener?.('disconnect',e=>{if(e.device===device){device=null;block=0;playing=false;to('off')}});
 const api={
  get state(){return state},get strength(){return set.strength},get way(){return set.way},get model(){return model},
  /** Has to be called from a click: the browser asks the player to choose the wheel. */
  async connect(){
   if(!hid||state==='busy')return;
   if(turned()===null)return to('wheel');
   let list=[];try{list=await hid.requestDevice({filters:[{usagePage:1,usage:4},{usagePage:1,usage:5},{usagePage:2},{usagePage:15}]})}catch{}
   if(!list.length)return;
   await close();await use(list.find(d=>logitech(d)||reports(d.collections))||list[0],true);
  },
  /** The wheel allowed the last time, without asking again. */
  async resume(){
   if(!hid||!set.on||!set.way||state==='busy'||state==='on')return;
   let list=[];try{list=await hid.getDevices()}catch{}
   const d=list.find(d=>nameOf(d)===set.wheel&&(logitech(d)||reports(d.collections)));if(!d)return;
   const f=facing();if(f&&f.axis!==set.axis){model=d.productName||'';return to('check')}
   await use(d,false);
  },
  async off(){set.on=false;store();await close();to('off')},
  set strength(v){set.strength=Math.max(.1,Math.min(MOST,v));store()},
  /** `force` -1 to 1, positive turns the wheel to the right. Called once a frame. */
  push(now,force){
   if(state!=='on'||sending)return;
   const f=facing();if(!f||turned()===null)return api.rest();
   if(f.axis!==set.axis){close();return to('check')}
   const v=Math.max(-1,Math.min(1,Number.isFinite(force)?force:0))*set.strength*set.way*f.sign,again=!playing||now-since>AGAIN;
   if(!again&&Math.abs(v-last)<.002)return;
   sending=true;last=v;if(again){playing=true;since=now}
   level(v).then(()=>again&&playing?start():0).catch(()=>{close();to('failed')}).finally(()=>{sending=false});
  },
  /** Lets go of the wheel at once. */
  rest(){
   if(!playing||!device)return;
   playing=false;last=0;level(0).then(()=>playing?0:halt()).catch(()=>{});
  }
 };
 hid?.addEventListener?.('connect',()=>api.resume());
 return api;
}
