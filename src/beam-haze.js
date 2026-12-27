import * as T from 'three';
import {winter} from './season.js';
import {nightDeclare,nightUniforms} from './night.js';
import {softDepth,takeDepth} from './puffs.js';
// The light of the headlights in the damp evening air, for strong computers. The shader walks along every
// line of sight through the beam and adds up what the haze throws back towards the eye.
export function beamHaze(scene){
 const FAR=46,geo=new T.BufferGeometry(),w=1.25,low=-.62,high=.30;
 // A pyramid from the lamps forward. Only the side towards the eye is drawn, so the bonnet hides what is behind it.
 geo.setAttribute('position',new T.Float32BufferAttribute([-1.1,-.5,0,1.1,-.5,0,1.1,.3,0,-1.1,.3,0,...[[-w,low],[w,low],[w,high],[-w,high]].flatMap(([x,y])=>[x*FAR,y*FAR,-FAR])],3));
 geo.setIndex([0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,3,2,6,3,6,7,0,3,7,0,7,4,1,5,6,1,6,2]);
 const uniforms={...nightUniforms,...softDepth,level:{value:0},road:{value:new T.Vector4()}};
 const mesh=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
  vertexShader:'varying vec3 at;void main(){vec4 p=modelMatrix*vec4(position,1.);at=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:nightDeclare+`uniform highp sampler2D softMap;uniform vec4 softLens,road;uniform float level;varying vec3 at;
  float cloud(vec3 p){return .72+.28*sin(p.x*.55+sin(p.z*.41)*1.7)*sin(p.z*.48+sin(p.x*.33)*1.9+p.y*1.3);}
  void main(){
   vec3 way=at-cameraPosition;float end=60.;way=normalize(way);
   // It ends at the first solid thing, or at least at the road.
   if(softLens.x>0.){
    float d=texelFetch(softMap,ivec2(gl_FragCoord.xy),0).r,z=softLens.x*softLens.y/(softLens.y-d*(softLens.y-softLens.x));
    if(z>softLens.z)end=min(end,z/max(.05,-(viewMatrix*vec4(way,0.)).z));
   }else if(dot(way,road.xyz)<0.)end=min(end,(road.w-dot(cameraPosition,road.xyz))/dot(way,road.xyz));
   vec3 lamp=nightState[3].xyz,ahead=nightState[4].xyz;
   // Nothing is lit behind the lamps.
   float from=dot(cameraPosition-lamp,ahead),speed=dot(way,ahead),begin=0.;
   if(from<.12&&speed>1e-3)begin=(.12-from)/speed;else if(from<.12)discard;
   if(speed<0.)end=min(end,(.12-from)/speed);
   if(end<=begin)discard;
   float jitter=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),sum=0.;
   const float N=14.;float last=begin;
   for(float i=0.;i<N;i++){
    float t=(i+jitter)/N,next=begin+(end-begin)*t*t;
    vec3 p=cameraPosition+way*next;
    sum+=headlight(p,0)*(next-last)*cloud(p)*exp(-max(0.,p.y-lamp.y)*1.5);last=next;
   }
   // Haze throws most of the light onwards, so it is seen best against it.
   float forward=.55+.9*pow(max(0.,-dot(way,ahead)),3.);
   vec3 col=beamColour(0)*(1.-exp(-sum*level*forward));
   gl_FragColor=vec4(col+(jitter-.5)*.006*step(.002,col.r),1.);
  }`}));
 mesh.frustumCulled=false;mesh.renderOrder=3.9;mesh.visible=false;mesh.onBeforeRender=takeDepth;mesh.name='Priekule · gaismas stars';scene.add(mesh);
 const up=new T.Vector3(0,1,0),side=new T.Vector3(),ahead=new T.Vector3(),basis=new T.Matrix4(),above=new T.Vector3(),back=new T.Vector3();
 /** `state` is the first beam in nightState, or null; `ground` the height of the road under the lamps. */
 return (state,ground,night)=>{
  // Suspended powder picks up the dipped beams as soon as the lamps come on.
  const start=winter?.25:.45;
  mesh.visible=!!state&&night>start;if(!mesh.visible)return;
  ahead.fromArray(state,16);side.crossVectors(ahead,up).normalize();above.crossVectors(side,ahead);
  basis.makeBasis(side,above,back.copy(ahead).negate());mesh.quaternion.setFromRotationMatrix(basis);mesh.position.fromArray(state,12);
  uniforms.level.value=(night-start)*(winter?.022:.015);
  uniforms.road.value.set(above.x,above.y,above.z,above.x*state[12]+above.y*ground+above.z*state[14]);
 };
}
