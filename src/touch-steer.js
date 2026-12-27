// How a player on a phone steers: two buttons, a wheel drawn on the screen or by tilting the phone. He chooses
// before the very first drive and may change it in the settings. The wheel and tilt give a part of the lock,
// like the stick of a gamepad, and the car takes it the same way.
export const ways=[
 {id:'pogas',name:'Divas pogas',how:'Spied pa kreisi vai pa labi',plus:'Vienkāršākais, kā līdz šim',sign:'‹ ›'},
 {id:'sture',name:'Stūre ekrānā',how:'Satver ar īkšķi un griez',plus:'Precīzāk: griez tik, cik vajag',sign:'Griez'},
 {id:'svere',name:'Telefons ir stūre',how:'Sver telefonu uz sāniem',plus:'Īkšķi paliek gāzei un bremzei',sign:'Sver'}
];
/** Which hand steers. 'laba' mirrors the buttons, see body[data-hand] in style.css. Who tilts the phone chooses the thumb of the throttle instead. */
export const handOf=saved=>saved==='laba'?'laba':'kreisa';
export const handChoice=way=>way==='svere'?{title:'Gāzi spied ar',list:[['kreisa','Labo roku'],['laba','Kreiso roku']]}:{title:'Stūrē ar',list:[['kreisa','Kreiso roku'],['laba','Labo roku']]};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),DEG=180/Math.PI;
/** `full` degrees are the whole lock. Under `dead` of them nothing happens, and `power` keeps small movements small.
 *  Let go, the drawn wheel turns back `back` times its full angle a second. The phone's trembling is smoothed over `smooth` seconds. */
export const WHEEL={full:105,dead:.02,power:1.2,back:6},TILT={full:24,dead:.07,power:1.3,smooth:.06};
/** Degrees as a share of the lock, -1 left to 1 right. */
export function lock(angle,{full,dead,power}){
 const v=clamp((Math.abs(angle)/full-dead)/(1-dead),0,1);
 return v>0?Math.sign(angle)*v**power:0; // false for NaN too
}
/** How far the picture leans to the right, in degrees, however steep the phone is held. `turned` is the angle of the screen. */
export function lean(beta,gamma,turned=0){
 const B=beta/DEG,C=gamma/DEG,A=turned/DEG,x=Math.cos(B)*Math.sin(C),y=-Math.sin(B); // where down is, in the plane of the phone
 const side=x*Math.cos(A)-y*Math.sin(A),along=x*Math.sin(A)+y*Math.cos(A);
 return Math.atan2(side,Math.max(.25,Math.hypot(along,Math.cos(B)*Math.cos(C))))*DEG;
}

/** Keep each contact separate, even when two thumbs briefly hold the same button. */
export function touchButtons(buttons,keys,host=globalThis){
 const held=new Map(),arrow=b=>b?.dataset.key==='left'||b?.dataset.key==='right';
 function press(finger,b){
  const old=finger.button;
  if(old===b)return;
  finger.button=b;
  if(b){keys.add(b.dataset.key);b.classList.add('on')}
  if(!old)return;
  for(const other of held.values())if(other.button===old)return;
  keys.delete(old.dataset.key);old.classList.remove('on');
 }
 function lift(id){
  const finger=held.get(id);
  if(finger){held.delete(id);press(finger,null)}
 }
 for(const b of buttons){
  b.onpointerdown=e=>{
   lift(e.pointerId);
   const finger={start:b,touch:e.pointerType==='touch',button:null};
   held.set(e.pointerId,finger);press(finger,b);
   try{b.setPointerCapture(e.pointerId)}catch{} // window still sees the release
  };
  if(arrow(b))b.onpointermove=e=>{
   const finger=held.get(e.pointerId);
   if(finger?.start!==b)return;
   const over=host.document.elementFromPoint(e.clientX,e.clientY);
   press(finger,arrow(over)?over:null);
  };
  b.onlostpointercapture=e=>{if(held.get(e.pointerId)?.start===b)lift(e.pointerId)};
  // Safari can end a touch without reporting lost capture. Touch targets stay where the finger started.
  b.ontouchend=b.ontouchcancel=e=>{
   if(!e.targetTouches.length)for(const [id,finger] of held)if(finger.touch&&finger.start===b)lift(id);
  };
 }
 for(const type of ['pointerup','pointercancel'])host.addEventListener(type,e=>lift(e.pointerId),true);
 return ()=>{for(const id of held.keys())lift(id)};
}

