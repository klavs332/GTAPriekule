// Blocks of flats in the centre: Vaiņodes iela 5 and 7, Aizputes iela 2, 3 and 4, with their yards and the
// kitchen gardens by the river. Measured from the aerial photograph of LĢIA, the sides that face a street
// looked up in panoramas of May 2024. What nobody can see from a street is inferred and marked as such.
import * as T from 'three';
import {festive} from './season.js';
import {dice} from './clear.js';

const SILICATE=0xdedbd5,RED=0xa56a57,CONCRETE=0xa9a59b,WHITE=0xf2f1ea;
// The ground shader tells loose gravel from paving by the red-green difference, see roadPaint() in ground.js.
const GRAVEL='#bc9d7e',SOIL='#59392a',FURROW='#3f2012';
const along=([x,z],[u,v],s)=>[x+u*s,z+v*s];

/** Vaiņodes iela 5, 1970: white silicate brick, red panels between the windows, a staircase in each end wall. */
function vainodes5(k,b){
 // The outline of the cadastral survey: three blocks to the north with two recesses between them.
 const p=[[-178.83,80.46],[-167.56,82.61],[-168.19,85.9],[-162.25,87.02],[-161.62,83.74],[-150.44,85.85],[-151.07,89.14],[-145.27,90.26],[-144.64,86.97],[-133.46,89.09],[-136.2,104.23],[-181.8,95.51]];
 const g=k.H(-159,100.6),base=g+.78,top=base+9.35,sill=[0,1,2].map(i=>base+1.3+i*2.8),h=1.32,foot=Math.min(k.low,g)-.6;
 const plinth=(w,x0=0,x1=w.L)=>w.clad({x0,x1,y0:foot,y1:base,tile:'stain',color:CONCRETE,v:-.05});
 const row=(w,list,styles)=>{ // [[middle, width], ...]: windows of all floors with a concrete lintel
  const holes=list.flatMap(([x,W])=>sill.map(y=>({x,y,w:W,h})));
  holes.forEach((o,i)=>{w.window({...o,style:o.w>1.6?(i%7===3?'winTwoBlind':'winTwo'):styles?.[i%styles.length]||(i%5===2?'winBlind':'win'),depth:.13,reveal:SILICATE,sill:i%4===1?0xb9b6ad:0xe9e8e2});w.box({x:o.x,y:o.y+h,w:o.w+.55,h:.17,d:.015,color:CONCRETE})});
  return holes;
 };
 const red=(w,x0,x1)=>{for(const y of sill)w.panel({x:(x0+x1)/2,y:y-.02,w:x1-x0,h:h+.04,v:.012,tile:'brick',color:RED})};
 const south=k.wallBetween(p[11],p[10]);plinth(south);
 south.clad({y0:base,y1:top,tile:'brick',color:SILICATE,holes:row(south,[[2.2,1.95],[4.95,1.35],[8.15,1.35],[10.9,1.9],[17.5,1.95],[20.5,1.95],[24.55,1.95],[27.55,1.95],[34.4,1.95],[37.4,1.4],[40.9,1.4],[43.85,1.95]])});
 for(const [a,c] of [[3.18,4.27],[8.83,9.95],[18.48,19.52],[25.53,26.57],[35.38,36.7],[41.6,42.87]])red(south,a,c);
 for(const x of [6.4,12.55,29.3,39.65])south.pipe({x,y0:g+.1,y1:top,color:0x9da3a6});
 for(const x of [6.1,19,28.6,33.2])south.vent({x,y:base-.42,w:.75,h:.26});
 for(const [x,y] of [[.75,sill[1]-.35],[10.1,sill[1]-.25],[19.05,sill[0]+1.75]])south.dish({x,y});
 south.number('5',{x:.45,y:sill[0]+.75});
 // End walls: red brick, a tall strip of glass blocks over the door, white brick with one window a floor.
 for(const east of [true,false]){
  const w=east?k.wallBetween(p[10],p[9]):k.wallBetween(p[0],p[11]),X=x=>east?x:w.L-x,span=(a,c)=>({x0:Math.min(X(a),X(c)),x1:Math.max(X(a),X(c))});
  plinth(w);w.clad({...span(0,8),y0:base,y1:top,tile:'brick',color:RED});
  const strip={x:X(8.75),y:base+2.75,w:1.35,h:6.1},door={x:X(8.75),y:g+.3,w:1.3,h:2.15};
  w.clad({...span(8,w.L),y0:base,y1:top,tile:'brick',color:SILICATE,holes:[strip,{...door,y:base,h:g+2.45-base},...row(w,[[X(12.25),1.5]])]});
  w.reveal({...strip,depth:.1});
  for(let i=0;i<4;i++)w.panel({x:strip.x,y:strip.y+i*1.525,w:1.35,h:1.45,v:-.09,tile:'plain',color:[0x8ea3a0,0x9fb0ab,0x879a98,0x98aaa5][i]});
  for(let i=1;i<4;i++)w.box({x:strip.x,y:strip.y+i*1.525-.07,v:-.1,w:1.35,h:.09,d:.06,color:0x6f7674});
  for(const s of [-.33,0,.33])w.box({x:strip.x+s,y:strip.y,v:-.1,w:.03,h:6.1,d:.025,color:0x77827f});
  w.door({...door,style:'doorBrown',depth:.05,v:.06});w.steps({x:door.x,y:g+.3,w:2,landing:1.5});
  w.pipe({x:X(7.2),y0:g,y1:g+4.1,color:0x7e8688});
  if(east){
   w.canopy({x:X(9),y:g+2.6,w:2.7,d:1.7,h:.09,color:0x6b3434,edge:0x5a2a2b,posts:0x5e4b43});
   w.box({x:X(6.9),y:g,v:.35,w:.95,h:1.35,d:.4,color:0xa9a78f,far:true});
   b.doorPoint=w.at(door.x,.3);
  }else{ // the porch at the other end is closed with boards
   for(const s of [-1,1])w.box({x:door.x+s*.95,y:g-.2,v:0,w:.07,h:2.75,d:1.5,color:0x54504b,tile:'slats',far:true});
   w.canopy({x:door.x,y:g+2.55,w:2.1,d:1.7,h:.08,color:0x5d4840,edge:0x4c3b34});
  }
 }
 // The yard side is inferred: the same windows and panels on the three blocks.
 for(const [i,j] of [[9,8],[5,4],[1,0]]){
  const w=k.wallBetween(p[i],p[j]);plinth(w);
  w.clad({y0:base,y1:top,tile:'brick',color:SILICATE,holes:row(w,[[1.75,1.4],[4.35,1.95],[7.05,1.95],[9.65,1.4]])});red(w,2.45,3.38);red(w,8.03,8.95);
  w.pipe({x:.35,y0:g,y1:top,color:0x9da3a6});
 }
 for(const [i,j] of [[8,7],[6,5],[4,3],[2,1]]){const w=k.wallBetween(p[i],p[j]);plinth(w);w.clad({y0:base,y1:top,tile:'brick',color:SILICATE})}
 for(const [i,j] of [[7,6],[3,2]]){const w=k.wallBetween(p[i],p[j]);plinth(w);w.clad({y0:base,y1:top,tile:'brick',color:SILICATE,holes:row(w,[[1.55,1.4],[4.35,1.4]])});red(w,2.25,3.65)}
 k.roof.flat({pts:p,y:top,over:.17,edge:.2,color:0x55595e,trim:0x5d6163});
 const R=top+.2,at=(x,y)=>[-198.4+x/14,58.5+y/14],yaw=-.1905;
 {const [x,z]=at(802,506);k.block({x,z,y:R,w:7.3,d:3.4,h:1.35,yaw,color:0xa39e93,tile:'stain'});k.block({x,z,y:R+1.35,w:7.6,d:3.7,h:.12,yaw,color:0x7a7974})}
 {const [x,z]=at(590,472);k.block({x,z,y:R,w:23,d:.45,h:.28,yaw,color:0x9c9d9b,far:false})}
 for(const [X,Y,w,d,h,c] of [[300,408,1,.95,1.2],[350,490,.6,.9,1.35,RED],[353,405,.55,.75,1.1],[412,403,.7,.5,1],[425,460,1,.5,1.1],[456,466,1.2,.5,1.1],[530,428,1.2,.55,1.15],[575,490,.8,.5,.95],[677,470,.6,1,1.2],[787,575,.6,1.1,1.45],[745,541,.95,.4,.9],[575,388,.5,.5,.8],[335,322,.5,.5,.8],[395,335,.7,.5,.9],[297,514,.4,.4,.8],[384,522,.4,.4,.8]]){const [x,z]=at(X,Y);k.chimney({x,z,y:R,h,w,d,yaw,color:c||0xc9c5ba,cap:0xa19f99})}
 {const [x,z]=at(595,410);k.block({x,z,y:R,w:1.1,d:1.1,h:.3,yaw,color:0x3e4042})}
 {const [x,z]=at(690,520);k.antenna({x,z,y:R,h:2.8})}
}

