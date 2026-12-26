// Moves the skeleton of an actor (actors.js): everything is given as places and directions in the room of the
// scene, and worked out from the rest pose of the bones, whatever that pose is. No state: the same call gives the same picture.
import * as T from 'three';
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
export const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
/** 0 before `a`, 1 after `b`, smooth between. */
export const rise=(t,a,b)=>ease((t-a)/(b-a));
/** 1 from `b` to `c`, 0 before `a` and after `d`. */
export const during=(t,a,b,c,d)=>rise(t,a,b)*(1-rise(t,c,d));
/** Keys [[time,...values]] with a soft stop at each. A key may end with 'go': the way leads through it without stopping. */
export function keyed(keys){
 const n=keys[0].slice(1).filter(v=>typeof v==='number').length,go=keys.map(k=>k.at(-1)==='go'),out=new Array(n);
 // The speed at a key that is passed: along its neighbours.
 const slope=(i,k)=>go[i]&&i>0&&i<keys.length-1?(keys[i+1][k]-keys[i-1][k])/(keys[i+1][0]-keys[i-1][0]):0;
 return t=>{
  let i=0;while(i<keys.length-2&&t>=keys[i+1][0])i++;
  const a=keys[i],b=keys[Math.min(i+1,keys.length-1)],span=b[0]-a[0]||1,u=clamp((t-a[0])/span),u2=u*u,u3=u2*u;
  for(let k=1;k<=n;k++)out[k-1]=(2*u3-3*u2+1)*a[k]+(u3-2*u2+u)*span*slope(i,k)+(3*u2-2*u3)*b[k]+(u3-u2)*span*slope(Math.min(i+1,keys.length-1),k);
  return out.slice();
 };
}
/** Slow unrest, -1..1, never the same twice within a scene. */
export const drift=(t,seed=0)=>.55*Math.sin(t*1.13+seed*2.7)+.3*Math.sin(t*2.31+seed*5.1)+.15*Math.sin(t*4.87+seed*1.9);

const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1);
/** Turned by `yaw` (0 looks along +Z, a quarter along +X), bent forward by `pitch`, leaning to its own right by `roll`. */
export const turned=(yaw,pitch=0,roll=0,q=new T.Quaternion())=>q.setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'));

/**
 * Where the feet are. `path(t)` gives [x,z,yaw,wide,apart] of the ground under him: half the width of the stance and how
 * far the left foot is ahead. `lands` are the seconds at which a sole comes down, in turn left and right. A foot stands
 * where the path will be in the middle of its stance, so it never slides.
 */
