// The same radiance map feeds the clear coat, metal, glass and optics. It is
// world-aligned, so reflections travel across the panel as the car turns.
// The log encoding in tools/car_probe.mjs leaves room for sunlit highlights.
import * as T from 'three';
import road from '../data/cars/tief_etz.jpg';
import {winter} from './season.js';
import {townAir} from './facade-light.js';

export const probe=new T.Texture();
probe.wrapS=T.RepeatWrapping;
export const probeReady=typeof Image==='undefined'?Promise.resolve():new Promise((resolve,reject)=>{
 const img=new Image();
 img.onload=()=>{probe.image=img;probe.needsUpdate=true;resolve()};
 img.onerror=reject;img.src=road;
});

export const directionUV=`
 vec2 directionUV(vec3 d){
  return vec2(atan(d.z,d.x)*.15915494+.216,.5+asin(clamp(d.y,-1.,1.))*.31830989);
 }
 vec3 radianceAt(sampler2D image, vec2 uv, float level){
  return (exp2(8.*textureLod(image,uv,level).rgb)-1.)*.0625;
 }
`;

const reflection=`
 uniform sampler2D roadside;
 #ifdef LOCAL_REFLECTIONS
  uniform samplerCube townView;
  uniform bool useTownView;
 #endif
 ${directionUV}
 ${townAir}
 vec3 incident(vec3 r,float blur){
  // Derivatives of the direction avoid a dark mip seam at the panorama wrap.
  float mip=log2(max(length(fwidth(r))*140.,1.));
  vec3 d=normalize(r*vec3(1.,1.45,1.));
  vec3 c=radianceAt(roadside,directionUV(d),max(mip,blur));
  // Diffuse skylight scattered by the lower atmosphere.
  c=mix(c,vec3(dot(c,vec3(.26,.64,.1))),.31);
  c+=vec3(.19,.235,.3)*smoothstep(-.075,.41,d.y);
  #ifdef LOCAL_REFLECTIONS
   if(useTownView){
    // The local capture contains linear display colours. Restore some of the
    // sky's intensity and retain fine details from the photograph.
    vec3 street=textureLod(townView,r,max(0.,max(mip,blur)-1.4)).rgb;
    float sky=smoothstep(.43,.88,street.b)*smoothstep(-.02,.16,r.y);
    c=mix(c,street*(1.3+1.18*sky),.84);
   }
  #endif
  ${winter?`float l=dot(c,vec3(.29,.55,.16));
   c=mix(vec3(l)*vec3(.83,.94,1.),vec3(.61,.67,.73),smoothstep(.0,.32,-r.y));`:''}
  #if NUM_HEMI_LIGHTS > 0
   c*=clamp(hemisphereLights[0].skyColor.b*.58,.0,1.05);
  #endif
  // The same sky and trees as in the windows of the houses. The photograph is of another road and
  // only adds its fine detail. A parked car already mirrors the real street.
  float ours=mix(.45,.86,smoothstep(-.12,.22,r.y))*mix(.6,1.,smoothstep(.5,2.5,blur));
  #ifdef LOCAL_REFLECTIONS
   if(useTownView)ours=0.;
  #endif
  if(ours>0.)c=mix(c,townSky(r,.05*blur)*1.12,ours);
  return c;
 }
 // Shoulder for sun glints. Compress the peak and retain the hue.
 vec3 rollOff(vec3 c){
  float peak=max(max(c.r,c.g),c.b);
  return c*(peak>.58?(1.-.42/(1.+(peak-.58)*2.381))/peak:1.);
 }
`;

