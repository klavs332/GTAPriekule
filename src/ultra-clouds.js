// The shadows of the summer clouds on the town for the ultra graphics: one to three hundred metres wide with
// a soft rim, slowly on the move. Sines instead of a texture, because the cars have no texture unit to spare.
import {winter} from './season.js';

export const DEEP=winter?.24:.56; // the share of the sun that the middle of a cloud takes away
/** GLSL: how much of the sun is lost at the place p. `high` is the direction to the sun, `gone` the metres the clouds have drifted,
 * less than 0 in the acted scenes: there every sky was chosen so that the sun is on the faces.
 * They follow the slope of the light, so that a wall and the street before it darken together. */
export const cloudShade=`
float cloudShade(vec3 p,vec3 high,float gone){
 if(gone<0.)return 0.;
 vec2 c=p.xz-p.y*high.xz/max(high.y,.3)-vec2(.86,.5)*gone;
 // Bent twice, or the clouds would stand in rows. A fifth of the town is in their shade.
 c+=vec2(sin(c.y*.0071+1.3),sin(c.x*.0059))*vec2(72.,78.)+vec2(sin(c.y*.021),sin(c.x*.0247+2.))*vec2(17.,15.);
 float cover=sin(c.x*.0118+.7)*sin(c.y*.0103+2.1)+.45*sin(c.x*.0043-c.y*.0057)+.17*sin(c.y*.031+c.x*.017);
 return ${DEEP}*smoothstep(.15,1.,cover);
}
`;
const {sin}=Math;
/** The same for the processor, 0 in the sun .. 1 under the middle of a cloud. */
export function cloudOver(x,y,z,high,at,gone){
 if(gone<0)return 0;
 const low=Math.max(high[at+1],.3);
 let a=x-y*high[at]/low-.86*gone,b=z-y*high[at+2]/low-.5*gone;
 [a,b]=[a+sin(b*.0071+1.3)*72+sin(b*.021)*17,b+sin(a*.0059)*78+sin(a*.0247+2.)*15];
 const cover=sin(a*.0118+.7)*sin(b*.0103+2.1)+.45*sin(a*.0043-b*.0057)+.17*sin(b*.031+a*.017),t=Math.min(1,Math.max(0,(cover-.15)/.85));
 return t*t*(3-2*t);
}
