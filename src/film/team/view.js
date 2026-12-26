import {asset} from '../../stream.js';
import * as T from 'three';
import {light} from '../../device.js';
import {SUN} from '../../gloom.js';
import {team,portrait} from './models.js';

const $=id=>document.getElementById(id);
const {clamp}=T.MathUtils;
const slug=name=>name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

// Portraits use a separate renderer, so the city can keep its own time
// of day, headlights and weather while the player looks around.
function studio(group){
 const materials=new Set();
 group.traverse(mesh=>{if(mesh.isMesh)materials.add(mesh.material)});
 for(const material of materials){
  material.defines={...material.defines,NO_SNOW:1};
  const prepare=material.onBeforeCompile;
  material.onBeforeCompile=function(shader,renderer){
   prepare.call(this,shader,renderer);
   if(!shader.uniforms.nightState)return;
   const state=new Float32Array(shader.uniforms.nightState.value.length);
   state[3]=1;state.set([.65,.55,.52,0],4*SUN);
   shader.uniforms.nightState={value:state};
  };
 }
}

// Both the story panel and a direct link use the same viewer. A direct
// link starts without the city, the multiplayer connection or a save.
export function teamView(back,link){
 const stage=$('teamStage'),list=$('teamList'),wait=$('teamWait');
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const events=new AbortController(),on=(el,name,fn)=>el.addEventListener(name,fn,{signal:events.signal});
 let renderer,model,closed=false,loading=false,wanted=-1,frame,previous=0,time=.4;
 let yaw=0,tilt=0,zoom=0,drag,smiling=false,smile=0;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.025,12),target=new T.Vector3();
 // In light.js two directional lights mean one sun with two shadow maps.
 const key=new T.DirectionalLight(0xfff0e5,3.38),rim=new T.DirectionalLight(0xffd9b7,3.78);
 const fill=new T.DirectionalLight(0xcfdef1,.84);
 fill.position.set(-.66,.25,.8);
 key.position.set(2.35,3.2,2.45);rim.position.set(-.86,.52,-.72);
 key.target.position.y=1;scene.add(key.target);
 key.castShadow=!light;
 Object.assign(key.shadow.camera,{left:-.87,right:.87,bottom:-1.1,top:1.1,near:1,far:7});
 key.shadow.camera.updateProjectionMatrix();
 key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.004;key.shadow.bias=-.00058;key.shadow.intensity=.78;
 scene.add(key,rim,fill,new T.HemisphereLight(0xd4e5f6,0xb29d97,1.55));
 import('./garage.jpg').then(m=>asset(m.default)).then(url=>{
  if(!closed)$('team').style.setProperty('--garage','url("'+url+'")');
 }).catch(()=>{});
 function request(){if(model&&!frame&&!closed)frame=requestAnimationFrame(draw)}
 function draw(ms){
  frame=0;
  const dt=clamp((ms-previous)*.001,0,.1);previous=ms;
  if(!calm)time+=dt;
  smile=T.MathUtils.lerp(smile,+smiling,calm?1:1-Math.exp(-dt*10));
  model.animate(time,yaw,tilt,smile);
  const w=stage.clientWidth,h=stage.clientHeight,wide=w/h>1.1;
  const full=wide?5.34:6.94,near=wide?1.18:1.35;
  const d=T.MathUtils.lerp(full,near,zoom);
  const a=T.MathUtils.lerp(.09,.012,zoom)+tilt*(.36+.64*zoom);
  // Move the centre of the frame up the body as the camera moves in.
  target.set(0,T.MathUtils.lerp(.945,(1.70-model.lower)*model.height,zoom),.065*zoom);
  camera.position.set(0,target.y+d*Math.sin(a),target.z+d*Math.cos(a));
  camera.lookAt(target);
  camera.setViewOffset(w,h,wide?-w*.15:0,wide?h*.044*(1-zoom):h*.112,w,h);
  renderer.render(scene,camera);
  wait.hidden=true;
  if(!calm)request();
 }
 function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(2200000/(w*h))));
  renderer.setSize(w,h,false);request();
 }
 function clear(){
  cancelAnimationFrame(frame);frame=0;
  if(model){scene.remove(model.group);model.dispose();model=null;renderer.clear()}
 }
 async function choose(index){
  if(wanted===index)return;
  wanted=index;
  $('teamName').textContent=team[index].name;
  $('teamCount').textContent=String(index+1).padStart(2,'0')+' / '+String(team.length).padStart(2,'0');
  for(const [i,b] of [...list.children].entries())b.setAttribute('aria-pressed',i===index);
  wait.hidden=false;wait.textContent='Ielādē tēlu…';
  // Serialise quick switches, including another choice during image decode.
  if(loading)return;
  clear();
  loading=true;
  while(!closed){
   const next=wanted;
   try{
    const person=await portrait(next);
    if(closed||wanted!==next){person.dispose();continue}
    model=person;studio(model.group);scene.add(model.group);
    request();break;
   }catch(error){
    if(closed||wanted!==next)continue;
    console.error(error);wanted=-1;wait.textContent='Neizdevās ielādēt. Izvēlies tēlu vēlreiz.';break;
   }
  }
  loading=false;
 }
 function scale(change){
  zoom=clamp(zoom+change,0,1.08);
  $('teamFrame').textContent=zoom>=.6?'Pilnā augumā':'Tuvplāns';
  $('team').style.setProperty('--focus',zoom);
  request();
 }
 function reset(){yaw=0;tilt=0;scale(-2)}
 reset();
 function close(){
  closed=true;events.abort();clear();
  key.shadow.dispose();renderer?.dispose();renderer?.forceContextLoss();
  list.replaceChildren();stage.replaceChildren();
 }
 on($('teamBack'),'click',back);
 if(link!=null)on(window,'keydown',e=>{
  if(e.code==='Escape'||e.code==='Backspace')back();
  if(e.code==='ArrowRight'||e.code==='ArrowLeft')choose((wanted+(e.code==='ArrowRight'?1:-1)+team.length)%team.length);
 });
 try{renderer=new T.WebGLRenderer({antialias:true,alpha:true})}
 catch(error){console.error(error);wait.hidden=false;wait.textContent='Šim skatam vajag WebGL 2.';return close}
 renderer.shadowMap.enabled=!light;renderer.shadowMap.type=T.PCFSoftShadowMap;
 stage.append(renderer.domElement);
 resize();on(window,'resize',resize);
 on(stage,'pointerdown',e=>{
  stage.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,yaw,tilt};
 });
 on(stage,'lostpointercapture',()=>drag=null);
 on(stage,'pointermove',e=>{
  if(!drag)return;
  yaw=drag.yaw-(e.clientX-drag.x)*.009;
  tilt=clamp(drag.tilt+(e.clientY-drag.y)*.003,-.25,.28);
  request();
 });
 on(stage,'wheel',e=>{e.preventDefault();scale(-e.deltaY*.0014)});
 on(stage,'dblclick',reset);
 on($('teamIn'),'click',()=>scale(.18));on($('teamOut'),'click',()=>scale(-.18));
 on($('teamFrame'),'click',()=>scale(zoom>=.6?-2:1-zoom));
 $('teamSmile').setAttribute('aria-pressed','false');
 on($('teamSmile'),'click',()=>{smiling=!smiling;$('teamSmile').setAttribute('aria-pressed',smiling);request()});
 team.forEach(({name},i)=>{
  const button=document.createElement('button');button.textContent=name;
  on(button,'click',()=>choose(i));list.append(button);
 });
 choose(Math.max(0,team.findIndex(p=>slug(p.name)===link)));
 return close;
}
