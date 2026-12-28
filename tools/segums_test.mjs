// Zem riteņiem ir tas pats, ko rāda attēls, un sacensību trasēm segums nemainās.   node tools/segums_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {load,furnish,paint,read,NAMES,N,K,W} from './segums.mjs';
const G=await load("export {wayTo} from './routes.js';export {kindOf,soilAt} from './soil.js';export {squares} from './forecourts.js';export {groundPatches} from './clear.js';");
furnish(G);
test('What is painted is what the wheels feel',t=>{
 // The yards on Liepājas iela, the centre, the school, the station, workshops, houses with drives, the race track, the airfield.
 for(const [X,Z] of [[-2,-6],[-2,-5],[-3,-6],[-3,-5],[-4,-7],[-3,0],[-3,-3],[2,-3],[-1,1],[0,-4],[4,-6],[5,-3],[13,-9],[12,-2],[30,3],[34,4]]){
  const pixels=paint(G,X,Z),wrong={};let bad=0,all=0;
  for(let v=0;v<N;v++)for(let u=0;u<N;u++){
   const k=(v*N+u)*3,{type,sure}=read(pixels[k],pixels[k+1],pixels[k+2]);if(!sure||type===4)continue;
   const {look}=G.surface({x:X*W+(u+.5)/K,z:Z*W+(v+.5)/K});all++;
   if(look!==type){bad++;const key=NAMES[type]+' brauc kā '+NAMES[look];wrong[key]=(wrong[key]||0)+1}
  }
  t.diagnostic(`${X*W}, ${Z*W}: ${(100*bad/all).toFixed(2)} % ${JSON.stringify(wrong)}`);
  assert.ok(bad/all<.03,`${X*W}, ${Z*W}: ${(100*bad/all).toFixed(1)} % ${JSON.stringify(wrong)}`);
 }
});
test('The races run on the asphalt they were balanced on',()=>{
 for(const [id,r] of Object.entries(G.routes))if(!r.gravel){let edge=0;r.track.forEach(([x,z,half],i)=>{
  const dir=r.heading(i);
  for(const s of [-.95,-.5,0,.5,.95]){
   const g=G.surface({x:x+Math.cos(dir)*half*s,z:z+Math.sin(dir)*half*s});
   if(g.type===1&&!g.r.dirt&&Math.abs(s)===.95&&++edge<=(r.laps||0))continue; // the mouth of a gravel drive may touch the very edge at a point, once in every lap
   assert.ok(g.type!==1||g.r.dirt,`${id} ${i*2} m, ${x.toFixed(0)}, ${z.toFixed(0)}`); // gravel only where the map had it before the streets were surveyed
  }
 });}
});
test('The lots that players asked for are asphalt to their edges',()=>{
 for(const [name,asphalt,grass] of [
  ['Peldu iela 3 and its bus stop',[[-178.3,-413.5],[-170,-428],[-182,-433],[-176,-402],[-192.5,-396]],[[-188.5,-413.5],[-187.5,-424.5],[-160.5,-414.5]]],
  ['the yard of Aizputes iela 13',[[-224,-498],[-218,-485],[-230,-466],[-230,-475],[-213,-516],[-206.5,-503]],[[-203,-490],[-202,-500],[-229,-510.5],[-206.5,-491]]],
  ['the end of Baznīcas iela',[[461,-246],[470,-245],[485,-240],[490,-225],[475,-225],[480,-216],[462,-229.5]],[[450,-256],[470,-258],[500,-240],[454.7,-232.2]]],
  ['the square on Tirgoņu iela',[[340,-640],[345,-660],[336,-615],[355,-650]],[[322,-635],[325,-650]]]
 ]){
  for(const [x,z] of asphalt){const {type,look}=G.surface({x,z});assert.deepEqual([type,look],[0,0],`${name}: ${x}, ${z}`)}
  for(const [x,z] of grass)assert.equal(G.surface({x,z}).type,2,`${name}: ${x}, ${z} stays grass`);
 }
});
test('Gravel streets, yards and lawns',()=>{
 const at=(x,z)=>G.surface({x,z});
 assert.deepEqual([at(-180,236).type,at(-180,236).look],[1,1],'the yard of the workshops on Uzvaras iela');
 const middle=find=>{let best=[0];for(const r of G.town.roads)if(find(r))for(let i=1;i<r.p.length;i++){const [a,b]=r.p[i-1],[u,v]=r.p[i],l=Math.hypot(u-a,v-b);if(l>best[0])best=[l,(a+u)/2,(b+v)/2]}const {type,look}=at(best[1],best[2]);return [type,look]};
 assert.deepEqual(middle(r=>r.i===251816372),[0,1],'races run on Zāļu iela');
 assert.deepEqual(middle(r=>r.name==='Kalēju iela'&&r.w>5),[1,1],'nobody races on Kalēju iela');
 assert.deepEqual(middle(r=>r.name==='Aizputes iela'),[0,0]);
 assert.equal(G.kindOf('#5a5a5a'),0);assert.equal(G.kindOf('#b9946e'),1);assert.equal(G.kindOf('#a5ba64'),2);assert.equal(G.kindOf('#bdb59c'),0);
 assert.ok(G.groundPatches.length>200);
});

