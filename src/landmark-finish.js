// Finer walls, roofs and brickwork of the gate, the church and the other landmarks for strong
// computers. The pictures hold the relief in red and green and the tone in blue. The colour still
// comes from the model itself, and vertex alpha says how weathered the wall is at that spot.
import {fine} from './fine.js';
import {townFinish} from './facade-light.js';
import coat from '../data/materials/apmetums_n.jpg';
import bond from '../data/materials/kiegeli_n.jpg';
import tile from '../data/materials/dakstini.jpg';
import lap from '../data/materials/dakstini_n.jpg';

/** Metres that one picture covers. */
export const TILES=3.4,BRICKS=2,COAT=2.6;

const pictures=new Map(),once=(url,options)=>pictures.get(url)||pictures.set(url,fine(url,options)).get(url);
const relief=`
/** Turns the normal by a slope given along the texture, for any surface that has a uv. */
vec3 reliefNormal(vec3 n,vec2 slope,vec2 at,float facing){
 vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);
 vec2 s0=dFdx(at),s1=dFdy(at);
 vec3 a=cross(q1,n),b=cross(n,q0),t=a*s0.x+b*s1.x,u=a*s0.y+b*s1.y;
 float size=max(dot(t,t),dot(u,u));
 if(size<=0.)return n;
 return normalize(n+(t*slope.x+u*slope.y)*inversesqrt(size)*facing);
}
vec2 slopeOf(vec4 c){return c.rg*2.-1.;}
`;
/** Brickwork at `at` metres: colour in rgb and the relief added to `slope`. */
const brickwork=`
vec3 brickwork(sampler2D bond,vec2 at,vec3 clay,out vec2 slope){
 vec4 c=texture2D(bond,at/${BRICKS.toFixed(1)});
 slope=slopeOf(c)*1.1;
 float mortar=smoothstep(.56,.74,c.b);
 float kiln=townNoise(at*vec2(1.7,5.2))*.55+townNoise(at*.45)*.45;
 return mix(clay*(.34+1.15*c.b)*(.74+.52*kiln)*mix(vec3(.92,.96,1.06),vec3(1.10,1.,.9),kiln),vec3(.50,.465,.41)*(.55+.6*c.b),mortar);
}
`;
function extend(material,uniforms,body,after='',helpers=''){
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms);
  s.fragmentShader=s.fragmentShader
   .replace('void main() {',relief+helpers+'void main() {')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+after);
  if(body)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',body);
 };
}
/** Lime render: trowel marks, hairline cracks, flaked patches and, where it is badly worn, the bricks under it. */
export function plasterFinish(material,scale){
 const uniforms={coat:{value:once(coat)},bond:{value:once(bond)}};
 extend(material,uniforms,'',`{
  vec2 at=vMapUv*${scale.toFixed(2)};
  float tone=dot(vColor.rgb,vec3(.33)),lime=smoothstep(.13,.34,tone);
  float upright=1.-smoothstep(.45,.8,abs(dot(normal,viewMatrix[1].xyz)));
  vec4 a=texture2D(coat,at/${COAT.toFixed(1)}),b=texture2D(coat,mat2(.8,.6,-.6,.8)*at/7.3+.37);
  float patchy=townNoise(at*.38+5.)*.55+townNoise(at*1.45+vec2(2.,9.))*.30+b.b*.25;
  float age=vColor.a;
  // Thin flakes of the last coat of paint. The layer below is a little darker and rougher.
  float thin=smoothstep(.50,.34,a.b),flake=thin*smoothstep(1.02-.62*age,1.26-.62*age,patchy+.12)*lime*upright;
  vec3 render=diffuseColor.rgb*(1.+.16*(b.b-.5))*mix(1.,.94+.12*smoothstep(.36,.62,a.b),lime);
  render=mix(render,diffuseColor.rgb*vec3(.85,.825,.775),flake*.8);
  vec2 slope=(slopeOf(a)*(.42+.55*flake)+slopeOf(b)*.30)*mix(.35,1.,lime);
  // Whole patches have come off: brick with a dark broken edge of render round it.
  float gone=smoothstep(.0,.045,age-.80-.42*(1.-patchy)-.10*(a.b-.5));
  if(gone*lime*upright>0.){
   vec2 under;vec3 brick=brickwork(bond,at,vec3(.50,.215,.145),under);
   float edge=smoothstep(.0,.045,age-.775-.42*(1.-patchy)-.10*(a.b-.5))-gone;
   gone*=lime*upright;
   render=mix(render*(1.-.35*edge),brick*(.8+.2*gone),gone);slope=mix(slope,under,gone);
  }
  // Splashed and slightly green towards the ground.
  float foot=(1.-smoothstep(.05,.85+.55*townNoise(at*vec2(1.9,.6)),at.y))*upright*lime*step(-.6,at.y);
  render*=mix(vec3(1.),vec3(.70,.70,.63),foot*.62);
  diffuseColor.rgb=render;
  // Past some forty metres the grain is smaller than a pixel.
  float grain=1.-smoothstep(.004,.03,max(length(dFdx(at)),length(dFdy(at))));
  normal=reliefNormal(normal,slope*(.35+.65*grain),at,faceDirection);
 }`,'uniform sampler2D coat,bond;\n'+brickwork);
 return townFinish(material,{key:'landmark-lime-fine',grime:'.20'});
}
/** Old clay pantiles, no two of the same colour. */
export function tileFinish(material){
 material.map=once(tile,{colour:true});
 extend(material,{lap:{value:once(lap)}},'',`{
  vec4 c=texture2D(lap,vMapUv);vec2 at=vMapUv*${TILES.toFixed(1)};
  // Whole courses and corners of the roof have aged differently.
  float age=townNoise(at*.23)*.6+townNoise(at*.9+4.)*.4;
  diffuseColor.rgb*=1.62*(.30+.78*c.b)*mix(vec3(1.10,1.,.93),vec3(.80,.86,.90),smoothstep(.30,.78,age));
  // Lichen in small grey-green spots.
  float lichen=smoothstep(.66,.82,townNoise(at*3.7))*smoothstep(.45,.7,townNoise(at*.55+11.));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.31,.23),lichen*.13);
  normal=reliefNormal(normal,slopeOf(c)*1.15,vMapUv,faceDirection);
 }`,'uniform sampler2D lap;\n');
 return townFinish(material,{key:'landmark-tiles-fine'});
}
/** Hand-made brick with pointed joints. */
export function brickFinish(material){
 material.map=once(bond);
 extend(material,{},`vec2 joint;diffuseColor.rgb=vec3(1.);`,`{
  vec2 at=vMapUv*${BRICKS.toFixed(1)};
  // Baked clay is browner than plain red paint.
  vec3 clay=vColor.rgb*1.62;clay=mix(clay,vec3(dot(clay,vec3(.45,.45,.10)))*vec3(1.25,.92,.74),.30);
  diffuseColor.rgb=brickwork(map,at,clay,joint);
  normal=reliefNormal(normal,joint,at,faceDirection);
 }`,brickwork);
 return townFinish(material,{key:'landmark-brick-fine',grime:'.18'});
}
