// Rust on the body of a car: it starts at the sills, round the wheel arches and along the foot of
// the boot and eats its way up. The bumpers are plastic and never rust. The pattern is fixed to the
// panels, only the amount changes, so a car rusts on its own pattern while it is driven.
export const RUST_STEPS=10; // how finely other players are told about it

const noise=`
 varying vec3 rustAt;uniform float rust;uniform vec2 rustAxles;uniform vec4 rustEnds;
 float rustHash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float rustNoise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(rustHash(i),rustHash(i+vec3(1,0,0)),f.x),mix(rustHash(i+vec3(0,1,0)),rustHash(i+vec3(1,1,0)),f.x),f.y),
   mix(mix(rustHash(i+vec3(0,0,1)),rustHash(i+vec3(1,0,1)),f.x),mix(rustHash(i+vec3(0,1,1)),rustHash(i+vec3(1,1,1)),f.x),f.y),f.z);
 }
`;
/** `rust` is a uniform {value: 0..1}. `art` marks panels whose windows and trim are in the picture. */
function corrode(m,rust,axles,ends,art){
 const before=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+'-rust'+(art?'-art':'');
 m.onBeforeCompile=(shader,renderer)=>{
  before.call(m,shader,renderer);
  Object.assign(shader.uniforms,{rust,rustAxles:{value:axles},rustEnds:{value:ends}});
  shader.vertexShader='varying vec3 rustAt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rustAt=position;');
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
    ${art?'eaten*=smoothstep(.40,.47,trim.r)*(1.-smoothstep(.51,.53,trim.r))*(1.-step(.02,trim.g+trim.b));':''}
    vec3 scab=mix(vec3(.052,.017,.008),vec3(.27,.088,.022),clamp(grain*.75+fine*.45-.1,0.,1.));
    // The paint blisters and goes dull before the metal shows.
    diffuseColor.rgb*=1.-.45*smoothstep(edge-.05,edge,level)*(1.-eaten);
    diffuseColor.rgb=mix(diffuseColor.rgb,scab,eaten);
   }`).replace('#include <opaque_fragment>',`
   outgoingLight=mix(outgoingLight,reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,eaten);
   #include <opaque_fragment>`);
 };
}
/** Every painted panel of a finished car. The builders mark them with userData.body. `ends` is from bumperEnds. */
export function rusty(group,rust,axles,ends){
 const done=new Set();
 group.traverse(o=>{for(const m of [].concat(o.material||[]))if(m.userData.body&&!done.has(m)){done.add(m);corrode(m,rust,axles,ends,m.userData.body==='art')}});
 return done.size;
}
