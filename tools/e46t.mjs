// Luquita (speedmodel), BMW 3 Series touring (E46) 2001 (CC BY 4.0).
// https://sketchfab.com/3d-models/bmw-3-series-touring-e46-2001-478330312c3d46fd94999c3133ce0366
//   node tools/car_model.mjs .work/e46/e46.glb e46t && node tools/car_ao.mjs e46t
// Every part of the source has a number. Bulbs, emblems, number plates, the 320d lettering, tyres and brakes are left out:
// the game has its own, see src/e46t.js.
import * as T from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {share,thin} from './car_pieces.mjs';
import {split} from './e36.mjs';

// The source stands 2.5 % too tall: the tyres of 324 mm are 316 mm in 225/45 R17. The body sits 15 mm lower, on the M suspension.
const RADIUS=.316,BASE=2.725,HIGH=.975,LOW=.015,FRONT=1.4580,REAR=-1.2568,LONG=BASE/(FRONT-REAR),BELT=.915;
const place=g=>g.rotateY(Math.PI).translate(0,0,(FRONT+REAR)/2).scale(1,HIGH,LONG).translate(0,-LOW,0);
const paint=[7,8,9,61,79,80,81,135,136,143],black=[12,13,87,137,138,139,140];
const fixed={1:['body','floor'],2:['cabin','glass'],11:['cabin','glass'],78:['cabin','glass'],3:['body','pipe'],4:['cabin','black'],5:['cabin','trim'],6:['cabin','trim'],51:['cabin','trim'],49:['cabin','trim'],
 10:['cabin','black'],76:['cabin','paint'],77:['cabin','mirror'],15:['body','clear'],16:['body','fog'],17:['cabin','stop'],18:['body','housing'],58:['body','housing'],59:['body','clear'],60:['body','chrome'],62:['body','chrome'],
 65:['body','reflector'],66:['body','reflector'],73:['body','reflector'],74:['body','clear'],75:['body','amber'],83:['body','ruby'],86:['body','chrome']};
const up=new Set([12,13,137,138,140]); // black parts of the glasshouse
/** The mouldings stand 2.5 mm further out, clear of the thinned lacquer under them. */
function proud(g){const {position:p,normal:n}=g.attributes;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+n.getX(i)*.0025,p.getY(i)+n.getY(i)*.0025,p.getZ(i)+n.getZ(i)*.0025);return g}
function sort(pieces){
 const out=[],put=(group,role,g)=>out.push({part:{group,role},g});
 for(const {name,g} of pieces){
  const n=Number(/_(\d{3})/.exec(name)?.[1]);
  if(n===133||n===132){
   // The front wheel whose outside looks to +X once the car is turned serves all four.
   put('wheel',n===133?'rim':'bolts',thin(g.rotateY(Math.PI).translate(-.7333,-.3240,FRONT).scale(1,HIGH,HIGH),.00012));continue;
  }
  if(!(fixed[n]||paint.includes(n)||black.includes(n)||n===14||n===84))continue;
  place(g);
  // Lacquer is thinned before it is cut at the waist. Afterwards the two sides of the cut would no longer meet.
  const shell=paint.includes(n)?thin(g,.0011):null;
  if(n===14)for(const [k,l] of Object.entries(share(g,p=>Math.abs(p.x)<.33&&p.y>.53?'grille':'black')))put('body',k,k==='black'?proud(l):l);
  else if(n===84)for(const [k,l] of Object.entries(share(g,p=>p.y>.835||Math.abs(p.x)>.605?'turn':'reverse')))put('body',k,l);
  else if(n===9||n===143||n===135){for(const above of [true,false]){const s=split(shell,above?BELT:BELT+.002,-1.2,2.6,above);if(s.attributes.position.count)put(above?'cabin':'body','paint',mergeVertices(s))}}
  else if(n===136)put('cabin','paint',shell);
  else if(paint.includes(n))put('body','paint',shell);
  else if(black.includes(n))put(up.has(n)?'cabin':'body','black',n===87||n===139?proud(g):g);
  else if(fixed[n][1]==='glass'){
   // Each pane has two skins. From outside the inner one would lay the far window's reflection over this one.
   const a=g.attributes,x=g.index.array,keep=[],c=new T.Vector3(0,1.05,.6),p=new T.Vector3(),q=new T.Vector3();
   for(let i=0;i<x.length;i+=3)if(p.fromBufferAttribute(a.position,x[i]).sub(c).dot(q.fromBufferAttribute(a.normal,x[i]))>0)keep.push(x[i],x[i+1],x[i+2]);
   g.setIndex(keep);put('cabin','glass',g);
  }else put(...fixed[n],['reflector','trim'].includes(fixed[n][1])?thin(g,.0004):g);
 }
 for(const x of [-.7333,.7333])for(const z of [-BASE/2,BASE/2])out.push({name:'hub',part:null,g:new T.BoxGeometry(.2,RADIUS*2,RADIUS*2).translate(x,RADIUS,z)});
 return out;
}
export const e46t={
 sort,belt:BELT,cabin:[-1.2,2.6],pictures:{},scale:[1,1,1],drop:0,radius:RADIUS,
 ease:{paint:[1,0,.36,.006],glass:[.30,.0008,.10,.01],black:[.090,.0018,.055,.005],grille:[.24,.0010,.08,.008],chrome:[.18,.0008,.04,.012],clear:[.14,.0010,.03,.012],housing:[.09,.0016,.02,.014],
  reflector:[.12,.0010,.02,.014],fog:[.25,.0008,.06,.012],ruby:[.25,.0006,.05,.008],turn:[.32,.0006,.05,.008],reverse:[.32,.0006,.05,.008],amber:[.35,.0006,.08,.008],stop:[.4,.0008,.10,.01],
  mirror:[.25,.0008,.08,.012],trim:[.13,.005,.03,.03],floor:[1,0,.5,.02],pipe:[.10,.0010,.03,.012],rim:[.24,.0010,.11,.006],bolts:[.12,.0010,.04,.02,.014]}
};
