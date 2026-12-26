// Showers. Every hour of the game has a one in ten chance of rain. It clouds over, rains for that hour and then the
// streets dry slowly, puddles last. Only what is seen and heard changes, the grip stays that of the summer.
// Whoever chose "Vasaras lietus" has rain all the time, and winter and December have a weather of their own.
import {rainy,showers} from './season.js';
import {setRain} from './night.js';

export const CHANCE=.1;
const COMES=12,SOAKS=9,DRIES=75; // seconds of driving until the sky is closed, the road wet through, and dry again
const near=(a,b,most)=>a+Math.max(-most,Math.min(most,b-a));
/** Call the result once a frame with the hour of the game. The hour in which somebody starts to play is dry. */
export function weather({random=Math.random,set=setRain,changes=showers&&!rainy}={}){
 let hour=null,falls=false,rain=0,wet=0;
 return (dt,time)=>{
  if(!changes)return;
  const now=Math.floor(time);
  if(now!==hour){falls=hour!==null&&random()<CHANCE;hour=now}
  if(!falls&&!rain&&!wet)return;
  rain=near(rain,falls?1:0,dt/COMES);
  wet=rain>.5?near(wet,1,dt/SOAKS):near(wet,0,dt/DRIES);
  set(rain,wet);
 };
}
