import {race} from './rivals.js';
import {routes} from './routes.js';
import {blocked,car} from './town.js';
import {prepare} from './guide.js';
// Races against real people: one invites, whoever wants to joins, and the server starts them all at the same moment.
// Everybody drives on his own computer. The others are the cars that come over the network, and nobody can be pushed.
// The server's half is `begin` and `racing` in server/server.mjs.
/** The courses to choose from, short ones first. */
export const courses=['velta','diena1','nakts1','dubults','diena2','barons'].map(id=>routes[id]);
/** The place on the road where such a race is called, see race-spots.js. */
export const meetSpot={id:'kopa',kind:'kopa',event:{id:'kopa',type:'kopa',together:true,name:'Kopīgās sacīkstes'},x:-291.49,z:162.95,dir:-.144,night:false,loose:false,wide:7.4};
/** Eight places before the start line, closer to each other than against the opponents of the career. */
export function gridOf(route){
 const out=[];
 for(let i=route.first;i>=2;i-=3)for(const side of [1,-1]){
  const [x,z,half]=route.track[i],dir=route.heading(i),off=side*Math.min(half-1.05,1.75),X=x+Math.cos(dir)*off,Z=z+Math.sin(dir)*off;
  if([-1.12,0,1.12].some(d=>blocked(X+d*Math.sin(dir),Z-d*Math.cos(dir),.88)))continue;
  out.push({x:X,z:Z,dir});
 }
 return out;
}
/**
 * The race of one of them, in the shape of race() in rivals.js. `drivers` are the others, [{id,name,metres,time}], and change while it goes on:
 * `time` is undefined on the way, null for whoever has given up. The clock is the real one from `startAt` (milliseconds of `now()`),
 * so a pause does not stop it. `tell` hears {metres} now and then and {time} once at the end, null without a finish.
 */
export function groupRace({route,slot,drivers,startAt,tell,now=()=>performance.now()}){
 const s=race({id:route.id,route,entries:[]}),step=s.step,places=gridOf(route);let told=0,over=false;
 s.group=new Set(drivers.map(d=>d.id));s.grid=places[slot%places.length];s.count=Math.max(0,(startAt-now())/1000);
 const mine=()=>route.length-s.left,first=()=>[{me:true,name:'Tu',time:s.result?s.result.time:undefined,metres:mine()},...drivers]
  // Home first, by the clock, then those on the way, and at the end who has given up.
  .sort((a,b)=>(a.time===null)-(b.time===null)||(a.time??Infinity)-(b.time??Infinity)||b.metres-a.metres);
 Object.defineProperty(s,'field',{get:first});
 s.step=(dt,player,struck,hand)=>{
  const t=(now()-startAt)/1000;
  if(s.state==='countdown'){s.count=Math.max(0,-t);if(t<0)return 0;s.count=1e-10}
  else if(s.state==='run')s.time=t-dt;
  step(dt,player,struck,hand);
  const list=first();s.place=1+list.findIndex(d=>d.me);
  if(s.state==='done'&&!over){over=true;tell({time:s.result.time})}
  else if(s.state==='run'&&now()-told>400){told=now();tell({metres:Math.max(0,Math.round(mine()))})}
  return 0;
 };
 return s;
}

/**
 * The invitation, the card where a race is called, and the results. `host`: {$, net, notify, panel, paused, map, metres, clock, sound,
 * free() may he be asked now, start(o) into the race, busy() something at the car already wants the same key}.
 */
