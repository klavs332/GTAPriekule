import {dimensions} from './vehicle-dimensions.js';
// The red crown caps to collect in free driving, game metres. No drawing here: the model is in cap.js.
// The places come from the map drawer (mode "Collectible 1") and were tried with a car: node tools/shot.mjs tools/korki.js.
// A career keeps the numbers of those it has, so a place may move but the order must stay; new ones go to the end.
export const REWARD=150; // euros for each
export const caps=[
 // In plain sight, the first one at the very start of the game.
 [-293,68],[-150,-862],[97,616],[-86,-482],[446,-474],[75,-945],
 // A little aside.
 [40,-712],[2000,-1302],[-640,1050],[1240,-1390],[885,-412],[-112,-167],
 // Hidden behind houses and halls.
 [-535,-796],[-398,-797],[-252,-493],[-128,222],[598,-197],[578,47],[-469,-1109],[148,126],[978,-324],[1228,-100],[128,-694],[-693,-370]
];
/** A stored list, without anything that is not a cap. */
export const known=list=>Array.isArray(list)?[...new Set(list)].filter(i=>Number.isInteger(i)&&i>=0&&i<caps.length):[];
const REACH=.7; // metres from the body of the car to the middle of a cap
/** Contact with a round pickup, including the front and rear bumpers. */
export function touches(car,u,v,reach){
 const size=dimensions[car.kind],f=Math.sin(car.dir),g=-Math.cos(car.dir),r=(size?.half??.88)+reach;
 return (size?.offsets??[-1.12,0,1.12]).some(o=>Math.hypot(car.x+f*o-u,car.z+g*o-v)<r);
}
/** The number of the cap this car touches, -1 for none. `had` are those collected already. */
export function touched(car,had){
 const {x,z}=car;
 for(let i=0;i<caps.length;i++){ // asked in every step, and hardly ever is one near
  const u=caps[i][0],v=caps[i][1];if(Math.abs(u-x)>5||Math.abs(v-z)>5||had.includes(i))continue;
  if(touches(car,u,v,REACH))return i;
 }
 return -1;
}
