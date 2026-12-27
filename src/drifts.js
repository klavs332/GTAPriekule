import * as T from 'three';
import {iceLoop,iceWidth} from './gramzda-ice.js';
import {H} from './height.js';
import {blocked,surface,town} from './town.js';
import {winter} from './season.js';
import {pick,light,medium} from './device.js';
// Snow that has gathered: soft drifts along house walls and fences, and the banks that the plough leaves on both
// sides of a street. The snow is loose, gives way under a car and stays pressed down. What the car moves slows it, see wade() in contact.js.
// A square of the town gets its snow when the car first comes near.
const CELL=120,key=(i,j)=>i*4096+j;
const noise=(x,z)=>.5+.25*Math.sin(x*.71+Math.sin(z*.37)*2)+.25*Math.sin(z*.83+Math.sin(x*.29)*2.3);
const cells=new Map();
const cellAt=(x,z)=>{const k=key(Math.floor(x/CELL)+2000,Math.floor(z/CELL)+2000);let c=cells.get(k);if(!c)cells.set(k,c={runs:[],banks:[],paths:[]});return c};
/** Cuts a line into short pieces and hands each to the square it lies in. `side` 1 or -1 is where the snow lies, seen along the line. */
function run(kind,p,side,offset){
 for(let i=1;i<p.length;i++){
  const [a,b]=p[i-1],[c,d]=p[i],len=Math.hypot(c-a,d-b);if(len<.8)continue;
  const n=Math.max(1,Math.ceil(len/24));
  for(let k=0;k<n;k++){
   const x=a+(c-a)*k/n,z=b+(d-b)*k/n,X=a+(c-a)*(k+1)/n,Z=b+(d-b)*(k+1)/n;
   cellAt((x+X)/2,(z+Z)/2).runs.push([kind,x,z,X,Z,side,offset]);
  }
 }
}
/** Whether a way without a name leads somewhere and is not a drive or a row of a car park. */
const far=p=>p.reduce((s,[x,z],i)=>i?s+Math.hypot(x-p[i-1][0],z-p[i-1][1]):0,0)>80;
function sort(){
 for(const b of town.buildings){
  const p=b.p,area=p.reduce((s,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return s+x*v-u*z},0);
  if(b.canopy)continue;
  const ring=p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1]?p:[...p,p[0]];
  run('wall',ring,area>0?-1:1,.02);
 }
 for(const p of town.fences.concat(town.streetYards.fences.map(([,p])=>p))){run('fence',p,1,0);run('fence',p,-1,0)}
 // The plough left high, crushable banks around the loop, with an entrance on the south shore.
 function bothSides(r){
  for(const s of [-1,1]){
   const b=bank(r,s);if(!b)continue;
   for(let i=0;i<b.last;i+=PIECE){const to=Math.min(b.last,i+PIECE),[x,z]=b.spot(i+to>>1);cellAt(x,z).banks.push([b,i,to])}
  }
 }
 bothSides({p:iceLoop,w:iceWidth,ice:true});
 for(const r of town.roads)if(r.w>=3.4&&!r.circle&&!r.bridge&&r.k!=='raceway'&&r.k!=='airfield'&&(r.name||r.k!=='service'||far(r.p)))bothSides(r);
 for(const {p,w} of town.frontPaths)for(const [x,z] of p)cellAt(x,z).paths.push([x,z,w/2+.7]);
}
const smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
const STEP=pick(2.4,2,1.3,.85),COLS=pick(5,6,8,10),PIECE=Math.round(24/STEP);
const REACH=4.6,PROBE=.3,LEAST=.9; // how far from the street a bank may begin, how closely the ground is asked, the narrowest bank
// The plough throws the snow up steeply at the street and lets it run out softly behind.
const hump=Array.from({length:COLS},(_,k)=>Math.sin(Math.PI*(k/(COLS-1))**.8)**1.35);
/** The bank along one side of a street. Its rows are worked out when somebody comes near and only depend on their place, so pieces join without a seam. */
function bank(r,side){
 const p=r.p,along=[0];for(let i=1;i<p.length;i++)along.push(along[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
 const all=along.at(-1),last=Math.floor(all/STEP),fits=new Map(),rows=new Map(),breaks=new Map();if(last<3)return null;
 const at=d=>{d=Math.min(all,Math.max(0,d));let i=1;while(i<p.length-1&&along[i]<d)i++;const t=(d-along[i-1])/(along[i]-along[i-1]||1);return [p[i-1][0]+(p[i][0]-p[i-1][0])*t,p[i-1][1]+(p[i][1]-p[i-1][1])*t]};
 const spot=i=>at(i*all/last);
 /** Middle of the street and the way to the side, turned gradually through a bend. */
 function frame(i){const [x,z]=spot(i),d=i*all/last,[a,b]=at(d-2.5),[u,v]=at(d+2.5),l=Math.hypot(u-a,v-b)||1;return [x,z,-(v-b)/l*side,(u-a)/l*side]}
 /** Where loose ground begins, also behind a pavement, and how much of it there is: [from, width] or null. Drives and paths stay clear. */
 function fit(i){
  if(i<0||i>last)return null;
  if(r.ice)return side<0&&Math.min(i,last-i)*STEP<7?null:[r.w/2,3.8];
  let f=fits.get(i);if(f!==undefined)return f;
  const [x,z,sx,sz]=frame(i),from=r.w/2+.3,paths=cellAt(x,z).paths;let start=-1,room=0;f=null;
  for(let d=0;d<REACH+3&&room<3.2;d+=PROBE){
   const u=x+sx*(from+d),v=z+sz*(from+d);
   if(surface({x:u,z:v}).type===2&&!blocked(u,v,.05,false,false,true,false)&&!paths.some(([a,b,c])=>(a-u)**2+(b-v)**2<c*c)){if(start<0){if(d>REACH)break;start=d}room=d-start}
   else if(room>=LEAST)break;
   else{start=-1;room=0}
  }
  if(room>=LEAST)f=[from+start,room];
  fits.set(i,f);return f;
 }
 /** Whether the bank ends between a row and the next: a gap, a jump to the other side of a pavement, or the inside of a tight bend, where it would fold. */
 function broken(i){
  let b=breaks.get(i);if(b!==undefined)return b;
  const f=fit(i),g=fit(i+1);b=!f||!g||Math.abs(f[0]-g[0])>.7;
  if(!b){const [x,z,a,c]=frame(i),[u,v,d,e]=frame(i+1),l=f[0]+3.1,m=g[0]+3.1;b=(u+d*m-x-a*l)*(u-x)+(v+e*m-z-c*l)*(v-z)<.25*((u-x)**2+(v-z)**2)}
  breaks.set(i,b);return b;
 }
 /** Points across the bank: x, height of the ground, z, height of the snow. null where there is none. */
 function row(i){
  let q=rows.get(i);if(q!==undefined)return q;
  q=null;const f=fit(i);
  if(f){
   // It runs out softly before a gap instead of ending like a cut loaf.
   let gap=9,room=f[1];
   for(const s of [-1,1])for(let k=0;k*STEP<3.4;k++){
    if(broken(s>0?i+k:i-k-1)){gap=Math.min(gap,k*STEP);break}
    room=Math.min(room,fit(i+(k+1)*s)[1]+(k+1)*STEP*.5);
   }
   const [x,z,sx,sz]=frame(i),X=x+sx*f[0],Z=z+sz*f[0],much=noise(X*.33,Z*.33),wide=Math.min(room,2+1.1*much),high=(r.ice?.85+.48*much:Math.min(.50+.46*much,wide*.38))*(.05+.95*smooth(0,3.4,gap));
   q=[];
   for(let k=0;k<COLS;k++){
    const t=k/(COLS-1),wave=(noise(X*1.3+k*.9,Z*1.3)-.5)*.14,u=X+sx*(wide*t+(k?wave:0)),v=Z+sz*(wide*t+(k?wave:0)),edge=!k||k===COLS-1||!gap;
    q.push(u,H(u,v),v,edge?-.05:high*hump[k]*(.80+.42*noise(u*2.6+9,v*2.6)));
   }
  }
  rows.set(i,q);return q;
 }
 return {last,side,spot,row,ice:r.ice,joined:i=>!broken(i)};
}
// Across a drift: [distance from the wall, height], as shares of its width and height.
const against=[[0,1],[.22,.90],[.55,.40],[.82,.10],[1,-.06]];
const normal=(out,o,ax,ay,az,bx,by,bz)=>{let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const l=(Math.hypot(x,y,z)||1)*(y<0?-1:1);out[o]=x/l;out[o+1]=y/l;out[o+2]=z/l};
/** Makes the snow of a square little by little: whoever calls it can stop after every piece and go on in the next frame. */
function* build(cell){
 const pos=[],nor=[],index=[],pieces=[],step=pick(6,4,2.4,1.5),n3=[0,0,0];
 for(const [b,from,to] of cell.banks){
  const first=pos.length/3,ground=[];let box=[1e9,1e9,-1e9,-1e9],before=-1;
  for(let i=from;i<=to;i++){
   const q=b.row(i);if(!q){before=-1;continue}
   const p=i>0&&b.joined(i-1)?b.row(i-1):q,n=i<b.last&&b.joined(i)?b.row(i+1):q,here=pos.length/3;
   for(let k=0;k<COLS;k++){
    const o=k*4,l=Math.max(0,k-1)*4,r=Math.min(COLS-1,k+1)*4;
    pos.push(q[o],q[o+1]+q[o+3],q[o+2]);ground.push(q[o+1]);
    if(n===p)n3[0]=n3[2]=0,n3[1]=1;
    else normal(n3,0,n[o]-p[o],n[o+1]+n[o+3]-p[o+1]-p[o+3],n[o+2]-p[o+2],q[r]-q[l],q[r+1]+q[r+3]-q[l+1]-q[l+3],q[r+2]-q[l+2]);
    nor.push(...n3);
    box=[Math.min(box[0],q[o]),Math.min(box[1],q[o+2]),Math.max(box[2],q[o]),Math.max(box[3],q[o+2])];
   }
   if(before>=0&&b.joined(i-1))for(let k=0;k<COLS-1;k++){
    const p=before+k,q=here+k;
    if(b.side>0)index.push(p,p+1,q,q,p+1,q+1);else index.push(p,q,p+1,q,q+1,p+1);
   }
   before=here;
  }
  if(ground.length)pieces.push({first,ground:new Float32Array(ground),box,ice:b.ice});
  yield;
 }
 for(const [kind,x,z,X,Z,side,offset] of cell.runs){
  const len=Math.hypot(X-x,Z-z),dx=(X-x)/len,dz=(Z-z)/len,sx=-dz*side,sz=dx*side,n=Math.max(1,Math.round(len/step)),start=pos.length/3,ground=[];let box=[1e9,1e9,-1e9,-1e9];
  const lies=i=>{
   const a=x+dx*len*i/n+sx*offset,b=z+dz*len*i/n+sz*offset,much=noise(a*1.1,b*1.1),wide=kind==='fence'?.65+.7*much:.75+.95*much,mx=a+sx*wide*.6,mz=b+sz*wide*.6;
   // Doors, drives and paved yards are kept clear.
   const clear=surface({x:mx,z:mz}).type!==2||cell.paths.some(([u,v,r])=>(u-mx)**2+(v-mz)**2<r*r);
   return [a,b,wide,clear?0:kind==='fence'?.10+.26*much:.12+.34*much];
  },spots=Array.from({length:n+1},(_,i)=>lies(i));
  let before=null;
  for(let i=0;i<=n;i++){
   const [a,b,wide]=spots[i];let high=spots[i][3];
   if(!high){before=null;continue}
   if(spots[i-1]?.[3]===0||spots[i+1]?.[3]===0)high*=.25; // it runs out before a gap
   const first=pos.length/3;
   against.forEach(([t,h],k)=>{
    const px=a+sx*wide*t,pz=b+sz*wide*t,low=H(px,pz);pos.push(px,low+high*h+(k===against.length-1?-.02:0),pz);ground.push(low);
    box=[Math.min(box[0],px),Math.min(box[1],pz),Math.max(box[2],px),Math.max(box[3],pz)];
    const [u,v]=against[Math.max(0,k-1)],[U,V]=against[Math.min(against.length-1,k+1)],slope=(V-v)*high/Math.max(.05,(U-u)*wide)*.8,l=Math.hypot(1,slope);
    nor.push(-sx*slope/l,1/l,-sz*slope/l);
   });
   if(before!==null)for(let k=0;k<against.length-1;k++){
    const p=before+k,q=first+k;
    if(side>0)index.push(p,p+1,q,q,p+1,q+1);else index.push(p,q,p+1,q,q+1,p+1);
   }
   before=first;
  }
  if(ground.length)pieces.push({first:start,ground:new Float32Array(ground),box});
  yield;
 }
 if(!index.length)return null;
 const geo=new T.BufferGeometry();
 // Dynamic: a car presses it down.
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3).setUsage(T.DynamicDrawUsage));geo.setIndex(index);geo.computeBoundingSphere();
 if(!light&&!medium){
  const floor=new Float32Array(pos.length/3);
  for(const part of pieces)floor.set(part.ground,part.first);
  geo.setAttribute('bankFloor',new T.BufferAttribute(floor,1));
 }
 // The ground each point stands for, so that the same bank weighs the same with a coarse and with a fine mesh.
 const area=cell.area=new Float32Array(pos.length/3);
 for(let i=0;i<index.length;i+=3){
  const [a,b,c]=[index[i]*3,index[i+1]*3,index[i+2]*3],third=Math.abs((pos[b]-pos[a])*(pos[c+2]-pos[a+2])-(pos[c]-pos[a])*(pos[b+2]-pos[a+2]))/6;
  area[a/3]+=third;area[b/3]+=third;area[c/3]+=third;
 }
 cell.pieces=pieces;cell.fresh=Float32Array.from({length:pos.length/3},(_,i)=>pos[i*3+1]);
 return geo;
}
const LEFT=.05,HALF=.86,SOFT=.6; // what stays under a car, half its width, and how far the snow slumps beside it
/** What a car has just pressed down: metres all points sank, cubic metres of snow, their mean distance to the right of its middle and
 *  ahead of it, and how much of the snow lay under the tail. */
