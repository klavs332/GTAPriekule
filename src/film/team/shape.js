import {MathUtils} from 'three';

// Sculpture in mm relative to the midpoint of the two eyes of the neutral actor.
// The five in the back row from left to right, then the one in front.
// lift = vertical shortening at nose, lips and chin.
// outline = change of half-width at zygoma, cheek, jaw angle and front of chin.
// cheek = malar prominence, cheek pad, hollow, depth of chin.
// nose = bridge width, nostril width, bridge depth, tip depth, tip tilt, asymmetry.
// lips = width per side, upper and lower height, corner lift, projection, asymmetry.
// slant = outer canthus angle, in radians.
const faces=[
 // White polo. High cheekbones, lean cheeks, straight bridge, defined jaw and chin.
 {lift:[0,1,1.5],outline:[-3,-6,-8,-6.5],cheek:[1.7,-.6,-1.2,5],
  nose:[-1.5,-.4,1.4,1.8,-1.4,.65],lips:[.3,-1.3,-1.4,-.3,.4,-.5],slant:.018},
 // Black jacket. Tapered lower face, small neat nose and the beginning of a smile.
 {lift:[1.3,3,7],outline:[-5,-8,-12,-8],cheek:[1.6,.4,-.9,3.8],
  nose:[-1.7,-1.9,-.6,-1.8,.3,-.7],lips:[-.4,-1.7,-1.7,.65,-.25,.25],slant:.026},
 // Dark curls. Broad low cheek pads, short rounded nose, fuller lower lip and chin.
 {lift:[2.8,4,8],outline:[1,-1,-4,-1.8],cheek:[.9,1.9,.8,3.2],
  nose:[.1,.8,-1.4,-2.3,.4,.25],lips:[.9,.2,.4,-.2,.9,-.35],slant:-.047},
 // Checked shirt. Elongated narrow cheeks, slender nose and a small pointed chin.
 {lift:[.6,.3,3.5],outline:[-5,-10,-14,-9],cheek:[1.3,-.2,-1.5,4.2],
  nose:[-2.2,-2.1,.3,.2,-.25,-.6],lips:[-2.2,.15,1,-.15,1.4,.28],slant:-.03},
 // Pale blue shirt. Fairly square jaw, prominent chin, shorter straight nose.
 {lift:[2,2.1,4],outline:[-2.8,-4.5,-2.3,-4.8],cheek:[2.1,.9,.4,5.5],
  nose:[-1.5,-1.5,.7,-.5,.2,.7],lips:[.1,-.35,.8,-.4,1.5,-.4],slant:.05},
 // Navy polo. Cheeks push up beside the smile, broad mouth and a short chin.
 {lift:[1.6,2.9,8],outline:[-4,-6,-10,-6.8],cheek:[1.9,1.4,-.4,2.5],
  nose:[-1,-1.2,-.7,-1.6,.3,-.6],lips:[.8,-1.2,-.7,1.1,.25,.35],slant:.012}
];
const s=MathUtils.smoothstep;
const bell=(a,r)=>Math.exp(-(a*a)/(r*r));

export function shape(index,p,row){
 if(!['skin','mouth','lash'].includes(row.material))return;
 const {lift,outline,cheek,nose,lips,slant}=faces[index];
 for(let i=0;i<p.length;i+=3){
  const x=p[i]*1000,a=Math.abs(x),side=Math.sign(x),h=1754.57-p[i+1]*1000,z=p[i+2]*1000-126.28;
  if(h< -14||h>146||a>94||z< -96)continue;
  const front=s(z,-93,-48),mask=front*s(h,-14,-3)*(1-s(h-.24*Math.min(0,z),126,146));
  if(!mask)continue;
  const skin=s(z,-13,15),spot=(u,v,w,r)=>bell(a-u,w)*bell(h-v,r);
  // Preserve the eyeball centre and radius. Rotate the lid and lashes
  // together in their own plane, fading out before the brow and temple.
  const u=a-32.4,angle=slant*skin*(1-s(u*u+h*h,235,870));
  let dx=side*(u*(Math.cos(angle)-1)+h*Math.sin(angle));
  let dy=u*Math.sin(angle)-h*(Math.cos(angle)-1),dz=0;
  // Compress the lower face in stages. The entire mouth moves as a unit,
  // including the teeth and tongue, before the lip contours are refined.
  const lower=lift[0]*s(h,10,40)+(lift[1]-lift[0])*s(h,43,69)+(lift[2]-lift[1])*s(h,82,123);
  dy+=lower;
  const width=outline[0]*s(h,-5,32)+(outline[1]-outline[0])*s(h,32,63)+(outline[2]-outline[1])*s(h,63,92);
  dx+=side*MathUtils.lerp(width*s(a,28,69),outline[3]*s(a,7,43),s(h,93,119));
  // Shallow hollows below the cheekbones, then the mass of the jaw.
  dz+=s(h,13,28)*s(z,-45,0)*(
    cheek[0]*spot(50,34,23,20)+cheek[1]*spot(40,58,18,24)+
    cheek[2]*spot(58,68,17,20)+cheek[3]*spot(0,110,27,17));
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
