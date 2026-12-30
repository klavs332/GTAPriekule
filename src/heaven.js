// The sky and the air for computers: the colours of the whole sky for every hour, real summer clouds that
// drift and take their light from the hour, and a haze that ends in the very sky behind it.
// Phones use it only in HD. Other phone levels keep the panorama in light.js.
import * as T from 'three';
import picture from '../data/materials/makoni.jpg';
import {winter,december,showers,changeable} from './season.js';
import {calm,light,medium,ultra,plus,hd} from './device.js';
import {handOver} from './memory.js';
import {fine} from './fine.js';
import {SUN,gloom,nightDeclare,sky,veer} from './night.js';

export const rich=hd||!light&&!medium;
const NOON=38; // elevation of the brightest part of the summer panorama

// --- colours of the hour --------------------------------------------------
// Linear light, the way the screen should show it. From above: straight up, half way, the lowest sky away from
// the sun, the lowest sky below the sun, clouds in the light and in their own shade, the glow round the sun.
const names=['top','middle','away','toward','lit','shaded','glow'];
const look=(...rows)=>Object.fromEntries(names.map((n,i)=>[n,rows[i]]));
const rainHours=[ // a closed sky in summer, warmer than in December and with rain in the air
 [24,look([.270,.300,.330],[.350,.388,.422],[.423,.474,.515],[.440,.485,.520],[.470,.510,.540],[.270,.300,.330],[0,0,0])],
 [9,look([.205,.228,.262],[.265,.292,.325],[.330,.365,.402],[.370,.392,.415],[.355,.385,.420],[.205,.228,.262],[0,0,0])],
 [2.5,look([.105,.120,.155],[.140,.156,.192],[.185,.202,.238],[.245,.232,.238],[.185,.202,.238],[.105,.120,.152],[0,0,0])],
 [-1.5,look([.042,.050,.074],[.058,.067,.094],[.078,.088,.118],[.112,.100,.112],[.076,.084,.108],[.043,.050,.070],[0,0,0])],
 [-5.6,look([.0105,.0125,.0200],[.0155,.0180,.0280],[.022,.026,.040],[.027,.028,.040],[.020,.022,.032],[.0115,.0130,.0210],[0,0,0])]
],hours=december?[ // a low, closed layer of cloud from morning to evening
 [24,look([.235,.285,.365],[.295,.350,.425],[.355,.425,.500],[.385,.450,.520],[.365,.420,.490],[.240,.288,.360],[0,0,0])],
 [9,look([.180,.222,.300],[.230,.276,.350],[.290,.340,.410],[.345,.375,.415],[.290,.333,.400],[.182,.220,.286],[0,0,0])],
 [2.5,look([.098,.124,.186],[.130,.158,.222],[.172,.198,.262],[.262,.236,.252],[.172,.190,.245],[.100,.122,.174],[0,0,0])],
 [-1.5,look([.040,.052,.088],[.055,.068,.110],[.074,.088,.136],[.128,.106,.130],[.072,.082,.120],[.041,.050,.080],[0,0,0])],
 [-5.6,look([.0095,.0125,.0245],[.014,.018,.034],[.021,.028,.052],[.029,.030,.050],[.018,.022,.038],[.0105,.0135,.025],[0,0,0])]
]:[ // by the height of the sun in degrees
 [24,winter?look([.23,.37,.61],[.45,.58,.76],[.72,.80,.88],[.82,.86,.89],[.88,.90,.93],[.50,.565,.66],[.34,.31,.26])
           :look([.092,.215,.47],[.215,.40,.68],[.57,.70,.82],[.73,.80,.86],[.97,.955,.925],[.37,.44,.545],[.55,.51,.44])],
 [9,winter?look([.17,.27,.48],[.38,.45,.60],[.58,.62,.72],[.92,.74,.54],[.94,.80,.66],[.36,.39,.49],[.60,.40,.20])
          :look([.062,.155,.40],[.20,.32,.54],[.42,.50,.62],[.92,.70,.44],[1.,.80,.56],[.29,.315,.41],[1.,.66,.33])],
 [2.5,winter?look([.095,.15,.31],[.26,.29,.42],[.40,.38,.48],[.98,.56,.30],[.95,.56,.38],[.22,.22,.31],[.80,.36,.12])
            :look([.040,.092,.265],[.165,.215,.375],[.31,.31,.41],[1.,.50,.205],[1.,.52,.27],[.165,.165,.245],[1.1,.50,.16])],
 [-1.5,look([.022,.050,.165],[.092,.115,.235],[.15,.155,.25],[.80,.30,.11],[.72,.285,.17],[.080,.082,.135],[.55,.18,.05])],
 [-5.6,look([.0085,.019,.066],[.030,.043,.105],[.044,.056,.112],[.29,.115,.060],[.15,.066,.060],[.020,.024,.045],[.10,.03,.01])]
];
const rainDark=look([.0085,.0095,.0145],[.0120,.0135,.0190],[.019,.021,.028],[.019,.021,.028],[.0160,.0175,.0235],[.0095,.0105,.0145],[0,0,0]);
const dark=december?look([.0065,.0085,.0165],[.0095,.0125,.024],[.015,.021,.040],[.015,.021,.040],[.0125,.016,.028],[.0075,.0098,.0185],[0,0,0]):
 winter?look([.021,.032,.062],[.031,.045,.080],[.044,.060,.096],[.044,.060,.096],[.052,.066,.104],[.030,.041,.070],[0,0,0])
                 :look([.0040,.0064,.0165],[.0075,.0115,.0255],[.014,.021,.042],[.014,.021,.042],[.018,.023,.036],[.0075,.0100,.0185],[0,0,0]);
