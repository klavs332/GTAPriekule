import * as T from 'three';
import {finish} from './car-finish.js';

// Stations on the cut edge of the imported bumper at y = 406 mm.
// The skirt rolls much further under the tail than it does at the wheel arch.
const edge=[[0,1973.3],[160,1972.4],[245,1970.7],[334,1967.2],[426,1961.3],
 [515,1951.8],[592,1938.4],[652,1920.1],[689,1898],[709,1879.1],[718,1868.5],
 [724,1856],[733,1830.5],[746,1790.4],[761,1737.4],[777,1683],[793,1639],
 [806,1609],[813,1590],[812,1589],[790,1589]];

// Path of the rubbing strip at the centre of its cross section. The ends
// turn into the bodywork beside the number plate and just before the arch.
const band=[[358,1976],[360,1976],[365,1976],[377,1976],[445,1971],[530,1960],
 [609,1944],[648,1932],[672,1922],[694,1909],[712,1894],[727,1877],[738,1861],
 [747,1842],[753,1824],[765,1775],[781,1714],[795,1660],[799,1646],
 [801,1640],[802,1637],[803,1634]];

export function golfBumper(parts,mats,panel){
 const plastic=finish(mats.black.clone(),'black');
 plastic.defines={...mats.black.defines};
 plastic.color.set(0x313336);
 plastic.shininess=14;
 for(const s of [-1,1]){
  // The cutline rises away from the wheel. The lower return rolls
  // under the car just ahead of it, leaving the diesel outlets tucked in.
  const row=([y,d,inset,arch])=>edge.map(([x,z])=>{
   const side=T.MathUtils.smoothstep(x,515,746);
   const end=T.MathUtils.smoothstep(1737-z,0,148);
   const lift=T.MathUtils.smoothstep(z,1589,1850);
   const roll=T.MathUtils.smoothstep(329-y,0,111);
   const taper=T.MathUtils.smoothstep(406-y,0,77);
   const bottom=lift*(16+10*roll+side*24*roll)*taper;
   const rear=z+d*(1-.56*side)*(1-end)+arch*end;
   return [s*(x+inset*side)*.001,(y+bottom)*.001,rear*.001];
  });
  const sweep=(mat,profile)=>parts.add(panel(profile.map(row)),mat);
  sweep(mats.paint,[[329,-33,-12,11],[332,-29,-10,11],[337,-24,-9,11],
   [365,-12,-5,9],[391,-4,-2,4],[406,0,0,0],[411,1,0,-2]]);
  sweep(plastic,[[218,-163,-49,3],[222,-140,-38,4],[232,-118,-30,5],[252,-93,-24,6],
   [287,-54,-16,10],[312,-38,-12,11],[324,-33,-10,11],[327,-33,-10,11]]);
  sweep(mats.dark,[[327,-33,-10,11],[329,-33,-12,11]]);
  const strip=([h,d])=>band.map(([x,z],i)=>{
   const end=Math.min(i,band.length-1-i,3);
   const a=T.MathUtils.smoothstep(x,580,752);
   const endSlope=T.MathUtils.smoothstep(1840-z,0,205);
   const depth=[-4,6,13,16][end]+d;
   const y=h*[.60,.84,.96,1][end];
   const tip=endSlope*T.MathUtils.smoothstep(1700-z,0,58);
   const back=z+depth*Math.sqrt(1-a*a)-y*(.08*endSlope+.33*tip);
   return [s*(x+a*(depth+.155*y))*.001,(547-endSlope*5+y)*.001,back*.001];
  });
  parts.add(panel([[-32,-21],[-31,-9],[-28,-3],[-23,-1],[9,0],[23,-2],[29,-5],[32,-12],[33,-21]].map(strip)),plastic);
 }

 // Short diesel outlets tucked behind the valance. Each curved tube
 // ends in a thin steel lip around a recessed, soot-black bore.
 for(const x of [-.47,-.417]){
  const angle=.88;
  const ring=(a,r,offset=0)=>Array.from({length:15},(_,i)=>{
   const t=i*Math.PI/7,bend=.075+r*Math.sin(t);
   return [x+r*Math.cos(t),.158+bend*Math.cos(a)-offset*Math.sin(a),1.758+bend*Math.sin(a)+offset*Math.cos(a)];
  });
  parts.add(panel([ring(0,.021,-.17),ring(0,.021),ring(.3,.021),ring(.6,.021),
   ring(angle,.021),ring(angle,.021,.015),ring(angle,.019,.015)]),mats.steel);
  parts.add(panel([ring(angle,.019,.015),ring(angle,.019)]),mats.dark);
  parts.add(new T.CircleGeometry(.019,14),mats.floor,[x,.158+.075*Math.cos(angle),1.758+.075*Math.sin(angle)],[angle,0,0]);
 }
}
