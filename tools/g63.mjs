// Burak Ozkan (arquitectoos), Mercedes G-class 2018 (CC BY 4.0).
// https://sketchfab.com/3d-models/mercedes-g-class-2018-d3ae2fdd64d143ecb0b6e92b5be682e6
//   node tools/car_model.mjs .work/g63/g63.glb g63 && node tools/car_ao.mjs g63
// The source has 850 000 triangles, its nose points to +Z and it is .56 of the real size. It has no cabin.
// What makes it a Brabus and follows the body is formed here: wider arches and the carbon panel on the bonnet.
// Wheels, light bar, spoiler, pipes and lettering are drawn by src/g63.js. Numbers below are in units of the source.
import * as T from 'three';
import {finer,joined,loose,mirrored,share,sleek,thin} from './car_pieces.mjs';
const AXLES=[1.0953,-.5147],step=T.MathUtils.smoothstep;
const DROP=new Set(['Material.025','Material.026','Material.016']); // plates, the badge on the tail

/** Wheel arches of the wide body: pushed out around both wheels, fading into the doors and bumpers. */
function widen(g){
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.abs(x),near=Math.min(...AXLES.map(v=>Math.abs(z-v)));
  p.setX(i,x+Math.sign(x)*.026*step(a,.505,.54)*(1-step(near,.29,.42))*(1-step(y,.50,.60)));
 }
 g.computeBoundingBox();return g;
}
// Outline of the panel on the bonnet: half its width along the car, and how far a point lies inside its edge.
const half=z=>.262-.070*(z-.80)/.54;
const inside=(x,z)=>Math.min(half(z)-Math.abs(x),z-.795,1.345-z);
/** How high the panel stands: a flat plate, on it a power dome that falls off to an intake in front. */
const rise=(x,z)=>.0045*step(inside(x,z),0,.006)+.0105*step(.158-.03*(z-.8)-Math.abs(x),0,.022)*(1-step(z,1.150,1.162))*step(z,.80,.84);
function bonnet(g,put){
 const parts=share(finer(g,.02),(m,n)=>n.y>.35&&inside(m.x,m.z)>-.012?'panel':'paint');
 const parted=share(finer(parts.panel,.0045),m=>inside(m.x,m.z)>0?'carbon':'paint'),c=parted.carbon,p=c.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+rise(p.getX(i),p.getZ(i)));
 // Normals of the raised panel, shared by corners that meet.
 const n=c.attributes.normal,d=.002;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),v=new T.Vector3(n.getX(i),n.getY(i),n.getZ(i)).divideScalar(Math.max(.2,n.getY(i)));
  v.x-=(rise(x+d,z)-rise(x-d,z))/(2*d);v.z-=(rise(x,z+d)-rise(x,z-d))/(2*d);v.normalize();n.setXYZ(i,v.x,v.y,v.z);
 }
 const face=share(c,m=>m.z>1.148&&m.z<1.164&&Math.abs(m.x)<.128?'black':'carbon'); // the mouth of the intake
 put({role:'paint'},parts.paint);put({role:'paint'},parted.paint);put({group:'body',role:'carbon'},thin(face.carbon,.00035));if(face.black)put({group:'body',role:'black'},face.black);
}
function sort(pieces){
 const out=[],put=(part,g)=>out.push({part,g});
 for(const {name,material,g} of joined(pieces)){
  if(name.startsWith('Object003')){
   // The rims only show where the wheels are; those of the game are other ones.
   if(material==='Material.014')for(const l of loose(g))if(l.index.count>30000)out.push({name:'hub',part:null,g:l});
   continue;
  }
  if(DROP.has(material))continue;
  for(const l of loose(g)){
   const b=l.boundingBox,c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()),n=l.index.count/3,mirrorSide=c.y>.67&&c.y<.82&&Math.abs(c.x)>.53;
   // The mirror on the right of the driver hangs in the air: that of the other side again.
   if(mirrorSide&&c.x<0)continue;
   const twice=(part,q)=>{put(part,q);if(mirrorSide)put(part,mirrored(q,0))};
   switch(material){
    case 'base_nardo':
     if(Math.abs(c.x)<.4&&s.x<.12&&s.z<.12&&c.y<.63&&c.z>-.6&&c.z<1.2)break; // springs
     if(c.z<-1.085&&s.x<.1)break; // the star on the spare wheel
     if(s.x<.012&&s.y<.02)break; // buttons in the door handles
     if(mirrorSide){twice({group:'cabin',role:'paint'},sleek(thin(l,.0002),{edge:.03,reach:.012}));break}
     if(c.y<.262&&s.y<.10&&n<6000){put({group:'body',role:'black'},l);break} // running boards and what is under the floor
     if(c.y>.6&&s.x>.8&&s.z>.6&&s.z<.8&&c.z>1){bonnet(sleek(l,{edge:.03,reach:.02}),put);break}
     put(c.y>.95&&s.y<.1?{group:'cabin',role:'paint'}:{role:'paint'},widen(sleek(n>9000?thin(l,.00018):l,{edge:.035,reach:.045,fold:20,times:3})));break;
    case 'Material.012':
     if(c.z<-1.08)break;
     if(c.y<.7&&c.z>1.2){put({group:'body',role:'signal'},l);break}
     put({group:'cabin',role:'black'},l);break;
    case 'Material.010':put({group:'body',role:'black'},thin(l,.0004));break;
    case 'Material.015':if(c.z<0)put({group:'body',role:'black'},l);break; // the star in front goes, a letter takes its place
    case 'material':put({group:'cabin',role:'glass'},l);break;
    case 'Material.019':put({group:'cabin',role:'gloss'},l);break;
    case 'Material.020':put({group:'cabin',role:'black'},l);break;
    case 'arka_stop':put({group:'body',role:n>5000?'tail':'bed'},l);break;
    case 'arkaled':put({group:'body',role:n>1000?'strip':'bed'},l);break;
    case 'yanta':put({group:'body',role:'black'},l);break;
    case 'ayna':twice({group:'cabin',role:'signal'},l);break;
    case 'onzgara':put({group:'body',role:'mesh'},l);break;
    case 'farcerceve':put({group:'body',role:n>1000?'chrome':'black'},l);break;
    case 'farcam':put({group:'body',role:'clear'},l);break;
    case 'fari':case 'farmetal':put({group:'body',role:'reflector'},l);break;
    case 'far-led':put({group:'body',role:n>1000?'ring':'headlight'},l);break;
    case 'Material.009':case 'Material.011':put({group:'body',role:'black'},l);break;
    case 'Material.021':case 'Material.022':put({group:'cabin',role:'black'},l);break;
    default:throw Error('No place for '+material);
   }
  }
 }
 for(const p of out)p.g.rotateY(Math.PI);
 return out;
}
export const g63={
 sort,
 // 1.984 m wide without the arches, 1.95 high, on the factory's wheelbase of 2.890 m.
 belt:1.235,cabin:[-.90,2.12],pictures:{},scale:[1.795,1.772,1.79246],drop:.017,radius:.399,
 // Share of the triangles kept and the error allowed, near and far; a fifth number merges the corners of the far one within that many metres.
 ease:{paint:[.17,.0011,.055,.010],carbon:[.5,.0006,.12,.012],black:[.09,.010,.03,.03,.033],gloss:[.5,.001,.1,.02],glass:[.9,.0004,.25,.012],clear:[.5,.0008,.1,.012],
  tail:[.25,.001,.05,.014],bed:[.5,.001,.1,.014],strip:[.35,.0008,.08,.012],ring:[.8,.0004,.2,.01],headlight:[1,0,.2,.01],reflector:[.4,.0015,.06,.02],
  signal:[.5,.0008,.08,.014],chrome:[.6,.0006,.12,.014],mesh:[.15,.013,.03,.03,.033]}
};
