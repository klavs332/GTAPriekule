import {ShaderChunk} from 'three';

// On the left of the atlas V runs from the roots to the ends, in two rows.
// Keep the original eyelashes on the right. The tangent follows the UVs
// after skinning, even where the beard moves with the mouth.
const fibres=`
 vec4 fibres=texture2D(map,vMapUv);
 vec3 along=dFdx(vViewPosition)*dFdy(vMapUv.x)-dFdy(vViewPosition)*dFdx(vMapUv.x);
 strandDirection=along*inversesqrt(max(dot(along,along),1e-22));
 strandShine=0.;
 if(vMapUv.x<.5){
  float t=fract(vMapUv.y*2.);
  float ends=smoothstep(.02,.76,t);
  float lightness=smoothstep(.36,.86,fibres.r);
  float crown=step(.5,vMapUv.y);
  strandShine=(.25+.75*ends)*(.15+.85*lightness);
  fibres.rgb*=mix(vec3(.86,.89,1.),vec3(.69,.75,.81),crown)
             *mix(.62,1.08,ends)*mix(.67,1.30,lightness);
  fibres.a=mix(fibres.a,1.-pow2(1.-fibres.a),.85-.76*crown);
  fibres.a*=1.-crown*(.32*(1.-smoothstep(.0,.19,t))+.83*smoothstep(.56,1.,t));
 }
 diffuseColor*=fibres;`;

// A cylindrical highlight across each lock, using the same light and
// shadow as the skin. The two sides of a ribbon share one normal.
const shine=()=>ShaderChunk.lights_physical_pars_fragment.replace(
 'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );',
 `if(vMapUv.x<.5){
  vec3 halfway=normalize(directLight.direction+geometryViewDir);
  float across=dot(halfway,strandDirection);
  float gloss=exp2(-24.*across*across);
  reflectedLight.directSpecular += directLight.color*vec3(1.,.94,.88)
   *(.005+.013*dotNL)*gloss*strandShine;
 }else $&`);

export function gatisHair({hair,lash}){
 // Give all long locks soft tips over a depth-writing core. Both sides
 // of the fine hair can be drawn together, including the short stubble.
 hair.alphaTest=.62;
 lash.forceSinglePass=true;
 for(const m of [hair,lash]){
  const bothSides=m.onBeforeCompile;
  m.customProgramCacheKey=()=>'actor-gatis-hair';
  m.onBeforeCompile=s=>{
   bothSides(s);
   // The short hairs above the ears start 0.6 mm below the skin. Bring
   // the roots just under the surface so the fade has no bare patches.
   s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float fade=smoothstep(1.742,1.76,position.y)*(1.-smoothstep(1.802,1.828,position.y))
        *(1.-smoothstep(.078,.106,position.z))*(1.-step(.375,uv.x));
    transformed+=normal*(.00052*fade);
    vColor.a*=1.-.35*fade;`);
   s.fragmentShader='vec3 strandDirection;float strandShine;\n'+s.fragmentShader
    .replace('#include <map_fragment>',fibres)
    .replace('#include <lights_physical_pars_fragment>',shine());
  };
 }
}
