// The same radiance map feeds the clear coat, metal, glass and optics. It is
// world-aligned, so reflections travel across the panel as the car turns.
// The log encoding in tools/car_probe.mjs leaves room for sunlit highlights.
import * as T from 'three';
import road from '../data/cars/tief_etz.jpg';
import {winter} from './season.js';
import {townAir} from './facade-light.js';
import {ultra,touch} from './device.js';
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
    // The local capture contains the colours of the screen. Restore some of the
    // sky's intensity and retain fine details from the photograph.
    vec3 street=textureLod(townView,r,max(0.,max(mip,blur)-1.4)).rgb;
    street=mix(pow((street+.055)/1.055,vec3(2.4)),street/12.92,vec3(lessThanEqual(street,vec3(.04045))));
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
/** Paint and window glass in layers, shared with the drawn bodies in bodywork.js. Directions are in view space, p is metres in the car. */
const layers=`
 vec3 mirrored; // what the coat reflects here, for trim painted on the same panel
 // The clear coat is colourless. A blurred wood would dye it and turn black paint olive.
 vec3 coatMirror(vec3 ray,float blur){
  vec3 c=incident(ray,blur);
  float grey=dot(c,vec3(.27,.60,.13));
  // The photograph has a glaring gap between its trees. Doors must not turn white from it.
  c/=1.+.9*max(0.,grey-.30)*(1.-smoothstep(.10,.34,ray.y));
  return mix(c,dot(c,vec3(.27,.60,.13))*vec3(.91,1.,1.08),mix(.68,.12,smoothstep(.06,.40,ray.y)));
 }
 /** sky and sun: the lit colour, glint: the light's own highlight, speck: grain of the flakes. */
 vec3 paintwork(vec3 tint,vec3 sky,vec3 sun,vec3 glint,float speck,vec3 n,vec3 v,vec3 p){
  vec3 ray=inverseTransformDirection(reflect(-v,n),viewMatrix);
  float up=inverseTransformDirection(n,viewMatrix).y,nv=clamp(dot(n,v),0.,1.);
  // Bright and strongly coloured paints are plain, all others carry metal flakes.
  float most=max(tint.r,max(tint.g,tint.b)),hue=most-min(tint.r,min(tint.g,tint.b));
  float metal=1.-.8*max(smoothstep(.54,.68,most),smoothstep(.24,.42,hue));
  float away=1.-nv,fresnel=away*away;fresnel*=fresnel;
  // Low on the flank the mirror shows the road in the car's own shade.
  float shade=(1.-smoothstep(-.55,.03,ray.y))*(1.-smoothstep(.18,.85,p.y));
  vec3 colour=sky*mix(.26,1.12,smoothstep(-.32,.22,up))+sun*mix(.92,.66,metal);
  // Flakes gather light around the mirror direction, so the panel brightens towards the sun and falls off to the side.
  #ifdef PHONE_DRIVER
   // One panorama lookup serves both layers. The broad sky is already in the diffuse light.
   mirrored=coatMirror(ray,.3)*(1.-.72*shade);
   vec3 flakes=tint*(mix(sky,mirrored,.28)*mix(.15,.43,metal)*(.45+.55*nv)+speck);
  #else
   vec3 flakes=tint*(coatMirror(ray,4.6)*mix(.16,.46,metal)*(.45+.55*nv)*(1.-.5*shade)+speck);
  #endif
  #if NUM_DIR_LIGHTS > 0
   float facing=max(0.,dot(n,normalize(directionalLights[0].direction+v)));
   flakes+=sun*metal*(.75*pow(facing,14.)+.9*pow(facing,90.));
  #endif
  #ifdef PHONE_DRIVER
   // A narrow bright shoulder on turned panels and a dark sill still read at a few pixels.
   float coat=${winter?'.055+.68':'.105+.81'}*fresnel+.13*away*away;
   vec3 c=(colour+flakes)*(1.-.64*fresnel)+mirrored*coat+glint*1.7;
   return c*mix(.50,1.04,smoothstep(.15,.83,p.y));
  #else
   mirrored=coatMirror(ray,.35)*(1.-.68*shade);
   vec3 c=(colour+flakes)*(1.-.6*fresnel)+mirrored*(${winter?'.042+.62':'.080+.78'}*fresnel)+glint*1.5;
   return c*mix(.66,1.,smoothstep(.13,.80,p.y));
  #endif
 }
 /** Tinted side and rear windows, colour and opacity. The seats show through what is left. */
 vec4 windowGlass(vec3 glint,vec3 n,vec3 v){
  vec3 ray=inverseTransformDirection(reflect(-v,n),viewMatrix);
  float away=1.-clamp(dot(n,v),0.,1.),fresnel=away*away*away*away;
  #ifdef PHONE_DRIVER
   return vec4(vec3(.003,.007,.010)*nightState[0].w+incident(ray,.55)*vec3(.095,.125,.15)*(1.+fresnel*4.4)+glint*.4,min(.96,.74+.22*fresnel));
  #else
   return vec4(vec3(.005,.009,.011)*nightState[0].w+incident(ray,1.2)*vec3(.075,.090,.110)*(1.+fresnel*5.2)+glint*.34,min(.96,.66+.32*fresnel));
  #endif
 }
`;
/** The same light for materials with a shader of their own: put `shader` before main and set the uniform `roadside`. */
export const surface={shader:reflection+(ultra?'':layers),map:probe};

