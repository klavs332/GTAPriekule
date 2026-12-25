// The same radiance map feeds the clear coat, metal, glass and optics. It is
// world-aligned, so reflections travel across the panel as the car turns.
// The log encoding in tools/car_probe.mjs leaves room for sunlit highlights.
import * as T from 'three';
import road from '../data/cars/tief_etz.jpg';
import {winter} from './season.js';
import {townAir} from './facade-light.js';
import {ultra} from './device.js';
import {streetShader,streetUniforms} from './street-mirror.js';
import {surfaceShader,withSun} from './car-paint.js';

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

const still=`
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
`;
const shoulder=`
 // Shoulder for sun glints. Compress the peak and retain the hue.
 vec3 rollOff(vec3 c){
  float peak=max(max(c.r,c.g),c.b);
  return c*(peak>.58?(1.-.42/(1.+(peak-.58)*2.381))/peak:1.);
 }
`;

// With ultra graphics the street itself is in the mirror, and the panorama stands in for it until its first pictures are taken.
const reflection=(ultra?streetShader+still.replace('vec3 incident(','vec3 panorama(')+`
 vec3 incident(vec3 r,float blur){return streetOn>.5?streetLight(r,blur):panorama(r,blur);}
`:still)+shoulder+(ultra?surfaceShader:'');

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
   // Powder-coated silver casting, with a polished outer lip. Behind the
   // spokes brake dust and a steep loss of skylight darken the barrel.
   float r=length(carPoint.yz);
   float lip=smoothstep(.214,.227,r)*smoothstep(.068,.106,carPoint.x);
   float daylight=smoothstep(.042,.095,carPoint.x);
   float up=inverseTransformDirection(normal,viewMatrix).y;
   float gleam=smoothstep(.015,.33,ray.y);
   float bright=sin(r*5000.)*(1.-smoothstep(.00045,.0015,fwidth(r)));
   vec3 scatter=incident(ray,6.45);
   vec3 silver=outgoingLight*.56+mix(scatter,env,.22+.52*lip)*(.22+.28*fresnel+.33*lip);
   silver+=nightState[0].w*vec3(.98,.984,1.)*(.04+.135*gleam+.11*smoothstep(-.4,.74,up));
   silver+=nightState[0].w*lip*vec3(.073+.018*bright);
   float core=smoothstep(.038,.057,r)*(1.-smoothstep(.064,.091,r));
   silver*=1.-.14*core;
   float seal=1.-smoothstep(.0003,.0013,abs(r-.0369));
   silver=mix(silver,vec3(.022),.86*seal);
   silver+=nightState[0].w*.3*exp(-abs(r-.0354)*1700.);
   outgoingLight=silver*mix(.115,1.,daylight);
   // The small enamel insert is recessed between the cap and a bolt.
   vec2 p=vec2(-carPoint.y,carPoint.z-.043)*1000.;
   float aa=max(.12,fwidth(p.y));
   float tile=1.-smoothstep(-aa,aa,max(abs(p.x)-8.,abs(p.y)-3.85));
   float u=p.x-.33*p.y;
   if(tile>0.){
    vec3 label=vec3(.009);
    if(u> -7.&&u<-.5)label=u< -4.8?vec3(.08,.44,.74):u< -2.6?vec3(.035,.081,.39):vec3(.72,.02,.036);
    float letter=min(abs(abs(u-3.2)-3.),abs(p.y-1.6*abs(u-3.2)+1.4));
    label=mix(label,vec3(.94),step(-.18,u)*(1.-smoothstep(.55,1.1,letter)));
    outgoingLight=mix(outgoingLight,label*nightState[0].w,tile);
   }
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
   float radius=length(carPoint.yz);
   float turned=sin(radius*2100.)*(1.-smoothstep(.0007,.003,fwidth(radius)));
   outgoingLight=(vec3(.038)+.12*env+.04*outgoingLight)*(.56+.44*smoothstep(.076,.087,radius)+.12*turned);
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
const dusty=(share='1.')=>`
   {float dust=roadDust(carPoint)*${share};outgoingLight=mix(outgoingLight,DUST*daylightHere(face),dust);}`;
