// Yards of the blocks of flats in the centre, laid out after the aerial photograph of LĢIA: paving, paths, parked
// cars, hedges, washing lines, sheds and bins at their real places. The lists are in centre-*.js. A yard is laid
// before yards.js, street-life.js and greenery.js look for room, so nothing of theirs ends up in it.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {H} from './height.js';
import {registerFences,closest,town} from './town.js';
import {cornerAt,near as grid,foot} from './corners.js';
import {lotAt} from './places.js';
import {claim,patch,keep,dice} from './clear.js';
import {instances,kit,plainMaterial} from './instances.js';
import {hedges} from './hedge.js';
import {addObstacle} from './impacts.js';
import {winter,festive} from './season.js';
import {light,part} from './device.js';
const {pick}=part('sikumi');

/** Colours of the ground: [fill, rim]. The shader takes red well above green for loose gravel and earth, the rest for paving. Mapped roads and paths are painted over it afterwards. */
export const GROUND={asphalt:['#85837e','#8f8a72'],oldAsphalt:['#8d8a83','#8f8a63'],gravel:['#bc9d7e','#8f8a63'],dirt:['#ab855f','#8f8a63'],slabs:['#b8b0a0','#857f73'],
 cobble:['#a39a8b','#857f73'],concrete:['#aaa69c','#857f73'],soil:['#59392a','#838a55'],sand:['#d2ad82','#a5936c'],worn:['#8f8a5c',null]};