export function meeting({$,net,notify,panel,paused,map,metres,clock,sound,free,start,busy}){
 let call=null,chosen=courses[0],run=null,shown='';
 const now=()=>performance.now(),inside=()=>call?.in.includes(net.id),left=()=>Math.max(0,Math.ceil((call.at-now())/1000));
 /** What the button of the invitation does now: 'join', 'go' or ''. */
 const deed=()=>!call?'':!inside()?call.in.length<8?'join':'':call.by===net.id&&call.in.length>1?'go':'';
 function paint(){
  const on=!!call&&(inside()||free())&&!paused();
  if(!on){if(shown){shown='';$('meetCall').hidden=true}return}
  const what=deed(),n=call.in.length,title=(inside()?call.route.name:call.name+' aicina: '+call.route.name+' · '+metres(call.route.length))+' · piesakušies: '+n,
   text=(what==='join'?'Piedalīties':what==='go'?'Sākt tagad':inside()?n>1?'Tu brauc':'Gaidi citus':'Vietu vairs nav')+' · '+left()+' s',key=[title,text,what,busy()].join('|');
  if(key===shown)return;shown=key;
  $('meetTitle').textContent=title;
  $('meetText').textContent=text;$('meetGo').disabled=!what;$('meetGo').classList.toggle('keyless',!what||busy());$('meetCall').hidden=false;
 }
 function act(){
  const what=deed();if(!what)return false;
  net.race(what==='join'?{t:'rj',no:call.no}:{t:'rg',no:call.no});return true;
 }
 function open(){
  if(!net.id)return notify('Kopīgajām sacīkstēm vajag savienojumu ar citiem. Izslēdz “Braukt vienam” vai pagaidi brīdi',4200);
  if(call){if(!inside())act();return panel('')}
  $('meetCourses').replaceChildren(...courses.map(r=>{
   const b=document.createElement('button'),name=document.createElement('b'),text=document.createElement('span');
   name.textContent=r.name;text.textContent=metres(r.length)+' · '+r.about;b.setAttribute('aria-pressed',String(r===chosen));
   b.onclick=()=>{chosen=r;for(const x of $('meetCourses').children)x.setAttribute('aria-pressed',String(x===b));map.sketch($('meetMap'),r.p)};b.append(name,text);return b;
  }));
  panel('meet');map.sketch($('meetMap'),chosen.p);
 }
 $('meetInvite').onclick=()=>{net.race({t:'rn',r:chosen.id});panel('')};
 $('meetGo').onclick=()=>{$('meetGo').blur();act()};
 const headline=()=>'Kopīgās sacīkstes · '+run.route.name;
 function results(){
  const list=run.race.field,place=1+list.findIndex(d=>d.me),me=list[place-1],on=list.filter(d=>d.time===undefined).length;
  $('resultsEvent').textContent=headline();$('resultsAgain').hidden=false;$('resultsAgain').textContent='Jaunas sacīkstes';$('resultsGo').textContent='Braukt tālāk';
  $('resultsTitle').textContent=me.time==null?'Neizdevās finišēt':place===1?'Uzvara!':place+'. vieta';
  $('resultsSay').textContent=on?'Vēl trasē: '+on+'. Tabula mainās pati.':'Visi ir galā.';
  $('resultsOrder').replaceChildren(...list.map((d,i)=>{
   const li=document.createElement('li'),name=document.createElement('span'),time=document.createElement('span');if(d.me)li.className='me';
   name.textContent=(i+1)+'. '+d.name;time.textContent=d.time===undefined?'vēl trasē':d.time===null?'nefinišēja':clock(d.time);li.append(name,time);return li;
  }));
  $('resultsFacts').replaceChildren();
 }
 return {
  open,paint,
  /** The key at the car. True when the invitation took it. */
  enter:()=>!!call&&!$('meetCall').hidden&&!busy()&&act(),
  /** The connection is gone: the numbers of the players mean nothing any more. */
  lost(){call=null;if(run&&!run.over){const r=run;run=null;r.stop();notify('Savienojums pārtrūka, kopīgās sacīkstes beigušās',4200)}paint()},
  /** What the server says about the races of this town or room. */
  hear(m){
   if(m.t==='rn'){
    const route=courses.find(r=>r.id===m.r);if(!route)return;
    const fresh=call?.no!==m.no;call={no:m.no,by:m.by,name:m.name,route,at:now()+m.left,in:m.in};
    if(inside())prepare(route,car,{ms:3}); // he is still driving about: the arrows have to be ready at the start
    if(fresh&&(m.by===net.id||free())&&!paused())sound.detector(1);
   }else if(m.t==='rx'){if(call?.no!==m.no)return;const mine=inside();call=null;if(mine&&m.why)notify('Šoreiz neviens nepieteicās. Pamēģini vēlreiz, kad ir vairāk spēlētāju',4200)}
   else if(m.t==='rs'){
    if(call?.no===m.no)call=null;
    const slot=m.in.findIndex(p=>p[0]===net.id),route=courses.find(r=>r.id===m.r);if(slot<0||!route)return;
    const drivers=m.in.filter(p=>p[0]!==net.id).map(([id,name])=>({id,name,metres:0,time:undefined})),no=m.no,mine=run={no,route,drivers,over:false};
    mine.race=groupRace({route,slot,drivers,startAt:net.when(m.n)??now()+m.left,tell:o=>net.race('time' in o?o.time===null?{t:'rq',no}:{t:'rf',no,s:o.time}:{t:'rm',no,m:o.metres})});
    // `stop`: takes him out of the race on the screen. `left`: he has given up himself.
    mine.stop=start({race:mine.race,route,left(){if(!mine.over){mine.over=true;net.race({t:'rq',no});if(run===mine)run=null}},
     over(){mine.over=true;results();panel('results')}});
    if(!mine.stop){run=null;net.race({t:'rq',no})}
   }else if(run?.no===m.no){
    if(m.t==='rm'){const d=run.drivers.find(d=>d.id===m.id);if(d)d.metres=m.m}
    else if(m.t==='rr'){
     for(const [id,,time] of m.in){const d=run.drivers.find(d=>d.id===id);if(d)d.time=time==='on'?undefined:time}
     // The minute after the first one is up, and he is still on the way.
     if(m.end&&!run.over&&run.race.state!=='done'){run.over=true;run.race.result={time:null};run.stop();results();panel('results')}
     else if(run.over&&paused()==='results'&&$('resultsEvent').textContent===headline())results();
    }
   }
   paint();
  }
 };
}
