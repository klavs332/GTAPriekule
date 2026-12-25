// Blocks of flats in the centre: Uzvaras iela 2 and 6, Zviedru vārtu iela 1 and 3, Vaiņodes iela 1 and 2, with the
// dirt square, the roofless shed and the gardens between them. In all six outlines wall i runs from p[i] on the
// left to p[i+1] on the right, as seen from outside.
import * as T from 'three';
import {dice} from './clear.js';
import {closest} from './town.js';
import {festive} from './season.js';
import {pick} from './device.js';

const RED=0xb97a66,PLINTH=0x8c877e,CEMENT=0xb2aba1,TIN=0x8b949a,WHITE=0xf4f3ec,SOOT=0x3b3633;

// --- Parts the kit does not have ------------------------------------------------------------------------------------
/** A rectangle on a wall with its own piece of a tile: [s left, s right, t bottom, t top]. */
function quad(k,w,a,b,y,Y,v,color,tile=0,[s,S,t,U]=[0,1,1,0],shade=1,far=true){
 const p=(x,h,u,z)=>{const [X,Z]=w.at(x,v);return [X,h,Z,u,z]};
 k.face([p(a,y,s,t),p(b,y,S,t),p(b,Y,S,U),p(a,Y,s,U)],color,tile,shade,far);
}
/** A convex polygon of any number of corners. */
const fan=(k,q,...rest)=>{for(let i=1;i<q.length-1;i+=2)k.face([q[0],q[i],q[i+1],q[i+2]].filter(Boolean),...rest)};
/** Windows of one house. Kinds: one, two, three lights, wood (brown, with a transom). Panes change from flat to flat. */
function glazier(k,seed,{reveal=CEMENT,sill=0xb9b8b2,depth=.14}={}){
 const r=dice(seed),SINGLE=[[7,.36,1],[4,0,.53],[6,0,.53],[7,1,.36]],PAIR=[[7,0,1],[6,0,1],[7,1,0],[7,0,1]],TRIPLE=[[5,0,1],[5,1,0],[8,0,1]];
 return (w,x,y,W,h,kind='two',{color=WHITE,v=0,ledge=sill}={})=>{
  const list={one:SINGLE,two:PAIR,three:TRIPLE,cross:[[4,0,1],[4,1,0]],wood:[[9,0,1],[9,1,0]]}[kind],[id,s,S]=list[Math.floor(r()*list.length)],e=S>s?.003:-.003;
  w.reveal({x,y,w:W,h,depth,color:reveal,v});quad(k,w,x-W/2,x+W/2,y,y+h,v-depth,color,id,[s+e,S-e,.997,.003]);
  { // the sashes, so that they show from across the street
   const V=v-depth+.012,f=.055,tone=kind==='wood'?0x7a5945:color,bar=(a,z,q,Q)=>quad(k,w,a,z,q,Q,V,tone),a=x-W/2,z=x+W/2;
   bar(a,z,y,y+f);bar(a,z,y+h-f,y+h);bar(a,a+f,y+f,y+h-f);bar(z-f,z,y+f,y+h-f);
   for(const t of {two:[id===7?(S>s?.387:.613):.51],three:[.32,.68],cross:[.51],wood:[.32,.68],one:[]}[kind])bar(x-W/2+W*t-f*.7,x-W/2+W*t+f*.7,y+f,y+h-f);
   if(kind==='cross'||kind==='wood')bar(a,z,y+h*.68,y+h*.68+f);
  }
  if(ledge!==null)w.box({x,y:y-.05,v:v-.02,w:W+.14,h:.05,d:.12,color:ledge});
 };
}
const hole=(x,y,w,h)=>({x,y,w,h});
/** Uneven patches on old render: [x, y, half width, half height, colour, tile]. */
function patches(k,w,list){
 const r=dice(Math.round(w.L*977));
 for(const [x,y,a,b,color,tile='stain'] of list){
  const n=14,at=(u,h)=>{const [X,Z]=w.at(u,.012);return [X,h,Z,u/2.13,-h/2.13]},q=[];
  for(let i=0;i<n;i++){const t=i/n*Math.PI*2,m=.7+.4*r();q.push(at(x+Math.cos(t)*a*m,y+Math.sin(t)*b*m))}
  for(let i=0;i<n;i+=2)k.face([at(x,y),q[i],q[i+1],q[(i+2)%n]],color,tile,1,false);
 }
}
/** Fieldstones between x0 and x1 from y0 to y1, over grey mortar. */
function fieldstone(k,w,x0,x1,y0,y1,seed,mortar=0x9d958a){
 const r=dice(seed),tone=[0x8f8578,0x7d7a76,0xa08d7c,0x8a7468,0x99958c,0x6f6c69,0xa3978a];
 w.clad({x0,x1,y0,y1,tile:'stain',color:mortar,v:.012});
 for(let y=y0+.2;y<y1-.1;y+=.4)for(let x=x0+.25+r()*.2;x<x1-.15;x+=.42+.28*r()){
  const a=.17+.11*r(),b=.13+.06*r(),h=y+(r()-.5)*.1,q=[];
  for(let i=0;i<6;i++){const t=i/6*Math.PI*2+r()*.5,[X,Z]=w.at(Math.min(x1,Math.max(x0,x+Math.cos(t)*a)),.022);q.push([X,Math.min(y1,h+Math.sin(t)*b),Z])}
  fan(k,q,tone[Math.floor(r()*tone.length)],0,.86+.2*r(),false);
 }
}

// --- Uzvaras iela 2: pale silicate brick, two staircases with seven rows of glass ------------------------------------
function uzvaras2(k,b){
 const G=k.grade,low=k.low-.5,top=G+9.6,BRICK=0xdad2c6,BAND=0xb7ad9a,BROWN=0x55382f,E=9.6,R=12.31;
 const glass=glazier(k,663360199,{sill:0xa79f90}),FLOORS=[2.1,4.8,7.5].map(y=>G+y),w=k.wall(1),mid=w.L/2,row=[2.45,5.85,9.1,12.4,15.85];
 const both=x=>[x,w.L-x];
 // The side of the entrances.
 const wide=[row[0],row[4]].flatMap(both),narrow=[row[1],row[3]].flatMap(both),stairs=both(row[2]),holes=[];
 for(const y of FLOORS){for(const x of wide)holes.push(hole(x,y,1.75,1.3));for(const x of narrow)holes.push(hole(x,y+.12,1.2,1.18))}
 const rows=[0,1,2,3,4,5,6].map(i=>G+2.95+i*.88);
 w.clad({y0:low,y1:top,holes:[...holes,...stairs.map(x=>hole(x,G-.2,2,9.1))],tile:'brick',color:BRICK});
 for(const h of holes){glass(w,h.x,h.y,h.w,h.h,h.w>1.5?'three':'two');w.panel({x:h.x,y:h.y+h.h,w:h.w+.5,h:.2,v:.008,color:BAND,far:false})}
 for(const x of stairs){
  quad(k,w,x-1,x+1,G-.2,G+8.9,-.2,0xc9c8bc,'plaster',[0,.6,0,-2.8]);
  for(const y of rows)glass(w,x,y,1.94,.6,'three',{v:-.03,ledge:null});
  // Brick piers, a brown closed leaf and an open one, a sheet canopy on two posts.
  const g=Math.max(w.ground(x,1),G-.2),floor=g+.34;
  for(const s of [-1,1])w.box({x:x+s*1.22,y:low,w:.42,h:G+2.5-low,d:.3,color:0xa87061,tile:'brick',far:true});
  quad(k,w,x-1.02,x-.06,floor,G+2.45,.1,0x4a2a26);quad(k,w,x-.06,x+.06,floor,G+2.45,.14,0x6e3430);quad(k,w,x+.06,x+1.02,floor,G+2.45,-.06,0x5d6a4c);
  for(let i=0;i<8;i++)quad(k,w,x-.96+i*.11,x-.94+i*.11,floor+.1,G+2.35,.108,0x371f1d,0,undefined,1,false);
  const leaf=k.wallBetween(w.at(x+.98,.15),w.at(x+.98,1));leaf.panel({x:.42,y:floor,w:.84,h:2,v:0,color:0x7a3a33});leaf.panel({x:.42,y:floor+1.05,w:.16,h:.75,v:.012,color:0x9fa8a4,far:false});
  w.box({x,y:low,w:3.5,h:floor-low,d:1.35,color:0xa49f95,tile:'stain',far:true});w.box({x,y:low,v:1.35,w:3.5,h:floor-.17-low,d:.34,color:0xa49f95,tile:'stain'});
  w.box({x,y:G+2.5,v:-.05,w:3.3,h:.16,d:1.55,color:0x71807b,far:true});w.box({x,y:G+2.47,v:-.05,w:3.2,h:.04,d:1.5,color:0x3f3c39});
  for(const s of [-1,1])w.box({x:x+s*1.45,y:floor-.2,v:1.22,w:.07,h:G+2.7-floor,d:.07,color:0x3c2c28});
 }
 for(const x of [7.07,w.L-7.07,mid])w.pipe({x,y0:G+.1,y1:top,color:0x5e3a30});
 for(const [x,y] of [[13.9,3],[23,4.6]])w.dish({x,y:G+y});
 // The side of the garden: twelve wide windows on every floor.
 const e=k.wall(3),n=12,back=[];for(const y of FLOORS)for(let i=0;i<n;i++)back.push(hole(1.75+i*(e.L-3.5)/(n-1),y,1.6,1.3));
 e.clad({y0:low,y1:top,holes:back,tile:'brick',color:BRICK});
 for(const h of back){glass(e,h.x,h.y,h.w,h.h,'two');e.panel({x:h.x,y:h.y+h.h,w:2.05,h:.2,v:.008,color:0xa9ab98,far:false})}
 for(const x of [6.4,mid,e.L-6.4])e.pipe({x,y0:G+.1,y1:top,color:0x5e3a30});
 e.box({x:20.6,y:G+.5,w:.7,h:1,d:.25,color:0x9aa09f});
 // Blank gables, plinth, basement windows.
 for(const i of [0,2]){const g=k.wall(i);g.clad({y0:low,y1:top,tile:'brick',color:BRICK});k.roof.gable(g,{eaves:top,ridge:G+R,tile:'brick',color:BRICK});g.vent({x:7,y:G+10.7,w:.4,h:.4})}
 for(let i=0;i<4;i++){const g=k.wall(i),skip=i===1?stairs.map(x=>hole(x,low,2.9,3)):[];g.clad({y0:low,y1:G+.55,holes:skip,tile:'stain',color:0x9d978b,v:.03});g.clad({y0:G+.55,y1:G+.62,holes:skip,tile:0,color:0x8b857a,v:.04})}
 for(const x of [...narrow,...wide.slice(0,2)])for(const [g,u] of [[w,x],[e,x]]){g.panel({x:u,y:G+.12,w:.95,h:.42,v:.04,color:0xe9e8e1,far:false});g.panel({x:u,y:G+.18,w:.8,h:.3,v:.05,color:0x2c3336,far:false})}
 k.roof.pitched({along:1,eaves:top,ridge:G+R,over:.42,color:0x8a7468,tile:'sheet',trim:0x4a342c});
 // Four tall ventilation shafts with slanted caps, high on the side of the entrances, and a small chimney.
 for(const x of [7.7,10.2,w.L-10.2,w.L-7.7]){
  const c=[w.at(x-.3,-4.7),w.at(x+.3,-4.7),w.at(x+.3,-6.5),w.at(x-.3,-6.5)],y0=G+10.8,Y=[14.1,14.1,13.15,13.15].map(q=>G+q),p=(i,y)=>[c[i][0],y,c[i][1],i%2,-y/3];
  for(let i=0;i<4;i++){const j=(i+1)%4;k.face([p(i,y0),p(j,y0),p(j,Y[j]),p(i,Y[i])],0xbdb39f,'stain',i%2?.85:1)}
  const o=k.grow(c,.09);k.face(o.map((q,i)=>[q[0],Y[i]+.05,q[1]]),0x4b4643);k.face(o.map((q,i)=>[q[0],Y[i]-.04,q[1]]).reverse(),0x4b4643,0,.5);
 }
 const [cx,cz]=w.at(21.6,-6.4);k.chimney({x:cx,z:cz,y:G+12,h:.8,w:.6,d:.6,yaw:w.yaw,color:0xb8a78c});
 w.number('2',{x:both(row[2])[0]+2.05,y:G+2.2});b.doorPoint=w.at(row[2],1.6);
}

