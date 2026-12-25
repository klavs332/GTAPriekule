import {detail} from './bodywork.js';

// Parked on the right, with the carrier above the blade. Stations are in
// millimetres along the hatch, up its glass and out along the glass normal.
export function golfWiper(top,mats){
 const low=detail.grid<1,mat=mats.black;
 function at(x,up,out){
  // Fit the rear pane at y=1.053. Its corners turn away from the blade.
  const r=x*.001,bow=r*r*(62+206*r*r);
  return [r,(1053+.73*up+.685*out)*.001,(1813.4-bow-.685*up+.73*out)*.001];
 }
 function beam(rows){
  const sections=rows.map(([x,u,z,w,h])=>[
   at(x,u-w/2,z-h/2),at(x,u+w/2,z-h/2),at(x,u+w/2,z+h/2),at(x,u-w/2,z+h/2)
  ]);
  const edges=sections[0].map((_,i)=>sections.map(row=>row[i]));
  for(let i=0;i<4;i++)top.strip(mat,edges[i],edges[(i+1)%4]);
  for(const [a,b,c,d] of [sections[0],sections.at(-1)])top.strip(mat,[a,b],[d,c]);
 }
 // Rubber seal and the hinged cover over the spindle.
 top.rod(mat,at(0,6,-5),at(0,6,9),.021,low?8:16);
 top.rod(mat,at(0,6,8),at(0,6,36),.018,low?8:16);
 if(!low){
  top.rod(mat,at(0,6,36),at(0,6,39),.015,16);
  top.rod(mat,at(0,6,39),at(0,6,42),.006,10);
  top.rod(mat,at(53,-3,26),at(53,23,26),.005,8);
 }
 beam([[0,6,23,35,25],[27,8,24,30,22],[47,10,26,24,19],[49,10,26,21,16],[56,10,26,22,18],
  [126,14,28,17,13],[219,14,30,11,7],[292,3,33,10,6],[317,0,31,10,6]]);
 // Four pressure points on a conventional sprung blade. Only the wiping
 // edge meets the window, the yokes bridge the gap to the arm.
 const xs=low?[120,220,320,420,520]:[120,170,220,270,320,370,420,470,520];
 beam(xs.map(x=>[x,0,low?3:3.5,low?9:3,low?14:10]));
 if(!low)beam(xs.map(x=>[x,0,9,x===120||x===520?7:10,5]));
 for(const sign of [-1,1]){
  const mid=320+sign*99;
  beam([[mid-76,0,10,9,6],[mid,0,17,10,6],[mid+76,0,10,9,6]]);
 }
 beam([[214,0,19,12,7],[242,0,23,12,6],[298,0,27,14,7],
  [342,0,27,14,7],[398,0,23,12,6],[426,0,19,12,7]]);
 if(!low)beam([[302,0,28,17,16],[327,0,29,17,16],[335,0,28,14,12]]);
}
