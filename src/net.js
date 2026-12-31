// Connection to server/server.mjs. Every player simulates their own car and
// sends its pose; other cars are shown slightly in the past, between two poses.
import {cleanStickers} from './stickers.js';
import {styleOf,finishOf,validOffset} from './rim-styles.js';
import {badgeLook} from './name-badge.js';
import {wrap} from './town.js';
import {paintOf,neonOf} from './paints.js';
import {plateOf} from './number-plate.js';
import {RUST_STEPS} from './rust.js';
import {readWord} from './engine-word.js';
const LOST=4000,EVERY=58; // ms without a word until a car is gone, and the shortest time between two poses sent: every fourth frame of 60
export const roomCode=text=>String(text||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
export const newRoom=()=>Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>'ABCDEFGHJKLMNPRSTUVZ23456789'[n%28]).join('');

/** What a player is busy with, by the number that goes over the network: what stands over the car and its colour. */
export const DOING=[null,{text:'Misijā',color:'#ffbf56'},{text:'Sacīkstēs',color:'#ff7a5c'},{text:'Bēg no policijas',color:'#6fb4ff'},{text:'Skatās ainu',color:'#c9d3d9'},{text:'Izmēģina auto',color:'#7ff0a4'}];
/**
 * Those of `list` who are worth drawing: the nearest `most` within sight. `shown` holds the ids of the last time;
 * they stay a little longer, so that two cars at the same distance do not take turns.
 */
export function nearby(list,x,z,most,shown=new Set()){
 const near=[];
 for(const o of list){const d=Math.hypot(o.x-x,o.z-z)-(shown.has(o.id)?30:0);if(d<290)near.push([d,o])}
 const out=near.sort((a,b)=>a[0]-b[0]).slice(0,most).map(n=>n[1]);
 shown.clear();for(const o of out)shown.add(o.id);
 return out;
}

/** Pose at `time` from a list of [time,x,z,dir,speed,steer,slip,flags]. */
export function between(list,time){
 if(!list.length)return null;
 while(list.length>2&&list[1][0]<=time)list.shift();
 const [a,b]=list;
 if(!b||time<=a[0])return b?a:ahead(a,time);
 if(time>=b[0])return ahead(b,time);
 const f=(time-a[0])/(b[0]-a[0]);
 // A reset or a jump across town is not driven through houses.
 if(Math.hypot(b[1]-a[1],b[2]-a[2])>25)return f<.5?a:b;
 const p=a.map((v,i)=>v+(b[i]-v)*f);
 p[3]=a[3]+wrap(b[3]-a[3])*f;p[7]=b[7];
 // Along the curve that both speeds ask for. When some poses are lost the car neither cuts the bend nor jerks.
 const s=(b[0]-a[0])/1000;
 if(s<.6){
  const X=b[1]-a[1],Z=b[2]-a[2],[mx,mz]=pull(a,s,X,Z),[nx,nz]=pull(b,s,X,Z),h=f*(1-f)*(1-f),k=f*f*(f-1),w=f*f*(3-2*f);
  p[1]=a[1]+X*w+mx*h+nx*k;p[2]=a[2]+Z*w+mz*h+nz*k;
 }
 return p;
}
/** The way a pose would go in `s` seconds, or the straight way (X,Z) if its speed tells something else, as after a crash. */
function pull(p,s,X,Z){
 const d=p[3]+p[6],x=Math.sin(d)*p[4]*s,z=-Math.cos(d)*p[4]*s;
 return Math.hypot(x-X,z-Z)>.3+.5*Math.hypot(X,Z)?[X,Z]:[x,z];
}
/** Continue along the last heading for at most a quarter of a second. */
function ahead(p,time){
 const t=Math.min(.25,Math.max(0,(time-p[0])/1000)),q=p.slice(),d=p[3]+p[6];
 q[1]+=Math.sin(d)*p[4]*t;q[2]-=Math.cos(d)*p[4]*t;return q;
}

