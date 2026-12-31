import {write,hide} from './text.js';
// The board of a race, top right: the place, the clock, how much of the course is done, everybody with his distance to the one before
// him, and at the foot what this kind of race is about. `raceBoard` draws a view, `follow` makes the views of a race, `soloView` those of
// a run against the own record. A view: {place,of,tone,time,gap,head:[words,value],pips:[now,all] or bar:0..1,rows,main,note,mood,hot,near},
// a row: {key,name,extra,value,me,out,risk}. With `speeds` the extras are km/h. `mood` colours the note: 'good', 'bad' or ''.
const comma=n=>String(n).replace('.',','),two=n=>String(n).padStart(2,'0');
/** 83.46 is "1:23,4". */
export const lapClock=s=>{const n=Math.floor(Math.max(0,s)*10+1e-6);return Math.floor(n/600)+':'+two(Math.floor(n/10)%60)+','+n%10};
const minutes=s=>{const n=Math.ceil(Math.max(0,s));return Math.floor(n/60)+':'+two(n%60)};
const behind=s=>s<59.95?'+'+comma(Math.max(0,s).toFixed(1)):'+'+lapClock(s),signed=(n,digits)=>(n<0?'−':'+')+comma(Math.abs(n).toFixed(digits));
const points=n=>n.toLocaleString('lv')+' p.';
/** Seconds between two looks at the rows, and after how long at one spot a car counts as standing. The others of a group are only heard of every .4 s. */
export const EVERY=.25,STALL=.8;

/** Where everybody was at what moment, for how many seconds one is behind another. */
export function passages(){
 const all=new Map();
 return {
  /** `key` is `metres` from the start at `t`. `home`: he has finished then, and nothing is added any more. */
  mark(key,t,metres,home=false){
   let a=all.get(key);if(!a)all.set(key,a={at:[[t,metres]],home:false});
   if(a.home)return;
   const last=a.at.at(-1);a.home=home;
   if(metres>last[1])a.at.push([t,metres]);else if(t-last[0]>STALL)last[0]=t;
  },
  /** When he was at `metres`. `now` if he has not been there yet. */
  when(key,metres,now){
   const o=all.get(key),at=o?.at;if(!at)return now;if(at.at(-1)[1]<=metres)return o.home?at.at(-1)[0]:now;
   let a=0,b=at.length-1;if(at[0][1]>metres)return at[0][0];
   while(b-a>1){const m=a+b>>1;if(at[m][1]<=metres)a=m;else b=m}
   const [t,m]=at[a],[u,n]=at[b];return n>m?t+(u-t)*(metres-m)/(n-m):u;
  }
 };
}

