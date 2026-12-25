// What a frame costs, where a graphics card would only show one number. Prints the triangles and draw calls
// of every pass by the module that made them, what lies wholly behind the haze, and the memory of buffers and textures.
//   node tools/shot.mjs tools/weight.js out-folder "house=Liepājas iela 6&name=liepajas" "place=6&mode=1" ...
// The queries are those of tools/scenes.js; top=20 lists more modules, each=1 every mesh and texture. The picture is saved too.
const held={buffers:new Map(),textures:new Map(),targets:new Map()},bound={};
const texel={33321:1,33323:2,6408:4,32856:4,35907:4,32849:3,35905:3,34842:8,34836:16,34843:6,33190:4,33189:2,36012:4,33326:4,33325:2,35898:4,35056:4};
{
 const p=WebGL2RenderingContext.prototype,wrap=(name,after)=>{const f=p[name];p[name]=function(...a){const r=f.apply(this,a);after(this,...a);return r}};
 wrap('bindBuffer',(g,t,b)=>bound[t]=b);wrap('deleteBuffer',(g,b)=>held.buffers.delete(b));
 wrap('bufferData',(g,t,d)=>held.buffers.set(bound[t],typeof d==='number'?d:d.byteLength));
 let unit=0;wrap('activeTexture',(g,u)=>unit=u);
 wrap('bindTexture',(g,t,x)=>bound[unit+':'+t]=x);wrap('deleteTexture',(g,x)=>held.textures.delete(x));
 const face=t=>t>=34069&&t<=34074?34067:t;
 const note=(t,level,format,w,h,d=1)=>{const x=bound[unit+':'+face(t)];if(!x)return;const o=held.textures.get(x)||{};held.textures.set(x,o);o[(face(t)===34067?t:0)+':'+level]=w*h*d*(texel[format]??4);if(!level){o.w=w;o.h=h}};
 wrap('texStorage2D',(g,t,levels,f,w,h)=>{for(let l=0;l<levels;l++)for(let k=0;k<(t===34067?6:1);k++)note(t===34067?34069+k:t,l,f,Math.max(1,w>>l),Math.max(1,h>>l))});
 wrap('texImage2D',(g,t,l,f,...a)=>a.length>4?note(t,l,f,a[0],a[1]):note(t,l,f,a[2].width,a[2].height));
 wrap('generateMipmap',(g,t)=>{const o=held.textures.get(bound[unit+':'+t]);if(o&&!o['0:1'])o.mips=(o['0:0']||0)/3});
 let rb;wrap('bindRenderbuffer',(g,t,b)=>rb=b);wrap('deleteRenderbuffer',(g,b)=>held.targets.delete(b));
 wrap('renderbufferStorage',(g,t,f,w,h)=>held.targets.set(rb,w*h*(texel[f]??4)));wrap('renderbufferStorageMultisample',(g,t,n,f,w,h)=>held.targets.set(rb,n*w*h*(texel[f]??4)));
}
import {Sphere,Vector3} from 'three';
import {render as scene,world as made} from './scenes.js';
import {car,surface} from '../src/town.js';
const say=text=>fetch('/log',{method:'POST',body:text});
const mb=n=>(n/1048576).toFixed(1);
const bytes=o=>Object.entries(o).reduce((s,[k,v])=>s+(/[wh]$/.test(k)?0:v),0);
export async function render(q){
 const canvas=await scene(q),world=made,{renderer,scene:town}=world.debug,n=(k,d)=>Number(q.get(k)??d);
 const ball=new Sphere(),eye=new Vector3(),hazed=new Map(); // wholly behind the haze
 const passes=new Map(),draw=renderer.renderBufferDirect,shadows=renderer.shadowMap.render;let shadow=false;
 const each=q.has('each'); // every mesh by itself
 const source=o=>{for(let p=o;p&&p!==town;p=p.parent)if(p.userData.source)return p.userData.source.slice(4,-3)+(each?` ${o.name.replace('Priekule · ','')} [${(o.material?.type||'').slice(4,8)}${o.isInstancedMesh?' x'+o.count:''}]`:'');return (o.name||(o.parent&&o.parent!==town?'auto un sīkumi':'cits: '+(o.material?.type||'')))};
 renderer.shadowMap.render=(...a)=>{shadow=true;shadows(...a);shadow=false};
 renderer.renderBufferDirect=(camera,world,geometry,material,object,group)=>{
  const whole=geometry.index?geometry.index.count:geometry.attributes.position?.count||0,range=geometry.drawRange;
  const from=Math.max(range.start,group?.start||0),to=Math.min(whole,range.start+range.count,(group?group.start+group.count:Infinity));
  const each=Math.max(0,to-from)/3*(object.isInstancedMesh?object.count:geometry.isInstancedBufferGeometry?geometry.instanceCount:1),t=object.isMesh?each:0;
  const pass=shadow?'ēna '+camera.right+' m':renderer.getRenderTarget()?.width===576?'spogulis':camera.isPerspectiveCamera?'aina':'pēcapstrāde';
  if(!passes.has(pass))passes.set(pass,{t:0,c:0,by:new Map()});
  const p=passes.get(pass),k=source(object),b=p.by.get(k)||[0,0];p.by.set(k,b);p.t+=t;p.c++;b[0]+=t;b[1]++;
  if(pass==='aina'&&object.isMesh&&(object.isInstancedMesh?object.boundingSphere:geometry.boundingSphere)){
   ball.copy(object.isInstancedMesh?object.boundingSphere:geometry.boundingSphere).applyMatrix4(object.matrixWorld);
   if(ball.center.distanceTo(eye.setFromMatrixPosition(camera.matrixWorld))-ball.radius>town.fog.far){const b=hazed.get(k)||[0,0];hazed.set(k,b);b[0]+=t;b[1]++}
  }
  draw(camera,world,geometry,material,object,group);
 };
 const frame=dt=>world.draw(dt,surface().type,0,0,0);
 if(q.has('x'))Object.assign(car,{x:n('x'),z:n('z'),dir:n('head',0)*Math.PI/180});
 // One frame as if after a jump: every shadow map and the mirror are drawn again.
 const {x,z}=car;car.x+=99;frame(.0001);car.x=x;passes.clear();car.speed=n('mode',0)===1?1:0;frame(.1);car.speed=0;
 renderer.renderBufferDirect=draw;renderer.shadowMap.render=shadows;
 const top=n('top',12);
 for(const [name,p] of passes)await say(`${q.get('name')||''} ${name}: ${Math.round(p.t/1000)}k trijstūri, ${p.c} izsaukumi | `+[...p.by].sort((a,b)=>b[1][0]-a[1][0]).slice(0,top).map(([k,[t,c]])=>`${k} ${Math.round(t/1000)}k/${c}`).join(', '));
 if(hazed.size)await say(`${q.get('name')||''} aiz dūmakas: `+[...hazed].sort((a,b)=>b[1][0]-a[1][0]).slice(0,top).map(([k,[t,c]])=>`${k} ${Math.round(t/1000)}k/${c}`).join(', '));
 const sum=m=>[...m.values()].reduce((a,b)=>a+(typeof b==='number'?b:bytes(b)),0);
 await say(`${q.get('name')||''} atmiņa MB: buferi ${mb(sum(held.buffers))} (${held.buffers.size}), tekstūras ${mb(sum(held.textures))} (${held.textures.size}), renderbuferi ${mb(sum(held.targets))}, JS ${mb(performance.memory?.usedJSHeapSize||0)}`);
 // What the geometries keep in ordinary memory, whether they have been drawn yet or not.
 const own=new Map(),arrays=new Set();let total=0;
 town.traverse(o=>{const g=o.geometry;if(!g)return;for(const a of [...Object.values(g.attributes),g.index,o.instanceMatrix,o.instanceColor]){const array=(a?.data||a)?.array;if(!array||arrays.has(array.buffer))continue;
  arrays.add(array.buffer);const k=(source(o)||'').split(' [')[0];own.set(k,(own.get(k)||0)+array.buffer.byteLength);total+=array.buffer.byteLength}});
 await say(`${q.get('name')||''} masīvi MB: ${mb(total)} | `+[...own].sort((a,b)=>b[1]-a[1]).slice(0,top).map(([k,b])=>k+' '+mb(b)).join(', '));
 // Every one of these composes and multiplies its matrix again in every frame.
 const moving=new Map();let all=0;town.traverse(o=>{all++;if(o.matrixAutoUpdate){const k=(source(o)||'').split(' [')[0];moving.set(k,(moving.get(k)||0)+1)}});
 await say(`${q.get('name')||''} objekti: ${all}, matricas katrā kadrā ${[...moving.values()].reduce((a,b)=>a+b,0)} | `+[...moving].sort((a,b)=>b[1]-a[1]).slice(0,top).map(([k,b])=>k+' '+b).join(', '));
 if(each){
  const kinds=new Map();
  for(const o of held.textures.values()){const k=o.w+'x'+o.h,b=kinds.get(k)||[0,0];b[0]+=bytes(o);b[1]++;kinds.set(k,b)}
  await say('tekstūras: '+[...kinds].sort((a,b)=>b[1][0]-a[1][0]).slice(0,30).map(([k,[b,c]])=>`${k} ×${c} ${mb(b)}`).join(', '));
  // Which materials carry the largest ones.
  const seen=new Map();
  const add=(t,name)=>{const h=t?.isTexture&&renderer.properties.get(t).__webglTexture;if(h&&held.textures.has(h)){const b=seen.get(h)||new Set();if(name)b.add(name);seen.set(h,b)}};
  town.traverse(o=>{for(const m of [].concat(o.material||[])){const s=(source(o)||'').split(' [')[0];for(const [k,v] of Object.entries(m))add(v,s+'.'+(m.name||k));
   for(const [k,u] of Object.entries(renderer.properties.get(m).uniforms||{}))for(const v of [].concat(u?.value??[]))add(v,k)}});
  await say([...held.textures].sort((a,b)=>bytes(b[1])-bytes(a[1])).slice(0,n('list',45)).map(([h,o])=>`  ${mb(bytes(o))} ${o.w}x${o.h} ${[...(seen.get(h)||['?'])].slice(0,4).join('; ')}`).join('\n'));
 }
 car.x=x;car.z=z;frame(0);
 return canvas;
}
