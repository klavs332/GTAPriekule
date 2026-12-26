// Taking the meshes of a downloaded car apart, for the recipes that car_model.mjs reads.
import * as T from 'three';
import {MeshoptSimplifier} from 'meshoptimizer';
await MeshoptSimplifier.ready;MeshoptSimplifier.useExperimentalFeatures=true;
/** The triangles that begin at the places in `list` of the index, with only the vertices they use. */
export function pick(g,list){
 const a=g.attributes,x=g.index.array,slot=new Map(),pos=[],nor=[],idx=[];
 for(const t of list)for(let k=0;k<3;k++){
  const v=x[t+k];
  if(!slot.has(v)){slot.set(v,pos.length/3);pos.push(a.position.getX(v),a.position.getY(v),a.position.getZ(v));nor.push(a.normal.getX(v),a.normal.getY(v),a.normal.getZ(v))}
  idx.push(slot.get(v));
 }
 const r=new T.BufferGeometry();
 r.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));r.setAttribute('normal',new T.BufferAttribute(new Float32Array(nor),3));
 r.setAttribute('uv',new T.BufferAttribute(new Float32Array(pos.length/3*2),2));r.setIndex(idx);r.computeBoundingBox();return r;
}
/** Every piece of `g` that hangs together on its own. */
export function loose(g){
 const p=g.attributes.position,x=g.index.array,up=Array.from({length:p.count},(_,i)=>i),seen=new Map(),groups=new Map();
 const root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
 for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(4)).join();if(seen.has(k))up[root(i)]=root(seen.get(k));else seen.set(k,i)}
 for(let i=0;i<x.length;i+=3){up[root(x[i])]=root(x[i+1]);up[root(x[i+1])]=root(x[i+2])}
 for(let i=0;i<x.length;i+=3){const r=root(x[i]);groups.has(r)?groups.get(r).push(i):groups.set(r,[i])}
 return [...groups.values()].map(l=>pick(g,l));
}
/** The same piece on the other side of the plane `mid` across `axis` (0 = x, 1 = y, 2 = z). */
export function mirrored(g,mid,axis=0){
 const m=g.clone(),{position:p,normal:n}=m.attributes,x=m.index.array;
 for(let i=0;i<p.count;i++){p.setComponent(i,axis,2*mid-p.getComponent(i,axis));n.setComponent(i,axis,-n.getComponent(i,axis))}
 for(let i=0;i<x.length;i+=3)[x[i],x[i+1]]=[x[i+1],x[i]];
 m.computeBoundingBox();return m;
}
/** Shares the triangles out: `to(centre,normal)` names the list each belongs to, null drops it. Gives {name: geometry}. */
export function share(g,to){
 const p=g.attributes.position,x=g.index.array,lists={},[a,b,c,n,m]=Array.from({length:5},()=>new T.Vector3());
 for(let i=0;i<x.length;i+=3){
  a.fromBufferAttribute(p,x[i]);b.fromBufferAttribute(p,x[i+1]);c.fromBufferAttribute(p,x[i+2]);
  m.copy(a).add(b).add(c).divideScalar(3);n.copy(b).sub(a).cross(c.sub(a)).normalize();
  const name=to(m,n);if(name!=null)(lists[name]??=[]).push(i);
 }
 return Object.fromEntries(Object.entries(lists).map(([k,l])=>[k,pick(g,l)]));
}
/** Fewer triangles where the source is far denser than the game needs, `error` in metres. First corners that are the same become one.
 * `soft` also joins the sides of hard edges: for small patterns and what is only seen through glass. */
