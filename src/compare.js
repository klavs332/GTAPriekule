import {geo} from '../data/addresses.json';
import {car,closest} from './town.js';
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

// Coordinates are the game's survey grid points. These are unmodified public
// Share > Embed a map URLs from Google Maps. No panoramic image is stored.
export const views=[
 ['Aizputes iela · ziedu veikals',-184.86,-836.94,89,'https://www.google.com/maps/embed?pb=!4v1797539152108!6m8!1m7!1s15VIZqY-bZa5LQ0xMaKDWg!2m2!1d56.44686457086084!2d21.58457854274243!3f89!4f0!5f0.5008010295517269'],
 ['Galvenā iela · veikals top!',-142.31,-854,3,'https://www.google.com/maps/embed?pb=!4v1797539172376!6m8!1m7!1sykj6-665GQSyJWyY7wa20w!2m2!1d56.4470765222333!2d21.58520939011847!3f3!4f0!5f0.5008010295517269'],
 ['Galvenā iela · depo',36.91,-824.23,189,'https://www.google.com/maps/embed?pb=!4v1797539118623!6m8!1m7!1sJ3pnGm6bA_9E8IDu_IMRJg!2m2!1d56.44686391416087!2d21.58825986827485!3f189!4f0!5f0.5008010295517269'],
 ['Dārza iela · dzīvojamās mājas',1194.45,-420.32,135,'https://www.google.com/maps/embed?pb=!4v1797539182263!6m8!1m7!1sM51nSaobonloSK1bqjXJ8A!2m2!1d56.44358711250167!2d21.60707812967035!3f135!4f0!5f0.5008010295517269'],
 ['Liepājas iela · dzīvojamās mājas',-419.49,-1105.78,226,'https://www.google.com/maps/embed?pb=!4v1797539195126!6m8!1m7!1sf9eMjibRKE83ffvSuFG9_Q!2m2!1d56.44919003230815!2d21.5806216678007!3f226!4f0!5f0.5008010295517269'],
 ['Raiņa iela · bijusī stacija',460.75,-486.65,203,'https://www.google.com/maps/embed?pb=!4v1797539242723!6m8!1m7!1sp7XgH1-wrbm66kBNNYRHVg!2m2!1d56.44396430999401!2d21.59525337507149!3f203!4f0!5f0.5008010295517269'],
 ['Peldu iela · kultūras nams',-84.12,-484,51,'https://www.google.com/maps/embed?pb=!4v1797539225544!6m8!1m7!1sH825P_gp4ZhOVYBvEMcSXw!2m2!1d56.4437977108385!2d21.58647138881001!3f51!4f0!5f0.5008010295517269'],
 ['Vaiņodes iela · Zviedru vārti',-277.80865,82.43488,259,'https://www.google.com/maps/embed?pb=!4v1798119986661!6m8!1m7!1sQNp-9OR1r_4c7b46QUp5zQ!2m2!1d56.4386252!2d21.5835888!3f259!4f3!5f0.7820865974627469',
  {roadCentre:true,turn:3,pitch:.04,zoom:.775,pano:'QNp-9OR1r_4c7b46QUp5zQ',panoPitch:3}]
];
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
 // The depot panorama is on the intersection with its service drive.
 // Start on Galvenā iela three metres before the turn.
 const p=closest(...(i===2?[33.91,-824.82]:[x,z]),true,r=>!!r.name);
 return [{x:p.x,z:p.z,name},(heading-azimuth(x,z,0))*Math.PI/180];
}
export function comparison(world,go){
 const select=$('subjects'),screen=$('virtual'),frame=$('photo');
 let x,z,dir,pitch,zoom,drag=null,dirty=false;
 for(const [i,[name]] of views.entries())select.add(new Option(name,i));
 function draw(){
  dirty=false;if($('compare').hidden)return;
  world.picture(screen,x,z,dir,pitch,zoom);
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
