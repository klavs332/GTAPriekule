// A hand and the object it holds share one frame. X goes along the fingers,
// Y points out of the palm. All coordinates are in the space of the scene.
import * as T from 'three';
import {clamp} from './puppet.js';

export function handFrame(h){
 const x=new T.Vector3(...h.f).normalize(),z=x.clone().cross(new T.Vector3(...h.palm)).normalize();
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,z.clone().cross(x),z));
}

/** Move the wrist target before solving the arm. Keep a chosen point of the grip on the prop. */
export function pin(h,point,along,out,weight=1){
 const wrist=new T.Vector3(-along,-out,0).applyQuaternion(handFrame(h)).add(point);
 h.at=weight===1?wrist.toArray():new T.Vector3(...h.at).lerp(wrist,weight).toArray();
}

/** Free flight between two timed contacts. Sample the release once, never the moving hand after release. */
export function flight(object,from,to,seconds,duration,rotation,axis,angle){
 const u=clamp(seconds/duration);
 object.position.lerpVectors(from,to,u);
 object.position.y+=4.905*duration*duration*u*(1-u);
 object.quaternion.setFromAxisAngle(axis,angle*u).multiply(rotation);
}
