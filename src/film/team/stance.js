import {puppet,turned} from '../puppet.js';
import {wardrobe} from './wardrobe.js';
import {fingers} from './fingers.js';

// Hands and feet are positioned in metres in the actor's rest frame.
// After solving for elbows and knees the shirt follows the belt line.
export function stance(index,actor,style=wardrobe[index]){
 const rig=puppet(actor);
 const [width,step,angle]=[
  [.165,.035,.22],[.143,-.052,.17],[.196,.024,-.075],
  [.152,.07,-.15],[.17,-.053,-.33],[.141,-.063,.25]
 ][index];
 const relaxed=(s,a=0)=>({hand:'free',at:[s*.252,1.005,.086+a],pole:[s*.44,1.12,-.55],palm:[-s,-.06,-.07],f:[-s*.12,-1,.18],curl:[.28,.22,.28,.31,.38],hang:1});
 // A tucked shirt has no side pockets. Reach down past the belt to the
 // trousers instead, before the sleeves are fitted around the posed arms.
 const {tucked}=wardrobe[style.top];
 const pocket=s=>({
  hand:'pocket',
  at:tucked?[s*.185,1.042,.116]:[s*.162,1.194,.116],
  pole:tucked?[s*.44,1.10,-.27]:[s*.49,1.08,-.28],
  f:tucked?[-s*.57,-.81,-.50]:[-s*.73,-.65,-.25],
  palm:[-s*.4,.04,-1],curl:.12,hang:1
 });
 // Roll the upper palm over the sleeve, with less curl on the outside
 // digits so the knuckles clear the opposite biceps.
 const folded=(s,top)=>({
  hand:'folded',at:[-s*.112,top?1.416:1.291,top?.234:.195],pole:[s*.38,.87,.42],
  palm:[-s*.1,top?-.23:.5,-.87],f:[-s,.14,top?-.38:-.51],
  curl:top?[.02,.045,.15,.17,.12]:.24,reach:.19,hang:1
 });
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
 if(left.hand==='folded'){
  // The thumb lies along the shoulder seam. Let the fingers settle
  // closer together than the open hand in the rest pose.
  const sign=left.at[1]>right.at[1]?1:-1,hand=sign>0?'LeftHand':'RightHand';
  actor.bones[hand+'Thumb1'].rotateX(-.42);
  for(const [name,spread] of [['Index',-.2],['Middle',-.04],['Ring',.06],['Pinky',.21]]){
   actor.bones[hand+name+'1'].rotateZ(sign*spread);
  }
 }
 actor.group.updateMatrixWorld(true);
 const l=fingers(actor.bones,'Left',left.hand),r=fingers(actor.bones,'Right',right.hand);
 return {lower:rig.lower,angle,feet,hands(t,smile){l(t,smile);r(t,smile)}};
}
