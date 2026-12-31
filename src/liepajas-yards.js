// Puts up what stands in the yards of the blocks of flats on Liepājas iela. The ground is in liepajas-map.js.
// Containers, lines, playgrounds and cars stand where the orthophoto shows something of their size; benches in the
// grass, flower beds, lamp posts and cellars are typical of such yards and not surveyed. All of one part of the
// yards is one mesh, and what gets hit moves its own corner of it.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {H} from './height.js';
import {addObstacle,obstacles} from './impacts.js';
import {addLamp} from './night.js';
import {festive} from './season.js';
import {light,part} from './device.js';
const {pick}=part('sikumi');
import {free,claim,dice} from './clear.js';
import {registerFences} from './town.js';
import {plainMaterial} from './instances.js';
import {grained} from './street-surface.js';
import {makePose} from './props.js';
import {yardAt,yardRims,yardSoil,yardStop} from './liepajas-map.js';
import {yardDoors,yardWalks} from './liepajas-doors.js';
import * as thing from './liepajas-things.js';
import * as shape from './yard-things.js';
import * as model from './street-models.js';

const P=Math.PI,{LAMP,CELLAR,RAMP,STORES}=thing;
const parts=[[-322,-912],[-372,-838],[-320,-794],[-420,-930],[-500,-1092]]; // middles of the pieces that are drawn or left out together
/** What found no room, for the tests. */
export const refused=[];