/** Vaiņodes iela 7, 1984: three sections stepped along the slope, red brick piers, white bands and closed loggias. */
function vainodes7(k,b){
 const U=[.982,.189],N=[-.189,.982],base=k.grade+.72,top=base+9.25,floor=[0,1,2].map(i=>base+i*2.8),h=1.32,foot=k.low-.6;
 const BAND=0xf6f4ee,GREY=0xb4b1a8,BRICK=0xa8674f;
 const S=[{o:[-107.3,62.6],l:20.9,d:12.3},{o:[-86.45,64.85],l:16,d:11},{o:[-70.42,66.3],l:17.3,d:11.4}];
 const pt=(s,x,y)=>along(along(s.o,U,x),N,y);
 const plinth=w=>w.clad({y0:foot,y1:base,tile:'stain',color:CONCRETE,v:-.04});
 const pier=(w,x0,x1,v=.14)=>w.box({x:(x0+x1)/2,y:base-.1,w:x1-x0,h:top-base+.1,d:v,color:BRICK,tile:'brick',far:true});
 /** White spandrels with grey panels at the height of the windows. */
 function bands(w,x0,x1,list){
  const holes=list.flatMap(([x,W])=>floor.map(y=>({x,y:y+.88,w:W,h})));
  w.clad({x0,x1,y0:base,y1:top,tile:'plaster',color:BAND,holes});
  for(const y of floor){let a=x0;for(const [x,W] of [...list,[x1+1,2]]){const c=Math.min(x1,x-W/2);if(c-a>.05)w.panel({x:(a+c)/2,y:y+.86,w:c-a,h:h+.04,v:.012,tile:'plaster',color:GREY});a=x+W/2}}
  holes.forEach((o,i)=>w.window({...o,style:o.w>1.65?'winTwo':i%5===1?'winBlind':'win',depth:.12,reveal:GREY}));
 }
 function loggias(w,x0,x1,{front=BAND,tile='slats',glass=[]}={}){
  const x=(x0+x1)/2,W=x1-x0,holes=floor.map(y=>({x,y:y+.02,w:W,h:2.5}));
  w.clad({x0,x1,y0:base,y1:top,tile:'plaster',color:BAND,holes});
  holes.forEach((o,i)=>{
   w.loggia({...o,depth:1.25,front,frontTile:tile,rail:1.02,doorSide:i%2?1:-1,back:0xcfcabd});
   if(glass.includes(i))for(let j=0;j<4;j++)w.panel({x:x0+W*(j+.5)/4,y:o.y+1.06,w:W/4-.03,h:1.42,v:-.05,tile:j%3===1?'winBlind':'win'});
   else w.box({x,y:o.y+1.02,v:-.08,w:.07,h:1.48,d:.07,color:0xdedcd4});
  });
 }
 const brick=(w,x0,x1,list=[])=>{
  const holes=list.flatMap(([x,W])=>floor.map(y=>({x,y:y+.88,w:W,h})));w.clad({x0,x1,y0:base,y1:top,tile:'brick',color:BRICK,holes});
  holes.forEach((o,i)=>{w.window({...o,style:i%2?'win':'winBlind',depth:.12});w.box({x:o.x,y:o.y+h,w:o.w+.4,h:.16,d:.02,color:0xcfccc2})});
 };
 // South, to the lawn: read between the trees from Vaiņodes iela.
 {const s=S[0],w=k.wallBetween(pt(s,0,10.4),pt(s,10.9,10.4));plinth(w);brick(w,0,5.3);bands(w,5.3,10.9,[[6.75,1.4],[9.4,1.5]]);
  const r=k.wallBetween(pt(s,10.9,10.4),pt(s,10.9,12.3));plinth(r);brick(r,0,r.L);
  const e=k.wallBetween(pt(s,10.9,12.3),pt(s,20.9,12.3));plinth(e);pier(e,0,.75);bands(e,.75,3.35,[[2.05,1.85]]);brick(e,0,.75);pier(e,3.35,3.75);brick(e,3.35,3.75);loggias(e,3.75,9.4,{glass:[0,2]});brick(e,9.4,10);pier(e,9.4,10)}
 {const s=S[1],w=k.wallBetween(pt(s,0,s.d),pt(s,s.l,s.d));plinth(w);for(const [a,c] of [[0,.6],[5.6,6],[10.2,10.6],[15.4,16]]){brick(w,a,c);pier(w,a,c)}
  loggias(w,.6,5.6,{glass:[0]});bands(w,6,10.2,[[8.1,1.95]]);loggias(w,10.6,15.4,{front:0x77897f,glass:[1]})}
 {const s=S[2],w=k.wallBetween(pt(s,0,s.d),pt(s,s.l,s.d));plinth(w);for(const [a,c] of [[0,1.1],[6.4,6.9]]){brick(w,a,c);pier(w,a,c)}
  loggias(w,1.1,6.4,{front:BRICK,tile:'brick',glass:[0]});bands(w,6.9,10.7,[[8.4,1.9]]);brick(w,10.7,w.L,[[12,1.4]])}
 // Ends and the returns between the sections.
 {const s=S[0],w=k.wallBetween(pt(s,0,0),pt(s,0,10.4));plinth(w);brick(w,0,w.L)}
 {const s=S[2],w=k.wallBetween(pt(s,s.l,s.d),pt(s,s.l,0));plinth(w);brick(w,0,8);bands(w,8,w.L,[[9.7,1]])}
 // North, to the drive: the doors are where the slabs lie in the photograph, the windows are inferred.
 const north=[[14.3,[[2.2,1.95],[5.3,1.95],[8.4,1.4],[11,1.4],[17,1.4],[19.2,1]]],[9.1,[[2,1.95],[5.6,1.4],[12.1,1.4],[14.4,1.4]]],[9.2,[[2.1,1.4],[5.6,1.95],[12.2,1.4]]]];
 S.forEach((s,i)=>{
  const w=k.wallBetween(pt(s,s.l,0),pt(s,0,0)),[d,list]=north[i],D=w.L-d,X=list.map(([x,W])=>[w.L-x,W]).sort((q,r)=>q[0]-r[0]);
  plinth(w);const end=i===2?14:w.L-.4,cut=i===2?w.L-end:.4;
  brick(w,0,cut);bands(w,cut,D-1.5,X.filter(q=>q[0]<D));bands(w,D+1.5,w.L-.4,X.filter(q=>q[0]>D));brick(w,w.L-.4,w.L);
  const door={x:D,y:base-.45,w:1.4,h:2.2},hole=[{...door,y:base,h:1.75},...[1,2].map(j=>({x:D,y:base+j*2.8-.25,w:1.7,h:1.35}))];
  w.clad({x0:D-1.5,x1:D+1.5,y0:base,y1:top,tile:'brick',color:BRICK,holes:hole});for(const o of hole.slice(1))w.window({...o,style:'winTwo'});
  w.door({...door,style:i===1?'doorGreen':'doorBrown',depth:.04,v:.05});w.steps({x:D,y:base-.45,w:2.2,landing:1.5});
  w.canopy({x:D,y:base+2.02,w:3.1,d:2,h:.2,color:0xb5b0a5,edge:0x55595c});
  for(const q of [-1,1])k.solid([w.at(D+q*1.45),w.at(D+q*1.45,1.75)]);
  for(const q of [-1,1])w.box({x:D+q*1.45,y:foot+.3,w:.18,h:base+2.02-foot-.3,d:1.8,color:BRICK,tile:'brick',far:true});
  if(i===1)b.doorPoint=w.at(D,.4);
  if(i===0)w.number('7',{x:D+2,y:base+2.2});
  // The roof, walls of brick above it between the sections, and flues across the house.
  const pts=i?[pt(s,0,0),pt(s,s.l,0),pt(s,s.l,s.d),pt(s,0,s.d)]:[pt(s,0,0),pt(s,s.l,0),pt(s,s.l,s.d),pt(s,10.9,s.d),pt(s,10.9,10.4),pt(s,0,10.4)];
  k.roof.flat({pts,y:top,over:.1,edge:.25,color:[0x4a4e54,0x7c7e79,0x5c636c][i],trim:0xcfcdc6});
 });
 for(const [i,x,y0,y1] of [[1,-.1,-.1,12.4],[2,-.1,-.1,11.6],[2,17.25,-.05,11.45],[0,.1,0,10.45]]){const [x1,z1]=pt(S[i],x,(y0+y1)/2);k.block({x:x1,z:z1,y:foot,w:.4,d:y1-y0-.04,h:base-foot,yaw:-.19,color:CONCRETE,tile:'stain'});k.block({x:x1,z:z1,y:base,w:.42,d:y1-y0,h:top-base+(i?.75:.4),yaw:-.19,color:BRICK,tile:'brick'});k.block({x:x1,z:z1,y:top+(i?.75:.4),w:.52,d:y1-y0+.1,h:.07,yaw:-.19,color:0xb9b7b0})}
 {const s=S[2],[x,z]=pt(s,3.8,5.7);k.block({x,z,y:top+.26,w:7.2,d:11,h:.03,yaw:-.19,color:0x45423f,tile:'slats'})}
 for(const [X,Y,w,d,c] of [[290,375,.75,3.2],[378,393,.75,3.1],[423,403,.75,3.1],[650,415,.75,3.1],[608,408,1.5,2.1,0x8c5b45],[830,425,.75,2.9],[873,435,.75,3],[962,455,1.1,3.6]])k.chimney({x:-123.6+X/14,z:38.5+Y/14,y:top+.25,h:.95,w,d,yaw:-.19,color:c||0x9b9488,cap:0xa9a79f});
}

