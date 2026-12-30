// stangaub, BMW M5 e60 (CC BY 4.0).
// https://sketchfab.com/3d-models/bmw-m5-e60-8e36837e02ea4b1c8f19fc45e7da53cb
//   node tools/car_model.mjs .work/m5e60/src/m5e60.glb m5e60 && node tools/car_ao.mjs m5e60
// The source has 3.5 million triangles, two thirds of them an engine, a cage and a floor that nobody sees. Its nose points to
// +Z. The outside, the lamps and the door cards are kept. Seats, dashboard, wheels, badges and brakes are made in src/m5e60.js.
import * as T from 'three';
import {joined,loose,share,thin} from './car_pieces.mjs';
// The factory's size: 4.855 x 1.846 x 1.469 m, 2.889 m between the axles.
const RADIUS=.338,BASE=2.889;
const box=g=>{g.computeBoundingBox();return {c:g.boundingBox.getCenter(new T.Vector3()),s:g.boundingBox.getSize(new T.Vector3()),b:g.boundingBox}};

/** Role and group of a loose piece of one material. `c` is its centre and `s` its size, in the game's metres. */
function role(material,c,s){
 const front=c.z<-1.2,lamp=front&&c.y>.60&&Math.abs(c.x)>.38;
 switch(material){
  case 'carosserie':return {role:'paint'};
  case 'retro':return {group:'cabin',role:'paint'};
  case 'miroir':return {group:'cabin',role:'mirror'};
  case 'verre_noir':return {group:'cabin',role:'glass'};
  case 'verre':return {group:'body',role:'clear'};
  case 'feux':return {group:'body',role:'tail'};
  case 'feu_rouge':return {group:'body',role:'strip'};
  case 'traits_feux':return {group:'body',role:'black'};
  case 'feu_orange':return {group:'body',role:'amber'};
  case 'lumiere_blanc':return {group:'body',role:front?s.x>.2?'brow':'ring':'reverse'};
  case 'chrome':return {group:'body',role:front?'reflector':'lattice'};
  case 'Aluminum':return {group:'body',role:'chrome'};
  case 'caro':case 'ROUG':case 'BLEU_CLAIR':case 'BLEU_FONCER':return {group:'body',role:'slat'};
  case 'beige':case 'porte2':return {group:'cabin',role:'trim'};
  case 'noir_mat':return lamp?{group:'body',role:'housing'}:front&&c.y<.52?{group:'body',role:'grille'}:{role:'black'};
 }
 return null;
}
function sort(pieces){
 const out=[],put=(part,g)=>out.push({part,g});
 // The four wheels say where the axles are and how large everything is.
 const wheels=pieces.filter(p=>p.material==='pneu_jante').map(p=>p.g),z=[[],[]];let ground=1e9,wide=0;
 for(const g of wheels){const p=g.attributes.position;for(let i=0;i<p.count;i++){const v=p.getZ(i);z[v>.1?1:0].push(v);ground=Math.min(ground,p.getY(i));wide=Math.max(wide,Math.abs(p.getX(i)))}}
 const mid=z.map(l=>{let a=1e9,b=-1e9;for(const v of l){a=Math.min(a,v);b=Math.max(b,v)}return (a+b)/2}),k=BASE/(mid[1]-mid[0]);
 console.log('source axles',mid,'scale',k,'ground',ground,'widest tyre',wide*k);
 const place=g=>g.translate(0,-ground,-(mid[0]+mid[1])/2).rotateY(Math.PI).scale(k,k,k);
 for(const {name,material,g} of joined(pieces)){
  if(/^moteur|^roues/.test(name)||material==='logo')continue;
  place(g);
  if(/^chassis/.test(name)){
   if(material==='noir_mat')put({group:'body',role:'floor'},thin(g,.002,true));
   else if(material==='chrome.002')for(const l of loose(g))if(box(l).b.max.z>2.2)put({group:'body',role:'pipe'},l);
   continue;
  }
  for(const l of /^(noir_mat|chrome|lumiere_blanc)$/.test(material)?loose(g):[g]){
   const {c,s}=box(l);const part=role(material,c,s);
   // Of the honeycombs in the bumper only the fronts of the bars: they are millimetres deep and stand before black.
   const g=part?.role==='grille'?share(l,(m,n)=>n.z<-.3?'front':null).front:l;
   if(part&&g)put(part,g);
  }
 }
 for(const x of [-.8,.8])for(const z of [-BASE/2,BASE/2])out.push({name:'hub',part:null,g:new T.BoxGeometry(.2,RADIUS*2,RADIUS*2).translate(x,RADIUS,z)});
 return out;
}
export const m5e60={
 sort,belt:.955,cabin:[-1.06,2.02],pictures:{},scale:[1,1,1],drop:0,radius:RADIUS,
 ease:{paint:[.155,.0009,.036,.03],glass:[.35,.0004,.06,.014],clear:[.32,.0005,.07,.014],black:[.052,.006,.02,.03,.045],grille:[.17,.008,.05,.03,.05],slat:[.07,.004,.05,.02,.03],chrome:[.25,.0007,.08,.014],housing:[.2,.002,.06,.03],
  reflector:[.042,.005,.02,.03,.03],ring:[.11,.0007,.03,.02],brow:[.35,.0005,.07,.014],amber:[.6,.0005,.1,.02],lattice:[.08,.002,.06,.03,.012],reverse:[.15,.0008,.04,.02],strip:[.25,.0006,.05,.02],tail:[.8,.0002,.2,.008],
  mirror:[.4,.0003,.1,.014],trim:[.03,.012,.015,.06],floor:[.06,.03,.03,.06],pipe:[.4,.0006,.08,.016]}
};