// --- Uzvaras iela 6: two wings of red brick and coloured render round a court ----------------------------------------
function uzvaras6(k,b){
 const G=k.grade,low=k.low-.5,E=G+10.2,R=G+13.1,PEACH=0xefcbb5,CREAM=0xf0e2c0,OCHRE=0xe8bd8a,SLATE=0x85837f;
 const glass=glazier(k,663360197,{sill:0xcfcdc6}),FLOORS=[1.7,4.87,8.04].map(y=>G+y),H=1.45,PEG=1.25,SLIM=.82;
 /** A strip of wall with one column of windows. */
 const strip=(w,a,b,color,x,W,{tile='plaster',kind='one',from=low}={})=>{
  const holes=x===null?[]:FLOORS.map(y=>hole(x,y,W,H));w.clad({x0:a,x1:b,y0:from,y1:E,holes,tile,color});
  for(const h of holes)glass(w,h.x,h.y,h.w,h.h,kind,tile==='brick'?{ledge:0x9c4a35}:{});
 };
 function staircase(w,c){
  const D=1,half=1.95,P=.55,a=c-half,z=c+half,y1=G+9.2,can=G+2.6;
  w.clad({x0:a,x1:z,y0:y1-.1,y1:E,tile:'brick',color:RED});
  for(const s of [-1,1])w.box({x:c+s*(half-P/2),y:low,w:P,h:y1-low,d:D,color:RED,tile:'brick',far:true});
  const slots=[[-.45,8],[.45,6.5],[-.45,5.05],[.45,3.65]].map(([x,y])=>hole(c+x,G+y,1.5,.5));
  w.clad({x0:a+P,x1:z-P,y0:can,y1,holes:slots,tile:'plaster',color:OCHRE,v:D-.12});
  for(const s of slots){w.reveal({...s,depth:.1,color:0xb98d58,v:D-.12});quad(k,w,s.x-.75,s.x+.75,s.y,s.y+.5,D-.22,0xffffff,5,[.3,.99,.997,.003]);w.box({x:s.x,y:s.y-.05,v:D-.12,w:1.6,h:.05,d:.08,color:0xd8d6cf})}
  w.box({x:c,y:y1,w:half*2+.2,h:.16,d:D+.22,color:0x8d979b,far:true});
  // Two brown doors with a pier of brick between them.
  const f=Math.max(w.ground(c,1.6),G-.2)+.14;quad(k,w,a+P,z-P,low,can,D-.42,0x9b6a3c);
  w.box({x:c-.1,y:low,v:D-.42,w:.42,h:can-low,d:.3,color:RED,tile:'brick',far:true});
  for(const s of [-1,1]){const x=c-.1+s*.79;quad(k,w,x-.48,x+.48,f,f+2.12,D-.4,0xb97b3c);quad(k,w,x-.1,x+.1,f+1.15,f+1.7,D-.39,0x3a3f3d,0,undefined,1,false);w.box({x:x+s*.36,y:f+1,v:D-.4,w:.05,h:.18,d:.06,color:0x33302d});
   for(let i=1;i<6;i++)quad(k,w,x-.48+i*.16,x-.472+i*.16,f,f+2.1,D-.395,0x8f5a2b,0,undefined,1,false)}
  w.box({x:c+.35,y:can-.02,v:D-.15,w:half*2+1.1,h:.15,d:1.15,color:0x8a8f90,far:true});
  w.box({x:c,y:low,w:half*2+.3,h:f-low,d:D+1.2,color:0xa49f95,tile:'stain',far:true});
 }
 /** Peach, cream, staircase, cream, peach: `a` to `z` along the wall. */
 function section(w,a,z,at){
  const [p0,c0,c,c1,p1]=at,m0=(p0+c0)/2+.1,m1=(p1+c1)/2-.1;
  strip(w,a,m0,PEACH,p0,PEG);strip(w,m0,c-1.95,CREAM,c0,SLIM);w.clad({x0:c-1.95,x1:c+1.95,y0:low,y1:E,tile:'plaster',color:OCHRE});staircase(w,c);
  strip(w,c+1.95,m1,CREAM,c1,SLIM);strip(w,m1,z,PEACH,p1,PEG);
 }
 const A=k.wall(0),B=k.wall(10);
 // The court side of the long wing begins with brick at the inner corner.
 strip(A,0,3.25,RED,1.45,1,{tile:'brick'});section(A,3.25,21.1,[5.15,8.1,12.3,16.5,19.25]);section(A,21.1,A.L,[22.8,25.3,29.2,33,35.6]);
 for(const [x,W] of [[3.4,.36],[21.1,.36],[A.L-.17,.34]])quad(k,A,x-W/2,x+W/2,low,E,.02,OCHRE);
 for(const x of [3.6,21.1,A.L-.12])A.pipe({x,y0:G+.1,y1:E,color:0x8b9295,v:.03});
 section(B,0,14.6,[1.95,4.2,7.35,10.5,12.95]);
 for(const x of [.17,14.5])quad(k,B,x-.17,x+.17,low,E,.02,OCHRE);for(const x of [.12,14.6])B.pipe({x,y0:G+.1,y1:E,color:0x8b9295,v:.03});
 // The inner corner: brick, a door up seven steps and a railing.
 const f=G+1.1,door=hole(18.35,f,1.05,2.2),col=FLOORS.map(y=>hole(16.55,y,.95,H));
 B.clad({x0:14.7,x1:B.L,y0:low,y1:E,holes:[...col,door],tile:'brick',color:RED});for(const h of col)glass(B,h.x,h.y,h.w,h.h,'one',{ledge:0x9c4a35});
 B.reveal({...door,depth:.35,color:0x6d3a2b});quad(k,B,door.x-.52,door.x+.52,f,f+2.2,-.35,0x5f6468);quad(k,B,door.x-.25,door.x+.35,f+1,f+1.9,-.34,0x2f3638,0,undefined,1,false);B.box({x:17.4,y:f+2.3,w:3,h:.12,d:.14,color:0xa9523a});
 B.box({x:17.75,y:low,w:4.9,h:f-low,d:2.3,color:0x98938a,tile:'stain',far:true});
 for(let i=1;i<6;i++)B.box({x:18.9,y:low,v:2.3+(i-1)*.3,w:2.2,h:f-i*.183-low,d:.3,color:0xa49f95,tile:'stain',far:i%2===1});
 for(const [x,v0,v1] of [[17.7,2.25,3.7],[20,2.25,3.7]]){
  const [a,b2]=[B.at(x,v0),B.at(x,v1)],r=k.wallBetween(a,b2),drop=f-G-.1;
  for(let i=0;i<=4;i++){const t=i/4,y=f-drop*t;r.box({x:.02+(r.L-.04)*t,y:y-.1,w:.05,h:1,d:.05,color:TIN})}
  const p=(x1,y,v)=>{const [X,Z]=r.at(x1,v);return [X,y,Z]};k.face([p(0,f+.86,.03),p(r.L,f+.86-drop,.03),p(r.L,f+.93-drop,.03),p(0,f+.93,.03)],TIN,0,1,false);
 }
 B.box({x:16.5,y:f+.86,v:2.2,w:2.4,h:.05,d:.05,color:TIN});for(const x of [15.4,16.5,17.6])B.box({x,y:f,v:2.2,w:.05,h:.9,d:.05,color:TIN});
 // The garden side: brick, loggias behind white parapets on either side of a pier with a small gable.
 const S=k.wall(8),W2=k.wall(2),fins=[];
 function garden(w,list){
  const holes=[],open=[],slim=[];
  for(const o of list){for(const [a,z] of o.loggias)for(const y of FLOORS)open.push([hole((a+z)/2,y-.85,z-a,2.55),y]);for(const x of o.slim)for(const y of FLOORS)slim.push(hole(x,y,.85,H))}
  holes.push(...open.map(q=>q[0]),...slim);w.clad({y0:low,y1:E,holes,tile:'brick',color:RED});
  for(const h of slim)glass(w,h.x,h.y,h.w,h.h,'one',{ledge:0x9c4a35});
  open.forEach(([h],i)=>{w.loggia({...h,depth:1.35,back:0xe2c39d,cheek:RED,tile:'plaster',front:null,style:'win',doorSide:i%2?1:-1});
   w.box({x:h.x,y:h.y-.12,v:-.02,w:h.w,h:1.12,d:.09,color:0xf4f4ef,far:true});for(let u=h.x-h.w/2+.3;u<h.x+h.w/2;u+=.6)quad(k,w,u-.01,u+.01,h.y-.1,h.y+1,.075,0xb9bbb6,0,undefined,1,false);w.box({x:h.x,y:h.y+1.08,v:0,w:h.w,h:.05,d:.05,color:0xa9a59c})});
  for(const o of list)for(const x of o.gables)dormer(w,x);
 }
 /** The small gable over a pier: a sheet triangle with a vent, and two slopes running back into the roof. */
 function dormer(w,c){
  const half=1.75,y=E-.15,Y=E+1.5,v=.45,back=-3.2,p=(x,h,q,s=0,t=0)=>{const [X,Z]=w.at(x,q);return [X,h,Z,s,t]};
  k.face([p(c-half+.25,y,v-.2),p(c+half-.25,y,v-.2),p(c,Y-.12,v-.2)],0x9fa9ac,'sheet');quad(k,w,c-.17,c+.17,y+.35,y+.85,v-.18,0x3c4245,0,undefined,1,false);
  k.face([p(c-half,y-.05,v,0,1),p(c,Y,v,0,0),p(c,Y,back,1,0),p(c-half,y-.05,-.4,.3,1)].reverse(),0x9b9a93,'sheet');k.face([p(c+half,y-.05,v,0,1),p(c,Y,v,0,0),p(c,Y,back,1,0),p(c+half,y-.05,-.4,.3,1)],0x9b9a93,'sheet',.92);
  for(const s of [-1,1])k.face([p(c+s*half,y-.2,v+.01),p(c+s*half,y-.02,v+.01),p(c,Y+.03,v+.01),p(c,Y-.18,v+.01)],0x7c3d33);
 }
 garden(S,[{loggias:[[1.5,6.4],[9.6,15.3]],slim:[.75,8.4],gables:[8]}]);
 garden(W2,[{loggias:[[1.5,6.9],[10.3,15.6]],slim:[7.8],gables:[8.6]},{loggias:[[17.8,23.2],[26.6,31.9]],slim:[24.2],gables:[24.9]}]);
 for(const i of [3,4,5,6,7]){const w=k.wall(i);strip(w,0,w.L,RED,w.L>4?w.L/2:null,1.1,{tile:'brick',kind:'two'})}
 // The ends: blank brick to the north, a panel of render in a frame of brick to the east.
 const N=k.wall(1),O=k.wall(9);N.clad({y0:low,y1:E,tile:'brick',color:RED});O.clad({y0:low,y1:E,tile:'brick',color:RED});
 for(const [w,o] of [[N,0],[O,1]])k.roof.gable(w,{eaves:E,ridge:R,tile:'brick',color:RED,shade:o?1:.95});
 quad(k,O,1.9,8.9,G+.6,E-.5,.015,PEACH,'plaster',[0,2.2,0,-3]);N.pipe({x:.12,y0:G+.1,y1:E,color:0xc98d48,v:.03});
 for(let i=0;i<b.p.length;i++)k.wall(i).clad({y0:low,y1:G+(i===1?.7:.5),tile:'stain',color:i===1?0xcfcabf:0x77736c,v:.025});
 // The roof: two gables, their ridges are joined by a short third one over the cut corner.
 const q=k.grow(b.p,.45),ye=E-.22,mix=(p,r)=>[(p[0]+r[0])/2,(p[1]+r[1])/2],RA=mix(q[1],q[2]),RB=mix(q[9],q[10]);
 const on=(o,w,p)=>{const t=(p[0]-o[0])*w.dx+(p[1]-o[1])*w.dz;return [o[0]+w.dx*t,o[1]+w.dz*t]},JA=on(RA,A,[-340.6,267.5]),JB=on(RB,B,[-333.8,268.8]);
 const slope=(i,tops,color)=>{
  const a=q[i],c=q[(i+1)%q.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]),u=o=>((o[0]-a[0])*(c[0]-a[0])+(o[1]-a[1])*(c[1]-a[1]))/L/3;
  k.face([[a[0],ye+.12,a[1],0,2],[c[0],ye+.12,c[1],L/3,2],...tops.map(o=>[o[0],R+.12,o[1],u(o),0])],color,'sheet');
  k.wallBetween(a,c).panel({x:L/2,y:ye-.08,w:L,h:.2,v:0,color:0x5d5a57});
 };
 slope(0,[RA,JA],SLATE);slope(10,[JB,RB],SLATE);slope(2,[JA,RA],0x9b9a93);slope(8,[RB,JB],0x9b9a93);slope(5,[JB,JA],0x9b9a93);for(const i of [3,4])slope(i,[JA],0x9b9a93);for(const i of [6,7])slope(i,[JB],0x9b9a93);
 k.face([[q[0][0],ye+.12,q[0][1],.5,2],[JA[0],R+.12,JA[1],1,0],[JB[0],R+.12,JB[1],0,0]],SLATE,'sheet');
 for(const [i,T0] of [[1,RA],[9,RB]])for(const [e,o] of [[q[i],T0],[T0,q[i+1]]]){const y=p=>p===T0?R:ye;k.face([[e[0],y(e)-.12,e[1]],[o[0],y(o)-.12,o[1]],[o[0],y(o)+.13,o[1]],[e[0],y(e)+.13,e[1]]],0x82909a)}
 k.up(q,ye-.06,0x8b857b,'plain',.55);
 for(const [a,c] of [[RA,JA],[JA,JB],[JB,RB]]){const w=k.wallBetween(a,c);w.box({x:w.L/2,y:R+.05,v:-.16,w:w.L,h:.12,d:.32,color:0xc9c9c4,far:true})}
 // Firewalls of brick stand above the roof on the side of the court.
 for(const [w,x] of [[B,.4],[B,14.6],[A,3.6],[A,21.1],[A,A.L-.5]])fins.push([w,x]);
 for(const [w,x] of fins){w.box({x,y:E-.4,v:-4.3,w:.42,h:R+.55-E+.4,d:3.4,color:RED,tile:'brick',far:true});w.box({x,y:R+.55,v:-4.36,w:.54,h:.07,d:3.52,color:0x8c5a49,far:true});w.box({x,y:E+.05,v:-1,w:.8,h:.4,d:.12,color:0xb9c1c4})}
 for(const x of [19.8,34.6]){const [X,Z]=A.at(x,-3.6);k.block({x:X,z:Z,y:R-1,w:.16,d:.16,h:2.1,color:0x5b6063})}
 N.number('6',{x:9.6,y:G+3.4});b.doorPoint=A.at(12.3,2.4);
}

