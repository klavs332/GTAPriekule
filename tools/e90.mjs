// DEMON_SCARY1235 (szymonpasterczyk), BMW 3 Series (E90) 2004-2012 (CC BY 4.0).
// https://sketchfab.com/3d-models/bmw-3-series-e90-2004-2012-e14e0b434bfc4fa5ae28c10fe9379fb4
//   node tools/car_model.mjs .work/e90/e90.glb e90 && node tools/car_ao.mjs e90
// The file has one mesh per colour. Here every loose piece gets its place and its material in the
// game. The nose points to -X, the wheel is on the right: the cabin and the wipers are mirrored.
import * as T from 'three';
const HUBS=[.755,3.515],MID=1.005;
/** Triangles of `g` for which keep(x,y,z) of the centre holds, with only the vertices they use. */
function pick(g,list){
 const a=g.attributes,x=g.index.array,slot=new Map(),pos=[],nor=[],idx=[];
 for(const t of list)for(let k=0;k<3;k++){
  const v=x[t+k];
  if(!slot.has(v)){slot.set(v,pos.length/3);pos.push(a.position.getX(v),a.position.getY(v),a.position.getZ(v));nor.push(a.normal.getX(v),a.normal.getY(v),a.normal.getZ(v))}
  idx.push(slot.get(v));
 }
 const r=new T.BufferGeometry();
 r.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));r.setAttribute('normal',new T.BufferAttribute(new Float32Array(nor),3));
 r.setAttribute('uv',new T.BufferAttribute(new Float32Array(pos.length/3*2),2));r.setIndex(idx);r.computeBoundingBox();return r;
}
function loose(g){
 const p=g.attributes.position,x=g.index.array,up=Array.from({length:p.count},(_,i)=>i),seen=new Map(),groups=new Map();
 const root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
 for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(4)).join();if(seen.has(k))up[root(i)]=root(seen.get(k));else seen.set(k,i)}
 for(let i=0;i<x.length;i+=3){up[root(x[i])]=root(x[i+1]);up[root(x[i+1])]=root(x[i+2])}
 for(let i=0;i<x.length;i+=3){const r=root(x[i]);groups.has(r)?groups.get(r).push(i):groups.set(r,[i])}
 return [...groups.values()].map(l=>pick(g,l));
}
function mirrored(g){
 const m=g.clone(),{position:p,normal:n}=m.attributes,x=m.index.array;
 for(let i=0;i<p.count;i++){p.setZ(i,2*MID-p.getZ(i));n.setZ(i,-n.getZ(i))}
 for(let i=0;i<x.length;i+=3)[x[i],x[i+1]]=[x[i+1],x[i]];
 m.computeBoundingBox();return m;
}
/** {group,role} of a loose piece, or null when the game draws its own. No group: split at the belt line. */
function place(material,c,s){
 const side=Math.abs(c.z-MID),wheel=HUBS.some(x=>Math.hypot(c.x-x,c.y-.318)<.27)&&side>.7;
 if(/^logo|^color_chart/.test(material)||material==='steel1')return null;
 if(material==='rims_1'||wheel&&material==='chrome')return c.x<2&&c.z<MID?{group:'wheel',role:'rim'}:null;
 const nose=c.x<.6,tail=c.x>4.1,door=side>.78&&c.x>1.55&&c.x<1.85&&c.y>.88;
 switch(material){
  // The bonnet, the boot and the wipers stay when the driver looks out of the car.
  case 'body_color':return door?{group:'cabin',role:'paint'}:c.x<.9||c.x>4?{group:'body',role:'paint'}:{role:'paint'};
  case 'black_matt':return door?{group:'cabin',role:'black'}:c.x>1.1&&c.x<1.5?{group:'body',role:'black'}:{role:'black'};
  case 'black_gloss':return s.x<.02&&nose&&c.y<.7?{group:'body',role:'headlight'}:s.y<.09?null:{group:'cabin',role:'black'};
  case 'chrome':
   if(door||c.x>1.8&&c.x<2&&c.y>1.15&&side<.2)return {group:'cabin',role:'mirror'};
   if(tail)return {group:'body',role:'reflector'};
   return nose&&side>.42?{group:'body',role:'reflector'}:{role:'chrome'};
  case 'aluminium':return c.y<.4&&tail?{group:'body',role:'chrome'}:null;
  case 'glass_window1':return {group:'cabin',role:'glass'};
  case 'glass_lamp':return nose&&s.x<.03&&c.y>.5?null:{group:'body',role:'clear'};
  case 'glass_lamp_fr':return {group:'body',role:'corner'};
  case 'light':return s.x>.1?null:{group:'body',role:tail?'reverse':'headlight'};
  case 'light2':case 'chrome_or':return {group:'body',role:'amber'};
  case 'chrome_red':return {group:'body',role:'bed'};
  case 'glass_lamp_rear':return {group:'body',role:'tail'};
  case 'light_red_1':return c.x<4?{group:'cabin',role:'stop'}:{group:'body',role:s.z<.04?'stop':'strip'};
  case 'interior_1':return {group:'cabin',role:'trim'};
  case 'interior_2':return {group:'cabin',role:'seat'};
 }
 throw Error('No role for '+material);
}
/** What the driver sees from his seat, in the full detail of the source. */
function inside(material,c,s,g,out,as){
 const p=g.attributes.position,x=g.index.array,eye=[2.42,1.145,MID+.355],lists={};
 for(let i=0;i<x.length;i+=3){
  const [a,b,d]=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,x[i+k])),n=b.clone().sub(a).cross(d.sub(a)),q=new T.Vector3(...eye).sub(a);
  const mid=(p.getX(x[i])+p.getX(x[i+1])+p.getX(x[i+2]))/3,high=(p.getY(x[i])+p.getY(x[i+1])+p.getY(x[i+2]))/3;
  // Faces turned away stay hidden, also when the head moves a little.
  if(n.dot(q)<-.18*n.length()||mid>3.35)continue;
  const wheel=material==='interior_1'&&c.x>1.74&&c.x<1.95&&s.y>.25&&s.z<.45&&s.x<.25;
  const outer={paint:'housing',mirror:'lens',black:'frame'}[as],flat=n.clone().normalize();
  const inlay=material==='interior_1'&&s.z>1&&high>.80&&high<.866&&mid>1.68&&flat.x>.6&&flat.y>.45;
  const role=outer?outer:inlay?'inlay':wheel?'steer':material==='interior_1'?'dash':s.x>2.5?high>.93?'lining':'carpet':s.x>1.9?high>.62?'door':'carpet':c.y<.62&&s.y<.2?'dash':'leather';
  (lists[role]??=[]).push(i);
 }
 for(const role in lists)out.push({name:'inside',material,part:{group:'dash',role},g:pick(g,lists[role])});
}
export function e90Pieces(pieces){
 const out=[];
 for(const {material,g} of pieces)for(let l of loose(g)){
  const b=l.boundingBox,c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3());
  if(material==='tyre'){if(s.y>.6&&l.index.count>9000)out.push({name:'hub',material,part:null,g:l});continue}
  const part=place(material,c,s);
  const hand=/^interior/.test(material)||part?.role==='mirror'&&Math.abs(c.z-MID)<.2||material==='black_matt'&&c.x>1.1&&c.x<1.5&&c.y>.85;
  if(hand){l=mirrored(l);c.z=2*MID-c.z}
  if(/^interior/.test(material))inside(material,c,s,l,out);
  // The mirrors are seen from the seat as well.
  if(part?.group==='cabin'&&(['paint','mirror'].includes(part.role)||part.role==='black'&&material==='black_matt'))inside(material,c,s,l,out,part.role);
  if(part)out.push({name:'part',material,part,g:l});
 }
 for(const p of out){
  if(p.part?.group==='wheel')p.g.translate(-HUBS[0],-.3185,-.2655);
  p.g.rotateY(-Math.PI/2);
 }
 return out;
}
export const e90Role=p=>p.part;
export const e90={
 // The source has the factory size, 4.52 x 1.82 x 1.42 m on a wheelbase of 2.76 m.
 belt:.93,cabin:[-1.03,1.78],pictures:{},scale:[1,1,1],drop:0,radius:.318,
 ease:{paint:[1,0,.24,.009],glass:[1,0,.5,.008],clear:[1,0,.35,.01],tail:[1,0,.12,.012],trim:[.14,.008,.03,.05],seat:[.16,.008,.03,.05],
  reflector:[.5,.002,.06,.02],headlight:[.5,.002,.12,.02],amber:[.35,.002,.05,.05],bed:[.4,.002,.06,.05],stop:[.3,.002,.1,.05],strip:[1,0,.3,.02],reverse:[.3,.002,.1,.05],
  black:[.6,.002,.08,.02],chrome:[.7,.001,.1,.012],corner:[.6,.001,.12,.02],mirror:[1,0,.3,.02],rim:[.62,.0006,.12,.01],
  dash:[.8,.0008,.25,.01],steer:[1,0,.4,.006],inlay:[1,0,.4,.01],housing:[1,0,.3,.01],frame:[.8,.001,.3,.01],lens:[1,0,.5,.01],lining:[.6,.001,.2,.02],carpet:[.3,.004,.08,.04],door:[.6,.001,.2,.02],leather:[.4,.002,.1,.02]}
};
