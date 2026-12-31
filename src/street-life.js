// Benches, bins, mailboxes, power poles with cables and other things that stand along Latvian streets.
// Lamps, signs and the wired poles of the four old streets are in props.js. Everything here asks clear.js
// for its room. The shapes are in street-models.js.
import * as T from 'three';
import {H} from './height.js';
import {festive} from './season.js';
import {cutWire,hangWire,wireList,wireMesh} from './wires.js';
import {part} from './device.js';
const {pick}=part('sikumi');
import {seldom} from './seldom.js';
import {free,freeLine,claim,dice} from './clear.js';
import {near,foot} from './corners.js';
import {treeSquares} from './tree-squares.js';
import {release} from './number-list.js';
import {instances} from './instances.js';
import {obstacles} from './impacts.js';
import {closest,inside,registerFences} from './town.js';
import {blocks,houses} from './flats.js';
import {designs} from './centre-blocks.js';
import * as model from './street-models.js';

const span2=(a,b,c,d)=>(a-c)**2+(b-d)**2;
const facing=(x,z)=>Math.atan2(x,z); // yaw of a thing whose front looks along [x,z]

// Streets whose power runs underground, or that have their wires from props.js.
const bare=/^(Aizputes|Galvenā|Saules|Uzvaras|Vaiņodes|Paplakas|Uguns|Klusā|Mazā|Baznīcas|Liepājas|Smilšu|Brīvības|Zviedru vārtu|Lībju|Vaļņu) iela$/;
const country=/^(Priekule — Purmsāti|Durbe — Tadaiķi)/; // the gravel roads out of town
const modern=/^(Raiņa|Dzirnavu|Skolas|Rīta|Bērzu|Parka|Kalēju|Jaunā) iela$/; // concrete poles with one cable

