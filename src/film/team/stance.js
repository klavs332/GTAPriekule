import {puppet,turned} from '../puppet.js';

// Hands and feet are positioned in metres in the actor's rest frame.
// After solving for elbows and knees the shirt follows the belt line.
export function stance(index,actor){
 const rig=puppet(actor);
 const [width,step,angle]=[
  [.165,.035,.22],[.143,-.052,.17],[.196,.024,-.075],
  [.152,.07,-.15],[.17,-.053,-.33],[.141,-.063,.25]
 ][index];
 const relaxed=(s,a=0)=>({at:[s*.252,1.005,.086+a],pole:[s*.44,1.12,-.55],palm:[-s,-.06,-.07],f:[-s*.12,-1,.18],curl:[.28,.22,.28,.31,.38],hang:1});
 const pocket=s=>({at:[s*.162,1.194,.116],pole:[s*.49,1.08,-.28],palm:[-s*.4,.04,-1],f:[-s*.73,-.65,-.25],curl:.12,hang:1});
 const folded=(s,top)=>({at:[-s*.112,top?1.416:1.291,top?.218:.195],pole:[s*.38,.87,.42],palm:[-s*.1,top?-.65:.5,-.87],f:[-s,.14,-.51],curl:.24,reach:.19,hang:1});
 let left=relaxed(1,.052),right=relaxed(-1);
 switch(index){
  case 0:left=folded(1,true);right=folded(-1,false);break;
  case 1:right=pocket(-1);break;
  case 2:left=pocket(1);right=pocket(-1);break;
  case 3:left=pocket(1);right=relaxed(-1,.059);break;
  case 4:left=folded(1,false);right=folded(-1,true);break;
  case 5:left=relaxed(1,.018);right=relaxed(-1,-.05);break;
 }
 const feet=[1,-1].map(s=>({x:s*width,z:s*step,yaw:s*.19,lift:0}));
 rig.pose({chest:turned(0),at:{...rig.rest.Hips.p,x:0},feet,left,right,knees:.06});
 actor.group.updateMatrixWorld(true);
 return {lower:rig.lower,angle,feet};
}