const moved={sunk:0,volume:0,side:0,along:0,rear:0,rearIce:0,inX:0,inZ:0};
/** Presses the snow of a square down under a car and adds it to `moved`, `side` still times the volume. */
function press(cell,x,z,f,g,half){
 const P=cell.mesh.geometry.attributes.position,N=cell.mesh.geometry.attributes.normal,p=P.array,m=N.array,far=half+SOFT;
 for(const {first,ground,box,ice} of cell.pieces){
  if(x<box[0]-far||z<box[1]-far||x>box[2]+far||z>box[3]+far)continue;
  let lo=1e9,hi=-1;
  for(let i=0;i<ground.length;i++){
   const v=first+i,o=v*3,dx=p[o]-x,dz=p[o+2]-z,l=Math.abs(dx*f+dz*g)-half,s=Math.abs(dx*g-dz*f)-HALF;if(l>SOFT||s>SOFT)continue;
   // The edge breaks off in uneven lumps instead of a clean cut.
   const floor=ground[i]+LEFT,tall=cell.fresh[v]-floor;if(tall<=0)continue;
   const w=smooth(0,SOFT*(.45+.75*noise(p[o]*4.1,p[o+2]*4.1)),Math.hypot(Math.max(0,l),Math.max(0,s))),y=floor+tall*w;
   if(y>p[o+1]-.004)continue;
   const sank=p[o+1]-y,much=sank*cell.area[v];moved.sunk+=sank;moved.volume+=much;moved.side+=much*(dz*f-dx*g);moved.along+=much*(dx*f+dz*g);p[o+1]=y;
   const tail=dx*f+dz*g< -half*.45;if(tail)moved.rear+=much;
   if(ice&&tail){
    // Each row starts at the track and ends outside it. Weight its inward normal by fresh snow.
    const a=o-3*(i%COLS),b=a+3*(COLS-1),nx=p[a]-p[b],nz=p[a+2]-p[b+2],weight=much/Math.hypot(nx,nz);
    moved.rearIce+=much;moved.inX+=nx*weight;moved.inZ+=nz*weight;
   }
   // Trodden snow is nearly level, the slope beside it leans towards the car.
   const lean=Math.min(.7,tall)*4*w*(1-w)*(s>l?Math.sign(dx*g-dz*f):0),k=1/Math.hypot(1,lean);m[o]=-g*lean*k;m[o+1]=k;m[o+2]=f*lean*k;
   lo=Math.min(lo,o);hi=Math.max(hi,o);
  }
  if(hi>=0)for(const a of [P,N]){a.addUpdateRange(lo,hi-lo+3);a.needsUpdate=true}
 }
}
// Loose ridges left by the plough. Their shape is tied to metres in the
// town so the same row in two neighbouring cells joins without a seam.
// The powder disappears as the wheels press the bank flat. The volume
// that resists the car still comes from the original mesh in press().
function windblown(shader){
 shader.vertexShader='attribute float bankFloor;varying float bankDepth;\n'+shader.vertexShader
  .replace('#include <begin_vertex>',`#include <begin_vertex>
   bankDepth=position.y-bankFloor;
   vec2 p=position.xz;
   float tuft=sin(.86*p.x+1.52*p.y+sin(p.y*.59)*2.1)*cos(p.y*1.12-.43*p.x);
   float ridge=sin(2.83*p.x-1.36*p.y+tuft*1.7);
   transformed.y+=smoothstep(.06,.48,bankDepth)*(.125*tuft+.072*ridge);
  `);
 shader.fragmentShader='varying float bankDepth;\n'+shader.fragmentShader
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   // Clumps on the cut face. Cold light in the gaps, soft sun on the lip.
   vec3 driftAt=cameraPosition-vViewPosition*mat3(viewMatrix);
   vec2 cut=driftAt.xz+driftAt.y*vec2(.31,.67);
   float grains=frostNoise(cut*12.5);
   float crust=frostNoise(cut*3.2+grains*.42);
   float dent=(crust-.5)*.064+(grains-.5)*.013;
   vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
   vec3 a=cross(dy,normal),b=cross(normal,dx);
   float det=dot(dx,a),closeUp=1.-smoothstep(12.,38.,length(vViewPosition));
   vec3 slope=(dFdx(dent)*a+dFdy(dent)*b)*sign(det)/max(1e-7,abs(det));
   normal=normalize(normal-clamp(slope,vec3(-.6),vec3(.6))*closeUp);
   float fresh=smoothstep(.04,.44,bankDepth+dent);
   diffuseColor.rgb*=mix(vec3(.66,.73,.81),vec3(1.),fresh)*(1.+dent*4.5*closeUp);
  `)
  .replace('#include <aomap_fragment>',`#include <aomap_fragment>
   #if NUM_DIR_LIGHTS > 0
    float toward=max(0.,-dot(directionalLights[0].direction,geometryViewDir));
    reflectedLight.directDiffuse*=1.+vec3(.46,.29,.12)*fresh*toward*toward;
   #endif
  `);
}
/** Returns what world.js calls with the place of the car. */
export function drifts(scene){
 if(!winter)return Object.assign(()=>{},{press:()=>moved});
 sort();
 const material=new T.MeshLambertMaterial({color:0xdfe6ee}),reach=pick(70,90,130,210),shown=new Set();
 if(!light&&!medium)material.onBeforeCompile=windblown;
 let I=null,J=null,waiting=[];
 /** Goes on with a square until `until` on the clock. Returns whether it is finished. */
 function make(cell,until=Infinity){
  cell.job||=build(cell);let r;
  do r=cell.job.next();while(!r.done&&performance.now()<until);
  if(!r.done)return false;
  cell.job=null;cell.mesh=r.value?new T.Mesh(r.value,material):null;
  if(cell.mesh){
   const {position,normal}=r.value.attributes;cell.mesh.onAfterRender=()=>{position.clearUpdateRanges();normal.clearUpdateRanges()};
   cell.mesh.receiveShadow=true;cell.mesh.name='Priekule · sniega kupenas';cell.mesh.matrixAutoUpdate=false;shown.add(cell.mesh);scene.add(cell.mesh);
  }
  return true;
 }
 function update(x,z){
  // While driving a little in every frame, the nearest first; everything at once only at the start or after a jump.
  if(waiting.length&&make(waiting.at(-1),performance.now()+1.5))waiting.pop();
  const i=Math.floor(x/30),j=Math.floor(z/30);if(i===I&&j===J)return;
  const jumped=I===null||Math.abs(I-i)+Math.abs(J-j)>3;I=i;J=j;
  const seen=new Set(),n=Math.ceil(reach/CELL),a=Math.floor(x/CELL),b=Math.floor(z/CELL);waiting=[];
  for(let u=a-n;u<=a+n;u++)for(let v=b-n;v<=b+n;v++){
   if(Math.hypot((u+.5)*CELL-x,(v+.5)*CELL-z)>reach+CELL*.7)continue;
   const cell=cells.get(key(u+2000,v+2000));if(!cell)continue;
   if(cell.mesh===undefined){if(jumped)make(cell);else{cell.away=Math.hypot((u+.5)*CELL-x,(v+.5)*CELL-z);waiting.push(cell)}}
   if(cell.mesh){cell.mesh.visible=true;seen.add(cell.mesh);shown.add(cell.mesh)}
  }
  waiting.sort((a,b)=>b.away-a.away);
  for(const m of shown)if(!seen.has(m)){m.visible=false;shown.delete(m)}
 }
 /** The snow gives way to a car at `c`, so long from its middle to both ends. Returns `moved`, for the powder that flies up and for what it costs the car. Read at once. */
 update.press=(c,{front,rear})=>{
  const f=Math.sin(c.dir),g=-Math.cos(c.dir),half=(front+rear)/2,r=half+SOFT+3;moved.sunk=moved.volume=moved.side=moved.along=moved.rear=moved.rearIce=moved.inX=moved.inZ=0;
  for(let u=Math.floor((c.x-r)/CELL-.2);u<=Math.floor((c.x+r)/CELL+.2);u++)for(let v=Math.floor((c.z-r)/CELL-.2);v<=Math.floor((c.z+r)/CELL+.2);v++){
   const cell=cells.get(key(u+2000,v+2000));if(cell?.mesh)press(cell,c.x,c.z,f,g,half);
  }
  if(moved.volume){moved.side/=moved.volume;moved.along/=moved.volume}
  return moved;
 };
 return update;
}
