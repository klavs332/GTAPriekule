import {adapt} from './fit.js';
import * as T from 'three';
import {person as oldActor} from 'original';
import {person as newActor} from './person.js';
const $=s=>document.getElementById(s),box=$('stage'),status=$('status'),angle=$('angle'),zoom=$('zoom');
const camera=new T.PerspectiveCamera(29,1,.04,5),scene=new T.Scene();
let renderer,version=1,busy=false,expression=0,pitch=0;
const actors=[],key=new T.DirectionalLight(0xfff1de,2.1),rim=new T.DirectionalLight(0xcce4ff,2.8);
key.position.set(1.7,1.8,3);rim.position.set(-2,.8,-2);
scene.add(key,rim,new T.HemisphereLight(0xebf4ff,0xd1ae95,1.38));
const moods=[{},{smile:.66,smileRight:.82,squint:.34,jaw:.13,browUp:.16},{browDown:.78,squint:.42,press:.26,sneer:.21},{browInner:.28,browUp:.55,browUpRight:.71,wideEyes:.36,jaw:.26},{blink:1}];
function mark(sel,idx){document.querySelectorAll(sel).forEach((el,i)=>el.setAttribute('aria-pressed',i===idx))}
function draw(){
 const a=actors[version];if(!a||!renderer)return;
 let w=box.clientWidth,h=box.clientHeight;
 const scale=Math.min(devicePixelRatio,1.65,1500/Math.max(w,h));
 renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);
 camera.aspect=w/h;
 const radius=(.73-.0032*zoom.value)/Math.min(camera.aspect,1);
 const r=Number(angle.value)*Math.PI/180;
 const y=1.744+.00024*zoom.value;
 camera.position.set(radius*Math.sin(r)*Math.cos(pitch),y+radius*Math.sin(pitch),.045+radius*Math.cos(r)*Math.cos(pitch));
 camera.lookAt(0,y,.045);camera.updateProjectionMatrix();
 a.face(moods[expression]);a.look(Number($('look').value)*.004,0,.98);
 for(const actor of actors)if(actor)actor.group.visible=actor===a;
 renderer.render(scene,camera);
 $('degree').textContent=angle.value+'°';
 $('meta').textContent=(version?'Gatis 5   ·   Portreta tekstūra':'Gatis 4   ·   Oriģināls');
}
async function choose(i){
 if(busy)return;busy=true;
 try{
  if(!actors[i]){
   status.hidden=false;status.textContent='Ielādē modeli…';
   const actor=await (i?newActor:oldActor)('gatis',{shades:false});
   if(i)await adapt(actor);
   scene.add(actor.group);actors[i]=actor;
  }
  version=i;mark('#versions button',i);draw();status.hidden=true;
 }catch(e){status.hidden=false;status.textContent='Modeli nevarēja parādīt. Pārbaudi WebGL 2 atbalstu pārlūkā.';console.error(e)}
 finally{busy=false}
}
function start(){
 renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
 renderer.toneMapping=T.ACESFilmicToneMapping;
 box.appendChild(renderer.domElement);
 document.querySelectorAll('#versions button').forEach((el,i)=>el.onclick=()=>choose(i));
 document.querySelectorAll('#expressions button').forEach((el,i)=>el.onclick=()=>{expression=i;mark('#expressions button',i);draw()});
 for(const el of [zoom,angle,$('look')])el.oninput=draw;
 let last;
 box.onpointerdown=e=>{box.setPointerCapture(e.pointerId);last=e};
 box.onpointermove=e=>{if(last&&box.hasPointerCapture(e.pointerId)){angle.value=+angle.value-(e.clientX-last.clientX)*.4;pitch=T.MathUtils.clamp(pitch+(e.clientY-last.clientY)*.005,-.45,.48);last=e;draw()}};
 box.onlostpointercapture=()=>last=null;
 box.onwheel=e=>{e.preventDefault();zoom.value=+zoom.value-e.deltaY*.09;draw()};
 $('reset').onclick=()=>{angle.value=0;pitch=0;zoom.value=10;$('look').value=0;expression=0;mark('#expressions button',0);draw()};
 window.onresize=draw;mark('#expressions button',0);choose(1);
}
try{start()}catch(err){status.textContent='Šai apskatei nepieciešams WebGL 2.';console.error(err)}
