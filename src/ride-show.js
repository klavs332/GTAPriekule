import {write,hide} from './text.js';
import {raceBoard} from './race-board.js';
import {SPARED,BURNS,engineWord} from './engine-word.js';
import {bosses,gateOf} from './rivals.js';
import {raceCourse,laid} from './guide.js';
import {paintOf} from './paints.js';
// What the page of a driver shows to whoever rides along, and how the page of the passenger draws it: the board, the countdown, the lights, the
// radars, the police and the cars that only the driver's page knows (opponents, drivers of the computer, patrols). Every kind of race goes the
// same way. Nothing of it changes anything for the passenger. The server passes it on to his passengers alone, see `boarding` there.
export const CREW=12,SIZE=1000; // cars at the most, and bytes of one message: the server takes 1024
const OFTEN=.2,ALIVE=2,GONE=6; // seconds between two views, until the same one is repeated, and until an old one is taken away
const bytes=m=>new TextEncoder().encode(JSON.stringify(m)).length,n3=v=>Math.round((v||0)*1000)/1000;
const wrapped=a=>Math.atan2(Math.sin(a),Math.cos(a));

/** A view of race-board.js as a short list, and back. `driver` stands where it says "Tu". */
export const packBoard=v=>[v.place,v.of,v.time,v.gap===null?null:n3(v.gap),v.head[0],v.head[1],v.pips?v.pips[0]:n3(v.bar),v.pips?v.pips[1]:0,
 v.rows.map(o=>[String(o.name).slice(0,16),String(o.extra??''),String(o.value),(o.me?1:0)|(o.out?2:0)|(o.risk?4:0)]),String(v.main),v.note,v.mood,(v.hot?1:0)|(v.near?2:0)|(v.speeds?4:0)];
export function readBoard(b,driver){
 const [place,of,time,gap,name,value,now,all,rows,main,note,mood,flags]=b;
 return {place,of,tone:'',time,gap,head:[name,value],...all?{pips:[now,all]}:{bar:now},main,note:note.replace(/^Tu esi /,driver+' ir '),mood,hot:!!(flags&1),near:!!(flags&2),speeds:!!(flags&4),
  rows:rows.map(([who,extra,value,f],i)=>({key:i,name:f&1?driver:who,extra,value,me:!!(f&1),out:!!(f&2),risk:!!(f&4)}))};
}

const tenth=v=>Math.round(v*10)/10;
/** How far the driver is, in a few numbers from which wayOf() draws the same arrows and gates. `course`: his own arrows or null. */
export function whereabouts(race,course){
 const g=race.gate;
 if(race.drift)return [course?tenth(course.from+8):null,...g?[tenth(g.at[0]),tenth(g.at[1]),n3(g.dir)]:[]];
 return [course?tenth(race.left):null,g?race.gateIndex:-1,race.route.joker?.lap??-1,race.missed?.gate??-1,race.missed?.at??0];
}
/** {course,gate} for the passenger on `stage`, see career-mode.js. The numbers are a moment old, so the car is looked for a little farther on.
 * They come from another player's page: what cannot be is not drawn. */
export function wayOf({route:r,track},w,speed=0){
 const [left,k,lap,over,at]=w,on=Math.abs(speed)*.6,none={course:null,gate:null};
 if(!w.every((n,i)=>Number.isFinite(n)||!i&&n===null))return none;
 if(track)return {course:left===null?null:{path:track.path,from:left-8,to:left+8+on,far:42,plain:true},gate:w.length===4?{at:[w[1],w[2]],dir:w[3],last:true,kind:'finish',half:9}:null};
 if(!r||w.length!==5)return none;
 const road=r.joker&&lap>=0&&lap!==r.joker.lap?(lap?r.joker.routes?.[lap-1]:r.joker.none)||r:r,gate=gateOf(road,k);
 if(left===null||!laid(road.leg?.(left).route||road,2))return {course:null,gate};
 const point=i=>Number.isInteger(i)&&i>=0&&i<=road.last,course=raceCourse({state:'run',route:road,left,missed:point(over)&&point(at)?{gate:over,at}:null});
 return {course:{...course,to:course.to+on},gate};
}

