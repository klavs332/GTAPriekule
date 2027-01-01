import {pedals,rawXbox} from './gamepad.js';
import {pads} from './pads.js';
// Steering wheels, pedals and shifters. A browser does not say what their axes and buttons
// are, and every maker numbers them differently, so the player shows each one once and it is
// remembered. The parts may be separate USB devices.
export const gears=['r','g1','g2','g3','g4','g5','g6','g7'];
export const actions=[
 {id:'steer',name:'Stūre',kind:'axis',say:'Pagriez stūri līdz galam pa labi un turi',then:'Tagad noliec stūri taisni'},
 {id:'gas',name:'Gāze',kind:'axis',say:'Nospied gāzi līdz galam un turi',then:'Tagad atlaid pedāli'},
 {id:'brake',name:'Bremzes',kind:'axis',say:'Nospied bremzi līdz galam un turi',then:'Tagad atlaid pedāli'},
 {id:'clutch',name:'Sajūgs',kind:'axis',say:'Nospied sajūgu līdz galam un turi',then:'Tagad atlaid pedāli'},
 {id:'up',name:'Pārnesums augstāk',say:'Nospied lāpstiņu vai kulisi: pārnesums augstāk'},
 {id:'down',name:'Pārnesums zemāk',say:'Nospied lāpstiņu vai kulisi: pārnesums zemāk'},
 {id:'g1',name:'1. pārnesums (H kulise)',say:'Ieliec kulisi 1. pārnesumā. Ja H kulises nav, spied Izlaist'},
 ...[2,3,4,5,6,7].map(n=>({id:'g'+n,name:n+'. pārnesums',say:'Ieliec kulisi '+n+'. pārnesumā'})),
 {id:'r',name:'Atpakaļgaita (H kulise)',say:'Ieliec kulisi atpakaļgaitā'},
 {id:'hand',name:'Rokasbremze',kind:'any',say:'Pavelc rokasbremzi vai nospied pogu un turi',then:'Tagad atlaid rokasbremzi'},
 {id:'enter',name:'Darbnīca vai uzpilde',say:'Nospied pogu darbnīcai un uzpildei'},
 {id:'camera',name:'Kamera',say:'Nospied pogu kamerai'},
 {id:'behind',name:'Skats atpakaļ (turēt)',kind:'any',say:'Nospied pogu skatam atpakaļ un turi',then:'Tagad atlaid pogu'},
 {id:'reset',name:'Atpakaļ uz ceļa',say:'Nospied pogu, kas noliek auto uz ceļa'},
 {id:'menu',name:'Pauze',say:'Nospied pogu pauzei'}
];
const one=v=>Math.max(0,Math.min(1,v)),fine=Number.isFinite;
const sound=b=>b&&typeof b.d==='string'&&(Number.isInteger(b.b)||Number.isInteger(b.a)&&fine(b.rest)&&fine(b.full)&&Math.abs(b.full-b.rest)>.1);
const pressed=b=>!!b&&(b.pressed||b.value>.5);

