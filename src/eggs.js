// A tray of eggs on the passenger seat. What breaks them is what the car really does: how hard it brakes,
// turns and pulls away, what it hits, how it lands, and how rough the ground under it is.
export const EGGS=30;
const HOLD=5.2; // m/s2 that the cardboard cups take
const RATE=.95; // eggs a second for every m/s2 above that
const SPRING=.24; // seconds in which the seat and the tray give way, so a short dab does no harm
const SHAKE=[0,.13,.3,0]; // m/s2 of shaking for every m/s, by the type of ground in town.js
const EDGE=.13; // of the speed: the jolt of a wheel dropping off the asphalt or climbing back
const BLOW=22; // m/s2 no tyre can give. Above it the car has hit something
const SAFE=.7,CRUSH=.42; // m/s of a blow that does nothing, and eggs for the square of the rest

/** `load` is 1 when the first egg is about to go, `left` how many are whole. step() returns how many have just broken. */
/** Another load than eggs: `hold` m/s2 it stands, `rate` how much of it breaks above that. */
export function tray({hold=HOLD,rate=RATE}={}){
 let vx=null,vz=0,ax=0,az=0,owed=0,blow=0,ground=0,landed=0,calm=0;
 const s={left:EGGS,load:0,lean:0,push:0,
  step(dt,car,type=0){
   if(!(dt>0))return 0;
   const way=car.dir+(car.slip||0),x=car.speed*Math.sin(way),z=-car.speed*Math.cos(way),v=Math.abs(car.speed);
   if(vx===null){vx=x;vz=z;ground=type;landed=car.thud||0}
   let dx=x-vx,dz=z-vz,hit=0;const jump=Math.hypot(dx,dz);vx=x;vz=z;
   if(jump>BLOW*dt){blow+=jump;dx=dz=0}else if(blow){hit=blow;blow=0}
   const k=1-Math.exp(-dt/SPRING);ax+=(dx/dt-ax)*k;az+=(dz/dt-az)*k;
   // The edge of the road is crossed once, however often the car then runs along it.
   calm-=dt;if((ground===1||ground===2)!==(type===1||type===2)&&calm<=0){hit=Math.max(hit,v*EDGE);calm=.6}
   ground=type;
   const thud=car.thud||0;if(thud>landed)hit=Math.max(hit,thud);landed=thud;
   const pull=Math.hypot(ax,az,v*SHAKE[type]),crush=Math.max(0,hit-SAFE)**2*CRUSH;
   s.load+=(Math.max(pull/hold,crush?1+crush*.2:0)-s.load)*(crush?1:1-Math.exp(-dt*14));
   const f=Math.sin(car.dir),g=-Math.cos(car.dir);s.push=ax*f+az*g;s.lean=-ax*g+az*f;
   owed+=Math.max(0,pull-hold)*rate*dt+crush*rate/RATE;
   const gone=Math.min(s.left,Math.floor(owed));owed-=gone;s.left-=gone;return gone;
  }};
 return s;
}
