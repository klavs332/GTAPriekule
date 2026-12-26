import {drive,blocked,wrap} from './town.js';
import {winter} from './season.js';
import {clamp} from './height.js';
import {rivals,rivalSpec,driverOf,body,bump} from './rivals.js';
import {follower} from './police.js';
import {roam,onStreet} from './roam.js';
// Follow the leader: two cars, no course and no checkpoints. Whoever is in front chooses the way and gets points for the
// gap behind him. Whoever has GOAL points first wins, and so does a leader who is FAR metres away. Without any drawing.
/** Metres of a gap that win at once, points that win, points for every metre and second of the gap, and seconds until the better one has won. */
export const DUEL={far:200,goal:1000,rate:.1,time:240};
const STEP=2,HEADSTART=14; // metres between the points of the trail, and from the player to the opponent at the start
/** Where a duel begins. The way from here is anybody's choice. */
export const arenas={};
const arena=(id,name,about,x,z,dir)=>{
 const start={x,z,dir};
 arenas[id]={id,name,about,free:true,start,p:[[x,z]],length:0,radars:[],night:false,
  grid:()=>[start,{x:x+Math.sin(dir)*HEADSTART,z:z-Math.cos(dir)*HEADSTART,dir}]};
};
arena('lideris1','Brīvs ceļš pa pilsētu','Trases nav, ceļu izvēlas līderis',80,-812.4,1.938);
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