/** One block for every material: colours above. The last numbers of the first three are the drift of the clouds, the rainbow and the fog. */
const air=new Float32Array(names.length*4);
export const airUniforms={skyAir:{value:air}};
const mix=(a,b,t)=>a+(b-a)*t,BLUISH=[.86,.92,1.15];
/** Follows the clock. Writes the haze colour that the rest of the game reads as "how bright is the sky". */
export function tintAir(haze,elevation){
 const h=(winter?elevation:NOON)*(1-sky.sunset);
 const paint=(hours,dark,share)=>{
  let i=0;while(i<hours.length-2&&h<hours[i+1][0])i++;
  const [a,from]=hours[i],[b,to]=hours[i+1],t=T.MathUtils.clamp((a-h)/(a-b),0,1);
  names.forEach((n,k)=>{for(let c=0;c<3;c++)air[k*4+c]=mix(air[k*4+c],mix(mix(from[n][c],to[n][c],t),dark[n][c],sky.moonrise),share)});
 };
 paint(hours,dark,1);if(sky.rain)paint(rainHours,rainDark,sky.rain);
 if(changeable){
  air[7]=sky.bow;air[11]=sky.mist;
  // A storm is darker than other rain. Lightning fills the whole sky at once.
  const {storm,flash}=sky,dim=1-.5*storm,lit=flash*mix(.34,.20,sky.night);
  if(storm||flash)for(let k=0;k<6;k++)for(let c=0;c<3;c++)air[k*4+c]=air[k*4+c]*dim+lit*BLUISH[c];
 }
 const at=c=>mix(air[8+c],air[12+c],.38);
 return haze.setRGB(at(0),at(1),at(2));
}
/** Moves the clouds in the sky. Seconds. */
export const drift=calm?()=>{}:now=>{air[3]=now};