/** The side of the driver. `riders()` the numbers of his passengers, `cars()` in the shape of others(), `showing()` what is on his screen, or null. */
export function hostShow({send,riders,cars,showing}){
 const numbers=new Map();let next=1,told='',said='',due=0,quiet=0,was='';
 const crew=()=>cars().filter(o=>!o.ghost).slice(0,CREW),look=o=>[o.name,o.kind,o.color||null,o.plate||null,o.livery||null,o.kit||null,o.police?o.unmarked?2:1:0].join('|');
 return {
  /** The poses that go with the own one, or null when nobody needs them. */
  poses(){
   if(!riders().length)return null;const list=crew();if(!list.length)return null;
   return list.filter(o=>numbers.has(o.id)).map(o=>[numbers.get(o.id),n3(o.x),n3(o.z),n3(wrapped(o.dir)),n3(o.speed),n3(o.steer),n3(o.slip),
    (o.braking?1:0)|(o.hand?2:0)|(o.spared?SPARED:0)|(o.burns?BURNS:0)|(o.engine&&o.spec?engineWord(o.engine,o.spec,o.tune):0)]);
  },
  step(dt){
   const on=riders().join();if(on!==was){was=on;told=said='';numbers.clear()}
   if(!on||(due-=dt)>0)return;quiet+=OFTEN;due=OFTEN;
   const list=crew(),key=list.map(o=>o.id+look(o)).join();
   if(key!==told){
    told=key;for(const id of [...numbers.keys()])if(!list.some(o=>o.id===id))numbers.delete(id);
    for(const o of list)if(!numbers.has(o.id)){numbers.set(o.id,next);next=next%999+1}
    const rows=list.map(o=>[numbers.get(o.id),String(o.name||'').replace(/ (no|ar) .*/,'').slice(0,16),o.kind,o.color||null,o.plate||null,o.livery||null,o.kit||null,o.police?o.unmarked?2:1:0]);
    // The first message begins a new list, those after it add to it.
    let part=[],first=1;const out=()=>{send({t:'bk',new:first,c:part});first=0;part=[]};
    for(const r of rows){if(bytes([...part,r])>SIZE-60)out();part.push(r)}out();
   }
   const v=showing(),text=JSON.stringify(v);if(text===said&&quiet<ALIVE)return;
   said=text;quiet=0;const m={t:'bv',v};
   if(bytes(m)>SIZE&&v?.b)v.b[8]=v.b[8].map(r=>[r[0].slice(0,7),...r.slice(1)]);
   if(bytes(m)<=SIZE)send(m);
  }
 };
}

/** Cars as peers.js takes them. Only what this page knows how to draw. */
export const crewOf=rows=>rows.map(([n,name,kind,color,plate,livery,kit,police])=>({id:'lidz-'+n,no:n,name,kind,...color?{color}:{},...plate?{plate}:{},
 ...livery&&(Object.values(bosses).some(b=>b.livery===livery)||paintOf(livery)?.livery===livery)?{livery}:{},...kit?{kit}:{},...police?{police:true,...police===2&&{unmarked:true}}:{}}));

/** The side of the passenger. `course(id)` says which race it is when that changes, null after it. */
export function guestShow({$,sound,notify,name,course}){
 const board=raceBoard($),put=(id,text)=>write($(id),text);let v=null,age=0,on=false,route=null,end=0,flash=0;
 function clear(){
  if(!on)return;on=false;v=null;for(const id of ['race','count','lights','trap','police','drift'])$(id).hidden=true;
  sound.countdown(null);sound.siren({on:false,distance:Infinity});if(route){route=null;course(null)}
 }
 return {
  hear(next){v=next;age=0;if(!v)return clear();if(!on){on=true;board.clear();end=v.e?.[0]||0}},
  clear,
  /** What the driver is racing in: {ids} of those players who race with him or null, or null when he does not race. */
  get race(){return on&&v?.r?{ids:v.g||null}:null},
  get on(){return on},/** How far the driver is on the way, see whereabouts(), or null. */get way(){return on&&v?.r&&Array.isArray(v.w)?v.w:null},/** The number of the start on the driver's page, 0 without a race. */get start(){return on&&v?.i||0},
  step(dt){
   if(!on)return;if((age+=dt)>GONE)return clear();
   const driver=name();
   hide($('race'),!v.b);if(v.b)board.draw(readBoard(v.b,driver));
   hide($('count'),!v.c);if(v.c){put('count',v.c);$('count').classList.toggle('go',v.n===0)}
   sound.countdown(v.n??null);
   hide($('lights'),!v.l);if(v.l){$('lights').dataset.on=v.l[0];$('lights').dataset.start=v.l[1];put('lightsText',v.l[2])}
   hide($('trap'),!v.t);if(v.t){put('trapSpeed',v.t[0]);put('trapPoints',v.t[1]);put('trapMore',v.t[2]);if(flash!==v.t[3]){flash=v.t[3];sound.shutter()}}
   hide($('drift'),!v.d);if(v.d){put('driftPoints',v.d[0]);put('driftInfo',v.d[1])}
   hide($('police'),!v.q);sound.siren({on:!!v.q&&v.q[5]>=0,distance:v.q?.[5]>=0?v.q[5]:Infinity});
   if(v.q){
    const [state,level,text,more,bar]=v.q;hide($('dispatch'),true);
    if($('police').dataset.state!==state){$('police').dataset.state=state;$('policeIcon').setAttribute('href','#police-'+state)}
    put('policeLevel',level);put('policeText',text);put('policeMore',more);$('policeBar').style.transform='scaleX('+bar+')';
   }
   if((v.r||null)!==route){route=v.r||null;course(route)}
   if(v.e&&v.e[0]!==end){end=v.e[0];notify(driver+' · '+v.e[1],4200)}
  }
 };
}
