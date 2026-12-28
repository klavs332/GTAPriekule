// zhe_kan, VAZ-2101 1970-1980 (CC BY 4.0). https://sketchfab.com/3d-models/vaz-2101-1970-1980-0118711b3925493a9ed2f07beb79b0f0
//   node tools/car_model.mjs .work/zigulis/zigulis.glb zigulis && node tools/car_ao.mjs zigulis
// The source has the body, the lamps, the cabin and the wheels. Plates, lettering, lamp glass, tyres and the driver's place are
// made in src/zigulis.js. It stands lower than the factory made it, so the body is lifted here; axles and engine are left out.
import * as T from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {joined,loose,share,sleek,thin} from './car_pieces.mjs';
import {split} from './e36.mjs';
// Factory size: 4.073 x 1.611 x 1.440 m, 2.424 m between the axles.
const RADIUS=.289,BASE=2.424,HUBS=[1.16,-1.36],K=BASE/(HUBS[0]-HUBS[1]);
const place=g=>g.rotateY(Math.PI).translate(0,0,(HUBS[0]+HUBS[1])/2).scale(K,1,K);
const WAIST=.925;
const box=g=>{g.computeBoundingBox();return {c:g.boundingBox.getCenter(new T.Vector3()),s:g.boundingBox.getSize(new T.Vector3())}};
/** Paint, rubber and metal: what stands above the waist goes away in the driver's view. */
const halves=(put,role,g)=>{for(const up of [true,false]){const h=split(g,WAIST,-.78,1.60,up);if(h.attributes.position.count)put(up?'cabin':'body',role,mergeVertices(h))}};
/** Without the small plaque of the lettering on the tail, its text is made in src/zigulis.js. */
const bare=g=>share(g,p=>p.z>2.14&&p.z<2.165&&p.x>.24&&p.x<.43&&p.y>.555&&p.y<.585?null:'rest').rest;
function sort(pieces){
 const out=[],put=(group,role,g)=>out.push({part:{group,role},g});
 for(const {name,material:m,g:raw} of joined(pieces)){
  const named=name.replace(/[. ]/g,''); // "Door.001_8"
  if(/^Wheel/.test(named)&&/^(material|Chrom)$/.test(m)){
   // The front wheel on the right serves all four. Its outside looks towards +X.
   const g=place(raw),one=share(g,p=>p.x>0&&p.z<0?'rim':null).rim;
   one.translate(-.6735,-.30,BASE/2).scale(1,K,1);put('wheel',m==='Chrom'?'cap':'rim',thin(one,.0002));continue;
  }
  if(/^(Wheel|Frame|Stab|Number|Registr)/.test(named)&&m!=='Radiator'||m==='Zhiguli')continue;
  const g=place(raw).scale(1,.975,1).translate(0,.052,0);
  if(m==='Paint_body')halves(put,'paint',sleek(g,{edge:.09,reach:.02,fold:18}));
  else if(m==='Light')for(const l of loose(g)){const {c}=box(l);put('body',c.z>0?'tail':Math.abs(c.x)>.7?'amber':c.y>.6?'lamp':'amber',l)}
  else if(m==='Windows_glass')put('cabin','glass',g);
  else if(/^(Interior|Door00[67]|Body00[36])/.test(named))put('cabin',{Interior_4:'lining',Interior_3:'seat',Interior_2:'steel',Mirror:'mirror',Panel:'trim'}[m]||'trim',g);
  else if(m==='Mirror')put('cabin','mirror',g);
  else if(/^Mirror_/.test(named)||/^Wipers/.test(named))put('cabin',m==='Chrom'||m==='Interior_2'?'chrome':'black',g);
  else if(m==='Chrom'||m==='Bump')halves(put,/^Grile/.test(named)?'grille':'chrome',g);
  else if(m==='Radiator'||/^Floor/.test(named))put('body','floor',g);
  else if(m==='Interior_2'){const kept=bare(g);if(kept)put('body','chrome',kept)}
  else halves(put,'black',g);
 }
 for(const x of [-.67,.67])for(const z of [-BASE/2,BASE/2])out.push({name:'hub',part:null,g:new T.BoxGeometry(.2,RADIUS*2,RADIUS*2).translate(x,RADIUS,z)});
 return out;
}
export const zigulis={
 sort,belt:WAIST,cabin:[-.8,1.6],pictures:{},scale:[1,1,1],drop:0,radius:RADIUS,
 ease:{paint:[1,0,.4,.008],glass:[1,0,1,.01],chrome:[1,0,.3,.01],grille:[1,0,.35,.012],black:[1,0,.25,.012],lamp:[1,0,.4,.006],amber:[1,0,.5,.006],tail:[1,0,.5,.006],
  mirror:[1,0,.5,.01],trim:[1,0,.12,.03],lining:[1,0,.3,.02],seat:[1,0,.5,.03],steel:[1,0,.1,.03],floor:[.6,.002,.2,.03],rim:[.8,.0004,.08,.02,.018],cap:[1,0,.3,.006]}
};
