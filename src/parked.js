import * as T from 'three';
import {H,roadHeight} from './height.js';
import {getz,atGetz} from './ditch.js';
import {parking} from './parking.js';
import {winter} from './season.js';
import {light,pick,ultra} from './device.js';
import {directionUV,probe} from './car-finish.js';
import {townAir} from './facade-light.js';
import {GETZ,parkedBody} from './parked-body.js';

// One indexed mesh per car. All bays reuse three shapes at two distances.
// Body colour and registration vary by material, not by geometry.
const paints=[0x71818b,0x26374d,0x859e9f,0xb7bbc1,0x783635,0x343338,0xdedbcf,0x254751,0x89857e,...ultra?[0x9aa1a6,0x1c1e21,0x5b2028,0x2f4a3a,0xa59c86,0x4d5a66,0x8f2a26,0xc9ccce]:[]];
const shapes=new Map(),finishes=new Map();
const seeds=parking.filter(b=>b.used).map(b=>b.seed);
const yellow='GT-2008';
seeds.push(yellow);
let atlas;
function registrations(){
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 canvas.width=288;canvas.height=72*seeds.length;
 c.scale(.75,.75);
 const letters='ABCDEFGHJKLMNPRSTUVZ';
 for(const seed of seeds){
  const number=seed===yellow?yellow:letters[seed%letters.length]+letters[Math.floor(seed/47)%letters.length]+'-'+(1000+(seed*379+1819)%9000);
  c.fillStyle='#e7e5df';c.fillRect(0,0,384,96);
  c.fillStyle='#173883';c.fillRect(0,0,37,96);
  c.textAlign='center';c.font='bold 20px sans-serif';c.fillStyle='white';c.fillText('LV',18,75);
  c.fillStyle='#f8cb42';
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6;c.fillRect(17+10*Math.cos(a),30+10*Math.sin(a),3,3);
  }
  c.fillStyle='#15181c';c.font='bold 77px sans-serif';c.fillText(number,209,75,295);
  for(const x of [49,370]){c.beginPath();c.arc(x,48,3,0,2*Math.PI);c.fill()}
  c.translate(0,96);
 }
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 return t;
}

