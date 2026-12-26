// Ultra graphics: what gathers where the kerb meets the road and the paving meets the lawn. Tufts of grass in the
// joints, small stones and a few dry leaves. Nothing here is an obstacle.
import * as T from 'three';
import {instances} from './instances.js';
import {december,winter} from './season.js';

let seed=5077;
const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
/** One shape from triangles [[x,y,z],[x,y,z],[x,y,z],colour,normal?]. */
function shape(list){
 const p=[],c=[],n=[],tint=new T.Color(),a=new T.Vector3(),b=new T.Vector3();
 for(const [A,B,C,color,shade=[1,1,1],up] of list){
  a.fromArray(B).sub(b.fromArray(A));b.fromArray(C).sub(new T.Vector3(...A));a.cross(b).normalize();const down=a.y<0;if(down)a.negate();
  tint.set(color);
  // Blades have a face on both sides, all the rest looks up.
  for(const turn of up?[[0,1,2],[0,2,1]]:down?[[0,2,1]]:[[0,1,2]])for(const i of turn){p.push(...[A,B,C][i]);n.push(...up||a.toArray());c.push(tint.r*shade[i],tint.g*shade[i],tint.b*shade[i])}
 }
 const g=new T.BufferGeometry();
 for(const [name,data] of [['position',p],['normal',n],['color',c]])g.setAttribute(name,new T.Float32BufferAttribute(data,3));
 return g;
}
/** Narrow bent blades that lie down to all sides. */
function tuft(blades,high,lean){
 const list=[],greens=december?[0x8d8252,0x9a8d60,0x77703f]:[0x6f8038,0x82904a,0x5d7032,0xa39c5c];
 for(let k=0;k<blades;k++){
  const a=random()*6.28,c=Math.cos(a),s=Math.sin(a),r=random()*.035,h=high*(.5+random()*.6),l=lean*(.4+random()),w=.0022+random()*.0016;
  const x=(random()-.5)*.09,z=(random()-.5)*.03,at=(d,y,side)=>[x+c*(r+d)-s*w*side,y,z+s*(r+d)+c*w*side],color=greens[k%greens.length],up=[c*.35,.87,s*.35];
  const foot=[.45,.45,.8],top=[.8,.8,1.12];
  list.push([at(0,-.01,-1),at(0,-.01,1),at(l*.35,h*.62,1),color,foot,up],[at(0,-.01,-1),at(l*.35,h*.62,1),at(l*.35,h*.62,-1),color,[.45,.8,.8],up],[at(l*.35,h*.62,-1),at(l*.35,h*.62,1),at(l,h*.9,0),color,top,up]);
 }
 return shape(list);
}
/** Dry leaves, curled up at the rim. */
function leaves(n){
 const list=[],tones=[0x85765a,0x7a694c,0x685a46,0x8c8262];
 for(let k=0;k<n;k++){
  const x=(random()-.5)*.42,z=(random()-.5)*.13,a=random()*6.28,c=Math.cos(a),s=Math.sin(a),L=.022+random()*.016,W=L*(.5+random()*.2),lift=.004+random()*.012;
  const at=(u,v,y)=>[x+c*u-s*v,.003+y,z+s*u+c*v],mid=[at(-L,0,lift*.5),at(-L*.2,0,0),at(L*.5,0,.001),at(L*1.15,0,lift)],color=tones[k%4];
  for(const side of [-1,1]){
   const rim=[at(-L*.45,W*.85*side,lift),at(L*.35,W*.7*side,lift*.8)],shade=side>0?[.8,1,1]:[.75,.85,.9];
   list.push([mid[0],rim[0],mid[1],color,shade],[mid[1],rim[0],rim[1],color,shade],[mid[1],rim[1],mid[2],color,shade],[mid[2],rim[1],mid[3],color,shade]);
  }
 }
 return shape(list);
}
/** Stones from the gravel shoulder, half in the sand. */
function pebbles(n){
 const list=[],tones=[0x9a9285,0x7d766c,0xaaa296,0x6d655c,0x9b8470];
 for(let k=0;k<n;k++){
  const x=(random()-.5)*.5,z=(random()-.5)*.13,r=.004+random()**2.5*.011,sides=5,a0=random()*6,top=[x+(random()-.5)*r,r*(.7+random()*.4),z+(random()-.5)*r];
  const ring=Array.from({length:sides},(_,i)=>{const a=a0+i/sides*6.283,q=r*(.8+random()*.45);return [x+Math.cos(a)*q,-.001,z+Math.sin(a)*q*.8]}),high=ring.map(([u,,v])=>[x+(u-x)*.72,r*(.45+random()*.25),z+(v-z)*.72]);
  for(let i=0;i<sides;i++){const j=(i+1)%sides,c=tones[k%5];list.push([ring[i],high[j],ring[j],c,[.6,1,.6]],[ring[i],high[i],high[j],c,[.6,1,1]],[high[i],top,high[j],c])}
 }
 return shape(list);
}

/** `rows` are the metres of all pavements: a at the kerb, b at the lawn, n towards the road, h the height, w the width. */
export function streetLitter(scene,rows,ground){
 if(winter)return ()=>{};
 const material=new T.MeshLambertMaterial({vertexColors:true}),kind=(name,near,reach)=>instances(scene,{name:'ietves '+name,near,reach,material});
 const grass=[kind('zāle 1',tuft(16,.085,.05),42),kind('zāle 2',tuft(9,.05,.055),30)],leaf=[kind('lapas 1',leaves(5),30),kind('lapas 2',leaves(2),30)],stone=kind('akmentiņi',pebbles(9),20);
 // They come in drifts: metres with much of it and long clean stretches.
 const drift=(x,z,k)=>.5+.28*Math.sin(x*.31+z*.23+k)+.22*Math.sin(x*.83-z*.71+k*2.3);
 for(const {a,b,n,h,w,road} of rows){
  const tx=-n[1],tz=n[0],yaw=Math.atan2(-tz,tx),put=(what,d,lift,turn=0,scale=1)=>{
   // d metres from the kerb over the paving, negative on the road.
   const m=random()-.5,x=a[0]-n[0]*d+tx*m,z=a[1]-n[1]*d+tz*m;
   what.put({x,z,y:ground(x,z)+lift,yaw:yaw+turn,scale});
  };
  const green=drift(...a,0),dry=drift(...a,4),whole=h>.09;
  if(whole&&random()<green*.75)put(grass[random()<.6?1:0],-.012,.002,0,.7+random()*.6);
  if(whole&&random()<green*.35)put(grass[1],.175,h-.004,0,.5+random()*.5);
  for(let k=0;k<2;k++)if(random()<.35+green*.6)put(grass[k],w+.015+random()*.05,h-.03,0,.8+random()*.8);
  if(!road)continue;
  if(random()<dry*.42)put(leaf[random()<.4?0:1],-.07-random()*.06,.004,random()<.5?0:Math.PI,.8+random()*.4);
  if(random()<dry*.10)put(leaf[1],.3+random()*(w-.5),h,random()*6,.8+random()*.4);
  if(random()<.55)put(stone,-.09-random()*.05,.003,random()<.5?0:Math.PI,.8+random()*.5);
 }
 const all=[...grass,...leaf,stone];
 return (x,z)=>{for(const k of all)k.update(x,z)};
}
