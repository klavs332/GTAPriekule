// Simulate active play at 100 Hz independently of the monitor. Treat an
// exceptionally long stall as a suspension instead of teleporting the car.
export function simulationClock(){
 let previous=null,remainder=0;
 return {
   reset(){previous=null;remainder=0},
   /** How much of the next step has passed already, 0..1. */
   get share(){return Math.min(1,Math.max(0,remainder*100))},
   /** `rate` below 1 is slow motion. Returns the seconds that went by in the game. */
   tick(now,step,rate=1){
     const dt=previous===null?0:Math.min(1,Math.max(0,(now-previous)/1000))*rate;
     previous=now;
     remainder+=dt;
     const count=Math.floor((remainder+1e-10)*100);
     remainder-=count*.01;
     for(let i=0;i<count;i++)step(.01);
     return dt;
   }
 };
}
/**
 * A screen of 140 frames a second shows some frames without any new step in between. The picture is
 * therefore drawn between the last two steps. Only the picture: the simulation keeps its own places.
 */
export function betweenSteps(){
 const was=new Map(),key=o=>o.id??'me';
 return {
   /** After a jump or a pause there is nothing to blend with. */
   clear(){was.clear()},
   /** Call before every step with everything that moves in it. */
   before(...lists){was.clear();for(const list of lists)for(const o of list)was.set(key(o),[o.x,o.z,o.dir,o.air?.y,o.air?.pitch])},
   /** Moves the objects to where they are drawn. Returns a function that puts them back. */
   show(share,...lists){
     const back=[];
     for(const list of lists)for(const o of list){
       const from=was.get(key(o));if(!from)continue;
       const {x,z,dir,air}=o,[a,b,d,h,p]=from,y=air?.y,pitch=air?.pitch;
       if(Math.hypot(x-a,z-b)>2)continue; // put somewhere else
       back.push([o,x,z,dir,air,y,pitch]);
       if(air&&h!=null){air.y=h+(y-h)*share;air.pitch=p+(pitch-p)*share}
       o.x=a+(x-a)*share;o.z=b+(z-b)*share;o.dir=dir-Math.atan2(Math.sin(dir-d),Math.cos(dir-d))*(1-share);
     }
     return ()=>{for(const [o,x,z,dir,air,y,pitch] of back){Object.assign(o,{x,z,dir});if(air)Object.assign(air,{y,pitch})}};
   }
 };
}
