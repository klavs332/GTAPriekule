import {winter,december} from './season.js';
import {veer} from './gloom.js';
import {light,ultra} from './device.js';
import {gloom} from './gloom.js';
import {fine} from './fine.js';
import * as T from 'three';

// How the walls, roofs and windows of the whole town answer to light. Nothing
// here needs another texture: the relief comes from the brightness of the finish
// that is already bound, and the reflected sky is computed from the haze colour,
// so it follows dusk, night and winter by itself. nightState comes with lights_pars_begin.
export const townAir=`
#ifdef USE_FOG
 #define TOWN_AIR fogColor
#else
 #define TOWN_AIR vec3(.65,.74,.82)
#endif
float townHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float townNoise(vec2 p){
 vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);
 return mix(mix(townHash(i),townHash(i+vec2(1.,0.)),f.x),mix(townHash(i+vec2(0.,1.)),townHash(i+1.),f.x),f.y);
}
/** The street as a pane of glass or the paint of a car sees it: sky with some cloud, a line of
 * trees, the ground. "soft" is how far a rough surface blurs the line of trees. */
vec3 townSky(vec3 d,float soft){
 vec3 air=TOWN_AIR;
 float up=max(0.,d.y);
 vec3 col=mix(air*${december?'vec3(1.1,1.09,1.08)':winter?'vec3(.86,.9,.95)':veer('vec3(.50,.68,.93)','vec3(1.1,1.09,1.08)')},air*${december?'vec3(.80,.87,.97)':winter?'vec3(.80,.85,.92)':veer('vec3(.17,.33,.66)','vec3(.80,.87,.97)')},smoothstep(.02,.62,up));
 ${light?'':`float cloud=townNoise(d.xz/(up+.24)*1.7)*.65+townNoise(d.xz/(up+.24)*4.1+7.)*.35;
 col=mix(col,air*1.12,smoothstep(.42,.72,cloud)*(.75-.5*nightState[0].x));`}
 vec2 side=d.xz/max(.05,length(d.xz));
 float crown=.07+.21*townNoise(side*${light?'5.':'7.+4.'})+${light?'0.':'.06*townNoise(side*31.)+.025*townNoise(side*83.)'};
 vec3 low=mix(air*vec3(.27,.28,.25),air*${december?'vec3(.19,.18,.155)':winter?'vec3(.38,.41,.43)':'vec3(.10,.145,.085)'},smoothstep(-.10,.01,d.y));
 ${light?'':`// Crowns with light and shade in them, not one green band.
 low*=1.+(1.-smoothstep(.0,.12,soft))*smoothstep(-.02,.03,d.y)*(1.1*townNoise(vec2(side.x*19.-side.y*13.,d.y*27.))+.5*townNoise(vec2(side.x*47.-side.y*39.,d.y*61.))-.75);`}
 return mix(low,col,smoothstep(crown-.016-soft,crown+.016+soft,d.y));
}
`;
// The clouds of the sky itself for the windows to mirror, from the same picture in a quarter of its size.
const cloudMap=new T.Texture();cloudMap.wrapS=T.RepeatWrapping;cloudMap.generateMipmaps=false;cloudMap.minFilter=T.LinearFilter;
/** heaven.js gives its picture here. Imported from there and not here, so that tools can build the town without pictures. */
export function mirrorClouds(picture){
 fine(picture,{always:true,ready(image){
  const c=document.createElement('canvas');c.width=1280;c.height=199;c.getContext('2d').drawImage(image,0,0,1280,199);
  cloudMap.image=c;cloudMap.needsUpdate=true;
 }});
}
/** Where the sun of that picture stands, see heaven.js and light.js. */
const TURN=(1230/2048-(winter?Math.atan2(-90,71):Math.atan2(58,-98))/(2*Math.PI)).toFixed(6);
const declare=townAir+`
/** Sunlight on this spot, 0 in the shade. */
float townSunlit(vec3 direct,vec3 base){
 return smoothstep(.04,.34,dot(direct,vec3(.33))/max(.015,dot(base,vec3(.33))))*(1.-nightState[0].x);
}
${ultra?`uniform sampler2D townClouds;
/** The very sky over the town with its clouds. clearSky and skyAir of heaven.js come with lights_pars_begin. */
vec3 townHeaven(vec3 v){
 float up=max(v.y,0.);vec3 col=clearSky(v);
 vec2 at=vec2(atan(v.z,abs(v.x)<1e-5?1e-5:v.x)*.15915494+${TURN}+skyAir[0].w*.00006,asin(clamp(v.y,-1.,1.))*1.15965);
 vec2 c=textureLod(townClouds,at,0.).rg;
 float body=c.r*smoothstep(.004,.035,up)*(1.-smoothstep(.78,.99,at.y)),s=clamp((c.g*1.25-.14)/.86,0.,1.);
 col=mix(col,mix(mix(skyAir[5].rgb,skyAir[4].rgb,s*s*(1.6-.6*s)),clearSky(vec3(v.x,.01,v.z)),.8*exp(-up*8.5)),body);
 return mix(col,mix(skyAir[5].rgb,skyAir[4].rgb,.45),${december?'1.':gloom});
}
float townStep(float d,float blur){return clamp(d/blur+.5,0.,1.);}
/** What a window sees across the street: lawn, road, hedges, houses and trees some 13 metres away, sky above them.
 * at is the spot on the pane, d the mirrored look, n the way the wall faces, foot the metres of a pixel there. */
