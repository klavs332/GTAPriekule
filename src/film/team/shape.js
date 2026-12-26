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

export function shape(index,p,row,selected){
 if(!['skin','mouth','lash'].includes(row.material))return;
 const {lift,outline,cheek,nose,lips,slant,brow,skull,detail,contour}=team[index].shape;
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
  const front=s(z,-93,-48),mask=front*s(h,-14,-3)*(1-s(h-.24*Math.min(0,z),126,146));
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
  const width=outline[0]*s(h,-5,32)+(outline[1]-outline[0])*s(h,32,63)+(outline[2]-outline[1])*s(h,63,92);
  dx+=side*MathUtils.lerp(width*s(a,28,69),outline[3]*s(a,7,43),s(h,93,119));
  // The cheekbone runs outwards and up, from the cheek pad towards
  // the ear. Dip into the hollow under it before the chewing muscle.
  const cheekSide=s(a,39,73)*s(z,-60,-22);
  const malar=bell(h-31+.17*(a-49),18)*s(h,9,23);
  const dip=bell(h-58+.24*(a-48),21);
  dx+=side*cheekSide*(archWidth*malar-.86*hollow*dip);
  dy+=.5*cheek[0]*malar*spot(54,31,25,24)*s(z,-37,1);
  dz+=s(h,13,28)*s(z,-45,0)*(
    cheek[0]*malar*bell(a-49,23)+cheek[1]*spot(38,57,17,23)+
    cheek[2]*dip*bell(a-58,17)+cheek[3]*spot(0,109,27,17));
  // Follow the sloping lower border of the mandible from its angle
  // below the ear to the paired corners either side of the chin.
  const edge=h-111-.46*z;
  const ramus=s(a,33,67)*bell(z+39,34);
  const jaw=ramus*bell(edge+4,18);
  const cornerPad=spot(21,111,15,13)*s(z,-11,15)*s(a,0,15);
  dx+=side*(angleWidth*jaw+chin*cornerPad-2.7*ramus*bell(edge-21,13));
  dy-=.4*angleWidth*jaw+.72*chin*cornerPad;
  dz+=.9*chin*cornerPad-.92*spot(0,91,19,6)*skin;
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
