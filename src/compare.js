import addresses from '../data/addresses.json';
const {geo}=addresses;
import {rainy} from './season.js';
import {setRain,sky} from './night.js';
import {car,closest} from './town.js';
import {surveys} from './neighbourhoods.js';
import sections from '../data/drive_views.json';
export {sections};

// Place the car in the right lane on the named street, following the
// direction of travel even where the OSM way is digitised in reverse.
export function sectionStart(i){
 const [name,x,z,bearing]=sections[i];
 const street=i<7?'Baznīcas iela':'Aizputes iela';
 const q=closest(x,z,true,r=>r.name===street);
 let dir=q.s.dir;
 if(!q.s.r.one&&Math.cos(dir-(bearing-azimuth(x,z,0))*Math.PI/180)<0)dir+=Math.PI;
 return {name,x:q.x,z:q.z,dir};
}

// The first eight landmarks also have stills in the original comparison
// gallery. The road views pin the same panoramas and bearings inspected in
// the browser. The iframe is loaded on demand, no panorama is stored.
function streetView(name,x,z,heading,pitch,lat,lon,pano,zoom=.74){
 const embed='https://www.google.com/maps/embed?pb=!6m8!1m7!1s'+pano+
   '!2m2!1d'+lat+'!2d'+lon+'!3f'+heading+'!4f'+pitch+'!5f1';
 return [name,x,z,heading,embed,{pano,panoPitch:pitch,pitch:pitch*Math.PI/180,zoom}];
}
export const views=[
 ['Aizputes iela · ziedu veikals',-184.9,-832.2,89,'https://www.google.com/maps/embed?pb=!4v1797539152108!6m8!1m7!1s15VIZqY-bZa5LQ0xMaKDWg!2m2!1d56.44686457086084!2d21.58457854274243!3f89!4f0!5f0.5008010295517269',
  {pano:'15VIZqY-bZa5LQ0xMaKDWg',panoPitch:0,zoom:.60}],
 ['Galvenā iela · veikals top!',-142.31,-854,3,'https://www.google.com/maps/embed?pb=!4v1797539172376!6m8!1m7!1sykj6-665GQSyJWyY7wa20w!2m2!1d56.4470765222333!2d21.58520939011847!3f3!4f0!5f0.5008010295517269'],
 ['Galvenā iela · depo',36.91,-824.23,189,'https://www.google.com/maps/embed?pb=!4v1797539118623!6m8!1m7!1sJ3pnGm6bA_9E8IDu_IMRJg!2m2!1d56.44686391416087!2d21.58825986827485!3f189!4f0!5f0.5008010295517269'],
 ['Dārza iela · dzīvojamās mājas',1194.45,-420.32,135,'https://www.google.com/maps/embed?pb=!4v1797539182263!6m8!1m7!1sM51nSaobonloSK1bqjXJ8A!2m2!1d56.44358711250167!2d21.60707812967035!3f135!4f0!5f0.5008010295517269'],
 ['Liepājas iela · dzīvojamās mājas',-419.49,-1105.78,226,'https://www.google.com/maps/embed?pb=!4v1797539195126!6m8!1m7!1sf9eMjibRKE83ffvSuFG9_Q!2m2!1d56.44919003230815!2d21.5806216678007!3f226!4f0!5f0.5008010295517269'],
 ['Raiņa iela · bijusī stacija',460.75,-486.65,203,'https://www.google.com/maps/embed?pb=!4v1797539242723!6m8!1m7!1sp7XgH1-wrbm66kBNNYRHVg!2m2!1d56.44396430999401!2d21.59525337507149!3f203!4f0!5f0.5008010295517269'],
 ['Peldu iela · kultūras nams',-84.12,-484,51,'https://www.google.com/maps/embed?pb=!4v1797539225544!6m8!1m7!1sH825P_gp4ZhOVYBvEMcSXw!2m2!1d56.4437977108385!2d21.58647138881001!3f51!4f0!5f0.5008010295517269'],
 ['Vaiņodes iela · Zviedru vārti',-277.80865,82.43488,259,'https://www.google.com/maps/embed?pb=!4v1798119986661!6m8!1m7!1sQNp-9OR1r_4c7b46QUp5zQ!2m2!1d56.4386252!2d21.5835888!3f259!4f3!5f0.7820865974627469',
  {roadCentre:true,turn:3,pitch:.04,zoom:.775,pano:'QNp-9OR1r_4c7b46QUp5zQ',panoPitch:3}],
 streetView('Aizputes iela · garāžas un baznīcas tornis',-191.7,-531,185,-6,56.4441888,21.5846506,'Q-piTn2oM5MjKG8v2dt8AA'),
 streetView('Aizputes iela · gar dīķi',-189.2,-616.8,179,-6,56.4449143,21.5846391,'yj0QaJA4LsD6w32rZg3sog'),
 streetView('Aizputes iela · bijušais pasts',-184.86,-836.94,182,0,56.4468646,21.5845785,'15VIZqY-bZa5LQ0xMaKDWg'),
 streetView('Aizputes iela · pāreja pie Galvenās ielas',-184.9,-832.2,2,0,56.4468646,21.5845785,'15VIZqY-bZa5LQ0xMaKDWg'),
 streetView('Galvenā iela · bērzu aleja',38.9,-823.9,275,1,56.4468639,21.5882599,'J3pnGm6bA_9E8IDu_IMRJg'),
 streetView('Baznīcas iela · dzīvojamās mājas',45.3,-384,75,-6,56.4429089,21.5885662,'l0Q3Rv0fI3C9N_HAukYfDQ'),
 streetView('Aizputes iela · vecā rūpnīca',-211.2,-302.9,3,-4,56.4420862,21.5844721,'1xmpt6dl0xrmB3EWWgPyAQ'),
 streetView('Aizputes iela · Slimnīca pie stāvlaukuma',-199.65,-377.3,20,-4,56.4428279,21.584642,'mvJNiGv8yBGjk_wavFveLw'),
 streetView('Aizputes iela · strūklaka un fotorāmis',-191.7,-531,124,-6,56.4441888,21.5846506,'Q-piTn2oM5MjKG8v2dt8AA'),
 streetView('Aizputes iela · kāpnes un soliņš',-191.7,-531,237,-7,56.4441888,21.5846506,'Q-piTn2oM5MjKG8v2dt8AA'),
 streetView('Aizputes iela · Slimnīca pie rūpnīcas',-209.83,-300.75,320,-4,56.4420862,21.5844721,'1xmpt6dl0xrmB3EWWgPyAQ'),
 streetView('Aizputes iela · vecās sliedes',-189.2,-616.8,112,-4,56.4449143,21.5846391,'yj0QaJA4LsD6w32rZg3sog'),
 streetView('Zviedru vārtu iela · Skola',-390.25,89.65,293,-4,56.4385456,21.5818543,'x4DllICvLCqxEwyilIXIdA'),
 streetView('Uzvaras iela · Zviedru vārti uz centru',-289.3,190.4,17,-4,56.4376526,21.583451,'1ypvJDFQGunR_ndzpdSBOA'),
 streetView('Smilšu iela · mūra nojume',1279.2,-257.66,329,-4,56.442167,21.6086267,'1_M0-jxF9Kz8lqUQ2fgHUw'),
 streetView('Aizputes iela · Priekule pie kioska',-188.48,-777.65,211,-4,56.4463738,21.5845463,'Ws-1Fc91OYNbROx5uKMNhg'),
 streetView('Raiņa iela · Priekule stacijas laukumā',452.76,-490.68,172,-4,56.4439997,21.5951018,'ebEJoUFTzrVBZpDLXeTQPQ'),
 streetView('Raiņa iela · Priekule pie dīķa',-145.9,-706.08,132,-4,56.4457448,21.5852772,'8Ct4JzTQ4RFr0eSDMIrEqA'),
 streetView('Raiņa iela · Priekule pie krustojuma',-145.9,-706.08,305,-4,56.4457448,21.5852772,'8Ct4JzTQ4RFr0eSDMIrEqA'),
 streetView('Uzvaras iela · Zviedru vārti no centra',-294,145.5,245,-4,56.4380171,21.5833403,'elcGhNbwOdLbL6b2jA06KA'),
 streetView('Priekule — Purmsāti — Kalēti · Jūrnieki uz centru',-1073.4,1044.3,65,-4,56.429799,21.5712308,'8FDQ2sviEpbTvPEDxxvwWw'),
 streetView('Priekule — Purmsāti — Kalēti · Jūrnieki no centra',-1077,1051,235,-4,56.4297198,21.5711493,'QltiF0GQFM6kJEFrir68hQ'),
 streetView('Aizputes iela · preses kiosks',-188.54,-767.43,242,-4,56.446282,21.5845512,'kKUzxnkcM5s3DGrH5pqRfA'),
 streetView('Smilšu iela · pieturas tuvplāns',1272.22,-263.97,7,-4,56.4422214,21.6085099,'G9AmHdtXTI4Pg9b4Wpq0cw'),
 streetView('Priekule — Purmsāti — Kalēti · skats uz lidlauku',-843.49,695.53,136,-4,56.432943,21.5747733,'O0v2lNSsoRnhi4GRNyKEPQ')
];
// Include the close views with an explicit game camera. Other survey
// references may be from a cross street or behind an impassable gate.
for(const {street,views:pins} of surveys){
 for(const [lat,lon,heading,pano,shot] of pins){
   if(!shot)continue;
   const [label,x,z,pitch]=shot;
   views.push(streetView(street+' · '+label,x,z,heading,pitch,lat,lon,pano));
 }
}
// Append to keep the existing numbered comparison links stable.
const highway='Priekule — Lietuvas robeža (Plūdoņi) · Kings';
views.push(
 streetView(highway+' no Priekules puses',97.76,625.70,62,2,56.4338671,21.5899831,'S4W_nyToam5A3EYHcNWklg',1),
 streetView(highway+' no Skodas puses',123.59,647.52,355,2,56.4336793,21.590414,'GNOnDlKnNltGuyL7iQJ5hg',1),
 // Frame the price board a few metres before the turn, where its face is visible.
 streetView(highway+' · cenu stends',118.77,644.40,60,2,56.4336793,21.590414,'GNOnDlKnNltGuyL7iQJ5hg',.94)
);
// The panorama pin is beside the in-game centre line. Frame the 3D view
// from the road axis, without changing the map link or the player's spawn.
export function comparisonCamera(i){
 const [,x,z,heading,,camera]=views[i];
 const eye=camera?.roadCentre?closest(x,z,true,r=>!!r.name):{x,z};
 const yaw=heading+(camera?.turn??0)-azimuth(eye.x,eye.z,0);
 return [eye.x,eye.z,yaw*Math.PI/180,camera?.pitch??0,camera?.zoom??.71];
}
export function comparisonLink(i){
 const [,x,z,heading,,camera]=views[i];
 if(!camera)return mapsLink(x,z,heading);
 // A coordinate-only search sometimes misses the panorama at the junction.
 const point=gps(x,z).map(v=>v.toFixed(7)).join('%2C');
 return 'https://www.google.com/maps/@?api=1&map_action=pano&pano='+camera.pano+'&viewpoint='+point+
   '&heading='+heading+'&pitch='+camera.panoPitch+'&fov=75';
}
const $=id=>document.getElementById(id);
export function gps(x,z){
 x/=1000;z/=1000;
 const basis=[1,x,z,x*x,x*z,z*z];
 return [0,1].map(i=>basis.reduce((a,t,j)=>a+t*geo[j][i],0));
}
export function azimuth(x,z,dir){
 const [a,b]=gps(x,z),[c,d]=gps(x+Math.sin(dir),z-Math.cos(dir));
 return (Math.atan2((d-b)*Math.cos(a*Math.PI/180),c-a)*180/Math.PI+360)%360;
}
export function mapsLink(x,z,heading){
 if(![x,z,heading].every(Number.isFinite))throw new RangeError('Nederīgas skata koordinātas');
 const point=gps(x,z).map(v=>v.toFixed(7)).join('%2C');
 return 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+point+'&heading='+heading.toFixed(1)+'&pitch=0&fov=86';
}
export function viewpoint(i,heading=views[i][3]){
 const [name,x,z]=views[i];
 // At the depot and Jūrnieki the camera looks out from a junction.
 // Start a few metres back so both lanes are on the intended road.
 const start=i===2?[33.91,-824.82]:i===29?[-1075.25,1047.75]:[x,z];
 const p=closest(...start,true,r=>!!r.name);
 return [{x:p.x,z:p.z,name},(heading-azimuth(x,z,0))*Math.PI/180];
}
export function comparison(world,go){
 const select=$('subjects'),screen=$('virtual'),frame=$('photo');
 let x,z,dir,pitch,zoom,drag=null,dirty=false;
 for(const [i,[name]] of views.entries())select.add(new Option(name,i));
 function draw(){
  dirty=false;if($('compare').hidden)return;
  const {rain,wet}=sky;if(!rainy)setRain(0,0); // the photographs were taken on dry days
  world.picture(screen,x,z,dir,pitch,zoom);if(!rainy)setRain(rain,wet);
 }
 function schedule(){
  if(!dirty){dirty=true;requestAnimationFrame(draw)}
 }
 function choose(){
  const [name,,,,embed]=views[+select.value];
  frame.title='Google Street View · '+name;
  frame.src=embed;
  $('external').href=comparisonLink(+select.value);
  [x,z,dir,pitch,zoom]=comparisonCamera(+select.value);
  $('which').textContent=(+select.value+1)+' / '+views.length;
  draw();
 }
 function step(delta){select.selectedIndex=(select.selectedIndex+delta+views.length)%views.length;choose()}
 select.onchange=()=>{choose();select.blur()};
 $('previous').onclick=()=>step(-1);$('nextView').onclick=()=>step(1);
 $('driveHere').onclick=()=>go(viewpoint(+select.value)[0],dir);
 screen.onpointerdown=e=>{screen.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,dir,pitch]};
 screen.onpointermove=e=>{
   if(!drag)return;
   dir=drag[2]+(drag[0]-e.clientX)*(87*Math.PI/180)/(screen.clientWidth*zoom);
   pitch=Math.max(-.72,Math.min(.94,drag[3]+(e.clientY-drag[1])*.002/zoom));schedule();
 };
 screen.onlostpointercapture=()=>drag=null;
 screen.onwheel=e=>{e.preventDefault();zoom=Math.max(.56,Math.min(2.4,zoom*Math.exp(-e.deltaY*.001)));schedule()};
 return {
   open(){
    let best=Infinity;
    for(const [i,[,x,z]] of views.entries()){
     const d=Math.hypot(car.x-x,car.z-z);
     if(d<best){best=d;select.selectedIndex=i}
    }
    choose();
   },
   close(){frame.removeAttribute('src');world.resize();drag=null},
   resize:schedule
 };
}
