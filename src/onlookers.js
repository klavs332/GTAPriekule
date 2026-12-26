// People who stand and watch: behind the net of the Līgo track and behind the walls of a drift contest.
// Near by they have faces and hands, further away they are plain shapes. Nobody moves, so many of them cost little.
import * as T from 'three';
import {kit} from './instances.js';
import {personShape} from './life-models.js';

const TAU=Math.PI*2;
/** Both arms: how far lifted, bent and spread. */
export const POSES=[[[.06,.12],[.06,.10]],[[.55,1.75,-.28],[.50,1.70,-.30]],[[.1,.15],[1.05,1.55,-.05]],[[.42,1.95,-.12],[.42,1.9,-.12]],[[2.65,.35,.18],[.08,.12]],[[.62,1.35,-.35],[.66,1.4,-.32]],[[.08,.2],[.75,1.9,-.1]],[[2.5,.5,.1],[2.55,.45,.12]]];
export const COLOURS=[0xb93321,0x27323a,0xd5d1ba,0x475782,0x638445,0xc0ad40,0x607590,0x3a3f44];
/** A person who stands: shape of the town's walkers with the arms bent, and another colour for the jacket. */
export function standing(kind,seed,[lift,bend,spread=.1],[lift2,bend2,spread2=.1],top){
 const g=personShape({kind,seed,spectator:true}),{position:p,skinIndex:s,skinWeight:w,color:c}=g.attributes,v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),euler=new T.Euler(),X=new T.Vector3(1,0,0);
 const JACKETS=['#4a5866','#545c4e','#7e4a42','#2e3540','#6a6d70','#94835a','#4a5653'].map(q=>new T.Color(q)),mine=JACKETS[seed%7],paint=top&&new T.Color(top);
 const arm=(o,side,up,fold,wide)=>{ // the forearm first, then all of it from the shoulder
  if(o){v.set(side*.225,1.11,0);a.sub(v).applyAxisAngle(X,-fold).add(v)}
  v.set(side*.205,1.385,0);a.sub(v).applyEuler(euler.set(-up,0,side*wide)).add(v);
 };
 for(let i=0;i<p.count;i++){
  b.set(0,0,0);
  for(const k of [0,1,2,3]){
   const share=w.getComponent(i,k);if(!share)continue;const o=s.getComponent(i,k);a.fromBufferAttribute(p,i);
   if(o===7||o===8)arm(o===8,1,lift,bend,spread);if(o===9||o===10)arm(o===10,-1,lift2,bend2,spread2);
   b.addScaledVector(a,share);
  }
  p.setXYZ(i,b.x,b.y,b.z);
  // The jacket is every shade of its colour.
  if(paint){const s=c.getY(i)/mine.g;if(Math.abs(c.getX(i)-mine.r*s)+Math.abs(c.getZ(i)-mine.b*s)<.006&&s>.4&&s<1.4)c.setXYZ(i,paint.r*s,paint.g*s,paint.b*s)}
 }
 g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');g.computeVertexNormals();return g;
}
/** What a person looks like from far away. */
export function plainFigure(top,[left,right]){
 const k=kit(),skin=0xc99476;
 for(const s of [-1,1])k.add(new T.CylinderGeometry(.082,.052,.86,6),0x33383f,[s*.095,.47,0]).box(.09,.07,.24,0x1f1d1c,[s*.1,.035,.04]);
 k.add(new T.CylinderGeometry(.165,.172,.58,8).scale(1,1,.70),top,[0,1.15,0],[0,0,0],.85).add(new T.SphereGeometry(.115,7,5).scale(.8,1.15,.95),skin,[0,1.60,.01]).add(new T.SphereGeometry(.108,7,4,0,TAU,0,1.6),0x3b2f27,[0,1.64,-.012]);
 for(const [s,[lift,bend]] of [[1,left],[-1,right]]){
  const a=new T.Vector3(0,-.275,0).applyAxisAngle(new T.Vector3(1,0,0),-lift),b=new T.Vector3(0,-.28,0).applyAxisAngle(new T.Vector3(1,0,0),-lift-bend),p=[s*.205,1.385,0],q=[s*.225,1.385+a.y,a.z];
  k.rod(.055,p,q,top,6).rod(.045,q,[s*.19,q[1]+b.y,q[2]+b.z],top,6).add(new T.SphereGeometry(.045,5,4),skin,[s*.185,q[1]+b.y*1.13,q[2]+b.z*1.13]);
 }
 return k.done();
}
let near,far;
/** The plain shapes alone, for everything far away and for phones. */
export const plainOnlookers=()=>far??=COLOURS.map((c,i)=>plainFigure(c,POSES[i]));
/** Eight kinds of them, {near,far}. Made once for all places. */
export const onlookers=()=>(near??=COLOURS.map((c,i)=>standing(i%3===1?'coat':'jacket',i*5+2,...POSES[i],c)),near.map((g,i)=>({near:g,far:plainOnlookers()[i]})));
