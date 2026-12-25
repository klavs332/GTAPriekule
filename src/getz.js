import * as T from 'three';
import {GETZ,parkedBody} from './parked-body.js';
import {getzFinish} from './parked.js';
import {buildDash,contactShadow,plain} from './car.js';
import {tachometer} from './specs.js';
import {dimensions} from './vehicle-dimensions.js';
import {ultraSurface} from './car-finish.js';
import {streetShader} from './street-mirror.js';

// The yellow Getz as it was before it ended up in the ditch (src/ditch.js). The body is that very
// wreck, only on its wheels. parkedBody faces +Z and the cars that are driven face -Z.
const RADIUS=.307,TRACK=.714,AXLES=[-1.185,1.27];
/** The body of the wreck turned to face -Z. */
export const getzBody=(far,part='body')=>parkedBody(GETZ,far,part).rotateY(Math.PI);

export function buildGetz(remote=false,phone=false,color){
 const far=remote&&phone,group=new T.Group(),chassis=new T.Group(),cabin=new T.Group();
 const lamps={value:new T.Vector3(.22,.1,0)},into={value:new T.Matrix4()};
 const paint=getzFinish({lamps,into});if(color!=null)paint.color.set(color);
 paint.defines={...paint.defines,NO_SNOW:1};
 if(ultraSurface){
  // The paint of the parked cars, only with the street of the moment in it.
  const before=paint.onBeforeCompile;
  paint.onBeforeCompile=sh=>{
   before(sh);const {roadside,...street}=ultraSurface.uniforms;Object.assign(sh.uniforms,street);
   sh.fragmentShader=streetShader+sh.fragmentShader.replace('vec3 lit=reflectedLight.indirectDiffuse',`streetSpot=cameraPosition-vViewPosition*mat3(viewMatrix);
    if(streetOn>.5)env=streetLight(ray,blur-1.5);
    vec3 lit=reflectedLight.indirectDiffuse`);
  };
 }
 const follow=()=>into.value.copy(chassis.matrixWorld).invert();
 const mesh=(geometry,parent)=>{
  const m=new T.Mesh(geometry,paint);m.castShadow=m.receiveShadow=m.userData.moves=true;m.onBeforeRender=follow;parent.add(m);return m;
 };
 group.add(chassis);chassis.add(cabin);
 const hull=mesh(getzBody(far),cabin);hull.name='Hyundai Getz';hull.userData.hull=true;hull.castShadow=false;
 // Its panels are seen from both sides, so they would speckle themselves with shadow. A copy
 // three centimetres inside them, never drawn itself, casts it instead.
 const inner=getzBody(true).translate(0,-.8,0).scale(.96,.95,.98).translate(0,.8,0);
 const caster=new T.Mesh(inner,new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide}));
 caster.castShadow=caster.userData.moves=caster.userData.hull=true;cabin.add(caster);
 const discs=new Map([-1,1].map(side=>[side,getzBody(far,-side)]));
 const wheels=AXLES.flatMap(z=>[-1,1].map(side=>{
  const pivot=new T.Group(),rolling=new T.Group();pivot.position.set(side*TRACK,RADIUS,z);
  mesh(discs.get(side),rolling).position.x=-side*TRACK;
  pivot.add(rolling);group.add(pivot);
  return {pivot,rolling,front:z<0};
 }));
 const spec={track:TRACK,axles:AXLES,radius:RADIUS,drive:'front',dial:200,revs:tachometer('getz').top};
 const dash=remote?null:buildDash(chassis,{shadow:plain(0x101114),red:plain(0xffce04)},{revs:spec.revs,redline:tachometer('getz').red,speed:spec.dial});
 const {front,rear,half}=dimensions.getz;contactShadow(group,[-front,rear],half,spec);
 return {group,chassis,cabin,dash,wheels,lights:lamps,spec,rearView:rear+.08,paint:paint.color,street:null};
}
