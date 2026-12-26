// Shaders for something that comes into the picture in the middle of a drive: a car of another player, one for sale, one in a yard.
// Whoever asks the browser about a shader it is still building stops the picture until that one and all before it are done.
// So while somebody drives they are handed over one in a frame, and nobody asks before they are finished.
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
const ROOM={0x1406:1,0x8b50:2,0x8b51:3,0x8b52:4,0x8b5b:9,0x8b5c:16}; // float, vec2, vec3, vec4, mat3, mat4
/**
 * three.js remembers the last value of every uniform in an ordinary list, and there each new number is a small object to be thrown away:
 * thousands in every frame. An array of numbers takes them as they are. It begins with zeros, as the uniforms themselves do.
 */
export function plainMemory(program){
 const visit=list=>{for(const u of list){if(u.seq)visit(u.seq);else if(!u.size&&ROOM[u.type]&&Array.isArray(u.cache)&&!u.cache.length)u.cache=new Float64Array(ROOM[u.type])}};
 const {seq}=program.getUniforms()||{};if(seq)visit(seq);
}
/** The things of a group by their material, as three.js builds shaders for a material and the shape it lies on. */
export function byMaterial(group){
 const lists=new Map();
 group.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine||o.isSprite)for(const m of [].concat(o.material||[])){if(!lists.has(m))lists.set(m,[]);lists.get(m).push(o)}});
 return [...lists.values()];
}
/**
 * prepare(group) returns a function to be called in every frame, which tells whether the shaders and pictures are there.
 * `driving()` is false behind the loading screen, where the browser gets all of them at once. `upload(materials)` sends pictures, one at each step.
 * prepare.keep() holds on to every shader there is: thrown away with the last car that had it, it would be built again for the next one.
 */
export function shaderWork({renderer,scene,camera,upload,driving,clock=()=>performance.now()}){
 const kept=new WeakSet(),tells=renderer.extensions.has('KHR_parallel_shader_compile');
 const hold=p=>{if(!kept.has(p)){kept.add(p);p.usedTimes++}};
 let end=-Infinity,last=-Infinity; // of the present slice, and when the browser got its last shader, whoever it was for
 function*work(group){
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
  for(const p of programs){while(fresh&&early())yield true;plainMemory(p);yield false}
  for(const _ of upload([...materials]))yield false;
 }
 function prepare(group){
  const steps=work(group);let done=false;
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