const coating={
 paint:`
   // Broad colour from metallic pigment beneath a much tighter, colourless
   // dielectric reflection. Flakes disappear into the base coat at distance.
   float up=inverseTransformDirection(normal,viewMatrix).y;
   float facing=smoothstep(-.32,.22,up);
   vec3 base=reflectedLight.indirectDiffuse*mix(.24,1.12,facing)+reflectedLight.directDiffuse*.78;
   vec3 metal=incident(ray,4.6);
   #ifdef GOLF_METALLIC
    // Break up the diagonal moiré on the broad silver hatch. Metal
    // flakes reflect the available light and vanish below pixel size.
    vec3 grain=fract(floor(carPoint*1850.)*vec3(.1031,.1030,.0973));
    grain+=dot(grain,grain.yzx+33.33);
    float flake=fract((grain.x+grain.y)*grain.z);
    float speck=(flake-.5)*.094*clamp(irradiance.g*.5,0.,1.)
                 *(1.-smoothstep(.0003,.0013,length(fwidth(carPoint))));
   #else
    float flake=fract(52.982*fract(dot(floor(carPoint*1850.),vec3(.06711,.00584,.02773))));
    float speck=(flake-.5)*.24*(1.-smoothstep(.001,.005,length(fwidth(carPoint))));
   #endif
   float low=smoothstep(.15,.83,carPoint.y);
   vec3 tint=diffuseColor.rgb*(metal*.35+speck);
   vec3 coat=env*(.092+.50*fresnel)+reflectedLight.directSpecular*.95;
   outgoingLight=(base+tint+coat)*mix(.69,1.,low);
  `,
 glass:`
   // A smoky green laminated edge, with more reflection at glancing angles.
   float rim=smoothstep(1.21,1.37,carPoint.y);
   float back=step(1.32,carPoint.z);
   vec3 dye=vec3(.006,.014,.017)*(1.-.5*rim);
   #ifndef TOURING
   if(carPoint.z>1.31){
    float row=carPoint.y*56.;
    float trace=1.-smoothstep(.018,.056,abs(fract(row)-.5));
    dye+=vec3(.046,.025,.014)*trace*(1.-smoothstep(.14,.41,fwidth(row)));
   }
   #endif
   float windscreen=1.-smoothstep(-.55,-.19,carPoint.z);
   vec3 sky=incident(ray,4.2);
   vec3 sheen=mix(env,sky,.62*windscreen);
   outgoingLight=dye*nightState[0].w+sheen*vec3(.077,.092,.116)*(1.+fresnel*4.8)+reflectedLight.directSpecular*.34;
   diffuseColor.a=gl_FrontFacing?min(.96,.71+.075*back+.10*rim+.32*fresnel+.08*windscreen):.26;
  `,
 chrome:`
   outgoingLight=outgoingLight*.19+env*(.68+.27*fresnel)+reflectedLight.directSpecular*.36;
   // The leading edges of the fins are satin, set back from the bright
   // kidney surround. The whole face used to read as solid chrome.
   if(carPoint.z< -1.84&&abs(carPoint.x)<.324&&carPoint.y>.515&&carPoint.y<.697){
    float u=carPoint.x-.0013;
    float depth=carPoint.z+1.9715-.205*(carPoint.y-.525)-.122*u*u;
    float fins=smoothstep(.001,.004,depth);
    outgoingLight*=mix(1.,.245,fins);
    outgoingLight+=nightState[0].w*vec3(.10,.12,.145)*(1.-fins);
   }
   if(carPoint.y>.90&&carPoint.z<1.78)outgoingLight*=.105;
  `,
 mirror:'outgoingLight=env*.72;',
 alloy:'outgoingLight=outgoingLight*.46+env*(.28+.32*fresnel);',
 wheel:`
   // Cast silver under a clear coat. rimDeep and the axes come from src/cast-wheels.js.
   float deep=rimDeep(carPoint),radius=length(carPoint.yz),day=nightState[0].w;
   vec3 out_=normalize(rimOut),above=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
   float facing=abs(dot(normal,normalize(rimAxle))),up=dot(normal,above);
   // Little daylight gets into the well, and what does falls on its lower half.
   float well=smoothstep(.010,.072,deep),lit=.5-.5*dot(out_,above);
   float lip=smoothstep(rimForm.x*.925,rimForm.x*.955,radius)*(1.-smoothstep(.004,.016,deep));
   // Real castings are gently crowned: the upper half mirrors the sky, the lower one the road.
   vec3 crown=incident(normalize(ray+.62*radius/rimForm.x*inverseTransformDirection(out_,viewMatrix)),3.4);
   vec3 metal=outgoingLight*.58+crown*(.22+.12*facing)+env*(.09+.62*fresnel);
   #ifdef SPUN
    metal=outgoingLight*.58+crown*.31;
   #endif
   metal*=mix(.44,1.14,smoothstep(-.85,.8,up))*mix(.55,1.,smoothstep(.12,.86,facing))*(.92+.16*lit);
   // The lip is turned on a lathe: the sky draws a broad streak across its fine grooves.
   float streak=pow(abs(dot(out_,normalize(vec3(.30,.92,.24)))),5.);
   float lathe=sin(radius*5000.)*(1.-smoothstep(.00045,.0015,fwidth(radius)));
   metal=mix(metal,outgoingLight*.36+env*.36+crown*.34+day*(.04+.19*streak+.02*lathe),lip);
   outgoingLight=metal*mix(1.,.06+.17*lit,well);
  `,
 rubber:`
   // Scattered light on the rounded sidewall and a softer, dustier crown.
   float r=length(carPoint.yz);
   float block=smoothstep(.302,.318,r);
   float raised=smoothstep(.008,.045,diffuseColor.g);
   float sky=smoothstep(-.2,.7,ray.y);
   float ring=sin(2150.*r+1.6*sin(517.*r))*(1.-smoothstep(.0008,.0029,fwidth(r)));
   float scuff=smoothstep(.256,.284,r)*(1.-smoothstep(.286,.307,r));
   vec3 reflected=mix(env,vec3(dot(env,vec3(.29,.62,.09))),.84);
   outgoingLight+=raised*(reflected*(.018+.056*fresnel)+vec3(.004+.014*sky+.005*block));
   outgoingLight*=.92+.08*sky+.045*ring*scuff;
  `,
 hardware:'outgoingLight=outgoingLight*.62+env*(.07+.097*fresnel);',
 rotor:`
   // Turned iron in the shade of the rim. The streak of light is fixed to the world: its direction
   // is the slope of the radius on the screen, so it does not turn with the disc.
   float radius=length(carPoint.yz),foot=fwidth(radius);
   vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),n1=cross(py,normal),n2=cross(normal,px);
   vec3 out_=normalize((n1*dFdx(radius)+n2*dFdy(radius))*sign(dot(px,n1))+vec3(0.,0.,1e-6));
   float streak=pow(abs(dot(out_,normalize(vec3(.36,.88,.18)))),6.);
   float turned=sin(radius*2100.)*(1.-smoothstep(.0007,.003,foot))+.6*sin(radius*690.)*(1.-smoothstep(.002,.008,foot));
   float swept=smoothstep(.074,.080,radius);
   outgoingLight=(vec3(.012)*nightState[0].w+.13*env+.10*outgoingLight)*mix(.42,.62+1.5*streak+.10*turned,swept);
  `,
 black:`
   float grille=(1.-step(-1.949,carPoint.z))*(1.-step(.401,carPoint.y));
   outgoingLight=outgoingLight*(1.+grille)+env*(.013+.09*fresnel);
   // Light skims the wire edges, while the radiator remains in shadow.
   if(grille>.5&&abs(carPoint.x)<.36){
    float front=1.-smoothstep(-2.024,-1.969,carPoint.z);
    outgoingLight*=.22+.78*front;
    outgoingLight+=nightState[0].w*.034*front*max(0.,inverseTransformDirection(normal,viewMatrix).y);
   }
  `,
 clear:'outgoingLight=outgoingLight*.14+env*(.37+fresnel);',
 tail:'outgoingLight=outgoingLight*.91+env*(.019+.1*fresnel);',
 blinker:'outgoingLight=outgoingLight*.67+env*(.051+.16*fresnel);'
};
const blur={paint:1.13,glass:.3,chrome:1.,mirror:.25,alloy:2.5,wheel:2.6,rubber:5.7,hardware:3.9,rotor:3.8,black:4.,clear:1.,tail:1.75,blinker:1.7};

