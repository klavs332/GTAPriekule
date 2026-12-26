import {spline,beside,closeTo} from './ligo.js';
import heights from '../data/vecpils.bin';

// Vītiņi, Vecpils. Clockwise from the finish. Traced on © LĢIA Orto_8cikls,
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
export const circuit={...road,p:spline(knots,true),w:12};
export const launch={...road,p:spline([local(45,-195),local(55,-168),local(65,-140),local(76,-110),local(83,-90),knots[8]]),w:15};
export const lanes=[circuit,launch];
export const firstLap=[...launch.p.slice(0,-1),...circuit.p.slice(circuit.p.indexOf(knots[8]))];

// The outside bank opens at the merge. Leave the entire width of both lanes
// clear of the walls, including where they approach at a shallow angle.
export const walls=[];
for(const road of lanes)for(const side of [-1,1]){
 const {p,w}=road,bank=side<0,other=road===circuit?launch:circuit;
 const line=p.map((_,i)=>beside(p,i,side*(w/2+(bank?2.6:1.3))));
 let piece=null;
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i];
  if(closeTo(a,other.p,other.w/2+1)||closeTo(b,other.p,other.w/2+1)){piece=null;continue}
  if(!piece||piece.length===13){
   piece=[a];walls.push({line:piece,side,bank});
  }
  piece.push(b);
 }
}
for(const wall of walls)wall.tops=wall.line.map(([x,z])=>1.2+.15*Math.sin(.28*x+.16*z));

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