// --- Zviedru vārtu iela 1: worn render, boarded windows, a balcony of iron bars ------------------------------------
function zviedru1(k,b){
 const G=k.grade,low=k.low-.5,E=G+7.6,PINK=0xcfb5a4,SAND=0xdccfba,glass=glazier(k,663360201,{reveal:0xa99984,sill:0x7d5347,depth:.2});
 const wood=(w,x,y,W,h,board=0)=>{glass(w,x,y,W,h,'wood',{color:0xd9cfc4});if(board)w.panel({x,y:y+h-board,w:W-.06,h:board,v:-.14,color:0x9d8263,far:false})};
 const [w0,w1,w2,w3]=[0,1,2,3].map(i=>k.wall(i));
 // The long side to the square.
 const s=[];for(const [x,W] of [[3.7,1.7],[8.3,1.7],[12.4,1.15],[16.8,1.65]])s.push(hole(x,G+1.3,W,1.5),hole(x,G+4.55,W,1.5));
 w1.clad({y0:low,y1:E,holes:s,tile:'stain',color:PINK});for(const h of s)wood(w1,h.x,h.y,h.w,h.h,h.y<G+3?.48:0);
 patches(k,w1,[[.75,G+3.75,.85,.38,0xc08a70,'brick'],[2.2,G+4.15,.9,.12,0x8d7768],[1.2,G+3.1,.55,.3,0xb79a86],[6.2,G+5.3,.7,.5,0xbfa08a],[10.3,G+2.1,.6,.9,0xb99c87],[14.4,G+4.2,.8,.35,0xc4a58d],[19.8,G+1.4,.9,.8,0xa88f7e],[3.6,G+.7,1.8,.35,0x9c887a],[17,G+.8,1.9,.35,0x9c887a]]);
 // The short side: two narrow windows, the door of the balcony over the entrance.
 const u=[hole(1.95,G+5.1,.68,1),hole(3.2,G+5,.68,1.05),hole(8.45,G+4.55,1.36,1.6)],exit=hole(5.45,G+3.72,1.02,2.35),entry=hole(5.45,G+.35,1.15,2.15),lower=[hole(2.5,G+1.4,1.2,1.4),hole(8.45,G+1.4,1.36,1.4)];
 w0.clad({y0:low,y1:E,holes:[...u,exit,entry,...lower],tile:'stain',color:SAND});
 for(const h of u.slice(0,2)){w0.reveal({...h,depth:.16,color:0x6b5346});w0.panel({...h,v:-.15,color:0xc6b698})}
 glass(w0,u[2].x,u[2].y,u[2].w,u[2].h,'two',{color:0xd8d2c8});w0.panel({x:u[2].x,y:u[2].y+1,w:1.36,h:.6,v:-.17,color:0xb9b0a2,far:false});
 for(const h of lower)wood(w0,h.x,h.y,h.w,h.h,.45);
 w0.reveal({...exit,depth:.2,color:0xa99984});w0.panel({x:exit.x,y:exit.y,w:1.02,h:1.75,v:-.2,color:0xb4aca0,tile:'slats'});w0.panel({x:exit.x,y:exit.y+1.75,w:1.02,h:.6,v:-.17,color:0xc3b49a});
 w0.door({...entry,style:'doorBrown',depth:.25});w0.steps({x:entry.x,y:entry.y,w:1.9,landing:1.1});
 w0.balcony({x:5.55,y:G+3.7,w:2.7,d:1.05,bars:true,color:0x6d5648,slab:0x9b8f80,rail:.95});for(const x of [4.7,6.4])w0.box({x,y:G+3.2,w:.14,h:.36,d:.75,color:0x8f8375});
 patches(k,w0,[[3.95,G+3.5,.75,.42,0xc79a80,'brick'],[7.1,G+3.4,.45,.3,0xc79a80,'brick'],[10.8,G+4,.8,.7,0xcdb795],[11.6,G+1.5,1,.9,0xb9a58a],[1.2,G+2.4,.7,.6,0xc3ad8c]]);
 // Lilacs hide the other two sides: the rhythm of the seen ones.
 const e=[],n=[];for(const y of [1.35,4.55]){for(const x of [3.1,6.5,9.9])e.push(hole(x,G+y,1.35,1.5));for(const x of [3,7,14.4,18.4])n.push(hole(x,G+y,1.5,1.5))}n.push(hole(10.7,G+4.55,1.1,1.5));
 w2.clad({y0:low,y1:E,holes:e,tile:'stain',color:PINK});w3.clad({y0:low,y1:E,holes:n,tile:'stain',color:SAND});for(const h of e)wood(w2,h.x,h.y,h.w,h.h);for(const h of n)wood(w3,h.x,h.y,h.w,h.h,h.y<G+3?.45:0);
 for(const w of [w0,w1,w2,w3]){w.clad({y0:low,y1:G+.42,holes:w===w0?[hole(5.45,low,1.9,3)]:[],tile:'stain',color:0x8f8378,v:.03});w.box({x:w.L/2,y:E-.42,w:w.L,h:.2,d:.2,color:0x9d8a74,far:true})}
 k.roof.pitched({along:1,eaves:E,ridge:G+11.24,over:.5,hip:6.25,color:0x9f5246,tile:'sheet',trim:0x6b5342});
 w1.number('1',{x:.6,y:G+2.5});b.doorPoint=w0.at(5.45,1.7);
}

