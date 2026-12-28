// What the player has done so far: time, kilometres, races against the computer and against people. No drawing here, that is
// statistics-panel.js. It is kept in the career (`stats` in career.js), so every saved game has its own and it goes along with the account.
const whole=v=>Number.isFinite(v)&&v>0?Math.min(1e9,Math.floor(v)):0,amount=v=>Number.isFinite(v)&&v>0?Math.min(1e12,v):0;
const CRASH=4; // m/s, and there is one crash a second at most
const today=()=>{const d=new Date(),two=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())};
/** The races of one sort: how many he has finished or lost by giving up to the police or to people, won, left on the way, and won in a row now and at best. */
const book=(o={})=>{const races=whole(o?.races);return {races,wins:Math.min(races,whole(o?.wins)),quit:whole(o?.quit),row:Math.min(races,whole(o?.row)),best:Math.min(races,whole(o?.best))}};
/** {id:[a,b]} with ids of a safe form only. */
const pairs=(o,most,make)=>Object.fromEntries(Object.entries(o&&typeof o==='object'?o:{}).filter(([k,v])=>/^[\p{L}\d ]{1,24}$/u.test(k)&&Array.isArray(v)).slice(0,most).map(([k,[a,b]])=>[k,[make(a),make(b)]]));

/** `old` is what was stored, or nothing in a career from before. Counting begins then, at `since`. */
export function statistics(old,date=today()){
 if(!old||typeof old!=='object')old={};
 const s={since:/^\d{4}-\d\d-\d\d$/.test(old.since)?old.since:date,
  time:amount(old.time),friends:amount(old.friends), // seconds at the wheel, and those of them in a room
  metres:amount(old.metres),fuel:amount(old.fuel),top:Math.min(1000,amount(old.top)),topCar:/^[a-z0-9]{1,16}$/.test(old.topCar)?old.topCar:'', // the top speed in km/h
  jumps:whole(old.jumps),jump:amount(old.jump),drifts:whole(old.drifts),drift:whole(old.drift),crashes:whole(old.crashes),trees:whole(old.trees),
  escaped:whole(old.escaped),caught:whole(old.caught),fines:whole(old.fines),earned:whole(old.earned),
  stakes:Number.isFinite(old.stakes)?Math.max(-1e9,Math.min(1e9,Math.round(old.stakes))):0, // won in drags against people less what was lost
  solo:book(old.solo),group:book(old.group),duel:book(old.duel), // against the computer; with the others; a drag of two people
  kinds:pairs(old.kinds,20,whole),cars:pairs(old.cars,80,amount)}; // by sort of race [races,wins] and by car [seconds,metres]
 let calm=0;
 const count=(b,won)=>{b.races++;if(won){b.wins++;b.best=Math.max(b.best,++b.row)}else b.row=0};
 const c={state:s,
  free:false, // he drives with physics of his own making, and what the car reaches then is no record
  /** One step at the wheel; `speed` in m/s, `litres` burned, `room`: with friends. */
  drive(dt,kind,speed,litres=0,room=false){
   const way=Math.abs(speed)*dt,car=s.cars[kind]??=[0,0],kmh=speed*3.6;
   s.time+=dt;if(room)s.friends+=dt;s.metres+=way;car[0]+=dt;car[1]+=way;if(litres>0)s.fuel+=litres;calm-=dt;
   if(kmh>s.top&&!c.free){s.top=Math.min(1000,kmh);s.topCar=kind}
  },
  hit(strength){if(strength>=CRASH&&calm<=0){s.crashes++;calm=1}},
  felled(n){s.trees+=whole(n)},
  jumped(metres){s.jumps++;s.jump=Math.max(s.jump,metres)},
  drifted(points){s.drifts++;s.drift=Math.max(s.drift,whole(points))},
  earn(n){s.earned+=whole(n)},
  escaped(){s.escaped++},
  caught(cost){s.caught++;s.fines+=whole(cost)},
  /** A race against the computer is over; `kind` as in typeName(). */
  raced(kind,won){count(s.solo,won);const k=s.kinds[kind]??=[0,0];k[0]++;if(won)k[1]++},
  /** He has left one that was under way. It is told apart and does not spoil the share of wins. */
  left(){s.solo.quit++;s.solo.row=0},
  /** A race against people has ended: `quit` is a defeat as well, nobody can escape one by leaving. `even`: neither won nor lost. */
  met({duel=false,won=false,quit=false,even=false,money=0}){
   const b=duel?s.duel:s.group;
   if(even)b.races++;else count(b,won);
   if(quit)b.quit++;s.stakes+=money;
  }
 };
 return c;
}
/** Won of all, in whole per cent, or null before the first race. */
export const share=({races,wins})=>races?Math.round(100*wins/races):null;
/** Both sorts of races against people together. The rows of wins cannot be added up. */
export const people=s=>({races:s.group.races+s.duel.races,wins:s.group.wins+s.duel.wins,quit:s.group.quit+s.duel.quit,best:Math.max(s.group.best,s.duel.best)});
