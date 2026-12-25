// Pils tornītis comes down when the player drives into it. The model is sawn into blocks of masonry while the
// game loads. First the whole tower leans over its far edge, then it lets go from the bottom upwards and every block falls
// by itself. The rubble stays until the roadside is put back, and a car pushes it aside. Metres, seconds, radians.
import * as T from 'three';
import {H,clamp} from './height.js';
import {car} from './town.js';
import {report,tower} from './impacts.js';
import {massOf,sizeOf,world} from './contact.js';
import {puffCloud} from './puffs.js';
import {pick} from './device.js';

const SIDES=8,TURN=2*Math.PI/SIDES,G=9.81,INNER=2.12,OUTER=2.6,WEIGHT=130; // kg of a block that a bumper feels: it rolls and breaks
// Where the masonry parts, as heights on the model. What is below the first one never moves.
const CUTS=[.72,1.95,3.3,4.6,5.9,7.1,8.4,9.7,11,12.3,13.5];

/** Cuts triangles in two along d(vertex)=0. A vertex is a list of numbers, all of which are blended at the cut. */
function split(list,d){
 const under=[],over=[];
 for(const t of list){
  const a=t.map(d);
  if(a[0]<=0&&a[1]<=0&&a[2]<=0){under.push(t);continue}
  if(a[0]>=0&&a[1]>=0&&a[2]>=0){over.push(t);continue}
  const low=[],high=[];
  for(let i=0;i<3;i++){
   const j=(i+1)%3,p=t[i],q=t[j];
   if(a[i]<=0)low.push(p);if(a[i]>=0)high.push(p);
   if(a[i]*a[j]<0){const k=a[i]/(a[i]-a[j]),m=p.map((v,n)=>v+(q[n]-v)*k);low.push(m);high.push(m)}
  }
  for(const [poly,to] of [[low,under],[high,over]])for(let i=2;i<poly.length;i++)to.push([poly[0],poly[i-1],poly[i]]);
 }
 return [under,over];
}
/** The triangles of a mesh by material, relative to `foot`: x y z, normal, uv, colour with alpha. */
function triangles(mesh,foot){
 const g=mesh.geometry,{position:p,normal:n,uv,color:c}=g.attributes,turn=new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
 const v=new T.Vector3(),w=new T.Vector3(),at=k=>{
  const i=g.index?g.index.getX(k):k;
  v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld).sub(foot);w.fromBufferAttribute(n,i).applyMatrix3(turn).normalize();
  return [v.x,v.y,v.z,w.x,w.y,w.z,uv.getX(i),uv.getY(i),...c?[c.getX(i),c.getY(i),c.getZ(i),c.itemSize>3?c.getW(i):1]:[1,1,1,1]];
 };
 const count=g.index?g.index.count:p.count,groups=g.groups.length?g.groups:[{start:0,count,materialIndex:0}];
 return groups.map(({start,count,materialIndex})=>({material:materialIndex,list:Array.from({length:count/3},(_,i)=>[at(start+i*3),at(start+i*3+1),at(start+i*3+2)])}));
}
/** Saws the tower up. Returns the blocks and one geometry in which every vertex knows its block. */
export function saw(mesh,foot,scale=1,brick=2){
 let seed=1627;const random=()=>((seed=seed*16807%2147483647)/2147483647),jitter=k=>(random()-.5)*2*k;
 const cuts=CUTS.map(y=>{const a=jitter(.07),b=jitter(.07);return {y:y*scale,at:(x,z)=>y*scale+a*x+b*z}});
 const blocks=[],pieces=[],add=(block,material,list)=>{if(list.length)pieces.push({block,material,list})};
 const mast={ring:99,still:false,centre:new T.Vector3(0,16.8*scale,0),thin:new T.Vector3(1,0,0),half:[.1,2.8,.1]};
 const rings=[];
 for(let r=0;r<=CUTS.length;r++){
  const low=r?cuts[r-1].y:-1.2,high=cuts[r]?.y??15*scale,middle=(low+high)/2,shift=jitter(TURN/2);
  const edges=Array.from({length:SIDES},(_,j)=>{const a=shift+j*TURN+jitter(.09);return {a,c:Math.cos(a),s:Math.sin(a),lean:jitter(.28)}});
  rings.push(edges.map((e,j)=>{
   const next=edges[(j+1)%SIDES],a=e.a+(next.a-e.a+4*Math.PI)%(2*Math.PI)/2;
   const block={ring:r,still:!r,angle:a,centre:new T.Vector3(Math.cos(a)*2.45,middle,Math.sin(a)*2.45),thin:new T.Vector3(Math.cos(a),0,Math.sin(a)),half:[.3,(high-low)/2,.95]};
   blocks.push(block);
   const past=q=>v=>q.c*v[2]-q.s*v[0]+q.lean*(v[1]-middle);
   // The wall is as thick as it was: the broken sides and the back of the block.
   const spot=(k,radius,up)=>{
    const long=(next.a-e.a+4*Math.PI)%(2*Math.PI),y0=up?high:low,b=e.a+long*k-(e.lean*(1-k)+next.lean*k)*(y0-middle)/radius,x=Math.cos(b)*radius,z=Math.sin(b)*radius;
    return [x,up?r<CUTS.length?cuts[r].at(x,z):13.9*scale:r?cuts[r-1].at(x,z):low,z];
   };
   const back=[],tone=.62+random()*.3,quad=(p,q,s,t,u,v)=>{
    const n=new T.Vector3().crossVectors(new T.Vector3(...q).sub(new T.Vector3(...p)),new T.Vector3(...t).sub(new T.Vector3(...p))).normalize();
    // Out of the wall, whichever way round the corners were given.
    const out=new T.Vector3(...p).add(new T.Vector3(...s)).multiplyScalar(.5).sub(block.centre);if(n.dot(out)<0)n.negate();
    const at=(k,a,b)=>[...k,n.x,n.y,n.z,a/2.2,b/2.2,.27*tone,.105*tone,.066*tone,.35];
    const P=at(p,0,0),Q=at(q,u,0),S=at(s,u,v),R=at(t,0,v);back.push([P,Q,S],[P,S,R]);
   };
   for(let k=0;k<3;k++){
    const a=k/3,b=(k+1)/3;
    quad(spot(a,INNER,0),spot(b,INNER,0),spot(b,INNER,1),spot(a,INNER,1),.55,high-low);
    for(const up of [0,1])quad(spot(a,INNER,up),spot(b,INNER,up),spot(b,OUTER,up),spot(a,OUTER,up),.6,.48);
   }
   for(const k of [0,1])quad(spot(k,INNER,0),spot(k,OUTER,0),spot(k,OUTER,1),spot(k,INNER,1),.48,high-low);
   add(block,brick,back);
   return {block,from:past(e),to:past(next)};
  }));
 }
 blocks.push(mast);
 for(const {material,list} of triangles(mesh,foot)){
  const pole=t=>t.every(v=>Math.hypot(v[0],v[2])<.32&&v[1]>13.6*scale);
  add(mast,material,list.filter(pole));
  let rest=list.filter(t=>!pole(t));
  for(let r=0;r<rings.length;r++){
   let mine=rest;
   if(cuts[r])[mine,rest]=split(rest,v=>v[1]-cuts[r].at(v[0],v[2]));
   for(const {block,from,to} of rings[r])add(block,material,split(split(mine,from)[1],to)[0]);
  }
 }
 pieces.sort((a,b)=>a.material-b.material);
 const total=pieces.reduce((n,p)=>n+p.list.length*3,0),at=new Float32Array(total*3),normal=new Float32Array(total*3),uv=new Float32Array(total*2),color=new Float32Array(total*4),of=new Uint8Array(total);
 const geometry=new T.BufferGeometry(),index=new Map(blocks.map((b,i)=>[b,i]));let i=0;
 for(const {block,material,list} of pieces){
  const from=i,last=geometry.groups.at(-1);
  for(const t of list)for(const v of t){
   at.set([v[0]-block.centre.x,v[1]-block.centre.y,v[2]-block.centre.z],i*3);normal.set(v.slice(3,6),i*3);uv.set(v.slice(6,8),i*2);color.set(v.slice(8),i*4);of[i++]=index.get(block);
  }
  if(last?.materialIndex===material)last.count+=i-from;else geometry.addGroup(from,i-from,material);
 }
 geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(total*3),3).setUsage(T.DynamicDrawUsage));
 geometry.setAttribute('normal',new T.BufferAttribute(new Float32Array(total*3),3).setUsage(T.DynamicDrawUsage));
 geometry.setAttribute('uv',new T.BufferAttribute(uv,2));geometry.setAttribute('color',new T.BufferAttribute(color,4));
 geometry.boundingSphere=new T.Sphere(foot.clone().setY(foot.y+5),45);
 return {blocks,geometry,at,normal,of};
}
/** `group` is the landmark as it stands in the town. */
export function towerFall(scene,group){
 const whole=group.children[0],foot=group.position.clone(),scale=group.scale.y,loose=pick(50,110,220,360);
 const dust=puffCloud(scene,{name:'Priekule · tornīša putekļi',limit:pick(70,150,260,400),tint:[.80,.755,.69],dark:[.13,.125,.12],solid:.35,largest:520,drag:1.1,calm:.7,grow:.55,fade:1.4,soon:7,rise:.25,floor:H});
 const crumbs=new T.InstancedMesh(new T.BoxGeometry(.24,.08,.12),new T.MeshLambertMaterial(),loose);
 crumbs.name='Priekule · tornīša ķieģeļi';crumbs.castShadow=crumbs.receiveShadow=true;crumbs.frustumCulled=false;crumbs.visible=false;crumbs.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const shades=[0x8a5343,0x744337,0x966152,0xb9b0a1,0x684037],tint=new T.Color();
 for(let i=0;i<loose;i++)crumbs.setColorAt(i,tint.setHex(shades[i%5]));
 scene.add(crumbs);
 let ruin=null,made=null,flag=null,flagAt=null,bits=[],pile=new Map();
 let time=0,lean=0,rate=0,sunk=0,sinking=0,way=[0,1],dirty=false,noise=0;
 const hinge=new T.Vector3(),axis=new T.Vector3(),turn=new T.Quaternion(),spin=new T.Quaternion(),a=new T.Vector3(),b=new T.Vector3(),one=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0),pose=new T.Matrix4();
 const heap=(x,z)=>pile.get(Math.round(x)*1000+Math.round(z))||0,cover=(x,z,h)=>pile.set(Math.round(x)*1000+Math.round(z),Math.min(1.5,heap(x,z)+h));
 const puff=(p,n,size,thick,push=1)=>{for(let i=0;i<n;i++)dust.add(foot.x+p.x+(Math.random()-.5)*1.5,foot.y+p.y+Math.random()*.5,foot.z+p.z+(Math.random()-.5)*1.5,
  (Math.random()-.5)*7*push,.3+Math.random()*1.7,(Math.random()-.5)*7*push,2.4+Math.random()*3,size*(.7+Math.random()*.6),4+Math.random()*4,thick)};
 function make(){
  group.updateMatrixWorld(true);made=saw(whole,foot,scale);
  for(const k of made.blocks)Object.assign(k,{q:new T.Quaternion(),p:k.centre.clone(),v:new T.Vector3(),w:new T.Vector3()});
  ruin=new T.Mesh(made.geometry,whole.material);ruin.name='Priekule · tornīša drupas';ruin.castShadow=ruin.receiveShadow=true;ruin.visible=false;scene.add(ruin);
  const cloth=whole.children[0];
  if(cloth){flag=cloth.clone();flag.matrixAutoUpdate=false;flag.visible=false;flagAt=cloth.matrixWorld.clone();scene.add(flag)}
 }
 function free(k,kick=0){
  k.loose=true;k.landed=0;k.rest=false;
  a.copy(k.p).sub(hinge);k.v.crossVectors(b.copy(axis).multiplyScalar(rate),a);k.v.y-=sinking;
  k.v.x+=(Math.random()-.5)*1.3+way[0]*kick;k.v.z+=(Math.random()-.5)*1.3+way[1]*kick;
  k.w.copy(axis).multiplyScalar(rate+kick*.25).add(a.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(1.6));
 }
 function start(x,z,dx,dz,speed){
  const n=Math.hypot(dx,dz)||1;way=[dx/n,dz/n];
  whole.visible=false;ruin.visible=crumbs.visible=true;if(flag)flag.visible=true;
  time=sunk=sinking=noise=0;lean=.012;rate=.13+Math.min(.12,speed*.006);pile.clear();dirty=true;
  axis.set(way[1],0,-way[0]);hinge.set(way[0]*2.2,CUTS[1]*scale,way[1]*2.2);
  const px=x-foot.x,pz=z-foot.z,hit=Math.atan2(pz,px);
  for(const k of made.blocks){
   k.q.identity();k.p.copy(k.centre);k.loose=false;k.rest=k.still;k.base=0;
   const off=k.angle===undefined?9:Math.abs(Math.atan2(Math.sin(k.angle-hit),Math.cos(k.angle-hit)));
   // The lowest course stays on the far side as a broken edge. Where the car went in there is a hole.
   if(k.ring===1&&off>1.5)k.rest=k.stays=true;else k.stays=k.still;
   k.when=k.ring===99?.62:.05+.045*k.ring+Math.random()*.1+(off<1?-.03:.03);
   if((k.ring===1||k.ring===2)&&off<.75)free(k,Math.min(7,speed*.3));
  }
  bits=Array.from({length:loose},(_,i)=>{
   // Some fly out where the car hits, the others fall out of the cracks as it leans over.
   const first=i%4===0,r=Math.random()*TURN*SIDES,y=first?.5+Math.random()*2:2+Math.random()*12*scale;
   return {wait:first?0:.35+y*.085+Math.random()*.9,r,y,p:first?new T.Vector3(px*.85+(Math.random()-.5)*2,y,pz*.85+(Math.random()-.5)*2):null,
    v:new T.Vector3((Math.random()-.5)*7+(first?-way[0]*3:way[0]*2),Math.random()*(first?5:1),(Math.random()-.5)*7+(first?-way[1]*3:way[1]*2)),
    q:new T.Quaternion().setFromEuler(new T.Euler(Math.random()*6,Math.random()*6,0)),w:new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(18),rest:false};
  });
  puff(a.set(px,1,pz),14,1.6,.55);
 }
 const rotate=(q,w,dt)=>{const s=w.length();if(s>1e-5)q.premultiply(spin.setFromAxisAngle(b.copy(w).divideScalar(s),s*dt))};
 function crumble(dt){
  time+=dt;let busy=false;
  if(made.blocks.some(k=>!k.loose&&!k.stays)){
   rate+=dt*(1.5*G/(14*scale)*Math.sin(lean+.07));lean+=rate*dt;
   if(lean>.2){sinking+=dt*4.5;sunk+=sinking*dt}
   turn.setFromAxisAngle(axis,lean);busy=true;
  }
  for(const k of made.blocks){
   if(k.stays||k.rest)continue;
   busy=true;
   if(!k.loose){
    k.p.copy(k.centre).sub(hinge).applyQuaternion(turn).add(hinge);k.p.y-=sunk;k.q.copy(turn);
    // It trembles before it goes.
    if(time<.8){const s=.012*(1-time/.8);k.p.x+=Math.sin(time*71+k.ring)*s;k.p.z+=Math.cos(time*83+k.ring)*s}
    if(lean>k.when||k.p.y<H(foot.x+k.p.x,foot.z+k.p.z)-foot.y+.8){free(k);if(k.ring<8)puff(k.p,1,1.5,.42,.5)}
    continue;
   }
   if(k.landed)k.v.multiplyScalar(Math.exp(-dt*4.5));
   k.v.y-=G*dt;k.p.addScaledVector(k.v,dt);rotate(k.q,k.w,dt);
   // How far it reaches down as it lies now.
   a.copy(up).applyQuaternion(spin.copy(k.q).invert());
   const flat=Math.abs(a.dot(k.thin)),tall=Math.abs(a.y),reach=(flat*k.half[0]+tall*k.half[1]+Math.sqrt(Math.max(0,1-flat*flat-tall*tall))*k.half[2])*.88;
   const ground=H(foot.x+k.p.x,foot.z+k.p.z)-foot.y;
   if(!k.landed){const h=heap(k.p.x,k.p.z);if(k.p.y-reach<ground+h)k.base=h}
   const floor=ground+k.base+reach;
   if(k.p.y<floor){
    const blow=-k.v.y;k.p.y+=(floor-k.p.y)*(k.landed?Math.min(1,dt*14):1);k.v.y=blow>3?blow*.13:0;
    if(!k.landed){
     k.v.x*=.55;k.v.z*=.55;k.w.multiplyScalar(.35);cover(k.p.x,k.p.z,k.ring===99?0:.3);puff(a.copy(k.p).setY(k.p.y-reach),pick(1,2,3,4),2.2,.5);
     if(time-noise>.07){noise=time;report({kind:'rubble',x:foot.x+k.p.x,z:foot.z+k.p.z,speed:blow})}
    }
    k.landed+=dt;k.w.multiplyScalar(Math.exp(-dt*5));
    // It tips over onto its broad side.
    a.copy(k.thin).applyQuaternion(k.q);const s=a.y<0?-1:1;b.set(a.x*s,a.y*s,a.z*s).cross(up);k.w.addScaledVector(b,dt*14*(k.ring===99?.5:1));
    if(k.landed>.5&&Math.hypot(k.v.x,k.v.z)<.12&&k.w.length()<.25||k.landed>5){k.rest=true;k.v.set(0,0,0);k.w.set(0,0,0)}
   }
  }
  for(const k of bits){
   if(k.rest)continue;busy=true;
   if((k.wait-=dt)>0)continue;
   if(!k.p)k.p=a.set(Math.cos(k.r)*2.6,k.y,Math.sin(k.r)*2.6).sub(hinge).applyQuaternion(turn).add(hinge).clone(),k.p.y=Math.max(.3,k.p.y-sunk);
   k.v.y-=G*dt;k.p.addScaledVector(k.v,dt);rotate(k.q,k.w,dt);
   const floor=H(foot.x+k.p.x,foot.z+k.p.z)-foot.y+heap(k.p.x,k.p.z)*.75+.06;
   if(k.p.y<floor){
    k.p.y=floor;k.v.y*=-.25;k.v.x*=.5;k.v.z*=.5;k.w.multiplyScalar(.4);
    if(k.v.length()<.35){k.rest=true;a.copy(up).applyQuaternion(k.q);k.q.premultiply(spin.setFromUnitVectors(a,b.set(0,a.y<0?-1:1,0)))}
   }
  }
  dirty=true;return !busy;
 }
 /** The player's car ploughs through what lies there. Tells whether it moved anything. */
 function shove(dt){
  if(Math.abs(car.x-foot.x)>40||Math.abs(car.z-foot.z)>40||car.air?.y>1)return false;
  const {front,rear,half}=sizeOf(car),f=Math.sin(car.dir),g=-Math.cos(car.dir),long=(front+rear)/2+.55,wide=half+.55,o=(front-rear)/2;let moved=false;
  for(const k of made.blocks){
   if(k.stays||!k.loose)continue;
   const x=foot.x+k.p.x-car.x-f*o,z=foot.z+k.p.z-car.z-g*o,u=x*f+z*g,v=z*f-x*g,du=long-Math.abs(u),dv=wide-Math.abs(v);
   if(du<=0||dv<=0||k.p.y+foot.y-H(car.x,car.z)>1.9)continue;
   const s=du<dv?Math.sign(u)||1:Math.sign(v)||1,nx=du<dv?f*s:-g*s,nz=du<dv?g*s:f*s,deep=Math.min(du,dv);
   const [vx,vz]=world(car),into=(vx-k.v.x)*nx+(vz-k.v.z)*nz;
   k.p.x+=nx*Math.min(deep,.02+dt*6);k.p.z+=nz*Math.min(deep,.02+dt*6);k.base*=.96;
   if(into>0){
    k.v.x+=nx*into*1.1;k.v.z+=nz*into*1.1;
    if(into>1)k.w.add(a.set(nz,0,-nx).multiplyScalar(Math.min(2.5,into*.3)));
    if(du<dv)car.speed-=Math.sign(car.speed)*Math.min(Math.abs(car.speed),into*WEIGHT/(WEIGHT+massOf(car)));
    if(into>3)report({kind:'rubble',x:car.x,z:car.z,speed:into*.8});
   }
   k.rest=false;k.landed=Math.max(.01,Math.min(k.landed,.3));moved=true;
  }
  return moved;
 }
 make(); // while the game loads: it takes a moment, and nobody should feel it on the road
 Object.assign(tower,{start,step(dt){shove(dt);return crumble(dt)},stir:()=>shove(.01),pose(){
  // Put back as it was.
  whole.visible=true;ruin.visible=crumbs.visible=false;if(flag)flag.visible=false;dust.clear();dirty=false;
 }});
 return {
  /** Once a frame, `height` as for the other clouds. */
  paint(dt,height){
   dust.update(dt,height);
   if(!dirty)return;dirty=false;
   const {position,normal}=made.geometry.attributes,P=position.array,N=normal.array,{at,of}=made,flat=made.normal;
   const m=made.blocks.map(k=>pose.compose(a.copy(k.p).add(foot),k.q,one).elements.slice());
   for(let i=0,j=0;i<of.length;i++,j+=3){
    const e=m[of[i]],x=at[j],y=at[j+1],z=at[j+2],u=flat[j],v=flat[j+1],w=flat[j+2];
    P[j]=e[0]*x+e[4]*y+e[8]*z+e[12];P[j+1]=e[1]*x+e[5]*y+e[9]*z+e[13];P[j+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
    N[j]=e[0]*u+e[4]*v+e[8]*w;N[j+1]=e[1]*u+e[5]*v+e[9]*w;N[j+2]=e[2]*u+e[6]*v+e[10]*w;
   }
   position.needsUpdate=normal.needsUpdate=true;
   if(flag){
    const k=made.blocks.at(-1);
    flag.matrix.compose(a.copy(k.p).add(foot),k.q,one).multiply(pose.makeTranslation(-k.centre.x-foot.x,-k.centre.y-foot.y,-k.centre.z-foot.z)).multiply(flagAt);flag.matrixWorldNeedsUpdate=true;
   }
   bits.forEach((k,i)=>crumbs.setMatrixAt(i,k.p?pose.compose(a.copy(k.p).add(foot),k.q,one):pose.makeScale(0,0,0)));
   crumbs.instanceMatrix.needsUpdate=true;
  },
  get blocks(){return made.blocks}
 };
}