/** Aizputes iela 3, 1960: silicate brick under a slate roof. */
function aizputes3(k,b){
 const p=b.p,g=k.H(-252.4,-170),base=g+.65,eaves=g+9.75,ridge=eaves+2.4,foot=k.low-.6,sill=[0,1,2].map(i=>base+1.12+i*2.92),h=1.34,C=0xd9d2c0;
 const wall=(q,r,list,extra=[])=>{
  const w=k.wallBetween(q,r),holes=list.flatMap(([x,W])=>sill.map(y=>({x:x<0?w.L+x:x,y,w:W,h})));
  w.clad({y0:foot,y1:base,tile:'stain',color:CONCRETE,v:-.04});w.clad({y0:base,y1:eaves,tile:'brick',color:C,holes:[...holes,...extra]});
  holes.forEach((o,i)=>w.window({...o,style:o.w>1.6?(i%4===2?'winTwoBlind':'winTwo'):o.w<.8?(i%4===1?'winDark':'winSide'):i%5===3?'winBlind':'win',depth:.14,reveal:C,sill:i%3?0xd9d8d2:0x9a958a}));return w;
 };
 const east=wall(p[3],p[0],[[5.43,1.95],[9.7,1.4],[11.25,.62],[13.42,.62],[14.97,1.4],[19.24,1.95]]);
 for(const x of [8,16.7])east.pipe({x,y0:g+.1,y1:eaves,color:0x2f3133});
 east.box({x:1.75,y:g+.05,v:.05,w:.8,h:1.35,d:.4,color:0x6f3b2c,far:true});east.number('3',{x:.9,y:g+3.4});
 east.vent({x:12.9,y:base-.1,w:.45,h:.4});
 wall(p[2],p[3],[[3.2,1.35],[-3.1,1.35]]);wall(p[0],p[1],[[3.1,1.35],[-3.2,1.35]]);
 // The yard side with the staircase is inferred.
 const D=12.33,door={x:D,y:g+.25,w:1.4,h:2.2},hole=[{...door,y:base,h:g+2.45-base},...[1,2].map(i=>({x:D,y:sill[i]-1.25,w:1.35,h:1.4}))];
 const west=wall(p[1],p[2],[[3,1.95],[6.6,1.4],[9.3,1.4],[-9.3,1.4],[-6.6,1.4],[-3,1.95]],hole);
 for(const o of hole.slice(1))west.window({...o,style:'winTwo'});west.door({...door,depth:.05,v:.05});west.steps({x:D,y:g+.25,w:2.2,landing:1.4});
 west.canopy({x:D,y:g+2.62,w:2.6,d:1.4,h:.12,color:0xa7a297});for(const x of [7.9,16.8])west.pipe({x,y0:g,y1:eaves,color:0x2f3133});
 b.doorPoint=west.at(D,.4);
 const r=k.roof.pitched({along:1,eaves,ridge,over:.4,color:0xa5a49c,tile:'sheet',trim:0x4a4745});
 for(const [i,j] of [[2,3],[0,1]])k.roof.gable(k.wallBetween(p[i],p[j]),{eaves,ridge,tile:'brick',color:C});
 const yaw=-b.a,mid=[(r.A[0]+r.C[0])/2,(r.A[1]+r.C[1])/2];
 k.block({x:mid[0],z:mid[1],y:ridge+.12,w:Math.hypot(r.C[0]-r.A[0],r.C[1]-r.A[1]),d:.42,h:.07,yaw,color:0xd4d5d2});
 for(const [x,z,w,d,y] of [[-260.4,-163,.75,.5,ridge],[-258.3,-180,.75,.5,ridge],[-264.3,-176,.55,.75,ridge-1.2],[-264.9,-169.8,.55,.75,ridge-1.2],[-257.1,-173,.6,1.3,ridge-.9],[-257.3,-169.2,.55,.6,ridge-.9]])k.chimney({x,z,y,h:1.35,w,d,yaw,color:0x9a5f4e});
 for(const [x,z,q] of [[-260.6,-161.5,2.6],[-260.2,-164.8,3.1],[-259.7,-169.5,2.3],[-258.9,-175.5,1.9],[-258.6,-178.4,2.7]])k.antenna({x,z,y:ridge+.1,h:q});
}

