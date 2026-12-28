// Piegādes ar T5 busu: bāzes, kravas, samaksa, pakāpes un tas, kas paliek saglabātajā spēlē. Bez pārlūka.
//   node tools/deliveries_test.mjs           tests
//   node tools/deliveries_test.mjs numbers [vasara|ziema]   busu tiešām izbrauc starp visām bāzēm: laiks, veselā krava, nauda, degviela
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:`export * from './deliveries.js';export {car,drive,surface,wrap,closest,wreck} from './town.js';export {wayTo} from './routes.js';
 export {career,BUS,lots} from './career.js';export {tanks} from './tuning.js';export {restoreObjects,takeHits,advanceImpacts} from './impacts.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const G=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const {depots,orders,cargo,paid,kinds,ranks,rankOf,kmOf,career,BUS,wrap}=G;
if(process.argv[2]==='numbers'){
 const styles={'mierīgi 80':{top:80,side:3,brake:2.5},'ātri 110':{top:110,side:5,brake:5},'traki 140':{top:140,side:7.5,brake:8}};
 const only=process.argv[3];
 for(const snow of only?[only==='ziema']:[false,true]){
  const rows={};
  for(const a of depots)for(const b of depots)if(depots.indexOf(a)<depots.indexOf(b)){
   const row=rows[a.town+' - '+b.town]={km:+kmOf(a,b).toFixed(1)};
   for(const [name,style] of Object.entries(styles)){
    if(snow&&style.top>110)continue;
    const r=haul(a,b,snow?{...style,top:style.top*.8,side:Math.min(2.5,style.side*.7),brake:2.1}:style,snow);
    row[name]=r.t>1500?'neaizbrauc '+r.at:`${Math.floor(r.t/60)}:${String(Math.round(r.t%60)).padStart(2,'0')} veseli ${r.left.join('/')} % ${r.litres.toFixed(0)} l`+(r.resets?' R'+r.resets:'');
   }
  }
  console.log(snow?'ziema':'vasara');console.table(rows);
 }
}else{
test('Every town has a depot on a paved road, and there is a way between any two',()=>{
 assert.equal(depots.length,5);assert.equal(new Set(depots.map(d=>d.id)).size,5);
 for(const a of depots){
  const q=G.closest(a.x,a.z,true);assert.ok(q.d<1&&!q.s.r.dirt&&q.s.r.w===a.wide,a.town);
  assert.deepEqual(a.goods.map(g=>g[1]),[0,1,2],a.town);
  for(const b of depots)if(a!==b){assert.ok(G.wayTo(a,b),a.town+' '+b.town);assert.equal(kmOf(a,b),kmOf(b,a));assert.ok(kmOf(a,b)>4&&kmOf(a,b)<16)}
 }
});
test('Three loads to three other towns, the same ones until the next is brought, and delicate ones only later',()=>{
 for(const d of depots)for(const n of [0,2,3,9,10,40]){
  const list=orders(d,n);assert.deepEqual(list,orders(d,n));assert.equal(new Set(list.map(o=>o.to)).size,3);assert.ok(!list.some(o=>o.to===d));
  assert.deepEqual(list.map(o=>o.kind),n<3?[0,0,0]:n<10?[0,1,1]:[0,1,2]);
  for(const o of list)assert.ok(o.pay>0&&o.pay%5===0&&d.goods.some(g=>g[0]===o.name));
 }
 assert.deepEqual([0,2,3,9,10,24,25,1e6].map(rankOf),[0,0,1,1,2,2,3,3]);
});
test('What is broken is not paid for, and nothing broken pays a little more',()=>{
 const o={pay:200};assert.equal(paid(o,1),220);assert.equal(paid(o,.9),180);assert.equal(paid(o,0),0);
 // Hard braking, but less than the tyres can do.
 const ride=kind=>{const c=cargo({kind}),v={x:0,z:0,dir:0,speed:0,slip:0,thud:0};let t=0;for(;t<8;t+=.01){v.speed+=2*.01;c.step(.01,v,0)}assert.equal(c.share,1);for(;v.speed>0;){v.speed=Math.max(0,v.speed-7.8*.01);c.step(.01,v,0)}return c.share};
 const [a,b,c]=[0,1,2].map(ride);assert.ok(a>=b&&b>c&&a>.9&&c>0,[a,b,c].join());
 const wall=cargo({kind:0}),v={x:0,z:0,dir:0,speed:20,slip:0};wall.step(.01,v);v.speed=0;wall.step(.01,v);wall.step(.01,v);assert.equal(wall.share,0);
});
test('The money and the count are stored, the van never is, and an older save has none of it',()=>{
 let text='';const c=career({saved:JSON.stringify({version:G.career().state.version,story:2,money:100,owned:['bora']}),driving:'bora',save:t=>text=t});
 assert.deepEqual(c.state.darbs,{reizes:0,eur:0});
 assert.equal(c.deliver(50),false);assert.equal(c.state.money,100);
 const before=structuredClone(c.state);
 assert.equal(c.hire(),true);assert.equal(c.lent,BUS);assert.equal(c.car(BUS).fuel,G.tanks[BUS]);assert.ok(!c.owns(BUS)&&!c.has(BUS));
 c.car(BUS).fuel=3;c.hit(BUS,9);assert.equal(c.hire(),true);assert.equal(c.car(BUS).fuel,G.tanks[BUS]);assert.equal(c.car(BUS).shape,100);
 assert.deepEqual(c.state,before,'driving the van changes nothing');
 assert.equal(c.deliver(230),true);assert.equal(c.deliver(-1),false);assert.equal(c.deliver(NaN),false);
 assert.equal(c.state.money,330);assert.deepEqual(JSON.parse(text).darbs,{reizes:1,eur:230});assert.equal(JSON.parse(text).money,330);
 c.giveBack();assert.equal(c.lent,null);
 const again=career({saved:text});assert.deepEqual(again.state.darbs,{reizes:1,eur:230});assert.equal(again.state.money,330);assert.ok(!again.cars.includes(BUS));
 for(const darbs of [null,5,{reizes:'x',eur:-4},{reizes:Infinity}])assert.deepEqual(career({saved:JSON.stringify({...JSON.parse(text),darbs})}).state.darbs,{reizes:0,eur:0});
});
test('A car lent by a lot is not swapped for the van',()=>{
 const c=career({saved:JSON.stringify({version:G.career().state.version,story:2,money:1000,beaten:1})}),lot=G.lots[0];
 assert.equal(c.lend(lot,lot.cars.find(x=>!c.owns(x.kind))),'ok');const kind=c.lent;assert.equal(c.hire(),false);assert.equal(c.lent,kind);assert.equal(c.deliver(100),false);
});
}
/** The real van on the real roads, with all three kinds of load at once. */
function haul(a,b,how,snow){
 G.restoreObjects();G.wreck(false); // the blind driver would hit the Getz of the story beside the road
 const list=G.wayTo(a,b);let line=[];
 for(let i=1;i<list.length;i++){const [p,q]=[list[i-1],list[i]],d=Math.hypot(q[0]-p[0],q[1]-p[1]);for(let t=0;t<d;t++)line.push([p[0]+(q[0]-p[0])*t/d,p[1]+(q[1]-p[1])*t/d])}
 for(let r=0;r<25;r++)line=line.map((p,i)=>i&&i<line.length-1?[0,1].map(k=>(line[i-1][k]+2*p[k]+line[i+1][k])/4):p);
 // On the right side of the road.
 line=line.map((p,i)=>{const q=line[Math.min(line.length-1,i+3)],o=line[Math.max(0,i-3)],d=Math.hypot(q[0]-o[0],q[1]-o[1])||1,k=1.7*Math.min(1,i/20,(line.length-1-i)/20);return [p[0]-(q[1]-o[1])/d*k,p[1]+(q[0]-o[0])/d*k]});
 const path=line,n=path.length,v=new Float64Array(n).fill(how.top/3.6),job=career();job.hire();
 for(let i=6;i<n-6;i++){const p=Math.atan2(path[i][0]-path[i-6][0],path[i-6][1]-path[i][1]),q=Math.atan2(path[i+6][0]-path[i][0],path[i][1]-path[i+6][1]);v[i]=Math.min(v[i],Math.sqrt(how.side/Math.max(.001,Math.abs(wrap(q-p))/6)))}
 v[n-1]=0;for(let i=n-2;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*how.brake));
 const c={...G.car,kind:BUS,x:path[0][0],z:path[0][1],dir:Math.atan2(path[9][0]-path[0][0],path[0][1]-path[9][1]),speed:0,slip:0,turn:0,steer:0,spec:null,phys:null,blows:null},loads=[0,1,2].map(kind=>cargo({kind}));
 let t=0,type=0,i=0,still=0,resets=0;
 for(;t<1500;t+=.01){
  while(i<n-1&&Math.hypot(path[i+1][0]-c.x,path[i+1][1]-c.z)<=Math.hypot(path[i][0]-c.x,path[i][1]-c.z))i++;
  const abs=Math.abs(c.speed);if(i>=n-5&&abs<.5)break;
  const j=Math.min(n-1,i+Math.round(4+abs*.45)),far=Math.max(3,Math.hypot(path[j][0]-c.x,path[j][1]-c.z)),bend=2*Math.sin(wrap(Math.atan2(path[j][0]-c.x,c.z-path[j][1])-c.dir))/far;
  let s=Math.max(-1,Math.min(1,Math.atan(bend*2.6)*(1+abs*abs*.0022)/Math.min(.6,23/Math.max(1,abs*abs)+.08)));
  s=Math.max(-1,Math.min(1,s-(c.turn-bend*abs)*(snow?.35:0)));
  const goal=v[Math.min(n-1,i+2)];let gas=Math.max(0,Math.min(1,(goal-abs)*.6)),brake=Math.max(0,Math.min(1,(abs-goal-.4)*how.brake*.12));
  if(i>=n-5&&abs<1.2){gas=0;brake=.4}
  if(Math.round(t*100)%3===0)type=G.surface(c).type;
  G.drive(.01,{forward:gas>.02?gas:0,back:brake>.02&&c.speed>.1?brake:0,left:s<0?-s:0,right:s>0?s:0,hand:false},undefined,snow,c);
  G.advanceImpacts(.01);G.takeHits();for(const l of loads)l.step(.01,c,type);if(c.engine)job.step(.01,BUS,c.engine,c.speed);c.thud=0;
  still=abs<.5?still+.01:0;
  if(still>3){still=0;resets++;i=Math.min(i+4,n-9);Object.assign(c,{x:path[i][0],z:path[i][1],dir:Math.atan2(path[i+4][0]-path[i][0],path[i][1]-path[i+4][1]),speed:0,slip:0,turn:0,steer:0,phys:null})}
 }
 return {t,left:loads.map(l=>Math.round(l.share*100)),resets,litres:G.tanks[BUS]-job.car(BUS).fuel,at:c.x.toFixed()+','+c.z.toFixed()};
}