/** The views of one race of rivals.js, drift.js, leader.js or together.js. `metres(n)` writes a distance, `stake` are the euros of each in a drag of two. */
export function follow(race,{metres=n=>Math.round(n)+' m',stake=0}={}){
 const seen=passages(),group=!!race.group,name=o=>o.me?'Tu':group?o.name:o.name.replace(/ (no|ar) .*/,''),key=o=>o.me?'me':o.id??o.name;
 let rows=null,due=0,tick=0,dial=null,lap=1,began=0;
 const own=()=>race.route.length-race.left;
 /** Everyone on the road, the leader first: {me,name,far,home}, `home` the time of the finish, `out` when he has given up. */
 const cars=()=>race.field.map(o=>{const t='at' in o?Number.isFinite(o.at)?o.at:undefined:o.time;return {...o,far:o.far??o.metres,home:typeof t==='number'?t:null,out:t===null}});
 function road(now){
  const list=cars(),drag=race.drag;
  // Side by side the rules of the knock-out decide who counts as the first, so that the rows agree with the place.
  if(race.knock){const order=race.knock.list.map(o=>o.name);list.sort((a,b)=>order.indexOf(a.name)-order.indexOf(b.name))}
  return list.map((o,i)=>{
   const a=list[i-1],since=()=>(o.home??now)-seen.when(key(a),o.home===null?o.far:race.route.length,now);
   const react=drag&&(o.me?race.lights?.reaction:race.time>0?race.cars.find(c=>c.name===o.name&&race.time>=c.react)?.react:null);
   return {key:key(o),name:name(o),me:!!o.me,out:o.out,extra:typeof react==='number'?comma(react.toFixed(2))+' s':(o.me?race.joker?.done:o.joker)?'J':'',
    value:o.out?'izstājās':!a?'līderis':drag&&o.home===null?'+'+Math.max(0,Math.round((a.home===null?a.far:race.route.length)-o.far))+' m':behind(since())};
  });
 }
 function list(now){
  const {table,knock,duel}=race;
  if(race.drift)return race.field.map(o=>({key:key(o),name:name(o),me:!!o.me,extra:'',value:points(Math.round(o.points))}));
  if(table)return table.map(o=>{const v=o.hits.filter(h=>h!==null).at(-1);return {key:key(o),name:name(o),me:!!o.me,extra:v??'',value:points(o.points)}});
  if(duel)return race.field.map((o,i)=>({key:key(o),name:name(o),me:!!o.me,extra:!!o.me===duel.mine?points(duel.points):'',value:i?'+'+Math.round(duel.gap)+' m':'līderis'}));
  const all=road(now);if(!knock)return all;
  if(all.length>1)all.at(-1).risk=true;
  return [...all,...knock.list.filter(o=>o.out).map(o=>({key:key(o),name:name(o),me:!!o.me,out:true,extra:'',value:'izkrita'}))];
 }
 const away='Palaidi garām karogus!';
 /** What stands at the foot: [the figure, the words, their mood], or null. */
 function foot(time){
  const {table,knock,duel,joker,state}=race;
  if(race.wrong)return ['','Griezies apkārt!','bad'];
  if(race.missed)return ['',joker?.now&&!race.route.joker.penalty?'Atpakaļ uz Džokeru!':away,'bad'];
  if(joker?.penalty)return ['+'+joker.penalty+' s','Sods par Džokeru','bad'];
  if(race.drift)return [points(race.points),...race.crash&&time-race.crash.time<1.5?['Siena! −'+race.crash.points.toLocaleString('lv'),'bad']:race.pending>0?['+'+race.pending.toLocaleString('lv')+' ×'+comma(race.run.factor),'good']:['Sasper auto sānis!','']];
  if(table){
   const next=race.radar,of=race.route.radars.length,late=table.find(o=>o.me).late;
   return ['Radars '+(next?next.no-1:of)+'/'+of,...late?['−'+late+' sods','bad']:[state==='home'?'Gaidi pārējos':'','']];
  }
  if(knock)return [metres(Math.max(0,knock.left)),...!knock.last?['Līdz līnijai','']:[knock.grace===null?'Tu esi pēdējais!':'Izkrīti! '+Math.ceil(knock.grace)+' s','bad']];
  if(duel){
   const {run,mine,gap,leads,far,left}=duel,hold=state==='run'?duel.hold:null,rest=Math.ceil(far-gap),close=rest<=70&&state==='run';
   const say=state==='break'?['Pirmais galā','']:hold!==null?leads?['Noturies! '+Math.ceil(hold)+' s','good']:['Apdzen! '+Math.ceil(hold)+' s','bad']
    :close?leads?['Atrausies pēc '+rest+' m','good']:['Viņš atrausies pēc '+rest+' m','bad']
    :leads?[mine?run===1?'Krāj punktus!':'Noturies priekšā!':'Dedzini punktus!','']:[mine?run===1?'Apdzen atpakaļ!':'Turies klāt!':run===1?'Turies klāt!':'Apdzen atpakaļ!',''];
   return [minutes(left),...say];
  }
  if(race.drag)return stake?[stake.toLocaleString('lv')+' €','Likme no katra','']:null;
  if(race.route.laps)return [lapClock(time-began),...joker?joker.done?['Džokers izbraukts','good']:joker.now?['Tagad Džokers!','bad']:['Jābrauc Džokers','']:[race.bestLap===null?'Šis aplis':'Labākais '+lapClock(race.bestLap),'']];
  return null;
 }
 return {
  /** `dt` since the last one, `gap` to the own ghost in seconds, or null. */
  view(dt=0,gap=null){
   const {time,place,duel,drag,drift,table,knock,state,route}=race,on=state!=='countdown',solo=drift||table||duel;
   // Four times a second, and at once when his place no longer agrees with the rows.
   const look=(due-=dt)<=0||!rows||on&&1+rows.findIndex(o=>o.me)!==place;
   if(!solo&&look)for(const o of cars())if(!o.out)seen.mark(key(o),o.home??time,o.home===null?o.far:route.length,o.home!==null);
   if(route.laps){lap=Math.min(route.laps,race.laps.length+1);began=race.laps.slice(0,lap-1).reduce((a,b)=>a+b,0)}
   if(look){due=EVERY;rows=list(time)}
   const done=drift?Math.min(1,time/route.time):duel?0:Math.max(0,Math.min(1,own()/route.length)),end=foot(time);
   // Hundredths and metres change in every frame, and with each new text the browser lays out the page again. Twenty times a second look the same.
   if(drag&&((tick-=dt)<=0||state!=='run')){tick=.05;dial=[comma(time.toFixed(2))+' s',Math.max(0,Math.round(race.left))+' m']}
   const head=drift?['Vēl',Math.max(0,Math.ceil(route.time-time))+' s']:duel?['Brauciens',duel.run+'/2']:route.laps?['Aplis',lap+'/'+route.laps]:drag?['Līdz finišam',dial[1]]:['Nobraukts',Math.floor(done*100)+' %'];
   const tight=on&&(knock?.last||duel&&end[2]==='bad');
   return {place:String(state==='countdown'?1+rows.findIndex(o=>o.me):place),of:'/'+rows.filter(o=>!o.out).length,tone:'',time:table||knock||duel||drift?'':drag?dial[0]:lapClock(time),
    gap:gap===null||solo||knock?.last?null:gap,head,...duel?{pips:[duel.run,2]}:route.laps?{pips:[lap,route.laps]}:{bar:done},rows,
    main:end?.[0]??'',note:end?.[1]??'',mood:end?.[2]??'',speeds:!!table,
    hot:!!tight,near:!!tight&&(knock?knock.left<200||knock.grace!==null:duel.hold!==null?duel.hold<=4:duel.far-duel.gap<=30)};
  }
 };
}

