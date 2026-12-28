// What lies along the water: stones washed out of the banks, concrete pipes where a stream runs under a
// road, wooden footbridges, water lilies and a few ducks and swans on the ponds of the town.
import * as T from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {town,inside,aabb,overlaps} from './town.js';
import {roadHeight} from './height.js';
import {instances,kit} from './instances.js';
import {bedAt,waterAt,ponds,streams,hollow,bridged,cloud} from './water-bed.js';
import {calm,pick,ultra} from './device.js';
import {december} from './season.js';

const TAU=Math.PI*2;
const dice=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
/** A field stone: a lump with flat sides, darker towards the foot. */
function stone(seed,detail){
 const raw=new T.IcosahedronGeometry(.5,detail);raw.deleteAttribute('normal');raw.deleteAttribute('uv');
 const g=mergeVertices(raw,1e-3),p=g.attributes.position,random=dice(seed),v=new T.Vector3();
 const cuts=Array.from({length:7},()=>[new T.Vector3(random()-.5,random()-.4,random()-.5).normalize(),.30+random()*.13]);
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i);
  for(const [n,d] of cuts){const over=v.dot(n)-d;if(over>0)v.addScaledVector(n,-over)}
  p.setXYZ(i,v.x*1.25,v.y*.78,v.z);
 }
 g.computeVertexNormals();return kit().add(g,0xffffff,[0,.12,0],[0,0,0],.45).done();
}
/** The end of a concrete pipe in its bed of stones, open towards +z. The water stands at y=0. */
function culvert(){
 const k=kit(),R=.46,r=.37,grey=0xa39f94,ring=[];
 for(const [a,b] of [[r,-1.3],[r,.6],[R,.6],[R,.54],[R+.05,.54],[R+.05,.34],[R,.34],[R,-1.3]])ring.push(new T.Vector2(a,b));
 k.add(new T.LatheGeometry(ring,16).rotateX(Math.PI/2),grey,[0,.10,0],[0,0,0],.55);
 k.add(new T.CircleGeometry(r,16),0x0b0c0a,[0,.10,-.6]);
 // Wings of old concrete and the slab above.
 k.box(2.5,.2,.32,0x9c988c,[0,.66,.2],[.04,0,.02],.8).box(.3,.95,.3,0x959185,[-.78,.14,.2],[0,.25,.03],.5).box(.3,.95,.3,0x959185,[.78,.14,.2],[0,-.25,-.02],.5);
 const random=dice(77);
 for(let i=0;i<9;i++){const g=new T.IcosahedronGeometry(.1+random()*.14,0);k.add(g,[0x8f8a7e,0x7d776b,0xa59f92][i%3],[(random()-.5)*2.6,-.12+random()*.12,.62+random()*.75],[random()*3,random()*3,0],.7)}
 return k.done();
}
/** One metre of footbridge deck, one bay of its rails and its two beams, across +x, along +z. Scaled to length by placing. */
function bridge(long,wide,rails){
 const k=kit(),random=dice(Math.round(long*97)),half=long/2,tones=[0x85715a,0x7a6850,0x917d64,0x6f5f4b,0x897a66];
 for(const s of [-1,1])k.box(.16,.24,long+.3,0x5a4c3d,[s*(wide/2-.18),-.14,0]);
 const n=Math.round(long/.152);
 for(let i=0;i<n;i++)k.box(wide+(random()-.5)*.05,.042,.138,tones[Math.floor(random()*5)],[(random()-.5)*.03,.005+random()*.006,(i+.5)*long/n-half],[0,(random()-.5)*.012,0]);
 // On the mapped bridges props.js has put railings already.
 if(rails)for(const s of [-1,1]){
  const x=s*(wide/2-.02),posts=Math.max(2,Math.round(long/1.5));
  for(let i=0;i<=posts;i++)k.box(.09,1.16,.09,0x6d5c48,[x+s*.05,.40,-half+.12+(long-.24)*i/posts],[0,0,s*-.01],.8);
  k.box(.075,.10,long-.05,0x84705a,[x+s*.02,.95,0],[0,0,s*.03]).box(.035,.12,long-.1,0x7b6852,[x,.55,0]);
 }
 return k.done();
}
/** A few floating leaves with a notch each, some with a white flower. Colours are in the shape itself. */
function lilies(seed,flowers){
 const pos=[],rgb=[],random=dice(seed),tint=new T.Color(),put=(p,c,s=1)=>{pos.push(...p);tint.set(c);rgb.push(tint.r*s,tint.g*s,tint.b*s)};
 const spots=[];
 for(let i=0;i<24&&spots.length<11;i++){
  const a=random()*TAU,d=1.05*Math.sqrt(random()),x=d*Math.cos(a),z=d*Math.sin(a),r=.085+random()*.085;
  if(spots.some(s=>Math.hypot(s[0]-x,s[1]-z)<(s[2]+r)*.86))continue;
  spots.push([x,z,r]);
  const turn=random()*TAU,c=[0x4d6330,0x57702f,0x425a2e,0x6b7434,0x6d5b34][Math.floor(random()**1.4*5)],y=.004+random()*.006,n=10,rim=i=>{const q=turn+.16+(TAU-.32)*i/n;return [x+Math.cos(q)*r,y+(i%3?0:.006),z+Math.sin(q)*r]};
  for(let k=0;k<n;k++){put([x,y,z],c,.78);put(rim(k+1),c,1.12);put(rim(k),c,1.05)}
 }
 for(let f=0;f<flowers;f++){
  const [x,z,r]=spots[f*3%spots.length],X=x+r*.9,Z=z+r*.6;
  for(let ring=0;ring<2;ring++)for(let k=0;k<8;k++){
   const a=(k+ring*.5)*TAU/8,b=a+.34,c=a-.34,R=ring?.036:.060,h=ring?.055:.03;
   put([X,.012,Z],0xf2e9b0);put([X+Math.cos(b)*R*.6,.012+h*.55,Z+Math.sin(b)*R*.6],0xf3f1e8);put([X+Math.cos(a)*R,.012+h,Z+Math.sin(a)*R],0xffffff);
   put([X,.012,Z],0xf2e9b0);put([X+Math.cos(a)*R,.012+h,Z+Math.sin(a)*R],0xffffff);put([X+Math.cos(c)*R*.6,.012+h*.55,Z+Math.sin(c)*R*.6],0xf3f1e8);
  }
  for(let k=0;k<5;k++){const a=k*TAU/5;put([X+Math.cos(a)*.016,.045,Z+Math.sin(a)*.016],0xe2b13a);put([X,.06,Z],0xf0c958);put([X+Math.cos(a+1.3)*.016,.045,Z+Math.sin(a+1.3)*.016],0xe2b13a)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();return g;
}
/** Rings of points along a line through a bird: [z,y,half width,half height,colour]. */
function tube(rings,sides=10){
 const pos=[],rgb=[],index=[],tint=new T.Color();
 for(const [z,y,w,h,colour,belly=colour] of rings)for(let i=0;i<sides;i++){
  const a=TAU*i/sides,c=Math.cos(a);pos.push(Math.sin(a)*w,y+c*h*(c<0?.8:1),z);tint.set(c<-.1?belly:colour);rgb.push(tint.r,tint.g,tint.b);
 }
 for(let j=1;j<rings.length;j++)for(let i=0;i<sides;i++){const a=(j-1)*sides+i,b=(j-1)*sides+(i+1)%sides;index.push(a,b,b+sides,a,b+sides,a+sides)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(index);g.computeVertexNormals();return g.toNonIndexed();
}
function join(parts){
 const g=new T.BufferGeometry();
 for(const n of ['position','normal','color']){const all=parts.map(p=>p.attributes[n].array),a=new Float32Array(all.reduce((s,q)=>s+q.length,0));let o=0;for(const q of all){a.set(q,o);o+=q.length}g.setAttribute(n,new T.BufferAttribute(a,3))}
 return g;
}
/** Mallards, a drake or a duck, swimming towards +z. */
function duck(drake){
 const back=drake?0x8f8c84:0x7a6148,side=drake?0xb9b6ac:0x8b7053,breast=drake?0x553428:0x8a6d4e,head=drake?0x1d4a35:0x7d654b,tail=drake?0x26272a:0x6a553f;
 return join([
  tube([[-.27,.145,.004,.004,0xe8e4d8],[-.225,.125,.036,.022,tail,0xd8d4c8],[-.15,.095,.075,.056,back,side],[-.04,.085,.098,.078,back,side],[.07,.08,.094,.076,back,side],[.145,.085,.070,.066,breast],[.19,.10,.040,.046,breast],[.205,.115,.012,.016,breast]]),
  tube([[.135,.12,.034,.036,breast],[.150,.17,.026,.026,drake?0xe9e6dc:breast],[.158,.185,.027,.024,head],[.165,.215,.030,.030,head]],8),
  tube([[.115,.235,.006,.006,head],[.13,.238,.028,.028,head],[.165,.242,.036,.036,head],[.20,.238,.028,.028,head],[.215,.23,.014,.014,drake?0xc9a42c:0xa5793c],[.25,.219,.015,.007,drake?0xc9a42c:0xa5793c],[.272,.216,.006,.004,0x5c4a1e]],8)
 ]);
}
function swan(){
 const w=0xf4f2ea,s=0xe0ddd2;
 return join([
  tube([[-.62,.36,.01,.01,w],[-.50,.30,.10,.06,w,s],[-.32,.22,.20,.15,w,s],[-.06,.20,.25,.20,w,s],[.20,.18,.23,.18,w,s],[.38,.18,.15,.14,w,s],[.47,.20,.05,.06,w]],14),
  tube([[-.42,.36,.08,.03,w],[-.2,.41,.19,.07,w,s],[.05,.38,.19,.07,w,s],[.2,.30,.12,.05,w,s]],10),
  // The neck stands up in an S; each ring is level, so it is drawn along y and laid over.
  (()=>{const g=tube([[-.20,0,.058,.066,w],[-.36,.035,.045,.050,w],[-.50,.055,.038,.042,w],[-.66,.035,.035,.038,w],[-.78,-.02,.036,.040,w]].map(([y,z,a,b,c])=>[y,z,a,b,c]),9);g.rotateX(Math.PI/2);g.translate(0,0,.38);return g})(),
  tube([[.29,.80,.02,.02,w],[.33,.815,.045,.042,w],[.38,.815,.048,.046,w],[.43,.80,.036,.034,w],[.445,.795,.026,.026,0x1b1a18],[.47,.782,.022,.016,0xc96a28],[.54,.756,.017,.009,0xd57a30],[.555,.75,.006,.005,0x3a2a1a]],9)
 ]);
}
/** The way of a bird over open water: a slow closed curve, metres and seconds. */
function swimmers(scene){
 const list=[],kinds=[duck(true),duck(false),swan()].map(g=>({g,birds:[]})),random=dice(311);
 const add=(kind,pond,x,z,r)=>kinds[kind].birds.push({x,z,r,level:pond.level,a:random()*TAU,b:random()*TAU,v:(.10+random()*.10)/r*(random()<.5?-1:1),q:.55+random()*.4});
 for(const pond of ponds){
  const [x,z,X,Z]=pond.box,area=(X-x)*(Z-z),mid=[(x+X)/2,(z+Z)/2];
  // Only the ponds within the town, and those with room to swim.
  if(x<-700||X>900||z<-1400||Z>300||area<900)continue;
  const flock=area>6000?7:3;
  const spots=[];for(let i=0;i<400&&spots.length<3;i++){const u=x+random()*(X-x),v=z+random()*(Z-z);if([[0,0],[7,0],[-7,0],[0,7],[0,-7]].every(([a,b])=>inside(u+a,v+b,pond.p))&&Math.hypot(u+150,v+529)>12)spots.push([u,v])}
  if(!spots.length)continue;
  for(let i=0;i<flock;i++){const [u,v]=spots[i%2%spots.length];add(i%2,pond,u+(random()-.5)*2,v+(random()-.5)*2,1.6+random()*2.6)}
  if(area>6000&&spots[2])for(let i=0;i<2;i++)add(2,pond,spots[2][0]+i*1.2,spots[2][1]+i,3.4+i*.5);
 }
 const material=new T.MeshLambertMaterial({vertexColors:true});
 for(const k of kinds){
  if(!k.birds.length)continue;
  const mesh=new T.InstancedMesh(k.g,material,k.birds.length);mesh.name='Priekule · putni uz dīķa';mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=false;mesh.userData.moves=true;mesh.visible=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);list.push({mesh,birds:k.birds});
 }
 const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),at=new T.Vector3(),one=new T.Vector3(1,1,1),REACH=150;
 let first=true;
 return (x,z)=>{
  const t=calm?40:performance.now()/1000%50000;
  for(const {mesh,birds} of list){
   let near=first;for(const b of birds)if((b.x-x)**2+(b.z-z)**2<REACH*REACH){near=true;break}
   mesh.visible=near;if(!near)continue;
   for(let i=0;i<birds.length;i++){
    const b=birds[i],a=b.a+t*b.v,X=b.x+b.r*Math.cos(a)+b.r*.3*Math.cos(a*2+b.b),Z=b.z+b.r*b.q*Math.sin(a)+b.r*.25*Math.sin(a*3+b.b);
    const dx=-b.r*Math.sin(a)-b.r*.6*Math.sin(a*2+b.b),dz=b.r*b.q*Math.cos(a)+b.r*.75*Math.cos(a*3+b.b),s=Math.sign(b.v);
    e.set(.02*Math.sin(t*1.7+b.b),Math.atan2(dx*s,dz*s),.03*Math.sin(t*1.3+b.a));
    mesh.setMatrixAt(i,m.compose(at.set(X,b.level-.022+.006*Math.sin(t*1.9+b.a),Z),q.setFromEuler(e),one));
   }
   mesh.instanceMatrix.needsUpdate=true;
  }
  first=false;
 };
}

/** Along every pond: a point on the edge, the way into the water and where the water begins. */
function* bank(p,step,random){
 for(let i=0;i<p.length;i++){
  const [a,b]=p.at(i-1),[u,v]=p[i],len=Math.hypot(u-a,v-b);if(len<.2)continue;
  const dx=(u-a)/len,dz=(v-b)/len,s=inside((a+u)/2-dz*.2,(b+v)/2+dx*.2,p)?1:-1;
  for(let d=random()*step;d<len;d+=step*(.4+1.2*random()))yield [a+dx*d,b+dz*d,-dz*s,dx*s];
 }
}
export function shores(scene){
 if(!hollow)return ()=>{};
 waterAt(0,0); // finds the ponds
 const random=dice(90210),ground=roadHeight(),updates=[];
 const rocks=[1,2,3].map(i=>instances(scene,{name:'krasta akmeņi '+i,near:stone(i*17,ultra?1:0),lod:0,reach:pick(0,0,55,85)}));
 const tones=[0x8b867b,0x9a948a,0x746f66,0xa7988a,0x6d6b63,0x8f7f70];
 const rock=(x,z,size)=>rocks[Math.floor(random()*3)].put({x,z,y:bedAt(x,z)-size*.12,yaw:random()*TAU,pitch:random()*.5-.25,scale:size,sy:size*(.7+random()*.5),color:tones[Math.floor(random()*6)]});
 const pads=[0,1,2].map(i=>instances(scene,{name:'ūdensrozes '+i,near:lilies(5+i*31,i?i:0),reach:pick(0,0,50,80)}));
 for(const {p,level,box} of ponds){
  const town_=box[0]>-1300&&box[2]<2300&&box[3]>-1560,wild=!town_?.35:1;
  for(const [x,z,nx,nz] of bank(p,1.5,random)){
   if(cloud(x,z,9)<.44||random()>wild)continue;
   // From the edge to the waterline and a little beyond, where the stones look out of the water.
   let d=.2;while(d<3&&bedAt(x+nx*d,z+nz*d)>level)d+=.12;
   for(let k=1+Math.floor(random()*3);k>0;k--){
    const size=.10+.42*random()**2.6,o=d-.5+random()*.75,s=(random()-.5)*1.1,X=x+nx*o+nz*s,Z=z+nz*o-nx*s;
    if(bedAt(X,Z)<level-.6*size)continue;
    rock(X,Z,size);
   }
  }
  if(!town_||december)continue; // the leaves of the lilies die back in autumn
  for(const [x,z,nx,nz] of bank(p,2.4,random)){
   if(cloud(x+40,z-17,15)<.60)continue;
   const o=2.6+random()*4.2,X=x+nx*o,Z=z+nz*o,w=waterAt(X,Z);
   if(w===null||w-bedAt(X,Z)<.45||Math.hypot(X+150,Z+529)<8||!inside(X+nx*1.5,Z+nz*1.5,p))continue;
   pads[Math.floor(random()*3)].put({x:X,z:Z,y:level+.004,yaw:random()*TAU,scale:.8+random()*.5});
  }
 }
 // Streams under roads run through pipes, under footpaths they have a bridge.
 const pipe=instances(scene,{name:'caurteka',near:culvert(),reach:pick(0,0,110,170)}),spans=new Map();
 for(const {p,w} of streams){
  if(w<2)continue;
  const parts=[];for(let j=1;j<p.length;j+=20)parts.push([j,Math.min(p.length,j+20),aabb(p.slice(j-1,j+20))]);
  for(const r of town.roads)for(const [first,last,box] of parts){
   if(!overlaps(box,...r.box))continue;
   for(let i=1;i<r.p.length;i++){
    const [a,b]=r.p[i-1],[u,v]=r.p[i],ex=u-a,ez=v-b,L=Math.hypot(ex,ez);if(L<.01)continue;
    for(let j=first;j<last;j++){
     const [c,d]=p[j-1],[g,h]=p[j],fx=g-c,fz=h-d,det=ex*fz-ez*fx;if(Math.abs(det)<1e-6)continue;
     const s=((c-a)*fz-(d-b)*fx)/det,t=((c-a)*ez-(d-b)*ex)/det;
     if(s<0||s>=1||t<0||t>=1)continue;
     const x=a+ex*s,z=b+ez*s,M=Math.hypot(fx,fz),sine=Math.abs(det)/L/M;if(sine<.35)continue;
     if(bridged(r)){
      // The deck rests on both banks, at right angles to the path only when the stream is.
      const long=Math.round((r.planks?L:(w+1.5)/sine)*2)/2,rails=!r.bridge,wide=rails?Math.max(1.5,Math.min(2.4,r.w+.25)):r.w+.62,id=long+'x'+wide.toFixed(1)+(rails?'':' bez margām');
      if(!spans.has(id))spans.set(id,instances(scene,{name:'laipa '+id,near:bridge(long,wide,rails),reach:pick(0,0,120,190),shadow:40}));
      const q=[[-1,0],[1,0]].map(([e])=>ground(x+ex/L*e*long/2,z+ez/L*e*long/2)),y=(q[0]+q[1])/2+.05;
      spans.get(id).put({x,z,y,yaw:Math.atan2(ex,ez),pitch:-Math.atan2(q[1]-q[0],long)});
     }else if(r.w>=2&&!r.sluice)for(const e of [-1,1]){
      // Out of the bank beside the road, along the stream.
      // The embankment of a bridge is wider than the road, so look for the first water beside it.
      let o=(r.w/2+.75)/sine,far=null;
      for(const end=o+10;o<end;o+=.25){far=waterAt(x+fx/M*e*(o+.7),z+fz/M*e*(o+.7));if(far!==null)break}
      const X=x+fx/M*e*(o+.2),Z=z+fz/M*e*(o+.2);
      if(far===null||ground(X,Z)-far<.05||pipe.items.some(q=>Math.hypot(q.x-X,q.z-Z)<3.5))continue;
      pipe.put({x:X,z:Z,y:Math.min(far,ground(X,Z)-.22),yaw:Math.atan2(fx*e,fz*e),scale:Math.min(1.6,w/3.1)});
      for(let k=0;k<7;k++){const a=o+.5+random()*2.4,s=(random()-.5)*(w+.5);rock(x+fx/M*e*a-fz/M*s,z+fz/M*e*a+fx/M*s,.14+.3*random()**2)}
     }
    }
   }
  }
  for(let j=2;j<p.length;j+=1){
   const [x,z]=p[j];if(cloud(x,z,14)<.62||random()>.5)continue;
   for(let k=0;k<3;k++){const s=(random()-.5)*w*.9,X=x+(random()-.5)*2.5,Z=z+(random()-.5)*2.5;if(waterAt(X,Z)!==null||bedAt(X,Z)<ground(X,Z)-.08)rock(X+s*.1,Z+s*.1,.12+.3*random()**2.4)}
  }
 }
 // The float and the nozzles of the fountain at Aizputes iela.
 {const k=kit();k.add(new T.TorusGeometry(.62,.085,7,22).rotateX(Math.PI/2),0x23292a,[0,.02,0]);for(let i=0;i<3;i++){const a=i*TAU/3;k.rod(.022,[0,.04,0],[Math.cos(a)*.6,.03,Math.sin(a)*.6],0x3a4243,5)}k.add(new T.CylinderGeometry(.10,.15,.20,10),0x353d3e,[0,.06,0]);for(let i=0;i<9;i++){const a=i*TAU/9;k.rod(.012,[Math.cos(a)*.07,.14,Math.sin(a)*.07],[Math.cos(a)*.10,.21,Math.sin(a)*.10],0xa38a54,4)}
  const level=waterAt(-150,-529);if(level!==null&&!december){const f=instances(scene,{name:'strūklakas pludiņš',near:k.done(),reach:pick(0,0,70,110)});f.put({x:-150,z:-529,y:level});updates.push(f.update)}}
 updates.push(...rocks.map(r=>r.update),...pads.map(r=>r.update),pipe.update,...[...spans.values()].map(r=>r.update),swimmers(scene));
 shores.count={stones:rocks.reduce((s,r)=>s+r.count,0),pads:pads.reduce((s,r)=>s+r.count,0),pipes:pipe.count,bridges:[...spans].map(([k,v])=>k+':'+v.count).join(' ')};
 return (x,z)=>{for(const f of updates)f(x,z)};
}