export function streetLife(scene,town){
 const far=pick(200,280,340),mid=pick(70,95,120),shade=pick(0,40,55),kinds=[];
 const kind=(name,options)=>{let k;return ()=>k||(kinds.push(k=instances(scene,{name,reach:mid,lod:30,...options})),k)};
 const pole={near:null,reach:far,lod:55,shadow:shade};
 const K={
  wood:kind('koka stabi',{...pole,near:model.poleWood(),far:model.poleFar()}),
  strut:kind('stabi ar atsaiti',{...pole,near:model.poleStrut(),far:model.poleFar()}),
  concrete:kind('betona stabi',{...pole,near:model.poleConcrete(),far:model.concreteFar()}),
  transformer:kind('transformatori stabos',{...pole,near:model.poleTransformer(),lod:far}),
  bench:kind('soliņi',{near:model.bench(),far:model.benchFar(),shadow:30}),
  bin:kind('betona urnas',{near:model.bin(),reach:80}),
  binPost:kind('urnas pieturās',{near:model.binPost(),reach:80}),
  letters:kind('pastkastes',{near:model.letterBox()}),
  boxRow:kind('pastkastīšu rindas',{near:model.boxRow(),reach:90}),
  notices:kind('ziņojumu dēļi',{near:model.noticeBoard()}),
  rack:kind('velosipēdu statīvi',{near:model.bikeRack(),reach:90}),
  rackUsed:kind('velosipēdi statīvos',{near:model.bikeRackUsed(),reach:90}),
  cabinet:kind('sakaru skapji',{near:model.cabinet(),reach:100}),
  hydrant:kind('hidrantu zīmes',{near:model.hydrant(),reach:90}),
  stone:kind('balti akmeņi',{near:model.stone(),reach:85}),
  firewood:kind('malkas grēdas',{near:model.firewood(),far:model.firewoodFar(),shadow:30}),
  well:kind('akas',{near:model.well(),shadow:30}),
  milk:kind('piena galdi',{near:model.milkStand(),shadow:30}),
  nest:kind('stārķu ligzdas',{near:model.nest(),reach:far,shadow:shade}),
  kiosk:kind('transformatoru būdas',{near:model.kiosk(),reach:220,shadow:shade}),
  flag:kind('karogi',{near:model.flag()}),
  shed:kind('pieturu nojumes',{near:model.shed(),reach:220,shadow:shade}),
  paddock:kind('aploku žogi',{near:model.paddock(),reach:160}),
  board:kind('stendi pie veikaliem',{near:model.sandwichBoard(),reach:80}),
  tub:kind('puķu podi',{near:model.flowerTub(),reach:90})
 };
 const lamps=near(16),walls=near(32),roads=near(32),homes=near(48);
 let trees=treeSquares(town.trees);
 const stops=obstacles.filter(o=>o.stopCode);
 for(const o of obstacles)if(o.kind==='lamp'||o.stopCode)lamps.add([o.x,o.z],[o.x,o.z],8,o); // a power pole keeps away from these
 for(const b of town.buildings)walls.add([b.box?.[0]??b.x-b.l/2,b.box?.[1]??b.z-b.l/2],[b.box?.[2]??b.x+b.l/2,b.box?.[3]??b.z+b.l/2],1,b);
 for(const b of town.buildings)if(!b.shed&&b.l*b.w>=45&&b.kind!=='roof'&&(b.measure?.eaves??3)>=2.3)homes.add([b.x,b.z],[b.x,b.z],34,b);

 for(const r of town.roads)if(r.w>=2)for(let i=1;i<r.p.length;i++)roads.add(r.p[i-1],r.p[i],40,{a:r.p[i-1],b:r.p[i],half:r.w/2+.5});

 /** Puts a thing `long` metres wide and `deep` metres deep, if its room is free. */
 function stand(name,x,z,yaw,{long=.3,deep=.3,allow='',kind='sign',height=1,color,solid=true}={}){
  const r=deep/2,k=Math.max(0,long/2-r),u=Math.cos(yaw)*k,v=-Math.sin(yaw)*k,a=[x-u,z-v],b=[x+u,z+v];
  if(!freeLine(a,b,r+.12,allow))return false;
  claim(...a,r+.1,...b);
  K[name]().put({x,z,yaw,color,solid:solid?{kind,radius:r*.9,height,...k&&{x:a[0],z:a[1],x2:b[0],z2:b[1]}}:null});
  return true;
 }
 /** The free place nearest to a point, out to `range` metres. */
 function around(x,z,range,test){
  if(test(x,z))return true;
  for(let r=1.5;r<=range;r+=1.5)for(let i=0,n=Math.round(r*3);i<n;i++){const a=i/n*Math.PI*2+r;if(test(x+Math.cos(a)*r,z+Math.sin(a)*r))return true}
  return false;
 }
 /** The nearest point of a road within 40 m: [x,z,distance]. */
 function street(x,z){
  const list=roads.at(x,z);let u=x,v=z+99,best=99**2;
  for(let i=0;i<list.length;i++){const p=foot(x,z,list[i].a,list[i].b),d=span2(p[0],p[1],x,z);if(!i||d<best){u=p[0];v=p[1];best=d}}
  return [u,v,Math.sqrt(best)];
 }
 const toRoad=(x,z)=>{const [u,v]=street(x,z);return facing(u-x,v-z)};

 const BENCH={long:1.9,deep:.6,height:.85},BIN={long:.5,deep:.5,height:.66};

 // ---- bus stops ---- a seat and a bin where there is only a sign, and a shed out of town
 for(const o of stops){
  if([13040,13379,15754,1170,15835,13222,13223,15848].includes(o.stopCode))continue; // these have theirs
  const q=closest(o.x,o.z),l=Math.hypot(o.x-q.x,o.z-q.z)||1,nx=(o.x-q.x)/l,nz=(o.z-q.z)/l,yaw=facing(-nx,-nz),rural=o.stopCode===1166||o.stopCode===11301;
  const at=(u,v)=>[o.x+nz*u+nx*v,o.z-nx*u+nz*v];
  const spots=[2.6,-2.6,3.6,-3.6,5,-5].flatMap(u=>[.5,1.3,2.2].map(v=>[u,v]));
  if(o.stopCode===1166&&spots.some(([u,v])=>stand('shed',...at(u,v+1),yaw,{long:3.2,deep:1.9,kind:'fence',height:2.4,allow:'walk'})))continue;
  const found=spots.find(([u,v])=>stand('bench',...at(u,v),yaw,{...BENCH,allow:rural?'':'walk'}));
  if(found)[1.5,-1.5].some(s=>stand('binPost',...at(found[0]+s,found[1]),yaw,{long:.42,deep:.42,height:1.05,allow:'walk'}));
 }

 // ---- power lines ----
 const wire=new Map(),WIDE=480;
 // A hundred thousand places are tried, so all this goes through its lists by number and without small arrays.
 function overWall(x,z,y){
  const list=walls.at(x,z);
  for(let i=0;i<list.length;i++){const b=list[i];if(inside(x,z,b.p)&&H(b.x,b.z)+(b.measure?.height??5)>y-.4)return true}
  return false;
 }
 function overRoad(x,z){
  const list=roads.at(x,z);
  for(let i=0;i<list.length;i++){const r=list[i],p=foot(x,z,r.a,r.b);if(span2(p[0],p[1],x,z)<r.half**2)return true}
  return false;
 }
 /** Can a cable hang from a to b ([x,y,z]) without touching a house, a trunk or a lorry? */
 function hangs(a,b,sag,last=1){
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/2.8);
  for(let i=1;i<n*last;i++){
   const t=i/n,x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t,y=a[1]+(b[1]-a[1])*t-4*sag*t*(1-t),h=H(x,z);
   if(y-h<2.5||y-h<5.7&&overRoad(x,z))return false;
   if(trees(x,z,2.5,t=>t[2]>6.5&&span2(t[0],t[1],x,z)<Math.min(2.4,.7+.1*t[2])**2&&H(t[0],t[1])+t[2]>y-.3)||overWall(x,z,y))return false;
  }
  return true;
 }
 function hang(a,b,sag,ends,look){
  const id=Math.floor((a[0]+b[0])/2/WIDE)*512+Math.floor((a[2]+b[2])/2/WIDE);
  if(!wire.has(id))wire.set(id,{list:wireList(),x:(Math.floor((a[0]+b[0])/2/WIDE)+.5)*WIDE,z:(Math.floor((a[2]+b[2])/2/WIDE)+.5)*WIDE});
  const area=wire.get(id),s={area,...hangWire(area.list,a,b,sag,look),ends};for(const e of ends)e.spans.push(s);
 }
 // The pieces of one street, joined where they meet.
 function chains(list){
  const left=list.map(r=>r.p),out=[],same=(p,q)=>span2(...p,...q)<.1;
  while(left.length){
   let line=left.shift();
   for(let i=0;i<left.length;i++){
    const p=left[i],q=same(line.at(-1),p[0])?[...line,...p.slice(1)]:same(line.at(-1),p.at(-1))?[...line,...p.slice(0,-1).reverse()]:
     same(line[0],p.at(-1))?[...p,...line.slice(1)]:same(line[0],p[0])?[...p.slice(1).reverse(),...line]:null;
    if(q){line=q;left.splice(i,1);i=-1}
   }
   out.push(line);
  }
  return out;
 }
 function along(p,d){
  for(let i=1;i<p.length;i++){
   const a=p[i-1][0],b=p[i-1][1],u=p[i][0],v=p[i][1],l=Math.hypot(u-a,v-b);
   if(d<=l&&l>.01)return [a+(u-a)*d/l,b+(v-b)*d/l,(u-a)/l,(v-b)/l];
   d-=l;
  }
  return null;
 }
 const leafy=(x,z,r)=>trees(x,z,r,t=>t[2]>6.5&&span2(t[0],t[1],x,z)<r*r);
 const beside=(list,x,z,r)=>{for(let i=0;i<list.length;i++)if(span2(list[i].x,list[i].z,x,z)<r*r)return true;return false};
 const standing=[]; // no two lines side by side, where two roads run together
 const top=(n,style,o)=>{const p=model.lines[style][o],u=p[0];return [n.x+n.dz*u,H(n.x,n.z)+p[1],n.z-n.dx*u]};
 function line(p,half,side,style){
  const nodes=[],low=model.lines[style].length-1;let last=null,gaps=0;
  for(let d=12;;d+=38){
   if(!along(p,d-9))break;
   let best=null;
   for(const shift of [0,-3,3,-6,6,-9,9,-13,13]){
    let c;
    for(const off of [1.6,2.3,3.1]){
     const cost=Math.abs(shift)*.4+Math.abs(off-(last?.off??1.6))*2;
     if(best&&cost>=best.cost)continue;
     if(c===undefined)c=along(p,d+shift);
     if(!c)break;
     const dx=c[2],dz=c[3],X=c[0]+dz*side*(half+off),Z=c[1]-dx*side*(half+off);
     if(beside(lamps.at(X,Z),X,Z,7)||!free(X,Z,.3)||beside(standing,X,Z,24))continue;
     const shy=leafy(X,Z,2.5),node={x:X,z:Z,dx,dz,off,shy,cost:shy?cost+4:cost,spans:[],down:false};
     node.linked=!!last&&span2(last.x,last.z,X,Z)<68**2&&hangs(top(last,style,low),top(node,style,low),.6);
     if(last&&!node.linked)node.cost+=30;
     if(!best||node.cost<best.cost)best=node;
    }
   }
   if(best){if(last&&!best.linked)gaps++;nodes.push(best);last=best}else gaps++;
  }
  // A pole with no neighbour has nothing to carry.
  return {gaps,nodes:nodes.filter((n,i)=>n.linked||nodes[i+1]?.linked)};
 }
 const named=new Map();
 for(const r of town.roads)if(!r.circle&&!r.bridge&&r.w>=3&&(/ iela$/.test(r.name)&&!bare.test(r.name)||country.test(r.name))){
  if(!named.has(r.name))named.set(r.name,[]);named.get(r.name).push(r);
 }
 const served=new Set();let nth=0;
 for(const [name,list] of named){
  const style=modern.test(name)?'concrete':'wood',half=Math.max(...list.map(r=>r.w))/2;let placed=false;nth++;
  for(const p of chains(list)){
   let {gaps,nodes}=line(p,half,1,style);
   if(gaps){const other=line(p,half,-1,style),linked=l=>l.filter(n=>n.linked).length;if(linked(other.nodes)>linked(nodes))nodes=other.nodes} // the side with fewer trees and gates
   nodes.forEach((n,i)=>{
    const before=n.linked,after=nodes[i+1]?.linked,end=before!==!!after,yaw=Math.atan2(n.dx,n.dz);
    // The last pole leans on a strut that stands under the line.
    const s=before?-1:1,u=n.x+n.dx*s*2.3,v=n.z+n.dz*s*2.3,strut=style==='wood'&&end&&freeLine([n.x,n.z],[u,v],.22);
    const name=style==='concrete'?'concrete':strut?'strut':i>1&&!placed&&!n.shy&&nodes.length>7&&nth%2?'transformer':'wood';
    placed||=name==='transformer';
    claim(n.x,n.z,.35,...strut?[u,v]:[n.x,n.z]);
    const o=K[name]().put({x:n.x,z:n.z,yaw:strut&&s<0?yaw+Math.PI:yaw,solid:{kind:'lamp',radius:.15,height:8.3,...strut&&{x2:u,z2:v}}}).obstacle,pose=o.pose;
    o.pose=(...q)=>{pose(...q);cut(n,q[0]>0)};
    n.style=style;standing.push(n);
    if(before)for(const o of model.lines[style].keys()){
     const q=top(nodes[i-1],style,o),r=top(n,style,o);
     // Four bare wires of aluminium, or one thick black bundle.
     hang(q,r,(style==='wood'?.013:.02)*Math.hypot(r[0]-q[0],r[2]-q[2]),[nodes[i-1],n],style==='wood'?{radius:.0055,tone:.8}:{radius:.019,tone:0});
    }
   });
   // From the pole to the eaves of the houses beside it.
   for(const n of nodes){
    const houses=[];
    for(const b of homes.at(n.x,n.z)){
     if(served.has(b)||span2(b.x,b.z,n.x,n.z)>34**2)continue;
     let best=null;
     for(let i=0,k=b.p.length-1;i<b.p.length;k=i++){const f=foot(n.x,n.z,b.p[k],b.p[i]),d=Math.hypot(f[0]-n.x,f[1]-n.z);if(!best||d<best.d)best={b,x:f[0],z:f[1],d}}
     if(best.d>4&&best.d<25)houses.push(best);
    }
    for(const {b,x,z,d} of houses.sort((a,b)=>a.d-b.d).slice(0,2)){
     const from=top(n,style,style==='wood'?3:0),to=[x,H(b.x,b.z)+Math.min(b.measure?.eaves??3,6)-.2,z];
     if(!hangs(from,to,d*.02,.94))continue;
     served.add(b);hang(from,to,d*.02,[n],{radius:.009,tone:0});
    }
   }
  }
 }
 const cables=[];
 for(const area of wire.values()){Object.assign(area,wireMesh(area.list));area.list=null;scene.add(area.mesh);cables.push(area)}
 release();trees=null;
 // A felled pole takes its cables down until the street is restored.
 function cut(node,down){
  if(node.down===down)return;node.down=down;
  for(const s of node.spans)cutWire(s.area,s,s.ends.some(e=>e.down));
 }

 // ---- blocks of flats ----
 const byId=new Map(town.buildings.map(b=>[b.i,b])),random=dice(4711);
 const wings={627441577:[[-24.7,1.45,57.56,12.58,3],[26.85,-1.55,50.9,13.13,3]],627441578:[[-21.39,-6.2,15.95,18.55,1],[11.29,3.3,50.54,11.12,3]]}; // as in flats.js
 const doors=[]; // [x,z,out x,out z,building]
 for(const [id,[,,stairs,side]] of blocks){
  const b=byId.get(id);if(!b)continue;if(houses.has(id)){for(const d of houses.get(id).doors)doors.push([...d,b]);continue}const c=Math.cos(b.a),s=Math.sin(b.a);
  for(const [u,v,l,w,n] of wings[id]||[[0,0,b.l,b.w,stairs]])for(let i=0;i<n;i++){
   const e=u-l/2+l/n*(i+.5),f=v+side*w/2;
   doors.push([b.x+e*c-f*s,b.z+e*s+f*c,-side*s,side*c,b]);
  }
 }
 /** The way out of a wall at the point of the building that is nearest to [x,z]. */
 function outward(b,x,z){
  let best=null;
  b.p.forEach((q,i)=>{const o=b.p.at(i-1),[u,v]=foot(x,z,o,q),d=span2(u,v,x,z);if(!best||d<best.d)best={d,x:u,z:v,o,q}});
  const {o,q}=best,l=Math.hypot(q[0]-o[0],q[1]-o[1])||1;let nx=(q[1]-o[1])/l,nz=(o[0]-q[0])/l;
  if(inside(best.x+nx*.2,best.z+nz*.2,b.p)){nx=-nx;nz=-nz}
  return [best.x,best.z,nx,nz,b];
 }
 for(const b of town.buildings)if(b.kind==='apartments'&&!blocks.has(b.i)&&!designs.has(b.i)&&b.doorPoint)doors.push(outward(b,...b.doorPoint));
 /** Along the wall beside a door: `u` metres to the side and `out` metres from the wall. */
 function byDoor(door,name,us,out,o){
  const [x,z,nx,nz]=door;
  for(const u of us)if(stand(name,x+nz*u+nx*out,z-nx*u+nz*out,facing(nx,nz),{allow:'walk,hard,path',...o}))return true;
  return false;
 }
 const rowed=new Set([byId.get(627441578)]); // 7A has no letter boxes outside
 for(const door of doors){
  const side=random()<.5?1:-1,on=byDoor(door,'bench',[side*2.7,-side*2.7,side*3.4,-side*3.4],.62,BENCH);
  if(on)byDoor(door,'bin',[side*4.1,-side*4.1,side*1.75,side*4.9],.55,BIN);
  if(!rowed.has(door[4]))if(byDoor(door,'boxRow',[-side*2.6,side*5.3,-side*4.6,side*6.4],.5,{long:2.05,deep:.5,height:1.65}))rowed.add(door[4]);
 }

 // ---- where people meet ----
 const near2=(list,x,z,d)=>list.some(p=>span2(p[0],p[1],x,z)<d*d),seats=[];
 function bench(x,z,yaw,o){
  if(near2(seats,x,z,14)||!stand('bench',x,z,yaw,{...BENCH,...o}))return false;
  seats.push([x,z]);
  if(seats.length%2)for(const s of [1.55,-1.55])if(stand('bin',x+Math.cos(yaw)*s,z-Math.sin(yaw)*s,yaw,{...BIN,...o}))break;
  return true;
 }
 // Beside the footpaths of the parks, the ponds, the churches and the cemetery, looking at the path.
 const calm=[[-85,-940,175],[-120,-560,115],[-150,-655,70],[-187,-285,60],[-108,-428,75],[-480,-130,260],[-460,30,110],[0,-515,70],[-330,60,60],[456,-769,45],[438,-438,60],[-300,-870,130],[60,-160,90]];
 for(const r of town.roads){
  if(r.w>=2.4||!/footway|path|pedestrian|cycleway/.test(r.k))continue;
  let side=r.i%2?1:-1;
  for(let d=9;;d+=34){
   const c=along(r.p,d);if(!c)break;
   const [x,z,dx,dz]=c;if(!calm.some(([u,v,q])=>span2(u,v,x,z)<q*q)||near2(seats,x,z,32))continue;
   for(const s of [side,-side]){const off=r.w/2+.75;if(bench(x+dz*s*off,z-dx*s*off,facing(-dz*s,dx*s))){side=-s;break}}
  }
 }
 // One bench on the bank of each pond in town, turned to the water.
 for(const [k,p] of town.zones)if(k==='water'&&p.every(([x,z])=>x>-600&&x<800&&z>-1300&&z<200))for(let i=0;i<p.length;i+=5){
  const [x,z]=p[i],[a,b]=p.at(i-1),[u,v]=p[(i+1)%p.length],l=Math.hypot(u-a,v-b)||1;let nx=(v-b)/l,nz=(a-u)/l;
  if(inside(x+nx,z+nz,p)){nx=-nx;nz=-nz}
  if(!near2(seats,x,z,60))bench(x+nx*3.2,z+nz*3.2,facing(-nx,-nz));
 }

 // ---- public buildings ----
 // Beside the walls that look at the street, a bicycle rack, and a flag at the houses of the town.
 function wallSpot(b,name,out,o,[tx,tz]=[]){
  const list=[];
  b.p.forEach((q,i)=>{
   const p=b.p.at(i-1),l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<o.long+1)return;
   for(let d=o.long/2+.5;d<l-o.long/2;d+=1.1){const [x,z,nx,nz]=outward(b,p[0]+(q[0]-p[0])*d/l,p[1]+(q[1]-p[1])*d/l);list.push([x,z,nx,nz,tx===undefined?street(x+nx*3,z+nz*3)[2]:Math.hypot(x-tx,z-tz)])}
  });
  for(const [x,z,nx,nz,d] of list.sort((a,b)=>a[4]-b[4]))if(d>=(o.clear||0)&&d<(o.within||1e9)&&stand(name,x+nx*out,z+nz*out,facing(nx,nz),{allow:'walk,hard',...o}))return true;
  return false;
 }
 const RACK={long:2.2,deep:1.2,height:.95};
 for(const [id,used,x,z] of [[627441601,1,-150,-864],[627441602,0,-174.6,-802.8],[627441594,0,-182,-845],[627441591,1],[627441600,0],[627441605,1],[627441529,0],[1557309772,0],[198035673,0]]){
  const b=byId.get(id);if(!b)continue;
  wallSpot(b,used&&!festive?'rackUsed':'rack',.95,RACK,x?[x,z]:b.doorPoint||[]);
 }
 for(const [id,x,z] of [[627441600,72,-970],[627441605,-60,-500],[198035673,438,-430],[-64150080012001,-262,-252]]){
  const b=byId.get(id),p=b?.doorPoint||[x,z];if(!b)continue;
  const [u,v,nx,nz]=outward(b,...p),s=1.7;
  if(!inside(u+nz*s-nx*.4,v-nx*s-nz*.4,b.p)||(b.measure?.eaves??4)<3.2)continue;
  K.flag().put({x:u+nz*s+nx*.05,z:v-nx*s+nz*.05,y:H(u,v)+3,yaw:facing(nx,nz)});
 }
 const put=(name,o,list)=>{for(const [x,z] of list)around(x,z,o.range||14,(u,v)=>stand(name,u,v,toRoad(u,v),o))};
 put('notices',{long:1.95,deep:.5,height:2.2,allow:'walk'},[[-191,-846],[70,-957],[-62,-488],[-175,-300],[425,-425],[-405,60],[-290,-835],[100,-170],[560,-690],[1050,-650],[1290,-300],[-330,-640],[430,-745]]);
 put('letters',{long:.5,deep:.4,height:1.65,allow:'walk'},[[-191.2,-829.6],[62,-955],[447,-458],[-170,-1080],[-285,30],[640,-880],[1000,-770],[1300,-280],[-200,-340]]);
 // Letter boxes of the farms stand together where the bus and the postman turn.
 put('boxRow',{long:2.05,deep:.5,height:1.65,range:20},[[-1048,1046],[-700,560],[-1150,-1830],[190,-1730],[1690,-440],[900,60],[1500,-960],[240,425]]);
 put('milk',{long:1.6,deep:.95,height:1.35,range:20},[[-880,700],[-650,420],[-1090,-1800],[760,-1920],[1560,-940],[300,440]]);
 put('nest',{long:.35,deep:.35,height:8.8,kind:'lamp',range:26},[[-760,640],[330,-1720],[1480,-880],[-1010,-1330]]);
 for(const [x,z] of [[-310,-835],[-405,-840],[-470,-1050],[105,-150],[-215,-1010],[640,-560],[1010,-640],[1290,-330],[-290,-330],[480,-880],[-640,-1170],[330,-1110]])around(x,z,34,(u,v)=>{
  const yaw=toRoad(u,v),s=Math.sin(yaw),c=Math.cos(yaw);
  if(!free(u,v,1.9)||!stand('kiosk',u,v,yaw,{long:2.8,deep:2.8,solid:false}))return false;
  registerFences([[[-1.3,-1.1],[1.3,-1.1],[1.3,1.1],[-1.3,1.1],[-1.3,-1.1]].map(([a,b])=>[u+a*c+b*s,v-a*s+b*c])]);return true;
 });

 // ---- along the streets ----
 const kerb=(names,from,step,off,name,o)=>{
  for(const [i,p] of chains(town.roads.filter(r=>names.test(r.name)&&!r.circle&&!r.bridge&&!r.dirt)).entries())for(let d=from+i*31%step;;d+=step){
   if(!along(p,d))break;
   next:for(const shift of [0,4,-4,9,-9,15])for(const side of [1,-1])for(const more of [0,.8,1.7,2.8]){
    const c=along(p,d+shift);if(!c)continue;const [x,z,dx,dz]=c,w=closest(x,z).s.r.w/2+off+more;
    if(stand(name,x+dz*side*w,z-dx*side*w,facing(-dz*side,dx*side),o))break next;
   }
  }
 };
 kerb(/^(Aizputes|Galvenā|Raiņa|Uzvaras|Zāļu|Brīvības|Liepājas|Skolas|Parka|Tirgoņu|Ganību) iela$/,70,430,1.9,'cabinet',{long:1.05,deep:.45,height:1.3,allow:'walk'});
 kerb(/^(Aizputes|Galvenā|Raiņa|Vaiņodes|Zāļu|Brīvības|Kalēju|Dzirnavu|Parka|Rīta) iela$/,150,390,1.7,'hydrant',{long:.32,deep:.2,height:1.9});

 // ---- private houses ---- painted stones at some drives, firewood by the sheds, a well at the farms
 for(const b of town.buildings){
  if(!b.gate||random()>.42||b.x>-330&&b.x<130&&b.z>-1000&&b.z<-700)continue;
  const [a,c]=b.gate,l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<1.2)continue;
  const dx=(c[0]-a[0])/l,dz=(c[1]-a[1])/l,n=l>3.4?2:1;
  for(const s of [-1,1])for(let i=0;i<n;i++){
   const d=1.35+i*1.5,x=a[0]+dx*d-dz*s*2.05,z=a[1]+dz*d+dx*s*2.05;
   if(!free(x,z,.24))continue;
   claim(x,z,.24);K.stone().put({x,z,yaw:random()*6,scale:.8+random()*.45,solid:{kind:'sign',radius:.2,height:.4}});
  }
 }
 let sheds=0;
 for(const b of town.buildings){
  if(!(b.shed||b.kind==='annex')||b.l*b.w<18||b.l*b.w>220||b.x<-1100||random()>.16)continue;
  const [u,v]=street(b.x,b.z); // out of the way, behind the shed
  if(wallSpot(b,'firewood',.5,{long:2.5,deep:.75,height:1.35,kind:'fence',allow:''},[b.x+(b.x-u)*.2,b.z+(b.z-v)*.2]))if(++sheds>=70)break;
 }
 let wells=0;
 for(const b of town.buildings){
  if(b.shed||!b.doorPoint||b.l*b.w<60||b.l*b.w>260||b.x>-330&&b.x<1100&&b.z>-1250&&b.z<120||random()>.4||wells>=16)continue;
  const [x,z,nx,nz]=outward(b,...b.doorPoint);
  if(around(x+nx*8,z+nz*8,9,(u,v)=>stand('well',u,v,facing(-nx,-nz),{long:1.75,deep:1.35,height:2.2})))wells++;
 }
 // Grazing land beside the gravel roads.
 for(const p of chains(town.roads.filter(r=>country.test(r.name)&&r.dirt)))for(const [from,length,side] of [[260,90,1],[520,66,-1],[800,96,1],[1120,72,-1]])for(let d=from;d<from+length;d+=3){
  const c=along(p,d);if(!c)break;const [x,z,dx,dz]=c,off=closest(x,z).s.r.w/2+6.5;
  stand('paddock',x+dz*side*off,z-dx*side*off,facing(-dz*side,dx*side),{long:3,deep:.16,kind:'fence',height:1.15});
 }

 // The west wings project beyond the school's surveyed wall.
 for(const [x,z] of [[-443.65,10.05],[-444.8,20.45]])
  stand('tub',x,z,0,{long:.9,deep:.9,height:.7,kind:'fence',allow:'hard,walk,path'});

 // Gaisma: three planters on the paving, clear of the steps and the coffee machine.
 for(const [x,z] of [[-176,-801.35],[-177.3,-802.26],[-177.1,-796.45]])
  stand('tub',x,z,0,{long:.9,deep:.9,height:.7,kind:'fence',allow:'hard'});

 // A board and two tubs of flowers at the doors of the shops, tubs at the public buildings. Last, so that all the rest keeps its place.
 // The shops have fronts of their own (shops.js, corridor.js, local-buildings.js, landmarks.js), so their doors are given here; `clear` is the way in.
 for(const [id,x,z,clear,board] of [[627441594,-166.15,-839.25,2.2],[627441601,-150.7,-879.8,2.5,1],[663984062,-212.9,-551.8,2.4,1],[627441600,76.9,-971,4.4],[627441605,-40.65,-526.7,2.2]]){
  const b=byId.get(id);if(!b)continue;const spot=[x,z];
  for(let i=0;i<2;i++)wallSpot(b,'tub',.75,{long:.9,deep:.9,height:.7,kind:'fence',clear,within:9},spot);
  if(board)wallSpot(b,'board',1.3,{long:.75,deep:.6,height:1.1,clear,within:9},spot);
 }

 for(const grid of [lamps,walls,roads,homes])grid.clear();
 const wired=seldom((x,z)=>{for(const area of cables)area.mesh.visible=span2(area.x,area.z,x,z)<(far+WIDE*.6)**2});
 return (x,z)=>{for(const k of kinds)k.update(x,z);wired(x,z)};
}