/** Alone against the own record: `splits` are the times of the record at each checkpoint, or null, `gates` the checkpoints passed in this run. */
export function soloDelta(time,gates,splits){
 if(!splits||!gates.length)return null;
 const k=gates.length,done=gates[k-1]-splits[k-1],next=splits[k]===undefined?-Infinity:time-splits[k];
 return Math.max(done,next); // past the time he had at the next one he only loses
}
export function soloView({time,gates,splits,best,of}){
 const d=soloDelta(time,gates,splits),me={key:'me',name:'Tu',me:true,extra:'',value:''},rows=best?[me,{key:'rekords',name:'Rekords',extra:'',value:lapClock(best)}]:[me];
 if(d>0)rows.reverse();
 return {place:d===null?'–':signed(d,2),of:'',tone:d===null?'':d>0?'bad':'good',time:lapClock(time),gap:null,head:['Punkts',Math.min(of,gates.length+1)+'/'+of],pips:[Math.min(of,gates.length+1),of],rows,main:'',note:'',mood:'',hot:false,near:false};
}

/** Rows a phone shows: `n` of those still in, with the player as near the middle as it goes. */
export function around(rows,n=3){
 const on=rows.filter(o=>!o.out),k=on.findIndex(o=>o.me),a=Math.max(0,Math.min(on.length-n,k-(n>>1)));return new Set(on.slice(a,a+n));
}

export function raceBoard($){
 const box=$('race'),[big,small]=$('racePlace').children,bar=$('raceBar'),list=$('raceOrder');let drawn=null,parts='',filled='';
 const flag=(el,name,on)=>{if(el.classList.contains(name)!==!!on)el.classList.toggle(name,!!on)};
 function line(){const li=document.createElement('li');for(const tag of ['i','span','em','b'])li.append(document.createElement(tag));return li}
 function order(rows){
  while(list.children.length>rows.length)list.lastChild.remove();
  while(list.children.length<rows.length)list.append(line());
  const near=around(rows);
  rows.forEach((o,k)=>{
   const li=list.children[k],[no,who,extra,value]=li.children;
   write(no,k+1);write(who,o.name);write(extra,o.extra??'');write(value,o.value);
   flag(li,'me',o.me);flag(li,'out',o.out);flag(li,'risk',o.risk&&!o.me);flag(li,'far',!near.has(o));
  });
 }
 return {
  /** Empty again, for the next race. */
  clear(){drawn=null;parts=filled='';bar.replaceChildren();list.replaceChildren()},
  draw(v){
   write(big,v.place);write(small,v.of);write($('raceTimer'),v.time);hide($('raceTime'),!v.time);
   write($('raceGap'),v.gap===null?'':signed(v.gap,1));flag($('raceGap'),'good',v.gap<0);
   write($('raceLapName'),v.head[0]);write($('raceLap'),v.head[1]);
   for(const c of ['good','bad']){flag($('racePlace'),c,v.tone===c);flag($('raceInfo'),c,v.mood===c)}
   flag($('racePlace'),'long',!v.of);flag(box,'speeds',v.speeds);flag(box,'last',v.hot);flag(box,'near',v.near);
   const cut=v.pips?v.pips[1]:0;
   if(parts!==cut){parts=cut;filled='';bar.replaceChildren(...Array.from({length:cut||1},()=>document.createElement('i')));flag(bar,'whole',!cut)}
   const full=v.pips?v.pips[0]:v.bar.toFixed(3);
   if(filled!==full){filled=full;if(cut)[...bar.children].forEach((i,k)=>{flag(i,'done',k<full-1);flag(i,'now',k===full-1)});else bar.firstChild.style.transform='scaleX('+full+')'}
   if(drawn!==v.rows){drawn=v.rows;order(v.rows)}
   write($('raceMain'),v.main);write($('raceInfo'),v.note);hide($('raceFoot'),!v.main&&!v.note);
  }
 };
}
