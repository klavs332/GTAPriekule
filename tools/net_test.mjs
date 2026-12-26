// Cars of other players: how evenly they move on the screen, whatever the network does to the messages (src/net.js).
//   node tools/net_test.mjs show    the figures for every connection
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:"export {trail,carry,quickest,between,network} from './net.js'"},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {trail,carry,quickest,between,network}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const show=process.argv.includes('show'),SPEED=30,R=60;
/** The car goes along a road that bends to and fro. Its place and direction after `t` milliseconds. */
const road=[[0,0,0]];for(let i=1;i<=60000;i++){const [x,z,d]=road[i-1],dir=d+SPEED/1000/R*Math.sin(i/900);road.push([x+Math.sin(dir)*SPEED/1000,z-Math.cos(dir)*SPEED/1000,dir])}
const random=seed=>()=>(seed=seed*16807%2147483647)/2147483647;
/** `delay` one way, `shake` how much it varies, `stall` [share of messages, ms] that get stuck. TCP keeps the order, so those behind wait too. */
function wire({delay,shake,stall},rnd){let last=0;return at=>last=Math.max(last,at+delay-Math.log(1-rnd()*.999)*shake+(rnd()<stall[0]?stall[1]:0))}
/** One car seen by one other player at 60 pictures a second. `old`: as it was before the poses had a time of their own. */
function seen(net,old=false){
 const rnd=random(7),up=wire(net,rnd),down=wire(net,rnd),sent=[],frames=60000/16.667|0;
 if(old)for(let t=0;t<59000;t+=66+(rnd()<.2?rnd()*8:0)){const at=Math.floor(t/16.667)*16.667;sent.push([t,at,up(t)])}
 else for(let i=0,last=-99;i<frames;i++){const t=i*16.667;if(t-last>=58){last=t;sent.push([t,t,up(t)])}}
 // The server passes on the newest pose at every beat of its own.
 const relayed=[],clock=quickest();let k=0;
 for(let n=11;n<59000;n+=66){
  let pose=null;for(;k<sent.length&&sent[k][2]<=n;k++){const [t,at,came]=sent[k];pose=[at,at+clock(came-t,came)]}
  if(pose)relayed.push([old?n:n-Math.max(0,Math.round(n-pose[1])),road[Math.round(pose[0])],n,down(n)]);
 }
 const mine=trail(),list=[],mark=quickest();let j=0,offset=null,was=null,wild=0,sum=0,count=0,worst=0;
 for(let i=0;i<frames-60;i++){
  const now=i*16.667;
  for(;j<relayed.length&&relayed[j][3]<=now;j++){
   const [at,[x,z,dir],n,came]=relayed[j],lag=came-n,pose=[at,x,z,dir,SPEED,0,0,0];
   if(old){offset=offset===null?lag:Math.min(lag,offset+.4);list.push(pose);if(list.length>30)list.shift()}
   else{offset=mark(lag,came);mine.add(pose,came-offset)}
  }
  const p=offset===null?null:old?between(list,now-offset-140):mine.at(now-offset);
  if(p&&was&&now>3000){
   const off=Math.abs(Math.hypot(p[1]-was[1],p[2]-was[2])/.016667-SPEED)/SPEED;sum+=off*off;count++;if(off>.2)wild++;worst=Math.max(worst,off);
  }
  was=p&&[...p];
 }
 return {rough:100*Math.sqrt(sum/count),wild:100*wild/count,worst:100*worst,delay:old?140:mine.delay};
}
const nets={mājās:{delay:12,shake:2,stall:[0,0]},telefonā:{delay:35,shake:12,stall:[.004,120]},'vājš internets':{delay:60,shake:30,stall:[.012,300]}};
for(const [name,net] of Object.entries(nets)){
 const now=seen(net),before=seen(net,true);
 if(show)for(const [k,v] of [['bija',before],['ir',now]])console.log(name.padEnd(15),k.padEnd(5),`ātrums svārstās par ${v.rough.toFixed(1)} %, kadri ar lēcienu virs 20 % ${v.wild.toFixed(1)} %, lielākais ${v.worst.toFixed(0)} %, aizture ${v.delay.toFixed(0)} ms`);
 test('a car at an even speed also looks so: '+name,()=>{
  assert.ok(now.rough<before.rough/2,`${now.rough} % instead of ${before.rough} %`);
  assert.ok(now.wild<(net.stall[0]?6:.1),now.wild+' % of the pictures with a jump');
 });
}
test('the delay follows the connection',()=>{
 const good=seen(nets.mājās).delay,bad=seen(nets['vājš internets']).delay;
 assert.ok(good<190,'at home '+good);assert.ok(bad>good&&bad<=450,'bad '+bad)});
