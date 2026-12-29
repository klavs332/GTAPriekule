import {tyres} from './tuning.js';
// The rallycross driver, E.Z: on clay, gravel and ice he takes a bend sideways, as a rally car with four driven wheels is driven. Before the bend he
// turns in and throws the tail out, with a short pull at the handbrake when it does not come by itself. Then he stays on the throttle and turned into
// the bend, and the car holds the slide like it does for a player who drives it so. From one bend to the next he swings it over to the other side.
// pilot() in rivals.js still finds the line and the speed. Only the feet and hands are different: the car, its tyres and the physics are the ones everybody has.
// `angle`: radians the car stands across at most, beginning at the share `from` of the grip that the bend takes and all of it at `full`. `early`: seconds
// before the bend he begins, `swing`: how quickly he brings the car to that angle, `feel`: how hard he works with the wheel for it, `bite`: how far he
// turns in for the bend itself, `into`: the least of it in a slide. `part` and `least`: throttle for every m/s that is missing and at the speed he wants,
// `pull`: more of it while the car stands less across than he wants, `foot`: the least in a slide. `far`: radians past the wanted angle over which the
// foot comes off. `lever`: how much has to be missing for the handbrake, `held`: seconds at most. `sense`: seconds he looks ahead at how far the tail will be out.
// `brave`: m/s he may be too fast before he brakes. The figures were found by driving whole races in a simulation: as quick as he can, and of those the most sideways, never spinning.
// `ice` is for the ploughed ice, where he has studs.
export const RALLY={
 dry:{angle:.399,from:.222,full:1.938,early:.301,swing:3.253,feel:1.247,bite:.857,part:.193,least:2.436,pull:.535,far:.912,lever:.289,held:.223,sense:.561,brave:3.693,into:.121,foot:.765},
 snow:{angle:.582,from:.171,full:2.943,early:.5,swing:3.334,feel:1.457,bite:1.841,part:.713,least:1.139,pull:1.276,far:1.199,lever:.088,held:.119,sense:.575,brave:2.5,into:.101,foot:.659},
 ice:{angle:.582,from:.171,full:2.943,early:.716,swing:3.334,feel:1.457,bite:1.841,part:.713,least:1.139,pull:1.276,far:1.199,lever:.088,held:.119,sense:.575,brave:4.814,into:.101,foot:.659}
};
const G=9.81,STEP=2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/** Curves of the line with their direction, to the right above 0. */
export function curves({x,z}){
 const n=x.length,out=new Float64Array(n),to=(a,b)=>Math.atan2(x[b]-x[a],z[a]-z[b]);
 for(let i=4;i<n-4;i++)out[i]=wrap(to(i,i+4)-to(i-4,i))/(4*STEP);
 return out;
}
export function rally(car,line,snow){
 const way=curves(line),K=RALLY[!snow?'dry':car.spec.tyre.on.snow===tyres.radzes.snow?'ice':'snow'];let pulled=0,rest=0,want=0;
 return {
  /** Radians he wants to be across, against the bend like `car.slip`. */
  get want(){return want},
  /** Writes the pedals and the wheel into `input`: `bend` is the circle to the point he aims at, `goal` the speed he wants, `mu` the grip here, `close`: somebody is right in front of him. */
  step(dt,input,{i,bend,goal,mu,close}){
   const v=Math.max(3,Math.abs(car.speed)),slip=car.slip,n=way.length;
   // The bend he is coming to, or the one he is in while it lasts.
   let next=0;for(let k=0,to=1+Math.round(v*K.early/STEP);k<=to;k++){const c=way[Math.min(n-1,i+k)];if(Math.abs(c)>Math.abs(next))next=c}
   const ahead=way[Math.min(n-1,i+1+Math.round(v*K.early/STEP))];if(ahead*next<0&&Math.abs(ahead)>.006)next=ahead; // from one into the other: that is the flick
   const load=v*v*Math.abs(next)/(mu*G),aim=-Math.sign(next)*K.angle*clamp((load-K.from)/(K.full-K.from),0,1)*clamp((v-5)/4,0,1);
   want+=clamp(aim-want,-dt*K.swing,dt*K.swing);
   // The slip angle grows as the way turns and shrinks as the car does.
   const turn=bend*v+K.swing*(slip-want),off=turn-(car.turn||0);
   // Like a player he turns into the bend and the car holds the slide, as long as he stays on the throttle: `into` is the least he keeps turned in.
   const sign=Math.sign(want)||1,wants=Math.abs(want),side=slip*sign,soon=side+(bend*v-(car.turn||0))*sign*K.sense,keeps=wants>.1; // `soon`: how far across he will be in a moment
   let hand=K.bite*bend*v*v/(mu*G)+K.feel*off;if(keeps&&soon<wants+K.far)hand=-sign*Math.max(K.into,-sign*hand);
   hand=clamp(hand,-1,1);input.left=Math.max(0,-hand);input.right=Math.max(0,hand);
   const across=Math.abs(slip),over=Math.abs(car.speed)-goal;
   // The lever only gives the tail a push. When it comes he lets go, and the throttle holds it there.
   rest-=dt;const lacks=wants>.15&&wants-soon>K.lever&&v>9&&Math.abs(way[Math.min(n-1,i+2)])>.012&&rest<=0;
   if(pulled>0){pulled-=dt;if(soon>wants*.8||pulled<=0){pulled=0;rest=1.2}}else if(lacks)pulled=K.held;
   input.hand=pulled>0;
   input.back=!input.hand&&over>(close?.6:K.brave)&&across<.6?clamp(.25+over*.3,0,1)*clamp(1-(side-wants-.05)/.25,.15,1):0;
   // On the way in he lifts, in the slide the throttle keeps it: more of it when the car is about to come straight, less when it goes too far or he is too fast.
   const speedy=clamp((goal-Math.abs(car.speed))*K.part+K.least,0,1),slide=clamp(speedy+K.pull*(wants-soon),over>K.brave?0:K.foot,1);
   input.forward=input.hand||input.back?0:Math.max(.05,(keeps||across>.12?slide:speedy)*clamp(1-(Math.max(across,soon)-Math.max(wants,.12)-.1)/K.far,0,1));
   return input;
  }
 };
}