/** Aizputes iela 2, 1957: tan render, the middle has two full storeys, the ends come lower under the same ridge. */
function aizputes2(k,b){
 const [A,B,C,D]=b.p,g=k.H(-238.9,-62),base=g+.55,mid=g+6.6,low=g+4.75,ridge=g+10.5,foot=k.low-.6,TAN=0xbfb09b,a0=5,a1=16.9;
 const lower=base+.95,upper=base+3.75,h=1.45;
 const side=(w,rows,extra=[])=>{
  const holes=rows.map(([x,y,W,style,H=h])=>({x,y,w:W,h:H,style}));
  w.clad({x0:-.05,x1:w.L+.05,y0:foot,y1:base,tile:'stain',color:0x9c948a,v:.05});
  w.clad({x0:0,x1:a0,y0:base,y1:low,color:TAN,holes});w.clad({x0:a0,x1:a1,y0:base,y1:mid,color:TAN,holes:[...holes,...extra]});w.clad({x0:a1,y0:base,y1:low,color:TAN,holes});
  for(const o of holes)w.window({...o,depth:.15,reveal:TAN,sill:0xa89a86});
  w.box({x:w.L/2,y:base+3.05,w:w.L,h:.14,d:.05,color:0xb89f80,far:true});return w;
 };
 const door=(w,x,depth)=>{const o={x,y:g+.3,w:1.35,h:2.25};w.door({...o,style:'doorGreen',depth:.04,v:.06});w.steps({x,y:g+.3,w:1.9,landing:1.1});return o};
 const west=k.wallBetween(A,B);
 side(west,[[2.5,lower+.1,.95,'winWood'],[5.75,lower,1.3,'winWood'],[8.35,lower,1.15,'win'],[13.7,lower,1.2,'win'],[16.3,lower,1.2,'win'],[19.4,lower,1.1,'win'],[7,upper,1.2,'winWood'],[10.95,upper,1.25,'win'],[14.9,upper,1.25,'win']],[{x:10.9,y:base,w:1.35,h:g+2.55-base}]);
 door(west,10.9);b.doorPoint=west.at(10.9,.4);west.canopy({x:10.9,y:g+2.75,w:1.7,d:.7,h:.08,color:0x6d5a49,edge:null});west.number('2',{x:12,y:g+2.6});
 // The yard side is inferred, its porch shows in the aerial photograph.
 const east=k.wallBetween(C,D);
 side(east,[[2.4,lower,1.1,'win'],[5.7,lower,1.2,'win'],[8.2,lower,1.2,'winBlind'],[13.6,lower,1.2,'win'],[16.2,lower,1.2,'win'],[19.4,lower,1.1,'winWood'],[7,upper,1.2,'win'],[10.9,upper,1.2,'win'],[14.9,upper,1.2,'winBlind']]);
 for(const s of [-1,1])east.box({x:10.9+s*1.2,y:foot,w:.12,h:g+2.5-foot,d:1.9,color:0x9b8a72,tile:'slats',far:true});
 east.box({x:10.9,y:foot,v:1.8,w:2.5,h:g+2.6-foot,d:.1,color:0xa08d73,tile:'slats',far:true});east.panel({x:10.9,y:g+.25,w:.95,h:2,v:1.92,tile:'doorBrown'});
 east.canopy({x:10.9,y:g+2.6,w:2.9,d:2.2,h:.1,color:0x9aa1a3,edge:null});
 for(const [q,r] of [[B,C],[D,A]]){
  const w=k.wallBetween(q,r),holes=[[3.2,lower,1.2],[9.5,lower,1.2],[4,upper,1.15],[8.7,upper,1.15]].map(([x,y,W],i)=>({x,y,w:W,h:y===upper?1.35:h,style:i===2?'winWood':'win'}));
  w.clad({x0:-.05,x1:w.L+.05,y0:foot,y1:base,tile:'stain',color:0x9c948a,v:.05});w.clad({y0:base,y1:low,color:TAN,holes});for(const o of holes)w.window({...o,depth:.15,reveal:TAN,sill:0xa89a86});
  // The gable above the low eaves, cut round the upper windows: strips as wide as the roof lets them be.
  const m=w.L/2,slope=m/(ridge-low),half=y=>(ridge-y)*slope,skin=(...q)=>k.face(q.map(([x,y])=>[...at3(w,x,y),x/3.15,-y/3.15]),TAN,'plaster'),y2=upper+1.45,u=half(y2);
  w.clad({x0:m-u,x1:m+u,y0:low,y1:y2,color:TAN,holes:holes.slice(2)});
  skin([m-half(low),low],[m-u,low],[m-u,y2]);skin([m+u,low],[m+half(low),low],[m+u,y2]);skin([m-u,y2],[m+u,y2],[m,ridge]);
  w.panel({x:w.L/2,y:low+3.4,w:.75,h:.85,v:.02,tile:'winDark'});
 }
 // Roofs: the ends steep and low, the middle shallow and high, sheet metal along the step.
 const lerp=(q,r,t)=>[q[0]+(r[0]-q[0])*t,q[1]+(r[1]-q[1])*t],cut=(s,e)=>[lerp(A,B,s/21.86),lerp(A,B,e/21.86),lerp(D,C,e/21.86),lerp(D,C,s/21.86)];
 for(const [s,e] of [[0,a0],[a1,21.86]])k.roof.pitched({pts:cut(s-(s?.4:0),e+(s?0:.4)),along:0,eaves:low,ridge:ridge-.04,over:.35,color:0x807e78,trim:0x5b4a40});
 k.roof.pitched({pts:cut(a0,a1),along:0,eaves:mid,ridge,over:.3,color:0x868480,trim:0xb3b9bb});
 for(const x of [a0,a1])for(const w of [west,east]){const X=w===west?x:w.L-x;k.face([at3(w,X,low-.2,0),at3(w,X,mid,0),at3(w,X,ridge,-6.3),at3(w,X,ridge-.3,-6.3)],0xb09a7c,'plaster',.85)}
 const spot=(s,d)=>along(lerp(A,B,s/21.86),[.93,.368],d),yaw=west.yaw;
 for(const [s,d,y] of [[5.9,5.7,ridge],[9.6,3.1,ridge-1.9],[12.7,3.1,ridge-1.9],[9.9,9.3,ridge-1.8],[12.6,9.3,ridge-1.8]]){const [x,z]=spot(s,d);k.chimney({x,z,y,h:1.05,w:.85,d:.5,yaw,color:0xd5d1c6,cap:0xaaa79f})}
 for(const [s,H] of [[6.8,3.6],[9.7,3],[10.8,3.1],[14,2.2]]){const [x,z]=spot(s,6.2);k.block({x,z,y:ridge,w:.045,d:.045,h:H,yaw,color:0x5b5d5e,far:false});k.block({x,z,y:ridge+H*.62,w:.7,d:.03,h:.03,yaw,color:0x5b5d5e,far:false})}
}
const at3=(w,x,y,v=0)=>{const [X,Z]=w.at(x,v);return [X,y,Z]};