test('Both gravel roads reach V1210 and the asphalt continues to Priekule',()=>{
 const start=G.places.find(p=>p.name==='Judu kapi').start;
 // Follow the routes shown on the map, including the former edges of all three map sheets.
 for(const [[x,z],to,junction] of [
  [start,{x:-1059.78,z:-660.8},[-2662.79,-1044.85]],
  [[-1498.28,-2061.26],{x:-3205.37,z:-1001.84},[-2505.23,-1000.13]]
 ]){
  const path=G.wayTo({x,z},to);
  assert.ok(path?.some(([u,v])=>Math.hypot(u-junction[0],v-junction[1])<.1),'missing junction '+junction);
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[u,v]=path[i],len=Math.hypot(u-a,v-b),dir=Math.atan2(u-a,b-v);
   for(let d=0;d<len;d+=2){
    const X=a+(u-a)*d/len,Z=b+(v-b)*d/len,at=X+', '+Z;
    assert.ok(!G.carBlocked(X,Z,dir,'golf'),at);
    const {type,look,r}=G.surface({x:X,z:Z});
    assert.ok(type<2&&look===type,at);
    // Either material may cover the exact seam.
    if(r.ref!=='V1210')assert.equal(type,1,at);
    else if(Math.abs(X+1741.94)>1)assert.equal(type,X<-1741.94?1:0,at);
   }
  }
 }
});

test('P135 connects Priekule to Vaiņode in four kilometres and leads to the station',()=>{
 const exit={x:508.03,z:194.56},entry={x:4456.94,z:397.9};
 const [x,z]=G.places.find(p=>p.name==='Vaiņodes stacija').start;
 for(const [from,to] of [[exit,entry],[entry,{x,z}],[{x,z},exit]]){
  const path=G.wayTo(from,to);
  assert.ok(path?.length>2);
  let length=0;
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[u,v]=path[i],len=Math.hypot(u-a,v-b),dir=Math.atan2(u-a,b-v);
   length+=len;
   for(let d=0;d<len;d+=2){
    const X=a+(u-a)*d/len,Z=b+(v-b)*d/len,at=X+', '+Z;
    assert.ok(!G.carBlocked(X,Z,dir,'golf'),at);
    assert.equal(G.surface({x:X,z:Z}).type,0,at);
   }
  }
  if(to===entry)assert.ok(Math.abs(length-4000)<1,length+' m');
 }
});

test('V1211 reaches Purmsāti and both Mežupes school entrances lead to the turning court',()=>{
 const exit={x:-1442.68,z:1350},village=G.places.find(p=>p.name==='Purmsāti');
 const school=G.places.find(p=>p.name==='Mežupes pamatskola');
 const gate={x:-3243.35,z:2958},north={x:-3203.78,z:2798.27},court={x:-3174,z:3009};
 for(const [a,b,metres] of [[exit,village,2730],[exit,school,2934],[village,school,424],[gate,court,108],[north,school,239]]){
  for(const [from,to] of [[a,b],[b,a]]){
   const path=G.wayTo(from,to);
   assert.ok(path?.length>2);
   let distance=0;
   for(let i=1;i<path.length;i++){
    const [u,v]=path[i-1],[U,V]=path[i],d=Math.hypot(U-u,V-v),dir=Math.atan2(U-u,v-V);
    distance+=d;
    for(let t=0;t<d;t+=2){
     const x=u+(U-u)*t/d,z=v+(V-v)*t/d,at=x+', '+z;
     const {type,look,r}=G.surface({x,z});
     assert.ok(type<2&&look===type,at);
     if(r.i===-12110)assert.equal(type,1,at);
     if(r.i===-12111)assert.equal(type,0,at);
     for(const side of [0,.21*r.w]){
      const X=x+Math.cos(dir)*side,Z=z+Math.sin(dir)*side;
      assert.ok(!G.carBlocked(X,Z,dir,'golf')&&G.surface({x:X,z:Z}).type<2,at);
     }
     const grade=Math.abs(G.H(x+2*Math.sin(dir),z-2*Math.cos(dir))-G.H(x,z))/2;
     assert.ok(grade<(a===north?.20:.09),at);
    }
   }
   assert.ok(Math.abs(distance-metres)<1,distance+' m');
  }
 }
});