const coating={
 paint:`
   // Flakes disappear into the base coat at distance.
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
   outgoingLight=paintwork(diffuseColor.rgb,reflectedLight.indirectDiffuse,reflectedLight.directDiffuse,reflectedLight.directSpecular*.95,speck,normal,geometryViewDir,carPoint);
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
   #ifdef PHONE_DRIVER
   // Use the existing sharp reflection, softened towards the top edge by the glass tint.
   outgoingLight=dye*nightState[0].w+env*vec3(.103,.134,.162)*(1.+fresnel*4.1-.24*rim)+reflectedLight.directSpecular*.40;
   diffuseColor.a=gl_FrontFacing?min(.96,.76+.07*back+.09*rim+.26*fresnel+.06*windscreen):.26;
   #else
   vec3 sky=incident(ray,4.2);
   vec3 sheen=mix(env,sky,.62*windscreen);
   outgoingLight=dye*nightState[0].w+sheen*vec3(.077,.092,.116)*(1.+fresnel*4.8)+reflectedLight.directSpecular*.34;
   diffuseColor.a=gl_FrontFacing?min(.96,.71+.075*back+.10*rim+.32*fresnel+.08*windscreen):.26;
   #endif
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
 // For every part of a car of others on a phone, see plain-car.js.
 street:`
   outgoingLight=outgoingLight*look.x+incident(ray,look.w)*(look.y+look.z*fresnel);
   // The frames of the windows on the E46 are of one piece with its chrome, and black.
   if(look.y>.6&&look.y<.7&&carPoint.y>.90&&carPoint.z<1.78)outgoingLight*=.105;
   vec3 glow=vec3(smoothstep(.35,1.,current.x)*step(0.,carPoint.z),smoothstep(.12,.98,current.y)*(burn.g>.5&&burn.b<.9?step(carPoint.z,0.):1.),current.z);
   outgoingLight+=(burn.b>.9?diffuseColor.rgb:burn)*dot(glow,power)*(.7+.6*abs(2.*fract(carPoint.y*24.)-1.)); // the ribs of the glass
  `,
 alloy:'outgoingLight=outgoingLight*.46+env*(.28+.32*fresnel);',
 rim:`
   // The hub and spokes are painted, the turned lip and brake rotor are bare metal.
   float radius=length(carPoint.yz),depth=-carPoint.x;
   float up=dot(normal,viewMatrix[1].xyz);
   vec3 tint=sqrt(diffuseColor.rgb);
   float shine=.25+.52*fresnel;
   vec3 metal=outgoingLight*.82+env*(tint*shine+vec3(.035));
   metal*=mix(.48,1.15,smoothstep(-.8,.65,up));
   if(depth>.415){
    vec2 radial=vec2(dFdx(radius),dFdy(radius));
    float streak=pow(abs(dot(normalize(radial+vec2(.000001)),vec2(.46,.888))),6.);
    float grain=sin(radius*690.)*(1.-smoothstep(.001,.005,fwidth(radius)));
    metal=(outgoingLight*.75+env*tint*.21)*(.48+1.48*streak+.10*grain);
   }else if(radius>.93){
    float glint=pow(abs(dot(normalize(vec2(dFdx(radius),dFdy(radius))+vec2(.000001)),vec2(.33,.944))),6.);
    metal+=tint*(.48*env+glint*.52*nightState[0].w);
   }
   outgoingLight=metal;
  `,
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
const dusty=(share='1.')=>`
   {float dust=roadDust(carPoint)*${share};outgoingLight=mix(outgoingLight,DUST*daylightHere(face),dust);}`;
if(ultra){
 const heated=coating.glass.match(/#ifndef TOURING[^]*?#endif/)[0];
 Object.assign(coating,{
  paint:'outgoingLight=paintwork(diffuseColor.rgb,reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,carPoint,face,eye,occluded);',
  glass:`
   vec3 dye=vec3(.004,.007,.008);
   ${heated}
   vec4 pane=windowpane(dye*nightState[0].w,face,eye,gl_FrontFacing?.46:.82,carPoint);
   outgoingLight=pane.rgb;diffuseColor.a=pane.a;
  `,
  chrome:coating.chrome.replace(/outgoingLight=outgoingLight\*\.19[^;]*;/,'outgoingLight=outgoingLight*.08+env*vec3(.80,.815,.83)*(.84+.16*fresnel)+sunGlint(face,eye,.05)*.2;'),
  bright:'outgoingLight=outgoingLight*.08+env*vec3(.80,.815,.83)*(.84+.16*fresnel)+sunGlint(face,eye,.05)*.2;',
  gloss:'outgoingLight=outgoingLight*.9+env*(.045+.955*fresnel)+sunGlint(face,eye,.03)*.02;',
  alloy:'outgoingLight=outgoingLight*.46+env*(.30+.40*fresnel)+sunGlint(face,eye,.18)*.09;',
  clear:'vec4 pane=windowpane(vec3(0.),face,eye,.9,carPoint);outgoingLight=pane.rgb;diffuseColor.a=pane.a;',
  tail:'outgoingLight=outgoingLight*.91+env*(.06+.72*fresnel*fresnel)+sunGlint(face,eye,.03)*.02;',
  plastic:coating.hardware+dusty('.8'),
  black:coating.black+dusty()
 });
}
const blur={bright:.8,gloss:.5,glass:.3,chrome:1.,mirror:.25,alloy:2.5,rim:2.2,wheel:2.6,rubber:5.7,hardware:3.9,plastic:3.9,rotor:3.8,black:4.,clear:1.,tail:1.75,blinker:1.7};

/** For materials with a shader of their own (bodywork.js): the same surfaces and light, null unless the graphics are ultra. */
export const ultraSurface=ultra?{
 declare:reflection,uniforms:{roadside:{value:probe},...streetUniforms},withSun,
 begin:`streetSpot=cameraPosition-vViewPosition*mat3(viewMatrix);skyBeam=irradiance;
   vec3 face=inverseTransformDirection(normal,viewMatrix),eye=normalize(cameraPosition-streetSpot);`
}:null;

// Remember the finish without changing the model's material names or the shared texture cache.
const roles=touch?new WeakMap():null;
/** Called once on the car being prepared for the driver, never on a peer or a parked copy. */
export function phoneFinish(group){
 // Tighten the tyre contact without changing the map shared with cars of the same size.
 const shade=group.children.find(o=>o.userData.contactShadow);
 if(shade)shade.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   diffuseColor.a*=.8+diffuseColor.a*(1.1-.9*diffuseColor.a);
  `);
 };
 const seen=new Set();
 group.traverse(o=>{
  const m=o.material;
  if(!m||seen.has(m)||!m.isMeshPhongMaterial)return;
  seen.add(m);
  const role=roles?.get(m);
  if(m.userData.body||m.userData.glass||m.userData.finish){
   m.defines={...m.defines,PHONE_DRIVER:1};
  }else if(role==='alloy'||role==='wheel'||role==='rim'){
   m.specular.multiplyScalar(1.22);m.shininess*=.82;
  }else if(role==='rubber'){
   m.color.multiplyScalar(.80);m.specular.multiplyScalar(.75);
  }else if(role==='tail'||role==='blinker'||role==='clear'){
   m.specular.multiplyScalar(1.35);m.shininess*=.78;
   if(role==='tail'&&m.color.r>2*m.color.g)m.color.r*=1.24;
  }
 });
}

