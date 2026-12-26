// Connection to server/server.mjs. Every player simulates their own car and
// sends its pose; other cars are shown slightly in the past, between two poses.
import {wrap} from './town.js';
import {paintOf,neonOf} from './paints.js';
import {RUST_STEPS} from './rust.js';
const DELAY=140,LOST=4000;
export const roomCode=text=>String(text||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
export const newRoom=()=>Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>'ABCDEFGHJKLMNPRSTUVZ23456789'[n%28]).join('');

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
 p[3]=a[3]+wrap(b[3]-a[3])*f;p[7]=b[7];return p;
}
/** Continue along the last heading for at most a quarter of a second. */
function ahead(p,time){
 const t=Math.min(.25,Math.max(0,(time-p[0])/1000)),q=p.slice(),d=p[3]+p[6];
 q[1]+=Math.sin(d)*p[4]*t;q[2]-=Math.cos(d)*p[4]*t;return q;
}

/** The look another player sent, [colour id, tenths of rust, neon id, height], as makeCar takes it. */
export function seen(look){
 const p=paintOf(look?.[0]);
 return {color:p?.color,neon:neonOf(look?.[2])?.color,height:Number.isInteger(look?.[3])?Math.max(-10,Math.min(10,look[3])):0,rust:Math.min(1,Math.max(0,(look?.[1]||0)/RUST_STEPS))};
}
export function network({state,onPlayers,onSeason,onNotice,onErrand}){
 const players=new Map();
 let socket=null,me=0,host=0,room='',title='',wanted=null,offset=null,retry=0,timer=0;
 const available=typeof location!=='undefined'&&/^https?:$/.test(location.protocol);
 const send=message=>{if(socket?.readyState===1&&socket.bufferedAmount<20000)socket.send(JSON.stringify(message))};
 const add=([id,name,kind,look])=>players.set(id,{id,name,kind,...seen(look),poses:[],seen:performance.now()});
 function changed(){onPlayers([...players.values()],{me,host,room,title,online:!!me})}
 function forget(){players.clear();me=host=0;offset=null;changed()}
 function receive(m){
  if(m.t==='s'){
   const now=performance.now(),lag=now-m.n;
   // The quickest delivery so far marks the server clock. Creep up slowly to follow drift.
   offset=offset===null||Math.abs(lag-offset)>1500?lag:Math.min(lag,offset+.4);
   for(const [id,...pose] of m.p){
    const p=players.get(id);if(!p||id===me)continue;
    p.poses.push([m.n,...pose]);p.seen=now;
    if(p.poses.length>30)p.poses.shift();
   }
  }else if(m.t==='hi'){
   if(m.snow!==wanted.snow){leave();return onSeason(m.snow,m.room)}
   players.clear();me=m.id;host=m.host;room=m.room;title=m.title||'';
   // Whoever comes back first after a restart of the server makes the room anew, just as it was.
   Object.assign(wanted,{title,open:m.open===true});retry=0;offset=null;
   m.players.forEach(add);changed();onNotice((title||'Istaba '+room)+' · spēlētāji: '+players.size);
  }else if(m.t==='+'){add(m.p);changed();onNotice(m.p[1]+' pievienojās')}
  else if(m.t==='-'){const p=players.get(m.id);players.delete(m.id);host=m.host;changed();if(p)onNotice(p.name+' aizbrauca')}
  else if(m.t==='k'){const p=players.get(m.id);if(p){Object.assign(p,{kind:m.kind},seen(m.look));changed()}}
  else if(m.t==='m'){const p=players.get(m.id);if(p){p.done|=1<<m.i;changed();onErrand(p.name,m.i,m.s)}}
  else if(m.t==='season'){const r=room;leave();onSeason(m.snow,r)}
  else if(m.t==='no'){leave();onNotice(m.why)}
 }
 function connect(){
  clearTimeout(timer);
  const s=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');
  s.onopen=()=>send({t:'join',...wanted});
  s.onmessage=e=>{if(s===socket){let m;try{m=JSON.parse(e.data)}catch{return}receive(m)}};
  s.onclose=()=>{
   if(s!==socket)return;
   socket=null;const was=me;forget();
   if(!wanted)return;
   if(++retry>6){wanted=null;return onNotice('Serveris neatbild. Pamēģini vēlreiz vēlāk')}
   if(was)onNotice('Savienojums pārtrūka, mēģinu vēlreiz');
   timer=setTimeout(connect,Math.min(8000,500*2**retry));
  };
 }
 /** `made`: {title, open} of a room that this player makes. */
 function join(code,name,kind,snow,look,made){leave();wanted={room:roomCode(code),name,kind,snow,look,...made};retry=0;connect()}
 function leave(){
  wanted=null;clearTimeout(timer);const s=socket;socket=null;s?.close();room='';if(me)forget();
 }
 // A parked car repeats its pose once a second, which keeps it on everyone's map.
 let told='',toldAt=0;
 if(available)setInterval(()=>{
  if(!me)return;
  const p=state().map(v=>Math.round(v*1000)/1000),text=p.join(),now=performance.now();
  if(text===told&&now-toldAt<1000)return;
  told=text;toldAt=now;send({t:'p',p});
 },66);
 return {
  available,join,leave,
  car(kind,look){if(wanted)Object.assign(wanted,{kind,look});send({t:'car',kind,look})},
  season(snow){send({t:'season',snow})},
  errand(i,s){const p=players.get(me);if(!p)return;p.done|=1<<i;changed();send({t:'m',i,s:Math.max(1,Math.round(s*10)/10)})},
  get room(){return me?room:''},get host(){return me!==0&&me===host},
  /** Everyone else, posed for the current frame. */
  others(){
   const now=performance.now(),list=[];
   for(const p of players.values())if(p.id!==me&&offset!==null&&now-p.seen<LOST){
    const pose=between(p.poses,now-offset-DELAY);
    if(pose)list.push({id:p.id,name:p.name,kind:p.kind,color:p.color,rust:p.rust,neon:p.neon,height:p.height,x:pose[1],z:pose[2],dir:pose[3],speed:pose[4],steer:pose[5],slip:pose[6],braking:!!(pose[7]&1),hand:!!(pose[7]&2),popping:!!(pose[7]&4)});
   }
   return list;
  }
 };
}