vec3 townStreet(vec3 at,vec3 d,vec3 n,float foot){
 vec3 air=mix(vec3(dot(TOWN_AIR,vec3(.33))),TOWN_AIR,.45),col=townHeaven(d);
 vec2 out2=n.xz/max(.05,length(n.xz)),along=vec2(out2.y,-out2.x);
 // Nobody told the wall how high it stands: the eye is some two metres above the road.
 float high=clamp(at.y-cameraPosition.y+2.1,.6,15.),ahead=max(.06,dot(d.xz,out2)),s=13./ahead,y=high+d.y*s;
 float blur=.05+foot*(1.+s/max(1.,length(vViewPosition)))*1.5,sunny=.55;
 #if NUM_DIR_LIGHTS > 0
  sunny=.42+.62*max(0.,-dot(inverseTransformDirection(directionalLights[0].direction,viewMatrix),n));
 #endif${december?'':`
 sunny=mix(sunny,.42,${gloom});`}
 vec3 leaf=${december?'vec3(.17,.16,.135)':winter?'vec3(.36,.39,.41)':'vec3(.115,.15,.075)'};
 if(y>0.){
  float u=dot(at.xz+d.xz*s,along),wood=townNoise(vec2(u*.075,3.)),top=(.6+6.*wood+1.6*townNoise(vec2(u*.7,9.))+.7*townNoise(vec2(u*2.3,5.))+.5*townNoise(vec2(u*7.1,2.)))*smoothstep(.44,.60,wood);
  // Light and shade in the crowns.
  vec3 green=leaf*(.5+1.7*townNoise(vec2(u*.9,y*1.1))*mix(1.,2.*townNoise(vec2(u*2.7+y*.8,y*3.1-u*.9)),1.-smoothstep(.1,.5,blur)));
  // Twigs break up the outline of the crowns.
  float twigs=(townNoise(vec2(u*5.3,y*5.9))+.6*townNoise(vec2(u*13.,y*14.))-.8)*.6*(1.-smoothstep(.15,.6,blur));
  green*=1.+.45*twigs;
  col=mix(col,air*green,townStep(top-y+twigs*min(1.,top*.4),blur+.12));
  float cell=u/19.,id=floor(cell),side=abs(cell-id-.5)*19.,a=townHash(vec2(id,4.)),b=townHash(vec2(id,8.));
  if(a>.45){
   float wide=4.6+2.6*b,eaves=a>.72?5.6:3.1,wall=townStep(wide-side,blur)*townStep(eaves-y,blur),
    roof=townStep(wide+.35-.7*max(0.,y-eaves)-side,blur)*townStep(eaves+2.7-y,blur);
   vec3 paint=b<.35?vec3(.78,.75,.67):b<.7?vec3(.66,.56,.40):vec3(.50,.41,.34);
   vec2 pane=vec2(abs(fract(side/2.5)-.5)*2.5,abs(mod(y,2.8)-1.65));
   paint*=1.-.78*townStep(.48-pane.x,blur)*townStep(.66-pane.y,blur);
   col=mix(col,air*vec3(.27,.235,.215)*(.5+sunny),roof);
   col=mix(col,air*paint*sunny*1.25,wall);
  }
  col=mix(col,air*green*.9,townStep(.3+1.5*townNoise(vec2(u*.33,21.))-y,blur+.12));
 }else{
  // The ground: grass on both sides of a road, with shade lying on it while the sun shines.
  float t=high/max(.02,-d.y),off=ahead*t,u=dot(at.xz+d.xz*t,along);
  float road=townStep(off-2.2,.3+blur)*townStep(8.8-off,.3+blur),shade=smoothstep(.35,.65,townNoise(vec2(u*.27,off*.35))*.7+townNoise(vec2(u*1.3,off*1.9))*.3);
  col=air*mix(${december?'vec3(.24,.225,.18)':winter?'vec3(.56,.60,.66)':'vec3(.20,.205,.125)'},${winter&&!december?'vec3(.42,.44,.47)':'vec3(.33,.325,.31)'},road)*mix(.85,mix(1.2,.45,shade),(1.-nightState[0].x)*(1.-nightState[2].x)*(1.-${gloom}))${december?'':`*mix(1.,.72,${gloom})`};
 }
 return col;
}
`:''}`;

/**
 * Finishes a lit material. All values are GLSL, written for the end of <map_fragment>:
 *   uv      texture position that the relief is measured in
 *   tap     (p,gx,gy) => the colour at p, with the derivatives of `uv` for textureGrad
 *   depth   height of the relief in metres between a black and a white texel
 *   glass   1 on a pane of glass, 0 elsewhere
 *   tilt    0..1, constant over one pane, so that neighbours reflect a slightly different part of the sky
 *   metal   0..1, painted sheet that shines at a low angle
 *   grime   strength of the rain streaks and patches on upright walls
 *   bow     (ultra) how a bowed pane leans at this spot, a vector in the world
 *   clean   the colour below the glass is already a dim room with its curtains: only add the mirror
 */
export function townFinish(material,{key,uv='vMapUv',tap=p=>`textureGrad(map,${p},gx,gy)`,depth='0.',glass='0.',tilt='.5',metal='0.',grime='0.',clean=false,bow=''}){
 const read=p=>`dot(${tap(p)}.rgb,vec3(.33))`;
 const before=material.onBeforeCompile;
 const relief=!light&&depth!=='0.',shiny=glass!=='0.'||metal!=='0.';
 material.customProgramCacheKey=()=>'town-'+key;
 material.onBeforeCompile=(s,renderer)=>{
  before?.call(material,s,renderer);
  if(ultra&&shiny)s.uniforms.townClouds={value:cloudMap};
  let f=s.fragmentShader.replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\n'+declare);
  f=f.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
   vec3 townSpot=cameraPosition-vViewPosition*mat3(viewMatrix);
   float townUp=dot(normal,viewMatrix[1].xyz);${ultra?`
   float townFoot=max(length(dFdx(vViewPosition)),length(dFdy(vViewPosition))),townPit=1.;`:''}
   ${relief?`{
    vec3 px=-dFdx(vViewPosition),py=-dFdy(vViewPosition);
    vec2 at=${uv},gx=dFdx(at),gy=dFdy(at);
    // Metres under one pixel. The relief is gone before it could shimmer.
    float foot=max(length(px),length(py)),rise=(${depth})*(1.-smoothstep(.012,.05,foot));
    if(rise>.0002){
     vec2 nextX=at+gx,nextY=at+gy;
     float here=${read('at')};
     vec2 slope=vec2(${read('nextX')}-here,${read('nextY')}-here)*rise;
     vec3 r1=cross(py,normal),r2=cross(normal,px);
     float det=dot(px,r1)*faceDirection;
     vec3 lean=sign(det)*(slope.x*r1+slope.y*r2);${ultra?`
     #if NUM_DIR_LIGHTS > 0
      // Low sun: what stands proud a centimetre nearer to it throws a small shadow here.
      vec3 to=directionalLights[0].direction;float climb=dot(to,normal);
      vec3 flat_=to-normal*climb;float run=length(flat_),area=dot(px,r1);
      if(climb>0.&&run>.2&&abs(area)>1e-12){
       flat_*=.011/run;
       vec2 there=at+clamp(dot(flat_,r1)/area,-40.,40.)*gx+clamp(dot(flat_,r2)/area,-40.,40.)*gy;
       townPit=1.-.6*smoothstep(0.,.003,(${read('there')}-here)*rise-.011*climb/run);
      }
     #endif`:''}
     // A steep edge must not turn the whole pixel away from the light.
     float most=.75*abs(det),size=length(lean);
     normal=normalize(abs(det)*normal-lean*min(1.,most/max(size,1e-9)));
    }
   }`:''}
   ${grime!=='0.'?`{
    float along=abs(dot(normal,viewMatrix[0].xyz))>.7?townSpot.z:townSpot.x;
    float patches=townNoise(vec2(townSpot.x+townSpot.z,townSpot.y*1.3)*.55),streaks=${light?'patches':'townNoise(vec2((townSpot.x-townSpot.z)*3.1,townSpot.y*.42))*.62+townNoise(vec2((townSpot.x-townSpot.z)*11.7,townSpot.y*.6))*.38'};
    diffuseColor.rgb*=1.-(${grime})*(1.-smoothstep(.3,.8,abs(townUp)))*(vec3(.7,.85,1.)*(patches*.6+streaks*.4)-vec3(.36));${ultra?`
    // Sun and rain have faded the whole wall unevenly.
    diffuseColor.rgb*=1.+(${grime})*(1.-smoothstep(.3,.8,abs(townUp)))*(townNoise(vec2(townSpot.x+townSpot.z,townSpot.y*1.7)*.17+31.)-.5)*vec3(.95,.85,.7);`:''}
   }`:''}`);
  if(ultra&&relief)f=f.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse*=townPit;');
  if(shiny)f=f.replace('#include <opaque_fragment>',`{
    float glazing=${glass},sheet=${metal};
    if(glazing+sheet>0.){
     vec3 eye=normalize(townSpot-cameraPosition);
     vec3 face=inverseTransformDirection(normal,viewMatrix);
     // Old panes are never quite flat nor quite in line with each other.
     float lean=${tilt}-.5;
     face=normalize(face+glazing*vec3(lean*.05,(fract(${tilt}*17.3)-.5)*.045,-lean*.05)${light?'':`+glazing*(.012*sin(townSpot.yzx*vec3(3.1,2.3,2.7))+.005*sin(townSpot.zyx*vec3(9.7,7.1,8.3))${ultra&&bow?'+'+bow:''})`});
     ${ultra?'vec3 wallWay=inverseTransformDirection(normal,viewMatrix);\n     ':''}vec3 mirror=reflect(eye,face);
     float rim=pow(1.-clamp(-dot(eye,face),0.,1.),${light?'4.':'4.5'});
     float lit=townSunlit(reflectedLight.directDiffuse,diffuseColor.rgb);
     float share=sheet*(.03+.22*rim);
     // White sashes, curtains and blinds stay clear in front of or behind the reflection.
     if(glazing>0.){
      ${clean?ultra?`share=glazing*(.33+.65*rim);`:`share=glazing*(.17+.78*rim);`:`float clear=glazing*(1.-.8*smoothstep(.22,.55,dot(diffuseColor.rgb,vec3(.33))));
      share=clear*(.20+.62*rim);
      // The painted room is dimmer than the street. A lit lamp in it is not.
      outgoingLight-=${ultra?'.72':'.55'}*clear*(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse);`}
     }
     outgoingLight=mix(outgoingLight,${ultra?'glazing>0.?townStreet(townSpot,mirror,wallWay,townFoot):':''}townSky(mirror,0.),share);
     #if NUM_DIR_LIGHTS > 0
      float sun=max(0.,dot(mirror,inverseTransformDirection(directionalLights[0].direction,viewMatrix)));
      outgoingLight+=directionalLights[0].color*lit*(glazing*(pow(sun,900.)*2.2+pow(sun,40.)*.05)+sheet*pow(sun,22.)*.07);
     #endif
    }
   }
   #include <opaque_fragment>`);
  s.fragmentShader=f;
 };
 return material;
}
