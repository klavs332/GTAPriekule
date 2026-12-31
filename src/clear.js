import {nearSchoolTrack} from './stadium.js';
// The one place that decides where decoration may stand. Everything that yards.js, street-life.js
// and greenery.js put into the town asks `free` first and then books its room with `claim`, so
// nothing reaches a road, a race, a yard entrance or another object. Deterministic: every player
// in a room sees the same town.
import {town,blocked,onAirfield,airfieldBox,overlaps,places,route} from './town.js';
import {near,cornerAt} from './corners.js';
import {pavedAt} from './paving.js';
import {lotAt} from './places.js';
import {island} from './roundabout.js';
import {barriers as damWalls} from './dambja-dam.js';
import {getz} from './ditch.js';
import {routes} from './routes.js';
import {missions} from './missions.js';
import {walks} from './sidewalks.js';
import {hardGround} from './forecourts.js';
import {drives} from './pulvera-yard.js';
import {centrePads} from './stops-centre.js';
import {gatePads,gateBays} from './stops-gates.js';
import {gravelPads} from './stops-gravel.js';
import {loadingYard} from './baznicas.js';
import {yardAreas,yardPaths} from './liepajas-map.js';
import {crossings} from './road-markings.js';
import {lay,strip,kindOf,PATH,PATCH} from './soil.js';

export const ROAD=.75,RACE=1.6,TRACK=6; // metres kept free beside asphalt, a race through town and the race track
const lines=near(32),areas=near(32),claimed=near(16),PAD=9;
const line=(p,half,kind)=>{for(let i=1;i<p.length;i++)lines.add(p[i-1],p[i],half+PAD,{a:p[i-1],b:p[i],half,kind})};
const box=p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,z] of p){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}return [a,b,c,d]};
const area=(p,kind,pad=0)=>{const [a,b,c,d]=box(p);areas.add([a,b],[c,d],PAD,{p,kind,pad,box:[a,b,c,d]})};
for(const r of town.roads)line(r.p,r.w/2+(r.k==='raceway'?TRACK:r.w>=2?ROAD:.15),r.w>=2?'road':'path');
line(route,8+TRACK,'road'); // the gates of the time trial stand 6.4 m from its middle
for(const r of Object.values(routes))for(let i=4;i<r.track.length;i+=4){const [a,b,h]=r.track[i-4],[c,d,k]=r.track[i];line([[a,b],[c,d]],Math.max(h,k)+RACE,'road')}
for(const {p,w} of town.frontPaths)line(p,w/2+.25,'path');
for(const [p,w] of town.streams)line(p,(w||2.3)/2+1.2,'water');
for(const p of town.fences)line(p,.12,'fence');
for(const [,p] of town.streetYards.fences)line(p,.12,'fence');
for(const [x,z,u,v,,r=.4] of town.lowPlants.rows)line([[x,z],[u,v]],r+.1,'hedge');
for(const [x,z,,r] of town.streetYards.shrubs)line([[x,z],[x+.01,z]],r*.8,'hedge');
for(const [k,p] of town.zones)if(k==='water')area(p,'water',1);else if(k==='parking')area(p,'hard',.3);
for(const p of [...hardGround,...centrePads,...gatePads,...gateBays,...gravelPads,...drives,loadingYard])area(p,'hard',.25);
for(const a of yardAreas)if(a.type<2)area(a.p,'hard',.15);
for(const [w,,...p] of yardPaths)line(p,w/2+.1,'path');
for(const w of walks)area(w.p,'walk',.1);
for(const [x,z,,w] of crossings)line([[x,z],[x+.01,z]],w/2+3,'road');
// Painted by ground.js without a road of their own: the yard of the fire station, two pairs of
// wheel ruts and the red walk beside the first twelve points of Dambja iela.
{
 const c=Math.cos(.19868),s=Math.sin(.19868),turned=(a,b,d,e)=>[[a,b],[d,b],[d,e],[a,e]].map(([u,v])=>[15.25+u*c-v*s,-805.21+u*s+v*c]);
 area(turned(8.9,-8,27.45,11.5),'hard',.25);area(turned(13,-20.4,22,-7.4),'hard',.25);
 line([[673.25,-1067.28],[642.68,-1091.63],[617.8,-1111.5],[590.8,-1129.4],[574.55,-1144.05]],1.7,'path');
 line([[127.09,-1416.6],[131.3,-1421.7],[137.74,-1427.6],[152.9,-1452.65]],1.7,'path');
 const dam=town.roads.find(r=>r.i===170649656);if(dam)line((dam.whole||dam.p).slice(0,12),4.1,'path');
}
for(const p of damWalls)line(p,.4,'fence');
// x, z, x, z and so on: every free() asks about all of them.
const start=Float64Array.from([...places.map(p=>p.start||[p.x,p.z]),...missions.map(m=>[m.x,m.z])].flat());
const nearStart=(x,z,r)=>{for(let i=0;i<start.length;i+=2){const u=start[i]-x,v=start[i+1]-z;if(u*u+v*v<r*r)return true}return false};
let gated=0;
/** The gates and paths of the houses are found while the town is being built. */
function houses(){
 if(gated)return;gated=1;
 for(const b of town.buildings){if(b.path){line(b.path,.95,'path');strip(b.path,1.2,0,PATH);line(b.path.slice(0,2),1.6,'path')}else if(b.gate)line(b.gate,1.5,'path')}
}
function within(x,z,p){
 let yes=false;
 for(let i=0,j=p.length-1;i<p.length;j=i++){const b=p[i][1],v=p[j][1];if((b>z)!==(v>z)&&x<(p[j][0]-p[i][0])*(z-b)/(v-b)+p[i][0])yes=!yes}
 return yes;
}
/** Is the piece a-b closer than `k`? Without arrays and roots: all this runs some hundred thousand times. For the same reason
 *  nothing below takes an array apart or walks one with `of`, which leaves an object behind for every item. */