// --- Zviedru vārtu iela 3: old red brick over fieldstone, a long slate roof with six chimneys -----------------------
function zviedru3(k,b){
 const G=k.grade,low=k.low-.6,E=G+6.6,R=G+10.2,BRICK=0xa0796c,glass=glazier(k,663360203,{reveal:0xb9ada0,sill:0xb9b0a4,depth:.18});
 const [gw,back,ge,front]=[0,1,2,3].map(i=>k.wall(i)),PALE=0xc8b9a8;
 const lintel=(w,h)=>w.panel({x:h.x,y:h.y+h.h,w:h.w+.34,h:.17,v:.012,color:PALE,far:false});
 const old=(w,h,kind='cross',color=WHITE)=>{glass(w,h.x,h.y,h.w,h.h,kind,{color});lintel(w,h)};
 // The side to the square: nine windows above, doors at 10, 27.8 and 42.5 metres from the east.
 const up=[5,10,15.1,19.2,22.5,27.8,32.4,37.7,42.4].map(x=>hole(x,G+4.45,x===19.2||x===22.5?1.1:1.35,1.5)),down=[[5,1.25],[15.1,1.15],[19.2,.75],[22.5,.75],[32.4,1.15],[37.7,1.2]].map(([x,W])=>hole(x,G+1.45,W,1.35));
 const doors=[10,27.8,42.6].map(x=>hole(x,Math.max(front.ground(x,.8),G)+.12,1.15,2.15));
 front.clad({y0:low,y1:E,holes:[...up,...down,...doors],tile:'brick',color:BRICK});
 up.forEach((h,i)=>old(front,h,h.w<1.2?'two':'cross',i===1||i===5?0xb4a99c:WHITE));for(const h of down)old(front,h,h.w<1?'one':'cross',h.x>14&&h.x<23?0xe6eef0:WHITE);
 for(const h of doors){front.reveal({...h,depth:.4,color:0x7b4a3c});front.panel({...h,v:-.4,color:0x3f2621,tile:'slats'});front.panel({x:h.x+.18,y:h.y,w:.7,h:2,v:-.38,color:0x241a18,far:false});front.box({x:h.x,y:h.y-.3,w:1.5,h:.3,d:.55,color:0xa09a8f,tile:'stain',far:true});lintel(front,h)}
 // Fieldstone in the lower storey, thickest in the eastern third.
 const gaps=(x0,x1)=>{const cut=[...down,...doors].map(h=>[h.x-h.w/2-.24,h.x+h.w/2+.24]).filter(q=>q[1]>x0&&q[0]<x1).sort((p,q)=>p[0]-q[0]),out=[];let x=x0;for(const [p,q] of cut){if(p-x>.4)out.push([x,p]);x=q}if(x1-x>.4)out.push([x,x1]);return out};
 gaps(.45,21.4).forEach(([a,z],i)=>fieldstone(k,front,a,z,G+.1,G+2.75-(i%2)*.18,i*7+3));gaps(29,41).forEach(([a,z],i)=>fieldstone(k,front,a,z,G-.3,G+(i%2?1.3:2.1),i*7+90));
 for(const w of [front,back,gw,ge]){w.clad({y0:G+3.42,y1:G+3.66,tile:'brick',color:0x996e60,v:.05});w.box({x:w.L/2,y:G+3.66,w:w.L,h:.05,d:.09,color:0x7d594e,far:true})}
 for(const x of [7.1,21.6,39.8])front.pipe({x,y0:G+.4,y1:E-.1,color:0x33312f});front.vent({x:44.3,y:G+5.3,w:.28,h:.28});
 // The garden side.
 const bu=[3.8,7.6,11.4,15,18.8,22.4,26,29.6,33.4,37.2,41.3].map(x=>hole(x,G+4.45,1.3,1.42)),bd=[3.8,7.6,11.4,15,18.8,22.4,26,29.6,37.2].map(x=>hole(x,G+1.05,1.25,1.4)),small=[hole(33.4,G+1.5,.6,.8),hole(41.6,G+1.5,.6,.7)];
 back.clad({y0:low,y1:E,holes:[...bu,...bd,...small],tile:'brick',color:BRICK});for(const h of [...bu,...bd])old(back,h,'cross');for(const h of small)old(back,h,'one');
 back.panel({x:35.4,y:G+1,w:.95,h:1.3,color:0x8c7a63,tile:'slats'});for(const x of [27.8,39.2])back.pipe({x,y0:G-.3,y1:E-.1,color:0x33312f});
 fieldstone(k,back,.3,back.L-.3,G-.55,G+.62,31);
 // The gables: two windows and one in the attic to the west; the east end is taken to be the same.
 for(const w of [gw,ge]){
  const h=[hole(3.95,G+4.45,1.1,1.5),hole(8.1,G+4.45,1.1,1.5)];w.clad({y0:low,y1:E,holes:h,tile:'brick',color:BRICK});for(const q of h)old(w,q,'two');
  k.roof.gable(w,{eaves:E,ridge:R,tile:'brick',color:BRICK});w.panel({x:6.06,y:G+7.9,w:.62,h:.85,v:.015,tile:'win',far:false});fieldstone(k,w,.3,w.L-.3,G-.5,G+.7,w===gw?55:77);
 }
 // Newer and older brick, damp near the ground.
 patches(k,front,[[12.6,G+4.9,1.1,.8,0x9b7164,'brick'],[25.2,G+4.6,1.3,.9,0xb08a7c,'brick'],[35,G+5,1,.8,0x9b7164,'brick'],[25,G+1.6,1.3,.9,0x9f9184,'stain']]);
 patches(k,back,[[5.7,G+3,1,.5,0x9b7164,'brick'],[13.2,G+4.9,.8,.9,0x93685b,'brick'],[24.2,G+2.4,.9,.8,0xa8a097,'stain'],[31.5,G+4.8,1,1,0x9b7164,'brick'],[39.2,G+2.2,1.1,.8,0x93685b,'brick'],[45,G+3.6,1.3,1.5,0x93685b,'brick']]);
 const roof=k.roof.pitched({along:1,eaves:E,ridge:R,over:.42,color:0x9c9184,tile:'sheet',trim:0x4d3f38});
 for(const [x,z,color,W] of [[-433.4,152.6,0xb6b0a5,1],[-422.8,157.3,0xa87566,.7],[-418.8,159.1,0xa87566,.7],[-410.9,162.6,0xa87566,.75],[-403.1,166.4,0xbdb6a9,.9],[-399.7,167.8,0xbdb6a9,.8]])k.chimney({x,z,y:R-.1,h:.95,w:W,d:.6,yaw:back.yaw,color,tile:color===0xa87566?'brick':'stain',cap:0x77716a});
 const [mx,mz]=back.at(46.6,-4.5);k.block({x:mx,z:mz,y:R-1.2,w:.05,d:.05,h:6,color:0x4b4d4e,far:false}); // a tall wireless mast
 for(const [x,y] of [[-424,1],[-407,-1]]){const c=roof.A;k.block({x,z:c[1]+(x-c[0])*(roof.C[1]-c[1])/(roof.C[0]-c[0]),y:R+.1,w:1.6,d:.3,h:.05,yaw:back.yaw,color:0xb9b9b2,far:y>0})}
 front.number('3',{x:9,y:G+3});b.doorPoint=front.at(10,1.4);
}

