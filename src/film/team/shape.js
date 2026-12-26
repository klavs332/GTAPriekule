import {MathUtils} from 'three';
import {team} from './profiles.js';

// Sculpture in mm relative to the midpoint of the two eyes of the neutral actor.
// lift = vertical shortening at nose, lips and chin.
// outline = change of half-width at zygoma, cheek, jaw angle and front of chin.
// cheek = malar prominence, cheek pad, hollow, depth of chin.
// contour = arch width, hollow, jaw angle, chin corners, neck taper, under-chin lift.
// nose = bridge width, nostril width, bridge depth, tip depth, tip tilt, asymmetry.
// lips = width per side, upper and lower height, corner lift, projection, asymmetry.
// slant = outer canthus angle, in radians.
// brow = inner height, outer height, projection.
// skull = temple width, ear offset, forehead projection.
// detail = lid opening via blink in actors.js, eye width, chin dimple.
const s=MathUtils.smoothstep;
const bell=(a,r)=>Math.exp(-(a*a)/(r*r));

export function shape(index,p,row,selected,sculpt=team[index].shape){
 if(!['skin','mouth','lash'].includes(row.material))return;
 const {lift,outline,cheek,nose,lips,slant,brow,skull,detail,contour}=sculpt;
 const [archWidth,hollow,angleWidth,chin,neckTaper,tuck]=contour;
 const count=selected?.length??p.length/3;
 for(let j=0;j<count;j++){
  const i=3*(selected?selected[j]:j);
  const x=p[i]*1000,a=Math.abs(x),side=Math.sign(x),h=1754.57-p[i+1]*1000,z=p[i+2]*1000-126.28;
  if(h< -82||h>187||a>101||z< -130)continue;
  const skin=s(z,-13,15),spot=(u,v,w,r)=>bell(a-u,w)*bell(h-v,r);
  // Match the temples to the cheeks and taper the neck below the jaw.
  // Fade out at the hairline, ears, back of the head and shirt collar.
  const temple=s(a,48,76)*s(z,-76,-46)*bell(h+7,36);
  const ear=s(a,68,84)*s(z,-128,-99)*(1-s(z,-67,-41))*bell(h-11,34);
  const neck=s(a,23,61)*s(h,82,121)*(1-s(h,139,184))*s(z,-132,-82);
  p[i]+=.001*side*(skull[0]*temple+skull[1]*ear-neckTaper*neck);
  // Lift the soft tissue behind the chin, easing it back into the throat.
  // Keep this independent of the face mask, which ends below the chin.
  const under=s(h,106,131)*(1-s(h,137,171))*bell(z+13,32)*bell(a,48);
  p[i+1]+=.001*tuck*under*.88;
  p[i+2]-=.001*tuck*under*.78;
  const forehead=spot(0,-37,60,21)*s(z,-37,-5);
  const arch=spot(32,-16,28,10)*s(z,-24,0);
  p[i+1]+=.001*arch*MathUtils.lerp(brow[0],brow[1],s(a,15,51));
  p[i+2]+=.001*(brow[2]*arch+skull[2]*forehead);
  const front=s(z,-111,-43),mask=front*s(h,-14,-3)*(1-s(h-.24*Math.min(0,z),119,156));
  if(!mask)continue;
  // Preserve the eyeball centre and radius. Rotate the lid and lashes
  // together in their own plane, fading out before the brow and temple.
  const u=a-32.4,angle=slant*skin*(1-s(u*u+h*h,235,870));
  let dx=side*(u*(Math.cos(angle)-1)+h*Math.sin(angle));
  let dy=u*Math.sin(angle)-h*(Math.cos(angle)-1),dz=0;
  dx+=side*detail[1]*spot(46,.3,7,9)*skin;
  dz-=detail[2]*spot(0,104,4,8)*skin;
  // Compress the lower face in stages. The entire mouth moves as a unit,
  // including the teeth and tongue, before the lip contours are refined.
  const lower=lift[0]*s(h,10,40)+(lift[1]-lift[0])*s(h,43,69)+(lift[2]-lift[1])*s(h,82,123);
  dy+=lower;
  // Overlap the width transitions. Stopping at each landmark before
  // narrowing again carved a ledge below the cheek, especially in profile.
  const width=outline[0]*s(h,-11,42)+(outline[1]-outline[0])*s(h,15,79)+(outline[2]-outline[1])*s(h,47,105);
  dx+=side*MathUtils.lerp(width*s(a,23,76),outline[3]*s(a,7,50),s(h,83,124));
  // Carry the cheek pad around the side of the face. The prominence
  // slopes gently towards the ear and stays clear of the lower eyelid.
  const cheekSide=s(a,35,74)*s(z,-75,-20);
  const malar=bell(h-33+.18*(a-49),26)*s(h,7,27);
  const dip=bell(h-61+.18*(a-48),26);
  dx+=side*cheekSide*(archWidth*malar-hollow*dip);
  dy+=.3*cheek[0]*malar*spot(51,32,29,30)*s(z,-49,0);
  dz+=s(h,7,28)*s(z,-62,0)*(
    cheek[0]*malar*bell(a-47,27)+cheek[1]*spot(40,56,22,29)+
    cheek[2]*dip*bell(a-58,22)+cheek[3]*spot(0,109,29,20));
  // Follow the sloping lower border of the mandible from its angle
  // below the ear to the paired corners either side of the chin.
  const edge=h-111-.46*z;
  const ramus=s(a,30,70)*bell(z+39,40);
  const jaw=ramus*bell(edge+9,25);
  const cornerPad=spot(21,110,18,16)*s(z,-16,15)*s(a,0,18);
  dx+=side*(angleWidth*jaw+chin*cornerPad-1.6*ramus*bell(edge-22,17));
  dy-=.32*angleWidth*jaw+.6*chin*cornerPad;
  dz+=.76*chin*cornerPad-.68*spot(0,91,19,8)*skin;
  // Nasal bridge, wings and tip are separate, so the profile and front
  // view change together without distorting the inner eye corners.
  const bridge=spot(0,20,11,21),wing=spot(0,43,20,11),tip=spot(0,40,12,10)*s(z,22,40);
  dx+=skin*(side*(nose[0]*spot(10,22,6.5,16)+nose[1]*spot(16,43,8,10))*s(a,0,8)+nose[5]*wing);
  dz+=skin*nose[2]*bridge+nose[3]*tip;
  dy+=nose[4]*tip;

  const corner=spot(24,73,14,13)*s(a,0,21),lip=spot(0,73.4,19,10)*s(z,12,26);
  dx+=skin*side*lips[0]*corner;
  dy+=skin*corner*(lips[3]+side*lips[5]);
  dy+=lip*Math.tanh((73.4-h)/4.2)*(h<73.4?lips[1]:lips[2]);
  dz+=lip*lips[4]-.42*skin*corner*lips[3];
  p[i]+=dx*mask*.001;p[i+1]+=dy*mask*.001;p[i+2]+=dz*mask*.001;
 }
}