export function liepajasYards(scene){
 const r=dice(33071),span=(a,b)=>a+(b-a)*r(),cells=parts.map(([x,z])=>({x,z,list:[],pos:0}));
 const up=new T.Vector3(1,1,1),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),cache=new Map();
 const made=(name,make)=>{if(!cache.has(name)){const g=make();if(grained&&!g.attributes.grain)g.setAttribute('grain',new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3));cache.set(name,g.index?g.toNonIndexed():g)}return cache.get(name)};
 /** `solid` as in instances.js: it gives way when hit. `lamp`: [forward, up] of its head. */
 function put(name,make,x,z,yaw=0,{y=H(x,z),pitch=0,roll=0,solid=null,lamp=null}={}){
  const cell=cells.reduce((a,b)=>(a.x-x)**2+(a.z-z)**2<(b.x-x)**2+(b.z-z)**2?a:b),g=made(name,make).clone();
  g.applyMatrix4(m.compose(v.set(x,y,z),q.setFromEuler(e.set(pitch,yaw,roll,'YXZ')),up));
  const count=g.attributes.position.count*3;
  cell.list.push({g,start:cell.pos,count,solid,lamp,x,y,z,yaw});cell.pos+=count;
 }
 /** A long thing that falls when it is hit, `half` metres to both sides. */
 const bar=(x,z,yaw,half,radius,height,kind='fence')=>({kind,radius,height,x:x-Math.cos(yaw)*half,z:z+Math.sin(yaw)*half,x2:x+Math.cos(yaw)*half,z2:z-Math.sin(yaw)*half});
 const at=(x,z,yaw,u,w)=>[x+Math.cos(yaw)*u+Math.sin(yaw)*w,z-Math.sin(yaw)*u+Math.cos(yaw)*w];
 /** Is there room for `w` by `d` metres? Then it is booked. */
 function room(name,x,z,yaw,w,d,allow=''){
  const R=Math.min(w,d)/2,long=Math.max(w,d)/2-R,n=Math.ceil(long/Math.max(.3,R)),way=t=>w>=d?at(x,z,yaw,t,0):at(x,z,yaw,0,t);
  for(let i=-n;i<=n;i++)if(Math.hypot(way(n?long*i/n:0)[0]-yardStop.x,way(n?long*i/n:0)[1]-yardStop.z)<yardStop.r+R||!free(...way(n?long*i/n:0),R,allow)){refused.push([name,x,z]);return false}
  claim(...way(-long),R+.1,...way(long));return true;
 }
 const rigid=(x,z,yaw,w,d)=>{const c=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>at(x,z,yaw,i*w/2,j*d/2));registerFences([c])};
 const lean=(x,z,yaw,w)=>({roll:Math.atan2(H(...at(x,z,yaw,w/2,0))-H(...at(x,z,yaw,-w/2,0)),w)});

 // ---- drying lines, and the frame for carpets beside them ----
 for(const [x,z,yaw] of [[-344,-806.2,.02],[-337,-806.1,-.03],[-330,-806,.03],[-323,-805.8,0],[-319.4,-939,P/2+.04],[-319.3,-931.4,P/2],[-288.8,-905,P/2],[-288.4,-873.4,P/2+.03],[-324,-845.2,.04],[-316.8,-845.4,-.02],
  [-446.6,-1063.2,.77],[-441,-1068.8,.79],[-494,-1121,-.8],[-362,-756.6,.08],[-300,-769,0],[-307,-769,.02]])
  if(room('aukla',x,z,yaw,5.2,1.2))put('line',shape.clothesline,x,z,yaw,{...lean(x,z,yaw,5),solid:bar(x,z,yaw,2.5,.06,1.9)});
 for(const [x,z,yaw] of [[-288.2,-898.4,.1],[-326.4,-899.4,.2],[-333.6,-846,.1],[-388.6,-848,1.5],[-313,-804.8,.05],[-489.4,-1113.6,.8],[-450.8,-1058.6,.8],[-319.4,-922.6,P/2],[-356,-756.8,.1]])
  if(room('paklāji',x,z,yaw,2.4,.7))put('frame',shape.carpetFrame,x,z,yaw,{...lean(x,z,yaw,2.2),solid:bar(x,z,yaw,1.1,.05,1.6)});

 // ---- playgrounds round the three patches of sand ----
 const play=[['swing',thing.swing,-372,-847.6,.7,3.1,1.7,2.2],['climber',thing.climber,-376.6,-843,1.2,3,1,1.7],['slide',thing.slide,-370.2,-840.4,1.4,.9,3.8,2.2],['seesaw',thing.seesaw,-361.6,-837.6,.1,2.8,.6,.8],
  ['sand',shape.sandbox,-365,-844,.2,1.9,1.9,.3],['sand',shape.sandbox,-331,-889.5,.5,1.9,1.9,.3],['swing',thing.swing,-328,-895.6,.1,3.1,1.7,2.2],
  ['climber',thing.climber,-361.4,-792,1.5,3,1,1.7],['sand',shape.sandbox,-355.4,-791.4,.1,1.9,1.9,.3],['seesaw',thing.seesaw,-349.4,-793.6,1.2,2.8,.6,.8]];
 for(const [name,make,x,z,yaw,w,d,h] of play)if(room(name,x,z,yaw,w,d,name==='sand'?'path':''))
  put(name,make,x,z,yaw,{...lean(x,z,yaw,w),solid:w>=d?bar(x,z,yaw,w/2-.15,name==='sand'?.85:.12,h,h>1.5?'rail':'fence'):bar(x,z,yaw+P/2,d/2-.2,.2,h,'rail')});
 for(const [x,z,yaw] of [[-362,-849.4,-.5],[-369.6,-836.6,2.9],[-333.4,-885.6,2],[-353.4,-795.6,-.1],[-321.4,-884.6,-1.2],[-410.6,-951.2,-1.4]])
  if(room('sols',x,z,yaw,1.9,.6))put('bench',model.bench,x,z,yaw,{solid:bar(x,z,yaw,.75,.22,.85)});
 for(const [x,z,yaw] of [[-331.6,-849.4,.1],[-322,-899.6,.9],[-453,-1054.6,.8]])if(room('galds',x,z,yaw,1.6,1.8))put('table',thing.table,x,z,yaw,{solid:{kind:'rail',radius:.75,height:.75}});

 // ---- waste ---- a pad with a board fence at each of the three groups of houses
 const bins=[0x4d5a52,0x4d5a52,0xc7a62c,0x33618a];
 for(const [x,z,yaw,n,sides] of [[-352.6,-917.4,-P/2,4,1],[-298.2,-807.2,-P/2+.12,3,0],[-541.8,-1070.6,.76,4,1],[-411.9,-862.8,2.2,3,0]]){
  // Yaw looks out of the pad, u runs along the row.
  const long=n*1.6+1.7;
  for(let i=0;i<n;i++){
   const [a,b]=at(x,z,yaw,(i-(n-1)/2)*1.62-.7,0),turn=yaw+span(-.1,.1);
   if(room('konteiners',a,b,yaw,1.4,1,'hard,claim'))put('bin'+bins[i]+(i===1),()=>thing.container(bins[i],i===1?.35:0),a,b,turn,{solid:bar(a,b,turn,.3,.45,1.25,'rail')});
  }
  {const [a,b]=at(x,z,yaw,(n-1)/2*1.62+.75,0);if(room('zvans',a,b,yaw,1.2,1.2,'hard,claim'))put('bell',thing.bell,a,b,yaw,{solid:{kind:'rail',radius:.6,height:1.5}})}
  const wall=(u,w,turn,k)=>{const [a,b]=at(x,z,yaw,u,w),t=yaw+turn;if(room('žogs',a,b,t,2,.14,'hard,claim'))put('pad'+k,()=>thing.padFence(k),a,b,t,{...lean(a,b,t,2),solid:bar(a,b,t,1,.06,1.7)})};
  for(let u=-long/2+1,i=0;u<=long/2-.4;u+=2.02,i++)wall(u,-.95,0,i%3===1?7:-1);
  if(sides)for(const s of [-1,1])wall(s*(long/2+.12),.12,P/2,-1);
 }

 // ---- lamp posts, where the street has none ----
 const old=obstacles.filter(o=>o.kind==='lamp'&&o.x<-240&&o.x>-570&&o.z<-740&&o.z>-1160).map(o=>[o.x,o.z]);
 for(const [x,z,u,w] of [[-346.4,-966,1,0],[-346.6,-940.4,1,0],[-337.2,-903.4,-1,.2],[-315.8,-944,1,0],[-319.6,-893,1,0],[-285,-908,1,0],[-285.4,-876.4,1,0],[-323.4,-878.4,0,1],[-301,-839.6,.6,.8],[-360,-833.4,0,1],[-386.4,-833.4,0,1],[-313.6,-833,0,1],[-338.6,-833.2,0,1],
  [-311,-802,0,1],[-343,-788,0,1],[-366.8,-790,-1,0],[-413.8,-946,-.6,-.8],[-369.4,-926,-.8,.4],[-383,-851.6,0,-1],[-411.6,-868.4,1,0],[-494,-1080.6,.8,-.5],[-519.6,-1084,-1,0],[-551.4,-1106,1,.1],[-520.6,-1107,-.8,.8],[-457.8,-1103.2,-.8,.2],[-289.8,-814.4,-1,0]]){
  if(old.some(([a,b])=>(a-x)**2+(b-z)**2<17**2)||!room('lampa',x,z,0,.3,.3,'hard,path'))continue;
  old.push([x,z]);const yaw=Math.atan2(u,w);
  put('lamp',thing.lampPost,x,z,yaw,{solid:{kind:'lamp',radius:.13,height:LAMP},lamp:[1.4,LAMP+.05]});
 }

 // ---- by the houses: flower beds between the stairs, cellar steps at the gables, bicycles ----
 const rails=[0xdedbd0,0x8fb0c4,0xc9b75a,0xb9665a],tyres=[0xe4e1d6,0x4d86a8,0xd8b53c,0xb4493c,0x5b8a55];
 for(const [n,{b,side,list}] of yardDoors().entries()){
  const c=Math.cos(b.a),s=Math.sin(b.a);
  for(let i=1;i<list.length;i++){
   const [x,z,u,w]=list[i-1],[a,d]=list[i],gap=Math.hypot(a-x,d-z);if(gap<11||gap>22)continue;
   const long=Math.min(5,gap-11.4),X=(x+a)/2+u*1.35,Z=(z+d)/2+w*1.35,yaw=Math.atan2(u,w);
   if(long<1.6||(i+n)%4===3||!room('dobe',X,Z,yaw,long,1.3))continue;
   for(let k=0;k<Math.floor(long);k++){const [e,f]=at(X,Z,yaw,k-(Math.floor(long)-1)/2,-.1),j=(n+i*2+k)%4;put('flowers'+j,()=>thing.flowers(j+4*7),e,f,yaw)}
   if((i+n)%2){const j=(n+i)%4;for(let k=0;k<Math.floor(long/2);k++){const [e,f]=at(X,Z,yaw,(k-(Math.floor(long/2)-1)/2)*2.05,.5);put('rail'+j,()=>thing.lowRail(rails[j]),e,f,yaw,{...lean(e,f,yaw,2),solid:bar(e,f,yaw,1,.04,.44)})}}
   else for(let k=0;k*.66<long;k++){const [e,f]=at(X,Z,yaw,k*.66-long/2+.3,.5),j=(k+n)%5;put('tyre'+j,()=>thing.tyre(tyres[j]),e,f,yaw,{solid:{kind:'sign',radius:.3,height:.38}})}
  }
  // Against the gable, away from the balconies. 7A has no such cellar entrance in reality.
  if(b.i!==627441578)for(const k of n%2?[1,-1]:[-1,1]){
   const u=k*c,w=k*s,yaw=Math.atan2(u,w),off=b.l/2+CELLAR[1]/2+.02,[x,z]=[b.x+u*off-s*side*b.w*.22,b.z+w*off+c*side*b.w*.22];
   if(yardAt(x,z)?.type===0||!room('pagrabs',x+u*.3,z+w*.3,yaw,CELLAR[0],CELLAR[1]-.5,'path'))continue;
   put('cellar',thing.cellar,x,z,yaw,{y:H(x+u,z+w)});rigid(x,z,yaw,CELLAR[0],CELLAR[1]);break;
  }
  if(n%2===0&&list[1]){const [x,z,u,w]=list[1],yaw=Math.atan2(u,w),[a,d]=at(x,z,yaw,-1.9,.42);if(room('ritenis',a,d,yaw,1.6,.3,'path,claim'))put('bike'+n%3,()=>thing.bicycle([0x8c2f2c,0x2f5d7c,0x3f6a4a][n%3]),a,d,yaw,{solid:bar(a,d,yaw,.5,.12,1)})}
 }

 // ---- kerbs between the drives and the lawns in front of the doors ---- sunk, tipped, some gone; the slabs run through
 const walks=yardWalks(),near=(x,z)=>{
  for(let i=0;i<walks.length;i++){
   const {p}=walks[i],q=p.at(-1),a=p[0][0],b=p[0][1],c=q[0]-a,d=q[1]-b,t=Math.min(1,Math.max(0,((x-a)*c+(z-b)*d)/(c**2+d**2||1)));
   if(Math.hypot(a+c*t-x,b+d*t-z)<1.15)return true;
  }
  return false;
 };
 // Every place on the rims is held against all kerbs that lie already: x, z, x, z and so on.
 const rims=yardRims().out,last=new Float64Array(rims.length*2);let laid=0;
 const taken=(x,z)=>{for(let i=0;i<laid;i+=2)if((last[i]-x)**2+(last[i+1]-z)**2<.98)return true;return false};
 const walls=yardDoors().map(({b})=>({x:b.x,z:b.z,c:Math.cos(b.a),s:Math.sin(b.a),l:b.l/2+2,w:b.w/2+6.5}));
 const byDoors=(x,z,nx,nz)=>walls.some(b=>{const {c,s}=b,u=(x-b.x)*c+(z-b.z)*s,w=-(x-b.x)*s+(z-b.z)*c;return Math.abs(u)<b.l&&Math.abs(w)<b.w&&(-s*nx+c*nz)*-Math.sign(w)>.8});
 for(const [x,z,nx,nz,kind] of rims){
  if(kind!=='asfalts'||taken(x,z)||!byDoors(x,z,nx,nz))continue;
  last[laid++]=x;last[laid++]=z;if(near(x,z)||r()<.07)continue;
  put('kerb',thing.kerb,x+nx*.03,z+nz*.03,Math.atan2(nx,nz)+span(-.03,.03),{y:H(x,z)-span(0,.045),roll:span(-.035,.035),pitch:span(-.09,.05)});
 }

 // ---- sheds, greenhouses and wood by the kitchen gardens and beside the brick stores ----
 for(const [name,make,x,z,yaw,w,d,y] of [['stores',thing.stores,-447.6,-880.6,1.57,...STORES],['tunnel',shape.tunnel,-438,-866.4,P/2,...shape.TUNNEL],['tunnel',shape.tunnel,-425.4,-874.4,.06,...shape.TUNNEL],['shed',shape.shed,-431.4,-891.4,.3,...shape.SHED],['shed',shape.shed,-452.6,-866,1.4,...shape.SHED],
  ['shed',shape.shed,-280.8,-817.2,P,...shape.SHED],['plank',shape.plankGarage,-245.5,-770,0,...shape.GARAGE],['ramp',thing.ramp,-403,-937.2,1.45,...RAMP]]){
  if(!room(name,x,z,yaw,w,d,name==='ramp'?'hard':''))continue;
  put(name,make,x,z,yaw,{y:H(...at(x,z,yaw,0,d/2))});
  if(name==='ramp')for(const s of [-1,1])rigid(...at(x,z,yaw,s*.8,.6),yaw,.42,5);else rigid(x,z,yaw,w,d);
 }
 for(const [x,z,yaw] of [[-278.9,-821.8,1.5],[-278.9,-824.6,1.5],[-433.6,-880.6,0],[-546,-1092,1.44],[-545.6,-1089.4,1.44],[-545.3,-1086.8,1.44],[-447.4,-861.8,.1],[-543.6,-1064.2,-.7]])if(room('malka',x,z,yaw,2.4,.7,'hard'))put('wood',light?model.firewoodFar:shape.firewood,x,z,yaw,{...lean(x,z,yaw,2.3),solid:bar(x,z,yaw,1.15,.22,1.1)});
 for(const [x,z] of [[-430.4,-894],[-424,-869],[-434.6,-869.4],[-279.2,-820]])if(room('muca',x,z,0,.6,.6))put('barrel',shape.barrel,x,z,r()*6,{solid:{kind:'sign',radius:.3,height:.88}});
 for(const [x,z] of [[-420.6,-873],[-445,-891]])if(room('komposts',x,z,0,1.1,1.1))put('compost',shape.compost,x,z,.2,{solid:{kind:'fence',radius:.55,height:1}});
 // The row of bushes north of 5B and lilacs at the corners.
 for(const [x,z,k] of [[-392.8,-835.4,1.5],[-389.2,-835.2,1.7],[-385.6,-835.3,1.4],[-382,-835.1,1.7],[-378.4,-835.2,1.5],[-374.8,-835,1.6],[-365.6,-834.4,1.7],[-361.8,-834.6,1.4],[-390.4,-843,2.2],[-409.4,-850.6,1.7],[-406.2,-851.6,1.5],[-403,-850.4,1.6]]){
  if(!room('krūms',x,z,0,.9*k,.9*k,'hard'))continue;
  put('bush'+k,()=>shape.currant(light||k!==2.2).scale(k,k*.95,k),x,z,r()*6,{solid:{kind:'hedge',radius:.42*k,height:.95*k}});
 }
 if(!festive)for(const [p] of yardSoil){const [a,b]=p[0],[c,d]=p[2];for(let i=light?1:0;i<(light?2:3);i++){const t=.25+i*.25,x=a+(c-a)*t,z=b+(d-b)*t;if(free(x,z,.8)){claim(x,z,.8);put('potatoes',()=>shape.bed(true),x,z,.1)}}}

 claim(yardStop.x,yardStop.z,yardStop.r);
 // Nobody else puts a bench in front of a door.
 for(const {list} of yardDoors())for(const [x,z,u,v] of list)claim(x+u*.4,z+v*.4,.9,x+u*2.8,z+v*2.8);

 // One mesh for each part.
 const shown=[];
 for(const c of cells){
  if(!c.list.length)continue;
  const g=mergeGeometries(c.list.map(o=>o.g)),mesh=new T.Mesh(g,plainMaterial()),{position,normal}=g.attributes;
  g.computeBoundingSphere();g.boundingSphere.radius+=9; // room for what is knocked away
  position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
  mesh.name='Liepājas ielas sētas';mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;scene.add(mesh);
  for(const {g,start,count,solid,lamp,x,y,z,yaw} of c.list){
   g.dispose();if(!solid)continue;
   const pivot=new T.Vector3(x,y,z),pose=makePose(pivot,[{attr:position,start,count},{attr:normal,start,count,normal:true}],0,0);
   // Only what changed goes to the graphics card.
   const o=addObstacle({x,z,...solid,pose(...a){for(const t of [position,normal])if(t.updateRanges.length>40)t.clearUpdateRanges();pose(...a)}});
   if(lamp){const [a,b]=at(x,z,yaw,0,lamp[0]);addLamp(a,y+lamp[1],b,o)}
  }
  c.list=null;shown.push({mesh,...g.boundingSphere});
 }
 for(const g of cache.values())g.dispose();
 const far=pick(40,130,230),shade=pick(0,45,70);
 return (x,z)=>{for(const {mesh,center,radius} of shown){const d=Math.hypot(center.x-x,center.z-z)-radius;mesh.visible=d<far;mesh.castShadow=d<shade}};
}