// --- Vaiņodes iela 1: one storey under a high slate roof -----------------------------------------------------------
function vainodes1(k,b){
 const G=k.grade,low=k.low-.5,E=G+3.75,R=G+8.68,SAND=0xd6d0bf,GREY=0xc9cbc4,glass=glazier(k,627762240,{reveal:0xb9ae98,sill:0xc9c6bd});
 const [gw,s,ge,n]=[0,1,2,3].map(i=>k.wall(i)),Y=G+1,H=1.45;
 const wins=[2.9,5.7,10.2,14.1,16.9,22,26].map(x=>hole(x,Y,x===10.2?1.25:1.05,H)),doors=[7.75,18.7].map(x=>hole(x,G+.28,1,2.2));
 s.clad({y0:low,y1:E,holes:[...wins,...doors],tile:'stain',color:SAND});
 wins.forEach((h,i)=>glass(s,h.x,h.y,h.w,h.h,i===4?'wood':'two'));
 for(const [i,h] of doors.entries()){s.reveal({...h,depth:.3,color:0xb9ae98});s.panel({...h,v:-.3,color:i?0x6f7f5c:0x3a3029});
  s.box({x:h.x,y:low,w:1.7,h:h.y-low,d:1,color:0xa09a8f,tile:'stain',far:true});s.box({x:h.x,y:low,v:1,w:1.7,h:h.y-.15-low,d:.32,color:0xa09a8f,tile:'stain'});
  const leaf=k.wallBetween(s.at(h.x+.52,.02),s.at(h.x+.75,.95));leaf.panel({x:leaf.L/2,y:h.y,w:leaf.L,h:2.1,v:0,color:i?0xe4e2da:0x5b463a});}
 s.box({x:7.75,y:G+2.65,w:1.9,h:.07,d:.9,color:0x7f7a72,far:true});
 s.clad({y0:E-.42,y1:E-.02,tile:'brick',color:0xd9cbb2,v:.05});
 patches(k,s,[[.9,G+1.9,.6,.9,0xb8ad9b],[4.3,G+2.2,.5,.7,0xc9bda6],[4.4,G+.9,.8,.4,0xc4a78a,'brick'],[12.2,G+2.7,.9,.35,0xbdb09a],[12.3,G+1.1,.6,.5,0xb7aa95],[20.4,G+2,.6,.9,0xbcae97],[24.1,G+1.5,.8,.8,0xc0b39b],[28.4,G+1.8,.6,.9,0xb8ad9b]]);
 // West: render below, grey sheets in the gable.
 const w=[hole(3.3,Y,1,H),hole(8.3,Y,1,H)];gw.clad({y0:low,y1:E,holes:w,tile:'stain',color:0xcfc7b4});for(const h of w)glass(gw,h.x,h.y,h.w,h.h,'two');
 ge.clad({y0:low,y1:E,holes:w,tile:'slats',color:0xc9d3c2});for(const h of w)glass(ge,h.x,h.y,h.w,h.h,'two');
 for(const [g,color] of [[gw,GREY],[ge,0xc9d3c2]]){
  k.roof.gable(g,{eaves:E,ridge:R,tile:'slats',color});g.box({x:g.L/2,y:E-.03,w:g.L,h:.08,d:.06,color:0x9d978a,far:true});
  for(const x of [4.7,7.1])g.box({x,y:E+.8,w:.95,h:1.45,d:.03,color:0x837d73,far:true}),g.panel({x,y:E+.85,w:.85,h:1.35,v:.04,tile:'winSide'});
  for(const x of [2.3,9.4])g.panel({x,y:E+.5,w:.4,h:.7,v:.02,tile:'win',far:false});g.panel({x:5.85,y:E+3,w:.42,h:.55,v:.02,tile:'win',far:false});
 }
 const nh=[2.6,6.2,9.8,13.4,17,20.6,24.2,27.4].map(x=>hole(x,Y,1.05,H));n.clad({y0:low,y1:E,holes:nh,tile:'stain',color:0xcfc6ae});for(const h of nh)glass(n,h.x,h.y,h.w,h.h,'two');
 for(const g of [gw,s,ge,n])g.clad({y0:low,y1:G+.32,holes:g===s?doors.map(h=>hole(h.x,low,1.6,3)):[],tile:'stain',color:PLINTH,v:.03});
 for(const x of [.12,s.L-.12])s.pipe({x,y0:G-.3,y1:E,color:0x6b655d});
 k.roof.pitched({along:1,eaves:E,ridge:R,over:.45,color:0x83807a,tile:'sheet',trim:0x9c9d99});
 // Three little dormers with flat lids, half way up the slope.
 const half=k.wall(0).L/2,yAt=v=>R+(R-E)/half*(-v-half)*-1; // height of the slope `v` in front of the southern wall
 for(const x of [6.7,12.6,18.2]){
  const v=-1.55,W=.72,h0=E+(R-E)*(-v/half)+.1,top=h0+.78,deep=-(top-E-.1)/(R-E)*half,p=(q,y,d,a=0,t=0)=>{const [X,Z]=s.at(q,d);return [X,y,Z,a,t]};
  quad(k,s,x-W,x+W,h0-.1,top,v,0x6f6a62);s.panel({x,y:h0+.1,w:W*1.7,h:.56,v:v+.015,tile:'winDark',color:0x8e979c});
  k.face([p(x-W,h0,v),p(x-W,top,v),p(x-W,top,deep)],0x6f6a62,0,.7);k.face([p(x+W,top,v),p(x+W,h0,v),p(x+W,top,deep)],0x6f6a62,0,.7);
  k.face([p(x-W-.12,top+.05,v+.25,0,1),p(x+W+.12,top+.05,v+.25,.5,1),p(x+W+.12,top+.16,deep-.3,.5,0),p(x-W-.12,top+.16,deep-.3,0,0)],0x8d8c86,'sheet');quad(k,s,x-W-.12,x+W+.12,top-.03,top+.06,v+.25,0x8b8d8a);
 }
 for(const [x,z] of [[-279.5,45.6],[-276.6,46.8],[-265.9,49.1],[-259.1,50.4]]){const u=(x-s.at(0)[0])*s.dx+(z-s.at(0)[1])*s.dz,[X,Z]=s.at(u,-half);k.chimney({x:X,z:Z,y:R,h:.85,w:.62,d:.62,yaw:s.yaw,color:0xae7a69,cap:0x8f7f74})}
 gw.number('1',{x:10.4,y:G+2.3});b.doorPoint=s.at(7.75,1.6);
}

