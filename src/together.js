import {race,drags} from './rivals.js';
import {sharedTree} from './drag.js';
import {stake} from './street-racers.js';
import {signSVG} from './race-kinds.js';
import {routes} from './routes.js';
import {blocked,car} from './town.js';
import {prepare} from './guide.js';
// Races against real people: one invites, whoever wants to joins, and the server starts them all at the same moment.
// Everybody drives on his own computer. The others are the cars that come over the network, and nobody can be pushed.
// The server's half is `begin` and `racing` in server/server.mjs.
/** The courses to choose from, short ones first. */
export const courses=['velta','diena1','nakts1','dubults','diena2','barons'].map(id=>routes[id]);
/** The straights for a drag of two, the same as against the people of the town. The one nearest to whoever challenges is taken. */
export const straights=drags.map(id=>routes[id]);
export const straightNear=(x,z)=>straights.reduce((a,b)=>Math.hypot(b.start.x-x,b.start.z-z)<Math.hypot(a.start.x-x,a.start.z-z)?b:a);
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
 const s=race({id:route.id,route,entries:[],signal:straights.includes(route)?sharedTree(()=>(startAt-now())/1000):null}),step=s.step,places=gridOf(route);let told=0,over=false;
 s.group=new Set(drivers.map(d=>d.id));s.grid=places[slot%places.length];s.count=Math.max(0,(startAt-now())/1000);
 const mine=()=>route.length-s.left,first=()=>[{me:true,name:'Tu',time:s.result?s.result.time:undefined,metres:mine()},...drivers]
  // Home first, by the clock, then those on the way, and at the end who has given up.
  .sort((a,b)=>(a.time===null)-(b.time===null)||(a.time??Infinity)-(b.time??Infinity)||b.metres-a.metres);
 Object.defineProperty(s,'field',{get:first});
 s.step=(dt,player,struck,hand)=>{
  const t=(now()-startAt)/1000;
  // At the lights of a drag he picks his revs meanwhile.
  if(s.state==='countdown'){s.count=Math.max(0,-t);if(t<0&&!s.lights)return 0;if(!s.lights)s.count=1e-10}
  else if(s.state==='run')s.time=t-dt;
  step(dt,player,struck,hand);
  const list=first();s.place=1+list.findIndex(d=>d.me);
  if(s.state==='done'&&!over){over=true;tell({time:s.result.time})}
  else if(s.state==='run'&&now()-told>400){told=now();tell({metres:Math.max(0,Math.round(mine()))})}
  return 0;
 };
 return s;
}

/** Metres within which a standing player is offered a drag with another one, and the seconds after his finish when nobody can beat him any more: the server
 * takes no time that lies more than two seconds back. */
export const BESIDE=15,SURE=2.7;
/** How a drag of two stands for the player: 'won', 'lost', 'even', or '' as long as the other one may still be quicker. `since`: seconds since green. */
export function verdict(mine,his,since){
 if(mine==null)return 'lost';
 if(his===undefined)return since>mine+SURE?'won':'';
 return his===null||mine<his?'won':mine>his?'lost':'even';
}

/**
 * The invitation, the card where a race is called, the challenge to a drag, and the results. `host`: {$, net, notify, panel, paused, map, metres, clock, sound,
 * free() may he be asked now, start(o) into the race, busy() something at the car already wants the same key,
 * car, carName(kind), pay(ps,won,before) puts the euros of a drag into his purse and returns them}.
 */
