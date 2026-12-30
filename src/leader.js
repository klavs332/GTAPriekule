import {drive,blocked,closest,wrap} from './town.js';
import {winter} from './season.js';
import {specs} from './specs.js';
import {clamp} from './height.js';
import {lineup,rivalSpec,driverOf,body,nudge,strengthen,FIGHT} from './rivals.js';
import {tow} from './racecraft.js';
import {levelOf} from './difficulty.js';
import {follower} from './police.js';
import {roam,onStreet} from './roam.js';
// Follow the leader: two cars, no course and no checkpoints. Whoever is in front chooses the way. A lot decides
// who starts in front in the first run: he gets points for the gap behind him. In the second one the other one does, and
// his gap burns those points: he has won when none are left, and lost when time is up before. A leader who gets away
// wins at once, in either run. Both runs begin rolling: during the countdown both cars go straight on at the same speed. The one who starts behind may overtake: in the
// first run his own gap then burns the points, PASSED times as fast, in the second one they stand still, and when he stays in front for HOLD seconds he has won.
/** Metres of a gap that win at once, points for every metre and second of the gap, seconds of a run, those between the two, those the one who overtook has to stay in front, how much faster his gap counts, and the metres per second of the rolling start. */
export const DUEL={far:200,rate:.1,time:120,rest:4,hold:10,passed:1.5,roll:50/3.6};
/** Comeback, as COMEBACK in rivals.js: how far behind it begins and is all there, how far ahead he begins to wait and waits most, which
 * share of `full` he gets, in summer and on snow, which part of the level's `wait` he holds back (two cars alone: he who is waited for wins), its change a second, and how much of his attacks is left on snow. At the player's bumper there is none: he who overtakes and stays in front has won. */
export const HELP={behind:[8,45],ahead:[35,120],share:.2,snow:.3,wait:.5,rate:.5,slippery:.15};
/** Between -1 and 1 for a gap in metres, below 0 when the opponent is in front. */
export const helpOf=lead=>{const {behind:[a,b],ahead:[c,d]}=HELP;return lead<0?clamp((-lead-a)/(b-a),0,1):-clamp((lead-c)/(d-c),0,1)};
const COUNT=3,CRUISE={forward:.35,back:0,left:0,right:0,hand:false}; // seconds of the countdown, and the pedals during it
/** How he reads the player in front of him: seconds of his way he foresees and at least so many metres, the sharpest bend he expects (1/m) and how far
 * round (rad), how much slower the player has to be than a moment ago to count as braking (m/s in a second), and the seconds in which
 * somebody who has only run past the other one at a corner is behind again, and the metres of gap from which he may be put back on the street. */
export const READ={ahead:1.1,least:12,bend:.16,round:1.4,brakes:3,astray:4,rescue:25};
/** When he leads: from how many metres behind, or seconds until he is there, the player presses him, and how gladly he then still turns off. Braking for a corner with somebody at the bumper opens the door. */
export const PRESSED={gap:40,soon:3.5,turns:.05};
const STEP=2,SHUT=45,ROUNDS=24,HEADSTART=14; // metres between the points of the trail, and from the player to the opponent at the start, SHUT: points before a bend from which he keeps to the inside when he closes it
/** Where a duel begins. The way from here is anybody's choice. */
export const arenas={};
const arena=(id,name,about,x,z,dir)=>{
 const start={x,z,dir};
 arenas[id]={id,name,about,free:true,start,p:[[x,z]],length:0,radars:[],night:false,
  grid:()=>[start,{x:x+Math.sin(dir)*HEADSTART,z:z-Math.cos(dir)*HEADSTART,dir}]};
};
arena('lideris1','Brīvs ceļš pa pilsētu','Trases nav, ceļu izvēlas līderis',306,-726.5,-1.224);
arena('lideris2','Brīvs ceļš no Aizputes ielas','Trases nav, ceļu izvēlas līderis',-268.8,-47.8,.285);
arena('lideris3','Brīvs ceļš no Gata servisa','Trases nav, sākums Liepājas ielā',-395,-1079,2.401);
arena('anda2','Andas duelis','Trases nav, sākums Vaiņodes ielā uz apļa pusi',11.9,146.7,-1.376);
const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const away=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

