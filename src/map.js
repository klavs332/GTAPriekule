import {schoolTrack,trackWidth,trackBox,stadiumPads} from './stadium.js';
import {DOING} from './net.js';
import {badgeLook} from './name-badge.js';
import {iceLoop,iceWidth} from './gramzda-ice.js';
import {town,quarry,places,car,route,points,closest,overlaps,aabb,onAirfield,airfieldBox,streetStart,addresses,addressStart,streetLengths} from './town.js';
import {airfieldPads,airfieldStart,runway,runwayWidth,runwayLength} from './airfield.js';
import {grid,joker} from './ligo.js';
import {clamp} from './height.js';
import {extent,photoEast,townSouth,inBunka,atGramzda,inPurmsati,localityAt} from './extent.js';
import {calm} from './device.js';
import {drawSign,signSVG} from './race-kinds.js';
import {wayTo} from './routes.js';
import {paved} from './paving.js';
const $=id=>document.getElementById(id);
// At zoom 1 the map shows the town, at ALL also the country round it.
const [X0,Z0,X1,Z1]=extent,ALL=Math.min(4200/(X1-X0+200),4050/(Z1-Z0+200));
const amber='#ffc05b',ink='#1b1b1e',land='#343437',far='#1b1b1e',main='#f0f3f5';
const zones=town.zones.map(([k,p])=>({k,p,box:aabb(p)}));
const water=town.streams.map(([p,w])=>({p,w,box:aabb(p)}));
// The asphalt in front of the old station joins the gravel lane over the rails to Raiņa iela. The other paving lies along streets that are drawn anyway.
const stationYard=paved.find(a=>overlaps(a.box,445,-470,445,-470));
const airfield={box:airfieldBox};
const [strip,...aprons]=airfieldPads;
const colors={forest:'#264030',wood:'#264030',scrub:'#27382f',park:'#33503c',water:'#34779b',grass:'#2e4135',industrial:'#3e3e41',residential:'#3c3c3f',pitch:'#3a5742'};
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
/** The streets around [x,z] at once, or a part at a time. */
function roads(...a){for(const _ of streets(...a));}
function*streets(c,x,z,w,h,scale,all){
 const near=r=>overlaps(r.box,x-w,z-h,x+w,z+h);
 c.lineJoin=c.lineCap='round';
 const fill=(p,col)=>{path(c,p);c.fillStyle=col;c.fill()};
 for(const a of zones)if(colors[a.k]&&near(a)){
   if(a.p===quarry){fill(a.p,'#88a4b5');stroke(c,iceLoop,'#d7f4ff',iceWidth)}
   else fill(a.p,colors[a.k]);
 }
 for(const a of water)if(near(a))stroke(c,a.p,a.w?'#4384a3':'#6e6e71',Math.max(1.7/scale,a.w*1.25));
 if(near(airfield))airfieldPlan(c,scale);
 if(scale>.08&&near({box:trackBox})){
   stroke(c,schoolTrack,'#d85849',Math.max(trackWidth,1.4/scale));
   if(scale>.38)for(const {p,type} of stadiumPads)fill(p,type?'#c6a68a':'#d85849');
 }
 yield;
 if(scale>.38){
   // Near by the houses stand up: a dark wall below each roof.
   const roofs=new Path2D;for(const b of town.buildings)if(near(b)){b.p.forEach(([u,v],i)=>i?roofs.lineTo(u,v):roofs.moveTo(u,v));roofs.closePath()}
   const up=all?Math.min(7,3.5/scale):0;
   if(up){c.fillStyle='#161618';for(const k of [1,.5]){c.save();c.translate(up*.7*k,up*k);c.fill(roofs);c.restore()}}
   c.fillStyle='#69696d';c.fill(roofs);
 }
 yield;
 if(all){c.setLineDash([6/scale,6/scale]);stroke(c,town.border,'#f3d9ac42',1/scale);c.setLineDash([])}
 if(near(stationYard))fill(stationYard.rings[0],'#8f8f92');
 for(let i=0;i<3;i++)for(const r of town.roads)if(near(r)&&r.w>2&&(r.real>=6?2:r.real>=4.5?1:0)===i){
   const line=Math.max([1.2,2.4,3.8][i]/scale,r.w);
   stroke(c,r.p,r.dirt?'#ab8669':['#8f8f92','#c9c9cb',main][i],line);
 }
 yield;
 if(scale>1.2)for(const o of town.corners)if(near(o)){const r=o.roads[o.roads[0].real>o.roads[1].real?1:0];fill(o.shape,o.dirt?'#ab8669':r.real>=6?main:r.real>=4.5?'#c9c9cb':'#8f8f92')}
 stroke(c,route,amber,Math.max(4/scale,10));
 stroke(c,grid,amber,Math.max(4/scale,14));
 stroke(c,joker,'#65dbec',Math.max(3/scale,9));
}
function player(c,x,z,ang){
 c.save();c.translate(x,z);c.rotate(ang);
 c.fillStyle='#ff5f1f';c.strokeStyle='#fff';c.lineWidth=3;c.lineJoin='round';
 path(c,[[0,-14],[10,10],[0,6],[-10,10]]);c.closePath();
 c.stroke();c.fill();c.restore();
}
/** What the panel beside the big map covers of it, in pixels. */
const covered=()=>{const s=document.querySelector('.stops');return s.offsetWidth&&getComputedStyle(s).position==='absolute'?s.offsetWidth+14:0};
/** `host`: {visit(pin): takes him straight into an open shop, aim(place): makes it the goal, there(name): he has come to the goal he chose, focus(button): the mark of the pad goes there}. */
export function cartography(go,host){
 const mini=$('mini'),big=$('full');let base=document.createElement('canvas'),spare=document.createElement('canvas');
 base.width=base.height=spare.width=spare.height=832;
 let mx=Infinity,mz=Infinity,lastX=Infinity,lastZ=Infinity,angle=-12,marked=-1;
 let goal=null,course=null,pins=[];
 const signs={turbo:'#8fd3ff',gatis:'#ff9d7a',degviela:'#a5e08a',placis:'#d9a8ff',krasotava:'#ff9fcb',garazas:'#8fe3c4',riepas:'#f4f1e6',dome:'#ffd27a'};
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
 let races=[],chosen=null,signsAt=[];const pop=$('racePop'),card=$('mapCard');let told=null;
 // What he has picked on the map, {kind,name,what,x,z,spot,run}, and the way there from the car.
 let picked=null,preview=null,cursor=null;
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
/** What there is to pick, by the lines of the legend. */
 const groups={turbo:'shops',gatis:'shops',riepas:'shops',krasotava:'shops',dome:'shops'},titles={races:'Sacīkste',shops:'Darbnīca',placis:'Auto placis',garazas:'Garāža',degviela:'Degviela',places:'Vieta'};
 const items=kind=>kind==='places'?places.map(p=>({kind,name:p.name,x:p.x,z:p.z,run:()=>go(p)}))
   :kind==='races'?races.map(p=>({kind,name:p.event.name,x:p.x,z:p.z,shut:p.shut,spot:p}))
   :pins.filter(p=>(groups[p.type]||p.type)===kind).map(p=>({kind,name:p.name,short:p.short,...p.type==='dome'&&{what:'Personalizētas numurzīmes'},x:p.x,z:p.z,shut:p.shut,type:p.type,r:p.r,run:()=>p.shut?go(near(p)):host.visit(p)}));
 const far2=p=>Math.hypot(p.x-car.x,p.z-car.z),byWay=list=>[...list].sort((a,b)=>far2(a)-far2(b)),metres=d=>d<950?Math.round(d/10)*10+' m':(d/1000).toFixed(1).replace('.',',')+' km';
 const long=p=>p.slice(1).reduce((n,q,i)=>n+Math.hypot(q[0]-p[i][0],q[1]-p[i][1]),0);
 /** Opens the card of one place, or closes it with null. `come`: the map flies there. */
 function pick(t,come=false){
   stopAim();picked=t;chosen=t?.spot||null;card.hidden=pop.hidden=!t;preview=t?wayTo(car,t):null;
   if(t){
     if(t.spot)told(t.spot,pop);else tell(t);
     const list=t.kind?byWay(items(t.kind)):[],i=list.findIndex(o=>o.name===t.name&&o.x===t.x);
     $('mapStep').hidden=list.length<2;$('mapStep').children[1].textContent=titles[t.kind]+' '+(i+1)+' no '+list.length;
     $('stepBack').onclick=()=>pick(list[(i+list.length-1)%list.length],true);$('stepOn').onclick=()=>pick(list[(i+1)%list.length],true);
     const low=card.classList.toggle('low',big.clientWidth<=520);
     if(come||low){
       const to=Math.max(zoom,3),v=aside({x:t.x,z:t.z,zoom:to}),one=to*Math.min(big.clientWidth/4200,big.clientHeight/4050)||1;
       fly={...v,x:clamp(v.x-(low?0:120/one),X0-900,X1+900),z:clamp(t.z+(low?big.clientHeight*.07/one:0),Z0-900,Z1+900)};
     }
   }
   paint();
 }
 /** The card of a place that is no race. */
 function tell(t){
   const el=(tag,text,cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e};
   const head=el('div','','raceHead'),words=el('div',''),d=preview&&long(preview),dl=document.createElement('dl');
   head.innerHTML='<i class="tile"><svg><use href="#'+(t.shut?'lock':t.type||'spot')+'-icon"/></svg></i>';if(t.type&&!t.shut)head.firstChild.style.cssText='color:#1e1e21;background:'+signs[t.type];
   words.append(el('b',t.name),el('small',t.what||titles[t.kind]));head.append(words);dl.append(el('dt',d?'Pa ceļu':'Taisnā līnijā'),el('dd',metres(d||far2(t))));pop.replaceChildren(head,dl);
   if(t.shut)pop.append(el('p','Vēl slēgts. Atvērsies karjerā.'));
   const button=(text,run,cls)=>{const b=el('button',text,cls);b.onclick=run;pop.append(b)};
   if(goal?.mine&&goal.x===t.x&&goal.z===t.z)button('Noņemt mērķi',()=>{mark(null);pick(null)},'gold');
   else button('Atzīmēt kā mērķi',()=>host.aim({x:t.x,z:t.z,r:t.r||12,name:t.name,short:t.short}),'gold');
   button('Teleportēties',t.run);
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
 const line=(c,scale)=>{if(course){stroke(c,course,'#17171a',Math.max(9/scale,8));stroke(c,course,'#ff5f1f',Math.max(5/scale,5))}};
 let trace=null,tried=0;
 /** The way to the goal: shorter as he drives, and looked for again when he has left it. */
 function lead(){
   if(!goal||course)return trace=null;
   if(goal.mine&&Math.hypot(goal.x-car.x,goal.z-car.z)<22){const {address}=goal;mark(null);host.there(address);return}
   if(trace){
     let best=0,least=Infinity,at=null;
     for(let i=1;i<Math.min(trace.length,14);i++){
       const [a,b]=trace[i-1],u=trace[i][0]-a,v=trace[i][1]-b,t=clamp(((car.x-a)*u+(car.z-b)*v)/(u*u+v*v||1),0,1),d=Math.hypot(a+u*t-car.x,b+v*t-car.z);
       if(d<least-.01){least=d;best=i;at=[a+u*t,b+v*t]}
     }
     if(least<30){trace=[at,...trace.slice(best)];return}
   }
   const now=performance.now();if(trace===null||now-tried>1500){tried=now;trace=wayTo(car,goal)||[]}
 }
 function mark(b){
   goal=b||null;trace=null;
   marked=-1;
 }
 function pin(c,x,z,r){
   c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fillStyle='#24dcc9';c.fill();
   c.strokeStyle='#212124';c.lineWidth=r*.21;c.stroke();
 }
 // The places the guide speaks of: the picture flies there and rings stand round them, see follow().
 let followed=null,fly=null;const rings=$('rings');
 let coming=null,drawn=-1e9;
 function*renew(x,z,scale){
   const c=spare.getContext('2d'),way=course;c.setTransform(1,0,0,1,0,0);c.fillStyle=land;c.fillRect(0,0,832,832);
   c.translate(416,416);c.scale(scale,scale);c.translate(-x,-z);
   for(const _ of streets(c,x,z,230,230,scale,false))yield;
   line(c,scale);
   if(way!==course)return; // another race has begun meanwhile
   [base,spare]=[spare,base];mx=x;mz=z;
 }
 // The letter of the north is written once: looking up its font took longer than all the rest of the small map.
 const north=document.createElement('canvas');north.width=north.height=80;
 {const c=north.getContext('2d');c.scale(2,2);c.textAlign='center';c.font='bold 24px Segoe UI';c.fillStyle='#fff';c.fillText('Z',20,28)}
 function radar(next,others=[],force=others.length>0){
   const {x,z,dir}=car,scale=1.86;
   const shift=Math.hypot(x-mx,z-mz);
   if(!force&&marked===next&&Math.hypot(x-lastX,z-lastZ)<.075&&angle===dir)return;
   // Thirty times a second is smooth for a picture this small, whatever the screen can do.
   const now=performance.now(),jumped=(x-lastX)**2+(z-lastZ)**2>25;
   if(marked===next&&!jumped&&shift<=75&&now-drawn<30)return;
   drawn=now;marked=next;angle=dir;lastX=x;lastZ=z;
   // The streets ahead are painted on a second canvas, a part at a time, before the first one ends.
   if(shift>75){coming=null;for(const _ of renew(x,z,scale));}
   else if(coming){if(coming.next().done)coming=null}
   else if(shift>40)coming=renew(x,z,scale);
   const c=mini.getContext('2d');
   c.save();c.translate(212,212);c.rotate(-dir);
   c.drawImage(base,(mx-x)*scale-416,(mz-z)*scale-416);
   if(!next)lead();
   // For the navigation screen in a car, see e90-screen.js.
   mini.way=next?{gate:next.at||points[next]}:goal&&trace?.length>1?{route:trace,name:goal.address||''}:null;
   if(trace?.length>1&&!next){
    // Only the part of the way that the small map can show.
    c.lineJoin=c.lineCap='round';c.beginPath();
    for(let i=1,on=false;i<trace.length;i++){
     const a=(trace[i-1][0]-x)*scale,b=(trace[i-1][1]-z)*scale,u=(trace[i][0]-x)*scale,v=(trace[i][1]-z)*scale;
     if(Math.min(a,u)>240||Math.max(a,u)<-240||Math.min(b,v)>240||Math.max(b,v)<-240){on=false;continue}
     if(!on)c.moveTo(a,b);c.lineTo(u,v);on=true;
    }
    c.strokeStyle=ink;c.lineWidth=13;c.stroke();c.strokeStyle='#ff5f1f';c.lineWidth=7;c.stroke();
   }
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
   c.drawImage(north,-20,-20,40,40);c.restore();
   c.save();c.scale(2,2);player(c,106,106,0);c.restore();
 }
 let x=500,z=-575,zoom=1,scale=1,w=0,h=0,drag=null;
 // What the big map shows: everything, or only the kind that is open in the legend.
 let only=null,standAt=[],pinsNow=[],racesNow=[];
 // Update drivers independently of the expensive street drawing while the map is open.
 const layer=document.createElement('canvas');
 layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 big.after(layer);
 let lastLive=-Infinity;
 function live(now){
   if(now-lastLive<100)return;
   lastLive=now;
   const drivers=host.drivers?.()||[];
   if(!drivers.length||!w||!h){layer.hidden=true;return}
   layer.hidden=false;
   if(layer.width!==big.width||layer.height!==big.height){layer.width=big.width;layer.height=big.height}
   const c=layer.getContext('2d');
   c.setTransform(big.width/w,0,0,big.height/h,0,0);c.clearRect(0,0,w,h);
   c.font='bold 13px Segoe UI,sans-serif';c.textAlign='center';
   const labels=[];
   for(const p of drivers){
     const u=(p.x-x)*scale+w/2,v=(p.z-z)*scale+h/2;
     if(u<0||u>w||v<0||v>h)continue;
     const color=p.me?'#ff8b49':DOING[p.doing]?.color||'#57c7ff';
     if(!p.me){
       c.beginPath();c.arc(u,v,6,0,Math.PI*2);c.fillStyle=color;c.fill();
       c.strokeStyle=ink;c.lineWidth=2;c.stroke();
     }
     const name=p.name||(p.me?'Tu':'Spēlētājs'),look=badgeLook(p.badge),badge=look?look.wide+5:0;
     const r=Math.min(88,c.measureText(name).width/2+9)+badge/2;
     const a=clamp(u,r+2,w-r-2),start=v-(p.me?31:23);
     let b=start;
     // Stack neighbours and connect each label to its actual position.
     const busy=()=>labels.some(q=>Math.abs(q.a-a)<q.r+r+3&&Math.abs(q.b-b)<24);
     while(b>=12&&busy())b-=24;
     if(b<12){b=v+25;while(b<h-12&&busy())b+=24}
     if(b>h-12)b=clamp(start,12,h-12);
     if(b!==start||a!==u){
       c.beginPath();c.moveTo(u,v);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=1.5;c.stroke();
     }
     labels.push({a,b,r,name,color,look,badge});
   }
   for(const {a,b,r,name,color,look,badge} of labels){
     c.beginPath();c.roundRect(a-r,b-10,r*2,21,6);
     c.fillStyle='#141619f5';c.fill();c.strokeStyle=color;c.lineWidth=1.5;c.stroke();
     if(look){
       c.beginPath();c.roundRect(a-r+4,b-7,look.wide,15,3);c.fillStyle=look.fill;c.fill();
       c.fillStyle=look.ink;c.fillText(look.text,a-r+4+look.wide/2,b+5,look.wide-6);
     }
     c.fillStyle=look?look.name:'#fff';c.fillText(name,a+badge/2,b+5,r*2-12-badge);
   }
 }
 function paint(){
   if($('map').hidden)return;
   const all=[pins,races];
   if(only&&!followed){pins=pins.filter(p=>(groups[p.type]||p.type)===only);if(only!=='races')races=chosen?[chosen]:[]}
   try{draw();lastLive=-Infinity;live(performance.now());pinsNow=pins;racesNow=races}finally{[pins,races]=all}
   if(cursor)cross(cursor.u,cursor.v);
   else if(picked)cross((picked.x-x)*scale+w/2,(picked.z-z)*scale+h/2);else cross();
 }
 /** Thin lines across the whole map that meet at this point of it. */
 function cross(u,v){const a=$('aimX'),b=$('aimY');a.hidden=b.hidden=u===undefined;if(u!==undefined){a.style.transform='translateX('+u.toFixed(1)+'px)';b.style.transform='translateY('+v.toFixed(1)+'px)'}}
 function draw(){
   const dpr=Math.min(devicePixelRatio,2);
   w=big.clientWidth;h=big.clientHeight;
   big.width=Math.round(w*dpr);big.height=Math.round(h*dpr);
   scale=zoom*Math.min(w/4200,h/4050);
   const c=big.getContext('2d');
   c.scale(dpr,dpr);c.translate(w/2,h/2);
   c.save();c.scale(scale,scale);c.translate(-x,-z);
   c.fillStyle=far;c.fillRect(x-w/scale,z-h/scale,2*w/scale,2*h/scale);c.fillStyle=land;
   c.fillRect(-3700,-4100,X1+3700,Z1+4100);
   c.fillRect(X0,Z0,-3000-X0,-4500-Z0);
   c.fillRect(-3700,-4500,700,400);
   {const g=scale>.6?100:500,a=x-w/2/scale,b=z-h/2/scale;c.fillStyle='#ffffff0d';for(let q=Math.ceil(a/g)*g;q<a+w/scale;q+=g)c.fillRect(q,b,1/scale,h/scale);for(let q=Math.ceil(b/g)*g;q<b+h/scale;q+=g)c.fillRect(a,q,w/scale,1/scale)}
   roads(c,x,z,w/(2*scale),h/(2*scale),scale,true);line(c,scale);
   if(trace?.length>1&&!course){stroke(c,trace,ink,9/scale);stroke(c,trace,'#ff5f1f',5/scale)}
   if(preview&&picked){c.setLineDash([2/scale,11/scale]);stroke(c,preview,'#fff',5/scale);c.setLineDash([])}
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
   if(!only||only==='places'||followed)for(let i=0;i<places.length;i++){
     const [a,b]=taken[i];
     c.beginPath();c.arc(a,b,zoom<1.6?9:11,0,Math.PI*2);
     c.fillStyle='#d9460a';c.strokeStyle='#fff';c.lineWidth=2;c.fill();c.stroke();
     c.fillStyle='#fff';c.font='bold 12px Segoe UI';c.fillText(i+1,a,b+4);
   }
   pins.forEach((p,i)=>shopPin(c,...stand[i],size,p.type,0,p.shut));
   around.forEach(([u,v],i)=>{if(races[i]!==chosen)drawSign(c,u,v,size*1.22,races[i].kind,races[i])});
   {const i=around.length?races.indexOf(chosen):-1;if(i>=0){drawSign(c,...around[i],size*1.75,chosen.kind,{...chosen,chosen:true})}}
   if(picked&&!chosen){const u=(picked.x-x)*scale,v=(picked.z-z)*scale;c.beginPath();c.arc(u,v,20,0,7);c.strokeStyle=ink;c.lineWidth=7;c.stroke();c.strokeStyle='#fff';c.lineWidth=3;c.stroke();if(!picked.kind){c.beginPath();c.arc(u,v,6,0,7);c.fillStyle='#fff';c.fill()}}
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
   c.fillStyle='#1c1c1fd0';c.fillRect(-8,-28,span,39);
   c.strokeStyle=c.fillStyle='#f0f3f5';c.lineWidth=2;
   path(c,[[0,-5],[0,0],[length,0],[length,-5]]);c.stroke();
   c.font='600 12px Segoe UI';c.textAlign='left';c.fillText(metres===1000?'1 km':metres+' m',0,-11);
   followed?.forEach((p,i)=>{rings.children[i].style.transform='translate('+(w/2+(p.x-x)*scale).toFixed(1)+'px,'+(h/2+(p.z-z)*scale).toFixed(1)+'px)'});
 }
 function enlarge(f,u=cursor?cursor.u-w/2:0,v=cursor?cursor.v-h/2:0){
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
   if(e.button)return;stopAim();big.setPointerCapture(e.pointerId);tip.hidden=true;
   fingers.set(e.pointerId,[e.offsetX,e.offsetY]);drag={u:e.offsetX,v:e.offsetY,x,z,pan:fingers.size>1};
   pinch=fingers.size===2?spread():null;
 };
 big.onpointermove=e=>{
   stopAim();if(!drag)return hover(e);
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
 big.onpointerleave=()=>{if(cursor)return;tip.hidden=true;if(picked)paint();else cross()};
 /** What lies at this point of the map, as an item for pick(), or null. */
 function under(a,b,finger){
   const best=(list,far)=>{let i=-1;list.forEach(([u,v],k)=>{const d=Math.hypot(u-a,v-b);if(d<far){far=d;i=k}});return i},more=finger?7:0;
   const r=best(signsAt,18+more),p=best(standAt,16+more),q=!only||only==='places'?best(places.map(p=>[(p.x-x)*scale,(p.z-z)*scale]),12+more):-1,u=x+a/scale,v=z+b/scale;
   if(r>=0)return items('races').find(t=>t.spot===racesNow[r]);
   if(p>=0){const o=pinsNow[p];return items(groups[o.type]||o.type).find(t=>t.x===o.x&&t.z===o.z)}
   if(q>=0)return items('places')[q];
   if(onAirfield(u,v))return {name:airfieldStart.name,what:'Lidlauks',x:u,z:v,run:()=>go({x:u,z:v,name:airfieldStart.name})};
   const c=closest(u,v,true);
   return c.d<c.s?.r.w/2||c.d*scale<(finger?26:16)?{name:c.s?.r?.name||'Ceļš',what:'Vieta uz ceļa',x:c.x,z:c.z,run:()=>go({x:c.x,z:c.z})}:null;
 }
 function stopAim(){
   if(!cursor)return;
   cursor=null;tip.hidden=true;cross();big.style.cursor='';
 }
 // Move the existing crosshair in canvas pixels. Only redraw the roads when panning.
 function aimPad(pad,dt,pressed){
   if(pad.way||drag||!scale){stopAim();return false}
   // Finger travel is already accumulated between frames, unlike stick velocity.
   const speed=Math.min(w,h)*dt*.9;
   const dx=pad.lookX*speed+(pad.touch?.dx||0)*w/1920,dy=pad.scroll*speed+(pad.touch?.dy||0)*h/1080;
   if(dx||dy){
     fly=null;
     if(picked)pick(null);
     // The list on the right and the bar at the top lie over the map.
     const right=Math.max(w/2,w-covered()-12),top=clamp($('map').querySelector('.head').getBoundingClientRect().bottom-big.getBoundingClientRect().top,12,h/2);
     cursor??={u:right/2,v:h/2};
     const u=cursor.u+dx,v=cursor.v+dy;
     cursor.u=clamp(u,12,right);cursor.v=clamp(v,top,h-12);
     if(u!==cursor.u||v!==cursor.v){
       x=clamp(x+(u-cursor.u)/scale,X0,X1);
       z=clamp(z+(v-cursor.v)/scale,Z0,Z1);
       paint();
     }
   }
   if(!cursor)return false;
   if(pressed.has('b')){stopAim();return false}
   const {u,v}=cursor;
   if(dx||dy||pressed.has('lb')||pressed.has('rb'))hover({offsetX:u,offsetY:v});
   if(pressed.has('a')){
     const t=under(u-w/2,v-h/2);
     if(t){pick(t);host.focus(pop.querySelector('button')||$('stepOn'))}
   }
   return true;
 }
 /** Its name beside the mouse. */
 function hover(e){
   if(e.pointerType==='touch')return;
   const t=under(e.offsetX-w/2,e.offsetY-h/2);cross(e.offsetX,e.offsetY);
   tip.hidden=!t;big.style.cursor=t?'pointer':'';if(!t)return;
   tip.innerHTML='<b></b><small></small>';tip.firstChild.textContent=t.name;tip.lastChild.textContent=(t.what||titles[t.kind])+(t.shut?', vēl slēgta':'');
   tip.style.transform='translate('+Math.round(clamp(e.offsetX+16,6,w-tip.offsetWidth-6))+'px,'+Math.round(clamp(e.offsetY+18,6,h-tip.offsetHeight-6))+'px)';
 }
 // The legend: one kind open at a time, then the map shows only that one and all of it.
 const legend=[...$('legend').children],kinds=legend.filter(d=>d.dataset.kind);
 function fold(){for(const d of legend)d.open=false;only=null}
 function fill(d){
   const kind=d.dataset.kind,list=items(kind),box=d.lastElementChild,order=byWay(list),free=list.filter(t=>!t.shut).length;
   d.hidden=!list.length;d.querySelector('em').textContent=free<list.length?free+' / '+list.length:list.length;
   box.replaceChildren(...list.map(t=>{
     const b=document.createElement('button'),n=document.createElement('b'),m=document.createElement('em');n.textContent=t.name;m.textContent=metres(far2(t));
     if(t.spot){b.innerHTML=signSVG(t.spot.kind,{shut:t.shut,night:t.spot.night,won:t.spot.won});b.dataset.id=t.spot.id;b.classList.toggle('won',!!t.spot.won&&!t.shut);
       // What it pays stands on the right, whether it is done and how far it is under the name.
       const way=m.textContent,line=document.createElement('small');line.textContent=(t.shut?'Slēgta · ':t.spot.won?'✓ Pabeigta · ':'')+way;n.append(line);m.textContent=t.spot.pay}
     else{b.innerHTML='<i class="tile"><svg><use href="#'+(t.shut?'lock':t.type||'spot')+'-icon"/></svg></i>';if(t.type&&!t.shut)b.firstChild.style.cssText='color:#1e1e21;background:'+signs[t.type]}
     b.classList.toggle('shut',!!t.shut);b.style.order=order.indexOf(t);b.append(n,m);b.onclick=()=>{pick(t,true);host.focus(pop.querySelector('button')||$('stepOn'))};return b;
   }));
 }
 for(const d of legend)d.ontoggle=()=>{
   if(d.open){for(const o of legend)if(o!==d)o.open=false;only=d.dataset.kind||null}else if(only===d.dataset.kind)only=null;else return;
   if(picked&&picked.kind!==only)pick(null);
   if(d.open&&only&&!picked){const [a,b,A,B]=aabb(items(only).map(p=>[p.x,p.z])),W=big.clientWidth-covered(),H=big.clientHeight,one=Math.min(big.clientWidth/4200,H/4050);if(one)fly=aside({x:(a+A)/2,z:(b+B)/2,zoom:clamp(Math.min(W*.8/(A-a+1),(H-150)*.85/(B-b+1))/one,ALL,4)})}
   paint();
 };
 $('locate').onclick=()=>{fly=null;x=clamp(car.x,X0,X1);z=clamp(car.z,Z0,Z1);zoom=Math.max(zoom,4);paint()};
 let tapped=0,tapAt=[0,0];
 big.onpointerup=e=>{
   if(!drag||lift(e))return;
   const pan=drag.pan;drag=null;if(pan)return;
   // One click picks, two take him there at once.
   const now=performance.now(),twice=picked&&now-tapped<380&&Math.hypot(e.offsetX-tapAt[0],e.offsetY-tapAt[1])<24;tapped=now;tapAt=[e.offsetX,e.offsetY];
   if(twice){tapped=0;return void(pop.querySelectorAll('button')[1]||pop).click()}
   pick(under(e.offsetX-w/2,e.offsetY-h/2,e.pointerType==='touch'));
 };
 const streetOptions=Object.entries(streetLengths).map(([name,length])=>({name,length}));
 const village=new Map();
 for(const r of town.roads)if(inPurmsati(...r.p[0])&&r.name.endsWith(' iela')){
   village.set(r.name,(village.get(r.name)||0)+long(r.p));
 }
 for(const [name,length] of village)streetOptions.push({name,length,purmsati:true});
 const villageStreets=new Map();
 for(const r of town.roads)if(r.w>4&&(inBunka(...r.p[0])||atGramzda(...r.p[0]))&&r.name?.endsWith(' iela')){
   const [x,z]=r.p[Math.floor(r.p.length/2)],name=localityAt(x,z)+', '+r.name;
   villageStreets.set(name,{name,x,z});
 }
 const address=$('address'),namesByKey=new Map();
 const normalize=s=>s.toLowerCase().replaceAll('.','').replace(/,/g,' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+iela\s+/,' ').replace(/\s+/g,' ');
 const sort=new Intl.Collator('lv',{numeric:true});
 for(const name of [...addresses.keys()].sort(sort.compare)){
   $('houses').append(new Option(name,name));namesByKey.set(normalize(name),name);
 }
 // One box for everything there is on the map. Names that begin with the words come first.
 const hits=$('hits'),near=p=>{const q=closest(p.x,p.z,true);return {x:q.x,z:q.z}};
 function search(text){
   const want=normalize(text);if(!want)return [];
   const found=[],add=(t,run)=>{const n=normalize(t.name),i=n.indexOf(want);if(i>=0)found.push({name:t.name,kind:(t.what||titles[t.kind])+(t.shut?', slēgta':''),run:run||(()=>pick(t,true)),rank:i===0?0:n[i-1]===' '?1:2})};
   for(const kind of Object.keys(titles))for(const t of items(kind))add(t);
   for(const {name,length,purmsati} of streetOptions){
     const p=streetStart(name,purmsati);
     if(p)add({name:purmsati?'Purmsāti, '+name:name,what:'Iela · '+Math.round(length)+' m',x:p.x,z:p.z,run:()=>go(p)});
   }
   for(const p of villageStreets.values())add({...p,what:'Iela',run:()=>go(p)});
   found.sort((a,b)=>a.rank-b.rank);
   if(/\d/.test(want)||found.length<7)for(const [n,name] of namesByKey)if((n.startsWith(want)||n.startsWith('purmsati '+want))&&found.length<40)found.push({name,kind:'Adrese',run:()=>drive(name)});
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
   if(first){address.value='';hits.hidden=true;address.blur();return first.run()}
   drive(name);
 };
 function drive(name){
   const spot=addressStart(name);
   if(!spot){
     address.setCustomValidity(name?'Tuvumā nav drošas starta vietas.':'Tāda nav. Pamēģini, piemēram, Aizputes iela 16.');
     address.reportValidity();return;
   }
   address.value='';hits.hidden=true;address.blur();pick({name,what:'Adrese',x:spot.x,z:spot.z,run:()=>go(spot)},true);
 }
 /** A small picture of a race course that fills the canvas, or of the streets round a single point. `start` is for an outline, which has no ends. */
 /** `names`: the start and the finish are written beside their dots. `way`: a start without a course, an arrow shows this heading. */
 function sketch(canvas,p,start=null,names=false,way=null){
   const c=canvas.getContext('2d'),W=canvas.width,Z=canvas.height,[a,b,A,B]=p.length>1?aabb(p):(r=>[p[0][0]-r,p[0][1]-r,p[0][0]+r,p[0][1]+r])(way===null?420:210),scale=Math.min((W-70)/(A-a),(Z-70)/(B-b),1.6);
   c.setTransform(1,0,0,1,0,0);c.fillStyle=land;c.fillRect(0,0,W,Z);
   c.save();c.translate(W/2,Z/2);c.scale(scale,scale);c.translate(-(a+A)/2,-(b+B)/2);
   roads(c,(a+A)/2,(b+B)/2,W/2/scale,Z/2/scale,scale,false);stroke(c,p,'#17171a',11/scale);stroke(c,p,'#ff5f1f',6/scale);c.restore();
   const at=([x,z])=>[W/2+(x-(a+A)/2)*scale,Z/2+(z-(b+B)/2)*scale];
   if(way!==null){
     const [u,v]=at(p[0]);c.save();c.translate(u,v);c.rotate(way);
     for(const [colour,wide] of [['#17171a',15],['#ff5f1f',8]]){c.strokeStyle=c.fillStyle=colour;c.lineWidth=wide;c.lineJoin='round';c.beginPath();c.moveTo(0,0);c.lineTo(0,-104);c.stroke();c.lineWidth=wide-8;c.beginPath();c.moveTo(-19,-98);c.lineTo(19,-98);c.lineTo(0,-134);c.closePath();c.fill();if(wide>8)c.stroke()}
     c.restore();
   }
   for(const [q,colour] of start?[[start,'#ffbf56']]:[[p.at(-1),'#fff'],[p[0],'#ffbf56']]){const [u,v]=at(q);c.beginPath();c.arc(u,v,9,0,7);c.fillStyle=colour;c.fill();c.strokeStyle='#1c1c1f';c.lineWidth=3;c.stroke()}
   if(!names)return;
   const from=at(start||p[0]),to=way===null?at(p.at(-1)):[from[0]+Math.sin(way)*134,from[1]-Math.cos(way)*134],both=!start&&Math.hypot(to[0]-from[0],to[1]-from[1])>70;
   c.font='600 20px Bahnschrift,"Segoe UI",sans-serif';c.textBaseline='middle';
   for(const [text,[u,v],colour,other] of [['Starts',from,'#ffbf56',to],...both&&way===null?[['Finišs',to,'#fff',from]]:[]]){
     // On the side away from the other one, unless the picture ends there.
     const w=c.measureText(text).width+20,left=((both||way!==null)&&other[0]>u&&u>w+24)||u+w+24>W,x=left?u-w-18:u+18,y=Math.max(20,Math.min(Z-20,v));
     c.fillStyle='#121112e6';c.beginPath();c.roundRect(x,y-16,w,32,5);c.fill();c.fillStyle=colour;c.fillText(text,x+10,y+1);
   }
 }
 /** The whole town, or both the car and the goal. */
 function whole(){
   if(!goal&&(car.x>photoEast||car.z>townSouth||inBunka(car.x,car.z)))return aside({x:car.x,z:car.z,zoom:1.6});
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
 return {radar,paint,live,mark,aimPad,/** Closes the card if one is open. */back(){if(!picked)return false;const {kind}=picked;pick(null);host.focus(kinds.find(d=>d.dataset.kind===kind&&d.open)?.querySelector('.items button')||legend[0].firstElementChild);return true},sketch,follow,get goal(){return goal},pins(list){pins=list;marked=-1},
 /** The races, spots of race-spots.js with {shut,won,pay}, `pay` what the next win brings, and `tell(spot,box)`, which fills the card of one. */
 races(list,tell){
   races=list;told=tell;marked=-1;
 },course(p){course=p;mx=Infinity;marked=-1},open(){
   stopAim();({x,z,zoom}=whole());followed=fly=chosen=picked=preview=drag=pinch=null;fingers.clear();fold();for(const d of kinds)fill(d);address.value='';address.setCustomValidity('');hits.hidden=tip.hidden=true;
   card.hidden=pop.hidden=true;rings.replaceChildren();
   paint();
 }};
}