/** The same calls as a race of rivals.js. `duel` is what the screen shows: {gap,leads,points,theirs,goal,far,left}. */
export function leader({id,snow=winter,player=null,against=player?.kind||'bmw',seed=Math.random()*1e9|0,level}){
 const place=arenas[id],[mine,his]=place.grid(),[b]=rivals(id),random=dice(seed),him=driverOf(b,against,snow,level),car=body(b.kind,rivalSpec(b.id,against,snow,level),his);
 const c={id:b.id,name:b.name,kind:b.kind,color:b.color,plate:b.plate,tune:b.tune,car,react:.12+random()*.25};
 // Both are {me,points}; `front` leads.
 const me={me:true,name:'Tu',points:0},he={me:false,name:b.name,points:0};
 let front=he,way=trail(his),plan=null,pilot=null,ahead=0,passing=0,rest=2,gap=HEADSTART,last=mine,moved=false;
 const s={id,free:true,drag:false,lights:null,foul:false,route:place,grid:mine,state:'countdown',count:3,time:0,wrong:false,place:2,result:null,sprint:null,top:0,flash:null,cars:[c],
  gate:null,left:Infinity,knock:null,table:null,radar:null,armed:false,
  get field(){return [me,he].sort((a,b)=>(b===front)-(a===front))},
  get duel(){return {gap,leads:front===me,points:Math.floor(me.points),theirs:Math.floor(he.points),goal:DUEL.goal,far:DUEL.far,left:Math.max(0,DUEL.time-s.time)}},
  skip(){},
  /** Back on the street: the leader where he is, the other one where he last was on the trail. */
  back(player){
   const lead=front===me,at=lead?way.points.length-1:way.at;
   for(let d=0;d<30;d++){
    const i=Math.max(0,at-d*3),[x,z]=way.points[i],[u,v]=way.points[Math.max(0,i-3)],dir=i?Math.atan2(x-u,v-z):player.dir,q=onStreet(x,z,dir);
    if(Math.hypot(q.x-car.x,q.z-car.z)>6&&[-1.12,0,1.12].every(m=>!blocked(q.x+m*Math.sin(q.dir),q.z-m*Math.cos(q.dir),.88)))return [q.x,q.z,q.dir];
   }
   return [mine.x,mine.z,mine.dir];
  },
  step(dt,player){
   if(s.state==='countdown'){s.count=Math.max(0,s.count-dt);if(s.count<1e-9){s.count=0;s.state='run'}return 0}
   s.time+=dt;s.top=Math.max(s.top,player.speed);
   ride(dt,player);
   const hit=bump(player,car);
   if(s.state==='done')return hit;
   if(away(player,mine)>3)moved=true;
   const first=front===me?player:car,second=front===me?car:player;
   way.mark(first);way.find(second);
   // Along the trail, but driving in circles does not make it longer.
   const straight=away(first,second);
   gap=Math.max(straight,Math.min((way.points.length-1-way.at)*STEP,straight*1.6+10));
   overtaken(dt,first,second);
   if(gap>6)front.points+=gap*DUEL.rate*dt; // side by side nobody leads
   s.place=front===me?1:2;
   if(gap>=DUEL.far)finish(front,true);
   else if(front.points>=DUEL.goal)finish(front);
   else if(s.time>=DUEL.time)finish(me.points>he.points?me:he);
   return hit;
  },
  others:()=>[{id:'rival-'+c.id,name:c.name,kind:c.kind,color:c.color,plate:c.plate,x:car.x,z:car.z,dir:car.dir,speed:car.speed,steer:car.steer,slip:car.slip,braking:car.braking,hand:car.locked,spin:car.spin,gas:car.gas,engine:car.engine,spec:car.spec,tune:c.tune,real:car}]
 };
 /** The second one is past the first and goes the same way: now he chooses. */
 function overtaken(dt,first,second){
  const dir=way.dir,along=(second.x-first.x)*Math.sin(dir)-(second.z-first.z)*Math.cos(dir);
  ahead=gap<45&&along>3&&Math.cos(second.dir-dir)>.3&&second.speed>1?ahead+dt:0;
  if(ahead<.3)return;
  ahead=0;front=front===me?he:me;way.at=way.points.length-1;way.mark(second);plan=null;passing=0;rest=3;
 }
 /** The opponent: ahead of the player on a way of his own, behind him on the player's. */
 function ride(dt,player){
  const leads=front===he,go=s.time>=c.react&&s.state==='run',speed=Math.abs(car.speed);
  if(leads||passing>0){
   if(!plan){plan=roam(car.x,car.z,car.dir,random).grow(600);pilot=follower(car,plan.points,{snow})}
   if(plan.points.length-pilot.at<150)plan.grow(400);
  }else if(!pilot||pilot.trail!==way.points){pilot=follower(car,way.points,{snow,at:way.at});pilot.trail=way.points}
  // Behind a slower car on a straight road he pulls out and goes past.
  const f=Math.sin(car.dir),g=-Math.cos(car.dir),dx=player.x-car.x,dz=player.z-car.z,along=dx*f+dz*g,side=dz*f-dx*g;
  rest-=dt;
  if(passing>0){passing-=dt;if(passing<=0||Math.abs(side)>9||gap>45){passing=0;plan=null;rest=3;return ride(0,player)}}
  else if(!leads&&rest<0&&along>4&&along<16&&speed>5&&Math.cos(player.dir-car.dir)>.9&&straight(player)){passing=7;plan=null;return ride(dt,player)}
  // Well ahead he waits for the player, behind him he dares more, or one overtaking would decide it all.
  const lead=leads?gap:-gap,pace=him.pace*(lead>40?1-Math.min(.16,(lead-40)/600):1+Math.min(.14,Math.max(0,-lead-15)/400));
  const blockedBy=along>0&&along<9+speed*.8&&Math.abs(side)<1.9&&Math.cos(player.dir-car.dir)>-.2;
  pilot.side=passing>0&&along>-6?(side>0?-1:1)*2.4:0;
  const input=go?pilot.step(dt,pace,!leads&&passing<=0&&gap<40||blockedBy&&along<7?player:null,5.5):{forward:false,back:car.speed>1.5,left:0,right:0,hand:speed<=1.5};
  if(!dt)return;
  if(leads&&gap>60&&input.forward)input.forward=clamp(1-(gap-60)/160,.45,1); // and not flat out on the straights
  if(pilot.tries>2){
   const p=leads?plan.points:way.points,k=Math.max(0,Math.min(p.length-2,pilot.at-2)),[x,z]=p[k],[u,v]=p[k+1];pilot.tries=0;
   if(Math.hypot(player.x-x,player.z-z)>6)Object.assign(car,{x,z,dir:Math.atan2(u-x,z-v),speed:0,slip:0,turn:0,steer:0,phys:null});
  }
  if(speed>=.01||!input.hand)drive(dt,input,undefined,snow,car);
 }
 function straight(player){
  const q=roam(car.x,car.z,car.dir,random).grow(90).points,turn=(i,j)=>Math.atan2(q[j][0]-q[i][0],q[i][1]-q[j][1]),a=turn(0,5);
  return [10,20,30,40].every(i=>Math.abs(wrap(turn(i,i+4)-a))<.25);
 }
 function finish(who,far=false){
  s.state='done';s.place=who===me?1:2;
  s.result={won:who===me,place:s.place,time:moved?s.time:0,far,points:Math.floor(me.points),order:[who,who===me?he:me].map(o=>({me:o.me,name:o.name,points:Math.floor(o.points),time:s.time}))};
 }
 return s;
}