// Aizputes iela 4 stands with its gable to Dambja iela, eight metres east of its outline on the map.
const FOUR={m:[-110.73,-159.99],a:[-.788,.615],c:[.615,.788],l:18.4,half:5.75}; // half a metre narrower than measured: a tree of the survey stands at each eave
/** Aizputes iela 4, 1925: the ruin that got a new roof in 2024, tarred paper and bare laths on the gable. */
function aizputes4(k,b){
 const {m,a,c,l,half}=FOUR,pt=(s,t)=>along(along(m,a,s),c,t),g=k.H(...pt(0,0)),foot=Math.min(...[[0,-half],[0,half],[l,-half],[l,half]].map(q=>k.H(...pt(...q))))-.6;
 const eaves=g+1.05,ridge=g+8,WINE=0x74392c,WOOD=0xc79f69,PAPER=0x2f2b2a,BOARD=0x54382a,wide=y=>half*(ridge-y)/(ridge-eaves);
 const front=k.wallBetween(pt(0,half),pt(0,-half)),back=k.wallBetween(pt(l,-half),pt(l,half)),M=half;
 for(const w of [front,back,k.wallBetween(pt(l,half),pt(0,half)),k.wallBetween(pt(0,-half),pt(l,-half))])w.clad({y0:foot,y1:eaves,tile:'stain',color:0xaaa69b});
 k.roof.gable(front,{eaves,ridge,tile:'plain',color:PAPER});k.roof.gable(back,{eaves,ridge,tile:'slats',color:0x77695b});
 const holes=[{x:M-1.6,y:g+1.95,w:.98,h:2.1},{x:M+.85,y:g+2,w:.9,h:1.95},{x:M-.05,y:g+5.3,w:.62,h:1.4}];
 for(let y=eaves+.05;y<ridge-.35;y+=.27){
  const u=wide(y+.1)-.05;let x=M-u;
  for(const o of [...holes].sort((q,r)=>q.x-r.x)){if(y+.09<o.y||y>o.y+o.h)continue;if(o.x-o.w/2>x)front.box({x:(x+o.x-o.w/2)/2,y,w:o.x-o.w/2-x,h:.09,d:.045,color:y%1<.5?WOOD:0xb98f5c,far:true});x=o.x+o.w/2}
  if(M+u-x>.05)front.box({x:(x+M+u)/2,y,w:M+u-x,h:.09,d:.045,color:y%1<.5?WOOD:0xb98f5c,far:true});
 }
 for(const o of holes.slice(0,2)){front.panel({...o,v:.012,color:0x15130f});front.panel({x:o.x+(o.x<M?.05:0),y:o.y,w:o.w-.12,h:o.h*.76,v:.02,color:0xa69a86,tile:'stain'});for(const s of [-1,1])front.box({x:o.x+s*o.w/2,y:o.y-.05,w:.07,h:o.h+.1,d:.06,color:0x5a4433});front.box({x:o.x,y:o.y-.1,w:o.w+.25,h:.08,d:.09,color:WOOD})}
 front.number('4',{x:M+3.2,y:g+2.3});b.doorPoint=back.at(M,.4);
 back.panel({x:M,y:g+.2,w:1.2,h:2.1,v:.03,tile:'doorBrown'});for(const s of [-2.6,2.6])back.panel({x:M+s,y:g+1.5,w:1.1,h:1.4,v:.02,tile:'winDark'});
 k.roof.pitched({pts:[pt(0,-half),pt(l,-half),pt(l,half),pt(0,half)],along:0,eaves,ridge,over:.27,color:WINE,trim:BOARD,thick:.16});
 // The cross wing: a gable on posts to both sides, its walls are not closed yet.
 const s0=5.9,s1=12.1,e=g+4.75,r=g+7.4,out=half+.15;
 for(const q of [-1,1]){
  const P=q>0?[pt(s0,0),pt(s0,out),pt(s1,out),pt(s1,0)]:[pt(s1,0),pt(s1,-out),pt(s0,-out),pt(s0,0)];
  k.roof.pitched({pts:P,along:0,eaves:e,ridge:r,over:.35,color:WINE,trim:BOARD,thick:.13});
  const w=q>0?k.wallBetween(pt(s1,out),pt(s0,out)):k.wallBetween(pt(s0,-out),pt(s1,-out)),L=w.L;
  for(const x of [.15,L*.36,L*.64,L-.15])w.box({x,y:eaves-.5,v:-.2,w:.2,h:e-eaves+.5,d:.2,color:0x574638,far:true});
  for(const y of [eaves+1.5,e-.2])w.box({x:L/2,y,v:-.18,w:L,h:.18,d:.16,color:0x5f4c3c,far:true});
  k.face([at3(w,.2,eaves+.2,-.1),at3(w,.45,eaves+.2,-.1),at3(w,L*.36,e-.2,-.1),at3(w,L*.36-.25,e-.2,-.1)],0x5f4c3c);
  k.face([at3(w,L-.2,eaves+.2,-.1),at3(w,L-.45,eaves+.2,-.1),at3(w,L*.64,e-.2,-.1),at3(w,L*.64+.25,e-.2,-.1)],0x5f4c3c);
  k.face([at3(w,0,e,-.05),at3(w,L,e,-.05),at3(w,L/2,r,-.05)],q>0?0x4b4038:0x6b5e50,'slats');
  if(q<0)w.clad({x0:0,x1:L*.55,y0:eaves+.4,y1:e,tile:'slats',color:0x7c7164,v:-.03,holes:[{x:L*.3,y:eaves+1.4,w:1.1,h:1.4}]});
 }
 {const [x,z]=pt(5.2,.7);k.chimney({x,z,y:ridge-.3,h:1.35,w:.75,d:.75,yaw:front.yaw,color:0x8f877c,cap:0x6f6a62})}
 {const [x,z]=pt(9.6,3.2);k.chimney({x,z,y:r,h:.95,w:.75,d:.6,yaw:front.yaw,color:0xa06a58,cap:0x7a5a4e})}
}

