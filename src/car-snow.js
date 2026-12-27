import {Vector4} from 'three';
import {seams} from './bumpers.js';

// The spray from snow.js sticks first below the bumper seam, then higher up the boot.
// The pattern follows the panels. The two projections keep it irregular round corners.
const patches=`
 float stuck=0.;
 if(sprayLoad>0.){
  vec3 p=sprayPoint;
  float pixel=max(length(dFdx(p)),length(dFdy(p))),thickness=0.;
  if(p.y<1.22){
   float low=1.-smoothstep(.20,.70,p.y);
   float side=smoothstep(.48,.78,abs(p.x));
   float wheel=length(vec2(min(abs(p.z-sprayShape.x),abs(p.z-sprayShape.y)),p.y-.33));
   float arch=side*(1.-smoothstep(.36,.69,wheel));
   float tail=smoothstep(sprayShape.z-.58,sprayShape.z-.23,p.z);
   float above=p.y-sprayShape.w;
   float back=tail*(1.-smoothstep(.04,.50,above));
   float load=.20*low+.21*arch+back*(.33+.045*side);
   if(load>0.){
    vec2 a=vec2(p.x+p.z,p.y+.13*p.x),b=vec2(p.x-p.z,p.y-.23*p.z);
    float clump=frostNoise(a*vec2(6.,8.));
    float crumb=frostNoise(b*19.+clump*.7);
    float grain=mix(frostNoise(a*46.+crumb),.5,smoothstep(.011,.033,pixel));
    float level=.40*clump+.30*crumb+.30*grain+load-.80-.48*(1.-sqrt(sprayLoad));
    // Fine spray reaches beyond the crust on the boot and quarters.
    float scatter=max(tail*(1.-smoothstep(.31,.50,above)),arch);
    level=max(level,grain+.10*crumb-.925-.23*(1.-sprayLoad)-.32*(1.-scatter));
    float edge=min(.14,.018+pixel*2.);
    stuck=smoothstep(-edge,edge,level)*smoothstep(0.,.04,load)*smoothstep(0.,.16,sprayLoad);
    // On drawn cars the same texture also contains lamps, windows and trim.
    #ifdef SPRAY_ART
     stuck*=smoothstep(.40,.47,trim.r)*(1.-smoothstep(.51,.53,trim.r))*(1.-step(.02,trim.g+trim.b));
    #endif
    thickness=stuck*(.002+.008*smoothstep(-.06,.22,level)+.003*grain);
    vec3 crust=mix(vec3(.40,.49,.59),vec3(.81,.87,.94),smoothstep(-.04,.085,level))*(.83+.28*grain);
    diffuseColor.rgb=mix(diffuseColor.rgb,crust,stuck);
    #ifdef STANDARD
     metalnessFactor*=1.-stuck;
    #endif
   }
  }
  // Slope of the crust in view space, so light catches the raised edges as the car turns.
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
  vec3 x=cross(dy,normal),y=cross(normal,dx);
  float area=dot(dx,x);
  vec3 slope=(dFdx(thickness)*x+dFdy(thickness)*y)*sign(area)/max(abs(area),1.e-6);
  normal=normalize(normal-slope*stuck*min(1.,.55/max(.001,length(slope))));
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
