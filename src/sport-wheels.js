import {stockCasting} from './imported.js';
import * as T from 'three';
import {detail} from './bodywork.js';
import {tyre} from './bora.js';
import {bmwBrakes,finishBrake} from './bmw-brakes.js';
import {rubberMap} from './bmw-tyres.js';
import {finish} from './car-finish.js';
import {enamel} from './car.js';

// Lip of the rim, width of the tyre, size of the brakes and the colour of their calipers.
const FIT={gc8:{lip:.245,wide:.97,brake:.86,caliper:0xa01412},gsx:{lip:.249,wide:.95,brake:.84,caliper:0x3a3d40},c5:{lip:.267,wide:1.10,brake:1.02,caliper:0xa81210}};
const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};
/** How each casting is coated, for silver() in cast-wheels.js: rally gold, bright silver and the satin grey of the Z06. */
const coat=(key,rgb)=>({key:'sport-'+key,code:`outgoingLight*=vec3(${rgb});`,spun:`outgoingLight*=vec3(${rgb});`});
const COATS={gc8:coat('gold','1.02,.61,.19'),gsx:coat('silver','.80,.81,.83'),c5:coat('grey','.70,.71,.73')};

/** The disc is baked into the wheel, on the left turned round. Its shader measures it as it was drawn. */
function iron(id){
 const m=finishBrake(finish(noSnow(enamel(0x4a4d50,60,0x474849)),'rotor'),'rotor'),before=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+'-sport-'+id;
 m.onBeforeCompile=(sh,r)=>{before.call(m,sh,r);sh.vertexShader=sh.vertexShader.replace('carPoint=position;',`carPoint=vec3(abs(position.x),position.yz/${FIT[id].brake.toFixed(3)});`)};
 return m;
}
export function wheelMaterials(id,tucked){
 const rubber=tread=>{const m=tucked(noSnow(enamel(0x434446,tread?6:8,tread?0x080808:0x111111)));m.map=rubberMap(tread?'tread':'tyre');return finish(m,'rubber')};
 const alloy=finish(noSnow(enamel(0xb4b8bd,120,0x9a9a9a)),'alloy');alloy.userData.cast=COATS[id];
 return {rubber:rubber(false),tread:rubber(true),alloy,
  rotor:iron(id),caliper:finish(noSnow(enamel(FIT[id].caliper,90,0x3a3a3a)),'gloss')};
}
// Distances along the axle are positive towards the outside of the car.
export function sportsWheel(id,r){
 const {lip,wide,brake}=FIT[id];
 function* wheel(w,s,m,z){
  const low=detail.grid<1,n=low?20:48,rot=[0,0,Math.PI/2],turn=[0,s<0?Math.PI:0,0];
  // Millimetres: the shared tyre runs from 217 at the bead to 305 at the tread.
  const [wall,crown]=tyre(low,v=>lip*1000-4+(v-217)*(r*1000-lip*1000+4)/88,wide);
  w.add(wall,m.rubber,null,turn);w.add(crown,m.tread,null,turn);yield;
  const casting=yield*stockCasting(id,low?1:0);
  w.add(casting,m.alloy,null,turn);
  // The barrel closes the wheel behind the brakes.
  w.add(new T.CylinderGeometry(lip-.004,lip-.004,.13,n,1,true),m.dark,[s*-.035,0,0],rot);
  w.add(new T.CylinderGeometry(lip-.006,lip-.006,.004,n),m.dark,[s*-.075,0,0],rot);
  w.add(bmwBrakes(z>0,low?1:0).rotor.scale(1,brake,brake),m.rotor,null,turn);yield;
 }
 /** It steers with the wheel but does not turn with it. */
 wheel.caliper=(s,z,m)=>{
  const o=new T.Mesh(bmwBrakes(z>0,detail.grid<1?1:0).caliper.scale(1,brake,brake),m.caliper);
  o.name='sport caliper';o.receiveShadow=true;if(s<0)o.rotation.set(Math.PI,Math.PI,0);return o;
 };
 wheel.whole=r;return wheel;
}