export function footwork(path,lands){
 // While walking both soles are down for a moment in every step, while running neither is.
 const swingOf=(t,next)=>Math.min(.46,(next-t)*(.42+.22*clamp(1-(next-t),0,.4)+.17*clamp((.82-next+t)/.16)));
 const side=[1,-1].map(s=>{
  const mine=lands.filter((t,i)=>(i%2?-1:1)===s),spot=(t,next)=>{
   // The last one goes to where he will stand, but no farther ahead than a leg can reach.
   let late=.27;if(next-t>1.4){const o=path(t);late=.45;while(late>.21){const q=path(t+late);if(Math.hypot(q[0]-o[0],q[1]-o[1])<.38)break;late-=.04}}
   const at=t+Math.min(late,(next-t-swingOf(t,next))/2),[x,z,yaw,wide=.1,apart=0]=path(at),p=path(at-.1),fast=clamp(Math.hypot(x-p[0],z-p[1])/.13)*(1-clamp(Math.abs(yaw-p[2])/.22));
   // Who walks sets his feet closer to one line.
   const S=Math.sin(yaw),C=Math.cos(yaw),w=wide*s*(1-.34*fast),a=apart/2*s;return [x+C*w+S*a,z-S*w+C*a,yaw+s*mix(.17,.10,fast)];
  };
  return mine.map((t,i)=>({t,at:spot(t,mine[i+1]??t+9)}));
 });
 return (s,t)=>{
  const list=side[s<0?1:0];let i=list.length-1;while(i>0&&t<list[i].t)i--;
  const a=list[i].at,b=list[i+1],swing=b&&swingOf(list[i].t,b.t),k=b?(t-b.t+swing)/swing:0,was=list[i-1]?.at,came=was?clamp(Math.hypot(a[0]-was[0],a[1]-was[1])/.9):0;
  const next=b?clamp(Math.hypot(b.at[0]-a[0],b.at[1]-a[1])/.9):0;
  // The heel lands first, and before the foot leaves he stands on its ball.
  if(k<=0)return {x:a[0],z:a[1],yaw:a[2],lift:0,roll:-.34*came*(1-ease((t-list[i].t)/.13))+(b?.62*next*ease(1+k*swing/.24):0)};
  const e=ease(k),far=Math.hypot(b.at[0]-a[0],b.at[1]-a[1]),big=clamp(far/.9);let way=b.at[2]-a[2];way-=Math.round(way/(2*Math.PI))*2*Math.PI;
  // The heel goes on rising while the knee swings through, then the toes come up before it lands.
  const roll=.62+.26*Math.sin(Math.PI*clamp(k/.36))-.62*ease((k-.16)/.44)-.34*ease((k-.5)/.42);
  return {x:mix(a[0],b.at[0],e),z:mix(a[1],b.at[1],e),yaw:a[2]+way*e,lift:(.03+.045*big)*Math.sin(Math.PI*k)*(1+.35*Math.cos(Math.PI*k)),roll:big*roll};
 };
}
/** How far he is between the steps, in half turns: whole when a left sole lands, .5 later for the right one. */
export const stride=lands=>t=>{let i=0;while(i<lands.length-2&&t>=lands[i+1])i++;return (i+clamp((t-lands[i])/(lands[i+1]-lands[i])))/2};