export const designs=new Map([[659613505,vainodes5],[659613502,vainodes7],[663984053,aizputes3],[659613504,aizputes2],[659613518,aizputes4]]);

/** A hut with a gable roof, the ridge along +Z, or with one slope (`lean`). */
function hut(k,w,d,h,rise,wall,roof,{lean=false,door=0x5b4a3c,edge=.22,stripe=null,boards=.5}={}){
 const s=new T.Shape([[-w/2,-.4],[w/2,-.4],[w/2,h],...(lean?[[-w/2,h+rise]]:[[0,h+rise],[-w/2,h]])].map(q=>new T.Vector2(...q)));
 const body=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});body.translate(0,0,-d/2);k.add(body,wall,[0,0,0],[0,0,0],.7);
 const W=lean?w:w/2,l=Math.hypot(W,rise)+edge,t=Math.atan2(rise,W);
 for(const q of lean?[1]:[-1,1]){
  const x=lean?edge/2*Math.cos(t):q*(W+edge*Math.cos(t))/2,y=h+rise/2-edge*Math.sin(t)/2+.05,c=Array.isArray(roof)?roof[q>0?1:0]:roof;
  k.box(l,.07,d+2*edge,c,[x,y,0],[0,0,-q*t]);
  if(stripe)for(let i=0;i<=Math.round(d/.9);i++)k.box(l,.02,.07,stripe,[x,y+.045,-d/2+i*.9],[0,0,-q*t]);
 }
 if(boards)for(const q of [-1,1]){ // laths over the joints
  const y=lean&&q<0?h+rise:h;for(let z=-d/2+.1;z<d/2;z+=boards)k.box(.03,y,.05,wall,[q*(w/2+.01),y/2-.02,z],[0,0,0],.45);
  for(let x=-w/2+.1;x<w/2;x+=boards){const t=lean?h+rise*(.5-x/w):h+rise*(1-2*Math.abs(x)/w);k.box(.05,t,.03,wall,[x,t/2-.04,q*(d/2+.01)],[0,0,0],.45)}
 }
 if(door!==null){k.box(Math.min(1.1,w*.4),Math.min(1.9,h-.1),.05,door,[0,Math.min(1.9,h-.1)/2,d/2+.02],[0,0,0],.75)}
}
const A2=(x,z)=>[-265+x/16,-95+z/16],A3=(x,z)=>[-300+x/16,-205+z/16],A4=(x,z)=>[-215+x/11,-170+z/11],V7=(x,z)=>[-125+x/14,40+z/14],V5=(x,z)=>[-200+x/14,60+z/14];
const map=(f,list)=>list.map(q=>f(...q));

