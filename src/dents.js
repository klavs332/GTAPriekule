// Dents in the player's own car. A blow pushes the panels in once, on the processor: the bent copy
// of a mesh takes the place of the untouched one. The shadow is dented too.
import * as T from 'three';
import {scuffPaint} from './scuffs.js';
import {pick} from './device.js';

const SLOTS=8,LEAST=2.5,FULL=21,DEEPEST=.36,EDGE=.14;
// Milliseconds a frame for the bending, vertices between two looks at the clock and seconds between the shapes of a long scrape.
const BUDGET=pick(2,2,5),STEP=1500,SCRAPE=pick(.25,.12,.12);
const clamp=T.MathUtils.clamp,smooth=T.MathUtils.smoothstep;
export const depthOf=speed=>speed<=LEAST?0:DEEPEST*Math.min(1,(speed-LEAST)/(FULL-LEAST))**.8;
/** Folds of sheet metal: 0 in the crease, 1 on the ridge. */
const fold=v=>Math.abs(2*(v-Math.floor(v))-1);

/**
 * Long edges cut in halves until a panel can take the shape of a dent: a flat door card has corners
 * only. Each edge is judged by itself, so neighbouring triangles always agree. `into` gives metres.
 * Works in steps like everything here, the geometry changes in the last one.
 */
function*refine(geometry,into){
 const {position}=geometry.attributes,count=position.count,index=geometry.index,total=index?index.count:count;
 const v=new T.Vector3(),parents=[],halves=new Map(),cuts=[];
 let at=new Float32Array(count*3);
 for(let i=0;i<count;i++){if(i%6000===5999)yield;v.fromBufferAttribute(position,i).applyMatrix4(into).toArray(at,i*3)}
 const long=(a,b)=>(at[a*3]-at[b*3])**2+(at[a*3+1]-at[b*3+1])**2+(at[a*3+2]-at[b*3+2])**2>EDGE*EDGE;
 const half=(a,b)=>{
  if(a>b)[a,b]=[b,a];
  const key=a*4194304+b;let i=halves.get(key);
  if(i===undefined){
   i=count+parents.length/2;parents.push(a,b);halves.set(key,i);
   if(i*3>=at.length){const more=new Float32Array(at.length*2+9);more.set(at);at=more}
   for(let k=0;k<3;k++)at[i*3+k]=(at[a*3+k]+at[b*3+k])/2;
  }
  return i;
 };
 for(let i=0;i+2<total;i+=3){
  if(i%STEP===STEP-3)yield;
  const stack=[index?index.getX(i):i,index?index.getX(i+1):i+1,index?index.getX(i+2):i+2];
  while(stack.length){
   const c=stack.pop(),b=stack.pop(),a=stack.pop(),ab=long(a,b),bc=long(b,c),ca=long(c,a);
   if(!ab&&!bc&&!ca){cuts.push(a,b,c);continue}
   if(ab&&bc&&ca){const x=half(a,b),y=half(b,c),z=half(c,a);stack.push(a,x,z,x,b,y,z,y,c,x,y,z);continue}
   if(ab&&bc){const x=half(a,b),y=half(b,c);stack.push(x,b,y,a,x,y,a,y,c)}
   else if(bc&&ca){const x=half(b,c),y=half(c,a);stack.push(x,c,y,b,x,y,b,y,a)}
   else if(ca&&ab){const x=half(c,a),y=half(a,b);stack.push(x,a,y,c,x,y,c,y,b)}
   else if(ab){const x=half(a,b);stack.push(a,x,c,x,b,c)}
   else if(bc){const x=half(b,c);stack.push(a,b,x,a,x,c)}
   else{const x=half(c,a);stack.push(a,b,x,x,b,c)}
  }
 }
 if(!parents.length)return;
 const made=[];
 for(const [name,from] of Object.entries(geometry.attributes)){
  yield;
  const size=from.itemSize,to=new T.BufferAttribute(new (from.array.constructor)((count+parents.length/2)*size),size,from.normalized);
  if(!from.isInterleavedBufferAttribute)to.array.set(from.array);
  else for(let i=0;i<count;i++)for(let k=0;k<size;k++)to.setComponent(i,k,from.getComponent(i,k));
  for(let i=0,j=count;i<parents.length;i+=2,j++)for(let k=0;k<size;k++)to.setComponent(j,k,(to.getComponent(parents[i],k)+to.getComponent(parents[i+1],k))/2);
  made.push([name,to]);
 }
 geometry.setIndex(new T.BufferAttribute(new Uint32Array(cuts),1));
 for(const [name,to] of made)geometry.setAttribute(name,to);
}