// What is seen through a window: seats, headrests, the wheel and the dashboard as flat cards inside
// the body, and through the windows of the other side whatever lies behind (alpha).
const cabin=`
vec4 cabin(vec3 p,vec3 d){
 d+=vec3(1e-4);float best=1e3;vec3 c=vec3(.016,.017,.018);
 // The way out of the passenger room.
 vec3 far=(mix(vec3(-.66,.3,-1.62),vec3(.66,1.37,1.02),step(0.,d))-p)/d;float out_=min(far.x,min(far.y,far.z));
 vec3 e=p+d*max(out_,0.);float open=step(.95,e.y)*step(e.y,1.33);
 for(int i=0;i<3;i++){
  float z=i==0?-.22:i==1?-1.12:.62,t=(z-p.z)/d.z;if(t<0.||t>best||t>out_)continue;
  vec3 q=p+d*t;vec2 a=vec2(abs(q.x)-.36,q.y);bool hit=false;
  if(i<2){float w=.235-.10*smoothstep(.84,1.02,a.y);hit=(a.y<1.02&&abs(a.x)<(i==1?.30:w))||(a.y>1.05&&a.y<1.21&&abs(a.x)<.125)||(a.y>=1.02&&a.y<=1.05&&abs(abs(a.x)-.05)<.008);}
  else{float r=length(vec2(q.x-.36,(q.y-.93)*1.1));hit=a.y<.94-.05*q.x*q.x||abs(r-.17)<.016;}
  if(hit){best=t;open=0.;c=vec3(.034,.036,.039)*(.55+.9*smoothstep(.55,1.2,q.y))*(i==2?.6:1.);}
 }
 return vec4(c,open);
}
`;
// `seed` HOME is the one material of all the cars in the yards: every instance brings its own
// colour, and its place in the world picks the plate.
const HOME='home';
function finish(seed){
 if(!finishes.has(seed))finishes.set(seed,coat(seed));
 return finishes.get(seed);
}
/** The Getz that is driven: `lamps` (brake, headlights, reverse) and `into`, the way from the world into its body. */
export const getzFinish=car=>coat(yellow,car);
function coat(seed,car){
 const home=seed===HOME;
 atlas??=registrations();
 const m=new T.MeshPhongMaterial({color:home?0xffffff:seed===yellow?0xffce04:paints[seed%paints.length],vertexColors:true,side:T.DoubleSide,shininess:175,specular:0x313439});
 m.customProgramCacheKey=()=>car?'parked car':home?'parked at home':'parked';
 m.onBeforeCompile=shader=>{
  const index=seeds.indexOf(seed),row=home?0:index<0?seed%seeds.length:index;
  const plateRow=new T.Vector2(1-(row+.97)/seeds.length,.94/seeds.length);
  Object.assign(shader.uniforms,{roadside:{value:probe},plates:{value:atlas},plateRow:{value:plateRow}});
  let pass='varying vec3 vSurface; varying float vHeight;\n',vertex='vHeight=position.y;';
  // The wheels turn, so the shade by height follows the body and not the wheel.
  if(car){
   Object.assign(shader.uniforms,{lamps:car.lamps,into:car.into});
   pass+='varying float vRear;\n';vertex='vec3 fitted=(into*modelMatrix*vec4(position,1.)).xyz;vHeight=fitted.y;vRear=fitted.z;';
  }
  shader.vertexShader=pass+'attribute vec3 surface;\n'+(car?'uniform mat4 into;\n':'')+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n vSurface=surface; '+vertex);
  if(home)shader.vertexShader='varying float vPlate;\n'+shader.vertexShader
   .replace('#include <color_vertex>','vColor=color;\n#ifdef USE_INSTANCING_COLOR\nif(abs(surface.x-1.)<.4)vColor*=instanceColor;\n#endif')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
     vPlate=mod(floor(abs(instanceMatrix[3].x)*3.+abs(instanceMatrix[3].z)*5.),${(seeds.length-1).toFixed(1)});
    #else
     vPlate=0.;
    #endif`);
  if(ultra)shader.vertexShader='varying vec3 vBody,vInto;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vBody=position;
   #ifdef USE_INSTANCING
    mat4 stand=modelMatrix*instanceMatrix;
   #else
    mat4 stand=modelMatrix;
   #endif
   vInto=((stand*vec4(position,1.)).xyz-cameraPosition)*mat3(stand);`);
  shader.fragmentShader=(ultra?'varying vec3 vBody,vInto;\n':'')+pass+directionUV+(home?'varying float vPlate;\n':'')+'uniform sampler2D roadside,plates; uniform vec2 plateRow;\n'+(car?'uniform vec3 lamps;\n':'')+shader.fragmentShader
   .replace('#include <color_fragment>',`
    float role=vSurface.x;
    if(abs(role-1.)>.4)diffuseColor.rgb=vec3(1.);
    #include <color_fragment>
    if(abs(role-5.)<.4)diffuseColor.rgb=texture2D(plates,vec2(vSurface.y,plateRow.x${home?`-floor(vPlate+.5)/${seeds.length}.`:''}+plateRow.y*vSurface.z)).rgb;
   `)
   .replace('void main() {',townAir+(ultra?cabin:'')+'\nvoid main() {')
   .replace('#include <opaque_fragment>',`
    vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
    float rim=pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),4.);
    float blur=role<.5?5.:role>2.5?2.45:1.55;
    vec3 env=radianceAt(roadside,directionUV(normalize(ray*vec3(1.,1.35,1.))),max(blur,log2(1.+130.*length(fwidth(ray)))));
    env=mix(env,vec3(dot(env,vec3(.29,.62,.09))),${winter?'.81':'.32'});
    ${winter?'env=mix(env,vec3(.61,.67,.73),smoothstep(.0,.32,-ray.y));':''}
    float day=nightState[0].w;
    env*=day;
    // The sky and the trees as in the windows of the houses and the paint of the player's car.
    env=mix(env,townSky(ray,.05*blur)*1.12,mix(.45,.86,smoothstep(-.12,.22,ray.y)));
    vec3 lit=reflectedLight.indirectDiffuse+reflectedLight.directDiffuse;
    vec3 flash=reflectedLight.directSpecular;
    if(role<.5)outgoingLight=lit+.048*flash+.002*env;
    else if(role<1.5){
      float up=inverseTransformDirection(normal,viewMatrix).y;
      float shoulder=mix(.47,1.05,smoothstep(-.22,.21,up));
      ${ultra?`// Flakes of metal under a hard, clear coat that mirrors the sky at a low angle.
      float coat=.045+.955*pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),5.);
      vec3 clean=townSky(ray,.02);
      outgoingLight=lit*.74*shoulder*(1.-coat)+clean*coat*.92+.58*flash+diffuseColor.rgb*mix(env,clean,.5)*.42;`
      :'outgoingLight=lit*.78*shoulder+env*(.068+.48*rim)+.58*flash+diffuseColor.rgb*env*.22;'}
    }else if(role<2.5){
      vec3 tint=mix(vec3(.005,.009,.012),vec3(.024,.038,.045),smoothstep(.88,1.33,vHeight));
      ${ultra?`float coat=.05+.95*pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),5.);
      vec3 onward=inverseTransformDirection(-geometryViewDir,viewMatrix);
      vec4 inside=cabin(vBody,normalize(vInto));
      vec3 back=mix(inside.rgb*(day*.9+.02)+tint*day*.4,townSky(onward,.05)*vec3(.40,.47,.44),inside.a);
      outgoingLight=back*(1.-coat)+townSky(ray,.012)*coat*.95+flash*.4;`
      :'outgoingLight=tint*day+lit*.23+env*vec3(.094,.115,.129)*(1.+rim*4.5)+flash*.25;'}
    }else if(role<3.5)outgoingLight=lit*.63+env*(.33+rim*.38)+.54*flash;
    else if(role<4.5){
      float ribs=.05*sin(vSurface.y*185.)*(1.-smoothstep(.005,.022,fwidth(vSurface.y)));
      outgoingLight=lit*(.79+.33*vSurface.z+ribs)+env*(.046+rim*.18)+.32*flash;
    }else if(role<5.5)outgoingLight=lit*.79+.09*flash;
    else{
      // Recessed circular reflector bowl, a dark pupil and the bulb inside.
      vec2 uv=vSurface.yz;
      float r=length(uv),angle=atan(uv.y,uv.x+.00001);
      float facets=.07*cos(24.*angle)*(1.-smoothstep(.09,.31,fwidth(angle)));
      float metal=.185-.154*uv.y+facets+.11*abs(uv.x);
      float lens=mix(.026,metal,smoothstep(.22,.39,r))+.23*(1.-smoothstep(.07,.17,r));
      vec3 bulb=vec3(.96,.91,.82)*exp(-45.*dot(uv-vec2(-.23,.09),uv-vec2(-.23,.09)));
      outgoingLight=(vec3(lens)+bulb*.82)*day+env*.16+flash*.25;
    }
    outgoingLight*=mix(.45,1.,smoothstep(.06,.68,vHeight));
    float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
    if(peak>.63)outgoingLight*=(1.-.37/(1.+(peak-.63)/.37))/peak;
    ${car?`
    if(role>3.5&&role<4.5&&vRear>1.5){
      bool stop=diffuseColor.r>diffuseColor.g*3.;
      if(stop)outgoingLight+=vec3(1.,.03,.02)*lamps.x*(vHeight>.5?.75:.3);
      else if(vHeight>.7)outgoingLight+=vec3(1.,.97,.9)*lamps.z*.8*step(.5,1.-abs(diffuseColor.r-diffuseColor.b)*3.);
    }else if(role>5.5&&vHeight>.45)outgoingLight+=vec3(1.,.95,.84)*lamps.y*(.25+.9*exp(-6.*dot(vSurface.yz,vSurface.yz)));
    `:''}
    #include <opaque_fragment>`);
 };
 return m;
}