// --- the air ----------------------------------------------------------------
export const airDeclare=`
#ifndef SKY_AIR
#define SKY_AIR
uniform vec4 skyAir[${names.length}];
float skyline(float turn,float n){
 float x=turn*n,i=floor(x),f=x-i;f*=f*(3.-2.*f);
 return mix(fract(sin(mod(i,n)*127.1)*4375.85),fract(sin(mod(i+1.,n)*127.1)*4375.85),f);
}
/** The clear sky in the direction v. */
vec3 clearSky(vec3 v){
 float up=max(v.y,0.),side=.5+.5*dot(normalize(v.xz+vec2(1e-5)),normalize(nightState[${SUN}].xz));
 side*=side;
 vec3 low=mix(skyAir[2].rgb,skyAir[3].rgb,side*side);
 return skyAir[0].rgb+(skyAir[1].rgb-skyAir[0].rgb)*exp(-up*2.3)+(low-skyAir[1].rgb)*exp(-up*11.);
}
/** The woods on the horizon in front of the colour back. They hide where the town ends. */
vec3 farWoods(vec3 back,vec3 v){
 if(v.y>.045)return back;
 float turn=atan(v.z,v.x)*.15915494+.5;
 float tops=.0016*skyline(turn,1531.)+.0011*skyline(turn,3797.);
 float far=.011+.008*skyline(turn,13.)+tops*.6,near=-.003+.026*skyline(turn,29.)*skyline(turn,7.)+tops*1.3;
 vec3 low=clearSky(vec3(v.x,.004,v.z));
 back=mix(back,low*${december?'vec3(.86,.88,.89)':winter?'vec3(.66,.72,.78)':veer('vec3(.565,.61,.62)','vec3(.66,.71,.71)')},1.-smoothstep(far-.0008,far+.0008,v.y));
 // Seen from above the land in front of them is paler than the woods themselves.
 vec3 land=low*mix(${december?'vec3(.80,.82,.83),vec3(.70,.725,.74)':winter?'vec3(.80,.86,.91),vec3(.50,.56,.62)':veer('vec3(.55,.65,.68)','vec3(.62,.70,.71)')+','+veer('vec3(.355,.405,.385)','vec3(.44,.49,.47)')},smoothstep(-.003,.0015,v.y));
 return mix(back,land,1.-smoothstep(max(near,0.)-.0008,max(near,0.)+.0008,v.y));
}
vec3 woods(vec3 back,vec3 v){
 ${changeable?`// Morning fog lies before all of it and thins out overhead.
 if(skyAir[2].w>0.){
  float lost=min(1.,skyAir[2].w*1.6)*exp(-max(v.y-.05,0.)*mix(9.,1.7,skyAir[2].w));
  return mix(farWoods(back,v),clearSky(vec3(v.x,.02,v.z)),lost);
 }`:''}
 return farWoods(back,v);
}
/** Light scattered towards the eye. Use the same colour space as the surface, including in mirrors. */
vec3 airColour(vec3 v,float shut){
 vec3 low=clearSky(vec3(v.x,.02,v.z));
 // Cool skylight across the street, warm forward scattering towards the setting sun.
 float sun=max(0.,dot(v,nightState[${SUN}].xyz));
 vec3 haze=low*${december?'vec3(.91,.95,.99)':winter?'vec3(.80,.88,.97)':changeable?`mix(${veer('vec3(.59,.72,.90)','vec3(.85,.91,.98)')},vec3(1.),skyAir[2].w)`:veer('vec3(.59,.72,.90)','vec3(.85,.91,.98)')};
 haze+=skyAir[6].rgb*(sun*sun*sun*sun*${winter?'(.36+.48*pow(sun,18.))':'.28'});
 // The farthest silhouettes must disappear into the same woods as the sky.
 if(shut>.75)haze=mix(haze,woods(mix(clearSky(v),skyAir[4].rgb,.45),v),smoothstep(.75,.995,shut));
 return linearToOutputTexel(vec4(haze,1.)).rgb;
}
#endif
`;

