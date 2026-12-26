import {DOING} from './net.js';
import {town,places,car,route,points,closest,overlaps,aabb,onAirfield,airfieldBox,streetStart,addresses,addressStart,streetLengths} from './town.js';
import {airfieldPads,airfieldStart,runway,runwayWidth,runwayLength} from './airfield.js';
import {grid,joker} from './ligo.js';
import {clamp} from './height.js';
import {extent} from './extent.js';
import {calm} from './device.js';
import {drawSign} from './race-kinds.js';
const $=id=>document.getElementById(id);
// At zoom 1 the map shows the town, at ALL also the country round it.
const [X0,Z0,X1,Z1]=extent,ALL=Math.min(4200/(X1-X0+200),4050/(Z1-Z0+200));
const amber='#ffe45c',ink='#160d2e',land='#1f1540',far='#110a26';
// The main streets glow like a sunset, from pink in the west to orange in the east.
let glow=null;const sunset=c=>{if(!glow){glow=c.createLinearGradient(-900,0,1900,0);glow.addColorStop(0,'#ff2e88');glow.addColorStop(.5,'#ff5c6c');glow.addColorStop(1,'#ffa24a')}return glow};
const zones=town.zones.map(([k,p])=>({k,p,box:aabb(p)}));
const water=town.streams.map(([p,w])=>({p,w,box:aabb(p)}));
const airfield={box:airfieldBox};
const [strip,...aprons]=airfieldPads;
const colors={forest:'#143f48',wood:'#143f48',scrub:'#1b3850',park:'#1a5a58',water:'#1fb4d8',grass:'#223556',industrial:'#38235c',residential:'#2b1e54',pitch:'#1f6e64'};
function path(c,p){
 c.beginPath();for(const [x,z] of p)c.lineTo(x,z);
}
function stroke(c,p,col,width){
 path(c,p);c.strokeStyle=col;c.lineWidth=width;c.stroke();
}
// Share the actual apron, taxiway and runway outlines between both maps.
// The two short sides of the strip carry the threshold markings.
function airfieldPlan(c,scale){
 for(const p of aprons){
   path(c,p);c.closePath();
   c.strokeStyle='#afafb2';c.lineWidth=1.35/scale;c.stroke();
   c.fillStyle='#707073';c.fill();
 }
 path(c,strip);c.closePath();
 c.strokeStyle='#d9d9db';c.lineWidth=2.2/scale;c.stroke();
 c.fillStyle='#6b6b6e';c.fill();
 const [[x,z],[u,v]]=runway;
 const w=runwayWidth*scale,l=runwayLength*scale;
 c.save();c.translate(x,z);c.rotate(Math.atan2(v-z,u-x));c.scale(1/scale,1/scale);
 const white='#f4f4f6',end=Math.max(1.6,w*.34);
 c.fillStyle=white;
 if(w<13){
   for(const u of [0,l-2])c.fillRect(u,-end,2,2*end);
 }else{
   const step=end/(w<30?2:4);
   for(const u of [w*.12,l-w*.68])for(let v=-end;v<end-.1;v+=step){
     c.fillRect(u,v+.16*step,w*.56,.68*step);
   }
 }
 if(w>4){
   const inset=Math.max(w,5),dash=Math.max(4,w*.41);
   c.setLineDash([dash,dash*.77]);c.lineCap='butt';
   stroke(c,[[inset,0],[l-inset,0]],white,Math.max(1,w*.039));
 }
 c.restore();
}
function roads(c,x,z,w,h,scale,all){
 const near=r=>overlaps(r.box,x-w,z-h,x+w,z+h);
 c.lineJoin=c.lineCap='round';
 const fill=(p,col)=>{path(c,p);c.fillStyle=col;c.fill()};
 for(const a of zones)if(colors[a.k]&&near(a))fill(a.p,colors[a.k]);
 for(const a of water)if(near(a))stroke(c,a.p,a.w?'#1fa6cc':'#584a80',Math.max(1.7/scale,a.w*1.25));
 if(near(airfield))airfieldPlan(c,scale);
 if(scale>.38){
   // Near by the houses stand up: a dark wall below each roof.
   const roofs=new Path2D;for(const b of town.buildings)if(near(b)){b.p.forEach(([u,v],i)=>i?roofs.lineTo(u,v):roofs.moveTo(u,v));roofs.closePath()}
   const up=all?Math.min(7,3.5/scale):0;
   if(up){c.fillStyle='#0c0620';for(const k of [1,.5]){c.save();c.translate(up*.7*k,up*k);c.fill(roofs);c.restore()}}
   c.fillStyle='#6a4fae';c.fill(roofs);
 }
 if(all){c.setLineDash([6/scale,6/scale]);stroke(c,town.border,'#ff9fd04d',1/scale);c.setLineDash([])}
 for(let i=0;i<3;i++)for(const r of town.roads)if(near(r)&&r.w>2&&(r.real>=6?2:r.real>=4.5?1:0)===i){
   const line=Math.max([1.2,2.4,3.8][i]/scale,r.w);
   if(i===2&&!r.dirt&&all)stroke(c,r.p,'#ff3d812e',line+9/scale);
   stroke(c,r.p,r.dirt?'#a0707c':['#7966ab','#c3aceb',sunset(c)][i],line);
 }
 if(scale>1.2)for(const o of town.corners)if(near(o)){const r=o.roads[o.roads[0].real>o.roads[1].real?1:0];fill(o.shape,o.dirt?'#a0707c':r.real>=6?sunset(c):r.real>=4.5?'#c3aceb':'#7966ab')}
 stroke(c,route,amber,Math.max(4/scale,10));
 stroke(c,grid,amber,Math.max(4/scale,14));
 stroke(c,joker,'#65dbec',Math.max(3/scale,9));
}
function player(c,x,z,ang){
 c.save();c.translate(x,z);c.rotate(ang);
 c.fillStyle='#fff';c.strokeStyle='#ff2e7e';c.lineWidth=4;c.lineJoin='round';
 path(c,[[0,-14],[10,10],[0,6],[-10,10]]);c.closePath();
 c.stroke();c.fill();c.restore();
}
/** What the panel beside the big map covers of it, in pixels. */
const covered=()=>{const s=document.querySelector('.stops');return s.offsetWidth&&getComputedStyle(s).position==='absolute'?s.offsetWidth+14:0};
export function cartography(go){
 const mini=$('mini'),big=$('full'),base=document.createElement('canvas');
 base.width=base.height=832;
 let mx=Infinity,mz=Infinity,lastX=Infinity,lastZ=Infinity,angle=-12,marked=-1;
 let goal=null,course=null,pins=[];
 const signs={turbo:'#8fd3ff',gatis:'#ff9d7a',degviela:'#a5e08a',placis:'#d9a8ff',krasotava:'#ff9fcb',garazas:'#8fe3c4',riepas:'#f4f1e6'};
 // The same pictures as in the menus: one filled path in the symbols of index.html, 24 units wide.
 const pictures={},picture=kind=>pictures[kind]??=new Path2D($(kind+'-icon').querySelector('path').getAttribute('d'));
 /** A workshop or a pump: a square, so it is not taken for a goal or a place. One that is still `shut` is grey, with a padlock. */
 function shopPin(c,x,z,r,kind,turn=0,shut=false){
   c.save();c.translate(x,z);c.rotate(turn);c.fillStyle=shut?'#959598':signs[kind];c.strokeStyle='#1c1c1f';c.lineWidth=r*.16;
   c.beginPath();c.roundRect(-r,-r,2*r,2*r,r*.45);c.fill();c.stroke();
   c.scale(r*.066,r*.066);c.translate(-12,-12);c.fillStyle='#1e1e21';
   if(shut){c.strokeStyle='#1e1e21';c.lineWidth=2.6;c.beginPath();c.moveTo(7.8,12);c.lineTo(7.8,8);c.arc(12,8,4.2,Math.PI,0);c.lineTo(16.2,12);c.stroke();c.fillRect(4.8,11,14.4,10)}
   else c.fill(picture(kind),'evenodd');
   c.restore();
 }
 // The races to be driven from here, their signs on both maps, and the one whose card is open.
 let races=[],chosen=null,signsAt=[];const pop=$('racePop'),raceList=$('races');let told=null;
 /** Where their signs stand on the big map: beside each other, and clear of the workshops and the places in `fixed`. */
 function beside(fixed,gap){
   const at=races.map(p=>[(p.x-x)*scale,(p.z-z)*scale]);
   for(let n=0,moved=true;moved&&n<80;n++){
     moved=false;
     const push=(a,b,far,both)=>{
       const u=a[0]-b[0]||.1,v=a[1]-b[1],d=Math.hypot(u,v);if(d>=far-.1)return;
       const k=(far-d)/d*(both?.5:1);a[0]+=u*k;a[1]+=v*k;if(both){b[0]-=u*k;b[1]-=v*k}moved=true;
     };
     for(let i=0;i<at.length;i++){for(let j=0;j<i;j++)push(at[i],at[j],gap,true);for(const f of fixed)push(at[i],f,gap,false)}
   }
   return at;
 }
 /** Opens the card of a race on the map, or closes it with null. */
 function choose(spot){
   chosen=spot;pop.hidden=!spot;raceList.value=spot?.id||'';
   if(spot)told(spot,pop);
   // On a narrow map the sign stands between the search and the card along the lower edge.
   if(spot&&w<=520){fly=null;z=clamp(spot.z+h*.05/scale,Z0,Z1)}
   paint();
 }
 raceList.onchange=()=>{
   const s=races.find(s=>s.id===raceList.value)||null;
   if(s){followed=null;shown.races=true;chips[0].setAttribute('aria-pressed','true');zoom=Math.max(zoom,3);scale=zoom*Math.min(w/4200,h/4050);({x,z}=aside({...s,zoom}))}
   choose(s);
 };
 /** Beside its sign, and inside the map. On a narrow map it lies along the lower edge. */
 function placePop(a,b){
   const wide=w>520;pop.classList.toggle('low',!wide);
   if(!wide)return void(pop.style.transform='');
   const W=pop.offsetWidth,Z=pop.offsetHeight,u=w/2+a,v=h/2+b,W0=w-covered(),left=u+34+W<W0-60?u+34:u-34-W;
   pop.style.transform='translate('+Math.round(clamp(left,10,W0-W-10))+'px,'+Math.round(clamp(v-Z/2,10,h-Z-10))+'px)';
 }
 /** Where the pins stand on the big map, in pixels: neighbours move aside until none covers another. */
 function apart(gap){
   const at=pins.map(p=>[(p.x-x)*scale,(p.z-z)*scale]);
   for(let n=0,moved=true;moved&&n<60;n++){
     moved=false;
     for(let i=1;i<at.length;i++)for(let j=0;j<i;j++){
       const a=at[i],b=at[j],u=a[0]-b[0],v=a[1]-b[1],d=Math.hypot(u,v)||1;
       if(d>=gap-.1)continue;
       const k=(gap-d)/2/d;a[0]+=u*k;a[1]+=v*k;b[0]-=u*k;b[1]-=v*k;moved=true;
     }
   }
   return at;
 }
 const line=(c,scale)=>{if(course){stroke(c,course,'#17171a',Math.max(9/scale,8));stroke(c,course,'#fff04a',Math.max(5/scale,5))}};
 function mark(b){
   goal=b||null;
   marked=-1;
 }
 function pin(c,x,z,r){
   c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fillStyle='#24dcc9';c.fill();
   c.strokeStyle='#212124';c.lineWidth=r*.21;c.stroke();
 }
 // The places the guide speaks of: the picture flies there and rings stand round them, see follow().
 let followed=null,fly=null;const rings=$('rings');
 function radar(next,others=[],force=others.length>0){
   const {x,z,dir}=car,scale=1.86;
   const shift=Math.hypot(x-mx,z-mz);
   if(!force&&marked===next&&Math.hypot(x-lastX,z-lastZ)<.075&&angle===dir)return;
   marked=next;angle=dir;lastX=x;lastZ=z;
   if(shift>75){
     mx=x;mz=z;
     const c=base.getContext('2d');c.fillStyle=land;c.fillRect(0,0,832,832);
     c.save();c.translate(416,416);c.scale(scale,scale);c.translate(-x,-z);
     roads(c,x,z,230,230,scale,false);line(c,scale);c.restore();
   }
   const c=mini.getContext('2d');
   c.save();c.translate(212,212);c.rotate(-dir);
   c.drawImage(base,(mx-x)*scale-416,(mz-z)*scale-416);
   for(const p of pins){
    const dx=(p.x-x)*scale,dz=(p.z-z)*scale;
    if(Math.hypot(dx,dz)<192)shopPin(c,dx,dz,21,p.type,dir,p.shut);
   }
   for(const p of races){
    const dx=(p.x-x)*scale,dz=(p.z-z)*scale;
    if(Math.hypot(dx,dz)<190)drawSign(c,dx,dz,25,p.kind,p,dir);
   }
   if(goal&&!next){
    const dx=(goal.x-x)*scale,dz=(goal.z-z)*scale;
    const k=Math.min(1,182/Math.hypot(dx,dz));
    if(k===1){path(c,goal.p.map(([u,v])=>[(u-x)*scale,(v-z)*scale]));c.fillStyle='#2bb9a3';c.fill()}
    pin(c,dx*k,dz*k,10);
   }
   if(next){
    const [u,v]=next.at||points[next],dx=(u-x)*scale,dz=(v-z)*scale;
    const k=Math.min(1,182/Math.hypot(dx,dz));
    c.beginPath();c.arc(dx*k,dz*k,13,0,Math.PI*2);c.fillStyle='#fff';c.fill();
    c.beginPath();c.arc(dx*k,dz*k,8,0,Math.PI*2);c.fillStyle='#c64222';c.fill();
   }
   for(const o of others){
    const dx=(o.x-x)*scale,dz=(o.z-z)*scale,k=Math.min(1,186/Math.max(1,Math.hypot(dx,dz)));
    c.beginPath();c.arc(dx*k,dz*k,k<1?8:11,0,Math.PI*2);c.fillStyle=DOING[o.doing]?.color||'#57c7ff';c.fill();c.strokeStyle='#1e1e21';c.lineWidth=3;c.stroke();
   }
   c.translate(0,-176);c.rotate(dir);c.fillStyle='#17171acc';c.beginPath();c.arc(0,0,23,0,Math.PI*2);c.fill();
   c.textAlign='center';c.font='bold 24px Segoe UI';c.fillStyle='#fff';c.fillText('Z',0,8);c.restore();
   c.save();c.scale(2,2);player(c,106,106,0);c.restore();
 }
 let x=500,z=-575,zoom=1,scale=1,w=0,h=0,drag=null;
 // What the big map shows: the chips above it. The guide and a new opening bring everything back.
 const shown={races:true,shops:true,places:true},chips=[...$('layers').children];let standAt=[];
 function paint(){
   if($('map').hidden)return;
   const all=[pins,races];if(!followed){if(!shown.shops)pins=[];if(!shown.races)races=[]}
   try{draw()}finally{[pins,races]=all}
 }
 function draw(){
   const dpr=Math.min(devicePixelRatio,2);
   w=big.clientWidth;h=big.clientHeight;
   big.width=Math.round(w*dpr);big.height=Math.round(h*dpr);
   scale=zoom*Math.min(w/4200,h/4050);
   const c=big.getContext('2d');
   c.scale(dpr,dpr);c.translate(w/2,h/2);
   c.save();c.scale(scale,scale);c.translate(-x,-z);
   c.fillStyle=far;c.fillRect(x-w/scale,z-h/scale,2*w/scale,2*h/scale);c.fillStyle=land;c.fillRect(X0,Z0,X1-X0,Z1-Z0);
   {const g=scale>.6?100:500,a=x-w/2/scale,b=z-h/2/scale;c.fillStyle='#ff8fd012';for(let q=Math.ceil(a/g)*g;q<a+w/scale;q+=g)c.fillRect(q,b,1/scale,h/scale);for(let q=Math.ceil(b/g)*g;q<b+h/scale;q+=g)c.fillRect(a,q,w/scale,1/scale)}
   roads(c,x,z,w/(2*scale),h/(2*scale),scale,true);line(c,scale);
   // Where the land ends it sinks into the dark, without an edge.
   for(const [a,b,A,B] of [[X0,0,X0+500,0],[X1,0,X1-500,0],[0,Z0,0,Z0+500],[0,Z1,0,Z1-500]]){
     const g=c.createLinearGradient(a,b,A,B);g.addColorStop(0,far);g.addColorStop(1,far+'00');c.fillStyle=g;
     c.fillRect(Math.min(a||X0,A||X0)-1,Math.min(b||Z0,B||Z0)-1,A===a?X1-X0+2:502,B===b?Z1-Z0+2:502);
   }
   c.restore();
   c.textAlign='center';
   // Keep the map legible by limiting the number of labels in a neighbourhood.
   const taken=places.map(p=>[(p.x-x)*scale,(p.z-z)*scale]);
   const size=zoom<1.6?12:15,stand=standAt=apart(size*2.2);taken.push(...stand);
   const around=followed?[]:signsAt=beside(taken.slice(),size*2.35);if(followed)signsAt=[];taken.push(...around);
   if(zoom>1.3){
     const named=new Set();
     c.font='600 12px Segoe UI';c.lineWidth=3.5;c.strokeStyle=ink;c.fillStyle='#fff';
     for(const r of town.roads)if(r.name&&r.w>4&&!named.has(r.name)){
       const [a,b]=r.p[Math.floor(r.p.length/2)],u=(a-x)*scale,v=(b-z)*scale;
       if(Math.abs(u)>w/2||Math.abs(v)>h/2||taken.some(([a,b])=>Math.abs(a-u)<105&&Math.abs(v-b)<35))continue;
       c.strokeText(r.name,u,v);c.fillText(r.name,u,v);named.add(r.name);taken.push([u,v]);
     }
   }
   if(shown.places||followed)for(let i=0;i<places.length;i++){
     const [a,b]=taken[i];
     c.beginPath();c.arc(a,b,zoom<1.6?9:11,0,Math.PI*2);
     c.fillStyle='#ff2e7e';c.strokeStyle='#fff';c.lineWidth=2;c.fill();c.stroke();
     c.fillStyle='#fff';c.font='bold 12px Segoe UI';c.fillText(i+1,a,b+4);
   }
   pins.forEach((p,i)=>shopPin(c,...stand[i],size,p.type,0,p.shut));
   around.forEach(([u,v],i)=>{if(races[i]!==chosen)drawSign(c,u,v,size*1.22,races[i].kind,races[i])});
   {const i=around.length?races.indexOf(chosen):-1;if(i>=0){drawSign(c,...around[i],size*1.75,chosen.kind,{...chosen,chosen:true});placePop(...around[i])}}
   if(zoom>1.5&&!followed){
     c.textAlign='center';c.font='600 12px Segoe UI';c.lineWidth=3.5;c.strokeStyle=ink;c.fillStyle='#fff';
     // A name that would run over another name or a pin waits until the map is nearer.
     const written=[];
     pins.forEach((p,i)=>{
       const [u,v]=[stand[i][0],stand[i][1]+size+15],name=zoom<4?p.short:p.name,half=c.measureText(name).width/2;
       if(written.some(([a,b,w])=>Math.abs(a-u)<w+half+6&&Math.abs(b-v)<15)||taken.some(([a,b],j)=>j!==places.length+i&&j<places.length+pins.length&&Math.abs(a-u)<half+size&&Math.abs(b-v+4)<size+7))return;
       c.strokeText(name,u,v);c.fillText(name,u,v);written.push([u,v,half]);
     });
     // The races are named last: a workshop is looked for more often.
     if(zoom>3)races.forEach((p,i)=>{
       const [u,v]=[around[i][0],around[i][1]+size+17],half=c.measureText(p.event.name).width/2;
       if(p===chosen||written.some(([a,b,w])=>Math.abs(a-u)<w+half+6&&Math.abs(b-v)<15)||taken.some(([a,b])=>b!==around[i][1]&&Math.abs(a-u)<half+size&&Math.abs(b-v+4)<size+7))return;
       c.strokeText(p.event.name,u,v);c.fillStyle='#dedee0';c.fillText(p.event.name,u,v);written.push([u,v,half]);
     });
   }
   if(goal){
     const u=(goal.x-x)*scale,v=(goal.z-z)*scale;
     pin(c,u,v,6);c.fillStyle='#aafff7';c.lineWidth=4;c.strokeStyle='#262629';
     c.font='bold 13px Segoe UI';c.strokeText(goal.address,u,v-14);c.fillText(goal.address,u,v-14);
   }
   player(c,(car.x-x)*scale,(car.z-z)*scale,car.dir);
   const metres=[1000,500,200,100,50,20,10].find(d=>d*scale<=Math.min(w*.31,132))||10;
   const length=metres*scale,span=Math.max(58,length+16);
   // Keep the scale clear of the airfield pin on narrow screens.
   const crowded=taken.some(([a,b])=>a>=-w/2&&a<-w/2+span+21&&b>h/2-60&&b<=h/2);
   c.translate(crowded?w/2-span-62-covered():18-w/2,h/2-21);
   c.fillStyle='#160d2ed0';c.fillRect(-8,-28,span,39);
   c.strokeStyle=c.fillStyle='#f0f3f5';c.lineWidth=2;
   path(c,[[0,-5],[0,0],[length,0],[length,-5]]);c.stroke();
   c.font='600 12px Segoe UI';c.textAlign='left';c.fillText(metres===1000?'1 km':metres+' m',0,-11);
   followed?.forEach((p,i)=>{rings.children[i].style.transform='translate('+(w/2+(p.x-x)*scale).toFixed(1)+'px,'+(h/2+(p.z-z)*scale).toFixed(1)+'px)'});
 }
 function enlarge(f,u=0,v=0){
  fly=null;
  const n=clamp(zoom*f,ALL,18);
  x=clamp(x+u/scale*(1-zoom/n),X0,X1);z=clamp(z+v/scale*(1-zoom/n),Z0,Z1);
  zoom=n;if(n===ALL)({x,z}=aside({x:(X0+X1)/2,z:(Z0+Z1)/2,zoom:n}));paint();
 }
 $('plus').onclick=()=>enlarge(1.6);$('minus').onclick=()=>enlarge(1/1.6);
 big.onwheel=e=>{e.preventDefault();enlarge(e.deltaY<0?1.32:1/1.32,e.offsetX-w/2,e.offsetY-h/2)};
 // One finger moves the map, two bring it nearer. `drag.pan`: this was no click.
 const fingers=new Map(),tip=$('mapTip');let pinch=null;
 const spread=()=>{const [a,b]=[...fingers.values()];return {d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,u:(a[0]+b[0])/2,v:(a[1]+b[1])/2}};
 big.onpointerdown=e=>{
   if(e.button)return;big.setPointerCapture(e.pointerId);tip.hidden=true;
   fingers.set(e.pointerId,[e.offsetX,e.offsetY]);drag={u:e.offsetX,v:e.offsetY,x,z,pan:fingers.size>1};
   pinch=fingers.size===2?spread():null;
 };
 big.onpointermove=e=>{
   if(!drag)return hover(e);
   if(fingers.has(e.pointerId))fingers.set(e.pointerId,[e.offsetX,e.offsetY]);
   if(pinch){
     const now=spread();x=clamp(x-(now.u-pinch.u)/scale,X0,X1);z=clamp(z-(now.v-pinch.v)/scale,Z0,Z1);
     enlarge(now.d/pinch.d,now.u-w/2,now.v-h/2);pinch=now;return;
   }
   const du=e.offsetX-drag.u,dv=e.offsetY-drag.v;
   if(Math.hypot(du,dv)>4)drag.pan=true;
   if(drag.pan){fly=null;x=clamp(drag.x-du/scale,X0,X1);z=clamp(drag.z-dv/scale,Z0,Z1);paint()}
 };
 /** The finger that stays goes on moving the map from where it is. */
 const lift=e=>{fingers.delete(e.pointerId);pinch=null;const rest=[...fingers.values()][0];if(rest)drag={u:rest[0],v:rest[1],x,z,pan:true};return !!rest};
 big.onpointercancel=e=>{if(!lift(e))drag=null};
 big.onpointerleave=()=>{tip.hidden=true};
 /** What lies under the mouse, in words beside it. */
 function hover(e){
   if(e.pointerType==='touch')return;
   const a=e.offsetX-w/2,b=e.offsetY-h/2,near=(list,far)=>{let i=-1;list.forEach(([u,v],k)=>{const d=Math.hypot(u-a,v-b);if(d<far){far=d;i=k}});return i};
   const r=shown.races?near(signsAt,18):-1,p=near(standAt,16),q=shown.places?near(places.map(p=>[(p.x-x)*scale,(p.z-z)*scale]),11):-1;
   let name='',what='';
   if(r>=0){name=races[r].event.name;what=races[r].shut?'Sacīkste, vēl slēgta':'Sacīkste'}
   else if(p>=0&&shown.shops){name=pins[p].name;what=pins[p].shut?'Vēl slēgts':'Braukt turp'}
   else if(q>=0){name=places[q].name;what='Braukt turp'}
   else{const c=closest(x+a/scale,z+b/scale,true);if(c.d*scale<14){name=c.s?.r?.name||'Ceļš';what='Sākt šeit'}}
   tip.hidden=!name;big.style.cursor=name?'pointer':'';if(!name)return;
   tip.innerHTML='<b></b><small></small>';tip.firstChild.textContent=name;tip.lastChild.textContent=what;
   tip.style.transform='translate('+Math.round(clamp(e.offsetX+16,6,w-tip.offsetWidth-6))+'px,'+Math.round(clamp(e.offsetY+18,6,h-tip.offsetHeight-6))+'px)';
 }
 for(const b of chips)b.onclick=()=>{const k=b.dataset.layer;shown[k]=!shown[k];b.setAttribute('aria-pressed',String(shown[k]));if(k==='races'&&chosen)choose(null);else paint()};
 const layersOn=()=>{for(const b of chips){shown[b.dataset.layer]=true;b.setAttribute('aria-pressed','true')}};
 $('locate').onclick=()=>{fly=null;x=clamp(car.x,X0,X1);z=clamp(car.z,Z0,Z1);zoom=Math.max(zoom,4);paint()};
 big.onpointerup=e=>{
   if(!drag||lift(e))return;
   const pan=drag.pan;drag=null;if(pan)return;
   // The nearest sign under the finger. With a card open a click elsewhere only closes it.
   {
     const a=e.offsetX-w/2,b=e.offsetY-h/2;let near=null,least=e.pointerType==='touch'?24:18;
     signsAt.forEach(([u,v],i)=>{const d=Math.hypot(u-a,v-b);if(d<least){least=d;near=races[i]}});
     if(near||chosen)return choose(near===chosen?null:near);
   }
   const u=x+(e.offsetX-w/2)/scale,v=z+(e.offsetY-h/2)/scale;
   const spot=shown.places&&places.find(p=>Math.hypot(p.x-u,p.z-v)<11/scale);
   if(spot)return go(spot);
   if(onAirfield(u,v))return go({x:u,z:v,name:airfieldStart.name});
   const q=closest(u,v,true);
   if(q.d*scale<28)go({x:q.x,z:q.z});else enlarge(1.65,e.offsetX-w/2,e.offsetY-h/2);
 };
 const names=Object.keys(streetLengths);
 const select=$('streets');
 for(const name of names.sort((a,b)=>a.localeCompare(b,'lv'))){
   if(streetStart(name))select.add(new Option(name+' · '+Math.round(streetLengths[name])+' m',name));
 }
 select.onchange=()=>{
   const spot=streetStart(select.value);select.selectedIndex=0;
   if(spot)go(spot);
 };
 const address=$('address'),namesByKey=new Map();
 const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+iela\s+/,' ').replace(/\s+/g,' ');
 const sort=new Intl.Collator('lv',{numeric:true});
 for(const name of [...addresses.keys()].sort(sort.compare)){
   $('houses').append(new Option(name,name));namesByKey.set(normalize(name),name);
 }
 // One box for everything there is on the map. Names that begin with the words come first.
 const hits=$('hits'),near=p=>{const q=closest(p.x,p.z,true);return {x:q.x,z:q.z}};
 function search(text){
   const want=normalize(text);if(!want)return [];
   const found=[],add=(name,kind,run)=>{const n=normalize(name),i=n.indexOf(want);if(i>=0)found.push({name,kind,run,rank:i===0?0:n[i-1]===' '?1:2})};
   for(const p of places)add(p.name,'Vieta',()=>go(p));
   for(const p of pins)add(p.name,p.shut?'Darbnīca, slēgta':'Darbnīca',()=>go(near(p)));
   for(const s of races)add(s.event.name,s.shut?'Sacīkste, slēgta':'Sacīkste',()=>{raceList.value=s.id;raceList.onchange()});
   for(const name of names)if(streetStart(name))add(name,'Iela',()=>go(streetStart(name)));
   found.sort((a,b)=>a.rank-b.rank);
   if(/\d/.test(want)||found.length<7)for(const [n,name] of namesByKey)if(n.startsWith(want)&&found.length<40)found.push({name,kind:'Adrese',run:()=>drive(name)});
   return found.slice(0,7);
 }
 function list(){
   const found=search(address.value);hits.hidden=!found.length;
   hits.replaceChildren(...found.map(f=>{const b=document.createElement('button'),n=document.createElement('b'),k=document.createElement('small');b.type='button';n.textContent=f.name;k.textContent=f.kind;b.append(n,k);b.onclick=()=>{address.value='';hits.hidden=true;f.run()};return b}));
 }
 address.oninput=()=>{address.setCustomValidity('');list()};
 $('find').onsubmit=e=>{
   e.preventDefault();
   const name=namesByKey.get(normalize(address.value)),first=name?null:search(address.value)[0];
   if(first){address.value='';hits.hidden=true;return first.run()}
   drive(name);
 };
 function drive(name){
   const spot=addressStart(name);
   if(!spot){
     address.setCustomValidity(name?'Tuvumā nav drošas starta vietas.':'Tāda nav. Pamēģini, piemēram, Aizputes iela 16.');
     address.reportValidity();return;
   }
   address.value='';hits.hidden=true;go(spot);
 }
 places.forEach((p,i)=>{
   const b=document.createElement('button');
   b.innerHTML='<span>'+(i+1)+'</span><b>'+p.name+'</b><em></em>';
   b.onclick=()=>go(p);$('destinations').append(b);
 });
 /** A small picture of a race course that fills the canvas, or of the streets round a single point. `start` is for an outline, which has no ends. */
 function sketch(canvas,p,start=null){
   const c=canvas.getContext('2d'),W=canvas.width,Z=canvas.height,[a,b,A,B]=p.length>1?aabb(p):[p[0][0]-420,p[0][1]-420,p[0][0]+420,p[0][1]+420],scale=Math.min((W-70)/(A-a),(Z-70)/(B-b),1.6);
   c.setTransform(1,0,0,1,0,0);c.fillStyle=land;c.fillRect(0,0,W,Z);
   c.save();c.translate(W/2,Z/2);c.scale(scale,scale);c.translate(-(a+A)/2,-(b+B)/2);
   roads(c,(a+A)/2,(b+B)/2,W/2/scale,Z/2/scale,scale,false);stroke(c,p,'#17171a',11/scale);stroke(c,p,'#fff04a',6/scale);c.restore();
   const at=([x,z])=>[W/2+(x-(a+A)/2)*scale,Z/2+(z-(b+B)/2)*scale];
   for(const [q,colour] of start?[[start,'#ffbf56']]:[[p.at(-1),'#fff'],[p[0],'#ffbf56']]){const [u,v]=at(q);c.beginPath();c.arc(u,v,9,0,7);c.fillStyle=colour;c.fill();c.strokeStyle='#1c1c1f';c.lineWidth=3;c.stroke()}
 }
 /** The whole town, or both the car and the goal. */
 function whole(){
   if(!goal)return aside(car.z>-2500&&car.x>-1500?{x:500,z:-575,zoom:.9}:{x:(X0+X1)/2,z:(Z0+Z1)/2,zoom:ALL});
   return aside({x:(goal.x+car.x)/2,z:(goal.z+car.z)/2,zoom:clamp(Math.min(4200/(Math.abs(goal.x-car.x)*1.35+1),4050/(Math.abs(goal.z-car.z)*1.35+1)),ALL,7)});
 }
 /** The same view, in the middle of what the panel leaves free. */
 function aside(v){const one=v.zoom*Math.min(big.clientWidth/4200,big.clientHeight/4050);return one?{...v,x:v.x+covered()/2/one,z:v.z-($('map').querySelector('.head').offsetHeight*.2)/one}:v}
 /** Where all these places are in view, their names beside them. Two next to each other are looked at from nearer. */
 function sight(list){
   const [a,b,A,B]=aabb(list.map(p=>[p.x,p.z])),one=Math.min(w/4200,h/4050),name=42+8*Math.max(...list.map(p=>p.short.length));
   const gap=Math.min(...list.flatMap((p,i)=>list.slice(0,i).map(q=>Math.hypot(p.x-q.x,p.z-q.z))));
   const zoom=clamp(Math.min(Math.max(90,w-50-name)/(A-a+1),Math.max(90,h-120)/(B-b+1),Math.max(.62,Number.isFinite(gap)?44/gap:0))/one,ALL,18);
   return {x:(a+A)/2+(name-50)/2/(zoom*one),z:(b+B)/2,zoom};
 }
 /** One frame of the open map with the guide at these places, or at none: then it goes back to where it began. */
 function follow(list,dt){
   if(list!==followed){
     followed=list;rings.replaceChildren(...(list||[]).map(p=>{const e=document.createElement('div'),b=document.createElement('b');b.textContent=p.short;e.append(document.createElement('i'),b);return e}));
     w=big.clientWidth;h=big.clientHeight;fly=list?sight(list):whole();
   }else if(!fly)return;
   // Eased, and the zoom by its logarithm, so that near and far take the same time. Whoever drags or zooms himself stops it.
   const k=calm?1:1-Math.exp(-dt*4),n=Math.exp(Math.log(zoom)+(Math.log(fly.zoom)-Math.log(zoom))*k);
   x+=(fly.x-x)*k;z+=(fly.z-z)*k;zoom=n;
   if(Math.hypot(fly.x-x,fly.z-z)*zoom*Math.min(w/4200,h/4050)<.5&&Math.abs(Math.log(fly.zoom/zoom))<.004){({x,z,zoom}=fly);fly=null}
   paint();
 }
 return {radar,paint,mark,sketch,follow,get goal(){return goal},pins(list){pins=list;marked=-1},
 /** The races, spots of race-spots.js with {shut,won}, and `tell(spot,box)`, which fills the card of one. */
 races(list,tell){
   races=list;told=tell;marked=-1;
   raceList.hidden=!list.length;raceList.replaceChildren(new Option('Sacīkstes · '+list.filter(s=>!s.shut).length+' no '+list.length+' vaļā',''),...list.map(s=>new Option(s.event.name+(s.shut?' · slēgta':s.won?' · uzvarēta':''),s.id)));
 },course(p){course=p;mx=Infinity;marked=-1},open(){
   ({x,z,zoom}=whole());followed=fly=chosen=drag=pinch=null;fingers.clear();layersOn();address.value='';address.setCustomValidity('');hits.hidden=tip.hidden=true;
   [...$('destinations').children].forEach((b,i)=>{const d=Math.hypot(places[i].x-car.x,places[i].z-car.z);b.querySelector('em').textContent=d<950?Math.round(d/10)*10+' m':(d/1000).toFixed(1).replace('.',',')+' km'});
   pop.hidden=true;raceList.value='';rings.replaceChildren();
   paint();
 }};
}