// --- Vaiņodes iela 2: cream render, windows with small panes, a sheet roof with two tall chimneys -------------------
function vainodes2(k,b){
 const G=k.grade,low=k.low-.5,E=G+7.5,CREAM=0xf3ecd0,glass=glazier(k,627762241,{reveal:0xcfc4a2,sill:0x9c978a}),Y=[1.35,4.3].map(y=>G+y),H=1.5,OLD=0xa39a90;
 const [w,s,e,n]=[0,1,2,3].map(i=>k.wall(i)),side=(g,xs,extra=[],W=1.08)=>{
  const h=[];for(const [i,y] of Y.entries())for(const x of xs)h.push([hole(x,y,W,H),i]);
  g.clad({y0:low,y1:E,holes:[...h.map(q=>q[0]),...extra],tile:'plaster',color:CREAM});return h;
 };
 side(n,[2.4,5.1,8,10.1,12.8,15.3,16.95,19.3]).forEach(([h,i],j)=>glass(n,h.x,h.y,h.w,h.h,'cross',{color:i||j<4?OLD:WHITE}));
 const slot=hole(8.6,Y[1]+.95,.5,.55);side(w,[2.5,5.4,7.2,10.3],[slot],1).forEach(([h,i])=>glass(w,h.x,h.y,h.w,h.h,i&&h.x<8?'cross':'two',{color:i&&h.x<8?OLD:0xd9dde4}));glass(w,slot.x,slot.y,slot.w,slot.h,'one',{ledge:null});
 // Two entrances to the yard, each with the windows of its staircase above the canopy.
 const doors=[5.6,12.7].map(x=>hole(x,G+.35,1.15,2.15)),stairs=[5.6,12.7].map(x=>hole(x,G+3.9,1.1,1.7));
 side(s,[2.3,8.1,10.3,15.4,18.9],[...doors,...stairs]).forEach(([h,i])=>glass(s,h.x,h.y,h.w,h.h,i?'cross':'two',{color:i?OLD:WHITE}));
 for(const h of stairs)glass(s,h.x,h.y,h.w,h.h,'cross',{color:OLD});
 for(const h of doors){s.door({...h,style:'doorBrown',depth:.2});s.steps({x:h.x,y:h.y,w:1.9,landing:1.2});s.canopy({x:h.x,y:G+2.8,w:2.1,d:1.25,h:.1,color:0x8c8a83,edge:0x71443c,posts:0x5d4a40})}
 side(e,[2.6,5.8,8.8,11.9]).forEach(([h,i])=>glass(e,h.x,h.y,h.w,h.h,'cross',{color:i?OLD:WHITE}));
 for(const g of [w,s,e,n]){g.clad({y0:low,y1:G+.45,holes:g===s?doors.map(h=>hole(h.x,low,1.8,3)):[],tile:'stain',color:0x66686b,v:.03})}
 n.box({x:10.9,y:G+.1,w:.6,h:1.15,d:.24,color:0xa9ada6});n.panel({x:10.9,y:G+.5,w:.5,h:.65,v:.25,color:0x8e968f,far:false});
 for(const [g,x] of [[n,n.L-.1],[n,.1],[s,.1],[s,s.L-.1]])g.pipe({x,y0:G+.2,y1:E-.1,color:0x7c7f80});
 patches(k,n,[[13.6,G+7,.9,.12,0xc3b99c],[16.8,G+6.9,.35,.3,0xd0c6a6],[7,G+3.2,.4,.6,0xe0d5b0]]);patches(k,w,[[12.4,G+3.6,.5,.35,0xd6cba8],[13,G+5.2,.35,.6,0xdcd1ae]]);
 const roof=k.roof.pitched({along:1,eaves:E,ridge:G+10.88,over:.55,hip:6.15,color:0x957a6d,tile:'sheet',trim:0x4c3a35});
 for(const [x,z] of [[-271.4,115.9],[-271.6,118.4]]){k.block({x,z,y:G+8.4,w:.7,d:.7,h:3.5,yaw:s.yaw,color:0xac9c86,tile:'brick'});
  k.block({x,z,y:G+11.9,w:.5,d:.5,h:.3,yaw:s.yaw,color:SOOT});const c=k.grow([[x-.35,z-.35],[x-.35,z+.35],[x+.35,z+.35],[x+.35,z-.35]],.18);for(let i=0;i<4;i++){const a=c[i],q=c[(i+1)%4];k.face([[a[0],G+12.15,a[1]],[q[0],G+12.15,q[1]],[x,G+12.6,z]],0x5a4039)}}
 for(const t of [.05,.5,.95]){const x=roof.A[0]+(roof.C[0]-roof.A[0])*t,z=roof.A[1]+(roof.C[1]-roof.A[1])*t;k.antenna({x,z,y:G+10.9,h:1.9})}
 // A little gable on the side of the yard, two skylights to the east.
 const slope=(10.88-7.5)/7.2,v=-2.1,y=G+7.5+2.1*slope,c=10.6,p=(x,h,q,a=0,t=0)=>{const [X,Z]=s.at(x,q);return [X,h,Z,a,t]};
 quad(k,s,c-.6,c+.6,y,y+.75,v,CREAM);s.panel({x:c,y:y+.12,w:.6,h:.6,v:v+.02,tile:'win',far:false});k.face([p(c-.6,y+.75,v),p(c+.6,y+.75,v),p(c,y+1.25,v)],CREAM);
 k.face([p(c-.8,y+.68,v+.2,0,1),p(c,y+1.35,v+.2,0,0),p(c,y+1.35,-4.9,1,0),p(c-.8,y+.68,-3.7,.6,1)].reverse(),0x8a6c64,'sheet');k.face([p(c+.8,y+.68,v+.2,0,1),p(c,y+1.35,v+.2,0,0),p(c,y+1.35,-4.9,1,0),p(c+.8,y+.68,-3.7,.6,1)],0x8a6c64,'sheet');
 for(const [x,V] of [[-.6,0],[.6,.75]])k.face([p(c+x,y,v),p(c+x,y+.75,v),p(c+x,y+.75,-3.7)],CREAM,0,.7);
 n.number('2',{x:20.7,y:G+2.9});b.doorPoint=s.at(5.6,1.8);
}

export const designs=new Map([[663360199,uzvaras2],[663360197,uzvaras6],[663360201,zviedru1],[663360203,zviedru3],[627762240,vainodes1],[627762241,vainodes2]]);

// --- The yards --------------------------------------------------------------------------------------------------------
/** True when a circle keeps 0.8 m from every mapped road and path. */
const clear=(x,z,r=0)=>{const q=closest(x,z);return !q.s||q.d>q.s.r.w/2+.8+r};
/** Runs along the points in pieces of about `step`: f(x, z, head, length, i, n). The front of a piece is its right side. */
function along(points,step,f){
 for(let i=1;i<points.length;i++){const [a,b]=points[i-1],[c,d]=points[i],L=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(L/step)),head=Math.atan2(-(d-b),-(c-a))*180/Math.PI;
  for(let j=0;j<n;j++)f(a+(c-a)*(j+.5)/n,b+(d-b)*(j+.5)/n,head,L/n,j,n)}
}
/** A wall of a ruin: one ragged outline, with single stones or bricks of another tone on both faces. */
function ruin(y,points,{h,thick=.4,color,tones,seed,ragged=.5,size=.3}){
 const r=dice(seed);
 along(points,4,(x,z,head,L)=>{if(!clear(x,z,.2))return;y.solo(x,z,head,[L,thick],k=>{
  const n=Math.ceil(L/.62),top=[],o=new T.Shape();for(let i=0;i<=n;i++)top.push(h-(i===0||i===n?.35:1)*ragged*r()*r()*1.8);
  o.moveTo(-L/2,-.5);o.lineTo(L/2,-.5);for(let i=n;i>=0;i--){const u=-L/2+L*i/n;o.lineTo(u,top[i]);if(i)o.lineTo(u-L/n*(.72+.22*r()),top[i])}
  k.add(new T.ExtrudeGeometry(o,{depth:thick,bevelEnabled:false}),color,[0,0,-thick/2],[0,0,0],1);
  const tall=size<.3?size*.45:size*.8,fill=size<.3?.24:.86;
  for(const q of [-1,1])for(let v=.05+tall/2;v<h;v+=tall)for(let u=-L/2+size*(.55+.4*r());u<L/2-size*.6;u+=size*1.02){
   if(r()>fill||v+tall*.6>Math.min(...[0,1].map(e=>top[Math.min(n,Math.floor((u+L/2)/L*n)+e)]))-.12)continue;
   k.add(new T.PlaneGeometry(size*(.62+.32*r()),tall*(.62+.26*r())),tones[Math.floor(r()*tones.length)],[u+(r()-.5)*size*.1,v,q*(thick/2+.012)],[0,q<0?Math.PI:0,0],1)}})});
}
/** A lilac or another wild bush: a dark heart and loose leaves around it. */
function bush(y,x,z,wide,h,tones=[0x4f6d38,0x5d7d42,0x6b8c4c,0x45602f]){
 y.solo(x,z,x*53%360,[wide,wide],k=>{const r=dice(Math.round(x*91+z*17)&65535),c=festive?[0x6f6457,0x7d7062,0x5f564b]:tones;
  const heart=new T.IcosahedronGeometry(1,2),p=heart.attributes.position;
  for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),m=1+.13*Math.sin(X*6+x)*Math.cos(Z*5+z)+.1*Math.sin(Y*7+x*3);p.setXYZ(i,X*m*wide*.43,Y*m*h*.44,Z*m*wide*.43)}
  heart.computeVertexNormals();if(!festive)k.add(heart,0x3f5a30,[0,h*.5,0],[0,0,0],.7);
  for(let i=0;i<5;i++){const t=i*1.26+r();k.rod(.03,[Math.cos(t)*.15,-.1,Math.sin(t)*.15],[Math.cos(t)*wide*.36,h*(.7+.25*r()),Math.sin(t)*wide*.36],0x5d5043,4)}
  if(festive)for(let i=0,n=pick(26,44,70);i<n;i++){ // bare twigs that fork from the stems
   const t=r()*6.28,m=.1+.24*r(),b=[Math.cos(t)*wide*m*.6,h*(.12+m),Math.sin(t)*wide*m*.6],u=t+(r()-.5)*1.1,e=.3+.2*r();
   k.rod(.009+.008*r(),b,[Math.cos(u)*wide*e,h*(.55+.45*r()),Math.sin(u)*wide*e],c[i%c.length],3);
  }
  else for(let i=0,n=pick(90,150,230);i<n;i++){const t=r()*6.28,q=Math.acos(1-1.8*r()),m=.9+.17*r(),e=(.12+.13*r())*pick(1.4,1.15,1);
   k.add(new T.PlaneGeometry(e,e*1.5),c[Math.floor(r()*c.length)],[Math.sin(q)*Math.cos(t)*wide*.47*m,h*(.5+.48*Math.cos(q)*m),Math.sin(q)*Math.sin(t)*wide*.47*m],[r()*3,r()*3,r()*3],1)}},{solid:false});
}
/** Posts with rails, and pickets when `gap` is given. */
function fence(y,points,{h=1,color=0x8d8678,rails=[.3,.85],gap=0,step=2.4,wire=false}={}){
 along(points,step,(x,z,head,L)=>{if(!clear(x,z,.1))return;y.solo(x,z,head,[L,.2],k=>{
  k.box(.09,h+.35,.09,color,[-L/2+.05,h/2-.1,0]);for(const q of rails)k.box(L,wire?.018:.06,wire?.018:.04,color,[0,q*h,0]);
  if(gap)for(let u=-L/2+gap;u<L/2;u+=gap)k.box(.07,h-.1,.02,color,[u,h/2+.02,.03]);
 })});
}
const stone=(y,x,z,size,color=0xb9b7ae)=>y.solo(x,z,x*37%360,[size*1.7,size*1.7],k=>k.add(new T.DodecahedronGeometry(size,1),color,[0,size*.45,0],[.4,.7,.2],1));
/** A heap that nobody drives into: sand, rubble or cut branches. */
const heap=(y,x,z,rx,rz,h,color,head=0,solid=false)=>y.solo(x,z,head,solid?[rx*1.5,rz*1.5]:null,k=>{const g=new T.SphereGeometry(1,14,6,0,Math.PI*2,0,Math.PI/2),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const m=1+.09*Math.sin(p.getX(i)*5+x)*Math.cos(p.getZ(i)*6+z)+.05*Math.sin(p.getZ(i)*11);p.setXYZ(i,p.getX(i)*rx*m,p.getY(i)*h*m-.05,p.getZ(i)*rz*m)}g.computeVertexNormals();k.add(g,color,[0,0,0],[0,0,0],1)},{solid});

