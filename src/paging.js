// Only the part of the town around the car is kept in memory. The shapes of the rest wait outside the page, in blobs of the browser, and
// come back long before the haze lets them be seen: no loading screen, and a new village costs the others nothing.
// The meshes themselves stay in the scene, so whoever hides and shows them does not have to know. While its shape is away a mesh is on
// no layer, and neither a camera, a shadow nor a ray finds it.
import {light,touch} from './device.js';

const SOURCES=/^src\/(?:buildings|landmarks|props|verges|flats|centre-blocks|shops|yards|liepajas-yards|ground)\.js$/;
/** Metres past the end of the haze: from there a shape is fetched, and somewhat farther it is let go. `SMALL` bytes are not worth the way. */
// On a phone, start a little under three seconds ahead at 200 km/h. Keep a wider margin for tall silhouettes.
export const FETCH=touch?160:360,LEAVE=touch?260:560,SMALL=6000;
const MOVED=16,AT_ONCE=6,LET_GO=24; // no more than so many go in one frame
const store=a=>a.isInterleavedBufferAttribute?a.data:a;
/** Everything of a shape that has numbers, each once. */
const parts=g=>[...new Set([...Object.values(g.attributes),...g.index?[g.index]:[]].map(store))];

/** `late()`: what he ought to have seen has just come back, after a jump. The shadows were drawn without it. `turn()`: a shape has gone or come. */
export function paging(scene,{haze=()=>scene.fog.far,save=bytes=>new Blob(bytes),load=blob=>blob.arrayBuffer(),spare=light||touch,late=()=>{},turn=()=>{}}={}){
 const list=[],known=new Map(),owner=new Map();let X=Infinity,Z=Infinity,busy=0,behind=false,more=false,on=false,missed=false,lost=Infinity; // missed: something came back only when he ought to have seen it; lost: metres to the nearest that was away at the last look
 function add(top){
  if(!SOURCES.test(top.userData.source)||top.name==='Pils tornītis')return; // the tower keeps its shape to fall apart
  const ground=/ground\.js$/.test(top.userData.source);
  const tall=touch&&/^src\/(?:landmarks|buildings|flats|shops)\.js$/.test(top.userData.source);
  top.traverse(o=>{
   const g=o.geometry;
   // The tiles of the ground come and go by themselves, see ground.js.
   if(!g||!o.isMesh||o.isInstancedMesh||g.isInstancedBufferGeometry||ground&&(!o.name.startsWith('Priekule · ')||o.userData.high!==undefined))return;
   if(known.has(g)){const p=known.get(g);if(p)p.shared=true;return}
   known.set(g,null);
   const own=parts(g);if(own.some(a=>!a.array?.length)||own.reduce((n,a)=>n+a.array.byteLength,0)<SMALL)return;
   if(!g.boundingSphere)g.computeBoundingSphere();o.updateWorldMatrix(true,false);
   const ball=g.boundingSphere.clone().applyMatrix4(o.matrixWorld);
   // hazeEnd() lets tall buildings show beyond the fog. Only extend their margin, never the fog itself.
   let extra=0;
   if(tall){
    if(!g.boundingBox)g.computeBoundingBox();
    const box=g.boundingBox.clone().applyMatrix4(o.matrixWorld);
    extra=Math.max(0,Math.min(200,(box.max.y-box.min.y)*10+12-FETCH));
   }
   const p={o,g,parts:own,versions:own.map(a=>a.version),x:ball.center.x,z:ball.center.z,r:ball.radius+extra,mask:o.layers.mask,blob:null,away:false,coming:false,shared:false};
   for(const a of own){const other=owner.get(a);if(other)other.shared=p.shared=true;else owner.set(a,p)}
   known.set(g,p);list.push(p);
  });
 }
 for(const top of scene.children)add(top);
 for(let i=list.length;i--;)if(list[i].shared)list.splice(i,1);
 // A phone forgets the colours of a shape once they are on the graphics card, see slimTown(): before the first of them goes all are saved.
 if(spare)for(const p of list)for(const a of p.parts){const forget=a.onUploadCallback;a.onUploadCallback=function(){measure(p);keep(p);forget.call(this)}}
 let saved=spare?0:list.length;
 // Every kind of number begins at a multiple of four.
 function keep(p){p.blob??=save(p.parts.flatMap(({array})=>{const odd=array.byteLength%4;return odd?[array,new Uint8Array(4-odd)]:[array]}))}
 function measure(p){p.lengths??=p.parts.map(a=>a.array.length);p.kinds??=p.parts.map(a=>a.array.constructor)}
 function drop(p){
  // What was knocked over is not as it was built. Its shape stays.
  if(p.parts.some((a,i)=>a.version!==p.versions[i])){p.fixed=true;return}
  measure(p);keep(p);
  p.away=true;p.o.layers.mask=0;p.g.dispose();turn();
  p.parts.forEach((a,i)=>{a.array=new p.kinds[i](0)});
 }
 function back(p,bytes){
  let at=0;
  p.parts.forEach((a,i)=>{
   const Kind=p.kinds[i],n=p.lengths[i],size=n*Kind.BYTES_PER_ELEMENT;
   // A copy of its own, so that a phone can give each back as soon as the graphics card has it.
   a.array=new Kind(bytes.slice(at,at+size));at+=size+(4-size%4)%4;
  });
  p.away=false;p.o.layers.mask=p.mask;turn();
 }
 function fetch(p){
  p.coming=true;busy++;
  load(p.blob).then(bytes=>{back(p,bytes);if(far(p)<haze())missed=true}).catch(()=>{}).finally(()=>{p.coming=false;busy--;if(behind)look();if(missed&&!busy){missed=false;late()}});
 }
 const far=p=>Math.sqrt((p.x-X)**2+(p.z-Z)**2)-p.r;
 function look(most=LET_GO){
  const end=haze();let wait=null;behind=more=false;lost=Infinity;
  for(let i=0;i<list.length;i++){
   const p=list[i];if(p.fixed)continue;
   const d=far(p);
   if(!p.away){if(d>end+LEAVE){if(most-->0)drop(p);else more=true}}
   else if(!p.coming&&d<end+FETCH)(wait??=[]).push(p);
   if(p.away&&d<lost)lost=d;
  }
  if(!wait)return;
  wait.sort((a,b)=>far(a)-far(b));
  for(const p of wait){
   // What he already ought to see does not queue: he has jumped here.
   if(busy>=AT_ONCE&&far(p)>end){behind=true;break}
   fetch(p);
  }
 }
 return {
  /** On a phone all shapes are saved while the loading waits for the graphics card anyway. Goes on for about `ms` and tells whether some are left. */
  spare(ms=Infinity){
   const end=performance.now()+ms;
   while(saved<list.length&&performance.now()<end){const p=list[saved++];measure(p);keep(p)}
   return saved<list.length;
  },
  /** From now on what is far from here goes. */
  begin(x,z){on=true;X=x;Z=z;look(Infinity)},
  /** Call it with every frame. */
  update(x,z){if(!on||!more&&(x-X)**2+(z-Z)**2<MOVED*MOVED)return;X=x;Z=z;look()},
  /** Whether everything he may see from here is there. The game asks in every frame, and hardly ever is anything away so near. */
  get ready(){const end=haze();return lost>=end||!list.some(p=>p.away&&far(p)<end)},
  get state(){const away=list.filter(p=>p.away).length;return {all:list.length,away}},list
 };
}
