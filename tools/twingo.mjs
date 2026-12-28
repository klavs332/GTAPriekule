// GraveDiggerMonsterTruck, Renault Twingo (CC BY 4.0). https://sketchfab.com/3d-models/renault-twingo-a96fb412e30f450c864f74e2124ac2de
//   node tools/car_model.mjs .work/twingo/twingo.glb twingo && node tools/car_ao.mjs twingo
// The body, the lamps and what shows of the cabin. Its big alloy wheels, brakes, plates and picture are left out: the small
// wheels with their covers, the plates, the lamp glass and the driver's place are made in src/twingo.js.
import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {joined,loose,sleek} from './car_pieces.mjs';
import {split} from './e36.mjs';
// Factory size: 3.433 x 1.630 x 1.423 m, 2.340 m between the axles. The source is in centimetres, its axles a little too far apart.
const RADIUS=.262,BASE=2.340,HUBS=[-112.93,125.64],K=BASE/(HUBS[1]-HUBS[0]);
const WAIST=.900;
function place(g){
 g.translate(0,.34,-(HUBS[0]+HUBS[1])/2).scale(.01,.01,K);
 // The overhangs get back the length that the wheelbase lost.
 const p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),o=Math.abs(z)-BASE/2;if(o>0)p.setZ(i,Math.sign(z)*(BASE/2+o*1.065))}
 return g;
}
const box=g=>{g.computeBoundingBox();return {c:g.boundingBox.getCenter(new T.Vector3()),s:g.boundingBox.getSize(new T.Vector3())}};
const halves=(put,role,g)=>{for(const up of [true,false]){const h=split(g,WAIST,-1.05,1.75,up);if(h.attributes.position.count)put(up?'cabin':'body',role,mergeVertices(h))}};
function sort(pieces){
 const out=[],put=(group,role,g)=>out.push({part:{group,role},g});
 for(const {material:m,g:raw} of joined(pieces)){
  if(/^object_(0|1|13|14)$/.test(m))continue; // tyres, rims and brakes
  const g=place(raw);
  if(m==='object_15'||m==='object_17'){
   // The rings for towing are not painted.
   const body=[],rings=[];for(const l of loose(g)){const {c,s}=box(l);(c.y<.5&&s.length()<.14?rings:body).push(l)}
   for(const l of rings)put('body','black',l);
   halves(put,'paint',sleek(mergeGeometries(body),{edge:.05,reach:.055,fold:20,times:3}));
  }
  else if(m==='object_11')put('cabin','glass',g);
  else if(m==='object_18')for(const l of loose(g)){const {c}=box(l);if(Math.abs(c.x)>.35)put('body',c.z>0?'tail':'lamp',l)} // without its plates
  else if(m==='object_19')for(const l of loose(g)){const {c}=box(l);put(c.y>.86?'cabin':'body',Math.abs(c.x)>.7&&c.y>.86?'mirror':Math.abs(c.x)>.7?'amber':'chrome',l)}
  else if(m==='object_16')for(const l of loose(g)){
   const {c,s}=box(l);if(s.y>.3&&s.x<.2&&s.z<.2&&c.y>1.1)continue; // the aerial, thinner than a pixel
   c.y>.86?put('cabin','plastic',l):put('body','plastic',l);
  }
  else if(m==='object_4')put('cabin','black',g);
  else if(m==='object_3')put('body','amber',g);
  else if(m==='object_2')put('body','black',g);
  else if(/^object_(5|6|7|8)$/.test(m))put('cabin',{object_5:'trim',object_6:'seat',object_7:'dash',object_8:'dash'}[m],g);
  else put('body','floor',g);
 }
 for(const x of [-.70,.70])for(const z of [-BASE/2,BASE/2])out.push({name:'hub',part:null,g:new T.BoxGeometry(.2,RADIUS*2,RADIUS*2).translate(x,RADIUS,z)});
 return out;
}
export const twingo={
 sort,belt:WAIST,cabin:[-1.05,1.75],pictures:{},scale:[1,1,1],drop:0,radius:RADIUS,
 ease:{paint:[1,0,.4,.008],glass:[1,0,.6,.01],plastic:[1,0,.22,.012],black:[1,0,.3,.012],lamp:[1,0,.6,.006],amber:[1,0,.4,.006],tail:[1,0,.6,.006],chrome:[1,0,.5,.006],
  mirror:[1,0,.6,.01],trim:[1,0,.2,.03],seat:[1,0,.3,.03],dash:[1,0,.2,.03],floor:[1,0,.4,.03]}
};