export function puppet(actor){
 const {group,bones:B}=actor,rest={};
 group.position.set(0,0,0);group.quaternion.identity();group.scale.setScalar(1);
 for(const b of Object.values(B))b.quaternion.copy(b.userData.rest||=b.quaternion.clone());
 group.updateMatrixWorld(true);
 // The group may hang anywhere: everything below is measured inside it.
 const inside=new T.Matrix4().copy(group.matrixWorld).invert(),m=new T.Matrix4(),none=new T.Vector3();
 for(const [name,b] of Object.entries(B)){const p=new T.Vector3(),q=new T.Quaternion();m.multiplyMatrices(inside,b.matrixWorld).decompose(p,q,none);rest[name]={p,q}}
 const hipsHome=B.Hips.position.clone(),hipsUp=B.Hips.parent===group?null:m.multiplyMatrices(inside,B.Hips.parent.matrixWorld).clone().invert();
 const to=(a,b)=>rest[b].p.clone().sub(rest[a].p),far=(a,b)=>rest[a].p.distanceTo(rest[b].p);
 const size=rest.Hips.p.y,armOf={Left:rest.LeftArm.p.clone().sub(rest.Spine2.p),Right:rest.RightArm.p.clone().sub(rest.Spine2.p)},armLong=far('LeftArm','LeftForeArm')+far('LeftForeArm','LeftHand');
 // From the ankle to the joint of the toes: over it he rolls off, over the heel he lands.
 const ball=B.LeftToeBase?{far:rest.LeftToeBase.p.z-rest.LeftFoot.p.z,up:rest.LeftFoot.p.y-rest.LeftToeBase.p.y}:{far:.13,up:.06};
 const legs=far('LeftUpLeg','LeftLeg')+far('LeftLeg','LeftFoot'),ankle=rest.LeftFoot.p.y,legTop=rest.Hips.p.y-rest.LeftUpLeg.p.y;
 // Where every bone is and how it is turned, worked out here instead of asking three.js again and again.
 const now={};
 const parentOf=name=>{const p=B[name].parent;for(const [k,b] of Object.entries(B))if(b===p)return k;return null};
 const parent=Object.fromEntries(Object.keys(B).map(k=>[k,parentOf(k)]));
 const place=name=>{const p=now[parent[name]];return B[name].position.clone().applyQuaternion(p.q).add(p.p)};
 function set(name,q){
  const up=parent[name]?now[parent[name]].q:hipsUp?new T.Quaternion().setFromRotationMatrix(hipsUp).invert():new T.Quaternion();
  now[name]={p:parent[name]?place(name):now[name].p,q:q.clone()};
  B[name].quaternion.copy(up).invert().multiply(q);
 }
 /** Turns a bone from its rest by `r`, a turn in the room of the scene. */
 const by=(name,r)=>set(name,r.clone().multiply(rest[name].q));
 const base=(d,n)=>{const x=d.clone().normalize(),y=n.clone().addScaledVector(x,-n.dot(x)).normalize();return new T.Matrix4().makeBasis(x,y,new T.Vector3().crossVectors(x,y))};
 const between=(d0,n0,d1,n1)=>new T.Quaternion().setFromRotationMatrix(base(d1,n1).multiply(base(d0,n0).transpose()));
 const limbs={};
 for(const side of ['Left','Right']){
  limbs[side+'Arm']={a:side+'Arm',b:side+'ForeArm',c:side+'Hand',bend:Z};
  limbs[side+'Leg']={a:side+'UpLeg',b:side+'Leg',c:side+'Foot',bend:Z.clone().negate()};
 }
 for(const l of Object.values(limbs)){l.d1=to(l.a,l.b);l.d2=to(l.b,l.c);l.n=l.d1.clone().cross(l.bend).normalize();l.l1=l.d1.length();l.l2=l.d2.length()}
 /** The middle joint points to `pole`: which way the two bones go, how far the limb reaches and how many metres were missing. */
 function solve(l,goal,pole){
  const from=place(l.a),way=goal.clone().sub(from),want=way.length(),d=clamp(want,Math.abs(l.l1-l.l2)+.02,(l.l1+l.l2)*.997);
  way.normalize();
  const out=pole.clone().sub(from);out.addScaledVector(way,-out.dot(way));if(out.lengthSq()<1e-6)out.copy(Y);out.normalize();
  const along=(l.l1**2-l.l2**2+d*d)/(2*d),high=Math.sqrt(Math.max(0,l.l1**2-along**2));
  const joint=from.clone().addScaledVector(way,along).addScaledVector(out,high),end=from.clone().addScaledVector(way,d);
  const u=joint.clone().sub(from),v=end.sub(joint),n=way.clone().cross(out).negate(); // the same for a straight limb
  return {short:want-d,u,v,n};
 }
 function limb(l,goal,pole){const s=solve(l,goal,pole);by(l.a,between(l.d1,l.n,s.u,s.n));by(l.b,between(l.d2,l.n,s.v,s.n));return s}
 const palms={},BEND=[.95,1.35,.95];
 for(const side of ['Left','Right']){
  const s=side==='Left'?-1:1,w=rest[side+'Hand'].p,f=to(side+'Hand',side+'HandMiddle1'),a=rest[side+'HandIndex1'].p.clone().sub(w),b=rest[side+'HandPinky1'].p.clone().sub(w);
  const palm=a.cross(b).multiplyScalar(s);palm.addScaledVector(f,-palm.dot(f)/f.lengthSq()).normalize();const p=palms[side]={f:f.clone().normalize(),palm};p.axes=['Index','Middle','Ring','Pinky'].map(n=>(B[side+'Hand'+n+'2']?to(side+'Hand'+n+'1',side+'Hand'+n+'2'):f.clone()).cross(palm).normalize()); // each finger folds in its own line
  p.over=to(side+'HandIndex1',side+'HandPinky1');p.over.addScaledVector(p.f,-p.over.dot(p.f)).normalize(); // towards the little finger
  p.inward=Math.sign(p.over.clone().cross(p.f).dot(palm));p.fan=-Math.sign(palm.clone().cross(p.f).dot(p.over));
  if(B[side+'HandThumb2'])p.across=to(side+'HandThumb1',side+'HandThumb2').normalize().cross(palm.clone().multiplyScalar(.6).addScaledVector(p.over,.75).addScaledVector(p.f,.2)).normalize();
 }
 const FINGERS=['Index','Middle','Ring','Pinky'];
 const SPREAD=[.17,.03,-.09,-.20],turnA=new T.Quaternion(),turnB=new T.Quaternion();
 /**
  * `curl` 0 straight .. 1 fist, of all fingers or [thumb,index,middle,ring,pinky], each a number or [knuckle,middle,tip].
  * `spread` 1 wide apart, 0 as at rest, -1 pressed together. `thumb` 0 beside the hand .. 1 across the palm.
  */
 function hand(side,q,curl,spread=0,thumb=0){
  const {f,palm,axes,fan}=palms[side],of=i=>Array.isArray(curl)?curl[i]:curl;
  set(side+'Hand',q.clone().multiply(rest[side+'Hand'].q));
  FINGERS.forEach((name,i)=>{
   const c=of(i+1),each=Array.isArray(c),fold=each?(c[0]+c[1]+c[2])/3:c;let sum=0;
   turnB.setFromAxisAngle(palm,fan*SPREAD[i]*spread*(1-.8*clamp(fold)));
   for(let k=1;k<=3;k++){sum+=(each?c[k-1]:c)*BEND[k-1]+.10;const id=side+'Hand'+name+k;if(B[id])by(id,turnA.setFromAxisAngle(axes[i],sum).premultiply(turnB).premultiply(q))}
  });
  const t1=side+'HandThumb1';if(!B[t1])return;
  // The thumb comes round across the palm.
  const c=of(0),each=Array.isArray(c),{across,inward}=palms[side];let sum=0;turnB.setFromAxisAngle(f,inward*.8*thumb);
  for(let k=1;k<=3;k++){sum+=(each?c[k-1]:c)*(k===1?.40:.78);const id=side+'HandThumb'+k;if(B[id])by(id,turnA.setFromAxisAngle(across,sum).premultiply(turnB).premultiply(q))}
 }
 const facing=(side,f,palm)=>between(palms[side].f,palms[side].palm,new T.Vector3(...f),new T.Vector3(...palm));
 /** On the way from one pose to another the wrist turns with the forearm as a real one does, never round the back. [from,to,0..1] */
 function handBetween(side,[a,b,k],fore,axis){
  const [A,B]=[a,b].map(h=>{
   const arm=limbs[side+'Arm'],s=solve(arm,new T.Vector3(...h.at),new T.Vector3(...h.pole)),his=between(arm.d2,arm.n,s.v,s.n); // measured where the arm is in that pose
   const r=fore.clone().multiply(his.clone().invert()).multiply(facing(side,h.f,h.palm)).multiply(fore.clone().invert()),l=new T.Vector3(r.x,r.y,r.z).dot(axis);let angle=2*Math.atan2(l,r.w);angle-=2*Math.PI*Math.round(angle/(2*Math.PI));
   return {angle,bend:r.multiply(new T.Quaternion().setFromAxisAngle(axis,-angle))};
  });
  return A.bend.slerp(B.bend,k).multiply(new T.Quaternion().setFromAxisAngle(axis,mix(A.angle,B.angle,k))).multiply(fore);
 }
 const missed={};
 const WRIST=2.05,BENT=[.44,.76],WOUND=[.22,.6],unturned=new T.Quaternion();
 /** The way from one turn to another, its bend and its twist about the spine apart from each other: (bend 0..1, twist 0..1) => turn. */
 function split(from,to){
  const r=from.clone().invert().multiply(to);if(r.w<0)r.set(-r.x,-r.y,-r.z,-r.w);
  const l=Math.hypot(r.y,r.w)||1,twist=new T.Quaternion(0,r.y/l,0,r.w/l),swing=r.multiply(twist.clone().invert());
  return (bend,wound)=>from.clone().multiply(unturned.clone().slerp(swing,bend)).multiply(unturned.clone().slerp(twist,wound));
 }
 /**
  * A hand given in the metres of his own body becomes one in the room. at:[out,up,ahead] from the middle between the shoulders (`on` 'chest'), the
  * hips, the eyes ('head'), or in lengths of his arm from the shoulder joint, upright however he leans ('arm'). `out` is away from the body for both hands,
  * also in f, palm and pole. The metres are those of a man whose hips are 1 m high. `pole` is where the elbow points from the shoulder.
  */
 function resolve(side,h,o){
  const s=side==='Left'?1:-1,chest=o.chest,joint=armOf[side].clone().applyQuaternion(chest).add(now.Spine2.p);
  if(!h.on)return {...h,joint:joint.toArray()};
  const turnOf={head:o.head||chest,hips:o.hips||chest}[h.on];
  let q=turnOf||chest,from,unit=size;
  if(h.on==='arm'){const x=X.clone().applyQuaternion(chest);q=turned(Math.atan2(-x.z,x.x));from=joint;unit=armLong}
  else if(h.on==='head')from=now.Head.p.clone().add(api.brow.clone().applyQuaternion(q));
  else if(h.on==='hips')from=now.Hips.p;
  else from=armOf.Left.clone().add(armOf.Right).multiplyScalar(.5).applyQuaternion(chest).add(now.Spine2.p);
  const way=a=>new T.Vector3(a[0]*s,a[1],a[2]).applyQuaternion(q),pole=h.pole||[.35,-.55,-.45];
  return {...h,on:null,at:way(h.at).multiplyScalar(unit).add(from).toArray(),pole:new T.Vector3(pole[0]*s,pole[1],pole[2]).applyQuaternion(h.on==='arm'?q:chest).add(joint).toArray(),
   f:h.f&&way(h.f).normalize().toArray(),palm:way(h.palm).normalize().toArray(),hang:0,joint:joint.toArray()};
 }
 /**
  * pose({chest,hips,head: turns, at: {x,y,z} of the hips, or eyes: {x,y,z} of the point between the eyes and `held` 0..1 how much it counts,
  *  feet:[left,right] of footwork(), floor(x,z), knees: how far they point outwards,
  *  left,right:{at,pole,f,palm,curl,spread,thumb,shrug,reach,hang}}, breath 0..1 lifts the shoulders. A hand may be given `on` his body, see resolve(), or
  *  as (side,o,resolve) => hand, asked for once the body stands. Without at.y he stands upright less `drop`): `hang` 1 goes up and down with the body, `at` the wrist, `f` where the fingers and `palm` where the palm look.
  */
 function pose(o){
  const {chest,hips=chest,head=chest}=o,spine=['Spine','Spine1','Spine2'].filter(n=>B[n]);
  // The back bends most in the loins and turns most between the shoulder blades.
  const curve=split(hips,chest),nape=split(chest,head);
  const torso=at=>{
   now.Hips={p:at.clone(),q:hips.clone().multiply(rest.Hips.q)};
   B.Hips.quaternion.copy(hipsUp?new T.Quaternion().setFromRotationMatrix(hipsUp).multiply(now.Hips.q):now.Hips.q);
   spine.forEach((n,i)=>by(n,i===spine.length-1?chest:curve(BENT[i],WOUND[i])));
   by('Neck',nape(.42,.5));by('Head',head);
  };
  // Without a height he stands on his legs, `drop` metres lower than upright.
  const under=o.at.y===undefined?o.feet.reduce((sum,f)=>sum+(o.floor?.(f.x,f.z)??0)/o.feet.length,0)+size*(1-(o.drop||0)):o.at.y;
  const at=new T.Vector3(o.at.x,under,o.at.z);torso(at);
  if(o.held>0){
   const eye=now.Head.p.clone().add(api.brow.clone().applyQuaternion(head));
   at.lerp(new T.Vector3(o.eyes.x,o.eyes.y,o.eyes.z).sub(eye).add(at),o.held);
  }
  // Nobody stands on longer legs than he has.
  const SOFT=.012,reach=legs*.990,easy=x=>x>SOFT?x:x>-SOFT?(x+SOFT)**2/(4*SOFT):0;let lower=0;
  const feet=o.feet.map((f,i)=>{
   const y=(o.floor?.(f.x,f.z)??0)+f.lift,sy=Math.sin(f.yaw),cy=Math.cos(f.yaw),goal=new T.Vector3();let r=f.roll||0;
   const top=rest[(i?'Right':'Left')+'UpLeg'].p.clone().sub(rest.Hips.p).applyQuaternion(hips).add(at);
   // It turns about the joint of the toes, so the heel comes up, or about the heel.
   const put=()=>{const c=Math.cos(r)-1,n=Math.sin(r),up=r>0?ball.up*c+ball.far*n:ankle*c-.05*n,on=r>0?ball.up*n-ball.far*c:ankle*n+.05*c;goal.set(f.x+sy*on,y+ankle+up,f.z+cy*on)};
   /** How much lower the hips must be for this leg. The knee gives way before the leg is straight, it does not snap. */
   const short=()=>{const across=Math.hypot(goal.x-top.x,goal.z-top.z);return easy(top.y-goal.y-Math.sqrt(Math.max(.01,reach*reach-across*across)))};
   put();let want=short();
   // A foot that is left behind lifts its heel instead of pulling the hips down.
   const behind=ease((sy*(top.x-f.x)+cy*(top.z-f.z)-.02)/.16);
   if(want>0&&behind>0&&r>=0){const most=Math.max(r,1.0*behind);for(let n=0;n<4&&want>.0005;n++){r=Math.min(most,r+want*behind/(ball.far+.06));put();want=short()}}
   // A foot in the air comes no farther than the leg is long. Only the one that lands takes the hips down.
   if(want>0&&f.lift>0){
    const x=goal.x-top.x,z=goal.z-top.z,across=Math.hypot(x,z),k=ease(f.lift/.05)*Math.max(0,1-Math.sqrt(Math.max(0,reach*reach-(top.y-goal.y)**2))/Math.max(.01,across));
    goal.x-=x*k;goal.z-=z*k;want=short();
   }
   lower=Math.max(lower,want);return {...f,y,goal,roll:r};
  });
  at.y-=api.lower=lower;torso(at);
  const local=hipsUp?at.clone().applyMatrix4(hipsUp):at;B.Hips.position.copy(local);
  feet.forEach((f,i)=>{
   const side=i?'Right':'Left',s=i?-1:1,q=turned(f.yaw,f.roll||0),up=place(side+'UpLeg'),{goal}=f;
   const out=f.yaw+s*(o.knees??.12),pole=up.clone().add(goal).multiplyScalar(.5).add(new T.Vector3(Math.sin(out),.45,Math.cos(out))); // up counts only when he squats low
   missed[side+'Leg']=limb(limbs[side+'Leg'],goal,pole).short;by(side+'Foot',q);
   if(B[side+'ToeBase'])by(side+'ToeBase',f.roll>0?turned(f.yaw,f.roll*.55*clamp(f.lift/.04)):q); // flat while they carry him
  });
  for(const side of ['Left','Right']){
   const given=o[side.toLowerCase()],h=typeof given==='function'?given(side,o,resolve):resolve(side,given,o),s=side==='Left'?1:-1;
   const goal=new T.Vector3(...h.at);goal.y-=lower*(h.hang||0);const l=limbs[side+'Arm'],pole=new T.Vector3(...h.pole);
   // The shoulder goes along with a high or a far hand by itself. shrug and reach add to it.
   const from=armOf[side].clone().applyQuaternion(chest).add(now.Spine2.p),way=goal.clone().sub(from),long=way.length()/armLong;way.normalize().applyQuaternion(chest.clone().invert());
   const up=.30*ease((way.y+.25)/1.2)*ease((long-.35)/.4),ahead=.24*Math.max(0,way.z)*ease((long-.55)/.5)-.16*Math.max(0,-way.z)*ease((long-.5)/.5),both=(a,b)=>a+b-Math.sign(a)*Math.max(0,a*b)/.5;
   by(side+'Shoulder',chest.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0,-s*both(ahead,h.reach||0),s*(both(up,h.shrug||0)+.035*(o.breath||0))))));
   const {short,v}=limb(l,goal,pole);missed[side+'Arm']=short;
   // Half of what the hand turns about the forearm is turned by the forearm itself.
   const fore=now[side+'ForeArm'].q.clone().multiply(rest[side+'ForeArm'].q.clone().invert()),axis=v.clone().normalize(),q=h.turns?.[0].f&&h.turns[1].f?handBetween(side,h.turns,fore,axis):facing(side,h.f||axis.toArray(),h.palm),twist=q.clone().multiply(fore.clone().invert());
   const along=new T.Vector3(twist.x,twist.y,twist.z).dot(axis);let angle=2*Math.atan2(along,twist.w);if(angle>Math.PI)angle-=2*Math.PI;if(angle<-Math.PI)angle+=2*Math.PI;api.twist[side]=[angle];
   const most=Math.abs(angle);if(most>2.2)angle*=1-ease((most-2.2)/(Math.PI-2.2)); // past what a wrist can do: no flip of the forearm
   const bent=new T.Quaternion().setFromAxisAngle(axis,angle*.5).multiply(fore);by(side+'ForeArm',bent);
   const off=bent.angleTo(q);if(off>WRIST)q.copy(bent.clone().slerp(q,WRIST/off)); // a hand is not turned farther than a wrist lets it
   hand(side,q,h.curl??.25,h.spread,h.thumb);h.q=q;
  }
 }
 const api={actor,rest,missed,size,twist:{},pose,
  /** From the head bone to the point between the eyes, in the rest pose. */
  brow:new T.Vector3(0,.085,.10),hipHeight:rest.Hips.p.y,
  /** A point of the hand: `f` metres along the fingers, `p` out of the palm, `up` towards the thumb. */
  grip(side,f=.085,p=.032,up=0){
   const h=now[side+'Hand'],q=h.q.clone().multiply(rest[side+'Hand'].q.clone().invert()),{f:F,palm}=palms[side];
   const thumb=F.clone().cross(palm).multiplyScalar(side==='Left'?-1:1);
   return h.p.clone().add(F.clone().multiplyScalar(f).addScaledVector(palm,p).addScaledVector(thumb,up).applyQuaternion(q));
  },
  joint:name=>now[name]?.p,
  /** Where the eyes are, and how far they must turn towards a place: [left, up] for look(). */
  eyes:()=>now.Head.p.clone().add(api.brow.clone().applyQuaternion(api.skull())),
  skull:()=>now.Head.q.clone().multiply(rest.Head.q.clone().invert()),
  /** How a hand is turned from its rest, for a thing it holds. */
  turn:side=>now[side+'Hand'].q.clone().multiply(rest[side+'Hand'].q.clone().invert()),
  /** The same for a flat thing that lies in the palm: its x runs to the thumb and its z out of the palm. */
  inPalm(side){const {f,palm}=palms[side],x=f.clone().cross(palm).multiplyScalar(side==='Left'?-1:1);return api.turn(side).multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,palm.clone().cross(x),palm)))},
  towards(at){const d=new T.Vector3(at.x,at.y,at.z).sub(api.eyes()).applyQuaternion(api.skull().invert());return [Math.atan2(d.x,d.z),Math.atan2(d.y,Math.hypot(d.x,d.z))]}};
 // The real place of the eyes: the balls hang on the head bone.
 const balls=B.Head.children.filter(o=>o.userData.turn);
 if(balls.length){api.brow.set(0,0,0);for(const e of balls)api.brow.addScaledVector(e.getWorldPosition(new T.Vector3()).applyMatrix4(inside).sub(rest.Head.p),1/balls.length)}
 return api;
}
