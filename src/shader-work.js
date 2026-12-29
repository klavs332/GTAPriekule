// Shaders for something that comes into the picture in the middle of a drive: a car of another player, one for sale, one in a yard.
// Whoever asks the browser about a shader it is still building stops the picture until that one and all before it are done.
// So while somebody drives they are handed over one in a frame, and nobody asks before they are finished.
import {BufferGeometry,Color,Float32BufferAttribute,InstancedMesh,Mesh} from 'three';
import {PART} from './strips.js';
const SLICE=3,GAP=5;    // milliseconds of this work in one frame, whoever asks for it, and the shortest time between two frames
const PATIENCE=8000;    // never waits longer: better one slow frame than a car that nobody sees
const BLIND=400;        // where the browser cannot tell what is finished: milliseconds it gets after the last one

/**
 * At the first use of a shader three.js asks for three logs of it, and each question waits for the graphics card.
 * They are only read when it has failed, so one question about that is enough.
 */
export function quietShaders(gl){
 const program=gl.getProgramInfoLog.bind(gl),shader=gl.getShaderInfoLog.bind(gl);let failed=false;
 gl.getProgramInfoLog=p=>(failed=!gl.getProgramParameter(p,gl.LINK_STATUS))?program(p):'';
 gl.getShaderInfoLog=s=>failed?shader(s):'';
}
/**
 * One corner of a thing that is made only when he comes near. Nobody sees it, but it stands in the scene from the start, so its shader is
 * built and first drawn with behind the loading screen like all the others. `material` must be made just as for the thing itself.
 * `many` is for an InstancedMesh with a colour for each: three.js builds another shader for that.
 */
export function sample(material,name,many=false){
 const g=new BufferGeometry();
 for(const [key,n] of [['position',3],['normal',3],['uv',2],['color',3]])g.setAttribute(key,new Float32BufferAttribute(new Float32Array(3*n),n));
 const m=many?new InstancedMesh(g,material,1):new Mesh(g,material);if(many){m.setMatrixAt(0,m.matrix);m.setColorAt(0,new Color())}
 m.name='paraugs · '+name;m.visible=false;m.receiveShadow=true;m.matrixAutoUpdate=false;return m;
}
/** The things of a group by their material, as three.js builds shaders for a material and the shape it lies on. */
export function byMaterial(group){
 const lists=new Map();
 group.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine||o.isSprite)for(const m of [].concat(o.material||[])){if(!lists.has(m))lists.set(m,[]);lists.get(m).push(o)}});
 return [...lists.values()];
}
// The street and the hangar use the same graphics card. They can even ask for the same unfinished program.
const budgets=new WeakMap();
function budgetFor(renderer){
 if(!budgets.has(renderer))budgets.set(renderer,{kept:new WeakSet(),pending:new Set(),end:-Infinity,last:-Infinity,moved:-Infinity,sent:0});
 return budgets.get(renderer);
}
/** Three traverses the entire target scene for lights at every compile. Keep the scene itself (fog, environment)
 * and visit just its lamps for each batch, as in first-draws.js. Restore it before yielding to the game. */
function batches(renderer,scene,camera){
 const lamps=[];
 scene?.traverseVisible?.(o=>{if(o.isLight)lamps.push(o)});
 return batch=>{
  if(!scene?.children)return renderer.compile(batch,camera,scene);
  const {children}=scene;
  try{scene.children=lamps;return renderer.compile(batch,camera,scene)}
  finally{scene.children=children}
 };
}
/**
 * prepare(group) returns a function to be called in every frame, which tells whether the shaders and pictures are there.
 * `driving()` is false behind the loading screen, where the browser gets all of them at once. `upload(materials)` sends pictures, one or a part of one
 * at each step, and `meet(group)` shapes and first drawings, see world.js. Both tell how many bytes that was, and a frame gets about PART of them.
 * `shadows(group)` hands over what the group needs for its shadow and returns those materials.
 * prepare.keep() holds on to every shader there is: thrown away with the last car that had it, it would be built again for the next one.
 */