/** `rim` is the drawn wheel. `saved` is what the player chose before, `save` keeps it. */
export function touchSteer({rim,saved,save,host=globalThis}){
 let way=ways.some(w=>w.id===saved)?saved:'',finger=null,from=0,box=null,shown='',angle=0,last=null,smooth=0,middle=0,tilt=null,listens=false;
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 // Where the wheel stands is asked once for each touch, not for every movement of it: that would lay out the page each time.
 const at=e=>{const r=box,x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;return {angle:Math.atan2(y,x),near:Math.hypot(x,y)<r.width*.1}};
 const off=e=>{if(!e||e.pointerId===finger)finger=null};
 if(rim){
  rim.onpointerdown=e=>{if(finger!==null)return;finger=e.pointerId;try{rim.setPointerCapture(finger)}catch{}box=rim.getBoundingClientRect();from=at(e).angle};
  rim.onpointermove=e=>{
   if(e.pointerId!==finger)return;
   const now=at(e);
   // In the very middle the angle jumps about.
   if(!now.near)angle=clamp(angle+wrap(now.angle-from)*DEG,-WHEEL.full,WHEEL.full);
   from=now.angle;
  };
  rim.onpointerup=rim.onpointercancel=rim.onlostpointercapture=off;
 }
 const heard=e=>{if(e.beta!=null&&e.gamma!=null)tilt=lean(e.beta,e.gamma,host.screen?.orientation?.angle??host.orientation??0)};
 function listen(){if(!listens){listens=true;host.addEventListener('deviceorientation',heard)}}
 const steer={
  /** 'pogas', 'sture', 'svere', or '' while the player has not chosen. */
  get way(){return way},
  choose(id){way=id;save(id);steer.rest();if(id==='svere')listen()},
  listen,
  /** Asks the phone for its sensor. An iPhone allows that only in the very moment of a tap. False if it stays silent. */
  async allow(){
   try{if(await host.DeviceOrientationEvent?.requestPermission?.()==='denied')return false}catch{}
   listen();
   for(let i=0;i<15&&tilt===null;i++)await wait(100);
   return tilt!==null;
  },
  /** The way he holds the phone now is straight ahead. */
  level(){middle=clamp(tilt||0,-60,60);smooth=middle},
  get tilt(){return tilt||0},
  rest(){finger=null;angle=0;last=null;smooth=middle},
  /** Once a frame: -1 left to 1 right. */
  turn(now){
   const dt=last===null?0:clamp((now-last)/1000,0,.1);last=now;
   if(way==='sture'){
    if(finger===null)angle-=clamp(angle,-WHEEL.back*WHEEL.full*dt,WHEEL.back*WHEEL.full*dt);
    const picture='rotate('+angle.toFixed(1)+'deg)';
    if(rim&&picture!==shown)rim.style.transform=shown=picture;
    return lock(angle,WHEEL);
   }
   if(way!=='svere'||tilt===null)return 0;
   smooth+=(tilt-smooth)*(1-Math.exp(-dt/TILT.smooth));
   return lock(smooth-middle,TILT);
  }
 };
 // Turned from upright to lying the phone is held in another way. The angle comes a moment after the picture.
 host.addEventListener?.('orientationchange',()=>{if(way==='svere')setTimeout(steer.level,700)});
 return steer;
}

// The pictures on the cards: a phone lying down, with what the thumbs hold.
const phone='<rect x="12" y="8" width="136" height="76" rx="12" fill="#15161b" stroke="#f8fbfb" stroke-width="3"/><path d="M18 40H142V66q0 12-12 12H30q-12 0-12-12Z" fill="#6c8a49"/><path d="M18 40V26q0-12 12-12H130q12 0 12 12V40Z" fill="#7fa7bd"/><path d="M74 40H86L112 78H48Z" fill="#4a5054"/><path d="M79 44h2l1 7h-4ZM78 56h4l1 9h-6Z" fill="#fff"/><path d="M70 56h20l4 9v8H66v-8Z" fill="#b3202c"/><path d="M72 58h16l3 7H69Z" fill="#2b2c30"/>';
const pictures={
 pogas:phone+'<g class="thumb"><g class="tap"><rect x="22" y="54" width="18" height="18" rx="4"/><path d="m33 58-5 5 5 5"/></g><g class="tap other"><rect x="43" y="54" width="18" height="18" rx="4"/><path d="m50 58 5 5-5 5"/></g></g>',
 sture:phone+'<g class="thumb"><g class="sway"><circle cx="42" cy="56" r="17" fill="none" stroke="#101114" stroke-width="8"/><circle cx="42" cy="56" r="17" fill="none" stroke="#f8fbfb" stroke-width="4"/><path d="M26 56H58M42 56V72" stroke="#f8fbfb" stroke-width="4"/><path d="M39 36h6v7h-6Z" fill="#ff4658"/></g></g>',
 svere:'<g class="sway whole">'+phone+'</g>'
};
/** The three cards of the panel. `silent`: this phone has no sensor, or he did not allow it. */
export const cards=(chosen,silent)=>ways.map(w=>`<button data-way="${w.id}" aria-pressed="${w.id===chosen}"${w.id==='svere'&&silent?' class="silent"':''}><svg viewBox="0 0 160 92" aria-hidden="true">${pictures[w.id]}</svg><span><b>${w.name}</b><i>${w.how}</i><small>${w.id==='svere'&&silent?'Sensors šeit nav pieejams':w.plus}</small></span></button>`).join('');
