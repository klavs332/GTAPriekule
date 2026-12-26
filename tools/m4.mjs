// 3D Cars Studio (3DC_STUDIO), Bmw M4 F82 (CC BY 4.0).
// https://sketchfab.com/3d-models/bmw-m4-f82-5d392c37794441d19c65fb1a5acbb19e
//   node tools/car_model.mjs .work/m4/m4.glb m4 && node tools/car_ao.mjs m4
// The source has 1.9 million triangles, its nose points to +Z and the wheel is on the left. Half of the lamps
// have an inside only on one side; it is mirrored. The driver's place is a copy of the cabin, see `inside`.
import * as T from 'three';
import {joined,loose,mirrored,share,sleek,thin} from './car_pieces.mjs';
import {seenByDriver} from './car_seen.mjs';
const MID=.0585,HUBS=[[.3475,1.3375],[.350,-1.5515]],EYE=[.444,1.14,-.47];
const number=name=>/^object_0$/.test(name)?0:+/object\.(\d+)/.exec(name)[1];
// The wheel at the front on the side of the passenger is the one for all four.
const WHEEL={105:'rim',111:'face',108:'bell',109:'bolt'},CALIPER={115:['caliper',0],113:['caliperRear',1]};
const DROP=new Set([35,69,75,77,116,117,118, 32,33, 85,92,99,106]); // badges, plate lamps, both screens: drawn by the game
const ONE_SIDED=new Set([25,120,121,122,123]);

