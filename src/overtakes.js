// Notices when an opponent and the player have changed places. The video calls of a race (calls.js) wait for it.
const QUIET=7;

/** step() gets the current order and returns {name,moment} at most every seven seconds: `passed` the player overtook them, `passing` they overtook the player. */
export function overtakes(){
 let quiet=4,clock=0,pending=null;
 const rivals=new Map();
 return {step(dt,field){
  clock+=dt;quiet=Math.max(0,quiet-dt);
  const me=field.findIndex(o=>o.me);
  field.forEach((o,i)=>{
   if(o.me)return;
   const ahead=i<me;let s=rivals.get(o.name);
   if(!s)rivals.set(o.name,s={ahead,turned:0});
   // Two cars side by side change places all the time: wait until it has settled.
   if(ahead===s.ahead)s.turned=0;
   else if((s.turned+=dt)>.8){s.ahead=ahead;s.turned=0;if(clock>4)pending={name:o.name,moment:ahead?'passing':'passed',until:clock+3}}
  });
  if(pending&&clock>pending.until)pending=null;
  if(quiet||!pending)return null;
  const {name,moment}=pending;pending=null;quiet=QUIET;return {name,moment};
 }};
}