/** Add the part's baked ambient visibility and its surface response. Meshes
 * added by hand can use the same material with the default zero cavity. */
export function finish(m,role,street){
 const layer=coating[role],before=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.defaultAttributeValues={cavity:[0]};
 if(street)m.defines={...m.defines,LOCAL_REFLECTIONS:1};
 m.customProgramCacheKey=()=>key+'-finish-'+(layer?role:'matte');
 m.onBeforeCompile=(shader,renderer)=>{
  before.call(m,shader,renderer);
  if(layer)shader.uniforms.roadside={value:probe};
  if(street)Object.assign(shader.uniforms,street);
  shader.vertexShader='attribute float cavity; varying float occluded; varying vec3 carPoint;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n occluded=cavity; carPoint=position;');
  shader.fragmentShader='varying float occluded; varying vec3 carPoint;\n'+shader.fragmentShader
   .replace('void main() {',(layer?reflection:'')+'\nvoid main() {')
   .replace('#include <opaque_fragment>',`
    {
     ${layer?`
      vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
      float fresnel=pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),4.);
      vec3 env=incident(ray,${blur[role].toFixed(2)});
      ${layer}
      outgoingLight=rollOff(max(vec3(0.),outgoingLight));`:''}
     outgoingLight*=1.-.81*occluded;
    }
    #include <opaque_fragment>`);
 };
 return m;
}
