import {Vector3} from 'three';
import {H} from './height.js';
import {part} from './device.js';
const {light,pick}=part('dumi');
import {festive} from './season.js';
import {puffCloud} from './puffs.js';
// Diesel smoke of every car near the camera in one point cloud, and in the cold the white breath of a warm
// engine. Where a car's tailpipe ends: sideways, height, back from the middle.
const avantPipes=[[-.49,.263,2.26],[.49,.263,2.26]];
const pipes={fabia:[-.37,.19,1.925],zigulis:[.30,.265,2.21],twingo:[.36,.205,1.64],vespa:[.17,.16,.62],vespa70:[.19,.3,.93],bmw:[-.43,.25,2.34],golf:[-.444,.221,1.826],bora:[-.35,.19,2.2],golf3:[-.42,.232,1.92],gc8:[-.296,.307,2.23],gsx:[-.49,.225,2.025],c5:[.16,.22,2.32],civic:[.46,.217,2.006],golf3t:[-.42,.232,1.92],e91:[-.474,.309,2.359],e91d:[-.474,.309,2.359],s4:[-.415,.279,2.27],audi80:[-.42,.21,2.30],audi80r:[.22,.262,2.40],passat:[-.46,.25,2.27],b6:[-.495,.206,2.35],superb:[-.50,.255,2.51],tt:[-.32,.285,1.95],e90:[-.505,.295,2.34],m4:[-.38,.317,2.49],m5e60:[-.505,.288,2.47],g63:[-1.04,.40,.80],e36ti:[-.40,.288,2.085],e36:[-.367,.258,2.32],e39:[-.465,.262,2.45],e46t:[-.525,.288,2.25],xc60:[-.55,.27,2.42],t5:[-.55,.30,3.05],t5vp:[-.55,.24,2.61]};
const NEAR=140;
export function exhaust(scene){
 const limit=pick(110,180,300,420),owed=new Map(),how={drag:2.1,lift:.18,grow:.75,fade:1.5,soon:18,rise:0,largest:260};
 const soot=puffCloud(scene,{name:'Priekule · izplūdes dūmi',limit,tint:[.085,.08,.077],dark:[.014,.014,.014],...how});
 const point=new Vector3();
 const vapor=()=>puffCloud(scene,{name:'Priekule · izplūdes tvaiks',limit:pick(50,90,160,240),tint:[.88,.905,.94],dark:[.10,.11,.135],solid:.35,...how,largest:320});
 let breath=festive?vapor():null;
 /** `cars`: [{id,kind,x,z,dir,speed,soot}], soot from tuning.js. `pipesOf(id)`: the tailpipes of a body kit, if there is one. */
 return (dt,cars,camera,height,pipesOf=()=>null,chassisOf=()=>null)=>{
  for(const c of cars){
   const kit=pipesOf(c.id)??(c.kind==='a4'?avantPipes:null),count=kit?.length||1,stock=pipes[c.kind],black=c.soot>.02;
   if(c.ghost||(!kit?.length&&(!stock||!(black||festive)))||Math.hypot(c.x-camera.position.x,c.z-camera.position.z)>=NEAR){
    owed.delete(c.id);continue;
   }
   const f=Math.sin(c.dir),g=-Math.cos(c.dir),v=Math.abs(c.speed);
   // One pulse feeds every outlet together. Share the density and frequency
   // so four tips do not make four times as much smoke.
   const share=1/Math.sqrt(count),rate=dt*(light?.45:1)*share;
   const due=black?Math.min(6,(owed.get(c.id)||0)+rate*(14+70*c.soot)):0;
   if(black)owed.set(c.id,due%1);else owed.delete(c.id);
   // A warm petrol exhaust is much fainter and shorter lived than winter steam.
   const mist=rate*(festive?9+3*Math.min(6,v):black?0:16);
   const steam=Math.floor(mist)+(mist>0&&Math.random()<mist%1?1:0),pulses=steam+Math.floor(due);
   if(!pulses)continue;
   if(steam)breath??=vapor();
   const body=kit?.length&&chassisOf(c.id),size=kit?.length?.55:1;
   if(body)body.updateWorldMatrix(true,false);
   for(let n=0;n<pulses;n++){
    const late=Math.random()*dt*c.speed;
    for(let i=0;i<count;i++){
     const at=kit?.[i]||stock;
     if(body){
      point.fromArray(at).applyMatrix4(body.matrixWorld);
      point.x-=f*late;point.z-=g*late;
     }else{
      const x=c.x-f*(at[2]+late)-g*at[0],z=c.z-g*(at[2]+late)+f*at[0];
      point.set(x,H(x,z)+at[1],z);
     }
     if(n<steam){
      const speed=c.speed*.3-.7-Math.random()*.8;
      breath.add(point.x,point.y,point.z,f*speed+(Math.random()-.5)*.4,.12+Math.random()*.25,g*speed+(Math.random()-.5)*.4,
       festive?.9+Math.random()*1.5:.52,size*(.12+Math.random()*.08),festive?.8+Math.random()*.9:.65,share*(festive?.20:.18)/(1+v*.035));
     }else{
      const speed=c.speed*.3-1.4-Math.random()*1.3-c.soot*2.2;
      soot.add(point.x,point.y,point.z,f*speed+(Math.random()-.5)*.8,.25+Math.random()*.55,g*speed+(Math.random()-.5)*.8,
       .7+Math.random()*.8+c.soot*1.3,size*(.16+Math.random()*.14),1.1+c.soot*2.4,share*Math.min(.8,.16+c.soot*.95));
     }
    }
   }
  }
  soot.update(dt,height);breath?.update(dt,height);
 };
}
