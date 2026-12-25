// Nieve5677, BMW 3 Series E90 Sedan And Touring, CC BY 4.0.
// https://sketchfab.com/3d-models/bmw-3-series-e90-sedan-and-touring-92985bbdfaa648fd94ee98f785035fc7
// node tools/car_model.mjs .work/e91b/touring.glb e91 && node tools/car_ao.mjs e91
import * as T from 'three';

// Only the Touring. Discard original wheels, their hub badges, the duplicate
// windscreen and the licence plates. The game has its own moving assemblies.
const roles={carpaint:'paint',chrome:'chrome',black:'black',greenglass:'glass',interior:'trim',
 mattemetal:'rail',clearglass:'clear',mirror:'mirror',redglass:'tail'};
const material=name=>roles[name.split('.')[0]];
const cabin=new Set(['glass','mirror','trim','seat','rail','fittings']);
export function e91Role(p){
 const role=p.role;
 return {role,group:cabin.has(role)?'cabin':undefined};
}

// The GLB joins unrelated objects into one draw per material. Separate optical
// parts by position in metres. Only the outside of the tail lens is needed:
// its LEDs, light guides and reversing cell are shaded together in the game.
function assign(role,x,y,z){
 switch(role){
  case 'black':
   if(x<.26&&y>.39&&y<.51&&z< -2.111)return; // raised letters on the source plate
   if(z< -1.97&&x<.35&&y>.55&&y<.73)return 'dark';
   break;
  case 'chrome':
   if(x>.79&&y<.42||x<.045&&y>.69&&Math.abs(z)>1.9)return;
   if(z>1.85&&y>.65)return;
   if(z< -1.55&&x>.38&&y>.56)return 'reflector';
   if(z>1.95&&y<.37)return; // 320d exhaust
   break;
  case 'clear':
   if(z>1.9)return x<.59?'tail':null;
   break;
  case 'rail':if(y<.8)return 'reflector';break;
  case 'trim':if(y>.53&&y<1.21&&z>-.15&&z<1.36&&x<.69)return 'seat';break;
  case 'paint':
   if(x>.796&&y>.918&&z>-.55&&z<-.35)return 'fittings';
   if(x>.887&&y>.777&&y<.843&&z>.02&&z<.285)return 'handle';
   break;
 }
 return role;
}
// The chrome slats are separate from the chrome kidney surround. Pick
// connected pieces by width, leaving their rounded chrome rim intact.
function fins(a,I){
 const ids=Int32Array.from({length:a.count},(_,i)=>i);
 const root=i=>{while(i!==ids[i])i=ids[i]=ids[ids[i]];return i};
 for(let i=0;i<I.length;i+=3){
  ids[root(I[i+1])]=root(I[i]);ids[root(I[i+2])]=root(I[i]);
 }
 const range=new Map();
 for(let i=0;i<a.count;i++){
  const id=root(i),x=a.getX(i);
  if(!range.has(id))range.set(id,[x,x]);
  const r=range.get(id);r[0]=Math.min(r[0],x);r[1]=Math.max(r[1],x);
 }
 return i=>{
  const [min,max]=range.get(root(i));
  return a.getZ(i)< -1.94&&a.getY(i)>.54&&Math.abs(a.getX(i))<.35&&max-min<.024;
 };
}
function prepare(pieces){
 const items=[];
 // Source units are centimetres. The tyre centres on its length axis
 // are at +149.92 and -124.816. Keep those centres on the game's hubs.
 const inside=new T.Vector3(0,1.12,.66),point=new T.Vector3(),normal=new T.Vector3();
 const mid=(149.92-124.816)/2,k=2.76/(149.92+124.816);
 for(const {g,material:name} of pieces){
  const role=material(name);
  g.translate(99.92107391357422,0,-mid).rotateY(Math.PI).scale(.010303,.010015,k);
  const a=g.attributes.position,I=g.index.array,parts=new Map();
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
   const length=z< -1.38?-1.38+(z+1.38)*1.0108:z>1.38?1.38+(z-1.38)*.994: z;
   const width=x-Math.sign(x)*Math.max(0,Math.abs(x)-.91)*.05;
   a.setXYZ(i,width,role==='rail'?y-.35*Math.max(0,y-1.40):y,length);
  }
  const slat=role==='chrome'&&fins(a,I);
  for(let i=0;i<I.length;i+=3){
   if(slat&&slat(I[i]))continue;
   const u=I[i],v=I[i+1],w=I[i+2];
   // Each laminated pane has two skins. The cockpit has its own glass.
   // From outside, the inner skin would put the opposite window's
   // reflection in front of this one, depending on triangle order.
   if(role==='glass'&&point.fromBufferAttribute(a,u).sub(inside).dot(normal.fromBufferAttribute(g.attributes.normal,u))<0)continue;
   const r=assign(role,Math.abs(a.getX(u)+a.getX(v)+a.getX(w))/3,(a.getY(u)+a.getY(v)+a.getY(w))/3,(a.getZ(u)+a.getZ(v)+a.getZ(w))/3);
   if(!r)continue;
   if(!parts.has(r))parts.set(r,[]);
   parts.get(r).push(u,v,w);
  }
  for(const [role,indices] of parts){
   const part=new T.BufferGeometry();
   part.attributes=g.attributes;part.setIndex(indices);items.push({g:part,role});
  }
 }
 pieces.splice(0,pieces.length,...items);
}

export const e91={
 select:(part,mat)=>part==='BMW_3-series_touring_2011_1'&&material(mat),prepare,
 belt:.945,cabin:[-.96,2.4],pictures:{},radius:.318,track:.765,base:2.76,
 // Share retained and allowed error (m) at each detail level.
 ease:{
  paint:[.175,.003,.071,.016],fittings:[.105,.005,.054,.025],handle:[.118,.004,.035,.023],
  glass:[.108,.003,.057,.015],dark:[.22,.006,.08,.019],
  chrome:[.156,.006,.058,.02],reflector:[.058,.01,.021,.05],rail:[.068,.007,.029,.024],
  trim:[.033,.014,.013,.06],seat:[.069,.01,.024,.055],mirror:[.050,.005,.023,.021],
  black:[.073,.008,.029,.03],clear:[.055,.007,.022,.036],tail:[.085,.005,.037,.021]
 }
};