export function meeting({$,net,notify,panel,paused,map,metres,clock,sound,free,start,busy,car,carName,pay}){
 let dare=null; // a drag of two that has been asked for: {no,mine,who:{id,name,kind,ps},route,at}
 const beaten=new Set(),euro=n=>n+' €',worth=p=>euro(stake(p.ps,beaten.has(p.name))),strong=p=>carName(p.kind)+', '+p.ps+' ZS';
 let call=null,chosen=courses[0],run=null,shown='';
 const now=()=>performance.now(),inside=()=>call?.in.includes(net.id),left=()=>Math.max(0,Math.ceil((call.at-now())/1000));
 /** What the button of the invitation does now: 'join', 'go' or ''. */
 const deed=()=>!call?'':!inside()?call.in.length<8?'join':'':call.by===net.id&&call.in.length>1?'go':'';
 const wait=()=>Math.max(0,Math.ceil((dare.at-now())/1000)),open2=p=>p&&p.ps>0&&!p.doing;
 /** The nearest player who stands beside this one and could be challenged. */
 function beside(){
  if(!net.id||call||dare||run&&!run.over||busy()||!free()||Math.abs(car.speed)>1.5)return null;
  let best=null,least=BESIDE;
  for(const o of net.others()){const d=Math.hypot(o.x-car.x,o.z-car.z);if(d<least&&Math.abs(o.speed)<6&&open2(o)){least=d;best=o}}
  return best;
 }
 function challenge(p){
  if(!open2(p))return notify('Šis spēlētājs tagad ir aizņemts',3200);
  net.race({t:'rc',to:p.id,r:straightNear(car.x,car.z).id});
 }
 const answer=yes=>{net.race({t:yes?'ra':'rq',no:dare.no});if(!yes){dare=null;paint()}};
 let side=null; // who is offered at the moment
 /** The box at the top as it speaks of a drag, or false when it does not. */
 function paintDare(){
  side=dare||paused()?null:beside();
  if(paused()||!side&&!dare||dare&&!dare.mine&&!free())return false;
  const p=side||dare.who,[title,text,no]=side?[p.name+' · '+strong(p),'Izaicināt uz dragu · '+worth(p),false]
   :dare.mine?[p.name+' · '+strong(p),'Gaidi atbildi · '+wait()+' s',false]:[p.name+' izaicina tevi uz dragu · '+strong(p),'Braukt · '+worth(p)+' · '+wait()+' s',true],key=['d',title,text,busy()].join('|');
  if(key===shown)return true;shown=key;
  $('meetTitle').textContent=title;$('meetText').textContent=text;$('meetGo').disabled=!!dare?.mine;$('meetNo').hidden=!no;
  $('meetGo').classList.toggle('keyless',!!dare?.mine||busy());$('meetCall').hidden=false;return true;
 }
 function paint(){
  if(run?.who&&run.over)close();
  if(paintDare())return;
  const on=!!call&&(inside()||free())&&!paused();
  if(!on){if(shown){shown='';$('meetCall').hidden=true}return}
  const what=deed(),n=call.in.length,title=(inside()?call.route.name:call.name+' aicina: '+call.route.name+' · '+metres(call.route.length))+' · piesakušies: '+n,
   text=(what==='join'?'Piedalīties':what==='go'?'Sākt tagad':inside()?n>1?'Tu brauc':'Gaidi citus':'Vietu vairs nav')+' · '+left()+' s',key=[title,text,what,busy()].join('|');
  if(key===shown)return;shown=key;$('meetNo').hidden=true;
  $('meetTitle').textContent=title;
  $('meetText').textContent=text;$('meetGo').disabled=!what;$('meetGo').classList.toggle('keyless',!what||busy());$('meetCall').hidden=false;
 }
 function act(){
  if(dare){if(dare.mine)return false;answer(true);return true}
  if(side){challenge(side);side=null;return true}
  const what=deed();if(!what)return false;
  net.race(what==='join'?{t:'rj',no:call.no}:{t:'rg',no:call.no});return true;
 }
 function open(){
  // From the results of a drag the same button asks for another one, or says yes to it.
  if(run?.who&&paused()==='results'){
   if(dare)return dare.mine?undefined:answer(true);
   const p=net.player(run.who.id);return p?challenge(p):notify(run.who.name+' vairs nav šeit',3200);
  }
  if(!net.id)return notify('Kopīgajām sacīkstēm vajag savienojumu ar citiem. Izslēdz “Braukt vienam” vai pagaidi brīdi',4200);
  if(call){if(!inside())act();return panel('')}
  $('meetCourses').replaceChildren(...courses.map(r=>{
   const b=document.createElement('button'),name=document.createElement('b'),text=document.createElement('span');
   name.textContent=r.name;text.textContent=metres(r.length)+' · '+r.about;b.setAttribute('aria-pressed',String(r===chosen));
   b.onclick=()=>{chosen=r;for(const x of $('meetCourses').children)x.setAttribute('aria-pressed',String(x===b));map.sketch($('meetMap'),r.p)};b.append(name,text);return b;
  }));
  const free1=net.mates.filter(open2).sort((a,b)=>a.ps-b.ps);
  $('duelSign').innerHTML=signSVG('ielas',{chosen:true});$('duelNone').hidden=free1.length>0;
  $('duelRows').replaceChildren(...free1.map(p=>{
   const b=document.createElement('button'),name=document.createElement('b'),text=document.createElement('span');
   name.textContent=p.name+' · '+worth(p);text.textContent=strong(p);b.onclick=()=>{panel('');challenge(net.player(p.id))};b.append(name,text);return b;
  }));
  panel('meet');map.sketch($('meetMap'),chosen.p);
 }
 $('meetInvite').onclick=()=>{net.race({t:'rn',r:chosen.id});panel('')};
 $('meetGo').onclick=()=>{$('meetGo').blur();act()};$('meetNo').onclick=()=>{$('meetNo').blur();if(dare&&!dare.mine)answer(false)};
 const headline=()=>run.who?'Drags · tu pret '+run.who.name:'Kopīgās sacīkstes · '+run.route.name;
 const seconds=n=>n.toFixed(2).replace('.',',')+' s';
 /** Pays for a drag as soon as it is certain who has won it, and keeps its results up to date. */
 function close(){
  const r=run,his=r.drivers[0].time,mine=r.race.result?.time;
  if(!r.end){
   r.end=verdict(mine,his,(now()-r.startAt)/1000);
   if(r.end&&mine!=null){r.pay=pay(r.who.ps,r.end==='won',beaten.has(r.who.name));if(r.end==='won'){beaten.add(r.who.name);sound.win()}}
   if(r.end&&paused()!=='results'&&r.pay)notify((r.end==='won'?'Uzvara pret '+r.who.name+'! ':'Drags galā. ')+'+'+euro(r.pay),4200);
  }
  if(paused()!=='results'||$('resultsEvent').textContent!==headline())return;
  const s=r.race,ask=dare?.who.id===r.who.id;
  $('resultsAgain').hidden=false;$('resultsAgain').textContent=!ask?'Revanšs':dare.mine?'Gaidi atbildi · '+wait()+' s':'Pieņemt revanšu · '+wait()+' s';$('resultsGo').textContent='Braukt tālāk';
  const key=[r.end,his,r.drivers[0].metres>0].join('|');if(r.painted===key)return;r.painted=key;
  $('resultsTitle').textContent=mine==null?'Neizdevās finišēt':{won:'Uzvara!',lost:'Zaudēji',even:'Neizšķirts','':'Tu esi finišā'}[r.end];
  $('resultsSay').textContent=r.end?r.who.name+': '+strong(r.who):r.who.name+' vēl ir trasē.';
  $('resultsOrder').replaceChildren(...s.field.map((d,i)=>{
   const li=document.createElement('li'),name=document.createElement('span'),time=document.createElement('span');if(d.me)li.className='me';
   name.textContent=(i+1)+'. '+d.name;time.textContent=d.time===undefined?'vēl trasē':d.time===null?'nefinišēja':seconds(d.time);li.append(name,time);return li;
  }));
  $('resultsFacts').replaceChildren(...[['Nopelnīts',r.end?euro(r.pay||0):'...'],...(s.lights?.reaction!=null?[['Tava reakcija',seconds(s.lights.reaction)]]:[]),['Tavs 0–100 km/h',s.sprint===null?'netika':seconds(s.sprint)]]
   .flatMap(([a,b])=>{const t=document.createElement('dt'),d=document.createElement('dd');t.textContent=a;d.textContent=b;return [t,d]}));
 }
 function results(){
  if(run.who){run.painted='';$('resultsEvent').textContent=headline();return}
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
  enter:()=>!!(call||dare||side)&&!$('meetCall').hidden&&!busy()&&act(),
  /** The connection is gone: the numbers of the players mean nothing any more. */
  lost(){call=dare=side=null;if(run&&!run.over){const r=run;run=null;r.stop();notify('Savienojums pārtrūka, kopīgās sacīkstes beigušās',4200)}paint()},
  /** What the server says about the races of this town or room. */
  hear(m){
   if(m.t==='rc'){
    const mine=m.by===net.id,p=net.player(mine?m.to:m.by),route=straights.find(r=>r.id===m.r);if(!p||!route)return;
    dare={no:m.no,mine,who:{id:p.id,name:p.name,kind:p.kind,ps:p.ps},route,at:now()+m.left};
    if(!mine&&free())sound.detector(1);
   }else if(m.t==='rx'&&(m.no===0||dare?.no===m.no)){
    const d=dare;if(m.no)dare=null;
    const why={aiznemts:'Šis spēlētājs tagad ir aizņemts',velak:'Šis spēlētājs tikko atteicās. Pamēģini pēc brīža',ne:d?.who.name+' šoreiz atteicās',laiks:d?.who.name+' neatbildēja'}[m.why];
    if(why&&(!m.no||d.mine))notify(why,3600);
   }else if(m.t==='rn'){
    const route=courses.find(r=>r.id===m.r);if(!route)return;
    const fresh=call?.no!==m.no;call={no:m.no,by:m.by,name:m.name,route,at:now()+m.left,in:m.in};
    if(inside())prepare(route,car,{ms:3}); // he is still driving about: the arrows have to be ready at the start
    if(fresh&&(m.by===net.id||free())&&!paused())sound.detector(1);
   }else if(m.t==='rx'){if(call?.no!==m.no)return;const mine=inside();call=null;if(mine&&m.why)notify('Šoreiz neviens nepieteicās. Pamēģini vēlreiz, kad ir vairāk spēlētāju',4200)}
   else if(m.t==='rs'){
    if(call?.no===m.no)call=null;
    const who=dare?.no===m.no?dare.who:null;if(who)dare=null;
    const slot=m.in.findIndex(p=>p[0]===net.id),route=(who?straights:courses).find(r=>r.id===m.r);if(slot<0||!route)return;
    const drivers=m.in.filter(p=>p[0]!==net.id).map(([id,name])=>({id,name,metres:0,time:undefined})),no=m.no,startAt=net.when(m.n)??now()+m.left,mine=run={no,route,drivers,over:false,who,startAt};
    mine.race=groupRace({route,slot,drivers,startAt,tell:o=>net.race('time' in o?o.time===null?{t:'rq',no}:{t:'rf',no,s:o.time}:{t:'rm',no,m:o.metres})});
    // `stop`: takes him out of the race on the screen. `left`: he has given up himself.
    mine.stop=start({race:mine.race,route,quiet:!!who,left(){if(!mine.over){mine.over=true;net.race({t:'rq',no});if(run===mine)run=null}},
     over(){mine.over=true;results();panel('results');paint()}});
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
