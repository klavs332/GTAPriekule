import {winter,december} from './season.js';
import {gloom} from './gloom.js';

// Display colours, after light and the highlight roll-off. This is also the last colour step
// on phones. A reflection stored in linear light only gets it when shown on the screen.
// Pass the weather in at the call site: three declares its colour functions before nightState.
export const weatherTones=`vec3(nightState[0].x,nightState[2].x,${december?'1.':gloom})`;
export const colourGrade=`
vec3 townGrade(vec3 inputColour,vec3 weather){
 vec3 original=clamp(inputColour,0.,1.),c=original;
 float dark=weather.x,rain=weather.z,gold=weather.y*(1.-.85*rain);
 const vec3 luma=vec3(.25,.65,.10);
 float y=dot(c,luma);
 float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b));
 float chroma=hi-lo;
 // Shape the brightness, not the three channels independently. Deep shade opens up
 // towards night. The two ends stay put, even in snow or against a headlamp.
 float middle=4.*y*(1.-y);
 float shade=1.-smoothstep(.10,.56,y),sun=smoothstep(.35,.87,y);
 float curve=(y-.42)*(.20-.07*rain-.14*dark)+(.014+.105*dark)*shade
             +.052*(1.-dark)*(1.-sun);
 float tone=middle*curve;
 // Foliage has a narrow yellow-green range. Keep a little skylight between the
 // leaves. Exclude the much stronger greens of luminous signs and underglow.
 float leaf=smoothstep(.018,.15,min(c.g-c.b,2.*(c.g-.89*c.r)))
           *(1.-smoothstep(.24,.42,c.g-max(c.r,c.b)));
 #ifdef TREE_CANOPY
 // Leaves already reflect skylight in trees.js. Keep their sunlit greens
 // through the grade, fading back to the cool cast at night and in rain.
 float canopy=leaf*(1.-dark)*(1.-.7*rain);
 leaf-=canopy;
 #endif
 // Boost muted colours most. Ease off near black, white and already vivid
 // colours so the sky, paint and lamps keep their gradients.
 float vivid=(.82-.21*rain-.26*dark)*smoothstep(.005,.10,chroma)
             *(1.-smoothstep(.22,.62,chroma));
 ${winter?`// Do not turn snow lit by the sky into saturated blue paint.
 vivid*=1.-.86*smoothstep(.03,.13,c.b-c.r)*smoothstep(.25,.55,y);`:''}
 float room=min(lo,1.-hi);
 c+=(c-y)*vivid*smoothstep(0.,.04+.45*chroma,room);
 c.b+=leaf*.012*middle;
 #ifdef TREE_CANOPY
 c+=vec3(.024,.031,.0)*canopy*middle;
 #endif
 // Cool sky in the shade and warm light on the sunny side. Protect saturated
 // paint and brake lights. Overcast days have almost no warm key light.
 float clear=(1.-rain)*(1.-dark);
 vec3 cool=vec3(-.022,.003,.035)*shade+rain*vec3(-.016,.002,.014);
 vec3 warm=vec3(.034,.009,-.028)*(sun*clear*${winter?'.78':'1.'}+gold*(.2+1.4*sun));
 ${winter?`// Let blue skylight reach the middle greys of shaded snow. Keep texture in bright banks.
 cool+=vec3(-.012,-.005,.014)*clear*(1.-smoothstep(.46,.79,y));
 tone-=middle*(.026+.024*(1.-sun))*clear;`:''}
 c+=tone+middle*(cool+warm)*(1.-smoothstep(.26,.65,chroma));
 // Retain a fifth of the original detail even when light and colour together
 // would push a channel all the way to black or white.
 return clamp(c,.2*original,.2*original+.8);
}
`;