test('a parked car stands still and does not make the delay longer',()=>{
 const t=trail();for(let i=0;i<20;i++)t.add([i*1000,5,6,1,0,0,0,0],i*1000+30);
 const p=t.at(19500);assert.deepEqual([p[1],p[2]],[5,6]);assert.ok(t.delay<130,t.delay)});
test('a jump across town is no glide, and late or repeated poses are left out',()=>{
 const t=trail();t.add([0,0,0,0,0,0,0,0],20);t.add([66,900,0,0,0,0,0,0],86);t.add([60,5,0,0,0,0,0,0],90);
 t.at(100);const p=t.at(400);assert.equal(p[1],900)});
test('a clock that jumped is found again',()=>{
 const q=quickest();for(let i=0;i<50;i++)q(100,i*66);assert.equal(q(2600,4000),2600);
 for(let i=0;i<200;i++)q(3000,4100+i*66);assert.equal(q(3000,18000),3000)});

/** The whole connection as the game uses it: a car at an even speed, and frames in which its turn comes `late(i)` milliseconds after their beginning. */
function pictures(late,tell=true){
 const real=globalThis.performance,before=['location','WebSocket','performance','setInterval'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]),put=(k,value)=>Object.defineProperty(globalThis,k,{value,configurable:true,writable:true});
 let now=1000,socket;
 try{
  put('location',{protocol:'http:',host:'spele'});put('performance',{now:()=>now,timeOrigin:real.timeOrigin});put('setInterval',()=>0);
  put('WebSocket',class{constructor(){socket=this;this.readyState=1;this.bufferedAmount=0}send(){}close(){}});
  const net=network({state:()=>[0,0,0,0,0,0,0],onPlayers(){},onSeason(){},onNotice(){},onErrand(){}}),say=m=>socket.onmessage({data:JSON.stringify(m)});
  net.roam('Es','golf',false,[]);say({t:'hi',town:true,snow:false,id:1,host:1,players:[[1,'Es','golf',[],0],[2,'Cits','golf',[],0]]});
  let was=null,worst=0,next=0;
  for(let i=0;i<900;i++){
   const frame=1000+i*1000/60;
   for(;next<=frame-1000;next+=66){now=1000+next+20;say({t:'s',n:next,p:[[2,0,-next/1000*SPEED,0,SPEED,0,0,0]]})}
   now=frame+late(i);if(tell)net.picture(frame);
   const [o]=net.others();
   if(i>240){assert.ok(o,'nobody in frame '+i);if(was!==null)worst=Math.max(worst,Math.abs((was-o.z)*60-SPEED)/SPEED);was=o.z}
  }
  return 100*worst;
 }finally{for(const [k,d] of before)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}
}
test('the others are posed for the time of the picture, however late in the frame their turn comes',()=>{
 const rnd=random(5),late=()=>2+rnd()*8,now=pictures(late),before=pictures(late,false);
 if(show)console.log(`auto kārta kadrā 2-10 ms vēlāk: lielākā ātruma kļūda bija ${before.toFixed(0)} %, ir ${now.toFixed(1)} %`);
 assert.ok(before>25,'the test sees no trembling even without the time of the picture: '+before);
 assert.ok(now<3,now+' % from one picture to the next')});

test('carried on: straight ahead, round a bend, and backwards',()=>{
 const p=[0,1,2,0,10,0,0,0];assert.deepEqual(carry(p,0),p);assert.deepEqual(carry(p,.2).slice(1,4),[1,0,0]);
 // A quarter of a circle of 10 m to the right, and a hundred small steps lead to the same place.
 const q=carry(p,Math.PI/2,1);assert.ok(Math.hypot(q[1]-11,q[2]+8)<1e-9&&Math.abs(q[3]-Math.PI/2)<1e-9,q);
 let s=[0,1,2,.3,-7,0,.2,0];const far=carry(s,.4,-1.2);for(let i=0;i<100;i++)s=carry(s,.004,-1.2);assert.ok(Math.hypot(s[1]-far[1],s[2]-far[2])<1e-3)});
test('the guess ahead comes and goes smoothly, and without it nothing is different',()=>{
 const run=ahead=>{
  const t=trail(),out=[];let next=0;
  for(let now=0;now<9000;now+=1000/60){while(next<=now-70){t.add([next,0,-next/1000*25,0,25,0,0,0],now);next+=66}const p=t.at(now,ahead(now)?50:null);if(p)out.push([now,-p[2]-now/1000*25])}
  return out;
 };
 const plain=run(()=>false),both=run(now=>now>3000&&now<6000);let worst=0;
 both.forEach(([now,off],i)=>{if(now<3000||now>7100)assert.equal(off,plain[i][1]);if(now>4100&&now<6000)assert.ok(Math.abs(off-1.25)<.05,'ahead '+off);
  if(now>2500&&i)worst=Math.max(worst,Math.abs(off-both[i-1][1])*60)});
 assert.ok(worst<8,worst+' m/s faster or slower than it drives')});