/** Add the part's baked ambient visibility and its surface response. Meshes
 * added by hand can use the same material with the default zero cavity. */
export function finish(m,role,street){
 roles?.set(m,role);
 if(role==='glass')m.userData.glass=true;
 // Drawn in two passes it would look for its shaders anew twice in every frame.
 if(role==='glass'||role==='clear')m.forceSinglePass=true;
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
   .replace('void main() {',(layer?reflection+(role==='paint'&&!ultra?layers:''):'')+'\nvoid main() {')
   .replace('#include <opaque_fragment>',`
    {
     ${layer?`${ultra?`
      streetSpot=cameraPosition-vViewPosition*mat3(viewMatrix);skyBeam=irradiance;
      vec3 face=inverseTransformDirection(normal,viewMatrix),eye=normalize(cameraPosition-streetSpot);`:''}
      vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
      float fresnel=pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),4.);
      ${!blur[role]||ultra&&['paint','glass','clear'].includes(role)?'':`vec3 env=incident(ray,${blur[role].toFixed(2)});`}
      ${layer}
      outgoingLight=rollOff(max(vec3(0.),outgoingLight));`:''}
     outgoingLight*=1.-${ultra&&role==='paint'?'.45':'.81'}*occluded;
    }
    #include <opaque_fragment>`);
 };
 return m;
}
