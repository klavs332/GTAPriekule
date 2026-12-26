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

// The portrait camera can come right up to the face. The iris sits back
// from the clear cap. Looking across it shifts the centre more than the rim.
const portraitView=`
 vec3 toLens=normalize((cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix));
 vIris=position.xy/.00747-.086*toLens.xy*(1.-smoothstep(.05,.46,length(pEye.xy)));
`;

const portraitIris=`
 vec3 texel=texture2D(map,vMapUv).rgb;
 float r=length(vIris)*1.045;
 float aa=clamp(.55*fwidth(r),.045,.27);
 float detail=1.-smoothstep(.075,.23,aa);
 // Larger radial bundles below the fine fibres are still visible a few
 // steps away. The uneven collarette throws a thin shade on its outer edge.
 float theta=6.2831853*vMapUv.x;
 float spokes=sin(21.*theta+1.3*sin(7.*theta)+.8*r);
 float fine=sin(43.*theta+1.6*spokes+1.9*r);
 float fibre=clamp(.12+2.13*texel.g+.077*spokes*detail+.037*fine*detail,.0,1.);
 float collar=r-.53-.034*spokes*detail;
 vec3 colour=irisTint*mix(vec3(.029,.034,.036),vec3(.237,.286,.303),fibre);
 colour+=irisTint*vec3(.069,.034,.009)*(1.-smoothstep(-.12,.025,collar));
 colour*=1.-.21*exp(-pow2((collar-.042)/.047))*detail;
 colour*=1.+.33*smoothstep(.02,.30,-vSocket.y);
 colour=mix(colour,.042*irisTint+vec3(.009),smoothstep(.74,1.,r));
 colour=mix(vec3(.0019,.0015,.0013),colour,smoothstep(.408-aa,.408+aa,r));

 // Occlusion from the upper lid is strongest at the edge, with the
 // inner canthus warmer and darker than the temporal corner.
 float x=vSocket.x-.14,y=vSocket.y;
 float top=.09-.34*x*x+dot(lids,vec4(-.65,-.02,.11,-.21));
 float bottom=-.325+.15*x*x+dot(lids,vec4(0.,.245,.19,-.02));
 float corner=smoothstep(.21,.83,abs(x));
 float inner=1.-smoothstep(-.83,-.4,x);
 // At the two corners the lids block much of the same light. Avoid
 // multiplying two deep shadows into a black line along the wet edge.
 float upper=.22+.78*smoothstep(-.067,.26,top-y);
 float lower=.48+.52*smoothstep(-.05,.155,y-bottom);
 float shade=mix(upper*lower,min(upper,lower),.72);
 // The refracted edge of the iris does not coincide with the edge on
 // the atlas. Use clean sclera here so the dark rim is painted only once.
 vec3 sclera=mix(vec3(.626,.567,.518),texel,smoothstep(1.06,1.26,r));
 vec3 white=sclera*mix(vec3(.63,.65,.66),vec3(.43,.26,.23),corner);
 white=mix(white,vec3(.33,.145,.116),inner*.63);
 diffuseColor.rgb=mix(colour,white,smoothstep(.91-aa,1.08+aa,r))*shade;
`;

// The tear meniscus near the lower lash line reflects only a sliver of
// the key light. Band limit the edge before pulling out to a full figure.
const portraitTear=`
 float edge=y-bottom-.039+.007*sin(11.*x);
 float soft=clamp(fwidth(edge),.018,.18);
 float film=(1.-smoothstep(.005,.017+.65*soft,abs(edge)))*(.038/(soft+.019));
 float flashes=exp(-pow2((x-.19)/.19))+.62*exp(-pow2((x+.48)/.12));
 outgoingLight=totalDiffuse+.082*totalSpecular;
 outgoingLight+=vec3(.23,.187,.143)*film*flashes*smoothstep(.065,.24,top-y);
`;

// A warm strip light and the much fainter panes across the workshop.
// Preserve the moving specular response, suppressing the pinprick at grazing angles.
const portraitGlint=`
 vec3 ray=reflect(-normalize(vViewPosition),normal);
 vec2 pane=abs(ray.xy-vec2(.31,.17));
 float soft=clamp(.45*length(fwidth(ray.xy)),.025,.20);
 float box=1.-smoothstep(-.014,soft,max(pane.x-.119,pane.y-.064));
 float key=1.-smoothstep(.012,.13+soft*.4,length(pane));
 float glass=exp(-pow2((ray.x+.41)/.21)-pow2((ray.y-.12)/.125));
 float sky=smoothstep(.50,.96,ray.z);
 outgoingLight=min(outgoingLight*.28,vec3(.17));
 outgoingLight+=sky*(vec3(1.,.945,.84)*(.41*box+.59*key)+vec3(.047,.051,.052)*glass);
`;

// Without a portrait tint the story scenes retain the original eye shaders.
export function gatisEyes(eyes,tint){
 const lids={value:new Vector4()},portrait=!!tint;
 function shape(s,eye,extra=''){
  Object.assign(s.uniforms,{turn:eye.userData.turn,lids});
  s.vertexShader='uniform vec2 turn;uniform vec4 lids;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+underLid+extra);
 }
 const vary='varying vec2 vSocket;\n'+(portrait?'varying vec2 vIris;\n':'');
 for(const eye of eyes){
  const [ball,wet]=eye.children;
  ball.material.customProgramCacheKey=()=>portrait?'team-eye':'actor-gatis-eye';
  ball.material.onBeforeCompile=s=>{
   shape(s,eye,socket+(portrait?portraitView:''));
   s.uniforms.side={value:Math.sign(eye.position.x)};s.uniforms.irisTint={value:tint??[1,1,1]};
   s.vertexShader='uniform float side;'+vary+s.vertexShader;
   s.fragmentShader='uniform vec3 irisTint;uniform vec4 lids;'+vary+s.fragmentShader
    .replace('#include <map_fragment>',portrait?portraitIris:iris)
    .replace('#include <opaque_fragment>',(portrait?portraitTear:tear)+'\n#include <opaque_fragment>');
  };
  wet.scale.z=.945; // keep the raised cornea under the closed lids
 }
 const glass=eyes[0].children[1].material; // both eyes have the same vertical gaze
 if(portrait)glass.roughness=.16;
 glass.customProgramCacheKey=()=>portrait?'team-cornea':'actor-gatis-cornea';
 glass.onBeforeCompile=s=>{
  shape(s,eyes[0]);
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',(portrait?portraitGlint:glint)+'\n#include <opaque_fragment>');
 };
 return w=>lids.value.set(w.blink,w.squint,w.lidUp,w.lidDown);
}
