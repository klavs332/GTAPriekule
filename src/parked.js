import * as T from 'three';
import {handOver} from './memory.js';
import {H,roadHeight} from './height.js';
import {getz,atGetz} from './ditch.js';
import {parkedHere} from './pulvera-yard.js';
import {parking} from './parking.js';
import {winter} from './season.js';
import {light,pick,ultra} from './device.js';
import {directionUV,probe} from './car-finish.js';
import {townAir} from './facade-light.js';
import {crushGetz,wreckMarks,wreckFinish} from './getz-wreck.js';
import {coarser} from './coarse.js';
import {GETZ,parkedBody} from './parked-body.js';

// One indexed mesh per car. All bays reuse three shapes at two distances.
// Body colour and registration vary by material, not by geometry.
// Silver and greys lead, then blue, black, white, wine red, the greens and golds of the nineties.
const paints=[0x8d959b,0x1f3048,0xb4b9be,0x111214,0x5c636a,0xdcdbd5,0x6b1f24,0x24443a,0xa39775,0x3f5f80,0x8f2622,0x6f7f86,0x3a3d42];
const shapes=new Map(),finishes=new Map();
const bays=[...parking,...parkedHere];
const seeds=bays.filter(b=>b.used).map(b=>b.seed);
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
 const t=handOver(new T.CanvasTexture(canvas));t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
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
// The depth of a lamp: how far the look moves sideways, in units of `uv`, on its way one metre in.
const lamp=`
vec2 sunk(vec2 uv,vec3 look,vec3 n,out vec3 across,out vec3 upward){
 vec3 px=-dFdx(vViewPosition),py=-dFdy(vViewPosition);vec2 a=dFdx(uv),b=dFdy(uv);
 float det=a.x*b.y-b.x*a.y;det=abs(det)<1e-12?1e-12:det;
 across=(px*b.y-py*a.y)/det;upward=(py*a.x-px*b.x)/det;
 return -vec2(dot(look,across)/max(1e-9,dot(across,across)),dot(look,upward)/max(1e-9,dot(upward,upward)))/max(.4,dot(look,n));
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
/** Moving traffic has independent bulbs even when two cars have identical paint. */
export const trafficFinish=(seed,bulbs)=>coat(seed,null,bulbs);
function coat(seed,car,bulbs){
 const home=seed===HOME,getz=seed===yellow;
 atlas??=registrations();
 const m=new T.MeshPhongMaterial({color:home?0xffffff:seed===yellow?0xffce04:paints[seed%paints.length],vertexColors:true,side:T.DoubleSide,shininess:175,specular:0x313439});
 if(getz)m.userData.wear={value:car?0:3};
 m.customProgramCacheKey=()=>bulbs?'traffic':car?'parked car':getz?'wreck':home?'parked at home':'parked';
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
  if(bulbs){
   shader.uniforms.bulbs=bulbs;
   pass+='varying vec2 vEnd;\n';vertex+='vEnd=position.xz;';
  }
  if(getz){
   Object.assign(shader.uniforms,{wear:m.userData.wear,scars:{value:wreckMarks()}});
   pass+='varying vec3 panel;\n';
   vertex+=car?'panel=vec3(-fitted.x,fitted.y,-fitted.z);':'panel=position;';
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
  shader.fragmentShader=(ultra?'varying vec3 vBody,vInto;\n':'')+pass+(getz?'uniform float wear;uniform sampler2D scars;\n':'')+directionUV+(home?'varying float vPlate;\n':'')+'uniform sampler2D roadside,plates; uniform vec2 plateRow;\n'+(car?'uniform vec3 lamps;\n':bulbs?'uniform vec4 bulbs;\n':'')+shader.fragmentShader
   .replace('#include <color_fragment>',`
    float role=vSurface.x;
    if(abs(role-1.)>.4)diffuseColor.rgb=vec3(1.);
    #include <color_fragment>
    if(abs(role-5.)<.4)diffuseColor.rgb=texture2D(plates,vec2(vSurface.y,plateRow.x${home?`-floor(vPlate+.5)/${seeds.length}.`:''}+plateRow.y*vSurface.z)).rgb;
   `)
   .replace('void main() {',townAir+lamp+(ultra?cabin:'')+'\nvoid main() {')
   .replace('#include <opaque_fragment>',`
    vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
    float rim=pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),4.);
    float blur=role<.5?5.:role>2.5||role<1.5?2.45:1.55;
    vec3 env=radianceAt(roadside,directionUV(normalize(ray*vec3(1.,1.35,1.))),max(blur,log2(1.+130.*length(fwidth(ray)))));
    env=mix(env,vec3(dot(env,vec3(.29,.62,.09))),${winter?'.81':'.32'});
    ${winter?'env=mix(env,vec3(.61,.67,.73),smoothstep(.0,.32,-ray.y));':''}
    float day=nightState[0].w;
    env*=day;
    // Clear lacquer and glass mirror more the lower the angle. A dark car shows the light of the
    // trees and the road, but not their green and brown.
    float coat=pow(1.-clamp(dot(geometryViewDir,normal),.1,1.),5.);
    // The sky and the trees as in the windows of the houses and the paint of the player's car.
    env=mix(env,townSky(ray,.05*blur)*1.12,mix(.45,.86,smoothstep(-.12,.22,ray.y)));
    if(role<1.5)env=mix(env,vec3(dot(env,vec3(.29,.6,.11)))*vec3(.98,1.,1.03),.8);
    vec3 lit=reflectedLight.indirectDiffuse+reflectedLight.directDiffuse;
    vec3 flash=reflectedLight.directSpecular;
    // The disc of the sun and the haze around it, only where the sun reaches.
    #if NUM_DIR_LIGHTS > 0
     float sun=clamp(dot(normalize(directionalLights[0].direction+geometryViewDir),normal),0.,1.);
     sun=pow(sun,60.);
     vec3 d=reflectedLight.directDiffuse,c=diffuseColor.rgb;
     float sunny=max(d.r,max(d.g,d.b))/max(.002,max(c.r,max(c.g,c.b)));
     vec3 glint=vec3(1.,.97,.92)*sunny*(.05*sun+2.4*pow(sun,24.));
    #else
     vec3 glint=vec3(0.);
    #endif
    if(role<.5)outgoingLight=lit+.048*flash+.002*env;
    else if(role<1.5){
      float up=inverseTransformDirection(normal,viewMatrix).y;
      float shoulder=mix(.56,1.05,smoothstep(-.22,.21,up));
      ${ultra?`// Flakes of metal under a hard, clear coat that mirrors the sky at a low angle.
      float hard=.045+.955*pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),5.);
      vec3 clean=townSky(ray,.02);
      outgoingLight=lit*.74*shoulder*(1.-hard)+clean*hard*.92+.3*flash+glint+diffuseColor.rgb*mix(env,clean,.5)*.42;`
      :`float mirror=.065+.75*coat;
      outgoingLight=(lit*.8*shoulder+diffuseColor.rgb*env*.3)*(1.-mirror)+env*mirror+.3*flash+glint;`}
      // A shut line is a dark groove in the middle of its strip. It fades with distance instead of breaking up.
      if(role>1.1){
        float wide=max(fwidth(vSurface.z),.001),z=vSurface.z-.5;
        outgoingLight*=1.-.93*clamp((min(z+.5*wide,.15)-max(z-.5*wide,-.15))/wide,0.,1.);
      }
    }else if(role<2.5){
      // Dark inside, a little lighter towards the headlining.
      vec3 tint=mix(vec3(.004,.006,.007),vec3(.017,.024,.027),smoothstep(.9,1.35,vHeight));
      ${ultra?`float hard=.05+.95*pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),5.);
      vec3 onward=inverseTransformDirection(-geometryViewDir,viewMatrix);
      vec4 inside=cabin(vBody,normalize(vInto));
      vec3 back=mix(inside.rgb*(day*.9+.02)+tint*day*.4,townSky(onward,.05)*vec3(.40,.47,.44),inside.a);
      outgoingLight=back*(1.-hard)+townSky(ray,.012)*hard*.95+flash*.2+glint*.7;`
      :'outgoingLight=tint*day+lit*.07+env*vec3(.95,1.,1.02)*(.085+.85*coat)+flash*.12+glint*.7;'}
    }else if(role<3.5)outgoingLight=lit*.62+mix(env,vec3(dot(env,vec3(.29,.6,.11))),.6)*(mix(.2,.5,smoothstep(.5,.75,diffuseColor.r))+rim*.3)+.54*flash+glint*.3;
    else if(role<4.5){
      float ribs=.05*sin(vSurface.y*185.)*(1.-smoothstep(.005,.022,fwidth(vSurface.y)));
      vec3 inner=lit*(.79+.33*vSurface.z+ribs);
      if(role>4.1){
        // The walls of the housing behind the clear cover, lit on the side that faces the sky.
        vec3 across,upward;
        vec2 uv=vSurface.yz+.03*sunk(vSurface.yz,geometryViewDir,normal,across,upward);
        vec2 brim=smoothstep(vec2(.0),vec2(.05,.13),uv)*smoothstep(vec2(.0),vec2(.05,.13),1.-uv);
        float floor_=1.-smoothstep(.04,.2,uv.y);
        inner=role>4.25?lit*(.16+.2*uv.y+.55*floor_)+env*(.05+.12*floor_)
          :lit*(.42+.34*uv.y+.10*sin(uv.y*75.)*(1.-smoothstep(.02,.08,fwidth(uv.y))));
        inner*=.35+.65*brim.x*brim.y;
      }
      outgoingLight=inner+env*(.045+.75*coat)+.3*flash+glint*.6;
    }else if(role<5.5)outgoingLight=lit*.79+.09*flash;
    else{
      // A polished bowl behind the glass with the bulb in its middle. Both shift as one walks past.
      vec3 across,upward;
      vec2 uv=vSurface.yz;
      vec2 shift=sunk(uv,geometryViewDir,normal,across,upward);
      uv+=.045*shift*(1.-.8*dot(uv,uv));
      float r=length(uv),angle=atan(uv.y,uv.x+.00001);
      vec3 wall=normalize(normal-1.1*(uv.x*normalize(across)+uv.y*normalize(upward)));
      vec3 beam=inverseTransformDirection(reflect(-geometryViewDir,wall),viewMatrix);
      float facets=1.+.22*cos(20.*angle)*smoothstep(.3,.5,r)*(1.-smoothstep(.09,.31,fwidth(angle)));
      bool stained=diffuseColor.r>diffuseColor.b*2.;
      vec3 metal=townSky(beam,.22);
      metal=mix(metal,vec3(dot(metal,vec3(.33))),.6)*(stained?.2+.8*day:.4+.6*day)*facets*(1.-.85*smoothstep(.93,1.06,r));
      vec3 dye=stained?diffuseColor.rgb*1.15:vec3(1.);
      float hole=smoothstep(.3,.2,r),bulb=smoothstep(.17,.09,length(vSurface.yz+.022*shift));
      outgoingLight=(mix(metal*.62,vec3(.02)*day,hole)+bulb*vec3(.55,.54,.5)*day)*dye+env*(.045+.75*coat)+glint*.6;
    }
    outgoingLight*=mix(.5,1.,smoothstep(.06,.6,vHeight));
    float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
    if(peak>.63)outgoingLight*=(1.-.37/(1.+(peak-.63)/.37))/peak;
    ${car?`
    if(role>3.5&&role<4.5&&vRear>1.5){
      bool stop=diffuseColor.r>diffuseColor.g*3.;
      if(stop)outgoingLight+=vec3(1.,.03,.02)*lamps.x*(vHeight>.5?.75:.3);
      else if(vHeight>.7)outgoingLight+=vec3(1.,.97,.9)*lamps.z*.8*step(.5,1.-abs(diffuseColor.r-diffuseColor.b)*3.);
    }else if(role>5.5&&vHeight>.45){
      float core=.25+.9*exp(-6.*dot(vSurface.yz,vSurface.yz));
      if(diffuseColor.r<diffuseColor.b*2.)outgoingLight+=vRear>1.5?vec3(1.,.97,.9)*lamps.z*.8*core:vec3(1.,.95,.84)*lamps.y*core;
      else if(diffuseColor.r>diffuseColor.g*3.)outgoingLight+=vec3(1.,.05,.03)*lamps.x*core;
    }
    `:''}
    ${bulbs?`
    // x is left in the forward-facing (+Z) body. The coloured outer chamber
    // flashes on its own. The distant body only has the larger lenses.
    if(vHeight>.48&&abs(vEnd.y)>1.5&&abs(vEnd.x)>.28&&(abs(role-4.)<.4||role>5.5)){
     float blink=vEnd.x>0.?bulbs.z:bulbs.w;
     float core=role>5.5?.6+1.6*exp(-5.*dot(vSurface.yz,vSurface.yz)):.36;
     if(abs(vEnd.x)>.68&&abs(vHeight-(vEnd.y>0.?.63:.73))<.047&&blink>.0)
      outgoingLight+=vec3(2.4,.53,.012)*blink;
     else if(vEnd.y>0.&&diffuseColor.r<diffuseColor.b*2.)
      outgoingLight+=vec3(1.,.945,.81)*bulbs.y*core;
     else if(vEnd.y<0.&&diffuseColor.r>diffuseColor.g*3.)
      outgoingLight+=vec3(1.,.019,.008)*bulbs.x*core;
    }
    `:''}
    ${getz?wreckFinish:''}
    #include <opaque_fragment>`);
 };
 return m;
}

/** `far` is false, true or 2: the coarse one for the distance. */
function shape(type,far){
 const key=type*3+Number(far);
 if(!shapes.has(key)){
  if(far===2)shapes.set(key,coarser(shape(type,true),.15));
  else{const body=parkedBody(type,far);shapes.set(key,type===GETZ?crushGetz(body,3):body)}
 }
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

/** Metres from which a parked or passing car is the coarse one. */
export const COARSE=pick(45,60,80,110);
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
 for(const {used,seed,x,z,c,s} of bays){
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
     if(obj.visible)obj.geometry=shape(obj.userData.type,d>COARSE**2?2:d>pick(24,48,48,62)**2);
   }
 };
 /** Before its accident the Getz does not lie in the ditch yet. */
 update.wreck=on=>{lying=getzCar.visible=on};
 return update;
}