const reaches=(x,z,a,b,k)=>{
 const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),u=a[0]+dx*t-x,v=a[1]+dz*t-z;
 return u*u+v*v<k*k;
};
const touches=(x,z,p,k)=>{for(let i=0,j=p.length-1;i<p.length;j=i++)if(reaches(x,z,p[j],p[i],k))return true;return false};
/**
 * May something round of radius `r` stand here? `allow` names what it may touch all the same:
 * 'path' (its own garden path), 'walk' (furniture on a pavement), 'hard' (a paved square), 'fence', 'hedge', 'claim'.
 * Roads, races, water, houses, trees and whatever a car can hit are never negotiable.
 */
export function free(x,z,r=.3,allow=''){
 houses();
 if(Math.hypot(x-island.x,z-island.z)<34+r||Math.hypot(x-getz.x,z-getz.z)<14)return false;
 if(nearSchoolTrack(x,z,r+.6)||cornerAt(x,z,ROAD+r)||lotAt(x,z,1.5+r)||pavedAt(x,z,r+.2))return false;
 if(!allow.includes('start')&&nearStart(x,z,11+r))return false;
 const ways=lines.at(x,z);
 for(let i=0;i<ways.length;i++){
  const w=ways[i];
  if(w.kind!=='road'&&allow.includes(w.kind))continue;
  if(reaches(x,z,w.a,w.b,w.half+r))return false;
 }
 const grounds=areas.at(x,z);
 for(let i=0;i<grounds.length;i++){
  const {p,kind,pad,box}=grounds[i],k=r+pad;
  if(allow.includes(kind)||x<box[0]-k||x>box[2]+k||z<box[1]-k||z>box[3]+k)continue;
  if(within(x,z,p)||touches(x,z,p,k))return false;
 }
 if(!allow.includes('claim')){const taken=claimed.at(x,z);for(let i=0;i<taken.length;i++){const c=taken[i];if(reaches(x,z,c.a,c.b,c.r+r))return false}}
 return !nearAirfield(x,z,4+r)&&!blocked(x,z,r);
}
const nearAirfield=(x,z,d)=>overlaps(airfieldBox,x-d,z-d,x+d,z+d)&&(onAirfield(x,z)||onAirfield(x+d,z)||onAirfield(x-d,z)||onAirfield(x,z+d)||onAirfield(x,z-d));
/** The same for a long thing, `half` wide on both sides of the line from a to b. */
export function freeLine(p,q,half=.3,allow=''){
 const a=p[0],b=p[1],c=q[0],d=q[1],n=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/Math.max(.35,half)));
 for(let i=0;i<=n;i++)if(!free(a+(c-a)*i/n,b+(d-b)*i/n,half,allow))return false;
 return true;
}
/** Paving laid by hand, see block-yard.js. Only what may stand on a paved square may stand there. */
export const keep=(p,pad=.25)=>area(p,'hard',pad);
/** Books the room, so that nothing later overlaps it. */
export function claim(x,z,r=.3,u=x,v=z){const a=[x,z],still=v===z&&u===x,b=[u,still?v+1e-4:v];claimed.add(a,still?a:b,r+PAD,{a,b,r})}
/** Areas ground.js paints under yards: {p:[[x,z],…],fill:'#rrggbb',rim?}. Add them with `patch` before the first frame.
 *  The wheels take the ground from the colour, unless `type` says better: dug earth is as soft as grass.
 *  `over` paints on top of the paving from paving.js as well, which keeps its grip. */
export const groundPatches=[];
export const patch=(p,fill,rim,type=kindOf(fill),over=false)=>{groundPatches.push({p,fill,rim,over,box:box(p)});lay(p,type,PATCH)};
/** Repeatable random numbers between 0 and 1. */
export const dice=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
