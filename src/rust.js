// Rust on the body of a car: it starts at the sills, round the wheel arches and along the foot of
// the boot and eats its way up. The bumpers are plastic and never rust. The pattern is fixed to the
// panels, only the amount changes, so a car rusts on its own pattern while it is driven.
export const RUST_STEPS=10; // how finely other players are told about it
/** The cars that rot right through and not only at the edges. */
export const rotten=kind=>kind==='b6';

const noise=`
 varying vec3 rustAt;uniform float rust;uniform vec2 rustAxles;uniform vec4 rustEnds;
 float rustHash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float rustNoise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(rustHash(i),rustHash(i+vec3(1,0,0)),f.x),mix(rustHash(i+vec3(0,1,0)),rustHash(i+vec3(1,1,0)),f.x),f.y),
   mix(mix(rustHash(i+vec3(0,0,1)),rustHash(i+vec3(1,0,1)),f.x),mix(rustHash(i+vec3(0,1,1)),rustHash(i+vec3(1,1,1)),f.x),f.y),f.z);
 }
`;
const drawn='smoothstep(.40,.47,trim.r)*(1.-smoothstep(.51,.53,trim.r))*(1.-step(.02,trim.g+trim.b))';
// Where a rotten car goes first: sills and foot of the doors, arches, foot of the boot and round its plate, front
// edge of the bonnet, gutters of the roof. Below -1 is the plastic of a bumper.
const zones=`
 varying float rustUp;
 const mat3 rustTurn=mat3(.717,.489,-.497,-.255,.850,.462,.648,-.204,.734); // or the grid of the noise shows on flat panels
 float rustArch(vec3 p){return min(length(p.zy-vec2(rustAxles.x,.32)),length(p.zy-vec2(rustAxles.y,.32)));}
 float rustZone(vec3 p){
  float side=smoothstep(.40,.80,abs(p.x)),ahead=-p.z-rustEnds.x,behind=p.z-rustEnds.y,
   // Both bumpers of the Passat reach higher at the corners; the front one climbs from the foot of the wing to the lamp.
   over=p.y-rustEnds.w-.105*side,
   lip=p.y-rustEnds.z-.035*side+.15*(1.-smoothstep(.13,.23,ahead));
  float low=1.-smoothstep(.24,.78,p.y),arch=1.-smoothstep(.36,.60,rustArch(p)),sill=1.-smoothstep(.20,.36,p.y);
  float boot=smoothstep(.18,.34,behind)*(1.-smoothstep(.10,.42,over));
  float nose=smoothstep(.16,.42,ahead)*(1.-smoothstep(.10,.36,lip));
  float roof=smoothstep(1.28,1.36,p.y)*smoothstep(.36,.58,abs(p.x));
  return .12*sill+.34*max(max(low,arch),max(boot*.9,max(nose*.62,roof*.55)))-1.5*step(0.,max(min(ahead,-lip),min(behind,-over)));
 }
`;
/** The same as below for a car that is rotten: holes, blisters, runs below the patches and paint gone dull. */
function rot(shader,art){
 shader.vertexShader='varying float rustUp;\n'+shader.vertexShader.replace('rustAt=position;','rustAt=position;rustUp=normal.y;');
 shader.fragmentShader=noise+zones+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float eaten=0.,dull=0.;
   if(rust>.001){
    // Detail smaller than a pixel turns into its average, or it would shimmer far away.
    float blur=length(fwidth(rustAt)),near=1.-smoothstep(.3,1.1,blur*71.),mid=1.-smoothstep(.4,1.4,blur*19.);
    vec3 q=rustTurn*rustAt,up=rustTurn[1];
    float fine=mix(.5,rustNoise(q*71.),near),grain=mix(.5,rustNoise(q*19.+7.),mid),wide=rustNoise(q*4.7+2.+(grain-.5)*.5);
    float relief=near*(fine-rustNoise(q*71.+up*.4));
    float zone=rustZone(rustAt),edge=mix(1.16,.655,pow(rust,.55)),soft=.022+blur*2.5;
    float level=wide*.5+grain*.32+fine*.18+zone,deep=level-edge;
    float skin=${art?drawn:'1.'};
    eaten=smoothstep(-soft*.5,soft*.5,deep)*skin;
    // The paint fades, then lifts in bubbles round every patch.
    float grey=dot(diffuseColor.rgb,vec3(.3,.59,.11)),grime=1.-smoothstep(.25,.75,rustAt.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(grey*.86+.018),.42*rust*skin);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.062,.043),(.12+.3*grime)*rust*(.4+.8*grain)*skin);
    float lift=smoothstep(-.15,-.02,deep)*smoothstep(0.,.25,rust)*skin,bubble=lift*smoothstep(.50,.66,fine);
    diffuseColor.rgb*=1.+lift*relief*1.9;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.088,.032),bubble*.62+lift*.12);
    // Brown water runs down from the patch above, also over the bumper.
    float run=rustNoise(vec3(rustAt.x*38.,rustAt.y*1.7,rustAt.z*38.)),far=.05+.16*run;
    float above=rustNoise((q+up*far)*4.7+2.)*.5+.27+rustZone(rustAt+vec3(0.,far,0.))-edge;
    run=smoothstep(.36,.74,run)*smoothstep(-.07,.08,above)*(1.-smoothstep(.45,.8,abs(rustUp)))*smoothstep(0.,.4,rust)*skin;
    if(zone<-1.)run*=1.-smoothstep(.2,1.,((rustAt.z<0.?rustEnds.z:rustEnds.w)+.03-rustAt.y)/far);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.185,.072,.024),run*.72);
    // Orange at the rim, dark brown where it has worked longest.
    float age=clamp(deep*4.2+(grain-.5)*.9+(fine-.5)*.5,0.,1.);
    vec3 scab=mix(mix(vec3(.245,.100,.034),vec3(.112,.044,.020),smoothstep(0.,.38,age)),vec3(.046,.023,.015),smoothstep(.35,1.,age));
    scab*=1.+relief*1.7;
    diffuseColor.rgb=mix(diffuseColor.rgb,scab,eaten);
    // Eaten right through at the sills and the edge of the arches.
    float thin=max(1.-smoothstep(.22,.50,rustAt.y),1.-smoothstep(.36,.52,rustArch(rustAt)))*step(-1.,zone);
    float gone=thin*.42+rustNoise(q*9.5+31.)*.62+(grain-.5)*.34+(fine-.5)*.12-mix(1.25,.73,smoothstep(.35,1.,rust));
    float hole=smoothstep(0.,.02+blur*2.,gone)*eaten;
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.+1.6*eaten*smoothstep(-.06,-.005,gone)),vec3(.0035,.003,.003),hole);
    dull=max(max(eaten,run),max(lift*.8,.62*rust*skin));
   }`).replace('#include <opaque_fragment>',`
   outgoingLight=mix(outgoingLight,reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,dull);
   #include <opaque_fragment>`);
}
/** `rust` is a uniform {value: 0..1}. `art` marks panels whose windows and trim are in the picture, `heavy` a rotten car. */
function corrode(m,rust,axles,ends,art,heavy){
 const before=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.userData.dressed=true; // plain-car.js leaves it as it is
 m.customProgramCacheKey=()=>key+(heavy?'-rot':'-rust')+(art?'-art':'');
 m.onBeforeCompile=(shader,renderer)=>{
  before.call(m,shader,renderer);
  Object.assign(shader.uniforms,{rust,rustAxles:{value:axles},rustEnds:{value:ends}});
  shader.vertexShader='varying vec3 rustAt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rustAt=position;');
  if(heavy)return rot(shader,art);
  shader.fragmentShader=noise+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float eaten=0.;
   if(rust>.001){
    float fine=rustNoise(rustAt*71.),grain=rustNoise(rustAt*19.+7.);
    float n=rustNoise(rustAt*4.7+2.)*.5+grain*.32+fine*.18;
    float low=1.-smoothstep(.20,.66,rustAt.y);
    float arch=1.-smoothstep(.36,.53,min(length(rustAt.zy-vec2(rustAxles.x,.32)),length(rustAt.zy-vec2(rustAxles.y,.32))));
    // How far inside the bumper this is, and the foot of the boot right above it.
    float side=smoothstep(.40,.80,abs(rustAt.x)),behind=rustAt.z-rustEnds.y,over=rustAt.y-rustEnds.w-.012*side;
    float cover=max(min(-rustAt.z-rustEnds.x,rustEnds.z+.035*side-rustAt.y),min(behind,-over));
    float boot=smoothstep(.18,.34,behind)*(1.-smoothstep(.04,.26,over));
    float level=n+.27*max(max(low,arch),boot)-step(0.,cover),edge=mix(.93,.60,sqrt(rust));
    eaten=smoothstep(edge,edge+.03,level);
    ${art?'eaten*='+drawn+';':''}
    vec3 scab=mix(vec3(.052,.017,.008),vec3(.27,.088,.022),clamp(grain*.75+fine*.45-.1,0.,1.));
    // The paint blisters and goes dull before the metal shows.
    diffuseColor.rgb*=1.-.45*smoothstep(edge-.05,edge,level)*(1.-eaten);
    diffuseColor.rgb=mix(diffuseColor.rgb,scab,eaten);
   }`).replace('#include <opaque_fragment>',`
   outgoingLight=mix(outgoingLight,reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,eaten);
   #include <opaque_fragment>`);
 };
}
/** Every painted panel of a finished car. The builders mark them with userData.body. `ends` is from bumperEnds, `heavy` from rotten(kind). */
export function rusty(group,rust,axles,ends,heavy=false){
 const done=new Set();
 group.traverse(o=>{for(const m of [].concat(o.material||[]))if(m.userData.body&&!done.has(m)){done.add(m);corrode(m,rust,axles,ends,m.userData.body==='art',heavy)}});
 return done.size;
}
