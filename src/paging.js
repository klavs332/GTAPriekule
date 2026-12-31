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

/** `late()`: what he ought to have seen has just come back, after a jump. The shadows were drawn without it. `turn()`: a shape has gone or come. `shader(material)`: a number for its shader. */
export function paging(scene,{haze=()=>scene.fog.far,save=bytes=>new Blob(bytes),load=blob=>blob.arrayBuffer(),spare=light||touch,late=()=>{},turn=()=>{},shader=m=>m.id}={}){
 const list=[],known=new Map(),owner=new Map(),models=[new Map(),new Map()];let X=Infinity,Z=Infinity,busy=0,behind=false,more=false,on=false,missed=false,lost=Infinity; // missed: something came back only when he ought to have seen it; lost: metres to the nearest that was away at the last look
 const owns=top=>SOURCES.test(top.userData.source)&&top.name!=='Pils tornītis'; // the tower keeps its shape to fall apart
 function add(top){
  if(!owns(top))return;
  const ground=/ground\.js$/.test(top.userData.source);
  const tall=/^src\/(?:landmarks|buildings|flats|shops)\.js$/.test(top.userData.source);
  top.traverse(o=>{
   const g=o.geometry;
   // The tiles of the ground come and go by themselves, see ground.js.
   if(!g||!o.isMesh||o.isInstancedMesh||g.isInstancedBufferGeometry||ground&&(!o.name.startsWith('Priekule · ')||o.userData.high!==undefined))return;
   if(known.has(g)){const p=known.get(g);if(p)p.shared=true;return}
   known.set(g,null);
   const own=parts(g),p={o,g,parts:own,blob:null,away:false,coming:false,shared:false};
   for(const a of own){const other=owner.get(a);if(other)other.shared=p.shared=true;else owner.set(a,p)}
   if(p.shared||own.some(a=>!a.array?.length)||own.reduce((n,a)=>n+a.array.byteLength,0)<SMALL)return;
   if(!g.boundingSphere)g.computeBoundingSphere();o.updateWorldMatrix(true,false);
   const ball=g.boundingSphere.clone().applyMatrix4(o.matrixWorld);
   // hazeEnd() lets tall buildings show beyond the fog. Only extend their margin, never the fog itself. It asks for the box too, and by then the shape may be away.
   let extra=0;if(tall&&!g.boundingBox)g.computeBoundingBox();
   if(tall&&touch){
    const box=g.boundingBox.clone().applyMatrix4(o.matrixWorld);
    extra=Math.max(0,Math.min(200,(box.max.y-box.min.y)*10+12-FETCH));
   }
   Object.assign(p,{versions:own.map(a=>a.version),x:ball.center.x,z:ball.center.z,r:ball.radius+extra,mask:o.layers.mask});
   known.set(g,p);list.push(p);if(spare)model(p);
  });
 }
 /**
  * Behind the loading screen one thing of every kind is drawn, so that no shader is new on the road: the smallest with each shader (parts() in first-draws.js,
  * of two alike the later) and the first with each kind of shadow (prime() in light.js). Those very shapes stay until the drive begins.
  */
 function model(p){
  const {o,g}=p,[small,shade]=models,size=q=>(q.g.index||q.g.attributes.position).count;
  for(const m of [].concat(o.material)){
   const key=shader(m),best=small.get(key),shown=m===o.material||g.groups.some(k=>k.count&&o.material[k.materialIndex]===m);
   if(shown&&(!best||!(size(best)<size(p))))small.set(key,p);
   const dark=[key,o.customDepthMaterial?.id,m.shadowSide??m.side,m.visible].join();if((o.castShadow||o.userData.casts)&&!shade.has(dark))shade.set(dark,p);
  }
 }
 function take(tops){
  for(const top of tops)add(top);
  for(let i=list.length;i--;)if(list[i].shared&&!list[i].away)list.splice(i,1);
 }
 take(scene.children);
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
  p.g.dispose(); // whoever has drawn it meanwhile has sent nothing
  p.away=false;p.o.layers.mask=p.mask;turn();
 }
 function fetch(p){
  p.coming=true;busy++;
  return load(p.blob).then(bytes=>{back(p,bytes);if(far(p)<haze())missed=true}).catch(()=>{}).finally(()=>{p.coming=false;busy--;if(behind)look();if(missed&&!busy){missed=false;late()}});
 }
 /** What two use is never far. */
 const far=p=>p.shared?-1e9:Math.sqrt((p.x-X)**2+(p.z-Z)**2)-p.r;
 function look(most=LET_GO){
  const end=haze(),held=on?null:new Set(models.flatMap(m=>[...m.values()]));let wait=null;behind=more=false;lost=Infinity;
  for(let i=0;i<list.length;i++){
   const p=list[i];if(p.fixed)continue;
   const d=far(p);
   if(!p.away){if(d>end+LEAVE&&!held?.has(p)){if(most-->0)drop(p);else more=true}}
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
  /** Whether this child of the scene is one of those that come and go. */owns,
  /** A phone forgets the colours of a shape once they are drawn, see slimTown(): before that all of them are saved. `step` lets the page answer in between. */
  async save(step=async()=>{}){
   let n=0;if(spare)for(const p of list)if(!p.blob){measure(p);keep(p);if(++n%60===0)await step()}
  },
  /** Before anybody measures these new things: what they have in common with an earlier part of the town stays from now on, and comes back if it has already gone. */
  async reunite(tops){
   const both=new Set();for(const top of tops)top.traverse(({geometry:g})=>{if(g)for(const p of [known.get(g),...parts(g).map(a=>owner.get(a))])if(p)both.add(p)});
   for(const p of both)p.shared=true;await Promise.all([...both].filter(p=>p.away&&!p.coming).map(fetch));
  },
  /** While the town is still being built: these are finished, so they are saved, and what is far from here goes before the next ones need the room. */
  async settle(tops,x,z,step){take(tops);await this.save(step);this.move(x,z)},
  /** Still behind the loading screen: here he will begin. What is far from here goes, but for the models(), and what is missing comes. */
  move(x,z){X=x;Z=z;look(Infinity)},
  /** From now on what is far from here goes. */
  begin(x,z){on=true;for(const m of models)m.clear();this.move(x,z)},
  /** Call it with every frame. */
  update(x,z){if(!on||!more&&(x-X)**2+(z-Z)**2<MOVED*MOVED)return;X=x;Z=z;look()},
  /** Whether everything he may see from here is there. The game asks in every frame, and hardly ever is anything away so near. */
  get ready(){const end=haze();return lost>=end||!list.some(p=>p.away&&far(p)<end)},
  get state(){const away=list.filter(p=>p.away).length;return {all:list.length,away}},list
 };
}
