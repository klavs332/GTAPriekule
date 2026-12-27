import {approach} from './purmsati-road.js';

// One-sided signs on the right, with distances to the two central junctions.
export function purmsatiSigns({signpost,box,free,reserve,print}){
 const face=[[-1,1],[1,1],[1,-1],[-1,-1]];
 function board([x,z],[u,v],text,w=3.3){
  const yaw=Math.atan2(x-u,z-v);
  x+=7.2*Math.cos(yaw);z-=7.2*Math.sin(yaw);
  if(!free(x,z,1.6)||!reserve(x,z,3))return;
  signpost(x,z,2.24,2.66,y=>{
   box(x,y+2.25,z,w,.81,.075,0x939ca0,yaw);
   print(x,y+2.25,z,w-.03,.79,yaw,text,1,.04,face);
  });
 }
 board(approach[6],approach[7],'Purmsāti   3');
 board(approach[72],approach[73],'Purmsāti   2');
 board(approach[40],approach[39],'Priekule   2');
 board([-2907,2841],[-2938.49,2858.64],'PURMSĀTI');
 board([-2907,2841],[-2628.8,2681.75],'Priekule   4');
 board([-3259.6,2904],[-3250.21,2928.23],'← Mežupes pamatskola',4.4);
 board([-3229.5,3018],[-3239,2976.88],'Mežupes pamatskola →',4.4);
}
