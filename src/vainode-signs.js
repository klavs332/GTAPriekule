import {highway} from './vainode-road.js';

// One-sided distance boards on the right, with their backs to returning
// traffic. Reuse the street atlas, steel posts and impact poses of props.js.
export function vainodeSigns({signpost,box,free,reserve,print}){
 const face=[[-1,1],[1,1],[1,-1],[-1,-1]];
 function board(x,z,slope,side,text){
  const yaw=Math.atan2(-side,-side*slope);
  x+=7.2*Math.cos(yaw);z-=7.2*Math.sin(yaw);
  if(!free(x,z,1.6)||!reserve(x,z,3))return;
  signpost(x,z,2.24,2.66,y=>{
   box(x,y+2.25,z,3.3,.81,.075,0x939ca0,yaw);
   print(x,y+2.25,z,3.27,.79,yaw,text,1,.04,face);
  });
 }
 board(479,195.86,-.045,1,'Vaiņode   4');
 board(479,195.86,-.045,-1,'PRIEKULE');
 for(const [i,east,west] of [[0,'Vaiņode   2','Priekule   2'],[74,'Vaiņode   1','Priekule   3']]){
  const slope=(highway[i+1][1]-highway[i][1])/13;
  board(...highway[i],slope,1,east);
  board(...highway[i],slope,-1,west);
 }
 board(4428.7,391.24,.236,1,'VAIŅODE');
 board(4428.7,391.24,.236,-1,'Priekule   4');
 // Black-banded delineators trace the bends. Amber faces the driver on
 // the right shoulder and white faces the oncoming driver.
 for(let i=3;i<highway.length-1;i+=3){
  const [a,b]=highway[i],yaw=Math.atan2(26,highway[i+1][1]-highway[i-1][1]);
  for(const s of [-1,1]){
   const x=a-6*s*Math.cos(yaw),z=b+6*s*Math.sin(yaw);
   if(!free(x,z,.6)||!reserve(x,z,3))continue;
   signpost(x,z,.82,1,y=>{
    box(x,y+.46,z,.14,1.08,.085,0xe5e5db,yaw);
    box(x,y+.8,z,.145,.22,.09,0x1b242c,yaw);
    for(const d of [-1,1])box(x+d*.048*Math.sin(yaw),y+.8,z+d*.048*Math.cos(yaw),
      .075,.13,.009,d===s?0xf9f9e3:0xff9c16,yaw);
   });
  }
 }
}