if(ultra){
 const heated=coating.glass.match(/#ifndef TOURING[^]*?#endif/)[0];
 Object.assign(coating,{
  paint:'outgoingLight=paintwork(diffuseColor.rgb,reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,carPoint,face,eye,occluded);',
  glass:`
   vec3 dye=vec3(.004,.007,.008);
   ${heated}
   vec4 pane=windowpane(dye*nightState[0].w,face,eye,gl_FrontFacing?.46:.82);
   outgoingLight=pane.rgb;diffuseColor.a=pane.a;
  `,
  chrome:coating.chrome.replace(/outgoingLight=outgoingLight\*\.19[^;]*;/,'outgoingLight=outgoingLight*.08+env*vec3(.80,.815,.83)*(.84+.16*fresnel)+sunGlint(face,eye,.05)*.2;'),
  bright:'outgoingLight=outgoingLight*.08+env*vec3(.80,.815,.83)*(.84+.16*fresnel)+sunGlint(face,eye,.05)*.2;',
  gloss:'outgoingLight=outgoingLight*.9+env*(.045+.955*fresnel)+sunGlint(face,eye,.03)*.02;',
  alloy:'outgoingLight=outgoingLight*.46+env*(.30+.40*fresnel)+sunGlint(face,eye,.18)*.09;',
  clear:'vec4 pane=windowpane(vec3(0.),face,eye,.9);outgoingLight=pane.rgb;diffuseColor.a=pane.a;',
  tail:'outgoingLight=outgoingLight*.91+env*(.06+.72*fresnel*fresnel)+sunGlint(face,eye,.03)*.02;',
  plastic:coating.hardware+dusty('.8'),
  black:coating.black+dusty()
 });
}
const blur={bright:.8,gloss:.5,paint:1.13,glass:.3,chrome:1.,mirror:.25,alloy:2.5,wheel:4.7,rubber:5.7,hardware:3.9,plastic:3.9,rotor:3.8,black:4.,clear:1.,tail:1.75,blinker:1.7};

/** For materials with a shader of their own (bodywork.js): the same surfaces and light, null unless the graphics are ultra. */
export const ultraSurface=ultra?{
 declare:reflection,uniforms:{roadside:{value:probe},...streetUniforms},withSun,
 begin:`streetSpot=cameraPosition-vViewPosition*mat3(viewMatrix);skyBeam=irradiance;
   vec3 face=inverseTransformDirection(normal,viewMatrix),eye=normalize(cameraPosition-streetSpot);`
}:null;

/** Add the part's baked ambient visibility and its surface response. Meshes
 * added by hand can use the same material with the default zero cavity. */
export function finish(m,role,street){
 if(role==='plastic'&&!ultra)role='hardware'; // the dust on it is only drawn with ultra graphics
 const layer=coating[role],before=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.defaultAttributeValues={cavity:[0]};
 if(ultra)street=null;
 if(street)m.defines={...m.defines,LOCAL_REFLECTIONS:1};
 m.customProgramCacheKey=()=>key+'-finish-'+(layer?role:'matte');
 m.onBeforeCompile=(shader,renderer)=>{
  before.call(m,shader,renderer);
  if(layer)shader.uniforms.roadside={value:probe};
  if(street)Object.assign(shader.uniforms,street);
  if(ultra&&layer)Object.assign(shader.uniforms,streetUniforms);
  shader.vertexShader='attribute float cavity; varying float occluded; varying vec3 carPoint;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n occluded=cavity; carPoint=position;');
  shader.fragmentShader='varying float occluded; varying vec3 carPoint;\n'+(ultra&&layer?withSun(shader.fragmentShader):shader.fragmentShader)
   .replace('void main() {',(layer?reflection:'')+'\nvoid main() {')
   .replace('#include <opaque_fragment>',`
    {
     ${layer?`${ultra?`
      streetSpot=cameraPosition-vViewPosition*mat3(viewMatrix);skyBeam=irradiance;
      vec3 face=inverseTransformDirection(normal,viewMatrix),eye=normalize(cameraPosition-streetSpot);`:''}
      vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
      float fresnel=pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),4.);
      ${ultra&&['paint','glass','clear'].includes(role)?'':`vec3 env=incident(ray,${blur[role].toFixed(2)});`}
      ${layer}
      outgoingLight=rollOff(max(vec3(0.),outgoingLight));`:''}
     outgoingLight*=1.-${ultra&&role==='paint'?'.45':'.81'}*occluded;
    }
    #include <opaque_fragment>`);
 };
 return m;
}