export function thin(g,error=.0003,soft=false){
 const bend=.25;
 const a=g.attributes,seen=new Map(),keep=[],at=new Uint32Array(a.position.count),f=v=>Math.round(v*2e4);
 for(let i=0;i<at.length;i++){
  const k=f(a.position.getX(i))+','+f(a.position.getY(i))+','+f(a.position.getZ(i))+(soft?'':','+Math.round(a.normal.getX(i)*12)+','+Math.round(a.normal.getY(i)*12)+','+Math.round(a.normal.getZ(i)*12));
  let j=seen.get(k);if(j===undefined){j=keep.length;keep.push(i);seen.set(k,j)}at[i]=j;
 }
 const take=b=>Float32Array.from(keep.flatMap(i=>[b.getX(i),b.getY(i),b.getZ(i)])),P=take(a.position),N=take(a.normal),x=Uint32Array.from(g.index.array,i=>at[i]);
 const small=MeshoptSimplifier.simplifyWithAttributes(x,P,3,N,3,[bend,bend,bend],null,0,error/MeshoptSimplifier.getScale(P,3))[0],r=new T.BufferGeometry();
 r.setAttribute('position',new T.BufferAttribute(P,3));r.setAttribute('normal',new T.BufferAttribute(N,3));r.setAttribute('uv',new T.BufferAttribute(new Float32Array(keep.length*2),2));r.setIndex([...small]);
 if(soft)r.computeVertexNormals();return r;
}
/** Pieces of one part and material that the exporter had cut up become one again. */
export function joined(pieces){
 const sets=new Map();for(const p of pieces){const k=p.name+'|'+p.material;sets.has(k)?sets.get(k).push(p):sets.set(k,[p])}
 return [...sets.values()].map(list=>{
  if(list.length===1)return list[0];
  const pos=[],nor=[],idx=[];
  for(const {g} of list){const base=pos.length/3;for(const v of g.attributes.position.array)pos.push(v);for(const v of g.attributes.normal.array)nor.push(v);for(const i of g.index.array)idx.push(base+i)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(nor),3));
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(idx);return {...list[0],g};
 });
}
/** Cuts every edge longer than `edge` metres in half until none is left. */
export function finer(g,edge=.05){
 const pos=[...g.attributes.position.array],nor=[...g.attributes.normal.array];let x=[...g.index.array];
 const long=(a,b)=>Math.hypot(pos[a*3]-pos[b*3],pos[a*3+1]-pos[b*3+1],pos[a*3+2]-pos[b*3+2])>edge;
 for(let more=true;more;){
  more=false;const half=new Map(),next=[];
  const mid=(a,b)=>{
   if(!long(a,b))return -1;
   const k=a<b?a+'_'+b:b+'_'+a;if(half.has(k))return half.get(k);
   const m=pos.length/3,n=[0,1,2].map(i=>nor[a*3+i]+nor[b*3+i]),l=Math.hypot(...n)||1;
   for(let i=0;i<3;i++){pos.push((pos[a*3+i]+pos[b*3+i])/2);nor.push(n[i]/l)}
   half.set(k,m);return m;
  };
  for(let t=0;t<x.length;t+=3){
   let [a,b,c]=[x[t],x[t+1],x[t+2]],[p,q,r]=[mid(a,b),mid(b,c),mid(c,a)];
   const cuts=(p>=0)+(q>=0)+(r>=0);if(!cuts){next.push(a,b,c);continue}
   more=true;
   if(cuts===3){next.push(a,p,r,p,b,q,r,q,c,p,q,r);continue}
   // Turned until the first side is cut and, with two of them, the last is not.
   while(p<0||cuts===2&&r>=0)[a,b,c,p,q,r]=[b,c,a,q,r,p];
   if(cuts===1)next.push(a,p,c,p,b,c);else next.push(a,p,c,p,b,q,p,q,c);
  }
  x=next;
 }
 const r=new T.BufferGeometry();r.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));r.setAttribute('normal',new T.BufferAttribute(new Float32Array(nor),3));
 r.setAttribute('uv',new T.BufferAttribute(new Float32Array(pos.length/3*2),2));r.setIndex(x);return r;
}
/** Evens out the normals of lacquered panels, so that reflections run over them without kinks. Coarse panels are cut finer first.
 * Corners look around them within `reach` metres; whatever is turned by more than `fold` degrees is another surface. */
export function sleek(g,{edge=.05,reach=.03,fold=14,times=2}={}){
 const r=finer(g,edge),p=r.attributes.position.array,n=r.attributes.normal.array,x=r.index.array,area=new Float32Array(p.length/3),limit=Math.cos(fold*Math.PI/180);
 for(let t=0;t<x.length;t+=3){
  const [a,b,c]=[x[t]*3,x[t+1]*3,x[t+2]*3],u=[0,1,2].map(i=>p[b+i]-p[a+i]),v=[0,1,2].map(i=>p[c+i]-p[a+i]);
  const s=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/6;for(const i of [a,b,c])area[i/3]+=s;
 }
 for(let k=0;k<times;k++){
  // Neighbours in the same small cube that face the same way count as one.
  const spots=new Map(),cubes=new Map(),size=reach*2.2,small=reach/3;
  for(let i=0;i<area.length;i++){
   const j=i*3,key=[0,1,2].map(a=>Math.floor(p[j+a]/small)+'.'+Math.round(n[j+a]*6)).join();
   let s=spots.get(key);if(!s)spots.set(key,s=[0,0,0,0,0,0,0]);
   const w=area[i]+1e-9;for(let a=0;a<3;a++){s[a]+=p[j+a]*w;s[a+3]+=n[j+a]*w}s[6]+=w;
  }
  const cube=(a,b,c)=>a*73856093^b*19349663^c*83492791;
  for(const s of spots.values()){
   for(let a=0;a<3;a++)s[a]/=s[6];const l=Math.hypot(s[3],s[4],s[5])||1;s[3]/=l;s[4]/=l;s[5]/=l;
   const key=cube(...[0,1,2].map(a=>Math.floor(s[a]/size)));cubes.has(key)?cubes.get(key).push(s):cubes.set(key,[s]);
  }
  const out=new Float32Array(n.length);
  for(let i=0;i<n.length;i+=3){
   const [X,Y,Z]=[n[i],n[i+1],n[i+2]],[a,b,c]=[0,1,2].map(q=>Math.floor(p[i+q]/size)),done=new Set();let ox=X*1e-7,oy=Y*1e-7,oz=Z*1e-7;
   for(let u=a-1;u<=a+1;u++)for(let v=b-1;v<=b+1;v++)for(let w=c-1;w<=c+1;w++){
    const key=cube(u,v,w);if(done.has(key))continue;done.add(key);
    for(const s of cubes.get(key)||[]){
     const turn=X*s[3]+Y*s[4]+Z*s[5];if(turn<limit)continue;
     const d=((p[i]-s[0])**2+(p[i+1]-s[1])**2+(p[i+2]-s[2])**2)/(2*reach*reach);if(d>4)continue;
     const m=s[6]*Math.exp(-d)*Math.min(1,(turn-limit)/(1-limit)*2);ox+=s[3]*m;oy+=s[4]*m;oz+=s[5]*m;
    }
   }
   const l=Math.hypot(ox,oy,oz);out[i]=ox/l;out[i+1]=oy/l;out[i+2]=oz/l;
  }
  n.set(out);
 }
 return r;
}
