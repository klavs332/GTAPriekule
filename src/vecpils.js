import {spline,beside,closeTo,bankTops} from './ligo.js';
import heights from '../data/vecpils.bin';

// Vītiņi, Vecpils. Clockwise, first the straight along the north. Traced on © LĢIA Orto_8cikls,
// east and south in metres from (349260,275450), EPSG:3059. The centre line
// measures 889.8 m on the photo. Keep its proportions at the LAF length of 980 m.
// The game site stays beyond the free-drive boundary, off the town road graph.
const X=-2700,Z=640,SCALE=1.1014;
export const local=(x,z,...rest)=>[X+x*SCALE,Z+z*SCALE,...rest];
export const atVecpils=(x,z)=>Math.abs(x-X)<176&&Math.abs(z-Z)<256;
const knots=[
 [-56,-124],[-31.6,-129.6],[-3.6,-132.4],[22.8,-130.8],[46.8,-125.6],[63.2,-116.8],
 [74.8,-104],[82.8,-88.4],[84.4,-75.2],[79.2,-60.8],[74,-43.2],[74,-25.2],
 [77.6,-3.2],[80.4,16],[78.4,31.2],[70.8,43.2],[57.6,56.4],[43.2,71.2],
 [36.4,84.4],[35.2,99.2],[38.8,112.8],[47.6,130.8],[54,146.4],[52.8,156.8],
 [45.6,164.4],[34.8,164.8],[25.2,158.4],[17.6,146.8],[10.4,130.8],[3.6,111.2],
 [1.2,94],[3.2,79.2],[10.8,62.4],[22,43.6],[33.6,22],[40.4,3.2],[42,-14.8],
 [38,-29.2],[29.2,-38.4],[14.8,-41.6],[0,-36.8],[-16,-26.8],[-32.4,-20],
 [-48.4,-21.2],[-61.6,-29.2],[-75.6,-45.6],[-84.4,-63.2],[-87.2,-82],
 [-84,-98.8],[-74,-113.2],[-56,-124]
].map(([x,z])=>local(x,z));
export const CLAY=4;
const road={dirt:true,name:'Vecpils autokross',k:'track',clay:true};
// The line is where the lap of a real final ends, after the short loop has come back (onboard video with GPS).
const LINE=4,FORK=39,BACK=3;
export const circuit={...road,p:spline([...knots.slice(LINE,-1),...knots.slice(0,LINE+1)],true),w:13};
export const launch={...road,p:spline([local(45,-195),local(55,-168),local(65,-140),local(76,-110),local(83,-90),knots[8]]),w:15};
// The Joker: the short loop inside the western one, from the map in the same video. It leaves the lap at `fork` and is back at `back`.
export const fork=knots[FORK],back=knots[BACK];
const short=spline([knots[FORK-1],fork,...[[-3.5,-43.8],[-20,-51],[-35.6,-62],[-44.7,-76.4],[-44,-93.5],[-35.6,-107.7],[-21.6,-117.6],[-1,-125]].map(([x,z])=>local(x,z)),back,knots[LINE]]);
export const joker={...road,p:short.slice(short.indexOf(fork),short.indexOf(back)+1),w:13};
export const lanes=[circuit,launch,joker];
export const firstLap=[...launch.p.slice(0,-1),...circuit.p.slice(circuit.p.indexOf(knots[8]))];