export function yard(y){
 // Vaiņodes iela 5: the drive at the east end, a car on the worn lay-by, a wooden square at the end of a path.
 y.pave(map(V5,[[915,235],[1030,205],[1060,235],[985,370],[905,372]]),'dirt');
 y.pave(map(V5,[[925,470],[965,475],[945,560],[912,552]]),'slabs');
 y.path(map(V5,[[640,318],[652,235],[662,160]]),.9,'worn');
 y.pave(map(V5,[[665,118],[704,120],[702,152],[664,150]]),'sand');y.put('sandbox',...V5(684,135),10);
 y.car(...V5(945,331),98,1,0xb9bdc0);
 y.path(map(V5,[[245,300],[215,430],[165,575]]),1.5,'dirt');
 y.put('frame',-157,75.2,10);y.put('line',-146.5,77.5,100);y.put('bench',-138.6,85.4,10);
 y.put('wood',-118.6,82.4,265);y.put('wood',-118.4,85.2,85);y.put('wood',-117.2,83.6,175);
 y.solo(-124.2,107.6,195,[1,.6],k=>{k.box(.95,.75,.5,0x9aa3a6,[0,.35,0]);k.box(1.02,.05,.58,0x7f888b,[0,.75,0])});
 y.solo(-170.6,99.4,190,[1.6,1.2],k=>bush(k,2.6,1.9,0xf0efe4),{solid:false});y.solo(-153.4,102.5,190,[.8,.6],k=>bush(k,1.1,1.3));
 y.hedge([[-123.6,92.6],[-122.6,86.8]],{h:1.6});y.hedge([[-121,79.4],[-117.8,79.9]],{h:1.7});

 // Vaiņodes iela 7: old asphalt at the west end, gravel along the north side, a lawn to the south.
 y.pave(map(V7,[[0,268],[95,235],[150,255],[185,300],[125,318],[118,420],[95,512],[0,512]]),'oldAsphalt');
 y.pave(map(V7,[[440,245],[600,250],[650,238],[662,180],[712,176],[722,222],[770,208],[1010,250],[1050,290],[1080,380],[1095,455],[1040,430],[985,330],[850,322],[700,300],[560,290],[440,288]]),GRAVEL);
 y.pave(map(V7,[[1035,275],[1095,262],[1180,430],[1120,470],[1075,420]]),GRAVEL);
 for(const [x,z] of [[445,335],[665,360],[890,378]])y.pave([[-1.5,-3],[1.5,-3],[1.5,3],[-1.5,3]].map(([u,v])=>{const [X,Z]=V7(x,z);return [X+u*.982-v*.189+.3,Z+u*.189+v*.982-.4]}),'concrete');
 y.path(map(V7,[[834,215],[838,130],[826,40]]),1,'slabs');
 y.car(...V7(95,372),92,2,0xb4b8ba);y.car(...V7(92,410),92,0,0x8d959b);y.car(...V7(60,488),95,1,0x23262a);
 y.car(-75.9,55.9,190,0,0xaab0b4);y.car(...V7(1060,292),68,2,0xd6d8d8);y.car(...V7(1115,402),75,1,0xc3c7c8);y.car(...V7(1137,435),76,0,0xdadcdc);
 y.pave(map(V7,[[548,560],[655,572],[645,602],[540,588]]),SOIL,{open:true});y.pave(map(V7,[[785,580],[960,598],[950,618],[780,610]]),SOIL,{open:true});
 for(const [x,z] of [[563,577],[592,582],[622,588],[815,598],[850,602],[890,607]])y.put('flowers',...V7(x,z),190);
 for(const [x,z] of [[335,527],[470,570],[765,585]])y.put('currant',...V7(x,z),0,{scale:1.25});
 y.put('bin',-46.6,64.4,250,{color:0x3d5f49});y.put('bin',-46,66,250,{color:0x4b4f52});
 y.put('bench',-79.8,63.6,10);y.put('frame',-102.6,56.2,10);

 // Aizputes iela 3: gravel round the house, a planted bed in the middle and an old garage of boards.
 y.pave(map(A3,[[270,275],[420,300],[590,290],[570,400],[535,560],[505,720],[560,745],[500,860],[455,905],[395,885],[385,800],[380,725],[230,700],[100,640],[110,628],[330,672],[430,690],[455,600],[480,430],[440,385],[300,350],[240,370],[225,345]]),'dirt');
 y.car(-272.9,-177.2,172,1,0xd4d6d6);y.car(...A3(455,840),20,2,0x5b7594);y.car(...A3(421,822),18,0,0x2f3942);
 const g3=A3(165,293);
 y.solo(...g3,95,[6.6,6.6],k=>{hut(k,6.6,6.4,2.3,.7,0x6d5a49,[0x6f5a4d,0x5f5048],{door:null,stripe:0x54463d});for(const x of [-1.6,1.6]){k.box(2.7,2,.06,0x574437,[x,1,3.23],[0,0,0],.75);k.box(.06,2,.08,0x3e332b,[x,1,3.25])}});
 y.put('compost',...A3(350,610),10);y.put('wood',...A3(200,365),5);
 y.hedge(map(A3,[[300,585],[372,612],[425,632]]),{h:.9});for(const [x,z] of [[330,470],[372,455],[395,520],[340,540],[412,585]])y.put('currant',...A3(x,z));
 y.put('line',-282.5,-174.5,20);y.put('frame',-275.2,-188.8,95);y.put('bin',-272.4,-186.6,140,{color:0x3d5f49});

 // Aizputes iela 2: a gravel turning place, an old shed with a tiled roof below the street, sheds to the east.
 y.pave(map(A2,[[288,1040],[318,930],[352,850],[365,765],[430,772],[600,790],[655,745],[715,645],[748,638],[752,700],[745,800],[800,822],[785,842],[700,862],[620,850],[500,856],[430,895],[365,980],[335,1040]]),GRAVEL);
 y.solo(...A2(236,722),128,[3.7,4.6],k=>{hut(k,3.6,4.5,1.9,1.55,0x7f7a71,[0x5f5c55,0x6b645a],{door:0x6a655c,stripe:0x55524b,boards:.24});k.box(.34,.09,5,0x9a5a42,[0,3.53,0])});
 y.solo(...A2(636,948),110,[6.6,7],k=>{hut(k,6.4,6.8,2.4,1.9,0xb9a88d,[0x4a4d52,0x8c3f3d],{door:0x5b4334,stripe:0x40383a});k.box(1,.9,.05,0x33424a,[2,1.5,3.43])});
 for(const [x,z,w,d,h,roof] of [[1068,658,3,3.4,2,0xc9cccb],[1048,768,3.4,6.8,2.1,0x8c8c87],[965,828,3.2,3.5,1.9,0xbfc3c4],[1016,970,6,4.4,2.2,0x85857f],[1025,597,1.6,2.4,1.8,0x9b9c98],[1010,722,2.2,1.6,1.7,0xb3b1a8]])
  y.solo(...A2(x,z),x===1016?105:198,[w,d],k=>hut(k,w,d,h,.35,0x857866,roof,{lean:true}));
 y.solo(...A2(1090,874),198,[2.1,3.6],k=>greenhouse(k,2,3.5));
 for(const [x,z,c] of [[848,900,0xb3b8b9],[885,928,0x9a6a4c],[922,942,0xc2c4bf],[915,985,0x7d5f55]])y.solo(...A2(x,z),110,[2,1.4],k=>{k.box(1.9,.5,1.2,c,[0,.25,0],[0,.1,0],.7);k.box(1.2,.35,.9,0x8b8379,[.2,.65,0],[0,.5,.05])});
 y.path(map(A2,[[842,860],[850,980],[860,1040]]),1.2,'worn');
 y.put('compost',...A2(978,450),20,{color:0xc98b74});y.put('line',...A2(760,500),20);y.put('bench',...A2(505,770),200);y.put('barrel',...A2(661,655),0,{color:0xa9c0cc});
 y.put('flowers',...A2(420,705),290);y.put('flowers',...A2(360,655),290);y.put('currant',...A2(345,600));y.put('currant',...A2(325,640));
 y.solo(...A2(222,920),110,[2.6,1.8],k=>{k.box(2.5,.35,.1,0x9c988e,[0,.15,.85]);k.box(2.5,.35,.1,0x9c988e,[0,.15,-.85]);for(const x of [-1.2,1.2])k.box(.1,.35,1.7,0x9c988e,[x,.15,0]);k.box(2.3,.2,1.6,0x51463a,[0,.12,0])});

 y.put('wood',-131.4,-155.7,218);

 // Kitchen gardens between Aizputes iela and Dambja iela: ploughed plots on both sides of the grass path.
 const plots=[[[340,418],[450,318],[597,195],[668,297],[540,424],[345,573],[330,550],[368,492]],[[530,456],[706,332],[752,426],[745,452],[622,588]],[[283,662],[500,478],[618,598],[560,645],[440,640],[420,700],[362,800]],[[167,765],[268,682],[357,806],[330,850],[205,832]],[[178,577],[236,545],[340,573],[260,643]],[[95,700],[112,640],[178,580],[238,650],[150,750]]];
 for(const p of plots)y.pave(map(A4,p),SOIL);
 plots.forEach((p,i)=>furrows(y,map(A4,p),i===3||i===4?[.8,.6]:[.6,.8]));
 // Young rows on the lower plots, bare earth on the upper ones, as in early May.
 for(const [x,z,n,kind] of [[222,585,3,'greens'],[250,600,2,'greens'],[330,690,3,'potatoes'],[640,470,2,'greens'],[150,680,2,'greens']])for(let i=0;i<n;i++)y.put(kind,...A4(x+i*13,z+i*16),50);
 y.solo(...A4(673,234),135,[12.2,6],k=>{hut(k,5.6,11.8,2.3,.6,0x8c8374,0x8b8c89,{lean:true,door:null});k.box(1.4,.05,6,0xd9dcda,[2.5,2.55,-1],[0,0,-.107]);for(const z of [-3.6,0,3.6])k.box(.05,1.9,1,0x5f5144,[2.83,.95,z])},{solid:false});
 {const [x,z]=A4(673,234);for(const s of [-3,3])y.solo(x+s*.707,z+s*.707,45,[5.6,5.6],k=>k.box(.5,.05,.5,0x5f5144,[0,-.4,0]))}
 y.solo(...A4(76,613),33,[2.4,5.2],k=>greenhouse(k,2.4,5));y.solo(...A4(124,645),33,[2.1,5.6],k=>greenhouse(k,2,5.4));
 y.solo(...A4(290,470),40,[2.6,4.6],k=>{hut(k,2.5,2.9,1.9,.3,0x8a7a66,0xb9bcb8,{lean:true});k.box(2.3,.06,1.5,0x9cc0cc,[0,1.6,-2.2],[.15,0,0]);for(const q of [-1,1])k.box(.08,1.5,.08,0x6b5a46,[q,.75,-2.8])});
 y.solo(...A4(495,305),57,[1.3,3.6],k=>greenhouse(k,1.2,3.5,.8));
 y.solo(...A4(411,701),145,[2,2.4],k=>hut(k,1.9,2.3,1.8,.25,0x8f8574,0xd8dad6,{lean:true}));
 y.solo(...A4(189,821),145,[2.2,2.2],k=>hut(k,2.1,2.1,1.8,.25,0x8a7c69,0xc7cac8,{lean:true}));
 y.solo(...A4(34,650),35,[1.3,1.8],k=>hut(k,1.2,1.6,1.8,.2,0x958b7c,0xcfd2d0,{lean:true}));
 y.solo(...A4(724,522),58,[3,6],k=>{for(const s of [-1,1]){k.box(.16,.45,5.8,0xa7a296,[s*1.45,.12,0]);k.box(3.05,.45,.16,0xa7a296,[0,.12,s*2.85])}k.box(2.75,.2,5.6,0x51463a,[0,.16,0])});
 y.solo(...A4(553,127),40,[2.6,3.6],k=>{k.box(2.4,1,1.6,0x7fa9bd,[0,.5,-.9],[0,.1,.03],.7);k.box(2.2,.9,1.4,0x57514a,[.1,.45,1],[0,-.1,0],.7)});
 y.solo(...A4(812,540),20,[2.4,2],k=>{k.box(1.8,.6,1.2,0x9fb9c4,[0,.3,0],[0,.4,0],.7);k.box(1.4,.5,1,0x8e8278,[.5,.35,.5],[.1,1,0],.7)});
 y.put('compost',...A4(696,578),30);y.put('barrel',...A4(432,686));y.put('barrel',...A4(300,447),0,{color:0x5f86a0});y.put('barrow',...A4(505,455),50);
 y.put('bench',...A4(780,430),240);
}
/** Darker lines of ploughing across a plot, along the unit vector `u`. */
function furrows(y,p,[u,v]){
 const across=p.map(([x,z])=>z*u-x*v),end=Math.max(...across);
 for(let q=Math.min(...across)+.6;q<end-.3;q+=1.1){
  const cuts=[];
  p.forEach((a,i)=>{const b=p[(i+1)%p.length],m=across[i],n=across[(i+1)%p.length];if(m>q!==n>q){const t=(q-m)/(n-m);cuts.push((a[0]+(b[0]-a[0])*t)*u+(a[1]+(b[1]-a[1])*t)*v)}});
  cuts.sort((a,b)=>a-b);
  for(let i=0;i+1<cuts.length;i+=2)if(cuts[i+1]-cuts[i]>1){const [a,b]=[cuts[i]+.35,cuts[i+1]-.35],at=(s,w)=>[s*u-(q+w)*v,s*v+(q+w)*u];y.pave([at(a,-.17),at(b,-.17),at(b,.17),at(a,.17)],FURROW,{open:true})}
 }
}
/** A loose shrub `w` wide and `h` high, in `bloom` in May. */
function bush(k,w,h,bloom=null){
 const r=dice(Math.round(w*97)),tone=festive?[0x75695c,0x83776a,0x6b6054]:[0x4c6a34,0x5b7d3d,0x6a8b47,0x42602f],n=Math.round(420*w);
 const core=new T.IcosahedronGeometry(.4,1);core.scale(w,h,w);k.add(core,festive?0x5f554b:0x34502a,[0,h*.46,0],[0,0,0],.5);
 for(let i=0;i<n;i++){
  const a=r()*6.283,t=r()*2-1,q=Math.sqrt(1-t*t),e=.8+.27*r(),x=Math.cos(a)*q*e*w/2,z=Math.sin(a)*q*e*w/2,y=h*(.5+.5*t*e),flower=bloom!==null&&!festive&&r()<.42,c=flower?.06+.05*r():.09+.1*r();
  k.add(new T.PlaneGeometry(c,c),flower?bloom:tone[i%tone.length],[x,Math.max(.05,y),z],[-t*1.2+(r()-.5)*.8,Math.atan2(x,z)+(r()-.5)*.8,r()*3],1);
 }
}
/** Film over hoops: `w` wide, `d` long, `h` high. */
function greenhouse(k,w,d,h=1.95){
 const n=8,at=i=>{const a=Math.PI*i/n;return [-Math.cos(a)*w/2,Math.sin(a)**.8*h]};
 for(let i=0;i<n;i++){const [x,y]=at(i),[u,v]=at(i+1),l=Math.hypot(u-x,v-y);k.box(l,.03,d,i%2?0xc9d0ca:0xbcc6be,[(x+u)/2,(y+v)/2,0],[0,0,Math.atan2(v-y,u-x)])}
 for(const s of [-1,1]){const e=new T.CircleGeometry(1,10,0,Math.PI);e.scale(w/2,h,1);k.add(e,0xb3beb4,[0,0,s*d/2]);k.box(.8,h*.86,.03,0xa5b1a7,[0,h*.43,s*(d/2+.02)])}
 for(const s of [-1,1])k.box(.06,.2,d,0x6b5a46,[s*w/2,.05,0]);
}
