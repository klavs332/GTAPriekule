import {runwayPoint} from './airfield.js';
import {edgeFrom,inside,aabb} from './town.js';
import {island} from './roundabout.js';
import {gateBays} from './stops-gates.js';
import {hardGround} from './forecourts.js';
import {pavedOver,pavedAt,noVerge} from './paving.js';
import {cornerAt} from './corners.js';
import {lotAt} from './places.js';

export const kerbed=r=>!r.dirt&&(r.edge?r.edge==='kerb':r.real>=6||r.one&&r.k==='primary'||r.name==='Galvenā iela');
const pondStart=-680,pondEnd=-382;
export const byPond=(road,z)=>road.name==='Aizputes iela'&&z>=pondStart&&z<=pondEnd;

/** Is [x,z] on the side of the road that has the gravel shoulder instead of a kerb? */
export const shouldered=(r,x,z,[u,v])=>byPond(r,z)?x>u:r.name==='Galvenā iela'&&x>=-125&&x<=55&&z>v;

// The corners of a mark are laid out here as plain numbers, x and z by turns, and only then get their place on its sheet. There are a million of
// them: as pairs they went through the memory four times over. `facing` holds a second edge, which either closes the mark from its end or is the next one.
const line=[],facing=[],spot=new Float64Array(2),last=new Float64Array(4);
let corners=0,others=0; // how many numbers are in use in both
const corner=(x,z)=>{line[corners++]=x;line[corners++]=z};
const beyond=(x,z)=>{facing[others++]=x;facing[others++]=z};
const back=()=>{for(let i=others-2;i>=0;i-=2)corner(facing[i],facing[i+1]);others=0};
const over=()=>{for(let i=0;i<others;i+=2)corner(facing[i],facing[i+1]);others=0};
/** One mark. Its corners come back as pairs only while their tile is painted. */
class Mark{
  #at;#from;#to;
  constructor(look,at,from,to){this.#at=at;this.#from=from;this.#to=to;Object.assign(this,look)}
  get p(){const at=this.#at,p=[];for(let i=this.#from;i<this.#to;i+=2)p.push([at[i],at[i+1]]);return p}
  /** Copies the corners into a list, each `apart` numbers after the last. */
  corners(list,apart){const at=this.#at;for(let i=this.#from,k=0;i<this.#to;i+=2,k+=apart){list[k]=at[i];list[k+1]=at[i+1]}}
  /** As aabb() in town.js gives it for `p`. */
  get box(){
    const at=this.#at;let x=1e7,z=1e7,X=-1e7,Z=-1e7;
    for(let i=this.#from;i<this.#to;i+=2){const u=at[i],v=at[i+1];if(u<x)x=u;if(v<z)z=v;if(u>X)X=u;if(v>Z)Z=v}
    return [x,z,X,Z];
  }
}
/** Marks of one kind. Many share a long list of numbers: the browser looks at every object each time it cleans up its memory, and the picture waits for that. */
class Sheet{
  list=[];#at=null;#used=0;
  /** The corners laid out last become a mark that looks so. */
  add(look){
    const from=this.#used,to=from+corners;
    if(!this.#at||to>this.#at.length){this.#at=new Float32Array(Math.max(65536,corners));this.#used=0;return this.add(look)}
    const at=this.#at;for(let i=0;i<corners;i++)at[from+i]=line[i];
    this.list.push(new Mark(look,at,from,to));this.#used=to;corners=0;
  }
  /** A ribbon goes on from the two corners it ended with to these. The `first` two only begin it. */
  step(first,x,z,u,v,look){
    if(!first){corner(last[0],last[1]);corner(last[2],last[3]);corner(u,v);corner(x,z);this.add(look)}
    last[0]=x;last[1]=z;last[2]=u;last[3]=v;
  }
}
const TAR={tar:true};
// Chance that falls the same way every time. The number it goes on from is in a list, because a plain variable leaves a new number behind with every throw.
const dice=new Int32Array(1),spare=new Int32Array(1);
const roll=of=>{of[0]=Math.imul(of[0],1664525)+1013904223;return (of[0]>>>0)/4294967296};
const random=()=>roll(dice);
// A straight piece of street: where it begins and its direction. A place on it is `d` metres along and `s` to the right.
const piece=new Float64Array(4);
const pieceX=(d,s)=>piece[0]+piece[2]*d-piece[3]*s,pieceZ=(d,s)=>piece[1]+piece[3]*d+piece[2]*s;
const at=(d,s)=>corner(pieceX(d,s),pieceZ(d,s)),opposite=(d,s)=>beyond(pieceX(d,s),pieceZ(d,s));

// The pond side of Aizputes and the south side of Galvenā have worn
// gravel shoulders. Cut each affected run in map coordinates, keeping the
// opposite gutter. The location and shape of individual repairs are inferred.
function oldSurface(r,len,marks,seams){
  const pond=r.name==='Aizputes iela',main=r.name==='Galvenā iela';
  if(!(pond||main)||r.bridge||r.one||r.dirt)return false;
  const a=piece[2],b=piece[3],start=pond?pieceZ(0,0):pieceX(0,0),step=pond?b:a;
  if(Math.abs(step)<.5)return false;
  const side=Math.sign(pond?-b:a),edge=r.w/2-.18;
  function interval(lo,hi){
    const u=(lo-start)/step,v=(hi-start)/step;
    return [Math.max(0,Math.min(u,v)),Math.min(len,Math.max(u,v))];
  }
  const [begin,end]=pond?interval(pondStart,pondEnd):interval(-125,55);
  if(end>begin){
    const n=Math.ceil((end-begin)/.39); // gravel, and nearer to the asphalt sand
    for(let j=0;j<=n;j++){
      const d=begin+(end-begin)*j/n,t=start+step*d;
      const w=(pond?.74:.53)+.14*Math.sin(t*.51)+.06*Math.cos(t*1.41)+.25*(random()-.5);
      at(d,side*(edge+w));
      opposite(d,side*(edge+w*(.45+.4*random())));
    }
    for(const color of ['#c6a582','#e1be96']){
      at(end,side*(edge-.1));at(begin,side*(edge-.1));
      marks.add({color,edge:true,shoulder:true});over();
    }
    // The paint blends from texel to texel, and halfway from grey asphalt to yellow sand lies the colour of
    // block paving. A bluer rim leads around it. On the lawn's side it is the other way round.
    at(begin,side*(edge-.1));at(end,side*(edge-.1));at(end,side*(edge+.12));at(begin,side*(edge+.12));
    marks.add({color:'#e1beb4',edge:true,shoulder:true});
  }
  if(pond){
    const [lo,hi]=interval(pondStart,-475);
    // Both ends of the seal follow the same world-space curve through
    // the bends. The fine, almost black joint sits just west of the axis.
    for(let i=0,n=Math.ceil((hi-lo)/1.44);n>0&&i<=n;i++){
      const d=lo+(hi-lo)*i/n,t=start+step*d;
      const s=-.21+.048*Math.sin(t*.34)+.017*Math.sin(t*1.91);
      const w=(.052+.012*Math.sin(t*.47)+.009*Math.cos(t*1.91))*(t< -575?1:.56);
      seams.step(!i,pieceX(d,side*(s-w)),pieceZ(d,side*(s-w)),pieceX(d,side*(s+w)),pieceZ(d,side*(s+w)),TAR);
    }
  }
  const [lo,hi]=pond?interval(-857,pondEnd):interval(-180,55);
  if(hi<=lo)return false;
  // Pale, long cuts, often with a shorter splice at one end. The
  // surface by the pond is smoother than the older centre and depot.
  for(let d=lo+random()*3;d<hi-1.6;d+=3+random()*6){
    const t=start+step*d;
    if(pond&&t< -578&&t> -705)continue;
    const w=.43+random()*.83,l=Math.min(hi-d,2.7+random()*7);
    const s=side*(random()<(pond?.72:.5)?1:-1)*(.52*w+.24+random()*(edge-1.09*w-.48));
    const on=(u,v)=>at(d+u*l,s+v*w);
    on(.02,-.48);on(0,.52);on(.37,.49);on(.99,.52);on(1,-.46);on(.67,-.51);
    marks.add({color:random()<.4?'#ccc5b927':'#504f541c',seam:true});
    if(random()<.54){on(.06,-.48);on(.07,.5);on(.24,.5);on(.24,-.49);marks.add({color:'#38383c23',seam:true})}
  }
  return true;
}

// Where the damaged surface was cut back a second time, one edge has
// a step. Keep the chipped ends independent of the spacing along the road.
// `put` lays a corner so far along the street and to its side. Tells how the patch looks.
function patch(put,d,s,w,l,age,seed){
  spare[0]=seed;const rand=()=>roll(spare);
  const side=rand()<.5?1:-1,reverse=rand()<.5;
  const on=(t,v)=>put(d+l*(reverse?1-t:t),s+w*v*side);
  on(.11*rand(),-.74);on(.05*rand(),.52+rand()*.35);
  on(.09+.11*rand(),1);on(.27+.08*rand(),.92+rand()*.08);
  if(l>1.5&&rand()<.4){
    const cut=.41+.28*rand(),lip=.32+.32*rand();
    on(cut,.97);on(cut+.02,lip);on(.91,lip+.05);
  }else{on(.62,.95+.05*rand());on(.81+.12*rand(),.52+.4*rand())}
  on(1,.17+.25*rand());on(.91+.09*rand(),-.94);
  on(.61+.23*rand(),-.95+.18*rand());on(.36,-1);on(.09+.1*rand(),-.9);
  const color=age<.2?'#23232a44':age<.6?'#32313536':age<.84?'#3b37342d':'#bcb6a92b';
  return {color,seam:true,fresh:age<.2};
}

function crackRuns(place,seams,seed){
  return (...points)=>{
    for(let i=1;i<points.length;i++){
      const [x,z]=place(...points[i-1]),[a,b]=place(...points[i]);
      const k=(.26+.061*(seed%4))/Math.hypot(a-x,b-z);
      const dx=(b-z)*k,dz=(x-a)*k;
      corner(x-dx,z-dz);corner(x+dx,z+dz);corner(a+dx,b+dz);corner(a-dx,b-dz);
      seams.add({crack:[2,5,0,4,7,3][seed++%6]});
    }
  };
}

// Old station square. Measure along the kerb towards the east and then
// inwards from Raiņa iela. Keep the repairs clear of the running lane.
function stationWear(marks,seams){
  const place=(u,d)=>[452.76+.908*u-.419*d,-490.68+.419*u+.908*d],put=(u,d)=>corner(...place(u,d));
  // The cutbacks cluster on the left as one enters the square. Further
  // in, broader, faded patches have lost their sharply defined edges.
  let seed=1170;
  for(const [u,d,w,l,age] of [
    [4.1,4.87,.39,1.56,.36],[5.29,5.55,.29,.94,.71],[7.28,6.12,.51,1.83,.56],
    [6.8,8.48,.37,1.26,.79],[1.84,7.3,.28,.8,.67],[11.3,12.7,.74,2.14,.55],
    [-3.6,18.3,.55,2.46,.75],[23.6,24.3,.76,1.79,.48],[13.46,34,.54,3.54,.81]
  ]){
    marks.add(patch(put,u,d,w,l,age,seed++));
    patch(put,u-l*.43,d+.32,w*2.35,l*1.98,age,seed++);
    marks.add({color:age<.6?'#73554119':'#bcaa8f27'});
  }
  // Use the unsealed crack strips, letting a few runs fork at their bends.
  const split=crackRuns(place,seams,seed);
  split([-2.7,5.6],[1.3,6.78],[4.4,5.2],[8,5.84],[10.49,8.4]);
  split([4.4,5.2],[5.1,7.94],[4.13,11.38],[5.78,15.2]);
  split([5.1,7.94],[8.93,9.97],[11.71,13],[15.2,12.6],[19.17,14.73]);
  split([11.71,13],[10.9,17.1],[12.52,20.56],[10.36,23.12]);
  split([12.52,20.56],[16.19,21.14],[20.82,19.1]);
  split([-.75,12.22],[-2.63,15.31],[-2.25,18.4],[.89,20.5],[5,19.56]);
  split([-2.25,18.4],[-5.66,20.97]);
  split([28.1,16.75],[27.43,21.59],[24.26,24.65],[24.67,28.46]);
  split([24.26,24.65],[19.52,26.37],[16.3,25.24]);
  split([-4.4,30],[.39,29.3],[4.49,31.71],[9.61,30.23]);
  split([4.49,31.71],[4.84,35.18],[3.32,38.93]);
  split([13.15,30.65],[14.5,34.2],[18.79,36.57],[21.21,40.31]);
  split([18.79,36.57],[24.24,35.82],[26.48,33.24]);
}

// Inferred repairs along paving courses, with the most wear near the
// old apron and where vehicles turn at the ends of the strip.
function airfieldWear(marks,seams){
  let seed=4102;const put=(d,t)=>corner(...runwayPoint(d,t));
  for(const [d,t,w,l] of [
    [6,-7.2,.51,3.8],[8,-6.8,.34,1.3],[15,5.1,.46,1.4],[25,-.6,.68,2.1],
    [64,10.2,.6,3.1],[107,-5.2,.48,5],[150,13,.83,3],[155,44,1.12,2.7],
    [127,83,.93,2.7],[137,76,1.2,5.8],[141,77,.61,2.9],[153,86,.52,1.6],
    [166,74,.81,4.4],[217,-3.3,.52,2],[299,-8.6,.94,4.5],[345,.3,.44,2.9],
    [370,-5.1,.81,3.3],[378,2.7,.73,3.5],[381,-2.8,.57,1.7],[392,7.3,.75,3.4]
  ])marks.add(patch(put,d,t,w,l,.22+seed%6*.12,seed++));
  const split=crackRuns(runwayPoint,seams,seed);
  for(const d of [5,13,28,65,112,159,224,269,313,365,376,383,395]){
    const t=1.6*Math.sin(d),side=d%2?1:-1;
    split([d+t,-14*side],[d,-9*side],[d-t,-6*side],[d+.66,-2*side],
      [d+.69+t,side],[d-1,4*side],[d-t,8*side]);
    if(d%3===1)split([d-1,4*side],[d-3,5*side],[d-6,5.4*side]);
  }
  split([121,88],[126,85],[130,86],[134,82],[138,80],[144,81]);
  split([134,82],[133,77],[136,74],[135,70]);
  split([151.4,32],[155,31.7],[158.5,33]);
}

// Points by distance along a street and offset to its right. `find` leaves the point in `spot`.
function along(p){
  const at=[0];
  for(let i=1;i<p.length;i++)at.push(at[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  let i=1;
  return {length:at.at(-1),find(d,s){
    while(i<p.length-1&&d>at[i])i++;
    while(i>1&&d<at[i-1])i--;
    const x=p[i-1][0],z=p[i-1][1],l=at[i]-at[i-1]||1,a=(p[i][0]-x)/l,b=(p[i][1]-z)/l;
    d-=at[i-1];
    spot[0]=x+a*d-b*s;spot[1]=z+b*d+a*s;
  }};
}

// How tired the surface is, 0 to 1. The state roads are resurfaced more often.
const tired={primary:.2,secondary:.32,unclassified:.42,tertiary:.42,residential:.62,living_street:.66,service:.56};
// Bays and yards run on from the street without an edge where dirt could settle.
const area=p=>({p,box:aabb(p)}),bays=gateBays.map(area),open=bays.concat(hardGround.map(area));
const spillsOver=(x,z)=>{
  if(within(open,x,z)||pavedAt(x,z))return true;
  for(let i=0;i<noVerge.length;i++)if(inside(x,z,noVerge[i]))return true;
  return !!cornerAt(x,z,.2)||!!lotAt(x,z,.2);
};
const tongue=[]; // of sand, the one that is being followed
const cracksOpen=[2,5,0,4,7,3],cracksSealed=[1,6];

const covered=pavedOver.map(({rings:[p],box})=>({p,box}));
function within(list,x,z){
  for(let i=0;i<list.length;i++){const {p,box}=list[i];if(x>box[0]&&x<box[2]&&z>box[1]&&z<box[3]&&inside(x,z,p))return true}
  return false;
}

/** Tells how far a point of the street is from side streets, new paving and the roundabout, which have a surface of their own. */
function ownSurface(r,find,length){
  const other=o=>o.i!==r.i&&o.w>=3.4&&(!r.name||o.name!==r.name),free=new Float64Array(Math.ceil(length/4)+2).fill(NaN);
  return (d,s=0,gap=1)=>{
    if(d<1||d>length-1)return false;
    find(d,s);const x=spot[0],z=spot[1];
    if((x-island.x)**2+(z-island.z)**2<36**2||within(covered,x,z))return false;
    // Far from any junction one look for every four metres will do.
    const k=Math.round(d/4);
    if(free[k]!==free[k]){find(k*4,0);free[k]=edgeFrom(spot[0],spot[1],other)}
    return free[k]>gap+Math.abs(s)+2||edgeFrom(x,z,other)>gap;
  };
}

// What frost, heavy axles and the pipe layers leave behind on one street: cracks
// across it, along the paving joint and in the wheel paths, sawn trenches with
// tarred joints, crazed edges and the sand that gathers in the gutter.
function aged(r,marks,seams){
  const age=tired[r.k];
  if(!age||r.bridge||r.dirt||r.circle||r.i===170649899)return;
  const {find,length}=along(r.p);
  if(length<9)return;
  const seed=Math.imul(r.i,2749)+Math.round(r.p[0][0]*31+r.p[0][1]*17)>>>0;dice[0]=seed;
  const at=(d,s)=>{find(d,s);corner(spot[0],spot[1])},opposite=(d,s)=>{find(d,s);beyond(spot[0],spot[1])};
  const phase=seed%628/100,half=r.w/2,kerb=kerbed(r),town=!!r.name?.endsWith(' iela'),wide=r.w>=5;
  const state=d=>Math.max(0,Math.min(1,age+.24*Math.sin(d*.023+phase)+.17*Math.sin(d*.0091-phase)));
  const pick=list=>list[Math.floor(random()*list.length)];
  const clear=ownSurface(r,find,length);
  // A ribbon along the street. Neighbouring pieces share their corners.
  function ribbon(from,to,s,w,step,look){
    const n=Math.max(1,Math.round((to-from)/step));
    for(let j=0;j<=n;j++){
      const d=from+(to-from)*j/n,o=s(d);
      find(d,o-w);const x=spot[0],z=spot[1];find(d,o+w);
      seams.step(!j,x,z,spot[0],spot[1],j?look():null);
    }
  }
  const tar=()=>TAR;
  const joint=(d,a,b,skew,w=.06)=>{at(d-w,a);at(d+w,a);at(d+skew+w,b);at(d+skew-w,b);seams.add(TAR)};
  // Frost cracks run from edge to edge, straight across or a little askew.
  for(let d=5+random()*24;d<length-3;d+=(town?9:34)+(town?27:110)*random()*(1.35-state(d))){
    if(!clear(d))continue;
    const whole=random()<.62||!wide,side=random()<.5?1:-1,skew=(random()-.5)*1.3;
    const a=-side*(half-.17),b=whole?side*(half-.17):side*(random()-.35)*.8;
    const sealed=random()<(age<.4?.55:.2),w=.3+.09*random();
    const mirror=random()<.5?-w:w;
    at(d-mirror,a);at(d+mirror,a);at(d+skew+mirror,b);at(d+skew-mirror,b);
    seams.add({crack:pick(sealed?cracksSealed:cracksOpen)});
  }
  // Along the joint between the two paving lanes, or beside a wheel path.
  const sealedJoint=['Aizputes iela','Galvenā iela','Miera iela','Peldu iela','Raiņa iela'].includes(r.name);
  for(let d=3+random()*30;d<length-8;){
    const run=Math.min(length-d-2,5+random()*17);
    if(run>3&&random()<state(d)*.95&&clear(d)&&clear(d+run)){
      const centre=wide&&!sealedJoint&&random()<.5,base=centre?(random()-.5)*.2:(random()<.5?-1:1)*(wide?r.w/4+(random()<.5?.82:-.72):.9);
      const sealed=random()<.25,bend=random()*6;
      ribbon(d,d+run,t=>base+.09*Math.sin(t*.37+bend),.32,3.9,()=>({crack:pick(sealed?cracksSealed:cracksOpen)}));
    }
    d+=run+(town?5:45)+random()*(town?26:110)*(1.4-state(d));
  }
  // The edge carries no load. Water gets below, and it breaks up into scales.
  for(let d=8+random()*40;d<length-6;d+=(town?16:70)+random()*(town?70:170)*(1.5-state(d))){
    const side=random()<.5?1:-1,l=1.7+random()*1.7,w=Math.min(1.25+random()*.6,half*.8);
    if(random()>state(d)*1.15||!clear(d)||!clear(d+l))continue;
    const o=side*(half-(kerb?.2:.04)),i=o-side*w,flip=random()<.5,a=flip?d+l:d,b=flip?d:d+l;
    at(a,o);at(b,o);at(b,i);at(a,i);seams.add({art:random()<.5?'scales':'crazing'});
  }
  if(town&&r.w>=4.4){
    // Whole lengths were laid anew in different years, each ending in a straight joint.
    for(let d=25+random()*120;d<length-20;d+=120+random()*160){
      const run=Math.min(length-d-3,32+random()*75),edge=half-(kerb?.19:.03);
      for(let t=0;t<=run&&clear(d+t,0,.4);t+=4){at(d+t,-edge);opposite(d+t,edge)}
      const n=corners/2;
      if(n<6){corners=others=0;continue}
      back();marks.add({color:random()<.62?'#2a2a2e2e':'#d2cec32a'});
      joint(d,-edge,edge,0);joint(d+(n-1)*4,-edge,edge,0);
    }
    // Water and sewer connections: sawn straight, filled with another mix,
    // the joints run over with tar. One or two of them reach the far kerb.
    for(let d=14+random()*70;d<length-8;d+=38+random()*150*(1.45-age)){
      const w=.62+random()*.55,skew=(random()-.5)*.5,side=random()<.5?1:-1,far=random()<.45?half-.19:.3+random();
      const age_=random();
      if(!clear(d)||!clear(d+w))continue;
      const a=-side*(half-.19),b=side*far;
      at(d,a);at(d+w,a);at(d+w+skew,b);at(d+skew,b);
      marks.add({color:age_<.4?'#26262b80':age_<.78?'#33323358':'#d8d2c466'});
      joint(d,a,b,skew);joint(d+w,a,b,skew);
      if(far<half-.5)ribbon(d+skew,d+w+skew,()=>b,.06,9,tar);
    }
    // A main laid along the lane.
    for(let d=30+random()*160;d<length-14;d+=90+random()*330*(1.4-age)){
      const run=Math.min(length-d-3,7+random()*24),w=.34+random()*.22,s=(random()<.5?-1:1)*(wide?.9+random()*(half-2.1):.4);
      if(run<5||!clear(d)||!clear(d+run)||!clear(d+run/2))continue;
      const n=Math.ceil(run/4),shade=random()<.75?'#2b2b2e60':'#d8d2c45c';
      for(let j=0;j<=n;j++){const t=d+run*j/n;at(t,s-w);opposite(t,s+w)}
      back();marks.add({color:shade});
      for(const o of [-w,w])ribbon(d,d+run,()=>s+o,.055,3,tar);
      joint(d,s-w,s+w,0);joint(d+run,s-w,s+w,0);
    }
    // Potholes filled by shovel, a few at a time where one was filled before.
    if(age>.4)for(let d=20+random()*60;d<length-8;d+=34+random()*110*(1.5-state(d))){
      if(random()>state(d)||!clear(d,0,3))continue;
      const s=(random()<.5?-1:1)*(half-1.1-random()*.9);
      for(let j=1+Math.floor(random()*3);j>0;j--){
        const m=patch(at,d+random()*4,s+(random()-.5)*.8,.18+random()*.24,.4+random()*.8,random()*.8,dice[0]);
        marks.add({...m,color:m.fresh?'#1f1f2566':'#2a292c50'});
      }
    }
    // Oil below cars that waited here.
    for(let d=30+random()*120;d<length-4;d+=70+random()*190){
      const s=(wide?(random()<.5?-1:1)*r.w/4:0)+(random()-.5)*.4,k=.3+random()*.25;
      if(clear(d,0,-1)){at(d-k,s-k);at(d+k,s-k);at(d+k,s+k);at(d-k,s+k);seams.add({art:'stain'})}
    }
  }
  // Sand is thrown out of the wheel paths and stays by the edge. Rain sweeps
  // it into long tongues, and in autumn a few leaves lie among it.
  if(r.w>=3.4)for(const side of [-1,1]){
    const lift=half-.03;
    let n=0; // places in the tongue so far, in `tongue` how far along each is and how wide
    const finish=()=>{
      if(n>2){
        for(let i=0;i<n;i++)at(tongue[2*i],side*(lift-tongue[2*i+1]));
        at(tongue[2*n-2],side*lift);at(tongue[0],side*lift);
        marks.add({color:kerb?'#a0947e66':'#9e93804c'});
      }
      n=0;
    };
    const spills=(d,s)=>{find(d,s);return spillsOver(spot[0],spot[1])};
    for(let d=2+random()*3;d<length-2;d+=2.2){
      const settled=.5*Math.sin(d*.061+side*2+phase)+.35*Math.sin(d*.173-phase+side)+.12;
      if(settled<-.12||!clear(d,side*(half-1),.3)||spills(d,side*(half+.45))){finish();continue}
      const w=.12+Math.max(0,settled)*(kerb?.62:.48)*(.75+.5*random());
      if(!n){tongue[0]=d-1.6;tongue[1]=.02;n=1}
      tongue[2*n]=d;tongue[2*n+1]=w;n++;
      if(town&&(n&1)&&random()<.5+settled*.5&&clear(d+2.2,side*(half-1),.3)){
        const inner=side*(lift-.5-random()*.45),l=3.6+random()*1.6,flip=random()<.5,a=flip?d+l/2:d-l/2,b=flip?d-l/2:d+l/2;
        if(d>l/2&&d+l/2<length&&!spills(d-l/2,side*(half+.45))&&!spills(d+l/2,side*(half+.45))){
          at(a,side*lift);at(b,side*lift);at(b,inner);at(a,inner);seams.add({art:random()<.42?'leaves':'grit'});
        }
      }
    }
    finish();
  }
}

// Unpaved streets: hollows in the wheel paths, mostly several together, and loose
// stones along the middle and the edges.
function rutted(r,seams){
  if(!r.dirt||r.track||r.bridge||r.w<3.4||r.k==='raceway')return;
  const {find,length}=along(r.p),town=!!r.name;
  if(length<12)return;
  const seed=Math.imul(r.i,3181)+Math.round(r.p[0][0]*29+r.p[0][1]*19)>>>0;dice[0]=seed;
  const at=(d,s)=>{find(d,s);corner(spot[0],spot[1])};
  const phase=seed%628/100,half=r.w/2,lane=r.w<5?0:r.w/4;
  const clear=ownSurface(r,find,length);
  for(let d=6+random()*30;d<length-5;d+=(town?16:60)+random()*(town?74:200)){
    if(!clear(d))continue;
    for(let j=random()<.4?2:1,t=d;j>0&&t<length-2;j--,t+=1.6+random()*2){
      const s=(random()<.5?-1:1)*lane+(random()<.5?-.76:.76)+(random()-.5)*.3,l=.62+random()*.5,w=l*(.7+random()*.25),k=random()<.5?-1:1;
      at(t-l*k,s-w);at(t+l*k,s-w);at(t+l*k,s+w);at(t-l*k,s+w);
      seams.add({art:random()<.5?'hollow':'hollows'});
    }
  }
  if(town)for(let d=3+random()*5;d<length-7;d+=6.2){
    const l=7+random()*1.5;
    if(d+l>length||!clear(d)||!clear(d+l))continue;
    for(const [s,shift] of [[0,0],[-half+.5,2],[half-.5,4]]){
      if(Math.sin(d*.047+phase+shift)+.6*Math.sin(d*.13-shift)<(s?.62:-.05))continue;
      const w=.5+random()*.25,k=random()<.5?-1:1,a=s+(random()-.5)*.2,b=s+(random()-.5)*.2,m=d+l/2-k*l/2,n=d+l/2+k*l/2;
      at(m,a-w);at(n,b-w);at(n,b+w);at(m,a+w);
      seams.add({art:!s&&random()<.6?'ridge':'strewn'});
    }
  }
}

// Rain and tyres carry gravel from the unpaved streets and drives out onto the
// asphalt, where it spreads in a fan and is dragged along by the traffic.
function washedOut(roads,marks,seams){
  const hard=roads.filter(r=>!r.dirt&&!r.bridge&&!r.circle&&!r.paving&&!r.track&&r.w>=3.4&&r.k!=='raceway');
  for(const r of roads){
    if(!r.dirt||r.w<2.4&&!r.track||r.k==='raceway')continue;
    for(const [p,q] of [[r.p[0],r.p[1]],[r.p.at(-1),r.p.at(-2)]]){
      const X=p[0],Z=p[1];let o=null,least=1,dx=0,dz=0;
      for(let k=0;k<hard.length;k++){
        const {box,p:way}=hard[k];
        if(box&&(X<box[0]-1||X>box[2]+1||Z<box[1]-1||Z>box[3]+1))continue;
        for(let i=1;i<way.length;i++){
          const a=way[i-1][0],b=way[i-1][1],u=way[i][0]-a,v=way[i][1]-b,l2=u**2+v**2;
          if(!l2)continue;
          const t=Math.max(0,Math.min(1,((X-a)*u+(Z-b)*v)/l2)),d=Math.hypot(a+u*t-X,b+v*t-Z);
          if(d<least){least=d;o=hard[k];dx=u/Math.sqrt(l2);dz=v/Math.sqrt(l2)}
        }
      }
      if(!o||(X-island.x)**2+(Z-island.z)**2<36**2)continue;
      dice[0]=Math.imul(r.i,611)+Math.round(X*13);
      const side=Math.sign((q[1]-Z)*dx-(q[0]-X)*dz)||1,half=o.w/2;
      // Not where the gravel simply carries on where the asphalt ends.
      if(Math.abs((q[1]-Z)*dx-(q[0]-X)*dz)<.45*Math.hypot(q[0]-X,q[1]-Z))continue;
      const at=(d,s)=>corner(X+dx*d-dz*s*side,Z+dz*d+dx*s*side),mouth=r.w/2+.7;
      for(const [reach,color] of [[.42,'#ab8f6640'],[.24,'#b3936a58']]){
        const n=14,l=mouth+1+reach*5;
        at(-l,half);
        for(let j=0;j<=n;j++){
          const t=j/n*2-1,bulge=Math.max(0,1-t*t);
          at(t*l,half-(.1+o.w*reach*bulge**.8*(.7+.5*random())));
        }
        at(l,half);marks.add({color});
      }
      const l=mouth+1.1+random(),flip=random()<.5?-1:1;
      at(-l*flip,half+.1);at(l*flip,half+.1);at(l*flip,half-o.w*.46);at(-l*flip,half-o.w*.46);
      seams.add({art:'fan'});
    }
  }
}

// Lay out dry-road wear once, in metres. A tile on either side of a seam
// paints the same part of a repair, including the wandering edge of the tar.
export function roadWear(roads){
  const marks=new Sheet,seams=new Sheet;
  for(const r of roads){
    if((r.w<3.4&&!r.track)||r.paving||r.circle||r.k==='raceway')continue;
    if(r.i===170649899)airfieldWear(marks,seams);
    if(r.i===683805937)stationWear(marks,seams);
    aged(r,marks,seams);
    rutted(r,seams);
    const local=r.k==='residential'||r.k==='living_street';
    const traffic=r.w>=4.8||r.dirt;
    const repair=r.name&&!r.bridge&&!r.dirt&&r.w>=5&&r.name!=='Galvenā iela';
    dice[0]=r.i;
    for(let i=1;i<r.p.length;i++){
      const x=r.p[i-1][0],z=r.p[i-1][1],u=r.p[i][0],v=r.p[i][1],len=Math.hypot(u-x,v-z);
      if(len<.2)continue;
      const a=(u-x)/len;piece[0]=x;piece[1]=z;piece[2]=a;piece[3]=(v-z)/len;
      // On garden and field tracks leave the underlying grass visible
      // between the ruts. Paint both strips before adjoining paved roads.
      if(r.track){
        const n=Math.ceil(len/.86),half=r.name==='Kanālu iela'?.55:.34;
        for(const side of [-1,1]){
          for(let j=0;j<=n;j++){
            const d=j*len/n,s=side*.755+.117*Math.sin(d*.49)*Math.sin(Math.PI*j/n);
            const w=half+.054*Math.sin(d*.7)+(random()-.5)*.19;
            at(d,s-w);opposite(d,s+w);
          }
          back();marks.add({color:r.shade||'#b9946e',edge:true,shoulder:true});
        }
        continue;
      }
      // Narrow longitudinal seals visible at the Miera and Peldu
      // entrances and alongside the gardens on Raiņa. Avoid the square.
      if(!r.dirt&&(r.i===754049632&&x> -300||r.i===627441534||r.i===683805937&&x>540)){
        let first=true;
        const n=Math.ceil(len/2.35);
        for(let j=0;j<=n;j++){
          const d=len*j/n,t=x+a*d;
          if(r.i===683805937&&(t<538||t>786))continue;
          const s=.044*Math.sin(t*.52)+.014*Math.cos(t*1.1),w=.061+.011*Math.sin(t*1.46);
          seams.step(first,pieceX(d,s-w),pieceZ(d,s-w),pieceX(d,s+w),pieceZ(d,s+w),TAR);first=false;
        }
      }
      // Raised strips of dust and exposed soil beside unkerbed streets.
      if(!kerbed(r)&&(local||r.dirt||r.edge==='sand'))for(const side of [-1,1]){
        const edge=r.w/2; // the outer strip first, the inner one waits in `facing`
        for(let j=0,n=Math.ceil(len/.85);j<=n;j++){
          const d=j*len/n,e=.14*Math.sin(d*.79)+.095*Math.cos(d*.37)+.19*random();
          // Here cars pulled over and wore a strip, there the grass has closed in.
          const worn=Math.max(0,Math.sin(d*.113+r.i%7+side)*.62+Math.sin(d*.291+side*2)*.38);
          const width=r.edge==='grass'?.10+e*.4+worn*.34:r.edge==='sand'?.38+e+worn*.3:.18+e+worn*.45;
          // A bus bay opens straight from the carriageway.
          if(within(bays,pieceX(d,side*(edge+.4)),pieceZ(d,side*(edge+.4)))){at(d,side*(edge-.1));opposite(d,side*(edge-.1));continue}
          opposite(d,side*(edge+width));
          at(d,side*(edge+width+.22+.3*random()+worn*.35));
        }
        // The inner edge is hidden under the road. Outside the bare strip the
        // colour lies between earth and lawn, and the shader breaks it into tufts.
        // Beside gravel it stays gravel, beside asphalt it is trodden earth.
        at(len,side*(edge-.1));at(0,side*(edge-.1));
        marks.add({color:r.edge==='sand'?'#a58a6460':r.dirt?'#9c826290':'#8b7e6d70',edge:true});
        over();at(len,side*(edge-.1));at(0,side*(edge-.1));
        marks.add({color:r.edge==='sand'?'#bc9a79':r.dirt?'#a88d6fe6':'#8b7e6dcc',edge:true});
      }
      // A pair of wheel paths for each lane. Packed gravel is lighter,
      // whereas on asphalt the rubber leaves a darker band.
      if(traffic&&len>2)for(let k=0,lanes=r.one||r.w<5?1:2,n=Math.ceil(len/4);k<lanes;k++){
        const lane=lanes===1?0:k?r.w/4:-r.w/4;
        for(const offset of [-.76,.76]){
          for(let j=0;j<=n;j++){
            const t=j/n,d=t*len;
            const drift=Math.sin(Math.PI*t)*(.096*Math.sin(.28*d+lane)+.09*(random()-.5));
            at(d,lane+offset+drift);
          }
          marks.add({tracks:true,dirt:r.dirt,width:.82+random()*.32});
        }
        // Between them every engine has left its drop of oil. On gravel the grit is swept in here.
        if(r.dirt)continue;
        for(let j=0;j<=n;j++){const d=j*len/n;at(d,lane+Math.sin(Math.PI*j/n)*.11*Math.sin(.19*d+lane))}
        marks.add({oil:true});
      }
      if(oldSurface(r,len,marks,seams)||!repair)continue;
      // Move larger inlays into the wheel path on marked roads, clear
      // of the painted line. Fine surface cracks can still cross it.
      for(let d=3+random()*11;d<len-3;d+=8+random()*(local?16:31)){
        const s=(random()-.5)*(r.w-2.1),w=.26+.5*random(),l=Math.min(len-d-.3,1+random()*4.1);
        if(random()<.5){
          const age=random(),offset=kerbed(r)&&Math.abs(s)<w+.25?(s<0?-1:1)*(w+.28+age*.65):s;
          marks.add(patch(at,d,offset,w,l,age,dice[0]));
        }else{
          const end=s+(random()-.5)*.8;
          at(d,s-.32);at(d,s+.32);at(d+l,end+.32);at(d+l,end-.32);
          seams.add({crack:Math.floor(random()*8)});
        }
      }
    }
  }
  washedOut(roads,marks,seams);
  line.length=facing.length=tongue.length=0;
  return {marks:marks.list,seams:seams.list};
}

export function paintWear(c,marks,path,stroke,edge,high){
  for(const m of marks){
    if(!!m.edge!==edge||!high&&!m.tracks&&!m.shoulder)continue;
    path(m.p);
    if(m.oil){
      stroke('#1d1b1a0e',.62);stroke('#1a181710',.3);
    }else if(m.tracks){
      stroke(m.dirt?'#dab58732':'#27272b18',m.width);
      if(high)stroke(m.dirt?'#ebc6a124':'#25232314',m.width*.48);
    }else{
      c.closePath();c.fillStyle=m.color;c.fill();
      if(m.seam)stroke(m.fresh?'#23212498':'#37313358',m.fresh?.062:.04);
    }
  }
}