/** `car` comes from makeCar(). Everything on its springs gives way together, so lamps, glass and seats keep their places in it. */
export function bodyDents({chassis,fixed,axles},height=1.45){
 const dents=[],bent=new Map(),queue=new Set(),painted=scuffPaint(chassis);
 // The panels follow the dents as they were when the queue was filled, so that a new blow never tears one in the middle.
 // `job` is the one in work: {item,parts,steps}. It is bent in `work` and only the finished shape gets into the geometry.
 let meshes,clock=9,stale=0,shot=[],job=null,work={};
 const at=new T.Vector3(),n=new T.Vector3(),push=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),c=new T.Vector3();

 /** Every mesh on the springs with its place in the car, whatever it is nested in. */
 function collect(){
  meshes=[];
  const walk=(o,into)=>{
   if(fixed.includes(o)||o.userData.contactShadow)return;
   if(o!==chassis){o.updateMatrix();into=into.clone().multiply(o.matrix)}
   if(o.isMesh&&!o.isInstancedMesh&&o.geometry.attributes.position){
    if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
    meshes.push({mesh:o,into,ball:o.geometry.boundingSphere.clone().applyMatrix4(into)});
   }
   for(const child of o.children)walk(child,into);
  };
  walk(chassis,new T.Matrix4());
  meshes.sort((a,b)=>painted.has(b.mesh.material)-painted.has(a.mesh.material)); // the skin first, it is what is seen
 }
 /**
  * How far the metal at a point of the car has gone. It fades with depth more slowly than the dent
  * is deep, so what lies behind a panel stays behind it. Returns the amount of paint rubbed off.
  */
 function field(list,x,y,z,out,paint=false){
  out.set(0,0,0);
  let wear=0;
  for(const d of list){
   const dx=x-d.x,dz=z-d.z,along=Math.max(0,dx*d.nx+dz*d.nz)/d.reach,across=dx*-d.nz+dz*d.nx;
   if(along>=1)continue;
   if(paint){
    // As the car slides on, the obstacle draws a streak back from the first point of contact.
    const side=across-clamp(across,d.start,d.end);
    const rub=1-2*along*along-(side/(d.wide*.8))**2-((y-d.level)/.33)**2;
    if(rub>0)wear=Math.max(wear,d.wear*rub);
   }
   const q=along*along+(across/d.wide)**2;
   if(q>=1||!d.depth)continue;
   const s=across+d.seed,ridge=fold(s*2.6+y*1.1),small=fold(y*3.1-s*1.7);
   // The wheels hold the arches out, and the roof is out of reach.
   const hub=Math.min(Math.hypot(y-.32,z-axles[0]),Math.hypot(y-.32,z-axles[1]));
   const f=(1-q)**2*(1-smooth(y,.51*height,.91*height))*(.3+.7*smooth(hub,.3,.8));
   if(f<.002)continue;
   const more=d.depth*f*(.69+.19*ridge+.12*small)*1.1-(out.x*d.nx+out.z*d.nz); // two blows in one place go only as deep as the deeper
   if(more<=0)continue;
   out.x+=more*d.nx;out.z+=more*d.nz;out.y+=more*.14*(ridge-.45);
   // The edge of the bonnet or boot is driven back. The sheet just behind it buckles upwards.
   const buckle=1-smooth(Math.abs(along-.34+across*.16+.06*(ridge-.5)),0,.23);
   out.y+=more*d.nz*d.nz*buckle*smooth(y,.34*height,.53*height)*smooth(d.depth,.07,.29)*.46;
  }
  return wear;
 }
 function near({ball:{center,radius},mesh}){
  return dents.some(d=>{
   const x=center.x-d.x,z=center.z-d.z;
   if(x*d.nx+z*d.nz>radius+d.reach)return false;
   const side=z*d.nx-x*d.nz,paint=painted.has(mesh.material);
   return side>(paint?d.start:0)-radius-d.wide&&side<(paint?d.end:0)+radius+d.wide;
  });
 }
 const floats=(from,size)=>{
  if(from.array instanceof Float32Array&&!from.isInterleavedBufferAttribute)return from.array;
  const out=new Float32Array(from.count*size);
  for(let i=0;i<from.count;i++)for(let k=0;k<size;k++)out[i*size+k]=from.getComponent(i,k);
  return out;
 };
 /** A list of the size of `rest`, for this mesh only until the next one. */
 const room=(name,rest)=>{if(!(work[name]?.length>=rest.length))work[name]=new Float32Array(rest.length);work[name].set(rest);return work[name]};
 function*bend({item,parts}){
  const {mesh,into}=item,list=shot;
  let copy=bent.get(mesh);
  if(!copy){
   const whole=mesh.geometry,geometry=new T.BufferGeometry(),rest={};
   geometry.name=whole.name;geometry.index=whole.index;Object.assign(geometry.attributes,whole.attributes);
   geometry.groups=whole.groups;Object.assign(geometry.drawRange,whole.drawRange);geometry.userData=whole.userData;
   geometry.boundingSphere=whole.boundingSphere;geometry.boundingBox=whole.boundingBox;
   if(!whole.groups.length&&whole.drawRange.count===Infinity){yield*refine(geometry,into);yield}
   if(painted.has(mesh.material))geometry.setAttribute('scuff',new T.Uint8BufferAttribute(geometry.attributes.position.count,1,true));
   for(const [name,size] of [['position',3],['normal',3],['cavity',1]])if(geometry.attributes[name]){
    rest[name]=floats(geometry.attributes[name],size);
    geometry.setAttribute(name,new T.BufferAttribute(rest[name].slice(),size));
   }
   bent.set(mesh,copy={whole,geometry,rest});yield;
  }
  const {geometry,rest}=copy,e=into.elements,back=into.clone().invert().elements,{scuff}=geometry.attributes,size=rest.position.length;
  const p=room('position',rest.position),q=rest.normal&&room('normal',rest.normal),dark=rest.cavity&&room('cavity',rest.cavity),rubbed=scuff&&new scuff.array.constructor(scuff.count);
  let changed=false;
  const some=(from,to)=>{for(let i=from;i<to;i+=3){
   const X=p[i],Y=p[i+1],Z=p[i+2];
   at.set(e[0]*X+e[4]*Y+e[8]*Z+e[12],e[1]*X+e[5]*Y+e[9]*Z+e[13],e[2]*X+e[6]*Y+e[10]*Z+e[14]);
   const wear=field(list,at.x,at.y,at.z,push,!!scuff);
   if(scuff){rubbed[i/3]=Math.round(wear*255);if(wear>.01)changed=true}
   if(!push.lengthSq())continue;
   changed=true;
   if(q){
    // The surface through three neighbouring points, before and after.
    const l=q[i],m=q[i+1],o=q[i+2];
    n.set(back[0]*l+back[1]*m+back[2]*o,back[4]*l+back[5]*m+back[6]*o,back[8]*l+back[9]*m+back[10]*o).normalize();
    u.set(Math.abs(n.y)<.8?0:1,Math.abs(n.y)<.8?1:0,0).cross(n).normalize();v.crossVectors(n,u);
    const h=.012;
    field(list,at.x+u.x*h,at.y+u.y*h,at.z+u.z*h,a);field(list,at.x+v.x*h,at.y+v.y*h,at.z+v.z*h,b);
    a.sub(push).addScaledVector(u,h);b.sub(push).addScaledVector(v,h);c.crossVectors(a,b).normalize();
    n.set(e[0]*c.x+e[1]*c.y+e[2]*c.z,e[4]*c.x+e[5]*c.y+e[6]*c.z,e[8]*c.x+e[9]*c.y+e[10]*c.z).normalize();
    q[i]=n.x;q[i+1]=n.y;q[i+2]=n.z;
   }
   if(dark){const k=i/3;dark[k]=Math.min(1,dark[k]+push.length()*1.3)}
   p[i]=X+back[0]*push.x+back[4]*push.y+back[8]*push.z;
   p[i+1]=Y+back[1]*push.x+back[5]*push.y+back[9]*push.z;
   p[i+2]=Z+back[2]*push.x+back[6]*push.y+back[10]*push.z;
  }};
  for(let i=0;i<size;i+=STEP*3){if(i)yield;some(i,Math.min(size,i+STEP*3))}
  for(const name in rest){const a=geometry.attributes[name];a.array.set(work[name].subarray(0,rest[name].length));a.needsUpdate=true}
  if(scuff){scuff.array.set(rubbed);scuff.needsUpdate=true}
  const show=()=>{mesh.geometry=changed||copy.cut?geometry:copy.whole};show();
  // A bumper can span several panels and share a mesh with the opposite end of the car.
  if(parts)for(const part of parts){yield;if(yield*part.take(item,geometry,rest))copy.cut=true;show()}
 }
 function shape(d,depth,trail){
  // Keep both ends when the driver backs out along the same wall.
  stale+=depth-d.depth+.1*Math.abs(trail-clamp(trail,d.start,d.end));
  d.start=Math.min(d.start,trail);d.end=Math.max(d.end,trail);
  d.depth=depth;d.reach=.64+1.15*depth;d.wide=.42+1.65*depth;
  d.wear=Math.min(1,.22+2.7*depth+Math.max(-d.start,d.end)*.52);
 }
 function add({x,z,nx,nz,speed,slide=0}){
  const depth=depthOf(speed),size=Math.hypot(nx,nz);
  const trail=-clamp(slide*.065,-1.2,1.2)*smooth(speed,1.5,4);
  if(!(depth>0||Math.abs(trail)>.18)||!(size>0)||!Number.isFinite(x+z+nx+nz+speed+slide))return;
  nx/=size;nz/=size;
  const gap=d=>Math.hypot(d.x-x,d.z-z)+.5*(1-d.nx*nx-d.nz*nz);
  const old=dents.reduce((best,d)=>!best||gap(d)<gap(best)?d:best,null);
  if(old&&gap(old)<.42){
   // Contact lasts several frames. Only a new blow deepens the dent, scraping on does not.
   const fresh=old.age>.35;old.age=0;
   const deep=Math.max(old.depth,depth,fresh?Math.min(DEEPEST,Math.max(old.depth,depth)+.4*Math.min(old.depth,depth)):0);
   if(depth>old.depth)Object.assign(old,{x,z,nx,nz});
   shape(old,deep,trail);
   return;
  }
  if(dents.length===SLOTS){
   const least=dents.reduce((m,d)=>d.depth<m.depth?d:m);
   if(least.depth>=depth)return;
   dents.splice(dents.indexOf(least),1);
  }
  const d={x,z,nx,nz,depth:0,start:0,end:0,age:0,seed:(x*7.3+z*3.1)%1+2};
  d.level=Math.min(.76,height*.41)+.13*(fold(d.seed)-.5);
  shape(d,depth,trail);dents.push(d);
 }
 return {
  /** Takes the blows of this frame: {x,z,nx,nz,speed,slide}, metres and m/s in the space of the car. */
  hit(dt,blows,parts){
   if(!blows?.length&&!dents.length&&!parts?.length)return;
   clock+=dt;for(const d of dents)d.age+=dt;
   if(blows?.length)for(const blow of blows.splice(0))add(blow);
   if(parts?.length||stale>=.004&&clock>=SCRAPE){ // a long scrape reshapes the panels a few times a second
    stale=clock=0;shot=dents.map(d=>({...d}));
    if(!meshes)collect();
    for(const item of meshes){
     if(parts)for(const part of parts)if(part.near(item.ball))(item.parts??=[]).push(part);
     if(item.parts||bent.has(item.mesh)||near(item))queue.add(item);
    }
   }
   // The panels follow within some frames of the crash, so that the picture does not stop. One in work is finished even if it waits
   // again already: during a long scrape it would never get to the end otherwise.
   const from=performance.now();
   while(job||queue.size){
    if(!job){const [item]=queue;queue.delete(item);job={item,parts:item.parts};item.parts=null;job.steps=bend(job)}
    if(job.steps.next().done){job=null;if(!queue.size)work={}}
    if(performance.now()-from>BUDGET)break;
   }
   if(job?.parts)return true;
   for(const item of queue)if(item.parts)return true;
   return false;
  },
  repair(){
   job=null;for(const item of queue)item.parts=null;
   for(const [mesh,copy] of bent){
    mesh.geometry=copy.whole;
    if(copy.cut){copy.geometry.dispose();bent.delete(mesh)}
   }
   dents.length=0;queue.clear();stale=0;clock=9;
  },
  /** Along with the car itself, whose geometry shares the untouched buffers. */
  dispose(){this.repair();for(const {geometry} of bent.values())geometry.dispose();bent.clear()}
 };
}
