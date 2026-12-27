// One simulation for both the camera and the engine soundtrack, on flat asphalt.
import {move} from '../../src/dynamics.js';
import {m4} from '../../src/spec-m4.js';

export const duration=10, fps=24;
export function drive(){
 const car={x:0,z:0,dir:0,speed:0,slip:0,steer:0,turn:0,spin:0,km:0};
 const samples=[];
 // Roll into the shot, ease off beside the entrance and accelerate away.
 for(let i=-260;i<=duration*100;i++){
  const t=i/100;
  const forward=t<-.3 ? .7 : t<1.6 ? .28 : t<6.9 ? .12 : t<8.5 ? .39 : .70;
  move(car,.01,{forward,back:false,left:false,right:false,hand:false},0,0,m4);
  car.x+=car.speed*.01;
  const {rpm,load,boost}=car.engine;
  if(i>=0)samples.push({x:car.x,speed:car.speed,rpm,load,boost,pitch:car.body.pitch});
 }
 const centre=samples[540].x; // Doors at x = 0, passed at 5.4 seconds.
 for(const p of samples)p.x-=centre;
 return samples;
}
