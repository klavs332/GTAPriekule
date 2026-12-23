// Simulate active play at 100 Hz independently of the monitor. Treat an
// exceptionally long stall as a suspension instead of teleporting the car.
export function simulationClock(){
 let previous=null,remainder=0;
 return {
   reset(){previous=null;remainder=0},
   tick(now,step){
     const dt=previous===null?0:Math.min(1,Math.max(0,(now-previous)/1000));
     previous=now;
     remainder+=dt;
     const count=Math.floor((remainder+1e-10)*100);
     remainder-=count*.01;
     for(let i=0;i<count;i++)step(.01);
     return dt;
   }
 };
}