function container(){ // 1100 litres on wheels
 const k=kit();k.box(1.32,1,.95,0xffffff,[0,.68,0],[0,0,0],.72);k.box(1.4,.08,1.05,0xe4e4e4,[0,1.22,0]);k.box(1.36,.13,.6,0xd2d2d2,[0,1.3,-.14],[.2,0,0]);
 for(const x of [-.5,.5])for(const z of [-.34,.34])k.add(new T.CylinderGeometry(.1,.1,.06,9),0x26282a,[x,.1,z],[0,0,Math.PI/2]);
 for(const s of [-1,1])k.box(.06,.06,.7,0x4b4f52,[s*.71,1,0]);return k.done();
}
function swing(){
 const k=kit(),c=0x4f7a8a;for(const x of [-1.5,1.5])for(const z of [-.8,.8])k.rod(.04,[x,-.2,z],[x,2.15,0],c,7);k.rod(.04,[-1.5,2.15,0],[1.5,2.15,0],c,7);
 for(const x of [-.7,.7]){for(const d of [-.2,.2])k.rod(.009,[x+d,2.15,0],[x+d,.5,0],0x9a9d9e,4);k.box(.46,.04,.2,0xa5493c,[x,.48,0])}return k.done();
}
function rack(){ // hoops for bicycles or a low pipe rail at a parking place
 const k=kit();for(const x of [-1,1])k.rod(.03,[x,-.2,0],[x,.55,0],0x8b9192,6);k.rod(.03,[-1.03,.55,0],[1.03,.55,0],0x8b9192,6);return k.done();
}
function flowers(){
 const k=kit(),r=dice(19);k.box(1.6,.12,.8,festive?0x5a5046:0x51463a,[0,.02,0]);
 if(!festive)for(let i=0;i<46;i++){const x=(r()-.5)*1.5,z=(r()-.5)*.7,h=.18+.3*r();k.box(.05,h,.05,0x55773a,[x,h/2,z],[r()*.3,r()*3,r()*.3],.6);k.box(.09,.07,.09,[0xc9423f,0xe9b33c,0xe7dfe2,0xb0589a,0xe07b39][i%5],[x,h+.03,z],[r(),r(),0])}
 return k.done();
}
let own;
/** What found no room between the roads, for the tests. */
export const refused=[];
/** `shared` are the kinds of yards.js: {things, car(x,z,dx,dz,rand,type,color)}. Returns the kinds made here. */
export function blockYards(scene,yards,shared){
 const reach=pick(75,100,130),kind=(name,near,o={})=>instances(scene,{name,near,reach,shadow:light?0:60,...o});
 own={bin:kind('atkritumu konteiners',container()),swing:kind('šūpoles',swing()),
  rail:kind('zema margas caurule',rack()),flowers:kind('puķu dobe pie mājas',flowers(),{reach:pick(40,60,80),shadow:0})};
 const solos=[],rad=a=>a*Math.PI/180;
 const facing=head=>[Math.sin(rad(head)),-Math.cos(rad(head))];
 const corners=(x,z,dx,dz,w,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+dz*i*w/2+dx*j*d/2,z-dx*i*w/2+dz*j*d/2]);
 const rigid=(x,z,dx,dz,w,d)=>{const p=corners(x,z,dx,dz,w-.11,d-.11);registerFences([[...p,p[0]]])};
 const book=(x,z,dx,dz,w,d,air=.2)=>{const half=Math.min(w,d)/2,long=Math.max(w,d)/2-half,[u,v]=d>=w?[dx,dz]:[dz,-dx];claim(x-u*long,z-v*long,half+air,x+u*long,z+v*long)};
 function lay(x,z,dx,dz,w,d){
  const n=H(x+dx*d/2,z+dz*d/2)-H(x-dx*d/2,z-dz*d/2),m=H(x+dz*w/2,z-dx*w/2)-H(x-dz*w/2,z+dx*w/2);
  return {x,z,yaw:Math.atan2(dx,dz),pitch:-Math.atan2(n,d),roll:Math.atan2(m,w)};
 }
 const bar=(x,z,dx,dz,half,radius,height,kind='fence')=>({kind,radius,height,x:x-dz*half,z:z+dx*half,x2:x+dz*half,z2:z-dx*half});
 const rand=dice(4711),green=hedges(scene);
 // The aerial photograph is good to a metre or so and the roads of the game are a little wider than the real ones:
 // what would reach a road, a rounded corner or another thing moves to the nearest free place, or is left out.
 const lanes=grid(24),bars=[],parked=[];
 for(const r of town.roads)if(r.w>=2)for(let i=1;i<r.p.length;i++)lanes.add(r.p[i-1],r.p[i],r.w/2+4,[r.p[i-1],r.p[i],r.w/2]);
 // All of `clear` runs some ten thousand times, so it does without arrays.
 const off=(x,z)=>{let d=9;const list=lanes.at(x,z);for(let i=0;i<list.length;i++){const l=list[i],p=foot(x,z,l[0],l[1]);d=Math.min(d,Math.hypot(p[0]-x,p[1]-z)-l[2])}return d};
 const apart=(x,z,q)=>{
  const a=q.x,b=q.z,dx=(q.x2??a)-a,dz=(q.z2??b)+1e-6-b,t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(a+dx*t-x,b+dz*t-z);
 };
 const between=(a,b)=>Math.min(99,apart(a.x,a.z,b),apart(a.x2??a.x,a.z2??a.z,b),apart(b.x,b.z,a),apart(b.x2??b.x,b.z2??b.z,a));
 const open=(x,z)=>off(x,z)>.05&&!cornerAt(x,z)&&!lotAt(x,z,.5);
 function clear(x,z,dx,dz,w,d,solid){
  const W=w+.1,D=d+.1,a=dz*W/2,b=dx*D/2,c=dx*W/2,e=dz*D/2;
  if(!open(x,z)||!open(x-a-b,z+c-e)||!open(x+a-b,z-c-e)||!open(x+a+b,z-c+e)||!open(x-a+b,z+c+e))return false;
  if(!solid)return true;
  const u=(solid.x2??solid.x)-solid.x,v=(solid.z2??solid.z)-solid.z;
  for(let k=0;k<=1;k+=.5)if(!(off(solid.x+u*k,solid.z+v*k)-solid.radius>.3))return false;
  for(let i=0;i<bars.length;i++){const q=bars[i];if(q.kind!==solid.kind&&between(q,solid)<(q.radius+solid.radius)*.75)return false}
  return true;
 }
 function place(name,x,z,reach,fits){
  for(let r=0;r<=reach;r+=.3)for(let i=0;i<(r?16:1);i++){const u=x+Math.cos(i*Math.PI/8)*r,v=z+Math.sin(i*Math.PI/8)*r;if(fits(u,v,r))return [u,v]}
  refused.push([name,x,z]);return null;
 }
 // Every `head` is a compass bearing in degrees (0 north, 90 east): where the front of the thing looks.
 const y={H,rand,
  /** Paving under a polygon. Kinds are the names in GROUND, or a colour '#rrggbb'. `over` lies on the paving of paving.js too. */
  pave(points,name='asphalt',{open=false,over=false}={}){const [fill,rim]=GROUND[name]||[name,null];patch(points,fill,rim,undefined,over);if(!open)keep(points)},
  /** A strip `w` wide along the points: ruts, paths, a drive. */
  path(points,w=1.4,name='slabs'){
   const l=[],r=[];points.forEach(([x,z],i)=>{const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/L*w/2,(b[0]-a[0])/L*w/2];l.push([x+n[0],z+n[1]]);r.unshift([x-n[0],z-n[1]])});
   y.pave([...l,...r],name);
  },
  /** White lines between parking bays from a to b, each `deep` long to the side of `head`. */
  bays([ax,az],[bx,bz],head,n,deep=4.8,color='#d5d1c4'){
   if(winter)return;const [dx,dz]=facing(head),L=Math.hypot(bx-ax,bz-az),u=[(bx-ax)/L*.055,(bz-az)/L*.055];
   for(let i=0;i<=n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;patch([[x-u[0],z-u[1]],[x+u[0],z+u[1]],[x+u[0]+dx*deep,z+u[1]+dz*deep],[x-u[0]+dx*deep,z-u[1]+dz*deep]],color)}
  },
  /** type 0 to 2 (hatchback, two estates), colour 0xrrggbb. A car that would stand on a mapped road is left out. */
  car(x,z,head,type=0,color=0x71818b,scale=1){
   const [dx,dz]=facing(head),discs=(u,v)=>[-1.4,0,1.4].map(s=>[u+dx*s,v+dz*s]);
   const at=place('auto',x,z,1.8,(u,v,r)=>clear(u,v,dx,dz,2,4.7)&&(!r||discs(u,v).every(([a,b])=>parked.every(([c,d])=>Math.hypot(a-c,b-d)>1.95))));
   if(!at)return false;parked.push(...discs(...at));shared.car(...at,dx,dz,rand,type,color,scale);return true},
  /** Clipped hedge along the points. Falls when hit, a metre at a time. */
  hedge(points,{h=1.1,color=0xffffff}={}){
   for(let i=1;i<points.length;i++){const [a,b]=points[i-1],[c,d]=points[i],L=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(L)),dx=(c-a)/L,dz=(d-b)/L;
    const metres=Array.from({length:n},(_,j)=>{const x=a+(c-a)*(j+.5)/n,z=b+(d-b)*(j+.5)/n,q=closest(x,z);if(q.s&&q.d<q.s.r.w/2+(q.s.r.w<2?.75:1.05))return null;
     const solid=bar(x,z,-dz,dx,.5,.3,h,'hedge');if(!clear(x,z,-dz,dx,1.15,.8,solid)){refused.push(['dzīvžogs',x,z]);return null}return {x,z,solid}});
    const pt=(s,v=0)=>[a+dx*s-dz*v,b+dz*s+dx*v],seed=Math.abs(Math.round(a*7+b*13))%4099;
    metres.forEach((o,j)=>{if(!o)return;
     const lean=green.bay({X:o.x,Z:o.z,pt,from:L*j/n,to:L*(j+1)/n,height:h,width:.34,colour:color,wild:.12,seed,first:!metres[j-1],last:!metres[j+1]});
     bars.push(o.solid);addObstacle({...o.solid,pose:lean});claim(o.x,o.z,.55)})}
  },
  /** One of the common things: frame (carpet frame), line (washing line, 5 m), bench, sandbox, barrel, shed, brick and plank (garages),
   *  carport, tunnel (plastic greenhouse), potatoes, greens, currant, compost, wood, barrow, and from here bin, swing, rail, flowers. */
  put(name,x,z,head=0,{color=null,scale=1}={}){
   const [dx,dz]=facing(head),size={frame:[2.4,.6],line:[5.2,1.2],bench:[1.7,.6],sandbox:[1.9,1.9],barrel:[.62,.62],shed:[2.6,2.1],brick:[3.5,5.7],plank:[3.5,5.7],carport:[3.3,5.4],tunnel:[2.8,5.2],
    potatoes:[1.3,4.4],greens:[1.3,4.4],currant:[1,1],compost:[1.15,1.15],wood:[2.4,.46],barrow:[.8,1.8],bin:[1.4,1.05],swing:[3.2,1.8],rail:[2.1,.2],flowers:[1.7,.9]}[name];
   const target=own[name]||shared.things[name];if(!target||!size)throw new Error('Unknown thing '+name);
   const [w,d]=size,solidAt=(x,z)=>/^(shed|brick|plank|carport|tunnel|potatoes|greens|flowers)$/.test(name)?null:
    w>d*1.3?bar(x,z,dx,dz,w/2-.1,Math.min(.4,d/2-.03),name==='line'?1.9:1.1):{kind:name==='currant'?'hedge':'fence',radius:Math.min(w,d)/2-.05,height:.9,x,z};
   const free=place(name,x,z,2.1,(u,v)=>clear(u,v,dx,dz,w*scale,d*scale,solidAt(u,v)));if(!free)return;[x,z]=free;
   const o={...lay(x,z,dx,dz,w,d),scale};if(color!==null)o.color=color;
   if(/^(potatoes|greens)$/.test(name)&&festive)return;
   if(/^(shed|brick|plank|carport|tunnel)$/.test(name)){o.pitch=o.roll=0;o.y=H(x+dx*d/2,z+dz*d/2);rigid(x,z,dx,dz,w,d)}
   else if(!/^(potatoes|greens|flowers)$/.test(name)){if(/^(frame|line|swing|bin|rail)$/.test(name))o.pitch=0;
    o.solid=solidAt(x,z);bars.push(o.solid)}
   target.put(o);book(x,z,dx,dz,w,d);
  },
  /** Something that exists once: build(kit) draws it around the origin on the ground, front to +Z. size [w,d] makes it solid. */
  solo(x,z,head,size,build,{solid=true}={}){
   const [dx,dz]=facing(head),k=kit();build(k);const g=k.done();g.applyMatrix4(new T.Matrix4().makeRotationY(Math.atan2(dx,dz)).setPosition(x,H(x,z),z));solos.push([x,z,g]);
   if(size){if(solid)rigid(x,z,dx,dz,...size);book(x,z,dx,dz,...size)}
  },
  /** Books an area, so that no random thing or flower appears on it. */
  keep(points){keep(points)}
 };
 for(const yard of yards)yard(y);
 // One mesh for the single things of each quarter.
 const groups=new Map();for(const [x,z,g] of solos){const id=Math.floor(x/140)+','+Math.floor(z/140);if(!groups.has(id))groups.set(id,[]);groups.get(id).push([x,z,g])}
 const meshes=[...groups.values()].map(list=>{
  const m=new T.Mesh(mergeGeometries(list.map(q=>q[2])),plainMaterial());m.name='Priekule · sētas pie mājām';m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m);
  return {m,x:list.reduce((s,q)=>s+q[0],0)/list.length,z:list.reduce((s,q)=>s+q[1],0)/list.length};
 });
 const leaves=green.finish();lanes.clear();
 return {all:Object.values(own),update(x,z){leaves.update(x,z);for(const m of leaves.meshes){const {center,radius}=m.geometry.boundingSphere,d=Math.hypot(x-center.x,z-center.z)-radius;m.visible=d<300;m.castShadow=!light&&d<55}for(const o of meshes){const d=Math.hypot(x-o.x,z-o.z);o.m.visible=d<300;o.m.castShadow=d<80}}};
}