/** `list` returns what navigator.getGamepads() does, `saved` is the text `save` was given. */
export function wheel({list=pads,saved=null,save=()=>{}}={}){
 let map={},devices=[],handReady=false,on=false,asleep=false,was={},last={},task=null;
 try{const o=JSON.parse(saved);for(const {id} of actions)if(sound(o?.[id]))map[id]=o[id]}catch{}
 const device=b=>devices.find(p=>p.id===b.d);
 /** 0 to 1 for pedals and buttons, -1 to 1 for the wheel, null when the part is missing. */
 function value(id){
  const b=map[id],p=b&&device(b);if(!p)return null;
  if('b' in b)return pressed(p.buttons[b.b])?1:0;
  const x=p.axes[b.a];if(!fine(x))return null;
  // A pedal reports nothing before it is first touched, and browsers show that as an exact 0.
  // A single USB handbrake also passes through zero at half travel once awake.
  if(id!=='steer'&&x===0&&Math.abs(b.rest)>.2&&!(id==='hand'&&handReady)&&p.axes.every(v=>v===0))return 0;
  const v=(x-b.rest)/(b.full-b.rest);
  return id==='steer'?Math.max(-1,Math.min(1,v)):one((v-.03)/.94);
 }
 const store=()=>save(JSON.stringify(map));
 // --- learning one part
 const shot=()=>new Map(devices.map(p=>[p.id,{axes:[...p.axes],buttons:p.buttons.map(pressed)}]));
 function learn(now){
  const {kind}=task,first=!task.phase;
  if(task.still===null)task.still=now;
  // Gamepads the browser knows are for the menus, their buttons are not taken.
  const mine=devices.filter(p=>p.mapping!=='standard');
  for(const p of mine){
   const base=task.base.get(p.id);
   // A standalone lever can rest at zero. Its first pull is the calibration stroke.
   if(!base||task.id!=='hand'&&base.axes.every(v=>v===0)&&p.axes.some(v=>v!==0)){ // plugged in or woken just now
    task.base.set(p.id,{axes:[...p.axes],buttons:base?.buttons||p.buttons.map(pressed)});continue;
   }
   if(kind==='axis'||!first)continue;
   for(const [i,b] of p.buttons.entries()){
    if(!pressed(b))base.buttons[i]=false;else if(!base.buttons[i])return done({d:p.id,b:i});
   }
  }
  if(!kind)return;
  // Wait until everything is still, then see what has moved.
  const seen=mine.flatMap(p=>[...p.axes]);
  if(seen.length!==task.seen.length||seen.some((v,i)=>Math.abs(v-task.seen[i])>.04)){task.seen=seen;task.still=now;return}
  if(now-task.still<600)return;
  if(first){
   task.moved=mine.flatMap(p=>p.axes.map((v,a)=>({d:p.id,a,full:v,by:Math.abs(v-task.base.get(p.id).axes[a])}))).filter(m=>m.by>.3);
   if(task.moved.length)task.phase=1;
   return;
  }
  const back=task.moved.map(m=>({...m,rest:device(m)?.axes[m.a]??m.full})).map(m=>({...m,by:Math.abs(m.full-m.rest)})).sort((x,y)=>y.by-x.by)[0];
  if(back.by<.3)return;
  let {d,a,rest,full}=back;
  if(task.id==='steer'&&Math.abs(rest)<.08)rest=0;
  done({d,a,rest,full});
 }
 function done(b){
  const {id,then}=task;
  // One button does one thing.
  if('b' in b)for(const k in map)if(map[k].d===b.d&&map[k].b===b.b)delete map[k];
  if(id==='hand')handReady=false;
  map[id]=b;task=null;store();last[id]=null;then?.(id);
 }
 return {
  actions,value,
  get on(){return on},
  get task(){return task&&{id:task.id,phase:task.phase}},
  get known(){return !!(map.steer||map.gas||map.hand)},
  get names(){return devices.filter(p=>p.mapping!=='standard'||Object.values(map).some(b=>b.d===p.id)).map(p=>p.id.replace(/\s*\((?=.*(vendor|gamepad)).*$/i,''))},
  bound:id=>!!map[id],
  /** Which axis steers and which way it counts: a wheel shown to the game anew may count the other way. */
  get facing(){const b=map.steer;return b&&Number.isInteger(b.a)?{axis:b.d+'|'+b.a,sign:Math.sign(b.full-b.rest)}:null},
  get shifts(){return !!(map.up||map.down||gears.some(g=>map[g]))},
  rest(){on=false},
  sleep(){asleep=true;devices=[]},
  /** Waits for the player to move or press the part `id`; `then` is called when it is known. */
  teach(id,then){const a=actions.find(a=>a.id===id);task={id,kind:a.kind,then,phase:0,base:shot(),seen:[],still:null}},
  cancel(){task=null},
  forget(id){if(id)delete map[id];else map={};store()},
  /** Once a frame. Returns {pressed: ids pressed since the last look, lost: a part in use was unplugged,
   * took: the wheel took over from whatever was in use}. */
  poll(now){
   const out={pressed:new Set(),lost:false,took:false};
   let all=[];try{all=[...list()].filter(p=>p&&p.connected!==false&&!rawXbox(p))}catch{}
   devices=all;
   if(map.hand){
    const p=device(map.hand);
    if(!p)handReady=false;
    else if(!handReady&&p.axes.some(v=>v!==0))handReady=true;
   }
   if(task){learn(now);return out}
   const waking=asleep;asleep=false;
   for(const {id,kind} of actions){
    if(!map[id])continue;
    const v=value(id);
    if(v===null){if(on&&last[id]!=null&&!waking&&kind==='axis')out.lost=true;last[id]=null;continue}
    // Turning the wheel or a pedal takes over from the keys. A shifter works beside any of them.
    if(last[id]==null)last[id]=was[id]=v;else if(Math.abs(v-last[id])>.06){last[id]=v;if(kind==='axis'){out.took||=!on;on=true}}
    if(kind)continue;
    if(v&&!was[id])out.pressed.add(id);was[id]=v;
   }
   if(out.lost)on=false;
   return out;
  },
  /** The gear the H-pattern stands in, 0 between the gears, null without such a shifter. */
  get lever(){
   if(!gears.some(g=>map[g]&&device(map[g])))return null;
   const g=gears.find(g=>value(g));return !g?0:g==='r'?-1:Number(g[1]);
  },
  /** A separate handbrake works alongside keys or a gamepad without taking over steering. */
  drive(speed,manual,other=null,burns=false){
   if(task||!devices.length)return other;
   const hand=value('hand')>.3;
   if(!on)return hand&&other?{...other,hand:true}:other;
   const turn=value('steer')||0;
   return {...pedals(value('gas')||0,value('brake')||0,speed,manual,burns),left:turn<0?-turn:0,right:turn>0?turn:0,
    ...(map.steer?{wheel:turn}:{}),clutch:value('clutch')||0,hand:hand||!!other?.hand};
  }
 };
}
