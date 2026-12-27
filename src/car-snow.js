import {Vector4} from 'three';
import {seams} from './bumpers.js';

// The spray from snow.js sticks first below the bumper seam, then higher up the boot.
// The pattern follows the panels. The two projections keep it irregular round corners.
const patches=`
 float stuck=0.;
 {
  vec3 p=sprayPoint;
  float pixel=length(fwidth(p));
  if(sprayLoad>0. && p.y<1.16){
   float low=1.-smoothstep(.20,.70,p.y);
   float side=smoothstep(.48,.78,abs(p.x));
   float wheel=length(vec2(min(abs(p.z-sprayShape.x),abs(p.z-sprayShape.y)),p.y-.33));
   float arch=side*(1.-smoothstep(.36,.58,wheel));
   float tail=smoothstep(sprayShape.z-.46,sprayShape.z-.15,p.z);
   float above=p.y-sprayShape.w;
   float back=tail*(1.-smoothstep(-.15,.42,above));
   float load=.21*low+.17*arch+back*(.20+.075*side);
   if(load>0.){
    vec2 a=vec2(p.x+p.z,p.y+.13*p.x),b=vec2(p.x-p.z,p.y-.23*p.z);
    float clump=frostNoise(a*vec2(6.,9.));
    float crumb=frostNoise(b*24.+clump*.7);
    float grain=mix(frostNoise(a*78.+crumb),.5,smoothstep(.005,.023,pixel));
    float level=.43*clump+.35*crumb+.22*grain+load-.80-.34*(1.-sqrt(sprayLoad));
    float edge=min(.13,.022+pixel*1.9);
    stuck=smoothstep(-edge,edge,level)*smoothstep(0.,.065,load);
    // On drawn cars the same texture also contains lamps, windows and trim.
    #ifdef SPRAY_ART
     stuck*=smoothstep(.40,.47,trim.r)*(1.-smoothstep(.51,.53,trim.r))*(1.-step(.02,trim.g+trim.b));
    #endif
    vec3 crust=mix(vec3(.44,.51,.60),vec3(.80,.86,.92),smoothstep(-.04,.10,level))*(.85+.22*grain);
    diffuseColor.rgb=mix(diffuseColor.rgb,crust,stuck);
    #ifdef STANDARD
     metalnessFactor*=1.-stuck;
    #endif
   }
  }
 }
`;

/** One amount for all painted parts of this car, including a fitted body kit. */
export function snowOnPaint(car,kind){
 const [,rear,,height]=seams[kind],shape=new Vector4(...car.axles,rear,height);
 const load={value:0},done=new Set();
 car.chassis.traverse(o=>{
  for(const m of [].concat(o.material||[])){
   const role=m.userData.body;
   if(!role||done.has(m))continue;
   done.add(m);
   const before=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-snow-'+role;
   m.onBeforeCompile=(shader,renderer)=>{
    before.call(m,shader,renderer);
    shader.uniforms.sprayLoad=load;shader.uniforms.sprayShape={value:shape};
    shader.vertexShader='varying vec3 sprayPoint;\n'+shader.vertexShader
     .replace('#include <begin_vertex>','#include <begin_vertex>\n sprayPoint=position;');
    shader.fragmentShader=(role==='art'?'#define SPRAY_ART\n':'')+
     'varying vec3 sprayPoint;uniform float sprayLoad;uniform vec4 sprayShape;\n'+shader.fragmentShader
     .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+patches)
     .replace('#include <opaque_fragment>',`
      // Snow scatters light from the street and headlights, with no clear coat over it.
      outgoingLight=mix(outgoingLight,reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,stuck);
      #include <opaque_fragment>`);
   };
  }
 });
 return load;
}
