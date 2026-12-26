import {Vector3} from 'three';
import {clamp,drift,during,mix,rise} from '../puppet.js';

// Keep the lids together for at least one frame at 24 fps. Opening takes
// longer than closing, including when a scene is played frame by frame.
export const blinkAt=(time,at)=>during(time-at,-.091,-.016,.031,.196);

export function breathing(t,index){
 const cycle=t*(1.46+.045*(index%4))+.34*drift(t*.4);
 return Math.sin(cycle-.17*Math.cos(cycle));
}

// Release the lips before raising the corners. The smile shape already
// lifts the cheeks, so add only a little lower-lid tension.
export function expression(face,t,smile,blink){
 const relax=1-rise(smile,0,.62),cheeks=rise(smile,.28,1);
 return {...face,
  round:(face.round||0)*relax,press:(face.press||0)*relax,
  smile:mix(face.smile||0,.59,rise(smile,.04,.97)),
  squint:(face.squint||0)+.078*cheeks,
  browUp:(face.browUp||0)+.034*cheeks+.015*(1+drift(t,3)),blink
 };
}

// Each pose is a function of time, including when the viewer freezes
// the clock for reduced motion. All directions here are in radians.
export function motion(index,actor,shirt,angle,{face,turn,lean,pitch},hands){
 const {Head:head,Spine2:chest}=actor.bones,rest=chest.position.clone();
 const centre=new Vector3(),ray=new Vector3();
 const eyes=head.children.filter(o=>o.userData.turn);
 for(const eye of eyes)centre.addScaledVector(eye.position,1/eyes.length);
 return function animate(time,yaw=0,tilt=0,smile=0,camera){
  const t=time+index*.8,phase=(time+index*1.14)%17.4;
  const shut=at=>blinkAt(phase,at);
  const blink=Math.max(shut(2.16),shut(6.52),shut(6.91),shut(10.47),shut(15.09));
  // The rib cage lifts on a short inhale, settles over a longer exhale.
  // Widen the shirt around the waist joint so its hem stays on the belt.
  const breath=breathing(t,index);
  const sway=.013*drift(t*.39,1),shift=.018*drift(t*.48,2);
  chest.position.y=rest.y+.0026*breath;
  chest.position.z=rest.z+.0017*breath;
  shirt.scale.y=shirt.scale.x*(1+.006*breath);
  shirt.scale.z=shirt.scale.x*(1+.015*breath);

  // The eyes lead a brief look aside, followed by the head and then a
  // return to the lens. Avoid a change of direction at the cycle seam.
  const side=index%2?1:-1;
  const glance=side*(.092*during(phase,6.41,6.54,7.17,7.31)-.065*during(phase,14.7,14.81,15.2,15.36));
  const followHead=side*(.057*during(phase,6.48,6.96,7.21,7.78)-.035*during(phase,14.79,15.09,15.28,15.79));
  // Keep the far pupil clear of the inner corner in the starting pose.
  const facing=turn*.64;
  const twist=(facing-angle+followHead)*.76+.031*drift(t)+.009*breath;
  const nod=pitch+.014*drift(t*.8,2)-.009*breath;
  actor.pose({
   Spine:[-.005*breath,shift,sway],
   Neck:[.004-.003*breath,twist*.31,lean*.24],
   Head:[nod+.011*smile,twist,lean*.83+.017*drift(t*.7,1)-sway*.56]
  },false);
  actor.group.rotation.y=angle-yaw;
  hands(t,smile);

  actor.face(expression(face,t,smile,blink));

  // Aim from between the eyes in head space, accounting for the actual
  // nod, lean, body proportions and the changing camera distance.
  if(camera)head.worldToLocal(ray.copy(camera)).sub(centre);
  else ray.set(2*Math.sin(yaw-facing),2*(tilt+nod),2*Math.cos(yaw-facing));
  const azimuth=Math.atan2(ray.x,ray.z),distance=Math.hypot(ray.x,ray.z);
  const follow=1-rise(Math.abs(azimuth),.68,1.52);
  // Short fixations near the lens. Looking past the side of the
  // head releases the gaze instead of rolling the eyes backwards.
  const fixation=.012*Math.tanh(9*drift(t*1.5,4));
  actor.look(follow*clamp(azimuth+glance,-.35,.35)+fixation,
   follow*clamp(Math.atan2(ray.y,distance),-.20,.18)+.014+.007*drift(t,5),
   mix(2.1,distance,follow));
 };
}
