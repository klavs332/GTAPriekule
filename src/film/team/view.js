import {asset} from '../../stream.js';
import * as T from 'three';
import {light} from '../../device.js';
import {SUN} from '../../gloom.js';
import {team,portrait} from './models.js';
import {editor} from './editor.js';
import {original,sameModel} from './appearance.js';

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
 let renderer,model,retired,closed=false,loading=false,wanted=-1,frame,previous=0,time=.4;
 let style,current,shown=-1,failed=false,custom;
 let yaw=0,tilt=0,zoom=0,drag,smiling=false,smile=0;
 const goal={yaw:0,tilt:0,zoom:0};
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.025,12),target=new T.Vector3();
 // In light.js two directional lights mean one sun with two shadow maps.
 const key=new T.DirectionalLight(0xfff0e5,2.96),rim=new T.DirectionalLight(0xffdebf,2.45);
 const fill=new T.DirectionalLight(0xd3e0ee,1.08);
 fill.position.set(-.66,.25,.8);
 key.position.set(2.16,3.36,2.86);rim.position.set(-.86,.52,-.72);
 key.target.position.y=1;scene.add(key.target);
 key.castShadow=!light;
 Object.assign(key.shadow.camera,{left:-.87,right:.87,bottom:-1.1,top:1.1,near:1,far:7});
 key.shadow.camera.updateProjectionMatrix();
 key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.004;key.shadow.bias=-.00058;key.shadow.intensity=.63;
 scene.add(key,rim,fill,new T.HemisphereLight(0xd4e5f6,0xb29d97,1.55));
 import('./garage.jpg').then(m=>asset(m.default)).then(url=>{
  if(!closed)$('team').style.setProperty('--garage','url("'+url+'")');
 }).catch(()=>{});
 function request(){if(model&&!frame&&!closed)frame=requestAnimationFrame(draw)}
 function draw(ms){
  frame=0;
  const dt=clamp((ms-previous)*.001,0,.1);previous=ms;
  if(!calm)time+=dt;
  // Follow the pointer closely, with slower easing for the smile and lens.
  // Time-based damping gives the same response across frame rates.
  const glide=(v,to,speed)=>calm||Math.abs(to-v)<.0001?to:T.MathUtils.damp(v,to,speed,dt);
  yaw=glide(yaw,goal.yaw,32);tilt=glide(tilt,goal.tilt,32);
  zoom=glide(zoom,goal.zoom,10);
  smile=glide(smile,+smiling,smiling?6.2:5.1);
  const w=stage.clientWidth,h=stage.clientHeight,wide=w/h>1.1;
  // Keep the head in frame when turning in profile, even on a narrow phone.
  // In portrait mode the editor occupies the lower part of the screen.
  const editing=!$('teamEditor').hidden,focus=Math.min(1,zoom);
  const top=editing&&!wide?$('teamTop').getBoundingClientRect().bottom:0;
  const bottom=editing&&!wide?$('teamBottom').getBoundingClientRect().top:h;
  const available=Math.max(h*.31,bottom-top);
  const full=wide?5.34:editing?4.6*h/available:6.94;
  const near=wide?1.18:editing?.89*h/available:1.35;
  const d=T.MathUtils.lerp(full,near,focus)*Math.max(.75,1-3*(zoom-focus));
  const a=T.MathUtils.lerp(.09,.012,focus)+tilt*(.36+.64*focus);
  const turn=model.angle-yaw;
  target.set(.083*Math.sin(turn)*focus,T.MathUtils.lerp(.945,(1.714-model.lower)*model.height,focus),.065*Math.cos(turn)*focus);
  camera.position.set(target.x,target.y+d*Math.sin(a),target.z+d*Math.cos(a));
  camera.lookAt(target);
  const offset=wide?h*.044*(1-focus):editing?(h-top-bottom)/2:h*.112;
  camera.setViewOffset(w,h,wide?-w*(editing?.19:.15):0,offset,w,h);
  model.animate(time,yaw,tilt,smile,camera.position);
  renderer.render(scene,camera);
  // Release the old materials after the first frame. Three can now keep
  // shared shader programs when a haircut or a garment changes.
  if(retired){retired.dispose();retired=null}
  if(!loading&&!failed)wait.hidden=true;
  if(!calm)request();
 }
 function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(2200000/(w*h))));
  renderer.setSize(w,h,false);request();
 }
 function choose(index){
  if(wanted===index&&!failed)return;
  wanted=index;
  $('teamName').textContent=team[index].name;
  $('teamCount').textContent=String(index+1).padStart(2,'0')+' / '+String(team.length).padStart(2,'0');
  for(const [i,b] of [...list.children].entries())b.setAttribute('aria-pressed',i===index);
  refresh(custom?custom.pick(index):original(index));
 }
 // Keep the last frame on screen while the next set of meshes is built.
 // A new colour can even be chosen during decode, without a second build.
 async function refresh(next){
  style=next;
  if(loading)return;
  failed=false;
  if(shown===wanted&&sameModel(current,style)){
   model.colors(style);request();return;
  }
  wait.hidden=false;wait.textContent='Ielādē tēlu…';
  loading=true;
  while(!closed){
   const index=wanted,choice=style;
   const outdated=()=>closed||wanted!==index||!sameModel(choice,style);
   try{
    const person=await portrait(index,choice);
    if(outdated()){person.dispose();continue}
    studio(person.group);
    if(choice!==style)person.colors(style);
    if(model){
     scene.remove(model.group);
     retired?.dispose();retired=model;
    }
    shown=index;current=choice;model=person;
    scene.add(model.group);
    request();break;
   }catch(error){
    if(outdated())continue;
    console.error(error);failed=true;wait.textContent='Neizdevās ielādēt. Izvēlies tēlu vēlreiz.';break;
   }
  }
  loading=false;
 }
 function scale(change){
  goal.zoom=clamp(goal.zoom+change,0,1.08);
  $('teamFrame').textContent=goal.zoom>=.6?'Pilnā augumā':'Tuvplāns';
  $('team').style.setProperty('--focus',goal.zoom);
  request();
 }
 function reset(){goal.yaw=goal.tilt=0;scale(-2)}
 reset();
 function close(){
  closed=true;events.abort();cancelAnimationFrame(frame);
  retired?.dispose();model?.dispose();custom?.close();
  key.shadow.dispose();renderer?.dispose();renderer?.forceContextLoss();
  list.replaceChildren();stage.replaceChildren();
 }
 $('teamEdit').hidden=true;
 on($('teamBack'),'click',back);
 if(link!=null)on(window,'keydown',e=>{
  if(e.target.matches?.('select,input')&&e.code!=='Escape')return;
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
  goal.yaw=drag.yaw-(e.clientX-drag.x)*.009;
  goal.tilt=clamp(drag.tilt+(e.clientY-drag.y)*.003,-.25,.28);
  request();
 });
 on(stage,'wheel',e=>{e.preventDefault();scale(-e.deltaY*.0014)});
 on(stage,'dblclick',reset);
 on($('teamIn'),'click',()=>scale(.18));on($('teamOut'),'click',()=>scale(-.18));
 on($('teamFrame'),'click',()=>scale(goal.zoom>=.6?-2:1-goal.zoom));
 $('teamSmile').setAttribute('aria-pressed','false');
 on($('teamSmile'),'click',()=>{smiling=!smiling;$('teamSmile').setAttribute('aria-pressed',smiling);request()});
 // Experiments are isolated from the six finished characters. Only the
 // explicit fitting-room link reads (or writes) the local variations.
 if(link!=null&&new URLSearchParams(location.hash.slice(1)).has('pielagot')){
  $('teamEdit').hidden=false;
  custom=editor(on,choose,refresh,closeUp=>scale(closeUp==null?0:closeUp?1-goal.zoom:-2));
 }
 team.forEach(({name},i)=>{
  const button=document.createElement('button');button.textContent=name;
  on(button,'click',()=>choose(i));list.append(button);
 });
 choose(Math.max(0,team.findIndex(p=>slug(p.name)===link)));
 return close;
}
