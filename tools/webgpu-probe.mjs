// node tools/webgpu-probe.mjs generates a standalone compatibility check. Nothing goes into the game.
import {build} from 'esbuild';
import {mkdirSync,writeFileSync} from 'node:fs';

async function probe(T,WebGLRenderer,weathered,temporal){
 const say=text=>document.querySelector('pre').textContent+=text+'\n';
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,10);
 camera.position.z=3;
 const geometry=new T.BoxGeometry();
 geometry.setAttribute('grain',new T.BufferAttribute(new Float32Array(geometry.attributes.position.count*3),3));
 const material=weathered(new T.MeshLambertMaterial()),hook=material.onBeforeCompile;
 if(hook===T.Material.prototype.onBeforeCompile)throw Error('Ultra ielas materiāls nav ieslēgts');
 let calls=0;
 material.onBeforeCompile=function(...args){
  calls++;
  hook.apply(this,args);
  // Only test shader preparation. The full town normally provides the night uniforms.
  args[0].fragmentShader='uniform vec4 nightState[32];\n'+args[0].fragmentShader;
 };
 const object=new T.Mesh(geometry,material);
 scene.add(object,new T.AmbientLight(0xffffff));
 const gl=new WebGLRenderer();
 gl.compile(scene,camera);
 say('WebGL 2 · ielas materiāla onBeforeCompile izsaukumi — '+calls);
 gl.dispose();
 if(!navigator.gpu)return say('Šeit WebGPU nav pieejams.');
 const gpu=new T.WebGPURenderer();
 try{
  await gpu.init();
  if(!gpu.backend.isWebGPUBackend)return say('Three.js izvēlējās WebGL rezerves režīmu. WebGPU nav pārbaudīts.');
  say('WebGPU · '+(gpu.backend.device.adapterInfo?.architecture||'adapteris nav norādīts'));
  calls=0;
  gpu.setSize(64,64);
  await gpu.compileAsync(scene,camera);
  gpu.render(scene,camera);
  say('WebGPU · ielas materiāla onBeforeCompile izsaukumi — '+calls);
  const shader=(uniforms,fragmentShader)=>new T.ShaderMaterial({uniforms,fragmentShader,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}'});
  const {resolve}=temporal({shader,image:{value:null},depth:{value:null}});
  say('Ultra+ · Three.js var pārvērst temporal.js materiālu — '+(gpu.library.fromMaterial(resolve)?'jā':'nē'));
  say('Pārbaude pabeigta.');
 }finally{gpu.dispose()}
}

const source=`
 import * as T from 'three/webgpu';
 import {WebGLRenderer} from 'three';
 import {weathered} from './src/street-surface.js';
 import {temporal} from './src/temporal.js';
 (${probe})(T,WebGLRenderer,weathered,temporal).catch(e=>document.querySelector('pre').textContent+='Kļūda — '+e.message);
`;
const out=await build({stdin:{contents:source,resolveDir:process.cwd()},define:{'location.search':'"?ultra"'},bundle:true,format:'iife',write:false});
const file='.work/webgpu.html';
mkdirSync('.work',{recursive:true});
writeFileSync(file,`<!doctype html><html lang="lv"><meta charset="utf-8"><title>Priekule · WebGPU</title>
<h1>Priekule · WebGPU</h1><p>Šis rīks pārbauda divu efektu saderību. Tas nemēra FPS.</p>
<pre></pre><script>${out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')}</script></html>`);
console.log('Atver pārlūkā '+file);
