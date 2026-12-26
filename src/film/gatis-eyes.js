import {Vector4} from 'three';

// The iris follows the gaze. The soft shadow cast by the lids stays in the socket.
// Work in eye radii and undo the YXZ eye rotation used in look().
// Tuck just the hidden part of each surface into the socket. When the cheeks
// rise, the smile and squint together can otherwise expose it below the lid.
const underLid=`
 vec3 pEye=normalize(position);
 vec2 sEye=sin(turn),cEye=cos(turn);
 float yEye=pEye.y*cEye.y+pEye.z*sEye.y;
 transformed*=1.-.17*smoothstep(.32,.54,-yEye+.18*lids.y+.12*lids.z);
`;
const socket=`
 float zEye=pEye.z*cEye.y-pEye.y*sEye.y;
 vSocket=vec2(side*(pEye.x*cEye.x+zEye*sEye.x),yEye);
`;

// The fibres come from the same polar texture as the other actors. A dark limbal
// ring, a warm collarette at the pupil, and cool reflected light under the iris.
const iris=`
 // In irisPicture the first 100 rows of 256 cover the iris.
 float r=(1.-vMapUv.y)*(256./100.);
 float aa=clamp(fwidth(r)*.5,.025,.25);
 vec3 texel=texture2D(map,vMapUv).rgb;
 float fibre=smoothstep(.03,.34,texel.g);
 vec3 blue=mix(vec3(.026,.058,.081),vec3(.21,.32,.38),fibre);
 blue+=vec3(.064,.037,.006)*(1.-smoothstep(.43,.64,r))*fibre;
 blue*=irisTint;
 blue*=1.+.42*smoothstep(.05,.29,-vSocket.y);
 blue=mix(blue,vec3(.012,.024,.032),smoothstep(.75,.95,r));
 blue*=.025+.975*smoothstep(.37-aa,.37+aa,r);

 // Approximate the two lid arcs from the blink, squint and vertical gaze shapes.
 float x=vSocket.x-.14,y=vSocket.y;
 float top=.09-.34*x*x+dot(lids,vec4(-.65,-.02,.11,-.21));
 float bottom=-.325+.15*x*x+dot(lids,vec4(0.,.245,.19,-.02));
 float corner=smoothstep(.22,.80,abs(x));
 float shade=(.17+.83*smoothstep(-.025,.27,top-y))*(.39+.61*smoothstep(-.03,.15,y-bottom));
 vec3 white=texel*mix(vec3(.74,.77,.82),vec3(.32,.14,.12),corner);
 diffuseColor.rgb=mix(blue,white,smoothstep(.94-aa,1.04+aa,r))*shade;
`;

const daylight=`
 float eyeLight=1.;
 #if NUM_HEMI_LIGHTS > 0
  eyeLight=clamp(hemisphereLights[0].skyColor.b*.52,.06,1.);
 #endif
`;
// The water at the lower lid catches a thin glimmer between the lashes.
const tear=daylight+`
 float water=(1.-smoothstep(.0,.034,abs(y-bottom-.028)))*smoothstep(.0,.33,r);
 outgoingLight=totalDiffuse+.16*totalSpecular;
 outgoingLight+=vec3(.095,.12,.14)*eyeLight*water*shade*(1.-corner)*smoothstep(.03,.24,top-y);
`;

// The cornea already reflects the environment. The bright edge of the window
// makes a small, sharper catchlight which also moves as the head turns.
const glint=daylight+`
 vec3 ray=reflect(-normalize(vViewPosition),normal);
 float key=distance(ray,normalize(vec3(-.34,.14,.93)));
 float rim=distance(ray,normalize(vec3(.41,.1,.91)));
 outgoingLight+=eyeLight*(vec3(.81,.91,1.)*(1.-smoothstep(.05,.21,key))+
   vec3(.24,.28,.31)*(1.-smoothstep(.02,.13,rim))+
   vec3(.034,.045,.059)*(1.-smoothstep(.16,.56,key)));
`;

export function gatisEyes(eyes,tint=[1,1,1]){
 const lids={value:new Vector4()};
 function shape(s,eye,extra=''){
  Object.assign(s.uniforms,{turn:eye.userData.turn,lids});
  s.vertexShader='uniform vec2 turn;uniform vec4 lids;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+underLid+extra);
 }
 for(const eye of eyes){
  const [ball,wet]=eye.children;
  ball.material.customProgramCacheKey=()=>'actor-gatis-eye';
  ball.material.onBeforeCompile=s=>{
   shape(s,eye,socket);
   s.uniforms.side={value:Math.sign(eye.position.x)};s.uniforms.irisTint={value:tint};
   s.vertexShader='uniform float side;varying vec2 vSocket;\n'+s.vertexShader;
   s.fragmentShader='uniform vec3 irisTint;uniform vec4 lids;varying vec2 vSocket;\n'+s.fragmentShader.replace('#include <map_fragment>',iris).replace('#include <opaque_fragment>',tear+'\n#include <opaque_fragment>');
  };
  wet.scale.z=.945; // keep the raised cornea under the closed lids
 }
 const glass=eyes[0].children[1].material; // both eyes have the same vertical gaze
 glass.customProgramCacheKey=()=>'actor-gatis-cornea';
 glass.onBeforeCompile=s=>{
  shape(s,eyes[0]);
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',glint+'\n#include <opaque_fragment>');
 };
 return w=>lids.value.set(w.blink,w.squint,w.lidUp,w.lidDown);
}
