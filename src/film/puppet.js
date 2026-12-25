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
 const side=[1,-1].map(s=>{
  // He is off the ground for a good half of every stride.
  const mine=lands.filter((t,i)=>(i%2?-1:1)===s),up=(t,next)=>Math.min(.6,(next-t)*.54),spot=(t,next)=>{
   const [x,z,yaw,wide=.1,apart=0]=path(t+Math.min(.27,(next-t-up(t,next))/2)),S=Math.sin(yaw),C=Math.cos(yaw),w=wide*s,a=apart/2*s;return [x+C*w+S*a,z-S*w+C*a,yaw+s*.16];
  };
  return mine.map((t,i)=>({t,at:spot(t,mine[i+1]??t+9)}));
 });
 return (s,t)=>{
  const list=side[s<0?1:0];let i=list.length-1;while(i>0&&t<list[i].t)i--;
  const a=list[i].at,b=list[i+1],swing=b&&Math.min(.6,(b.t-list[i].t)*.54),k=b?(t-b.t+swing)/swing:0,was=list[i-1]?.at,came=was?clamp(Math.hypot(a[0]-was[0],a[1]-was[1])/.9):0;
  const next=b?clamp(Math.hypot(b.at[0]-a[0],b.at[1]-a[1])/.9):0;
  // The heel lands first, and before the foot leaves he stands on its ball.
  if(k<=0)return {x:a[0],z:a[1],yaw:a[2],lift:0,roll:-.34*came*(1-clamp((t-list[i].t)/.11))+.62*next*ease(1+k*swing/.22)};
  const e=ease(k),far=Math.hypot(b.at[0]-a[0],b.at[1]-a[1]),big=clamp(far/.9);let way=b.at[2]-a[2];way-=Math.round(way/(2*Math.PI))*2*Math.PI;
  // Heel first off the ground, then toes up before it lands.
  return {x:mix(a[0],b.at[0],e),z:mix(a[1],b.at[1],e),yaw:a[2]+way*e,lift:(.03+.08*big)*Math.sin(Math.PI*k)**.8,roll:big*(.62*(1-ease(k/.6))-.34*ease((k-.55)/.4))};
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
 /** The middle joint points to `pole`. Returns how many metres were missing. */
 function limb(l,goal,pole){
  const from=place(l.a),way=goal.clone().sub(from),want=way.length(),d=clamp(want,Math.abs(l.l1-l.l2)+.02,(l.l1+l.l2)*.997);
  way.normalize();
  const out=pole.clone().sub(from);out.addScaledVector(way,-out.dot(way));if(out.lengthSq()<1e-6)out.copy(Y);out.normalize();
  const along=(l.l1**2-l.l2**2+d*d)/(2*d),high=Math.sqrt(Math.max(0,l.l1**2-along**2));
  const joint=from.clone().addScaledVector(way,along).addScaledVector(out,high),end=from.clone().addScaledVector(way,d);
  const u=joint.clone().sub(from),v=end.sub(joint),n=way.clone().cross(out).negate(); // the same for a straight limb
  by(l.a,between(l.d1,l.n,u,n));by(l.b,between(l.d2,l.n,v,n));
  return {short:want-d,v,n};
 }
 const palms={};
 for(const side of ['Left','Right']){
  const s=side==='Left'?-1:1,w=rest[side+'Hand'].p,f=to(side+'Hand',side+'HandMiddle1'),a=rest[side+'HandIndex1'].p.clone().sub(w),b=rest[side+'HandPinky1'].p.clone().sub(w);
  const palm=a.cross(b).multiplyScalar(s);palm.addScaledVector(f,-palm.dot(f)/f.lengthSq()).normalize();palms[side]={f:f.clone().normalize(),palm};
 }
 const FINGERS=['Index','Middle','Ring','Pinky'];
 /** `curl` 0 straight .. 1 fist, of all fingers or [thumb,index,middle,ring,pinky]. */
 function hand(side,q,curl){
  const {f,palm}=palms[side],bend=Array.isArray(curl)?curl:[curl,curl,curl,curl,curl],axis=f.clone().cross(palm).normalize();
  set(side+'Hand',q.clone().multiply(rest[side+'Hand'].q));
  FINGERS.forEach((name,i)=>{for(let k=1;k<=3;k++){const id=side+'Hand'+name+k;if(!B[id])continue;
   const turn=new T.Quaternion().setFromAxisAngle(axis,bend[i+1]*[.95,1.35,.95][k-1]+[.95,1.35,.95].slice(0,k-1).reduce((a,b)=>a+b,0)*bend[i+1]+.10*k);
   by(id,q.clone().multiply(turn))}});
  const t1=side+'HandThumb1';if(!B[t1])return;
  // The thumb comes round across the palm.
  const d=to(t1,side+'HandThumb2').normalize(),across=d.clone().cross(palm.clone().multiplyScalar(.8).addScaledVector(f,.55)).normalize();
  for(let k=1;k<=3;k++){const id=side+'HandThumb'+k;if(B[id])by(id,q.clone().multiply(new T.Quaternion().setFromAxisAngle(across,bend[0]*(.55+.42*(k-1)))))}
 }
 const missed={};
 /**
  * pose({chest,hips,head: turns, at: {x,y,z} of the hips, or eyes: {x,y,z} of the point between the eyes and `held` 0..1 how much it counts,
  *  feet:[left,right] of footwork(), floor(x,z), knees: how far they point outwards,
  *  left,right:{at,pole,f,palm,curl,shrug,reach,hang}}): `hang` 1 goes up and down with the body, `at` the wrist, `f` where the fingers and `palm` where the palm look.
  */
 function pose(o){
  const {chest,hips=chest,head=chest}=o,mid=k=>hips.clone().slerp(chest,k),spine=['Spine','Spine1','Spine2'].filter(n=>B[n]);
  const torso=at=>{
   now.Hips={p:at.clone(),q:hips.clone().multiply(rest.Hips.q)};
   B.Hips.quaternion.copy(hipsUp?new T.Quaternion().setFromRotationMatrix(hipsUp).multiply(now.Hips.q):now.Hips.q);
   spine.forEach((n,i)=>by(n,mid((i+1)/spine.length)));
   by('Neck',chest.clone().slerp(head,.45));by('Head',head);
  };
  const at=new T.Vector3(o.at.x,o.at.y,o.at.z);torso(at);
  if(o.held>0){
   const eye=now.Head.p.clone().add(api.brow.clone().applyQuaternion(head));
   at.lerp(new T.Vector3(o.eyes.x,o.eyes.y,o.eyes.z).sub(eye).add(at),o.held);
  }
  // Nobody stands on longer legs than he has.
  const feet=o.feet.map(f=>{
   const y=(o.floor?.(f.x,f.z)??0)+f.lift,goal=new T.Vector3(f.x,y+ankle,f.z),r=f.roll||0;
   // It turns about the ball of the foot, so the heel comes up, or about the heel.
   const arm=r>0?.13:-.05;if(r)goal.add(new T.Vector3(0,arm*Math.sin(r),arm*(1-Math.cos(r))).applyQuaternion(turned(f.yaw)));
   return {...f,y,goal};
  });
  let lower=0;
  feet.forEach((f,i)=>{
   const top=rest[(i?'Right':'Left')+'UpLeg'].p.clone().sub(rest.Hips.p).applyQuaternion(hips).add(at),across=Math.hypot(f.goal.x-top.x,f.goal.z-top.z),reach=legs*.992;
   lower=Math.max(lower,top.y-(f.goal.y+Math.sqrt(Math.max(.01,reach*reach-across*across))));
  });
  at.y-=api.lower=lower;torso(at);
  const local=hipsUp?at.clone().applyMatrix4(hipsUp):at;B.Hips.position.copy(local);
  feet.forEach((f,i)=>{
   const side=i?'Right':'Left',s=i?-1:1,q=turned(f.yaw,f.roll||0),up=place(side+'UpLeg'),{goal}=f;
   const out=f.yaw+s*(o.knees??.12),pole=up.clone().add(goal).multiplyScalar(.5).add(new T.Vector3(Math.sin(out),0,Math.cos(out)));
   missed[side+'Leg']=limb(limbs[side+'Leg'],goal,pole).short;by(side+'Foot',q);
   if(B[side+'ToeBase'])by(side+'ToeBase',f.roll>0?turned(f.yaw,f.roll*.25):q);
  });
  for(const side of ['Left','Right']){
   const h=o[side.toLowerCase()],s=side==='Left'?1:-1,raise=h.shrug||0;
   // The shoulder goes along with a high or a far hand.
   by(side+'Shoulder',chest.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0,-s*(h.reach||0),s*raise))));
   const goal=new T.Vector3(...h.at);goal.y-=lower*(h.hang||0);const l=limbs[side+'Arm'],{short,v}=limb(l,goal,new T.Vector3(...h.pole));missed[side+'Arm']=short;
   const f=new T.Vector3(...(h.f||v.clone().normalize().toArray())),p=new T.Vector3(...h.palm),q=between(palms[side].f,palms[side].palm,f,p);
   // Half of what the hand turns about the forearm is turned by the forearm itself.
   const fore=now[side+'ForeArm'].q.clone().multiply(rest[side+'ForeArm'].q.clone().invert()),axis=v.clone().normalize(),twist=q.clone().multiply(fore.clone().invert());
   const along=new T.Vector3(twist.x,twist.y,twist.z).dot(axis);let angle=2*Math.atan2(along,twist.w);if(angle>Math.PI)angle-=2*Math.PI;if(angle<-Math.PI)angle+=2*Math.PI;api.twist[side]=[angle];
   by(side+'ForeArm',new T.Quaternion().setFromAxisAngle(axis,angle*.5).multiply(fore));
   hand(side,q,h.curl??.25);h.q=q;
  }
 }
 const api={actor,rest,missed,twist:{},pose,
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
  towards(at){const d=new T.Vector3(at.x,at.y,at.z).sub(api.eyes()).applyQuaternion(api.skull().invert());return [Math.atan2(d.x,d.z),Math.atan2(d.y,Math.hypot(d.x,d.z))]}};
 // The real place of the eyes: the balls hang on the head bone.
 const balls=B.Head.children.filter(o=>o.userData.turn);
 if(balls.length){api.brow.set(0,0,0);for(const e of balls)api.brow.addScaledVector(e.getWorldPosition(new T.Vector3()).applyMatrix4(inside).sub(rest.Head.p),1/balls.length)}
 return api;
}