function square(y){
 // Bare earth between the houses, worn wider than the mapped tracks, with an island of grass left in it.
 y.pave([[-340,110],[-348.8,115],[-361.3,120.3],[-370.6,123.4],[-374.4,130],[-371.3,126.9],[-365.6,124],[-361.3,122.8],[-355,122.5],[-353.1,124.4],[-342.5,121],[-331,118.5],[-325,117.5],[-325,106]],'dirt');
 y.pave([[-370.6,123.4],[-378.1,127.5],[-386.3,129.1],[-390,137.5],[-395,143.8],[-400.6,152.2],[-390,157.5],[-393.1,151.3],[-391.9,148.1],[-386.3,146.9],[-383.8,145],[-378.1,145],[-371.3,148.1],[-370.9,152.5],[-366.6,151.9],[-364.4,145.6],[-360,140],[-355,135],[-348.8,130],[-342.8,128.8],[-342.5,121],[-353.1,124.4],[-357.5,128.1],[-362.5,131.6],[-366.9,133.1],[-371.3,132.5],[-374.4,130]],'dirt');
 for(const p of [[[-385,140.6],[-382,139.9],[-381.4,142],[-383.6,143.4]],[[-389,142],[-386.6,141.2],[-387.4,144]],[[-378,137.6],[-373.5,136],[-372.6,137.4],[-377,139.4]]])y.pave(p,'#8d775a',{open:true});
 stone(y,-365.2,127.4,.62,0xd6d4cb);stone(y,-366.4,128.6,.28,0xc9c7be);stone(y,-360.2,126.3,.3);
 heap(y,-380.9,144.4,2.5,2,1,0xcfae7f,20,true);y.car(-374.2,140.9,50,1,0x23282b);
 // The roofless shed: grey silicate walls to three metres, bushes and rubble inside, a door at the south side.
 const SILICATE={color:0xaaa497,tones:[0x9a9488,0xb8b2a5,0x8f897d],size:.28},ROCK={color:0x958c80,tones:[0x877e73,0x9f9688,0x7c756d,0x928273],size:.42,thick:.5},BRICK={color:0x9c6a59,tones:[0x8a5a4b,0xab7867,0x7b5145],size:.26,thick:.3,ragged:.8};
 ruin(y,[[-403.4,131.7],[-423.8,122.8]],{h:3.1,seed:11,...SILICATE});ruin(y,[[-423.8,122.8],[-428.1,130.9]],{h:3,seed:12,...ROCK});
 ruin(y,[[-428.1,130.9],[-418.2,135.5]],{h:2.9,seed:13,...SILICATE});ruin(y,[[-416.6,136.2],[-402.5,142.8]],{h:3.1,seed:14,...ROCK});
 ruin(y,[[-402.5,142.8],[-399.8,137.6]],{h:3,seed:15,...ROCK,ragged:.9});
 ruin(y,[[-399.2,137.2],[-395.2,138.6]],{h:1.9,seed:16,...BRICK});ruin(y,[[-395,138.3],[-393.8,135.4]],{h:1.7,seed:17,...BRICK});
 for(const [x,z,s] of [[-420.5,127,1.7],[-416.5,130.6,1.5],[-412,130.2,1.3],[-408.6,134.4,1.6],[-404.8,137.4,1.3],[-422.8,130.4,1.4]])bush(y,x,z,s*1.3,s*1.5);
 for(const [x,z,c] of [[-413.6,134.6,0xa49b8d],[-410.4,137,0x9d8272],[-418.6,130.6,0x8d857a],[-397.3,136.2,0xa5705a]])heap(y,x,z,1.3,1,.6,c,x*17%180);
 // The garage of white brick beside it, a flat roof that falls to the back, a door of dark planks.
 y.solo(-396.9,130.1,111,[5.7,9.6],k=>{
  const W=5.7,D=9.6,h=2.95,B=0xd3d0c5;k.box(W,h+.5,D,B,[0,h/2-.25,0]);k.box(W+.4,.16,D+.4,0x4c4b49,[0,h+.06,0],[.02,0,0]);k.box(W+.42,.1,.06,0x8b8378,[0,h+.02,D/2+.2]);
  for(let i=0;i<14;i++)k.box(W+.008,.012,D+.008,0xbbb7ab,[0,.1+i*.2,0]);
  k.box(1.25,2.15,.05,0x4e5a5b,[-1.75,1.05,D/2+.02]);for(let i=0;i<6;i++)k.box(.02,2.1,.02,0x333c3d,[-2.3+i*.22,1.05,D/2+.05]);k.box(1.25,.05,.05,0x2f3334,[-1.75,1.5,D/2+.05]);
  k.box(.75,.85,.05,0x5b4a3b,[.15,1.75,D/2+.02]);k.box(.6,.7,.03,0x30363a,[.15,1.75,D/2+.05]);k.box(.04,.7,.03,0x5b4a3b,[.15,1.75,D/2+.07]);
  for(const x of [-2,1.6]){k.box(.05,.4,.7,0x2c3032,[-W/2-.02,2.1,x]);k.box(.05,.4,.7,0x2c3032,[W/2+.02,2.1,x])}
  k.rod(.07,[1.1,h,2.6],[1.1,h+1.1,2.6],0x3c3937,7);
 });
 y.put('bin',-390.7,136.4,111,{color:0x2f3436});y.put('bin',-390.2,134.7,111,{color:0x35564f});
 stone(y,-396.5,140.6,.5,0x9c8b7a);y.put('barrel',-398.6,144.6,0,{color:0x7f93a3});
}

function gardens(y){
 // In front of Zviedru vārtu 3: a car, a circle of sand, benches at the doors, the stone pillars of the old gate.
 y.car(-412.4,146.9,115,0,0x2f6f73);
 const ring=[];for(let i=0;i<14;i++)ring.push([-431.3+2.2*Math.cos(i*Math.PI/7),139.4+2.1*Math.sin(i*Math.PI/7)]);y.pave(ring,'sand');
 for(const [x,z] of [[-438.1,134.2],[-440.3,137]])y.solo(x,z,140,[.85,.85],k=>{k.box(.72,2.5,.72,0xa89c8a,[0,.95,0]);for(let i=0;i<4;i++)k.box(.8,.26,.8,i%2?0x8c8173:0x9a8f80,[0,.25+i*.52,0]);k.box(1,.12,1,0x3d3f44,[0,2.24,0]);k.add(new T.ConeGeometry(.66,.42,4),0x45474c,[0,2.5,0],[0,Math.PI/4,0],1)});
 const at=(p,q,x,v)=>{const L=Math.hypot(q[0]-p[0],q[1]-p[1]),u=[(q[0]-p[0])/L,(q[1]-p[1])/L];return [p[0]+u[0]*x-u[1]*v,p[1]+u[1]*x+u[0]*v]};
 const F=[[-393.2,165.27],[-436.8,145.38]],B=[[-441.88,156.38],[-398.28,176.28]];
 y.put('bench',...at(...F,7.6,.75),24);y.put('bench',...at(...F,30.4,.75),24);y.put('flowers',...at(...F,34.4,.8),24);
 // Behind it: flowers along the wall, a wire fence on wooden posts, beds, the washing line.
 for(const x of [5.8,9.6,13.2,17,20.6,24.2,31.4])y.put('flowers',...at(...B,x,.85),204);
 y.pave([at(...B,.5,.3),at(...B,34,.3),at(...B,34,1.5),at(...B,.5,1.5)],'soil');
 fence(y,[at(...B,5,3.4),at(...B,15,3.6)],{h:1.15,color:0x7d6f5e,rails:[.15,.5,.85],wire:true});fence(y,[at(...B,17.5,3.6),at(...B,36,3.6)],{h:1.15,color:0x7d6f5e,rails:[.15,.5,.85],wire:true});
 y.put('potatoes',-429.6,167.4,114);y.put('greens',-421.4,172.1,114);y.put('greens',-409.2,174.1,114);y.put('line',-400.8,180.6,24);
 y.put('shed',-371.45,167.2,120,{color:0x8b8273});
 // Zviedru vārtu 1: a clipped hedge to the street, boulders at the corner, the slab path between two hedges, lilacs.
 y.hedge([[-371.8,89.4],[-384,94.9]],{h:1.6});for(const [x,z,s] of [[-409.6,107.2,.4],[-408.9,108.4,.45],[-408,109.7,.38]])stone(y,x,z,s,0xd2d0c7);
 y.path([[-346.3,104.5],[-346.4,113]],1.6,'slabs');for(const x of [-349.4,-343.4])y.hedge([[x,104.5],[x,113.4]],{h:1.2});
 for(const [x,z,w,h] of [[-393.4,126.6,2.4,2.6],[-387.6,123.8,2.6,2.8],[-384.4,122.2,2.2,2.4],[-381,120.8,2.6,2.7],[-377.6,119,2.3,2.4],[-374.4,117.2,2.4,2.5],[-402.8,112.8,2.6,2.9],[-401.6,116.2,2.3,2.6],[-399.6,120,2.4,2.7],[-372.8,113,2.4,2.8],[-374.4,109.4,2.2,2.5],[-376.4,105.4,2.5,2.7]])bush(y,x,z,w,h);
 y.path([[-405.6,113.4],[-404.6,117.4],[-399.6,122],[-397,124.6]],1,'dirt');
 // The gardens at the bottom: soil, a picket fence, a greenhouse, sheds.
 for(const p of [[[-413.1,220],[-406.9,213.8],[-403.1,216.9],[-410.6,220.9]],[[-410.6,221.3],[-403.1,217.5],[-400,220.6],[-405,225.9]],[[-404.4,212.5],[-399.4,210.6],[-398.8,213.1],[-403.1,215.6]]])y.pave(p,'soil');
 y.put('greens',-406.2,221.4,30);y.put('potatoes',-403.7,220.2,30);y.put('tunnel',-409.3,214.4,315,{scale:.8});y.put('shed',-418.1,211.6,120,{color:0x857b6c});y.put('shed',-395.3,211.3,200,{color:0x948a79});y.put('barrel',-411.8,223.4,0,{color:0x3d6b91});
 fence(y,[[-414.6,220.6],[-405.2,227.6],[-398.2,221.2]],{h:1,color:0xa29b8e,gap:.17});
 y.solo(-403.8,203.9,0,[1.2,1.2],k=>k.add(new T.CylinderGeometry(.6,.62,.3,14),0xaaa69c,[0,.05,0],[0,0,0],1));
}

