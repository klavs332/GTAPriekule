// Real players touch each other: two pages with a car each, the server between them, and messages that take their time
// (src/group-contact.js, predict() in src/net.js). Every page runs the real network(), with a clock of its own.
//   node tools/group_contact_test.mjs numbers   what a blow does, as a table
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`export {carry,quickest,network,trail} from './net.js';export {contacts} from './group-contact.js';
 export {drive,blocked,carBlocked,specs,airfieldBox,onAirfield} from './town.js';export {SPARED} from './engine-word.js';export {overlap,massOf,world,setWorld,spare,sparing} from './contact.js';export {bump} from './rivals.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {carry,quickest,network,trail,contacts,drive,blocked,carBlocked,specs,airfieldBox,onAirfield,overlap,massOf,world,setWorld,bump,SPARED,spare,sparing}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const numbers=process.argv[2]==='numbers',idle={forward:false,back:false,left:0,right:0,hand:false};
const make=(kind,x,z,dir,speed)=>({x,z,dir,speed,slip:0,steer:0,turn:0,spin:0,km:0,kind,spec:specs[kind],blows:[]});
const random=seed=>()=>(seed=seed*16807%2147483647)/2147483647;
/** Open ground to drive `far` metres to the north. */
const open=(()=>{
 const far=120;
 for(let x=-2000;x<2000;x+=40)for(let z=-2000;z<2000;z+=40){
  let free=true;for(let v=-20;free&&v<=far;v+=3)for(let u=-15;free&&u<=15;u+=3)free=!blocked(x+u,z-v,1.6);
  if(free)return [x,z];
 }
})();
/** Rolls freely, without tyres that could hide a mistake. */
function coast(dt,c){
 const [vx,vz]=world(c);c.x+=vx*dt;c.z+=vz*dt;c.dir+=c.turn*dt;c.turn*=Math.exp(-3*dt);setWorld(c,vx,vz);
}
/**
 * Two or more pages for `time` seconds. `cars`: {kind,x,z,dir,speed} from the middle of the free place, `move(dt,car,t)` drives one.
 * `way` one leg between a page and the server in ms, `shake` how much it varies. `touch` false: they go through each other.
 */
function meet(cars,{time=4,fps=60,way=[30,60],shake=8,move=coast,touch=true,ahead=true,seed=7,each=()=>{}}={}){
 const names=['location','WebSocket','performance','setInterval'],before=names.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]),put=(k,value)=>Object.defineProperty(globalThis,k,{value,configurable:true,writable:true});
 const rnd=random(seed),real=globalThis.performance;let clock=0,socket;const box={now:()=>clock,timeOrigin:real.timeOrigin};
 try{
  put('location',{protocol:'http:',host:'spele'});put('performance',box);put('setInterval',()=>0);
  const post=[];let order=0;const mail=(at,go)=>post.push({at,go,order:order++});
  const pages=cars.map((c,i)=>{
   const p={i,id:i+1,skew:5000+i*7777,leg:c.leg??way[0]+(way[1]-way[0])*rnd(),up:0,down:0,rest:rnd()*.01,next:rnd()*1000/fps,frame:0,hit:0,passed:0,car:make(c.kind||'golf',open[0]+(c.x||0),open[1]+(c.z||0),c.dir||0,c.speed||0),quick:quickest(),pose:null};
   put('WebSocket',class{constructor(){socket=this;this.readyState=1;this.bufferedAmount=0}close(){}
    send(text){const m=JSON.parse(text);if(m.t!=='p')return;const t=clock-p.skew,at=p.up=Math.max(p.up,t+p.leg-Math.log(1-rnd()*.99)*shake);
     mail(at,()=>{p.when=m.at+p.quick(at-m.at,at);p.pose=m.p.map((v,k)=>Math.round(v*[100,100,1000,100,100,1000,1][k])/[100,100,1000,100,100,1000,1][k])})}});
   p.net=network({state:()=>[p.car.x,p.car.z,p.car.dir,p.car.speed,0,p.car.slip,p.car.spared?SPARED:0],onPlayers(){},onSeason(){},onNotice(){},onErrand(){}});
   clock=p.skew;p.net.roam('A','golf',false,[]);p.socket=socket;
   p.say=m=>{clock=p.skew+p.now;p.socket.onmessage({data:JSON.stringify(m)})};p.now=0;
   p.say({t:'hi',town:true,snow:false,id:p.id,host:1,players:cars.map((o,k)=>[k+1,'A',o.kind||'golf',[],0])});
   if(ahead)p.net.predict(new Set(cars.map((_,k)=>k+1).filter(k=>k!==p.id)));
   p.touch=contacts({now:()=>p.frame});return p;
  });
  // They have known each other for two seconds when it begins: until then all stand or roll on the spot, as poses only.
  const lead=2000,home=pages.map(p=>({...p.car}));
  for(let t=0;t<lead+time*1000;t++){
   if(t%66===11){
    const list=pages.filter(p=>p.pose).map(p=>[p.id,...p.pose,Math.max(0,Math.round(t-p.when))]);pages.forEach(p=>p.pose=null);
    if(list.length)for(const p of pages){const at=p.down=Math.max(p.down,t+p.leg-Math.log(1-rnd()*.99)*shake);mail(at,()=>{p.now=at;p.say({t:'s',n:t,p:list})})}
   }
   post.sort((a,b)=>a.at-b.at||a.order-b.order);while(post.length&&post[0].at<=t)post.shift().go();
   for(const p of pages)if(t>=p.next){
    const now=p.next;p.next+=1000/fps;clock=p.frame=now+p.skew;p.net.picture(p.frame);
    p.rest+=1/fps;const steps=Math.floor(p.rest*100+1e-9);p.rest-=steps*.01;
    if(now<lead){ // rolling in: exactly on the line that leads to the start
     const h=home[p.i],d=(now-p.rest*1000-lead)/1000;p.car.x=h.x+Math.sin(h.dir)*h.speed*d;p.car.z=h.z-Math.cos(h.dir)*h.speed*d;p.net.others();
    }else for(let k=0;k<steps;k++){
     (cars[p.i].move||move)(.01,p.car,(now-lead)/1000);p.others=p.net.others();
     if(touch)p.hit=Math.max(p.hit,p.touch.step(.01,p.car,p.others));
     assert.ok(Number.isFinite(p.car.x+p.car.z+p.car.dir+p.car.speed+p.car.slip+p.car.turn),'not a number');
    }
    p.net.drawn(p.frame-p.rest*1000);
    if(now>=lead)each(p,pages,(now-lead)/1000);
   }
  }
  return pages;
 }finally{for(const [k,d] of before)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}
}
/** Metres that one car is inside the other in the real world. */
const depth=pages=>overlap(pages[0].car,pages[1].car)?.over||0;
const north=c=>-world(c)[1];

/** The chaser runs into the tail of the leader. */
function rear(o={}){
 const fast=o.fast||16,slow=o.slow||10,kinds=o.kinds||['golf','golf'];let deep=0;
 const [a,b]=meet([{kind:kinds[0],z:0,speed:fast,x:o.off||0,leg:o.legs?.[0]},{kind:kinds[1],z:-9,speed:slow,leg:o.legs?.[1]}],{time:o.time||3.2,...o,each:(p,all)=>deep=Math.max(deep,depth(all))});
 const ma=massOf(a.car),mb=massOf(b.car),was=ma*fast+mb*slow,now=ma*north(a.car)+mb*north(b.car);
 return {chaser:north(a.car),leader:north(b.car),hits:[a.hit,b.hit],momentum:100*(now-was)/was,passed:100*Math.abs(now-was)/(ma*mb/(ma+mb)*(fast-slow)),deep,a,b};
}
/** How far beside the truth the other one is shown, on average and at most. `bend` rad/s. */
function shown(speed,bend,ahead,o={}){
 let sum=0,n=0,most=0,rough=0,was=null;
 meet([{speed:0,x:0,z:0},{speed,x:8,z:0}],{time:3,touch:false,ahead,...o,move:(dt,c)=>{c.dir+=c.speed?bend*dt:0;coast(dt,c)},each(p,all,t){
  if(p.id!==1||t<1||!p.others)return;const [o]=p.others,c=all[1].car;
  // The truth is as old as the last picture of the other page: bring it to this moment.
  const age=(p.frame-p.skew-(all[1].frame-all[1].skew)+all[1].rest*1000)/1000,q=carry([0,c.x,c.z,c.dir,c.speed,0,0,0],age,c.speed?bend:0),off=Math.hypot(o.x-q[1],o.z-q[2]);
  sum+=off;n++;most=Math.max(most,off);
  if(was){const v=Math.hypot(o.x-was.x,o.z-was.z)*(o.fps||60);rough=Math.max(rough,Math.abs(v-speed)/speed*100)}was={x:o.x,z:o.z};
 }});
 return {mean:sum/n,most,rough};
}
/** Anything that lasts: how deep they get, the highest speed over the ground and the greatest change of it within one picture. */
function scene(cars,o={}){
 let deep=0,fastest=0,jerk=0;const was=[],blows=cars.map(()=>0);
 const pages=meet(cars,{time:4,...o,each(p,all,t){
  const [vx,vz]=world(p.car),w=was[p.i];fastest=Math.max(fastest,Math.hypot(vx,vz));
  if(w){const d=Math.hypot(vx-w[0],vz-w[1]);jerk=Math.max(jerk,d);if(d>.5)blows[p.i]++}was[p.i]=[vx,vz];
  if(t>.05)deep=Math.max(deep,depth(all));o.each?.(p,all,t);
 }});
 return {pages,deep,fastest,jerk,blows};
}
/** The same on a single page, where both are bodies of one simulation: what it should look like. */
function alone(cars,{time=4,move=coast}={}){
 const list=cars.map(c=>make(c.kind||'golf',open[0]+(c.x||0),open[1]+(c.z||0),c.dir||0,c.speed||0));
 for(let i=0;i<time*100;i++){list.forEach((c,k)=>(cars[k].move||move)(.01,c));bump(list[0],list[1])}
 return list;
}
const gas={...idle,forward:true},go=input=>(dt,c)=>drive(dt,input,0,false,c);
const scenes={
 /** Side by side, both steering into each other with the foot down. */
 rub:[{x:0,speed:15,move:go({...gas,right:.12})},{x:2.6,speed:15,move:go({...gas,left:.12})}],
 /** Full throttle against the tail of someone who only rolls. */
 push:[{z:0,speed:14,move:go(gas)},{z:-6,speed:10,move:go(idle)}],
 /** The one in front stands on the brakes. */
 brake:[{z:0,speed:18,move:go(gas)},{z:-7,speed:18,move:go({...idle,back:true})}],
 head:[{z:0,speed:12,move:go(idle)},{z:-20,speed:12,dir:Math.PI,move:go(idle)}],
 side:[{x:-8,z:-10,dir:Math.PI/2,speed:10,move:go(idle)},{x:1.4,z:2,speed:12,move:go(idle)}],
 corner:[{z:0,x:-1.2,speed:18,move:go(gas)},{z:-6,speed:14,move:go(gas)}],
};
if(numbers){
 const f=v=>+v.toFixed(2),rows=[];
 for(const [speed,bend] of [[25,0],[25,.5],[15,.8]])for(const ahead of [false,true]){const r=shown(speed,bend,ahead);rows.push({speed,bend,ahead,mean:f(r.mean),most:f(r.most),'uneven %':f(r.rough)})}
 console.table(rows);
 const hits=[];
 for(const fps of [20,60,144])for(const o of [{},{fast:25,slow:10},{fast:12},{kinds:['bmw','t5']},{off:.9},{way:[15,20]},{way:[70,110],shake:20},{seed:5}]){
  const r=rear({fps,...o});hits.push({fps,...{...o,kinds:o.kinds?.join(),way:o.way?.join()},chaser:f(r.chaser),leader:f(r.leader),hits:r.hits.map(f).join(),'momentum %':f(r.momentum),'of blow %':f(r.passed),deep:f(r.deep)});
 }
 for(const legs of [[15,60],[60,15],[15,110],[110,15]]){const r=rear({legs});hits.push({fps:60,legs:legs.join(),chaser:f(r.chaser),leader:f(r.leader),hits:r.hits.map(f).join(),'momentum %':f(r.momentum),'of blow %':f(r.passed),deep:f(r.deep)})}
 console.table(hits);
 const wild=[];
 for(const fps of [20,60])for(const seed of [1,2,3])for(const [name,go] of Object.entries(scenes)){
  const time=name==='brake'?2:4,r=scene(go,{fps,seed,time}),[A,B]=alone(go,{time});wild.push({name,fps,seed,hits:r.pages.map(p=>f(p.hit)).join(),speeds:r.pages.map(p=>f(p.car.speed)).join(),dirs:r.pages.map(p=>f(p.car.dir)).join(),alone:[A,B].map(c=>f(c.speed)+'/'+f(c.dir)).join(' '),apart:f(Math.hypot(r.pages[0].car.x-r.pages[1].car.x,r.pages[0].car.z-r.pages[1].car.z))+'/'+f(Math.hypot(A.x-B.x,A.z-B.z)),deep:f(r.deep),fastest:f(r.fastest),jerk:f(r.jerk),blows:r.blows.join()});
 }
 console.table(wild);process.exit();
}

test('With predict() the other car is where it really is by now, on a straight and in a bend',()=>{
 for(const [speed,bend] of [[25,0],[25,.5],[15,.8]]){
  const late=shown(speed,bend,false),now=shown(speed,bend,true);
  assert.ok(late.mean>speed*.2,'without it '+late.mean+' m');assert.ok(now.mean<.4,now.mean+' m');assert.ok(now.most<.6,now.most+' m at most');
  assert.ok(now.rough<5,'from picture to picture '+now.rough+' %');
 }
 // Two connections that are not alike put him half of the difference beside the truth.
 const r=shown(25,0,true,{way:[15,90]});assert.ok(r.mean<1.3,r.mean+' m');
});
test('In a race of bends, with gas, brakes and messages that come late, he stays on his line and runs evenly',()=>{
 // The way he drives: every .01 s [x,z,dir,speed], 8 to 25 m/s with up to 1.2 rad/s.
 const way=[[0,0,0,16]],leg=40;for(let i=1;i<4000;i++){let [x,z,dir,v]=way.at(-1);const t=i/100;dir+=.012*Math.sin(t*1.3)*Math.sin(t*.31);v=Math.max(8,Math.min(25,v+.07*Math.sin(t*1.1)));way.push([x+Math.sin(dir)*v*.01,z-Math.cos(dir)*v*.01,dir,v])}
 const at=ms=>{const i=Math.min(way.length-2,Math.floor(ms/10)),f=ms/10-i;return way[i].map((v,k)=>v+(way[i+1][k]-v)*f)};
 const rnd=random(41),mail=[];let last=0;
 for(let t=0;t<39000;t+=66){const [x,z,dir,v]=at(t);last=Math.max(last,t+2*leg+rnd()*30+(rnd()<.02?200:0));mail.push([last,[t,x,z,dir,v,0,0,0]])}
 const he=trail(),far=[],uneven=[];let was=null;
 for(let t=100;t<38000;t+=1000/60){
  while(mail[0][0]<=t)he.add(mail[0][1],mail.shift()[0]-2*leg);
  const p=he.at(t-2*leg,2*leg),r=at(t);if(t<3000)continue;
  far.push(Math.hypot(p[1]-r[0],p[2]-r[1]));if(was)uneven.push(Math.abs(Math.hypot(p[1]-was[1],p[2]-was[2])*60-r[3]));was=p;
 }
 const part=(list,k)=>list.sort((a,b)=>a-b)[Math.floor(list.length*k)],what=[part(far,.5),part(far,.95),part(far,1-1e-9),part(uneven,.95),part(uneven,1-1e-9)].map(v=>v.toFixed(2)).join(' ');
 if(process.env.SHOW)console.log(what);
 assert.ok(part(far,.95)<.35&&part(far,1-1e-9)<1.2,'beside his line '+what);assert.ok(part(uneven,.95)<1.5,'jerks '+what);
});
test('Into the tail of another: the chaser loses what the leader wins, on both pages and at any frame rate',()=>{
 for(const o of [{},{fast:25},{fast:12},{kinds:['bmw','t5']},{off:.9},{way:[15,20]},{way:[70,110],shake:20},{legs:[15,110]},{legs:[110,15]}]){
  const all=[20,60,144].map(fps=>rear({fps,...o})),v=(o.fast||16)-(o.slow||10);
  for(const r of all){
   const what=JSON.stringify(o)+' '+[r.chaser,r.leader,r.momentum].map(v=>v.toFixed(2));
   assert.ok(r.chaser<(o.fast||16)-v*.3&&r.leader>10+v*.25,what);assert.ok(r.leader>r.chaser&&r.leader-r.chaser<v*.4,what);
   assert.ok(r.passed<(o.legs?35:15),what+' of the blow lost or won: '+r.passed);assert.ok(r.deep<1.6,'inside each other '+r.deep);
   assert.ok(Math.abs(r.chaser-all[1].chaser)<.6&&Math.abs(r.leader-all[1].leader)<.6,'other at 60 pictures '+what);
  }
 }
});
test('Rubbing, pushing, braking in front, head-on and into the side: much as on a single page, and nobody flies off',()=>{
 for(const [name,cars] of Object.entries(scenes)){
  const time=name==='brake'?2:4,one=alone(cars,{time});
  for(const fps of [20,60])for(const seed of [1,2]){
   const r=scene(cars,{fps,seed,time}),what=`${name} ${fps} ${r.pages.map(p=>p.car.speed.toFixed(1))} alone ${one.map(c=>c.speed.toFixed(1))}`;
   r.pages.forEach((p,i)=>{assert.ok(p.hit>1.5,what+' no blow');assert.ok(Math.abs(p.car.speed-one[i].speed)<5,what);assert.ok(Math.abs(p.car.dir-one[i].dir)<.35,what+' turned '+p.car.dir)});
   assert.ok(r.deep<1.2,what+' inside each other '+r.deep);assert.ok(r.fastest<Math.max(27,...one.map(c=>c.speed+.5)),what+' '+r.fastest);
   assert.ok(r.jerk<14,what+' jerk '+r.jerk);assert.ok(Math.max(...r.blows)<=8,what+' blows '+r.blows);
  }
 }
});
/** One page, and the others as entries of a list that is given anew in every picture. */
function page(player,entries,steps,each=()=>{},options={}){
 let t=1000;const c=contacts({now:()=>t,...options}),hits=[];
 for(let i=0;i<steps;i++){
  if(i%2===0){t+=20;entries.forEach(e=>{e.x+=Math.sin(e.dir)*e.speed*.02;e.z-=Math.cos(e.dir)*e.speed*.02})}
  each(i);coast(.01,player);hits.push(c.step(.01,player,entries.map(e=>Object.freeze({...e}))));
 }
 return {hits,c};
}
const [X,Z]=open,other=(x,z,speed=0,dir=0)=>({id:2,kind:'golf',x:X+x,z:Z+z,dir,speed,slip:0});
test('Free driving keeps the impulse without adding dents or clearing old ones',()=>{
 const run=damage=>{
  const me=make('golf',X,Z+8,0,14);me.blows.push({speed:3});
  const hit=Math.max(...page(me,[other(0,0)],50,undefined,{damage}).hits);
  return {hit,speed:me.speed,blows:me.blows};
 };
 const race=run(true),free=run(false);
 assert.ok(race.hit>10&&race.blows.length>1);
 assert.equal(free.hit,race.hit);assert.equal(free.speed,race.speed);
 assert.deepEqual(free.blows,[{speed:3}]);
});
test('In the street a parked driver can be pushed and a braked car cannot be crossed',()=>{
 const parked=make('golf',X,Z,0,0);
 const incoming=page(parked,[other(0,40,10)],400,undefined,{street:true});
 assert.ok(Math.max(...incoming.hits)>8&&parked.speed>1);
 for(const dir of [0,Math.PI/2]){
  const me=make('golf',X,Z+42,0,10),he=other(0,0,0,dir);
  const r=page(me,[he],550,()=>{me.speed=Math.max(2,me.speed)},{street:true});
  assert.ok(Math.max(...r.hits)>8);
  assert.ok(me.z>Z+2&&(overlap(me,he)?.over||0)<.25);
  assert.equal(me.blows.length,0);
 }
});
test('Whoever has stood for three seconds is air until he drives off and is clear',()=>{
 const at=wait=>{const me=make('golf',X,Z+wait*6+6,0,6);return Math.max(...page(me,[other(0,0)],(wait+2)*100).hits)};
 assert.ok(at(1)>3,'a short stop is still solid');assert.equal(at(5),0);
 // He drives off while I am inside him: only when we are apart does he count again.
 const me=make('golf',X,Z+36,0,6),he=other(0,0),r=page(me,[he],1100,i=>{if(i===580)he.speed=8;if(i===760)he.speed=1});
 assert.equal(Math.max(...r.hits.slice(0,760)),0);assert.ok(Math.max(...r.hits.slice(760))>2,'solid again');
 // I stood: the others go through me, as I am air for them.
 assert.equal(Math.max(...page(make('golf',X,Z,0,0),[other(0,36,6)],1100).hits),0);
});
test('Nobody is thrown out of a car that appears or lands inside another',()=>{
 for(const fps of [20,60]){
  const r=scene([{speed:10},{x:.5,z:-1,speed:10.5}],{fps,time:2});assert.deepEqual(r.pages.map(p=>p.hit),[0,0]);assert.ok(r.jerk<1e-6);
 }
 const he=other(0,-30,10),me=make('golf',X,Z,0,12),r=page(me,[he],300,i=>{if(i===50){he.x=me.x+.4;he.z=me.z-1}});assert.equal(Math.max(...r.hits),0);
 const car=make('golf',X,Z,0,12),jump=page(car,[other(0,-30,10)],100,i=>{if(i===50){car.z-=29}});assert.equal(Math.max(...jump.hits),0);
});
test('The way out never leads into a wall, and nonsense from the network does nothing',()=>{
 let wall=null;for(let x=X-300;!wall&&x<X+300;x+=1)for(let z=Z-300;!wall&&z<Z+300;z+=4)if(!carBlocked(x,z,0,'golf')&&carBlocked(x-.5,z,0,'golf')&&!carBlocked(x+3,z,0,'golf'))wall=[x,z];
 assert.ok(wall);const me=make('golf',...wall,0,0),c=contacts({now:()=>0});let t=0,hit=0;
 for(let i=0;i<150;i++){me.speed=me.slip=0;hit+=c.step(.01,me,[{id:2,kind:'golf',x:wall[0]+3-t,z:wall[1],dir:0,speed:3,slip:-Math.PI/2}]);t=Math.min(1.8,t+.03);assert.ok(![-1.12,0,1.12].some(d=>blocked(me.x,me.z-d,.88)),'in the wall')}
 assert.ok(hit>0&&t>1.7,'never touched');
 assert.equal(c.step(.01,make('golf',X,Z,0,5),[{...other(0,-3),x:NaN},{...other(0,-3),speed:undefined}]),0);
});
test('A heap of eight: finite, no faster than they came, and cheap',()=>{
 const cars=Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return {x:Math.sin(a)*12,z:-40+Math.cos(a)*12,dir:a,speed:9,kind:['golf','bmw','t5','getz'][i%4]}});
 const pages=meet(cars.map(c=>({...c,dir:-(c.dir)})),{time:2.5});assert.ok(pages.filter(p=>p.hit>1).length>=6,'they missed each other');for(const p of pages)assert.ok(Math.abs(p.car.speed)<14,'thrown at '+p.car.speed);
 const me=make('golf',X,Z,0,10),c=contacts({now:()=>0}),list=Array.from({length:7},(_,i)=>({...other(i%2?1.8:-1.8,(i-3)*4,10),id:i+2})),from=performance.now();
 for(let i=0;i<20000;i++)c.step(.01,me,list);const us=(performance.now()-from)/20;assert.ok(us<200,us+' microseconds a step');
});
test('Put back on the course he is air for three seconds, and longer while he is still inside somebody',()=>{
 // Against the cars of the computer.
 const until=apart=>{const me=make('golf',X,Z,0,0),he=make('bmw',X+.5,Z-1,0,0);spare(me);let t=0;
  for(;t<9;t+=.01){sparing(me,.01);if(t>=apart)he.x=X+9;if(!me.spared)break;assert.equal(bump(me,he),0);assert.ok(me.x===X&&me.z===Z&&!me.speed,'pushed at '+t)}
  return t};
 assert.ok(Math.abs(until(1)-3)<.02,'three seconds '+until(1));assert.ok(Math.abs(until(5)-5)<.03,'until they are apart '+until(5));
 const me=make('golf',X,Z,0,10),he=make('golf',X,Z-3.5,0,0);assert.ok(bump(me,he)>5,'solid as ever');
 // Against people: neither page feels a blow, and a second later, when both are clear, a real one counts on both.
 const hit=spared=>meet([{z:0,speed:12},{z:-12,speed:0,move:(dt,c)=>{if(spared)c.spared??={left:9,touch:false};coast(dt,c)}}],{time:2.5}).map(p=>p.hit);
 assert.deepEqual(hit(true),[0,0]);assert.ok(Math.min(...hit(false))>3,'without it '+hit(false));
 // It runs out while they overlap: nobody is thrown out, on neither page.
 let over=0;const move=(dt,c)=>{if(c.spared)sparing(c,dt);coast(dt,c)};
 const r=scene([{z:0,speed:4,move},{z:-3,speed:1,move:(dt,c,t)=>{if(!t||t<.02)c.spared??={left:1,touch:false};move(dt,c);if(!c.spared&&!over)over=t}}],{time:4});
 assert.ok(over>1.5,'solid again only when clear '+over);assert.ok(r.jerk<1e-6,'thrown '+r.jerk);assert.deepEqual(r.pages.map(p=>p.hit),[0,0]);
});
