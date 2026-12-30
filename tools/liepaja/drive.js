// One simulation for both the camera and the engine soundtrack, on flat asphalt.
import {roadAngle} from './map.js';
import {move} from '../../src/dynamics.js';
import {m4} from '../../src/spec-m4.js';

export const duration=10, fps=24;
export function drive(){
 const car={x:0,z:0,dir:0,speed:0,slip:0,steer:0,turn:0,spin:0,km:0};
 const samples=[];
 let distance=0;
 // Roll into the shot, ease off beside the entrance and accelerate away.
 for(let i=-260;i<=duration*100;i++){
  const t=i/100;
  const forward=t<-.3 ? .7 : t<1.6 ? .28 : t<6.9 ? .12 : t<8.5 ? .39 : .70;
  move(car,.01,{forward,back:false,left:false,right:false,hand:false},0,0,m4);
  if(i<0)continue;
  if(i>0)distance+=car.speed*.01;
  const {rpm,load,boost}=car.engine;
  samples.push({distance,speed:car.speed,rpm,load,boost,pitch:car.body.pitch});
 }
 // Integrate along the curve in both directions from the centre of the facade.
 const centre=650;
 samples[centre].x=0;
 for(const step of [-1,1]){
  for(let i=centre+step;samples[i];i+=step){
   const a=samples[i-step],b=samples[i],ds=b.distance-a.distance;
   b.x=a.x+ds*Math.cos(roadAngle(a.x+.5*ds));
  }
 }
 return samples;
}