/** The way of whoever leads, a point every two metres, and where on it the other one is. */
export function trail(first){
 const points=[[first.x,first.z]],t={points,at:0,
  /** The leader has moved on. */
  mark({x,z}){
   let [u,v]=points.at(-1),d=Math.hypot(x-u,z-v);
   if(d>40){points.push([x,z]);return} // put back on the road
   for(;d>=STEP;d-=STEP){u+=(x-u)*STEP/d;v+=(z-v)*STEP/d;points.push([u,v])}
  },
  /** Which way it goes at its end. */
  get dir(){const [x,z]=points.at(-1),[u,v]=points[Math.max(0,points.length-4)];return points.length<2?first.dir:Math.atan2(x-u,v-z)},
  /** The other one is at `c`. Off the trail he stays where he left it until he finds it again. */
  find(c){
   const near=(from,to,reach)=>{let best=reach*reach,k=-1;for(let i=Math.max(0,from);i<Math.min(points.length,to);i++){const d=(points[i][0]-c.x)**2+(points[i][1]-c.z)**2;if(d<=best){best=d;k=i}}return k};
   let k=near(t.at-6,t.at+20,14);
   // A short cut counts as long as it comes back to the trail.
   if(k<0)k=near(t.at+20,Infinity,9);
   if(k>=0)t.at=k;return t.at;
  }};
 return t;
}

/** The way he drives along the middle `points` of the streets: wide in, close past the inside and wide out, as far as the street lets him.
 * `shut`: {at,side}, a bend at this point that turns to this side. He comes to it on the inside, so that nobody gets past him there. */
export function swift(points,shut=null){
 const n=points.length,low=new Float64Array(n),high=new Float64Array(n),o=new Float64Array(n),half=new Float64Array(n),nx=new Float64Array(n),nz=new Float64Array(n);
 for(let i=0;i<n;i++){
  const [a,b]=points[Math.max(0,i-3)],[c,d]=points[Math.min(n-1,i+3)],l=Math.hypot(c-a,d-b)||1,{s}=closest(...points[i]);
  nx[i]=(b-d)/l;nz[i]=(c-a)/l;half[i]=s?clamp(s.r.w/2-1.5,0,3):0;
 }
 // Where a narrow street joins his the way does not get narrower for him.
 for(const f of [Math.max,Math.min]){const h=half.slice();for(let i=0;i<n;i++)for(let k=Math.max(0,i-4);k<=Math.min(n-1,i+4);k++)half[i]=f(half[i],h[k])}
 for(let i=0;i<n;i++){
  low[i]=-half[i];high[i]=half[i];
  if(shut&&i<=shut.at&&i>shut.at-SHUT){const t=clamp((i-shut.at+SHUT)/12,0,1)*Math.max(0,2*half[i]-.4);if(shut.side>0)low[i]+=t;else high[i]-=t;o[i]=clamp(0,low[i],high[i])}
 }
 // Before its first point the way went straight on: where he thinks again in the middle of a bend, it is a good line from there on, too.
 const x=i=>i<0?points[0][0]+i*STEP*nz[0]:points[i][0]+nx[i]*o[i],z=i=>i<0?points[0][1]-i*STEP*nx[0]:points[i][1]+nz[i]*o[i];
 // Every point moves to where the way bends evenly, in long strokes first. Where it bends most that counts most: one long bend is faster than a short sharp one.
 for(const s of [16,8,4,2,1]){
  const flat=(s*s*4*.0015)**2,much=i=>{const a=x(i-s)-2*x(i)+x(i+s),b=z(i-s)-2*z(i)+z(i+s);return a*a+b*b+flat};
  for(let k=0;k<ROUNDS;k++)for(let i=s;i<n-2*s;i+=s){
   const even=k<ROUNDS/2,u=even?1:much(i-s),v=even?1:much(i),w=even?1:much(i+s),all=u+4*v+w,to=q=>(u*(2*q(i-s)-q(i-2*s))+2*v*(q(i-s)+q(i+s))+w*(2*q(i+s)-q(i+2*s)))/all;
   const there=(to(x)-points[i][0])*nx[i]+(to(z)-points[i][1])*nz[i];o[i]=clamp(even?there:o[i]+(there-o[i])/3,low[i],high[i]);
  }
  if(s>1)for(let i=0;i<n-s;i+=s)for(let k=1;k<s;k++)o[i+k]=clamp(o[i]+(o[i+s]-o[i])*k/s,low[i+k],high[i+k]);
 }
 // The same distance between the points again.
 const out=[points[0].slice()];let u=points[0][0],v=points[0][1];
 for(let i=1;i<n;i++){
  if(o[i]&&blocked(x(i),z(i),1.3))o[i]=0;
  const a=x(i),b=z(i);let d=Math.hypot(a-u,b-v);for(;d>=STEP;d-=STEP){u+=(a-u)*STEP/d;v+=(b-v)*STEP/d;out.push([u,v])}
 }
 return out;
}

/** Where a car is about to be, points every two metres: on along the bend it is taking now. */
export function foresee(c){
 const ahead=[],speed=Math.max(0,c.speed),bend=speed>2?clamp((c.turn||0)/speed,-READ.bend,READ.bend):0;let {x,z,dir}=c,round=0;
 for(let d=STEP;d<=Math.max(READ.least,speed*READ.ahead);d+=STEP){
  if(Math.abs(round)<READ.round){round+=bend*STEP;dir+=bend*STEP}
  x+=Math.sin(dir)*STEP;z-=Math.cos(dir)*STEP;ahead.push([x,z]);
 }
 return ahead;
}