function shape(type,far){
 const key=type*2+Number(far);
 if(!shapes.has(key))shapes.set(key,parkedBody(type,far));
 return shapes.get(key);
}

export function parkedCar(seed,far=false){
 // Break up the regularly spaced seeds along the same parking row.
 const type=(Math.floor(seed/4)+Math.floor(seed/29))%3;
 const obj=new T.Mesh(shape(type,far),finish(seed));
 obj.userData.type=type;
 obj.name='Novietots auto';obj.receiveShadow=true;obj.castShadow=!far;
 return obj;
}

/** Shape and paint of the cars in the yards, for instancing. `type` 0 to 2, see parked-body.js. */
export const homeCar=(type,far)=>shape(type,far);
export const homeFinish=()=>finish(HOME);

let resting;
/** Where and how the overturned Getz lies, for its mesh: {x,y,z} and the YXZ angles {pitch,turn,roll}. */
function restingGetz(){
 if(resting)return resting;
 const obj=new T.Object3D(),p=shape(GETZ,true).attributes.position;
 // Roll around the centre of the body so the saved pin and heading stay put.
 const ground=roadHeight(),y=(u,v)=>ground(...atGetz(u,v));
 const pitch=Math.atan2(y(0,-.3)-y(0,.3),.6),turn=Math.PI-getz.dir;
 const roll=Math.PI+Math.atan2(y(-.7,0)-y(.7,0),1.4);
 obj.rotation.set(pitch,turn,roll,'YXZ');
 const point=new T.Vector3(0,.75,0).applyQuaternion(obj.quaternion);
 obj.position.set(getz.x-point.x,0,getz.z-point.z);
 // Let the curved roof settle three centimetres into the soft bank.
 let lift=-Infinity;
 for(let i=0;i<p.count;i++)if(p.getY(i)>1.3){
   point.fromBufferAttribute(p,i).applyQuaternion(obj.quaternion).add(obj.position);
   lift=Math.max(lift,ground(point.x,point.z)-point.y);
 }
 return resting={x:obj.position.x,y:lift-.03,z:obj.position.z,pitch,turn,roll};
}
/** The same place for a car that is driven, which faces -Z: body.rotation.set(pitch,-dir,roll,'YXZ'). */
export function strandedPose(){
 const {x,y,z,pitch,roll}=restingGetz();
 return {x,y,z,dir:getz.dir,pitch:-pitch,roll:-roll};
}
function strandedGetz(){
 const obj=new T.Mesh(shape(GETZ,true),finish(yellow)),{x,y,z,pitch,turn,roll}=restingGetz();
 obj.name='Hyundai Getz 2008';obj.userData.type=GETZ;obj.receiveShadow=true;
 obj.rotation.set(pitch,turn,roll,'YXZ');obj.position.set(x,y,z);
 return obj;
}

export function parked(scene){
 const items=[];
 for(const {used,seed,x,z,c,s} of parking){
   if(!used)continue;
   const obj=parkedCar(seed,true),dir=seed%2?1:-1;
   const y=H(x,z),dx=H(x+c,z+s)-H(x-c,z-s),dz=H(x-s,z+c)-H(x+s,z-c);
   obj.rotation.set(-dir*dz/2,-Math.atan2(s,c)+(dir<0?Math.PI:0),dir*dx/2,'YXZ');
   obj.position.set(x,y-.025,z);scene.add(obj);items.push(obj);
 }
 const getzCar=strandedGetz();
 scene.add(getzCar);items.push(getzCar);
 let lying=true;
 const update=(x,z)=>{
   for(const obj of items){
     const d=(obj.position.x-x)**2+(obj.position.z-z)**2;
     obj.visible=d<260**2&&(lying||obj!==getzCar);obj.castShadow=d<85**2;
     if(obj.visible)obj.geometry=shape(obj.userData.type,d>pick(24,48,48,62)**2);
   }
 };
 /** Before its accident the Getz does not lie in the ditch yet. */
 update.wreck=on=>{lying=getzCar.visible=on};
 return update;
}