function uzvarasYards(y){
 // Uzvaras 2: hedges along the drive, cars at its edge, slabs to both entrances.
 y.hedge([[-347.8,131.6],[-347.8,145],[-346.6,162],[-345.3,169.6]],{h:1.35});y.hedge([[-345.9,170],[-350,170.4]],{h:1.6});y.hedge([[-345.6,173.1],[-350,173.3]],{h:1.6});y.hedge([[-344.6,174.6],[-342.4,190.8]],{h:1.35});
 y.path([[-343,171.7],[-352.4,171.9]],1.1,'worn');y.hedge([[-349.4,131.2],[-364.2,160.8]],{h:1.25});
 for(const [x,z,t,c] of [[-346,146.3,1,0x24292c],[-345.4,150.9,0,0x2d333c],[-344.2,161.9,2,0x3a3431]])y.car(x,z,173.5,t,c);
 y.car(-329.7,189.75,97,0,0xd9dad6);y.car(-338.6,125.4,80,2,0xc9c7bd);
 y.path([[-340.6,162.4],[-337.6,162.1]],3.4,'concrete');y.path([[-338.9,179.6],[-335.8,179.2]],3.4,'concrete');
 y.pave([[-340.6,194.4],[-338.8,198.1],[-333.8,196.9],[-330,194.4],[-321.3,193.8],[-321.3,190.6],[-327.5,188.5],[-335,189.7]],'gravel');
 y.hedge([[-319,190.6],[-298.7,188.9],[-299.2,179]],{h:1.2});
 y.put('line',-351.3,180.4,75);bush(y,-354.2,176.2,1.9,.95,[0x5f7842,0x6b834a,0x546b3a,0x6e6846]);y.put('bench',-321.3,170.6,83);y.put('bin',-339.8,128.7,262,{color:0xd3b23c});y.put('bin',-339.6,130.4,262,{color:0x3f7a4c});
 // The court of Uzvaras 6: asphalt to the kerbs of the green strips, five cars, a low wall with a bench on it.
 y.pave([[-360,227.5],[-346.3,231.9],[-332.5,245],[-319.4,251.9],[-321.9,256.3],[-332.5,261.3],[-337.5,253.8],[-346.9,240],[-352.5,233.1]],'oldAsphalt');
 for(const [x,z,t,c] of [[-329.7,244.3,1,0xe1e1dc],[-328.1,246.7,0,0x8fa3b3],[-326.4,249.1,2,0x2b2f33],[-324.4,251.7,2,0x1f7f62],[-321.9,254,1,0x6f7f8d]])y.car(x,z,62,t,c);
 const A=(x,v)=>[-334.66-.5934*x+.805*v,265.14-.805*x-.5934*v],B=(x,v)=>[-316.49-.9226*x-.3859*v,257.54+.3859*x-.9226*v]; // along the two fronts
 for(const x of [5.4,8.4,16,18.4,22,24.6,33.4])y.put('flowers',...A(x,1.25),53.6);for(const x of [2.2,11.4,13.2])y.put('flowers',...B(x,.72),337.3);
 for(const [x,z] of [A(6.9,1.2),A(20.2,1.2),A(26.4,1.15)])y.put('currant',x,z,40,{scale:.7});
 y.put('bench',...A(8.9,2.7),53.6);y.put('frame',-327.2,240.8,150);
 along([[-334.4,240.4],[-331.6,243.1]],2,(x,z,head,L)=>{if(clear(x,z,.3))y.solo(x,z,head,[L,.5],k=>{k.box(L,.9,.36,0x8f887c,[0,.05,0]);k.box(L+.06,.07,.5,0x5d3236,[0,.53,0])})});
 // The gravel lot to the north of it, its cars and the long container.
 y.pave([[-379.4,216.3],[-366.3,217.8],[-361.3,221.9],[-360,227.5],[-365,231.3],[-370,235.6],[-376.9,233.1],[-379.4,225.6],[-380.6,218.8]],'gravel');
 y.car(-379.2,228.6,20,0,0xe0dfd9);y.car(-368,231.3,35,1,0x2c3034);y.car(-371.2,234.6,30,2,0xdcdcd6);y.put('bin',-381.9,219.6,90,{color:0x3f7a4c});
 y.solo(-388.3,235,126,[8.3,2.8],k=>{k.box(8.3,2.7,2.8,0x8b8f86,[0,1.2,0]);for(let i=0;i<28;i++)k.box(.1,2.4,2.86,0x7c8078,[-4+i*.296,1.25,0]);k.box(8.4,.08,2.95,0x6d655c,[0,2.6,0]);k.box(1.6,2.1,.06,0x5c625e,[2.2,1.05,1.43])});
 y.path([[-370,237.5],[-367.8,248.6],[-361.6,256.4],[-354.6,262.8],[-347.6,270.6],[-341.8,274.6],[-333.6,276.6]],1.2,'dirt');
 y.hedge([[-367.8,243],[-369,238],[-366,233.8]],{h:1.2});
 for(const [x,z] of [[-322.6,275.6],[-319.8,273.8]])y.put('greens',x,z,157);y.pave([[-324.6,275],[-318.7,272.4],[-317.6,275],[-323.4,277.6]],'soil');
}

function vainodesYards(y){
 // Vaiņodes 1. The retaining wall and its hedge come from the map.
 for(const [x,z] of [[-284.9,48.3],[-283.6,52.9]])y.solo(x,z,280,[.4,.4],k=>k.box(.36,1.4,.36,0xd8d6cd,[0,.55,0]));
 const S=(x,v)=>[-282.56+.9803*x-.1969*v,51.8+.1969*x+.9803*v];
 y.path([S(7.75,1.2),S(7.75,3.4)],1.7,'slabs');y.path([S(18.7,1.2),S(18.7,2.9)],1.5,'slabs');y.pave([S(9.4,.5),S(17,.5),S(17,2.1),S(9.4,2.1)],'soil');
 for(const x of [14.4,16.5])y.put('flowers',...S(x,1.1),168.6);
 for(const x of [5,12.2])y.put('bench',...S(x,x===5?1.6:.64),168.6);y.put('barrel',...S(3.6,.8),0,{color:0x2f62a5});y.put('bench',...S(20.7,.8),168.6);
 y.solo(...S(6.7,4.9),0,[.4,.4],k=>{k.rod(.04,[0,-.1,0],[0,2.5,0],0xb8a98e,7);k.box(.24,1.7,.24,0x5d4b41,[0,1.55,0]);k.add(new T.ConeGeometry(.18,.4,7),0x5d4b41,[0,2.55,0],[0,0,0],1)}); // a folded sunshade
 y.pave([[-252.5,64],[-246,61.9],[-237.5,63.6],[-237,72.6],[-243.4,72.4],[-251,71.2]],'gravel');y.car(-249.8,65.4,150,1,0x24282b);
 y.solo(-247.9,56.4,100,[1.7,1.2],k=>{k.box(1.6,.08,1.1,0xeeeeea,[0,.72,0]);for(const u of [-.7,.7])for(const v of [-.45,.45])k.box(.05,.75,.05,0x8b8f90,[u,.35,v])});
 // Vaiņodes 2: a stony apron behind the house, hedges to the pavement and the drive, worn earth.
 y.pave([[-276,125.2],[-260,129],[-261,132],[-270,131.5],[-276,129.5]],'gravel');
 y.hedge([[-288.4,128.4],[-285.4,142]],{h:1.3});y.hedge([[-283.6,128.8],[-283.4,134]],{h:1.3});
 for(const p of [[[-280.6,133],[-277.4,132.8],[-277,135],[-280,135.2]],[[-258,137.6],[-254.6,137.8],[-254.8,140.2],[-257.8,140]]])y.pave(p,'soil');
 y.pave([[-277.6,119],[-275.4,118.6],[-275,121],[-277.2,121.6]],'slabs');y.put('bench',-272.3,131.07,17);y.put('flowers',-277.2,114.6,282);y.put('flowers',-278.6,111.6,282);
 y.put('line',-262.6,137.2,100);y.put('frame',-271.4,138.6,20);
}

export function yard(y){square(y);gardens(y);uzvarasYards(y);vainodesYards(y)}
