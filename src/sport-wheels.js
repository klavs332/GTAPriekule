import {stockCasting} from './imported.js';
import * as T from 'three';
import {detail} from './bodywork.js';

// Distances along the axle are positive towards the outside of the car.
export function sportsWheel(id,r){
 const sub=id==='gc8',vette=id==='c5',lip=vette?.267:sub?.245:.249;
 function* wheel(w,s,m){
  const low=detail.grid<1,n=low?20:64,rot=[0,0,Math.PI/2];
  const ring=(mat,profile,steps=n)=>w.add(new T.LatheGeometry(profile.map(([radius,x])=>new T.Vector2(radius,-s*x)),steps),mat,null,rot);
  const disc=(mat,radius,x,depth,steps=n,y=0,z=0)=>w.add(new T.CylinderGeometry(radius,radius,depth,steps),mat,[s*x,y,z],rot);
  const width=vette?.116:.102;
  w.add(new T.CylinderGeometry(r,r,width*1.52,n,1,true),m.tread,null,rot);
  const side=[[lip-.006,.91],[lip+.005,.98],[r-.029,1],[r-.011,.94],[r,.76]];
  for(const sign of [-1,1])ring(m.rubber,side.map(([y,x])=>[y,x*width*sign]));
  const casting=yield*stockCasting(id,low?1:0);
  casting.deleteAttribute('cavity');
  w.add(casting,m.alloy,null,[0,s<0?Math.PI:0,0]);
  disc(m.dark,lip-.012,-.056,.004);
  disc(m.steel,lip*.73,.041,.013);
  disc(m.barrel,.078,.052,.025,low?10:32);
  yield;
  if(!low){
   for(let i=0;i<32;i++){
    const a=2*Math.PI*i/32,d=lip*(i%2?.61:.66);
    disc(m.dark,.003,.048,.0015,5,d*Math.cos(a),d*Math.sin(a));
   }
  }
 }
 wheel.whole=r;return wheel;
}