/** The same calls as a race of rivals.js. `duel` is what the screen shows: {run,mine,gap,leads,points,most,far,left,hold}:
 * the `points` of the one who led first, how many they were after the first run, and whether they are `mine`, the player's.
 * Before the second run `grid` is another place and `run` 2. `hold`: seconds until the one who overtook
 * has won, or null. `first` says who leads first, without it the lot does. `entries`: the opponent, from lineup() in rivals.js. */
export function leader({id,snow=winter,player=null,against=player?.kind||'bmw',seed=Math.random()*1e9|0,level,first,entries=lineup(id,player?.spec||specs[against],{snow})}){
 const place=arenas[id],[b]=entries,random=dice(seed),starts=first?first==='me':random()<.5,[mine,his]=starts?place.grid().reverse():place.grid(),him=driverOf(b,against,snow,level,false,0),car=body(b.kind,rivalSpec(b,against,snow,level),his);
 const c={id:b.id,name:b.name,kind:b.kind,color:b.color,plate:b.plate,livery:b.livery,kit:b.kit,tune:b.tune,car},{full:chase,wait}=levelOf(level),ease=Math.min(1,wait/levelOf('normali').wait),make=strengthen(car.spec),share=snow?HELP.snow:HELP.share;let push=0,move=null,turn=null,aside=0,was=0,slows=0,had=0,eases=0,pressed=false,line=null,lane=0,dodge=0,look=0,shy=0,calm=0,lostFor=0,past=null,itch=0,owns=null,offs=0,idle=0,stay=0,jam=0;
 // `front` leads.
 const me={me:true,name:'Tu'},he={me:false,name:b.name},owner=starts?me:he,other=starts?he:me;let run=1,points=0,most=0,total=0,pause=0,held=0;
 let front=owner,way=trail(starts?mine:his),plan=null,pilot=null,ahead=0,passing=0,rest=starts?4:2,gap=HEADSTART,moved=false,from=mine;
 let street=null; // straight on from the start
 const s={id,free:true,drag:false,lights:null,foul:false,route:place,grid:mine,state:'countdown',count:COUNT,time:0,wrong:false,place:starts?1:2,result:null,sprint:null,top:0,flash:null,cars:[c],
  gate:null,left:Infinity,knock:null,table:null,radar:null,armed:false,
  get field(){return [me,he].sort((a,b)=>(b===front)-(a===front))},
  /** How much help the opponent has, -1 to 1. */
  get push(){return push},
  /** What he is doing about the player: 'guard', 'dive', 'cross', 'room' or null, as in rivals.js. */
  get move(){return move},
  get duel(){return {run,mine:starts,gap,leads:front===me,points:Math.ceil(points),most:Math.ceil(most),far:DUEL.far,left:Math.max(0,DUEL.time-s.time),hold:front===leading()||s.state==='countdown'?null:Math.max(0,DUEL.hold-held)}},
  skip(){},
  /** Back on the street: the leader where he is, the other one where he last was on the trail. */
  back(player){
   const lead=front===me,at=lead?way.points.length-1:way.at;
   for(let d=0;d<30;d++){
    const i=Math.max(0,at-d*3),[x,z]=way.points[i],[u,v]=way.points[Math.max(0,i-3)],dir=i?Math.atan2(x-u,v-z):player.dir,q=onStreet(x,z,dir);
    if(Math.hypot(q.x-car.x,q.z-car.z)>6&&[-1.12,0,1.12].every(m=>!blocked(q.x+m*Math.sin(q.dir),q.z-m*Math.cos(q.dir),.88)))return [q.x,q.z,q.dir];
   }
   return [s.grid.x,s.grid.z,s.grid.dir];
  },
  /** What the player's pedals do while he rolls up to the start. */
  get rolling(){return s.state==='countdown'?CRUISE:null},
  step(dt,player){
   if(s.state==='countdown'){s.count=Math.max(0,s.count-dt);if(s.count<1e-9)s.count=0;roll(dt,player);if(!s.count)go(player);return 0}
   s.time+=dt;s.top=Math.max(s.top,player.speed);
   player.tow=tow(player,[car]);car.tow=tow(car,[player]);
   ride(dt,player);
   const hit=nudge(player,car);
   if(s.state==='done')return hit;
   if(s.state==='break'){if((pause-=dt)<=0)second();return hit}
   total+=dt;
   if(away(player,from)>3)moved=true;
   let first=front===me?player:car,last=front===me?car:player;
   if(astray(dt,first,last))[first,last]=[last,first];
   way.mark(first);way.find(last);
   // Along the trail, but driving in circles does not make it longer.
   const straight=away(first,last);
   gap=Math.max(straight,Math.min((way.points.length-1-way.at)*STEP,straight*1.6+10));
   overtaken(dt,first,last);
   // Side by side nobody leads.
   held=front===leading()?0:held+dt;
   if(gap>6&&!(run===2&&front===owner))points=Math.max(0,points+(front===owner?1:run===1?-DUEL.passed:-1)*gap*DUEL.rate*dt);
   s.place=front===me?1:2;
   if(gap>=DUEL.far)finish(front,'far');
   else if(held>=DUEL.hold)finish(front,'passed');
   else if(run===2&&points<=0)finish(other,'burnt');
   else if(s.time>=DUEL.time){if(run===2)finish(owner,'left');else if(points<=0)finish(other,'burnt');else{s.state='break';pause=DUEL.rest;most=points}}
   return hit;
  },
  others:()=>[{id:'rival-'+c.id,name:c.name,kind:c.kind,color:c.color,plate:c.plate,livery:c.livery,kit:c.kit,x:car.x,z:car.z,dir:car.dir,speed:car.speed,steer:car.steer,slip:car.slip,braking:car.braking,hand:car.locked,spin:car.spin,gas:car.gas,engine:car.engine,spec:car.spec,tune:c.tune,real:car}]
 };
 /** The countdown: along the middle of the street, HEADSTART apart, however the road or the ground is. */
 function roll(dt,player){
  street??=roam(place.start.x,place.start.z,place.start.dir,null).grow((COUNT+1)*DUEL.roll+HEADSTART+20).points;
  drive(dt,CRUISE,undefined,snow,car);
  const gone=(COUNT-s.count)*DUEL.roll;
  for(const [c,m] of [[player,front===me?HEADSTART+gone:gone],[car,front===me?gone:HEADSTART+gone]]){
   const k=m/STEP,i=Math.floor(k),[x,z]=street[i],[u,v]=street[i+1];
   Object.assign(c,{x:x+(u-x)*(k-i),z:z+(v-z)*(k-i),dir:Math.atan2(u-x,z-v),speed:DUEL.roll,slip:0,turn:0,steer:0});
  }
 }
 /** From here on everybody drives himself. The trail begins at the one behind. */
 function go(player){
  s.state='run';from={x:player.x,z:player.z};const [first,last]=front===me?[player,car]:[car,player];
  way=trail(last);way.mark(first);
 }
 /** Who has to stay in front in this run. */
 function leading(){return run===1?owner:other}
 /** The player has just overtaken him: he has HOLD seconds to strike back. */
 function strikes(){return front===me&&front!==leading()}
 /** The other way round, both back where it began. */
 function second(){
  run=2;Object.assign(car,{x:mine.x,z:mine.z,dir:mine.dir,speed:0,steer:0,slip:0,turn:0,spin:0,gas:0,braking:false,locked:false,phys:null});
  front=other;plan=pilot=past=null;passing=ahead=held=stay=0;rest=starts?2:4;gap=HEADSTART;Object.assign(s,{grid:his,state:'countdown',count:COUNT,time:0,place:starts?2:1});
 }
 /** The second one is past the first and goes the same way: now he chooses. */
 function overtaken(dt,first,second){
  const dir=way.dir,dx=second.x-first.x,dz=second.z-first.z,along=dx*Math.sin(dir)-dz*Math.cos(dir),side=dx*Math.cos(dir)+dz*Math.sin(dir);
  // Not when the first one is turning off and the second one runs straight on, or was beside him when he braked for the corner.
  ahead=gap<45&&along>(first.speed>3&&(first===car?eases:slows)>READ.brakes?9:3)&&Math.abs(side)<12&&Math.cos(second.dir-dir)>.3&&(Math.abs(first.speed)<3||Math.cos(second.dir-first.dir)>.8)&&second.speed>1?ahead+dt:0;
  if(ahead<.3)return;
  past={front,held,left:READ.astray,from:way.points.length-1,way:trail({x:first.x,z:first.z,dir})};
  ahead=0;front=front===me?he:me;way.at=way.points.length-1;way.mark(second);
  // Somebody shoots past him while he is turning off, too fast to turn with him: he does not give up his corner for that, see astray().
  stay=first===car&&second.speed>pilot.limit*1.25+3&&turnsSoon()?READ.astray:0;if(!stay)plan=null;passing=0;rest=strikes()?.5:3;
 }
 /** `first` has just run past `last`, who took another street: that was no overtaking, `last` still leads. */
 function astray(dt,first,last){
  if(!past)return false;
  past.way.mark(last);if((past.left-=dt)<=0){past=null;return false}
  if(way.points.slice(past.from).some(([x,z])=>Math.hypot(x-last.x,z-last.z)<9))return false;
  const q=closest(last.x,last.z,true);if(q.d>q.s.r.w/2+1)return false;
  way.points.length=past.from+1;way.points.push(...past.way.points);way.at=past.from;
  ({front,held}=past);past=null;if(stay>0)stay=0;else plan=pilot=null;ahead=passing=0;rest=1;return true;
 }
 /** The opponent: ahead of the player on a way of his own, behind him on the player's. */
 function ride(dt,player){
  if(stay>0&&((stay-=dt)<=0||front===he||follows(player))){stay=0;if(front!==he)plan=null}
  const leading_=front===he,leads=leading_||stay>0,go=s.state==='run',speed=Math.abs(car.speed);
  if(dt){const k=Math.min(1,dt*8);slows+=(clamp((was-player.speed)/dt,-20,20)-slows)*k;was=player.speed;eases+=(clamp((had-car.speed)/dt,-20,20)-eases)*k;had=car.speed}
  let draw=null;
  if(leads||passing>0){
   // With the player at his bumper he keeps to the wide straight streets. When that changes he thinks again, unless he is already on the way into a corner.
   if(leads&&plan&&pressed!==presses(player,pressed?1.4:1)){
    pressed=!pressed;const h=pilot.heading(pilot.at),far=(speed*.6+12)/STEP;let clear=pilot.at<line.length-far;for(let k=0;clear&&k<=far;k+=3)clear=Math.abs(wrap(pilot.heading(pilot.at+k)-h))<.25;
    if(clear)plan=null;
   }
   draw=()=>{const l=leads&&!snow?swift(plan.points,plan.shut):plan.points;line??=[];line.length=0;for(const q of l)line.push(q)};
   if(!plan){
    if(leads)pressed=presses(player,1);const stop=speed*speed/12+12,near=pressed;
    plan=roam(car.x,car.z,car.dir,leads?random:null,(a,m)=>a<.35?1:(m<stop?.01:1)*(near?PRESSED.turns:1)).grow(leads?300:600);line=null;draw();pilot=follower(car,line,{snow,keen:true})}
   if(line.length-pilot.at<100){plan.grow(200);draw()}
  }else if(!pilot||pilot.trail!==way.points){pilot=follower(car,way.points,{snow,at:way.at,keen:true});pilot.trail=way.points}
  else pilot.at=clamp(pilot.at,way.at,way.points.length-1);
  // Behind a slower car on a straight road, or one that stands, he pulls out and goes past.
  const f=Math.sin(car.dir),g=-Math.cos(car.dir),dx=player.x-car.x,dz=player.z-car.z,along=dx*f+dz*g,side=dz*f-dx*g;
  rest-=dt;calm-=dt;itch=clamp(itch+(!leads&&gap<FIGHT.dive[1]?dt:-dt/2),0,10);
  // Much slower than the street allows and not just braking for something: that is a chance, and he does not wait politely behind it. One who stands is an obstacle.
  const stands=Math.abs(player.speed)<3,closes=car.speed-player.speed;
  idle=!leads&&go&&passing<=0&&player.speed<Math.min(22,.7*pilot.limit)&&slows<READ.brakes/2?idle+dt:0;
  const chance=idle>(stands?.25:.5)&&along>(stands?-2:4)&&along<(stands?40:clamp(14+closes*3.5,18,40))&&Math.abs(side)<8&&(stands||Math.cos(player.dir-car.dir)>.9&&straight(player));
  if(passing>0){passing-=dt;if(along>5)lane=beside(player,lane,stands?2:.5);
   // The player brakes for a corner or turns off: he does the same instead of flying past.
   const off=along>-5&&Math.abs(player.speed)>3&&(slows>READ.brakes&&(along>9||along>2.5&&Math.abs(side)<1.5)||Math.abs(wrap(player.dir-pilot.heading(pilot.at+2)))>.22);
   if(off){passing=0;plan=null;calm=.8;return ride(0,player)}
   if(stands&&speed<.3&&pilot.reverse<=0&&along>3.5&&along<6.5&&Math.abs(side)<1.5)pilot.reverse=snow?1.6:.9; // still in his boot: back once more
   if(passing<.5&&Math.abs(along)<6)passing=.5; // beside him he does not give up
   if(passing<=0||!lane||Math.abs(side)>9||gap>45){passing=0;plan=null;rest=strikes()?.5:1.5;calm=.5;return ride(0,player)}} // `calm`: he does not begin anew in the same moment, that would never end
  // With a run on him he pulls out while he has it: whoever first brakes behind the other one has to win every metre again.
  else if((chance||!leads&&(rest<0||closes>1.5)&&calm<0&&along>4&&along<(strikes()||closes>1.5?28:18+itch)&&slows<READ.brakes/2&&speed>5&&Math.cos(player.dir-car.dir)>.9&&straight(player))&&(lane=beside(player,0,stands?2:.5))){
   passing=7;idle=0;plan=null;ride(0,player);if(speed<1.5&&along>0&&along<6.5&&Math.abs(side)<2)pilot.reverse=snow?1.6:.9;return ride(dt,player)}
  // He drives by how the player does, in his engine and his tyres, see HELP. Past the player he has only his own.
  push+=clamp((go?helpOf(leading_?gap:-gap):0)-push,-dt*HELP.rate,dt*HELP.rate);
  make(1+(push>0?chase.power*share:wait*HELP.wait)*push,1+chase.grip*share*Math.max(0,push));
  // Well ahead he waits for the player, behind him he dares more, or one overtaking would decide it all.
  const lead=leading_?gap:-gap,pace=him.pace*(lead>40?1-Math.min(.16*ease,(lead-40)/600):1+Math.min(.14,Math.max(0,-lead-15)/400));
  const blockedBy=along>0&&along<9+speed*.8&&Math.abs(side)<1.9&&Math.cos(player.dir-car.dir)>-.2;
  // Nose to nose with a player who does not move: he backs off and goes round him.
  jam=leads&&go&&speed<1&&blockedBy&&along<8?jam+dt:0;if(jam>1.2&&pilot.reverse<=0){jam=0;pilot.reverse=1.5;lane=beside(player,0,2)||(side>0?-1:1);dodge=5}
  // Behind the player he goes by where the player is heading, not only by where he has been.
  const known=way.points.length,reads=!leads&&passing<=0;if(reads)way.points.push(...foresee(player));
  // On the way to a bend he fights for his place, and comes out of an attack ready to go past.
  if(leads&&!snow&&plan.shuts){ // from here on along the inside
   const [x,z]=line[turn.at];let k=0,best=Infinity;plan.points.forEach(([u,v],i)=>{const d=(u-x)**2+(v-z)**2;if(d<best){best=d;k=i}});
   plan.shut={at:k,side:turn.side};plan.shuts=false;draw();best=Infinity;for(let i=pilot.at;i<Math.min(line.length,turn.at+15);i++){const d=(line[i][0]-x)**2+(line[i][1]-z)**2;if(d<best){best=d;turn.at=i}}
   pilot.fresh();owns=null;
  }
  const off=go&&passing<=0?fight(leads,along,side,speed,leads?line:way.points,wrap(player.dir-car.dir),player.speed-car.speed):(move=null,0);
  aside+=clamp(off-aside,-dt*3,dt*3);if(move==='dive'||move==='cross')rest=Math.min(rest,0);
  // He cannot stop behind him any more: brakes and goes round.
  const closing=car.speed-player.speed,hits=!leads&&passing<=0&&along>(Math.abs(side)<1.9?3:-3)&&along<30&&Math.abs(side)<3.6&&closing>1&&closing*closing/(2*Math.max(2,9*(snow?.4:1)-Math.max(0,slows)))>along-5,over=Math.abs(side)>1;
  if(hits&&dodge<=0)lane=over&&beside(player,side>0?-1:1,2)||beside(player,0)||beside(player,0,2); // already half beside him he does not swing back in
  if(hits)dodge=.7;else dodge-=dt;
  // On a new way he begins where he is and joins it bit by bit, the faster he goes the gentler: a jerk of the wheel at 200 km/h is a spin.
  if(owns!==pilot){owns=pilot;offs=clamp(at(car),-4,4)}
  let wish=passing>0&&along>-6||dodge>0&&lane?at(player)+lane*(FIGHT.room+(stands?1.3*Math.abs(Math.sin(player.dir-car.dir)):0)):aside;
  // With somebody at his side his line does not swing over to the other one: he leaves him a car's width of the street, as far as it is there.
  if(passing<=0&&dodge<=0&&Math.abs(along)<7&&Math.abs(side)>1.2&&Math.abs(side)<7){
   const p=leads?line:way.points,{mine,half}=across(p,Math.min(p.length-1,pilot.at+Math.round((4+speed*.5)/STEP))),s=Math.sign(side),edge=Math.max(0,half-1.2);
   if(leads)wish=s*Math.min(s*wish,s*(across([[player.x,player.z]],0,player.dir).mine-mine)-FIGHT.room-.3);
   wish=clamp(wish,-edge-mine,edge-mine);
  }
  const shift=hits||dodge>0||speed<9?6:speed>28?2.2:3.4;offs+=clamp(wish-offs,-dt*shift,dt*shift);
  pilot.side=Math.abs(offs)>.05?offs:0;pilot.fades=slows;pilot.urgent=hits&&Math.abs(side)<1.9;
  if(dt&&go){pilot.side=keepOff(pilot.side,leads||passing>0?line:way.points,speed)}
  const input=go?pilot.step(dt,pace,!leads&&passing<=0||blockedBy&&passing<=0&&along<7&&!(leads&&dodge>0)||passing>0&&along>3.5&&along<6+closing*1.2&&Math.abs(side)<(stands&&speed<4?1.3:1.8)?player:null,Math.abs(side)>2&&Math.cos(player.dir-car.dir)>.985?3:stands&&passing<=0?8.5:5.3+.12*Math.max(0,closing)):{forward:false,back:car.speed>1.5,left:0,right:0,hand:speed<=1.5};
  if(reads)way.points.length=known;
  if(!dt)return;
  if(leading_&&gap>100&&input.forward)input.forward=clamp(1-(gap-100)/120*ease,.45,1); // and not flat out on the straights: only once he is far away, or he would be easy prey
  // Behind a fence or against a wall he would never catch up: once the player is well away he starts again from the street, as the player does with R.
  const [ox,oz]=way.points[way.at],wide=Math.hypot(ox-car.x,oz-car.z)>7;lostFor=go&&reads&&gap>READ.rescue&&(wide||speed<2)?lostFor+dt*(speed<2?2:1):0;
  if(lostFor>2.4){
   lostFor=0;pilot.tries=0;
   for(let k=way.at;k<Math.min(known-READ.rescue/STEP,way.at+25);k++){
    const [x,z]=way.points[k],[u,v]=way.points[k+1],q=closest(x,z,true),dir=Math.atan2(u-x,z-v);
    if(q.d<q.s.r.w/2&&Math.hypot(player.x-x,player.z-z)>12&&[-1.12,0,1.12].every(m=>!blocked(x+m*Math.sin(dir),z-m*Math.cos(dir),1))){way.at=pilot.at=k;Object.assign(car,{x,z,dir,speed:0,slip:0,turn:0,spin:0,steer:0,phys:null});break}
   }
  }
  if(pilot.tries>2){
   const p=leads?line:way.points,k=Math.max(0,Math.min(p.length-2,pilot.at-2)),[x,z]=p[k],[u,v]=p[k+1];pilot.tries=0;
   if(Math.hypot(player.x-x,player.z-z)>6)Object.assign(car,{x,z,dir:Math.atan2(u-x,z-v),speed:0,slip:0,turn:0,steer:0,phys:null});
  }
  if(speed>=.01||!input.hand)drive(dt,input,undefined,snow,car);
 }
 /** Metres to the right of his way, for the sake of the place. A duel is not a lap: whoever has overtaken only has to stay in front for HOLD
  * seconds, so then he closes nearly every door, and whoever has just been overtaken has to strike back at once. Behind the leader every metre
  * costs, and the longer it lasts the more he dares. He knows the bends of his
  * own way, and behind the player those the player has already taken, and he sees which way the player `steers`. */
 function fight(leads,along,side,speed,points,steers,closing){
  move=null;const apart=Math.abs(side),i=pilot.at,n=points.length;
  if(Math.abs(along)<FIGHT.beside&&apart>1.2&&apart<FIGHT.room){move='room';return aside-Math.sign(side)*(FIGHT.room-apart)*.6}
  const decides=front!==leading(),near=leads?along<-FIGHT.guard[0]&&-along<Math.max(FIGHT.guard[1],14+3*closing,speed*1.1):along>FIGHT.dive[0]&&along<FIGHT.dive[1];
  if(!near&&!(leads&&turn?.guard)||apart>8)return 0;
  const bend=k=>wrap(pilot.heading(k+3)-pilot.heading(k-3)),most=Math.min(n-6,i+Math.ceil((leads?Math.max(45,speed*3.2):Math.max(35,speed*2.4))/STEP));
  // The bend he is in stays his bend until he is through it.
  if(turn&&(turn.points!==points||i>turn.at+5))turn=null;
  if(!turn){
   let at=0,sharp=.35;for(let k=Math.max(4,i+2);k<=most;k++){const a=Math.abs(bend(k));if(a>sharp){sharp=a;at=k}else if(at&&k>at+4)break}
   let to=Math.sign(at&&bend(at));
   if(!at&&!leads&&Math.abs(steers)>.25&&Math.abs(steers)<1.6){at=n-1;to=Math.sign(steers)}
   if(!at)return 0;
   turn={points,at,side:to,guard:random()<(decides?1:.88+.12*b.bold)&&!(leads&&along>-8&&side*to>1.2),dive:random()<(.25+.75*b.bold)*(decides?1.3:1+itch/20)*(snow?HELP.slippery:1),cross:side*to>1.3};
   if(leads&&turn.guard&&!snow)plan.shuts=true;
  }
  const before=i<=turn.at,wish=leads?turn.guard&&before?turn.side:0:!turn.dive?0:turn.cross?before?-turn.side:turn.side:before?turn.side:0;
  if(!wish)return 0;
  move=leads?'guard':turn.cross?'cross':'dive';if(leads&&!snow)return 0;
  // As far as the street is wide, and never into something that stands there.
  const [x,z]=points[Math.min(n-1,i+4)],h=pilot.heading(Math.min(n-1,i+4)),q=closest(x,z,true),room=clamp(q.s.r.w/2-1.4,0,1.9),free=[1,.5].find(k=>!blocked(x+wish*room*k*Math.cos(h),z+wish*room*k*Math.sin(h),1.2));
  return free?wish*room*free:0;
 }
 /** Something stands beside the street where he is going to be: so many metres to the side he goes past it. */
 function keepOff(side,p,speed){
  if(look-->0)return side+shy;look=5;
  const mine=at(car),n=p.length,free=o=>[.35,.6,.9].every(t=>{const k=Math.min(n-1,pilot.at+Math.round((2+speed*t)/STEP)),h=pilot.heading(k),w=o+(mine-side)*(1-t);return !blocked(p[k][0]+w*Math.cos(h),p[k][1]+w*Math.sin(h),1.1)});
  let to=0;if(!free(side))to=[.7,-.7,1.4,-1.4,2.1,-2.1,2.8,-2.8].find(o=>free(side+o))??-side;
  shy+=clamp(to-shy,-.35,.35);return side+shy;
 }
 /** Metres to the right of his way where somebody drives. */
 function at({x,z}){
  const p=leadsOrPasses()?line:way.points,f=Math.sin(car.dir),g=-Math.cos(car.dir),k=clamp(pilot.at+Math.round(((x-car.x)*f+(z-car.z)*g)/STEP),0,p.length-1),h=pilot.heading(k);
  return (x-p[k][0])*Math.cos(h)+(z-p[k][1])*Math.sin(h);
 }
 /** How far to the right of the middle of the street a point of a way lies, and half of that street. */
 function across(p,k,h=pilot.heading(k)){const [x,z]=p[k],q=closest(x,z,true);return {mine:(x-q.x)*Math.cos(h)+(z-q.z)*Math.sin(h),half:q.s.r.w/2}}
 function presses(player,k){const d=away(player,car);return d<PRESSED.gap*k||d<(player.speed-car.speed)*PRESSED.soon*k}
 function leadsOrPasses(){return front===he||stay>0||passing>0}
 /** Is he in a corner of his way, or about to turn? */
 function turnsSoon(){const h=pilot.heading(pilot.at);for(let k=2;k<=14;k+=2)if(Math.abs(wrap(pilot.heading(pilot.at+k)-h))>.45)return true;return false}
 /** Has the player taken the same street after all, ahead of him? */
 function follows(player){for(let k=pilot.at+10;k<Math.min(line.length,pilot.at+60);k++)if(Math.abs(wrap(pilot.heading(k)-pilot.heading(pilot.at)))>.7&&Math.hypot(line[k][0]-player.x,line[k][1]-player.z)<5)return true;return false}
 /** The side on which there is street enough to go past somebody: 1 right, -1 left, 0 none. `over`: metres of the verge he takes for it. */
 function beside(player,now,over=.5){
  const q=closest(player.x,player.z,true),half=q.s.r.w/2-.9,a=Math.sin(player.dir),b=-Math.cos(player.dir),{x,z}=q;
  const off=(player.x-x)*-b+(player.z-z)*a,shut=s=>[-3,1,5].some(d=>blocked(player.x+a*d-b*s*FIGHT.room,player.z+b*d+a*s*FIGHT.room,1.1)),room=s=>half-Math.abs(off+s*FIGHT.room)-(shut(s)?9:0);
  if(now&&room(now)>-over-.4)return now;
  const best=room(1)>room(-1)?1:-1;return room(best)>-over?best:0;
 }
 function straight(player){
  const q=roam(car.x,car.z,car.dir,random).grow(90).points,turn=(i,j)=>Math.atan2(q[j][0]-q[i][0],q[i][1]-q[j][1]),a=turn(0,5);
  return [10,20,30,40].every(i=>Math.abs(wrap(turn(i,i+4)-a))<.25);
 }
 /** `why`: 'far' somebody got away, 'passed' he overtook and stayed in front, 'burnt' or 'left' for the points. */
 function finish(who,why){
  s.state='done';s.place=who===me?1:2;
  s.result={won:who===me,place:s.place,time:moved?total:0,why,mine:starts,points:Math.ceil(points),most:Math.ceil(run===1?points:most),order:[who,who===me?he:me].map(o=>({me:o.me,name:o.name,time:total}))};
 }
 return s;
}