test('P106 to Bunka and the council car park, on asphalt in both directions',()=>{
 const junction={x:-3181.51,z:-3886.25},entry={x:-4158.97,z:-5897.78};
 const [x,z]=G.places.find(p=>p.name==='Bunkas dome pie kultūras nama').start;
 const hall={x,z};
 for(const [from,to] of [[junction,entry],[junction,hall],[hall,junction]]){
  const path=G.wayTo(from,to);
  assert.ok(path?.length>2);
  let length=0,grade=0;
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[u,v]=path[i],len=Math.hypot(u-a,v-b),dir=Math.atan2(u-a,b-v);
   length+=len;
   for(let d=0;d<len;d+=2){
    const X=a+(u-a)*d/len,Z=b+(v-b)*d/len,r=G.surface({x:X,z:Z}).r;
    const rise=(G.H(X+2*Math.sin(dir),Z-2*Math.cos(dir))-G.H(X,Z))/2;
    assert.ok(Math.abs(rise)<.08&&Math.abs(rise-grade)<.025,[X,Z,rise].join());
    grade=rise;
    for(const side of r.w>6?[0,-1,1]:[0]){
     const shift=side*(r.w/2-1.3),x=X+shift*Math.cos(dir),z=Z+shift*Math.sin(dir);
     assert.equal(G.surface({x,z}).type,0,[x,z].join());
     assert.ok(!G.carBlocked(x,z,dir,'golf'),[x,z].join());
    }
   }
  }
  assert.ok(Math.abs(length-(to===entry?2360:2997))<1,length+' m');
 }
});

test('P114, all four Gramzda pond circuits and V1214 are driveable both ways',t=>{
 const route=(via,kind)=>{
  const at=([x,z])=>({x,z});
  const p=via.slice(1).flatMap((b,i)=>{
   const q=G.wayTo(at(via[i]),at(b));
   assert.ok(q?.length>1,'no road to '+b);
   return q;
  });
  let length=0;
  for(let i=1;i<p.length;i++){
   const [a,b]=p[i-1],[u,v]=p[i],d=Math.hypot(u-a,v-b),dir=Math.atan2(u-a,b-v);
   length+=d;
   for(let j=0;j<d;j+=2){
    const x=a+(u-a)*j/d,z=b+(v-b)*j/d,where=x+', '+z;
    assert.ok(!G.carBlocked(x,z,dir,'golf'),where);
    assert.equal(G.surface({x,z}).type,kind,where);
    const h=G.H(x,z),dx=2*Math.sin(dir),dz=-2*Math.cos(dir);
    const slope=(G.H(x+dx,z+dz)-h)/2;
    assert.ok(Math.abs(slope)<.17&&Math.abs(slope-(h-G.H(x-dx,z-dz))/2)<.09,where);
   }
  }
  return {p,length};
 };
 const exit=[506.01,984.02],entry=[768.99,3126.78],centre=G.places.find(p=>p.name==='Gramzdas centrs').start;
 for(const reverse of [false,true]){
  const both=via=>reverse?via.toReversed():via;
  assert.ok(Math.abs(route(both([exit,entry]),0).length-2455)<1);
  assert.ok(Math.abs(route(both([exit,centre]),0).length-2956)<1);
  route(both([[2260,4508],[2440,4463]]),0);
  // Successive waypoints force the router around the water instead of taking a shortcut.
  for(const [pond,metres,...loop] of [
   [[410,2310],849,[266.86,2186.23],[507,2181],[526,2325],[307.62,2342.89]],
   [[1160,3700],857,[1094.47,3666.09],[1156.02,3584.32],[1286.48,3590.5],[1219.65,3875.11],[1083,3808]],
   [[1280,4180],1626,[1009.67,4274.38],[1203.07,3942.72],[1341.67,3985.03],[1496,4087],[1536.84,4376.23]],
   [[952,4110],1167,[928,4282.18],[853,4033],[948.52,3943.54],[1203.07,3942.72],[1009.67,4274.38]]
  ]){
   const {p,length}=route(both([...loop,loop[0]]),1);
   assert.ok(G.onPond(...pond)&&G.inside(...pond,p)&&Math.abs(length-metres)<1,pond+' '+length);
   t.diagnostic(pond+' '+length.toFixed(1)+' m');
  }
 }
});
