import {winter,december} from './season.js';
import {veer} from './gloom.js';
import {light} from './device.js';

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
const declare=townAir+`
/** Sunlight on this spot, 0 in the shade. */
float townSunlit(vec3 direct,vec3 base){
 return smoothstep(.04,.34,dot(direct,vec3(.33))/max(.015,dot(base,vec3(.33))))*(1.-nightState[0].x);
}
`;

/**
 * Finishes a lit material. All values are GLSL, written for the end of <map_fragment>:
 *   uv      texture position that the relief is measured in
 *   tap     (p,gx,gy) => the colour at p, with the derivatives of `uv` for textureGrad
 *   depth   height of the relief in metres between a black and a white texel
 *   glass   1 on a pane of glass, 0 elsewhere
 *   tilt    0..1, constant over one pane, so that neighbours reflect a slightly different part of the sky
 *   metal   0..1, painted sheet that shines at a low angle
 *   grime   strength of the rain streaks and patches on upright walls
 *   clean   the colour below the glass is already a dim room with its curtains: only add the mirror
 */
export function townFinish(material,{key,uv='vMapUv',tap=p=>`textureGrad(map,${p},gx,gy)`,depth='0.',glass='0.',tilt='.5',metal='0.',grime='0.',clean=false}){
 const read=p=>`dot(${tap(p)}.rgb,vec3(.33))`;
 const before=material.onBeforeCompile;
 const relief=!light&&depth!=='0.',shiny=glass!=='0.'||metal!=='0.';
 material.customProgramCacheKey=()=>'town-'+key;
 material.onBeforeCompile=(s,renderer)=>{
  before?.call(material,s,renderer);
  let f=s.fragmentShader.replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\n'+declare);
  f=f.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
   vec3 townSpot=cameraPosition-vViewPosition*mat3(viewMatrix);
   float townUp=dot(normal,viewMatrix[1].xyz);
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
     vec3 lean=sign(det)*(slope.x*r1+slope.y*r2);
     // A steep edge must not turn the whole pixel away from the light.
     float most=.75*abs(det),size=length(lean);
     normal=normalize(abs(det)*normal-lean*min(1.,most/max(size,1e-9)));
    }
   }`:''}
   ${grime!=='0.'?`{
    float along=abs(dot(normal,viewMatrix[0].xyz))>.7?townSpot.z:townSpot.x;
    float patches=townNoise(vec2(townSpot.x+townSpot.z,townSpot.y*1.3)*.55),streaks=${light?'patches':'townNoise(vec2((townSpot.x-townSpot.z)*3.1,townSpot.y*.42))*.62+townNoise(vec2((townSpot.x-townSpot.z)*11.7,townSpot.y*.6))*.38'};
    diffuseColor.rgb*=1.-(${grime})*(1.-smoothstep(.3,.8,abs(townUp)))*(vec3(.7,.85,1.)*(patches*.6+streaks*.4)-vec3(.36));
   }`:''}`);
  if(shiny)f=f.replace('#include <opaque_fragment>',`{
    float glazing=${glass},sheet=${metal};
    if(glazing+sheet>0.){
     vec3 eye=normalize(townSpot-cameraPosition);
     vec3 face=inverseTransformDirection(normal,viewMatrix);
     // Old panes are never quite flat nor quite in line with each other.
     float lean=${tilt}-.5;
     face=normalize(face+glazing*vec3(lean*.05,(fract(${tilt}*17.3)-.5)*.045,-lean*.05)${light?'':`+glazing*(.012*sin(townSpot.yzx*vec3(3.1,2.3,2.7))+.005*sin(townSpot.zyx*vec3(9.7,7.1,8.3)))`});
     vec3 mirror=reflect(eye,face);
     float rim=pow(1.-clamp(-dot(eye,face),0.,1.),${light?'4.':'4.5'});
     float lit=townSunlit(reflectedLight.directDiffuse,diffuseColor.rgb);
     float share=sheet*(.03+.22*rim);
     // White sashes, curtains and blinds stay clear in front of or behind the reflection.
     if(glazing>0.){
      ${clean?`share=glazing*(.17+.78*rim);`:`float clear=glazing*(1.-.8*smoothstep(.22,.55,dot(diffuseColor.rgb,vec3(.33))));
      share=clear*(.20+.62*rim);
      // The painted room is dimmer than the street. A lit lamp in it is not.
      outgoingLight-=.55*clear*(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse);`}
     }
     outgoingLight=mix(outgoingLight,townSky(mirror,0.),share);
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