const FAR=450; // ms: so far somebody is guessed ahead as he goes, after that he rolls out over as long again
const GUESS={push:12,last:.12,yaw:2.5,settle:.14,slow:.12,turn:2.2,lost:8}; // m/s2 and seconds: how much of the change of his speed goes on and how long, rad/s, seconds in which a wrong guess is put right and more for every metre, how many times sooner the direction is, metres from which it is a jump
/** The pose `seconds` later if the car goes on as it does, turning `yaw` rad/s: along the arc, with the same speed and slip. */
export function carry(p,seconds,yaw=0){
 const q=p.slice(),h=yaw*seconds/2,d=p[3]+p[6]+h,way=p[4]*seconds*(Math.abs(h)<1e-4?1:Math.sin(h)/h);
 q[1]+=Math.sin(d)*way;q[2]-=Math.cos(d)*way;q[3]+=2*h;return q;
}

/**
 * The poses of one car, shown a moment late so that the next one has nearly always arrived. How late follows from the connection:
 * a good one needs about 0.15 s, a phone in a forest more. All times are milliseconds of the server's clock.
 */
export function trail({least=100,most=450}={}){
 const list=[];
 let want=0,delay=null,last=null,news=false,old=null,x=0,z=0,turn=0;
 let share=0,extra=0,fresh=false,yaw=0,ax=0,az=0,shown=null,off=[0,0,0],glide=[0,0,0]; // of the guess ahead: how much of it is shown, the way of the messages, how he turns and speeds up, and how far beside the guess he is drawn, metres and radians, with the speed of that
 /** From the newest pose there is, not from the late one: half as far to guess. */
 function guess(now){
  const b=list.at(-1),m=Math.max(0,now-b[0]+extra),h=(m<FAR?m:FAR+FAR*(1-Math.exp((FAR-m)/FAR)))/1000,q=carry(b,h,yaw),k=Math.min(h,GUESS.last),far=k*(h-k/2);
  q[1]+=ax*far;q[2]+=az*far;return q;
 }
 /** What is wrong goes to nothing like a spring that does not swing. */
 function settle(s){
  const quick=2/(GUESS.settle+GUESS.slow*Math.hypot(off[0],off[1]));
  for(let i=0;i<3;i++){const w=i<2?quick:quick*GUESS.turn,k=Math.exp(-w*s),c=glide[i]+w*off[i];off[i]=(off[i]+c*s)*k;glide[i]=(glide[i]-w*c*s)*k}
 }
 /** How the car turned and speeded up between the last two poses. */
 function learn(){
  const a=list.at(-2),b=list.at(-1),s=a?(b[0]-a[0])/1000:0;if(!(s>.02&&s<.4)||Math.hypot(b[1]-a[1],b[2]-a[2])>25){yaw=ax=az=0;return}
  yaw=Math.max(-GUESS.yaw,Math.min(GUESS.yaw,wrap(b[3]-a[3])/s));
  const v=p=>[Math.sin(p[3]+p[6])*p[4],-Math.cos(p[3]+p[6])*p[4]],[ux,uz]=v(a),[vx,vz]=v(b);let x=(vx-ux)/s,z=(vz-uz)/s;
  // carry() turns the speed already, only what makes him faster or slower or throws him aside is left. A blow is over at once and does not go on.
  x+=yaw*vz;z-=yaw*vx;const much=Math.hypot(x,z);if(much>GUESS.push)x=z=0;ax+=(x-ax)*.6;az+=(z-az)*.6;
 }
 return {
  get delay(){return delay??want},
  /** `now`: when it arrived. */
  add(pose,now){
   const end=list.at(-1);if(end&&pose[0]<=end[0])return;
   const gap=end?pose[0]-end[0]:66;
   // Until the next pose comes this one must last. A parked car speaks once a second, that is no bad connection.
   const need=Math.min(most,Math.max(least,now-pose[0]+(gap>300?66:gap)+12));
   want=Math.max(need,want-Math.min(gap,300)*.004);
   list.push(pose);if(list.length>30)list.shift();news=fresh=true;
  },
  /** The pose to be shown at `now`, or null. With `hidden`, the milliseconds that the messages were under way at the least, the car is
   *  carried on to where it must be by now: whoever wants to touch it has to know. It gets there and back within a second. */
  at(now,hidden=null){
   if(!list.length)return null;
   const dt=last===null?0:Math.max(0,now-last);last=now;
   // Time runs a little slower or faster until the delay is right. Nobody sees that, a jump everybody.
   if(delay===null||dt>1000)delay=want;else delay+=Math.max(-.02*dt,Math.min(.1*dt,want-delay));
   const time=now-delay,p=between(list,time).slice();
   // The guess was not quite right: glide to where the car really is.
   if(old?.guess&&news){
    const d=old.dir+old.slip,s=Math.min(.1,dt/1000),X=old.x+Math.sin(d)*old.speed*s-p[1],Z=old.z-Math.cos(d)*old.speed*s-p[2];
    if(X*X+Z*Z<64){x=X;z=Z;turn=wrap(old.dir-p[3])}else x=z=turn=0;
   }else if(dt){const k=Math.exp(-dt*.007);x*=k;z*=k;turn*=k}
   news=false;p[1]+=x;p[2]+=z;p[3]+=turn;
   old={x:p[1],z:p[2],dir:p[3],speed:p[4],slip:p[6],guess:time>list.at(-1)[0]};
   if(hidden!==null)extra=hidden;
   share=dt>1000?+(hidden!==null):Math.min(1,Math.max(0,share+(hidden===null?-dt:dt)/1000));
   if(!share){shown=null;return p}
   if(fresh)learn();
   const q=guess(now),s=Math.min(.1,dt/1000);
   // A new pose moves the guess. He stays where he is drawn and glides over there, without a jerk in his speed.
   if(shown&&(fresh||extra!==shown.extra)){
    const d=[shown.x+shown.vx*s-q[1],shown.z+shown.vz*s-q[2],wrap(shown.dir+shown.turn*s-q[3])],far=Math.hypot(d[0],d[1]);
    if(far>GUESS.lost||dt>1000)off=[0,0,0],glide=[0,0,0];else for(let i=0;i<3;i++)off[i]=d[i];
   }else if(shown)settle(s);
   fresh=false;
   const X=q[1]+off[0],Z=q[2]+off[1],D=q[3]+off[2];
   const e=q[3]+q[6];shown={x:X,z:Z,dir:D,extra,vx:Math.sin(e)*q[4]+glide[0],vz:-Math.cos(e)*q[4]+glide[1],turn:yaw+glide[2]};
   p[1]+=(X-p[1])*share;p[2]+=(Z-p[2])*share;p[3]+=wrap(D-p[3])*share;
   p[4]+=(q[4]-p[4])*share;p[6]+=wrap(q[6]-p[6])*share;return p;
  }
 };
}

