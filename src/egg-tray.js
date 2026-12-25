import * as T from 'three';
import {EGGS} from './eggs.js';
import {level} from './device.js';
// A cardboard tray of thirty eggs, two draw calls. A broken egg stays in its cup as a flat yolk.
const ACROSS=6,ALONG=EGGS/ACROSS,CUP=.049;
let shared=null;
function parts(){
 if(shared)return shared;
 const n=level==='light'?1:2,card=new T.PlaneGeometry(ACROSS*CUP+.02,ALONG*CUP+.02,ACROSS*2*n,ALONG*2*n).rotateX(-Math.PI/2),p=card.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)/CUP,z=p.getZ(i)/CUP,rim=Math.abs(x)>ACROSS/2+.1||Math.abs(z)>ALONG/2+.1;
  p.setY(i,rim?.004:.022-.02*Math.abs(Math.cos(Math.PI*(x-.5*(ACROSS%2)-.5))*Math.cos(Math.PI*(z-.5*(ALONG%2)-.5))));
 }
 card.computeVertexNormals();
 const egg=new T.SphereGeometry(.0205,level==='light'?7:10,level==='light'?5:7),q=egg.attributes.position;
 for(let i=0;i<q.count;i++){const y=q.getY(i)/.0205,k=1-.13*y;q.setXYZ(i,q.getX(i)*k,y*.0275,q.getZ(i)*k)}
 egg.computeVertexNormals();
 const dry=o=>{const m=new T.MeshLambertMaterial(o);m.defines={NO_SNOW:1};return m};
 return shared={card,egg,grey:dry({color:0x8f8a82,side:T.DoubleSide}),shell:dry({color:0xffffff})};
}
/** `show(n)` leaves `n` of them whole. The order in which they go is always the same. */
export function eggTray(){
 const {card,egg,grey,shell}=parts(),group=new T.Group(),eggs=new T.InstancedMesh(egg,shell,EGGS),m=new T.Matrix4(),c=new T.Color(),turn=new T.Quaternion(),at=new T.Vector3(),size=new T.Vector3();
 const base=new T.Mesh(card,grey);base.userData.moves=eggs.userData.moves=true;eggs.frustumCulled=false;base.renderOrder=eggs.renderOrder=3;group.add(base,eggs);
 let shown=-1;
 function show(n){
  if(n===shown)return;shown=n;
  for(let i=0;i<EGGS;i++){
   const turnOf=i*11%EGGS,whole=turnOf<n,x=(i%ACROSS-(ACROSS-1)/2)*CUP,z=(Math.floor(i/ACROSS)-(ALONG-1)/2)*CUP;
   at.set(x,whole?.031:.017,z);size.set(whole?1:1.12,whole?1:.17,whole?1:1.12);
   eggs.setMatrixAt(i,m.compose(at,turn,size));
   eggs.setColorAt(i,whole?c.setHSL(.065+i%4*.006,.42,.60+i*7%5*.03):c.setHex(0xf0a21a));
  }
  eggs.instanceMatrix.needsUpdate=true;eggs.instanceColor.needsUpdate=true;
 }
 show(EGGS);
 return {group,show};
}
/** The one on the passenger seat of the player's car. */
export function seatTray(){
 let tray=null,home=null;
 function off(){if(home){home.remove(tray.group);home=null}}
 return {off,
  /** `load` is the tray of eggs.js or null, `auto` the car as makeCar gives it. */
  update(auto,load){
   if(!load)return off();
   tray??=eggTray();if(home!==auto.chassis){off();home=auto.chassis;home.add(tray.group)}
   const {x,y,z}=auto.cockpit;tray.show(load.left);
   // It slides a little the way the eggs are thrown.
   tray.group.position.set(-x+Math.max(-.03,Math.min(.03,-load.lean*.004)),y-.47,z-.47+Math.max(-.03,Math.min(.03,load.push*.004)));
   tray.group.rotation.set(-.12,0,Math.max(-.05,Math.min(.05,load.lean*.006)));
  }};
}