// The start joins at a shallow angle. Follow the outside of the combined
// road, rather than cutting both banks wherever the lanes overlap.
const margin=.92;
const edge=({p,w},side)=>p.map((_,i)=>beside(p,i,side*(w/2+margin)));
const merge=circuit.p.indexOf(launch.p.at(-1));
const rim=edge(circuit,-1),inside=edge(circuit,1);
// The wider starting lane also reaches a little beyond the inside bend.
for(let i=0;i<inside.length;i++){
 let offset=circuit.w/2+margin;
 while(offset<launch.w&&closeTo(inside[i],launch.p,launch.w/2+margin)){
  offset+=.1;inside[i]=beside(circuit.p,i,offset);
 }
}
inside[inside.length-1]=inside[0];
// The field in the middle ends at the Joker. Between it and the western loop lies an island with one bank all
// round it. Where the lanes part and meet it runs out into a low point of loose earth that gives way (`give`).
const leaves=circuit.p.indexOf(fork),returns=circuit.p.indexOf(back);
const field=[...inside.slice(0,leaves),...edge(joker,1),...inside.slice(returns+1)];
const crossing=([a,b],[c,d],[e,f],[g,h])=>{
 const n=(c-a)*(h-f)-(d-b)*(g-e),t=((e-a)*(h-f)-(f-b)*(g-e))/n,u=((e-a)*(d-b)-(f-b)*(c-a))/n;
 return t>=0&&t<=1&&u>=0&&u<=1?[a+(c-a)*t,b+(d-b)*t]:null;
};
/** Where the edges of the two lanes cross, one tip of the island: the point, and the first sample of each edge past it. */
const tipOf=(a,b)=>{
 for(let i=1;i<a.length;i++)for(let j=1;j<b.length;j++){const at=crossing(a[i-1],a[i],b[j-1],b[j]);if(at)return {at,i,j}}
};
const west=inside.slice(leaves+1,returns),east=edge(joker,-1).slice(1,-1);
const first=tipOf(west,east),last=tipOf([...west].reverse(),[...east].reverse());
export const tips=[first.at,last.at];
const shores=[west.slice(first.i,west.length-last.i),east.slice(first.j,east.length-last.j).reverse()];
// Each tip is cut off a hand's breadth wide: at a corner sharper than a right angle cushion.js could not tell which side a car is on.
const cut=([x,z],[u,v])=>{const k=Math.min(.5,.35/Math.hypot(u-x,v-z));return [x+(u-x)*k,z+(v-z)*k]};
const start=cut(first.at,shores[0][0]);
const shore=[start,...shores[0],cut(last.at,shores[0].at(-1)),cut(last.at,shores[1][0]),...shores[1],cut(first.at,shores[1].at(-1)),start];
const LOW=.5,POINT=14; // height of the bank at a tip against the rest, and metres from there to its full height and hold
// Only the two banks facing each other stop at the fork. Allow room for
// the grassy back of the bank clear of the other lane.
function approach(line,other){
 const end=line.findIndex(point=>closeTo(point,other.p,other.w/2+3.45));
 return end<0?line:line.slice(0,end);
}
const outside=[...edge(launch,-1),...rim.slice(merge+1,-1),...approach(rim,launch)];
function bank(line,side){
 const tops=bankTops(line);
 if(line[0]===line.at(-1))tops[tops.length-1]=tops[0];
 return {line,side,bank:true,tops};
}
const island=bank(shore,1);
island.give=shore.map(([x,z])=>Math.max(0,1-Math.min(...tips.map(([u,v])=>Math.hypot(u-x,v-z)))/POINT));
island.tops=island.tops.map((h,i)=>h*(1-(1-LOW)*island.give[i]));
export const walls=[bank(outside,-1),bank(field,1),island,bank(approach(edge(launch,1),circuit),1)];

// Clusters of the same trees as in town, beyond the spectators and the
// marshals. Keep the infield at the jump clear for the view down the hill.
export function vecpilsTrees(){
 let seed=552;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),trees=[];
 for(const [u,v,width,depth,n] of [
  [-117,-107,29,60,55],[-56,-176,70,26,68],[114,-151,30,58,50],[119,-45,23,54,49],
  [111,66,34,52,61],[88,155,28,47,50],[18,198,66,20,65],[-39,119,42,62,70],
  [-73,26,64,28,74],[-125,-35,24,49,32],[-22,-73,26,15,16],[-13,39,13,19,18],[62,-71,9,15,14]
 ]){
  for(let i=0;i<n;i++){
   const a=rand()*Math.PI*2,r=Math.sqrt(rand()),[x,z]=local(u+Math.cos(a)*r*width,v+Math.sin(a)*r*depth);
   if(lanes.some(l=>closeTo([x,z],l.p,l.w/2+17))||trees.some(([a,b])=>(x-a)**2+(z-b)**2<12))continue;
   const tree=[x,z,6+rand()*9+(1-r)*4];
   if(rand()<.24)tree.spruce=true;
   trees.push(tree);
  }
 }
 return trees;
}

// The crest on the climb after the southern hairpin. Positive along goes
// downhill towards the left turn. Keep the lip level across the racing line.
const cx=X+12,cz=Z+69,s=.487,c=.8734;
export const nearCrest=(x,z)=>Math.abs(x-cx)<25&&Math.abs(z-cz)<28&&Math.abs((x-cx)*c+(z-cz)*s)<12;
function lip(x,z){
 const along=(x-cx)*s-(z-cz)*c,across=(x-cx)*c+(z-cz)*s;
 return 1.25*Math.exp(-along*along/82-(across/12)**6);
}

// Ground from the laser survey, see tools/vecpils.py. Blend back into the
// surrounding map beyond the banks. The road mesh uses this same 4 m lattice.
export function relief(x,z,base){
 const u=x-X,v=z-Z,i=(u+176)/4,j=(v+256)/4,k=Math.floor(i)+89*Math.floor(j);
 const a=i%1,b=j%1;
 const rise=((heights[k]*(1-a)+heights[k+1]*a)*(1-b)+(heights[k+89]*(1-a)+heights[k+90]*a)*b)*.05-5;
 const fade=Math.min(1,(176-Math.abs(u))/48,(256-Math.abs(v))/40);
 return base+(rise+lip(x,z)-base)*fade*fade*(3-2*fade);
}
