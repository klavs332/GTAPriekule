// Shaders for something that comes into the picture in the middle of a drive: a car of another player, one for sale, one in a yard.
// Whoever asks the browser about a shader it is still building stops the picture until that one and all before it are done.
// So while somebody drives they are handed over one in a frame, and nobody asks before they are finished.
import {BufferGeometry,Float32BufferAttribute,Mesh} from 'three';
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
 */
export function sample(material,name){
 const g=new BufferGeometry();
 for(const [key,n] of [['position',3],['normal',3],['uv',2],['color',3]])g.setAttribute(key,new Float32BufferAttribute(new Float32Array(3*n),n));
 const m=new Mesh(g,material);m.name='paraugs · '+name;m.visible=false;m.receiveShadow=true;m.matrixAutoUpdate=false;return m;
}
/** The things of a group by their material, as three.js builds shaders for a material and the shape it lies on. */
export function byMaterial(group){
 const lists=new Map();
 group.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine||o.isSprite)for(const m of [].concat(o.material||[])){if(!lists.has(m))lists.set(m,[]);lists.get(m).push(o)}});
 return [...lists.values()];
}
/**
 * prepare(group) returns a function to be called in every frame, which tells whether the shaders and pictures are there.
 * `driving()` is false behind the loading screen, where the browser gets all of them at once. `upload(materials)` sends pictures, one or a part of one
 * at each step, and `meet(group)` shapes and first drawings, see world.js. Both tell how many bytes that was, and a frame gets about PART of them.
 * prepare.keep() holds on to every shader there is: thrown away with the last car that had it, it would be built again for the next one.
 */
export function shaderWork({renderer,scene,camera,upload,meet=()=>[],driving,clock=()=>performance.now()}){
 const kept=new WeakSet(),tells=renderer.extensions.has('KHR_parallel_shader_compile');
 const hold=p=>{if(!kept.has(p)){kept.add(p);p.usedTimes++}};
 let end=-Infinity,last=-Infinity,sent=0; // of the present slice, when the browser got its last shader, whoever it was for, and the bytes in this frame
 /** Is that enough for this frame? Then the others that wait get nothing more in it either. */
 const enough=(bytes=0)=>{if(!driving()||(sent+=bytes)*2<PART)return false;sent=0;end=clock();return true};
 function*work(group,shapes){
  const materials=new Set(),known=new Set(renderer.info.programs);
  const add=what=>{for(const m of renderer.compile(what,camera,scene))materials.add(m)};
  if(driving())for(const list of byMaterial(group)){
   const before=renderer.info.programs.length;
   add({traverse:f=>list.forEach(f),traverseVisible(){}});
   const one=renderer.info.programs.length>before;if(one)last=clock();
   yield one; // a new one: the next in another frame
  }else{add(group);yield true}
  const programs=new Set();
  for(const m of materials)for(const p of renderer.properties.get(m).programs?.values()||[]){programs.add(p);hold(p)}
  const from=clock(),fresh=[...programs].some(p=>!known.has(p)),early=()=>!tells&&driving()&&clock()-last<BLIND&&clock()-from<PATIENCE;
  if(fresh)while(tells?clock()-from<PATIENCE&&![...programs].every(p=>p.isReady()):early())yield true;
  // What three asks about a shader at first use and every picture for the graphics card: now, not all in the frame that shows it.
  for(const p of programs){while(fresh&&early())yield true;p.getUniforms();yield false}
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
   if(!driving()||now>end+GAP)end=now+SLICE;
   while(clock()<end){
    const step=steps.next();
    if(step.done)return done=true;
    if(step.value)return false;
   }
   return false;
  };
 }
 prepare.keep=()=>{for(const p of renderer.info.programs)hold(p)};
 return prepare;
}

/** Hands the shaders of the scene over in parts, with step(0..1) after each: a phone needs the time, and so does the start page. The real scene still supplies all lights and fog. */
export async function compileParts(renderer,scene,camera,step){
 const objects=[];
 scene.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine||o.isSprite)objects.push(o)});
 const gl=renderer.getContext();
 for(let i=0;i<objects.length;i+=128){
  if(gl.isContextLost())throw Error('WebGL context lost');
  const batch=objects.slice(i,i+128);
  renderer.compile({traverse:f=>batch.forEach(f),traverseVisible(){}},camera,scene);
  await step((i+batch.length)/objects.length);
 }
 if(gl.isContextLost())throw Error('WebGL context lost');
}
