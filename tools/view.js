// Standalone preview uses exactly the same world, model and camera as the game.
import {spawn,surface,places,addresses,addressStart,drive,car} from '../src/town.js';
import {advanceImpacts,takeHits} from '../src/impacts.js';
import {makeWorld} from '../src/world.js';
import {azimuth,views} from '../src/compare.js';
import sections from '../data/drive_views.json';
import houses from '../data/corridor_views.json';
async function view(){
 const canvas=document.createElement('canvas');
 document.body.appendChild(canvas);
 const world=await makeWorld(canvas);
 const args=new URLSearchParams(location.search);
 const spot=places[Number(args.get('place'))]||places[0];
 spawn(spot);
 world.resize(1440,810,1);
 world.reset(spot===places[0]);
 if(args.has('salons'))world.cycle();
 if(args.has('high')){world.cycle();world.cycle()}
 if(args.has('crash')){
  // Repeatable real drive into the yield sign on the approach to the circle.
  const [x,z,dir]=args.get('crash')==='north'?[-303.592,53.708,-2.62]:[-294.575,90.93,.45];
  Object.assign(car,{x:x-5*Math.sin(dir),z:z+5*Math.cos(dir),dir,speed:14});
  const keys={forward:false,back:false,hand:false,left:false,right:false};
  world.reset();
  // The same orbit gesture as dragging beside the car in free drive.
  canvas.setPointerCapture=()=>{};
  canvas.onpointerdown({pointerId:1,clientX:0,clientY:0});
  canvas.onpointermove({pointerId:1,clientX:Number(args.get('drag')||-159),clientY:-34});
  let peak=0,struck=false;
  for(let i=0;i<Number(args.get('ticks')||36);i++){
    peak=Math.max(peak,drive(.01,keys,surface().type));advanceImpacts(.01);
    const hits=takeHits();world.fragments(.01,hits);
    struck||=hits.some(h=>h.kind==='sign');
  }
  if(!struck)throw Error('Missing impact');
  world.draw(.01,surface().type,0,peak,-5);
  document.body.textContent=canvas.toDataURL();
 }else if(args.has('streets')){
  const sheet=document.createElement('canvas'),shot=document.createElement('canvas');
  const w=590,h=324,pad=12,cap=43;
  sheet.width=w*2+pad*3;sheet.height=2*(h+cap)+pad*3;
  const c=sheet.getContext('2d');
  c.fillStyle='#132e27';c.fillRect(0,0,sheet.width,sheet.height);
  for(const [k,id] of [659613555,-64150060021005,627762250,659613529].entries()){
    const {name,x,z,dir}=houses.find(o=>o.id===id);
    shot.width=w;shot.height=h;
    const a=pad+k%2*(w+pad),b=pad+Math.floor(k/2)*(h+cap+pad);
    if(k===3)world.picture(shot,-228,-205,Math.atan2(23,6),.084,1.05);
    else world.picture(shot,x,z,dir,[.142,.1,.152][k],[.87,1.33,1.06][k]);
    c.drawImage(shot,a,b);
    c.fillStyle='#fff9e8';c.font='600 21px Segoe UI';c.fillText(name,a+8,b+h+31);
  }
  document.body.textContent=sheet.toDataURL();
 }else if(args.has('facades')){
  const first=+args.get('from')||0,last=Math.min(+args.get('to')||houses.length,houses.length);
  const sheet=document.createElement('canvas'),shot=document.createElement('canvas');
  const w=336,h=190;
  sheet.width=w*3;sheet.height=Math.ceil((last-first)/3)*(h+22);
  shot.width=w;shot.height=h;
  const c=sheet.getContext('2d');
  c.fillStyle='#182a26';c.fillRect(0,0,sheet.width,sheet.height);
  c.fillStyle='white';c.font='15px Arial';
  for(let i=first;i<last;i++){
    const {name,id,x,z,dir,distance}=houses[i];
    const a=(i-first)%3*w,b=Math.floor((i-first)/3)*(h+22);
    // Alternate in-game framings for houses hidden by a nearer facade or
    // tree. No change to in-game spawn points or to the street survey.
    const alternate={
      659613539:[-86,-350.44,-96,-284,1.83],659613528:[-213,-302,-188,-284,.9],
      '-64150080012001':[-214,-292,-262,-279,1.14],
      '-64150080012002':[-225,-232,-251,-248,1.02],
      627441603:[x,z,-166.68,-814,.78],627441568:[x,z,-151,-750,.87],
      659613529:[-228,-205,-205,-211,1.03],663984076:[-192,-467,-214,-467,1.38],
      653822986:[545,-241,588,-150,.74],659613548:[-235,-171,-147,-184,1.39],
      627762240:[-293.2,24,-273,44,.95],663984071:[-201,-362,-215,-352,.6],
      659613546:[-199,-401,-165,-397,1.27]
    }[id];
    if(alternate){
      const [u,v,X,Z,k]=alternate;
      world.picture(shot,u,v,Math.atan2(X-u,v-Z),.098,k);
    }else world.picture(shot,x,z,dir,.082,Math.min(2.2,Math.max(.82,distance/23)));
    c.drawImage(shot,a,b);c.fillText(name,a+8,b+h+16);
  }
  document.body.textContent=sheet.toDataURL();
 }else if(args.has('set')){
  const shots=[],shot=document.createElement('canvas');
  for(const id of args.get('set').split(',')){
    shot.width=1080;shot.height=690;
    if(+id>=22){
      const [,x,z,heading]=sections[+id-22];
      world.picture(shot,x,z,(heading-azimuth(x,z,0))*Math.PI/180,0,1.008);
    }else if(+id<views.length){
      const [,x,z,heading]=views[+id];
      world.picture(shot,x,z,(heading-azimuth(x,z,0))*Math.PI/180,0,.71);
    }else if(+id>=9){
      const spots=[
        [-215,-302,-236,-278,.071,.86],
        [431.41,-778.41,456,-769,.075,1.56],
        [-193.05,-546.42,-212.8,-553.28,.074,1.65],
        [-565,932,-631,967,.023,1.64],
        [-220,-253,-246,-242,.104,.83],
        [-207,-810,-233,-819,.094,1.45]
      ];
      const a=spots[+id-9];
      if(a)world.picture(shot,a[0],a[1],Math.atan2(a[2]-a[0],a[1]-a[3]),a[4],a[5]);
      else{
        const b=addresses.get(['Aizputes iela 23','Dzirnavu iela 3','Vaiņodes iela 1','Uzvaras iela 2',
         'Brīvības iela 51','Aizputes iela 22','Vaiņodes iela 9','Zviedru vārtu iela 1'][+id-14]);
        const p=addressStart(b.address),d=Math.hypot(b.x-p.x,b.z-p.z);
        world.picture(shot,p.x,p.z,Math.atan2(b.x-p.x,p.z-b.z),.075,Math.min(1.7,Math.max(.5,d/(b.l*.84))));
      }
    }else{
      const b=addresses.get(+id===7?'Parka iela 8':'Parka iela 18'),p=addressStart(b.address);
      world.picture(shot,p.x,p.z,Math.atan2(b.x-p.x,p.z-b.z),0,+id===7?.86:1.04);
    }
    shots.push(shot.toDataURL());
  }
  document.body.textContent=shots.join(' ');
 }else if(args.has('house')){
  const b=addresses.get(args.get('house')),p=addressStart(b.address);
  const shot=document.createElement('canvas');
  shot.width=1080;shot.height=690;
  world.picture(shot,p.x,p.z,Math.atan2(b.x-p.x,p.z-b.z),0,1.08);
  document.body.textContent=shot.toDataURL();
 }else if(args.has('view')){
  const [,x,z,heading]=views[+args.get('view')];
  const shot=document.createElement('canvas');
  shot.width=1080;shot.height=690;
  world.picture(shot,x,z,(heading-azimuth(x,z,0))*Math.PI/180,0,.71);
  document.body.textContent=shot.toDataURL();
 }else{
  world.draw(0,surface().type,0,0,0);
  document.body.textContent=canvas.toDataURL();
 }
 document.title='ready';
}
view().catch(e=>{document.body.innerText=e.stack});