/** Where a piece of the outside goes, or null. No group: split at the belt line. */
function outside(n,material,c){
 switch(material){
  case 'body_001':return {role:'paint'};
  case 'carbon_001':return n===11?{role:'carbon'}:null;
  case 'black_001':case 'black_m_005':case 'black_m_004':case 'black_m_006':case 'black_m_007':return {role:'black'};
  case 'd_glass_002':return {group:'cabin',role:'glass'};
  case 'glass_001':case 'o_glass_001':return {group:'body',role:'clear'};
  case 'o_glass_001.001':case 'o_glass_001.002':return {group:'cabin',role:'mirror'};
  case 'r_glass_001':return {group:'body',role:'tail'};
  case 'chrome_010':return n===43?{group:'body',role:'bed'}:null;
  case 'chrome_010.004':return {group:'body',role:'strip'};
  case 'Material':return {group:'body',role:'reverse'};
  case 'chrome_010.002':case 'chrome_010.003':return {group:'body',role:'ring'};
  case 'chrome_010.005':return {group:'body',role:'pipe'};
  case 'chrome_010.006':case 'chrome_010.007':case 'silver_001':return {group:'body',role:'black'};
  case 'chrome_010.012':case 'chrome_010.013':case 'Material.003':return {group:'body',role:'headlight'};
  case 'chrome_010.001':case 'chrome_010.014':case 'Material.001':case 'Material.002':case 'Material.004':case 'Material.005':case 'Material.006':case 'Material.007':return {group:'body',role:'reflector'};
  case 'mpower_m_001':return {group:'body',role:'chrome'};
 }
 if(n===24&&(c.z>.85||c.z<-1.9||c.y<.9&&Math.abs(c.x-MID)>.86))return {group:'body',role:'black'}; // grilles and the gills in the wings
 return null;
}
/** The surface a piece of the cabin has for the driver. */
function surface(n,material,c,s){
 if(c.x>.2&&c.x<.68&&c.y>.72&&c.z>.06&&c.z<.255&&s.x<.45&&s.z<.25&&![24,53,66,52].includes(n))
  return n===56?'keys':/^(silver|chrome)/.test(material)?'spoke':n===57?'pad':'steer';
 if(n===28)return c.y>1.2?'lens':'satin';
 if(n===31)return 'panel';
 if(n===53)return 'inlay';
 if(n===54||n===6||n===20)return 'leather';
 if(n===4||n===18)return 'door';
 if(n===39||n===68)return 'lining';
 if(n===62||n===63)return 'console';
 if(/^(chrome|silver)/.test(material))return 'satin';
 return 'dash';
}
/** What the driver may see from his seat, in more detail than what shows through the glass. */
function inside(role,g,out){
 const parts=share(g,m=>{
  // The dashboard is ragged below the windscreen; m4-cabin.js has a plain shelf there.
  if(m.z<-1.0||m.z>.571&&m.y>.86&&Math.abs(m.x-MID)<.76&&/^(dash|leather)$/.test(role))return null;
  if(role==='dash')return m.y<.47?'carpet':m.y>1.06||m.y>1.0&&Math.abs(m.x-MID)>.62?'lining':'dash';
  return role;
 });
 for(const k in parts)out.push({part:{group:'dash',role:k},g:parts[k]});
}
function sort(pieces){
 const out=[],put=(part,g)=>out.push({part,g});
 for(const {name,material,g:dense} of joined(pieces)){
  const n=number(name);if(DROP.has(n))continue;
  const rough=dense.index.count>12000?thin(dense,n===43?.0012:.00035,n===43||n===34):material==='Material'?thin(dense,.0008,true):dense;
  const lacquer=material==='body_001'||n===11,g=lacquer?sleek(rough):rough;
  if(material==='gum_017'){out.push({name:'hub',part:null,g});continue}
  if(n>=84&&n<=115&&n!==105){
   const role=WHEEL[n],[brake,axle]=CALIPER[n]||[];
   if(!role&&!brake)continue;
   const [y,z]=HUBS[axle||0];g.translate(axle?.7370:.7310,-y,-z);put({group:role?'wheel':'still',role:role||brake},g);continue;
  }
  if(n===105){g.translate(.7310,-HUBS[0][0],-HUBS[0][1]);put({group:'wheel',role:'rim'},g);continue}
  if(material==='body_001'){
   // Mirror housings, once more for the driver.
   const view=share(g,m=>Math.abs(m.x-MID)>.80&&m.y>.985&&m.z>.10&&m.z<.60?'housing':null);
   if(view.housing)inside('housing',view.housing,out);
   // The body shell has its wheel arches and its floor in one piece with the wings: they are not painted.
   const parts=share(g,(m,q)=>{
    for(const [y,z] of HUBS){
     const dy=y-m.y,dz=z-m.z,d=Math.hypot(dy,dz);
     if(d<.43&&Math.abs(m.x-MID)<.885&&(q.y*dy+q.z*dz)/d>.25)return 'black';
    }
    return m.y<.24&&q.y<-.6?'black':'paint';
   });
   for(const k in parts)put(k==='paint'?{role:k}:{group:'body',role:k},parts[k]);
   continue;
  }
  const list=/^(gum_001|chrome_010\.008|black_m_005|chrome_010)$/.test(material)?loose(g):[g];
  for(const l of list){
   l.computeBoundingBox();const c=l.boundingBox.getCenter(new T.Vector3()),s=l.boundingBox.getSize(new T.Vector3());
   const part=outside(n,material,c);
   if(part){
    put(part,n===24?thin(l,.0016,true):l);
    const single=ONE_SIDED.has(n)||/^Material/.test(material)||n===41;
    if(single&&c.x-MID>.2)put(part,mirrored(l,MID));
    if(part.role==='mirror')inside('lens',l.clone(),out);
    if(material==='black_m_005'){
     if(n===39)inside('lining',l.clone(),out);
     else if(Math.abs(c.x-MID)>.68)inside('frame',l.clone(),out);
    }
    continue;
   }
   if(n>=84)continue;
   put({group:'cabin',role:material==='gum_005'?'seat':'trim'},thin(l,.003,true));
   inside(surface(n,material,c,s),l.clone(),out);
  }
 }
 // He leans, looks over his shoulder and sits up.
 const eyes=[[0,0,0],[.16,0,.05],[-.16,.02,.05],[0,.09,0],[0,-.08,.12]].map(v=>new T.Vector3(...EYE).add(new T.Vector3(...v)));
 const near=out.filter(p=>p.part?.group==='dash');seenByDriver(near.map(p=>p.g),eyes).forEach((g,i)=>near[i].g=g);
 for(let i=out.length;i--;)if(!out[i].g)out.splice(i,1);
 for(const p of out){
  p.g.rotateY(Math.PI);
  // A black sliver of the scuttle sticks up through the dashboard on the right.
  if(p.part?.role==='black')p.g=share(p.g,m=>Math.abs(m.x)<.72&&m.y>.86&&m.y<1.01&&m.z>-.84&&m.z<-.55?null:'black').black??p.g;
 }
 return out;
}
export const m4={
 sort,
 // 4.70 x 1.88 x 1.38 m on the factory's wheelbase of 2.812 m.
 belt:.925,cabin:[-1.02,1.85],pictures:{},scale:[.967,.98,.9733],drop:.008,radius:.334,
 // Share of the triangles kept and the error allowed, near and far.
 ease:{paint:[.15,.0010,.05,.022],carbon:[.24,.0014,.04,.014],black:[.24,.0045,.04,.022],glass:[.5,.0006,.10,.012],clear:[.35,.0008,.08,.012],
  tail:[.18,.0012,.04,.014],bed:[.12,.006,.03,.02],strip:[.45,.0004,.08,.01],reverse:[.12,.005,.05,.02],ring:[1,0,.4,.01],headlight:[.3,.0006,.06,.02],
  reflector:[.35,.0015,.05,.02],pipe:[.45,.0006,.04,.014],chrome:[.6,.0006,.1,.02],mirror:[.5,.0005,.12,.02],trim:[.16,.03,.04,.06],seat:[.6,.006,.10,.05],
  rim:[.24,.0024,.05,.014],face:[.36,.002,.09,.012],bell:[.1,.006,.04,.02],bolt:[.1,.004,.04,.02],caliper:[.4,.0025,.08,.02],caliperRear:[.4,.0025,.08,.02],
  dash:[.6,.0010,.1,.02],carpet:[.5,.004,.1,.04],lining:[.6,.002,.1,.02],leather:[.55,.002,.1,.02],door:[.8,.0008,.1,.02],console:[.7,.0010,.1,.02],satin:[.6,.001,.1,.02],
  steer:[1,0,.1,.01],spoke:[.7,.0008,.1,.01],pad:[1,0,.2,.01],keys:[1,0,.4,.01],inlay:[1,0,.4,.01],panel:[1,0,.4,.01],housing:[.6,.0008,.1,.01],frame:[.5,.001,.1,.02],lens:[.6,.0006,.1,.02]}
};