// --- the sky itself -----------------------------------------------------------
/** The clouds of a photograph: how much of the sky they cover (red) and how brightly they stand in the light (green). */
export function clouds(){
 const t=fine(picture,{always:true});
 t.wrapT=T.ClampToEdgeWrapping;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.anisotropy=1;
 return handOver(t);
}
const SPAN=56,PICTURED=43.07; // degrees from the horizon to the top of the picture, and to the sun in it
/** Replaces outdoors() of light.js in the dome. `rotation` brings the sun of the photograph under the real one. */
export const heaven=(sunlight)=>nightDeclare+airDeclare+`
uniform sampler2D cover;
float grit(vec2 p){
 vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);
 vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1.,0.),vec2(127.1,311.7)),dot(i+vec2(0.,1.),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*4375.85);
 return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}
${december||showers?`vec4 closed(vec3 v){
 // Soft folds in a grey ceiling, closer together towards the horizon and lost in the mist there.
 vec2 fold=v.xz/(max(v.y,0.)+.16)*.85+vec2(.011,.004)*skyAir[0].w;
 float thick=.52*grit(fold)+.27*grit(fold*2.3+7.)+.14*grit(fold*5.1+19.)+.07*grit(fold*11.3+43.);
 vec3 mist=clearSky(vec3(v.x,.01,v.z)),ceiling=mix(skyAir[5].rgb,skyAir[4].rgb,smoothstep(.22,.78,thick));
 return vec4(woods(mix(ceiling,mist,exp(-max(v.y,0.)*6.5)),v),1.);
}`:''}
${december?'':`vec4 open(vec3 v){
 vec3 sun=nightState[${SUN}].xyz,col=clearSky(v);
 float cosine=max(0.,dot(v,sun)),off=distance(v,sun),up=max(v.y,0.),hidden=0.;
 // Bright haze round the sun, wide by day and glowing in the evening.
 col+=skyAir[6].rgb*(.17*pow(cosine,5.)+.45*pow(cosine,40.)+.8*pow(cosine,600.))*(1.-col*.55);
 ${plus?`// Thin high clouds behind the banks of cumulus. Project onto a horizontal
 // plane so the streaks converge in the distance without a seam overhead.
 if(up>.045){
  vec2 p=mat2(.8,.6,-.6,.8)*v.xz/(up+.12)+skyAir[0].w*vec2(.0013,-.0004);
  float drift=grit(p*1.6);
  p.y+=.21*drift+.04*grit(p*4.);
  vec2 wind=p*vec2(2.4,14.);
  float fibres=.54*grit(wind)+.30*grit(wind*2.7)+.16*grit(wind*6.7);
  float veil=smoothstep(.04,.27,up)*smoothstep(.41,.89,.76*fibres+.24*drift);
  col=mix(col,skyAir[4].rgb,.32*veil*(1.-.75*cosine*cosine));
  hidden=.5*veil;
 }`:''}
 float disc=(1.-smoothstep(.0050,.0066,off));
 vec2 at=vec2(atan(v.z,v.x)*.15915494+${(1230/2048-Math.atan2(sunlight.z,sunlight.x)/(2*Math.PI)).toFixed(6)}+skyAir[0].w*.00006,
  asin(clamp(v.y,-1.,1.))*${(180/Math.PI*PICTURED/NOON/SPAN).toFixed(5)});
 if(v.y>.004&&at.y<1.){
  ${ultra?`// The photograph is coarser than a large screen. Edges and folds frayed by a pixel or two make up for it.
  vec2 q=at*vec2(5120.,796.);
  float fray=grit(q*.5),fold=grit(q*.5+31.);
  vec2 c=texture2D(cover,at+(vec2(fray,fold)-.5)*vec2(3.4,2.6)/vec2(5120.,796.)).rg;
  c+=(grit(q*1.15+17.)-.5)*vec2(.75,.05)*c.r*c.r*(1.-c.r);`:'vec2 c=texture2D(cover,at).rg;'}
  float body=clamp(c.r,0.,1.);
  body*=smoothstep(.004,.035,v.y)*(1.-smoothstep(.78,.99,at.y));
  ${winter?'body*=.90-.20*pow(cosine,6.);':''}
  float s=clamp((c.g*1.25-.14)/.86,0.,1.1);s=mix(max(s,.72),s,smoothstep(.15,.75,c.r)); // thin parts let the light through
  // The low sun comes in under the clouds and lights their bellies, too.
  float side=.5+.5*dot(normalize(v.xz+vec2(1e-5)),normalize(sun.xz)),evening=1.-smoothstep(.02,.22,sun.y);
  s=mix(s,clamp(1.15-s*.75,0.,1.),evening*.30*smoothstep(.02,.3,up));
  vec3 bright=mix(skyAir[4].rgb,mix(skyAir[1].rgb,skyAir[4].rgb,.42),evening*(1.-side*side));
  vec3 colour=mix(skyAir[5].rgb,bright,s*s*(1.6-.6*s));
  ${plus?`// Look along the projected sunlight for the edge of the cloud. The
  // sunward lip catches direct light while the thicker interior stays cool.
  vec2 along=vec2(dot(sun.xz,vec2(-v.z,v.x))*.18,sun.y-v.y*cosine);
  vec2 stepToSun=along*.026;
  float ahead=texture2D(cover,at+stepToSun).r*.65+texture2D(cover,at+stepToSun*3.).r*.35;
  float rim=max(0.,body-ahead);
  float day=smoothstep(-.09,.02,sun.y);
  colour*=1.-day*.19*ahead*(1.-.8*s);
  colour+=day*rim*(.37*bright+.32*skyAir[6].rgb);
  `:''}
  // Thin edges near the sun light up.
  colour+=skyAir[6].rgb*body*(1.-body)*2.2*(pow(cosine,10.)*.55+pow(cosine,90.)*.8);
  // The farther, the deeper in the haze.
  colour=mix(colour,clearSky(vec3(v.x,.01,v.z)),.80*exp(-up*8.5));
  col=mix(col,colour,body);hidden=${plus?'mix(hidden,1.,body)':'body'};disc*=1.-body*.55;
 }
 // Its glare lies over the clouds as well.
 col+=skyAir[6].rgb*(.42*pow(cosine,70.)+.9*pow(cosine,900.))*(1.-min(col,1.)*.75)*(1.-.45*hidden);
 col=mix(col,vec3(1.,mix(.72,.97,smoothstep(.0,.35,sun.y)),mix(.36,.88,smoothstep(.0,.35,sun.y))),clamp(disc,0.,1.));
 ${changeable?`// The rainbow: 42 degrees from the point opposite the sun, red outside, and a paler, turned one at 51.
 if(skyAir[1].w>0.&&v.y>0.){
  float turn=degrees(acos(clamp(-dot(v,sun),-1.,1.))),in_=(turn-40.4)/2.1,out_=(53.2-turn)/3.2;
  #define BOW(t) (smoothstep(vec3(.42,.16,-.12),vec3(.78,.50,.20),vec3(t))*(1.-smoothstep(vec3(.88,.60,.28),vec3(1.10,.88,.60),vec3(t))))
  col+=skyAir[1].w*smoothstep(-.06,.10,sun.y)*(1.-nightState[0].x)*smoothstep(0.,.05,v.y)*(BOW(in_)*vec3(.30,.20,.27)+BOW(out_)*vec3(.09,.06,.08)
   +.035*(1.-smoothstep(39.5,41.,turn))); // the sky is brighter inside
 }`:''}
 return vec4(woods(col,v),hidden);
}`}
/** rgb and how much of the stars is hidden. */
vec4 heaven(vec3 v){
 ${december?'return closed(v);':showers?`float shut=${gloom};
 if(shut<=0.)return open(v);
 if(shut>=1.)return closed(v);
 return mix(open(v),closed(v),shut);`:'return open(v);'}
}
`;
