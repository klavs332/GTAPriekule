import {spline,beside} from './ligo.js';

// A model of Vecpils, not a survey. The south-west corner lies beyond the
// drivable land. Its roads never enter the town graph or the free-drive map.
const X=-2700,Z=640;
export const atVecpils=(x,z)=>Math.abs(x-X)<245&&Math.abs(z-Z)<190;
const knots=[
 [0,110],[48,110],[89,108],[128,101],[157,86],[169,65],[166,42],[148,25],
 [121,18],[89,20],[72,10],[69,-8],[82,-25],[110,-40],[131,-59],[134,-81],
 [122,-102],[97,-111],[63,-109],[32,-94],[9,-70],[-12,-59],[-35,-64],
 [-66,-88],[-97,-103],[-126,-101],[-146,-84],[-151,-58],[-144,-28],
 [-126,-8],[-95,-2],[-70,10],[-65,32],[-79,48],[-112,52],[-140,60],
 [-148,78],[-137,98],[-108,108],[-62,110],[-32,110],[0,110]
].map(([x,z])=>[X+x,Z+z]);
export const circuit={p:spline(knots,true),w:12,dirt:true,name:'Vecpils autokross',k:'track'};
export const walls=[];
// Short sections keep the collision search local. Leave room for sliding
// beyond the gravel, with a bank outside and tyres on the inside.
for(const side of [-1,1]){
 const line=circuit.p.map((_,i)=>beside(circuit.p,i,side*(side>0?8.6:7.3)));
 for(let i=0;i<line.length-1;i+=12){
  const piece=line.slice(i,i+13);
  walls.push({line:piece,side,bank:side>0,tops:piece.map(([x,z])=>1.2+.15*Math.sin(.28*x+.16*z))});
 }
}
export function relief(x,z,base){
 const u=x-X,v=z-Z;
 const rise=2.4*Math.sin(u/57)*Math.cos(v/63)-.019*v
  +1.15*Math.exp(-((u+102)**2/115+(v+3)**2/200))
  +.9*Math.exp(-((u-88)**2/130+(v-108)**2/190));
 const fade=Math.min(1,(245-Math.abs(u))/48,(190-Math.abs(v))/48);
 return base+(rise-base)*fade*fade*(3-2*fade);
}