export function shaderWork({renderer,scene,camera,upload,meet=()=>[],shadows=()=>[],driving,clock=()=>performance.now()}){
 const budget=budgetFor(renderer),{kept,pending}=budget,tells=renderer.extensions.has('KHR_parallel_shader_compile');
 // The town puts all lights in place before the first batch. The hangar has its own fixed set.
 let batch;
 const compile=what=>(batch??=batches(renderer,scene,camera))(what);
 /**
  * When the browser last finished a shader, whoever waits for it. A weak computer needs a second for each and a car has thirty: as long as
  * they keep coming he waits, for a question would stop the picture until all of them are done. All are looked at only when it seems too long.
  */
 const stuck=from=>{
  if(clock()-Math.max(from,budget.moved)<PATIENCE)return false;
  let some=false;if(tells)for(const p of pending)if(!p.program||p.isReady()){pending.delete(p);some=true}
  if(some)budget.moved=clock();return !some;
 };
 const hold=p=>{if(!kept.has(p)){kept.add(p);p.usedTimes++}};
 /** Is that enough for this frame? Then the others that wait get nothing more in it either. */
 const enough=(bytes=0)=>{if(!driving()||(budget.sent+=bytes)*2<PART)return false;budget.sent=0;budget.end=clock();return true};
 function*work(group,shapes){
  const materials=new Set(),all=renderer.info.programs;
  const add=what=>{
   const before=all.length;
   for(const m of what===scene?renderer.compile(what,camera):compile(what))materials.add(m);
   for(let i=before;i<all.length;i++)pending.add(all[i]);
   return all.length>before;
  };
  if(driving()){
   for(const list of byMaterial(group)){
    const one=add({traverse:f=>list.forEach(f),traverseVisible(){}});
    if(one)budget.end=budget.last=clock();
    yield one;
   }
  }else{
   add(group);const before=all.length;for(const m of shadows(group))materials.add(m);
   for(let i=before;i<all.length;i++)pending.add(all[i]);
   yield true;
  }
  const programs=new Set();
  for(const m of materials)for(const p of renderer.properties.get(m).programs?.values()||[]){programs.add(p);hold(p)}
  const from=clock();
  // A second car can reuse a program before the first car has finished waiting for it.
  for(const p of programs){
   let late=false;
   while(pending.has(p)&&(tells?!p.isReady():driving()&&clock()-budget.last<BLIND)&&!(late=stuck(from)))yield true;
   if(pending.delete(p)&&tells&&!late)budget.moved=clock();
   p.getUniforms();yield false;
  }
  for(const bytes of upload([...materials]))yield enough(bytes);
  if(driving())for(const bytes of meet(group,shapes))yield enough(bytes);
 }
 /** Without `shapes` only the shaders are wanted: nobody is going to see this very thing. */
 function prepare(group,shapes=true){
  const steps=work(group,shapes);let done=false;
  if(!driving())steps.next(); // the browser starts on all of them now
  return ()=>{
   if(done)return true;
   const now=clock();
   if(!driving()||budget.end===null||!budget.framed&&now>budget.end+GAP)budget.end=now+SLICE;
   while(clock()<budget.end){
    const step=steps.next();
    if(step.done)return done=true;
    if(step.value)return false;
   }
   return false;
  };
 }
 // One allowance per actual frame, even when other work between two cars has taken longer than GAP.
 // Outside the game loop (tools, previews) use the gap between calls instead.
 prepare.beginFrame=()=>{budget.framed=true;budget.end=null;budget.sent=0};
 prepare.compile=compile;
 prepare.keep=()=>{for(const p of renderer.info.programs)hold(p)};
 return prepare;
}

/**
 * The shaders that only things of another place or another way to play have: the ring of a race, the walls of the drift, the counter of a workshop.
 * They carry `userData.later` and are hidden when the drive begins. Whatever else has the same shader, or shows, needs it at once.
 */
export function laterShaders(renderer,scene){
 const later=new Set(),soon=new Set();
 const walk=(o,shown,late)=>{
  shown&&=o.visible;late||=!!o.userData.later;
  for(const m of [].concat(o.material||[],o.customDepthMaterial||[]))for(const p of renderer.properties.get(m).programs?.values()||[])(late&&!shown?later:soon).add(p);
  for(const c of o.children)walk(c,shown,late);
 };
 for(const o of scene.children)walk(o,true,false);
 for(const p of soon)later.delete(p);
 return later;
}
/** Hands the shaders of the scene over in parts, with step(0..1) after each: a phone needs the time, and so does the start page. The real scene still supplies all lights and fog. */
export async function compileParts(renderer,scene,camera,step,enough=()=>false){
 const objects=[];
 scene.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine||o.isSprite)objects.push(o)});
 const gl=renderer.getContext(),compile=batches(renderer,scene,camera);
 for(let i=0;i<objects.length;i+=128){
  if(enough())return;
  if(gl.isContextLost())throw Error('WebGL context lost');
  const batch=objects.slice(i,i+128);
  compile({traverse:f=>batch.forEach(f),traverseVisible(){}});
  await step((i+batch.length)/objects.length);
 }
 if(gl.isContextLost())throw Error('WebGL context lost');
}
