import {makeStage} from './showroom.js';
import {exportBMW} from './car_export.js';
import {bmwPaints} from '../src/cars.js';
import {light} from '../src/device.js';

const byId=id=>document.getElementById(id);
async function start(){
 const selector=byId('model');
 const selected=()=>[...selector.options].find(o=>o.value===location.hash.slice(1))||selector.options[0];
 const {value:id,text:name}=selected();
 selector.value=id;
 document.title='Priekule · '+name;
 // Reload on a model change so a phone only has one set of GPU resources.
 selector.onchange=()=>{location.hash=selector.value};
 addEventListener('hashchange',()=>{if(selected().value!==id)location.reload()});
 const bmw=id==='bmw',opponent=id==='e91'||id==='e46t';
 if(!bmw){
  for(const key of ['paintOptions','compare','wheel','save'])byId(key).hidden=true;
  if(opponent){
   byId('variant').textContent=(id==='e91'?'Ēriks':'Tomass')+' · Touring · Pretinieks';
   byId('drive').href='../Priekule.html';
   byId('drive').firstChild.textContent='Atvērt spēli';
  }else{
   byId('variant').textContent=id==='golf'?'1.9 TDI · Hečbeks':'Sporta kupeja';
   byId('drive').href='../Priekule.html#auto='+id;
  }
 }
 const stage=await makeStage(id),{canvas}=stage;
 const views=[...document.querySelectorAll('[data-angle]')];
 const lamps=byId('lights'),brakes=byId('brake');
 const active=el=>el.getAttribute('aria-pressed')==='true';
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 // Orbit around the selected detail at high magnification.
 const detail=byId('detail'),lens={angle:+detail.dataset.angle,target:[-.583845,.689462,-1.85],
  distance:3.401106,height:1.08,fov:9.26314};
 const z=id==='golf'?1.91:opponent?2.19:2.08;
 const front=bmw?lens:{angle:lens.angle,target:[-.498,.616,-z],distance:3.4,height:1.04};
 const rear={angle:153,target:[.493,id==='golf'?.84:.718,z],distance:3.36,height:1.03};
 const wheel=byId('wheel'),turn=byId('turn');
 const rim={angle:+wheel.dataset.angle,target:[-.842,.348,-1.3625],distance:2.55,height:.652};
 let angle=37,height=1.04,zoom=1,paint=bmwPaints[0],pending=false,focus=null;
 function draw(){
  pending=false;
  if(focus===rim)angle=clamp(angle,-167,-7);
  const w=innerWidth,h=innerHeight;
  const pixelRatio=Math.min(devicePixelRatio,2,Math.sqrt((light?950000:3350000)/(w*h)));
  const distance=focus?.distance??8;
  const span=focus===rim?Math.max(.514,.416*h/w):focus===lens?Math.max(.24,.38*h/w):
    focus?Math.max(.51,.68*h/w):Math.max(1.46,2.7*h/w);
  const fov=2*Math.atan(span/(distance*zoom))*180/Math.PI;
  stage.draw({w:Math.round(w*pixelRatio),h:Math.round(h*pixelRatio),
   angle,distance,height,ty:.655,target:focus?.target,fov,color:bmw?paint.color:null,
   steer:focus===rim?turn.valueAsNumber*Math.PI/180:0,lamps:active(lamps)?1:.1,brake:active(brakes)});
  for(const view of views)view.setAttribute('aria-pressed',String(focus?view===(focus===rim?wheel:detail):angle===+view.dataset.angle));
 }
 function refresh(){
  if(!pending){pending=true;requestAnimationFrame(draw)}
 }
 function choose(p,redraw=true){
  paint=p;
  byId('finish').textContent=p.name;
  byId('drive').href='../Priekule.html#bmw='+p.id;
  for(const button of byId('paints').children)button.setAttribute('aria-pressed',String(button.title===p.name));
  if(redraw)refresh();
 }
 if(bmw)for(const p of bmwPaints){
  const button=document.createElement('button');
  button.className='paint';button.title=p.name;button.setAttribute('aria-label',p.name);
  button.style.setProperty('--color',p.color);
  button.onclick=()=>choose(p);
  byId('paints').append(button);
 }
 for(const view of views)view.onclick=()=>{
  focus=view===wheel?rim:view===detail?(Math.cos(angle*Math.PI/180)<0?rear:front):null;
  byId('compare').hidden=!bmw||focus===rear;
  lamps.hidden=brakes.hidden=focus===rim;
  byId('steering').hidden=focus!==rim;turn.value=0;
  angle=focus?.angle??+view.dataset.angle;height=focus?.height??1.04;zoom=1;refresh();
 };
 turn.oninput=refresh;
 for(const el of [lamps,brakes])el.onclick=()=>{
  el.setAttribute('aria-pressed',String(!active(el)));refresh();
 };
 // Match the reference photograph with a longer lens. The comparison
 // always uses the blue daylight car and restores the user's own view.
 const comparison=byId('comparison'),divider=byId('divider');
 const photo=byId('photo'),source=comparison.querySelector('small a');
 const original={src:photo.src,alt:photo.alt,href:source.href};
 divider.oninput=()=>byId('pair').style.setProperty('--at',divider.value+'%');
 byId('compare').onclick=()=>{
  const tyre=focus===rim,light=focus===lens;
  const camera=tyre?{w:740,h:948,angle:-25.73,height:.874,distance:10.117,fov:4.061,target:[-.79028,.31138,-1.3625]}:
   light?lens:{height:1.23,angle:-19.1,distance:16,ty:.742,fov:8.32,offset:.145};
  stage.draw({w:960,h:720,...camera,color:bmwPaints[0].color});
  byId('pair').classList.toggle('rim',tyre);
  byId('crop').hidden=!tyre;
  photo.src=tyre?photo.dataset.wheel:light?photo.dataset.optics:original.src;
  photo.alt=tyre?'BMW E46 priekšējais ritenis':light?'BMW E46 priekšējais lukturis':original.alt;
  source.href=original.href.replace('%2815%29',tyre?'%287%29':light?'%2827%29':'%2815%29');
  byId('rendered').src=canvas.toDataURL('image/webp',.97);
  comparison.showModal();
  divider.focus();
  refresh();
 };
 const points=new Map();
 function gap(){
  const [a,b]=points.values();
  return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
 }
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,e);
 };
 canvas.onpointermove=e=>{
  const prev=points.get(e.pointerId);
  if(!prev)return;
  const pinch=points.size===2?gap():0;
  points.set(e.pointerId,e);
  if(pinch)zoom=clamp(zoom*gap()/pinch,.76,3.8);
  else{
   angle+=(prev.clientX-e.clientX)*215/innerWidth;
   if(focus!==rim)angle=(angle+360)%360;
   height=clamp(height+(e.clientY-prev.clientY)*(focus?2.3:6)/innerHeight,.2,6);
  }
  refresh();
 };
 canvas.onlostpointercapture=e=>points.delete(e.pointerId);
 canvas.onwheel=e=>{
  if(e.ctrlKey)return;
  e.preventDefault();
  zoom=clamp(zoom*Math.exp(-e.deltaY*(e.deltaMode?.04:.001)),.76,3.8);
  refresh();
 };
 canvas.tabIndex=0;
 canvas.setAttribute('aria-label',name+'. Pagriez ar bultiņām, tuvini ar + un −.');
 canvas.onkeydown=e=>{
  if(e.key==='ArrowRight')angle+=5;
  else if(e.key==='ArrowLeft')angle-=5;
  else if(e.key==='ArrowUp')height=clamp(height+.18,.2,6);
  else if(e.key==='ArrowDown')height=clamp(height-.18,.2,6);
  else if(e.key==='+'||e.key==='=')zoom=clamp(zoom*1.1,.76,3.8);
  else if(e.key==='-')zoom=clamp(zoom/1.1,.76,3.8);
  else return;
  e.preventDefault();refresh();
 };
 const save=byId('save');
 save.onclick=async()=>{
  save.disabled=true;
  const label=save.textContent;
  save.textContent='Sagatavo modeli…';
  try{
   const data=await exportBMW(stage.car);
   const link=document.createElement('a');
   link.href=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}));
   link.download='BMW-E46-'+paint.id+'.glb';link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),30000);
   save.textContent=label;
  }catch(error){save.textContent='Mēģināt vēlreiz';console.error(error)}
  finally{save.disabled=false}
 };
 byId('stage').append(canvas);
 addEventListener('resize',refresh);
 draw();
 if(bmw)choose(paint,false);
 byId('state').hidden=true;
}
start().catch(e=>{
 byId('state').textContent='Neizdevās parādīt auto. Pārbaudi, vai pārlūkā darbojas WebGL 2.';
 console.error(e);
});
