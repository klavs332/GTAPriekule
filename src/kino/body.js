// One figure of a scene: recorded movement (clips.js) and hands and feet that must be exactly somewhere (puppet.js), one flowing into the other.
import * as T from 'three';
import {puppet} from '../film/puppet.js';
const PLAIN=.8952; // height of the hips of the man who was recorded
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const Q=()=>new T.Quaternion(),V=(x,y,z)=>new T.Vector3(x,y,z),UP=V(0,1,0);
export function body(actor){
 const rig=puppet(actor),{bones:B}=actor,names=Object.keys(B).filter(n=>!/Eye$/.test(n)),size=B.Hips.userData.at.y/PLAIN,parent={},a={},b={},now={};
 for(const n of names)parent[n]=B[n].parent.isBone?B[n].parent.name:null;
 const palms={};
 for(const s of ['Left','Right']){const w=rig.rest[s+'Hand'].p,to=n=>rig.rest[s+'Hand'+n+'1'].p.clone().sub(w),f=to('Middle').normalize(),p=to('Index').cross(to('Pinky')).multiplyScalar(s==='Left'?-1:1);p.addScaledVector(f,-p.dot(f)).normalize();palms[s]={f,p}}
 /** Where every bone is, in the metres of the scene. */
 function measure(){for(const n of names){const o=now[n]??={p:V(0,0,0),q:Q()},up=now[parent[n]];if(up){o.p.copy(B[n].position).applyQuaternion(up.q).add(up.p);o.q.copy(up.q).multiply(B[n].quaternion)}else{o.p.copy(B[n].position);o.q.copy(B[n].quaternion)}}}
 const api={actor,rig,now,size,measure,
  /**
   * Lays recorded movement over what the bones do now. `list` [[clip, second, share]], `k` 0..1 how much of it is seen, `x,z,yaw` where he stands.
   * A walk takes its way from the place, not from the recording.
   */
  play(list,k,{x,z,yaw,y=0}){
   if(k<=0)return;let sum=0,hip=V(0,0,0);
   for(const [clip,t,share] of list){
    if(share<=0)continue;clip.at(t,b);sum+=share;const u=share/sum;
    for(const n of clip.bones)sum===share?(a[n]??=Q()).copy(b[n]):a[n].slerp(b[n],u);
    hip.lerp(V(b.at[0],b.at[1],clip.far?0:b.at[2]),u);
   }
   const turn=Q().setFromAxisAngle(UP,yaw);a.Hips.premultiply(turn);hip.multiplyScalar(size).applyQuaternion(turn).add(V(x,y,z));
   for(const n of names)B[n].quaternion.slerp(a[n],k);B.Hips.position.lerp(hip,k);
  },
  /** Turns head and neck to a place, `k` how much of the way, and not beyond what a neck can do. */
  face(at,k=1,yawMost=1.15,tilt=0){
   if(k<=0)return;measure();const chest=now.Spine2.q.clone().invert(),head=now.Head.q,d=at.clone().sub(api.eyes()).applyQuaternion(chest),is=V(0,0,1).applyQuaternion(head).applyQuaternion(chest);
   const yaw=clamp(wrap(Math.atan2(d.x,d.z)),-yawMost,yawMost)-Math.atan2(is.x,is.z),pitch=clamp(Math.atan2(d.y,Math.hypot(d.x,d.z)),-.6,.5)-Math.atan2(is.y,Math.hypot(is.x,is.z));
   const go=now.Spine2.q.clone().multiply(Q().setFromEuler(new T.Euler(-pitch*k,yaw*k,tilt*k,'YXZ'))).multiply(chest); // in the room
   const neck=Q().slerp(go,.42).multiply(now.Neck.q);B.Neck.quaternion.copy(now.Spine2.q.clone().invert().multiply(neck));B.Head.quaternion.copy(neck.clone().invert().multiply(go).multiply(head));measure();
  },
  /** Closes the fingers of a hand that holds something: [thumb, index, middle, ring, little] 0..1. */
  close(side,curl,k=1){
   if(k<=0)return;const {f,p}=palms[side],axis=f.clone().cross(p).normalize(),many=Array.isArray(curl)?curl:[curl,curl,curl,curl,curl],across=f.clone().cross(p.clone().multiplyScalar(.8).addScaledVector(f,.55)).normalize();
   ['Thumb','Index','Middle','Ring','Pinky'].forEach((n,i)=>{for(let j=1;j<=3;j++)B[side+'Hand'+n+j].quaternion.slerp(Q().setFromAxisAngle(i?axis:across,many[i]*(i?[.95,1.35,.95][j-1]:.45)),k)});
  },
  eyes:()=>now.Head.p.clone().add(rig.brow.clone().applyQuaternion(now.Head.q)),
  /** How far the eyes must turn towards a place: [left, up]. */
  towards(at){const d=at.clone().sub(api.eyes()).applyQuaternion(now.Head.q.clone().invert());return [Math.atan2(d.x,d.z),Math.atan2(d.y,Math.hypot(d.x,d.z))]},
  turn:side=>now[side+'Hand'].q.clone(),
  /** A point of the hand: metres along the fingers, out of the palm, towards the thumb. */
  grip(side,along=.085,out=.032,up=0){const {f,p}=palms[side],h=now[side+'Hand'],thumb=f.clone().cross(p).multiplyScalar(side==='Left'?-1:1);return h.p.clone().add(f.clone().multiplyScalar(along).addScaledVector(p,out).addScaledVector(thumb,up).applyQuaternion(h.q))}
 };
 return api;
}