/** The look another player sent, [colour id, tenths of rust, neon id, height, inches of the wheels, body kit, rim style, rim colour, front offset, optional rear offset, number plate, stickers], as makeCar takes it. How strong the car is nobody is told. */
export function seen(look){
 const p=paintOf(look?.[0]);
 const plate=plateOf(look?.[10]),stickers=cleanStickers(look?.[11]);
 return {...(plate?{plate}:{}),...(stickers?{stickers}:{}),color:p?.color,...(p?.livery?{livery:p.livery}:{}),neon:neonOf(look?.[2])?.color,height:Number.isInteger(look?.[3])?Math.max(-10,Math.min(10,look[3])):0,rims:Number.isInteger(look?.[4])?Math.max(-2,Math.min(2,look[4])):0,rimStyle:styleOf(look?.[6])?.id,rimColor:finishOf(look?.[7])?.id,offset:validOffset(look?.[8])?look[8]:0,...(validOffset(look?.[9])?{rearOffset:look[9]}:{}),kit:typeof look?.[5]==='string'?look[5]:undefined,rust:Math.min(1,Math.max(0,(look?.[1]||0)/RUST_STEPS))};
}
/** What the others drive in the common town at this moment, as {kind, and the options of makeCar}: as many as fit into one town. None when the server does not tell. */
export async function driven(snow){
 try{
  const r=await fetch('/api/istabas',{cache:'no-store',signal:globalThis.AbortSignal?.timeout?.(3000)}),{cars}=await r.json();
  return cars.filter(c=>!!c[2]===!!snow&&typeof c[0]==='string').slice(0,16).map(([kind,look])=>({kind,...seen(look)}));
 }catch{return []}
}
/** The quickest delivery of the last five to ten seconds marks the clock of the other side. A phone that slept has another one. */
export function quickest(){
 let from=-Infinity,now=Infinity,before=Infinity;
 return (lag,at)=>{
  if(Math.abs(lag-Math.min(now,before))>1500)from=-Infinity,now=before=Infinity;
  if(at-from>5000){before=now;now=lag;from=at}else now=Math.min(now,lag);
  return Math.min(now,before);
 };
}
export function network({badge,state,crew=()=>null,onNear=()=>{},onRide=()=>{},onPlayers,onSeason,onNotice,onErrand,onAlone=()=>{},onRace=()=>{},onLost=()=>{}}){
 const players=new Map(),bots=new Map(); // bots: the drivers of the computer in the race of this player that another page drives, see group-bots.js
 const fellows=new Map(); // the cars round the driver with whom this player rides along, by number, see ride-show.js
 const sent=[]; // [when, x, z] of the last own poses: they come back with those of the others and tell how long the way is
 let ahead=null,trip=null,socket=null,me=0,host=0,room='',title='',town=false,doing=0,wanted=null,offset=null,clock=quickest(),retry=0,timer=0;
 const available=typeof location!=='undefined'&&/^https?:$/.test(location.protocol);
 const send=message=>{if(socket?.readyState===1&&socket.bufferedAmount<20000)socket.send(JSON.stringify(message))};
 const add=([id,name,kind,look,d,badge])=>players.set(id,{id,name,kind,...badgeLook(badge)&&{badge},doing:DOING[d]?d:0,...seen(look),trail:trail(),seen:performance.now()});
 function changed(){listAt=-Infinity;onPlayers([...players.values()],{me,host,room,title,town:!!me&&town,online:!!me&&!town})}
 function forget(){if(me)onLost(!wanted);players.clear();bots.clear();fellows.clear();me=host=0;offset=trip=null;sent.length=0;clock=quickest();changed()}
 /** The clocks hide the quickest way of the messages, there and back: the own pose is thought to be from `at`, but the page knows better.
  *  The way from another player over the server to here is taken to be as long. */
 function way(at,x,z){
  const same=sent.filter(s=>Math.abs(s[1]-x)+Math.abs(s[2]-z)<.012);if(same.length!==1)return; // whoever stands cannot tell one pose from the other, and the server rounds to centimetres
  const ms=Math.max(0,Math.min(FAR,at-same[0][0]));trip=trip===null?ms:trip+(ms-trip)*.1;
 }
 /** Whoever gets out of another car is somewhere else at once: nothing to glide from. */
 function seat(m){const p=players.get(m.id);if(!p)return;const from=p.ride||0;p.ride=m.in||0;if(!p.ride)p.trail=trail();listAt=-Infinity;changed();onRide({...m,from})}
 function receive(m){
  if(m.t==='s'){
   const now=performance.now(),lag=now-m.n;
   offset=clock(lag,now);
   // Last comes how many milliseconds ago the car was there.
   for(const [id,x,z,dir,speed,steer,slip,flags,age=0] of m.p){
    if(id===me)way(m.n-age+offset,x,z);
    const p=players.get(id);if(!p||id===me)continue;
    p.trail.add([m.n-age,x,z,dir,speed,steer,slip,flags],now-offset);p.seen=now;
   }
  }else if(m.t==='hi'){
   if(m.snow!==wanted.snow){leave();return onSeason(m.snow,m.room)}
   players.clear();me=m.id;host=m.host;town=m.town===true;room=town?'':m.room;title=m.title||'';
   // Whoever comes back first after a restart of the server makes the room anew, just as it was.
   if(!town)Object.assign(wanted,{title,open:m.open===true});retry=0;offset=null;clock=quickest();
   m.players.forEach(add);players.get(me).doing=doing;if(doing)send({t:'d',d:doing});changed();if(!town)onNotice((title||'Istaba '+room)+' · spēlētāji: '+players.size);
  }else if(m.t==='+'){add(m.p);changed();if(!town)onNotice(m.p[1]+' pievienojās')}
  else if(m.t==='-'){const p=players.get(m.id);players.delete(m.id);host=m.host;changed();if(p&&!town)onNotice(p.name+' aizbrauca')}
  else if(m.t==='k'){const p=players.get(m.id);if(p){Object.assign(p,{kind:m.kind,rearOffset:undefined,livery:undefined,plate:undefined,stickers:undefined},seen(m.look));changed()}}
  else if(m.t==='d'){const p=players.get(m.id);if(p){p.doing=DOING[m.d]?m.d:0;changed()}}
  else if(m.t==='m'){const p=players.get(m.id);if(p){p.done|=1<<m.i;changed();if(!town)onErrand(p.name,m.i,m.s)}}
  else if(m.t==='l'||m.t==='lenak')onNear(m);
  else if(m.t==='b')seat(m);
  else if(m.t==='bp'){const now=performance.now();for(const [n,...p] of m.p){const f=fellows.get(n);if(f&&offset!==null){f.trail.add([m.n-m.a,...p],now-offset);f.seen=now}}}
  else if(/^b[a-z]$/.test(m.t))onRide(m);
  else if(/^r[a-z]$/.test(m.t)){
   if(m.t==='rb'&&m.p){const now=performance.now();for(const [id,...p] of m.p){const b=bots.get(id);if(b&&offset!==null){b.trail.add([m.n,...p.slice(0,7)],now-offset);b.seen=now}}}
   onRace(m);
  }
  else if(m.t==='season'){const r=room;leave();onSeason(m.snow,r)}
  else if(m.t==='no'&&!wanted?.town){leave();onNotice(m.why);onAlone()}
 }
 function connect(){
  clearTimeout(timer);
  const s=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');
  s.onopen=()=>{
   const join=ticket=>{if(socket===s&&wanted)send({t:'join',...wanted,ticket})};
   const proof=badge?.();if(proof)proof.then(join);else join();
  };
  s.onmessage=e=>{if(s===socket){let m;try{m=JSON.parse(e.data)}catch{return}receive(m)}};
  s.onclose=()=>{
   if(s!==socket)return;
   socket=null;const was=me;forget();
   if(!wanted)return;
   // The common town comes and goes without a word: the game is the same without it.
   if(wanted.town){timer=setTimeout(connect,Math.min(60000,1000*2**Math.min(6,retry++)));return}
   if(++retry>6){wanted=null;onNotice('Serveris neatbild. Pamēģini vēlreiz vēlāk');return onAlone()}
   if(was)onNotice('Savienojums pārtrūka, mēģinu vēlreiz');
   timer=setTimeout(connect,Math.min(8000,500*2**retry));
  };
 }
 /** `made`: {title, open} of a room that this player makes. */
 function join(code,name,kind,snow,look,made){leave();wanted={room:roomCode(code),name,kind,snow,look,...made};retry=0;connect()}
 /** Into the common town, where everyone is who is in no room. */
 function roam(name,kind,snow,look){leave();wanted={town:true,name,kind,snow,look};retry=0;connect()}
 function leave(){
  wanted=null;clearTimeout(timer);const s=socket;socket=null;s?.close();room='';town=false;if(me)forget();
 }
 // A parked car repeats its pose once a second, which keeps it on everyone's map.
 let told='',toldAt=0,marked=-Infinity;
 /** Sends where the car is, or was at `at` in the time of performance.now(). On a jammed connection the next pose is worth more than this one. */
 function tell(at){
  if(!me||socket.bufferedAmount>600||players.get(me)?.ride)return; // a passenger is where his driver is, the server knows
  const p=state().map(v=>Math.round(v*1000)/1000),text=p.join(),o=crew();
  if(text===told&&!o&&at-toldAt<1000)return;
  told=text;toldAt=at;sent.push([at,p[0],p[1]]);if(sent.length>30)sent.shift();send({t:'p',p,at:Math.round(at),...o&&{o}});
 }
 // While nothing is drawn, in a menu or at rest, nobody calls drawn().
 if(available)setInterval(()=>{const now=performance.now();if(now-marked>200)tell(now)},66);
 let list=[],listAt=-Infinity,frame=-Infinity;
 return {
  available,join,roam,leave,
  /** The time that the picture now being made belongs to, from requestAnimationFrame. The other cars are posed for it, as the player's own is:
   *  posed for when their turn comes, which is a few milliseconds sooner or later in every frame, they tremble beside it. */
  picture(at){frame=at},
  /** That time, or the clock itself while no picture is being made. */
  get pictured(){const real=performance.now();return Math.abs(real-frame)<250?frame:real},
  /** Call in every frame with the moment to which the car belongs: sent by a clock of its own, it would tremble for the others. */
  drawn(at){marked=at;if(at-toldAt>=EVERY)tell(at)},
  car(kind,look){if(wanted)Object.assign(wanted,{kind,look});send({t:'car',kind,look})},
  /** Writes to those nearby, see CHAT in server/server.mjs. False without a connection or before the server knows where the car is. */
  near(s){if(!me||!sent.length||socket?.readyState!==1)return false;socket.send(JSON.stringify({t:'l',s}));return true},
  /** Races with the others, see together.js: what goes to the server, and the number of this player there, 0 without a connection. */
  race:send,
  /** Another player by his number: {id,name,kind,ps,doing}, or undefined. `mates` are all of them. */
  player:id=>id===me?undefined:players.get(id),get mates(){return [...players.values()].filter(p=>p.id!==me)},
  /** The drivers of the computer that come over the network, [{id,name,kind,color}], and where they are from then on is in others(). */
  bots(list){bots.clear();listAt=-Infinity;for(const o of list)bots.set(o.id,{...seen(null),...o,doing:2,trail:trail(),seen:performance.now()})},
  /** The cars that come from the page of his driver, [{id,no,name,kind,...look}]. A known one keeps its way. */
  fellows(list){const old=new Map(fellows);fellows.clear();for(const o of list)fellows.set(o.no,{trail:trail(),seen:performance.now(),...old.get(o.no),...o})},
  get round(){
   const real=performance.now(),now=Math.abs(real-frame)<250?frame:real,out=[];if(offset===null)return out;
   for(const f of fellows.values())if(real-f.seen<LOST){
    const pose=now===f.at?f.pose:f.trail.at(now-offset);f.at=now;f.pose=pose;if(!pose)continue;
    const {trail:_,seen:__,at:___,pose:____,...look}=f;
    out.push({...look,x:pose[1],z:pose[2],dir:pose[3],speed:pose[4],steer:pose[5],slip:pose[6],braking:!!(pose[7]&1),hand:!!(pose[7]&2),...readWord(pose[7],f.kind)});
   }
   return out;
  },
  /** Whether this number is a driver of the computer. */
  bot:id=>bots.has(id),
  /** A moment of the server's clock in that of this page, or null before the first word from there. */
  when:n=>offset===null?null:n+offset,get id(){return me},
  get badge(){return players.get(me)?.badge},
  /** Tells the others what this player is busy with, a number from DOING. */
  doing(d){if(d===doing)return;doing=d;const p=players.get(me);if(p){p.doing=d;send({t:'d',d});changed()}},
  season(snow){send({t:'season',snow})},
  errand(i,s){const p=players.get(me);if(!p)return;p.done|=1<<i;changed();send({t:'m',i,s:Math.max(1,Math.round(s*10)/10)})},
  /** The code of the room, '' in the common town: there the game goes on as if alone. */
  get room(){return me?room:''},get town(){return me!==0&&town},get host(){return me!==0&&!town&&me===host},
  /** `ids`, a Set or null: these cars are posed for this very moment, not a little late. Needed where cars collide, see group-contact.js. */
  predict(ids){
   if(ids===ahead||ids&&ahead&&ids.size===ahead.size&&[...ids].every(id=>ahead.has(id)))return;
   ahead=ids&&new Set(ids);listAt=-Infinity;
  },
  /** Everyone else, posed for the current frame. */
  others(){
   // Without a picture for a while, in a menu, the clock itself will do.
   const real=performance.now(),now=Math.abs(real-frame)<250?frame:real;if(Math.abs(now-listAt)<3)return list.slice(); // several ask in one frame
   list=[];listAt=now;const along=new Map();for(const p of players.values())if(p.ride)along.set(p.ride,(along.get(p.ride)||0)+1);
   for(const p of bots.size?[...players.values(),...bots.values()]:players.values())if(p.id!==me&&!p.ride&&offset!==null&&real-p.seen<LOST){
    const pose=p.trail.at(now-offset,ahead?.has(p.id)?trip||0:null);
    if(pose)list.push({id:p.id,name:p.name+(along.has(p.id)?' +'+along.get(p.id):''),...p.badge&&{badge:p.badge},kind:p.kind,plate:p.plate,color:p.color,livery:p.livery,stickers:p.stickers,rust:p.rust,neon:p.neon,height:p.height,rims:p.rims,rimStyle:p.rimStyle,rimColor:p.rimColor,offset:p.offset,rearOffset:p.rearOffset,kit:p.kit,doing:p.doing,x:pose[1],z:pose[2],dir:pose[3],speed:pose[4],steer:pose[5],slip:pose[6],braking:!!(pose[7]&1),hand:!!(pose[7]&2),...readWord(pose[7],p.kind)});
   }
   return list.slice();
  }
 };
}
