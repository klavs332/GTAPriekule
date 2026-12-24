import '../src/night.js';
// Legacy interior trim can sample the same environment as the exterior.
import {directionUV,probe} from '../src/car-finish.js';
export const radiance=probe;
export const skyShader=`
 uniform sampler2D clouds;
 ${directionUV}
 vec3 outdoors(vec3 r){
  return 1.-exp(-radianceAt(clouds,directionUV(r),1.));
 }
`;
