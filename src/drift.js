// A drift contest: a minute on the old runway, most points win. The opponent has already
// been and stands beside the strip. No drawing here. race() in rivals.js has the same shape,
// so career-mode.js runs both the same way.
import {runwayPoint,runwayLength,runwayWidth} from './airfield.js';
import {onAirfield} from './town.js';
import {rivals,rivalSpec,body,bump} from './rivals.js';
import {winter} from './season.js';
import {clamp} from './height.js';
import {par} from './drift-par.js';

export const TIME=60,REST=1.2; // seconds of a contest; seconds without a slide that end a drift
/** One unbroken drift. Points grow with angle, speed and its length. */
export const chain=()=>({points:0,time:0,rest:0,factor:1});
/** Adds one step to it. True when the drift has just come to its end. */
export function slip(s,dt,car,angle=Math.abs(car.slip)*180/Math.PI,least=3.4){
 if(car.speed>least&&angle>9){
  s.time+=dt;s.rest=0;s.factor=Math.min(5,1+Math.floor(s.time/2.5));
  s.points+=dt*Math.min(angle,55)*car.speed*.32*s.factor;
 }else if(s.points&&(s.rest+=dt)>REST)return true;
 return false;
}

/**
 * How far the rear wheels slide sideways, in degrees. A car that only turns tightly at walking
 * pace also points away from where its middle goes, but its rear wheels roll: that is no drift.
 */
export const rear=car=>Math.abs(Math.atan2(car.speed*Math.sin(car.slip)-1.35*(car.turn||0),Math.max(1,car.speed*Math.cos(car.slip))))*180/Math.PI;
const SLOW=5; // m/s, below this nothing counts in a contest
const [a,b]=[runwayPoint(0),runwayPoint(runwayLength)],along=Math.atan2(b[0]-a[0],a[1]-b[1]),half=runwayWidth/2;
/** The strip as a route: its outline for the maps, and where everybody starts. */
export const strip={id:'skrejcels',name:'Priekules lidlauks',length:runwayLength,
 p:[[0,-half],[runwayLength,-half],[runwayLength,half],[0,half],[0,-half]].map(q=>runwayPoint(...q)),
 grid(){const [x,z]=runwayPoint(25);return [{x,z,dir:along}]}};

// What each of them scores: [times what a good driver gets out of the player's own car, but never more than
// this share of what one in a hundred gets]. The figures are in drift-par.js, made by tools/drift_par.mjs.
export const SHARE={eduards:[1.2,.8],eriks:[1.4,.85],tomass:[1.6,.9],klavs:[2,1]};
export const score=(id,against,snow=winter)=>{
 const [good,rare]=(par[against]||par.bmw)[snow?1:0],[times,most]=SHARE[id];
 return Math.round(Math.min(rare*most,good*times)/10)*10;
};

export function contest({id,snow=winter,player=null,against=player?.kind||'bmw'}){
 const cars=rivals(id).map((r,i)=>{
  const [x,z]=runwayPoint(runwayLength/2+i*7,-half-5);
  return {...r,points:score(r.id,against,snow),car:body(r.kind,rivalSpec(r.id,against),{x,z,dir:along+Math.PI/2})};
 });
 let run=chain(),points=0;
 const s={id,drift:true,route:strip,grid:strip.grid()[0],state:'countdown',count:3,time:0,wrong:false,place:cars.length+1,result:null,cars,gate:null,left:Infinity,
  /** Points that are safe, and the drift that is still going on. */
  get points(){return Math.round(points)},get run(){return run},
  get field(){return [{me:true,name:'Tu',points:s.points},...cars.map(c=>({name:c.name,points:c.points}))].sort((p,q)=>q.points-p.points||!!p.me-!!q.me)},
  /** Back on the middle of the strip. The drift is lost. */
  back(car){
   const d=clamp((car.x-a[0])*Math.sin(along)-(car.z-a[1])*Math.cos(along),25,runwayLength-25);
   run=chain();return [...runwayPoint(d),d<runwayLength/2?along:along+Math.PI];
  },
  step(dt,car,struck=0){
   if(s.state==='countdown'){s.count=Math.max(0,s.count-dt);if(s.count<1e-9){s.count=0;s.state='run'}return 0}
   let hit=0;
   for(const c of cars){hit=Math.max(hit,bump(car,c.car));Object.assign(c.car,{speed:0,slip:0,turn:0})}
   if(s.state==='done')return hit;
   s.time+=dt;
   // Off the strip or into something: this drift does not count.
   if(Math.max(hit,struck)>1.4||!onAirfield(car.x,car.z))run=chain();
   else if(slip(run,dt,car,rear(car),SLOW))bank();
   s.place=1+s.field.findIndex(o=>o.me);
   if(s.time>=TIME-1e-6){
    bank();s.state='done';const order=s.field;s.place=1+order.findIndex(o=>o.me);
    s.result={won:s.place===1,place:s.place,time:s.points,order};
   }
   return hit;
  },
  others:()=>cars.map(({id,name,kind,color,plate,car:c})=>({id:'rival-'+id,name,kind,color,plate,x:c.x,z:c.z,dir:c.dir,speed:0,steer:0,slip:0,braking:false,hand:true,spin:0,gas:0}))
 };
 function bank(){points+=run.points;run=chain()}
 return s;
}
