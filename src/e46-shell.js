// The fourth E46 at Baznīcas iela 16 has been picked over for parts. Local -Z is the nose.
import {atOnce} from './steps.js';
import * as T from 'three';
import {contactShadow} from './car.js';
import {kit,plainMaterial} from './instances.js';
import {BOARD,CONCRETE,PAINT,ZINC} from './street-surface.js';

// Use the saloon's original skin, including its wheel arches, roof and rear doors. Only the
// triangle list is different. The vertices and their shading still belong to the cars in the drive.
function*skin(source){
 // The edges of a panel share positions even where the normals split. Group them first so
 // that removing the bonnet or a bumper leaves a clean edge along the neighbouring wings.
 const p=source.attributes.position,ix=source.index.array,at=new Map(),parent=new Uint32Array(p.count);
 function root(i){
  while(parent[i]!==i)i=parent[i]=parent[parent[i]];
  return i;
 }
 for(let i=0;i<p.count;i++){
  // One key per position to a tenth of a millimetre.
  const key=(Math.round(p.getX(i)*1e4)*65536+Math.round(p.getY(i)*1e4))*65536+Math.round(p.getZ(i)*1e4);
  if(!at.has(key))at.set(key,i);
  parent[i]=at.get(key);if(i%2000===1999)yield;
 }
 yield;
 for(let i=0;i<ix.length;i+=3){
  const first=root(ix[i]);parent[root(ix[i+1])]=first;parent[root(ix[i+2])]=first;
 }
 yield;
 const bounds=new Map(),v=new T.Vector3(),keep=[];let seen=0;
 for(const i of ix){
  const id=root(i);
  if(!bounds.has(id))bounds.set(id,new T.Box3());
  bounds.get(id).expandByPoint(v.fromBufferAttribute(p,i));if(!(++seen%6000))yield;
 }
 yield;
 const panels=new Set();
 for(const [id,{min,max}] of bounds){
  const rear=min.z>.33&&max.y>.8&&Math.max(-min.x,max.x)>.75; // rear quarters, doors and their handles
  const wing=max.z<-.5&&min.y<.4&&max.y>.8;
  if(rear||wing||max.y>1.2||min.y<.18)panels.add(id); // roof and sills
 }
 for(const i of ix)if(panels.has(root(i)))keep.push(i);
 const g=new T.BufferGeometry();
 for(const [name,attr] of Object.entries(source.attributes))g.setAttribute(name,attr);
 g.setIndex(keep);return g;
}

export function* strippedE46(source,paint){
 const group=new T.Group(),lift=.205,k=kit(),red=0x93201a,inner=0x541e19,dark=0x221f1f,steel=0x635b50,rust=0x93492b;
 group.name='BMW E46 uz klučiem';
 const add=(g,m)=>{
  const mesh=new T.Mesh(g,m);mesh.position.y=lift;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
 };
 add(yield*skin(source),paint);yield;
 // Bare floor pan, transmission tunnel, seat rails and bulkheads. No seats or dashboard.
 k.as(PAINT).box(1.54,.085,2.14,inner,[0,.235,.08]).box(.28,.16,1.9,0x67221c,[0,.34,.03]);
 k.box(1.48,.60,.09,red,[0,.59,-.666],[-.12,0,0],.36).box(1.43,.54,.08,inner,[0,.67,1.13],[.28,0,0]);
 k.box(1.38,.05,.56,inner,[0,.94,1.49]).box(1.35,.055,.94,inner,[0,.47,1.73]);
 // The rear closing panel with its latch, empty lamp pockets and exposed crash beam.
 k.box(1.28,.21,.07,red,[0,.54,2.19]).box(.12,.06,.065,dark,[0,.67,2.17]);
 k.as(ZINC).box(1.45,.115,.09,steel,[0,.40,2.23],[0,0,0],.55);
 const axles=[-1.3625,1.3625];
 for(const z of axles)k.box(1.05,.082,.14,dark,[0,.255,z+.15]);
 for(const side of [-1,1]){
  yield;
  const box=(x,y,z,w,h,d,color,angle=0)=>k.box(w,h,d,color,[side*x,y,z],[0,angle*side,0],.74);
  const axle=(x,y,z,r,len,color,n=16)=>k.rod(r,[side*x,y,z],[side*(x+len),y,z],color,n);
  // Two concrete blocks and a wooden pad under each jacking point.
  for(const z of [-.80,.82]){
   k.as(CONCRETE);
   box(.71,-.122,z,.34,.22,.46,0x777268,.04);
   box(.71,.078,z,.32,.18,.43,0xaba493,-.045);
   k.as(BOARD);box(.71,.189,z,.25,.045,.36,0x916440);
  }
  k.as(PAINT);
  box(.76,.255,.02,.13,.115,1.95,red);
  box(.76,.58,-.647,.095,.64,.06,red);box(.777,.59,.395,.094,.63,.07,red);
  // The B-pillars lean in from the door tops, with just the seals left around the windows.
  k.box(.044,.446,.091,red,[side*.658,1.098,.411],[0,0,side*.397]);
  k.box(.016,.428,.069,dark,[side*.685,1.103,.419],[0,0,side*.397]);
  box(.76,.60,.755,.05,.57,.72,inner);
  box(.766,.892,.757,.045,.02,.72,dark);
  for(const y of [.40,.772])box(.813,y,-.619,.04,.054,.085,steel);
  box(.816,.694,.387,.019,.052,.04,steel);
  box(.805,.514,.693,.065,.037,.66,dark,.02);
  box(.63,.785,2.134,.25,.168,.034,dark,.35);
  box(.598,.688,2.126,.31,.033,.09,red,.35);
  box(.615,.68,1.91,.068,.47,.45,red,.12);
  box(.482,.362,1.61,.12,.18,1.18,inner);
  // Empty engine bay with the two strut towers, chassis legs and radiator support.
  box(.591,.697,-1.24,.185,.115,1.04,inner);
  box(.666,.46,-.833,.193,.41,.27,red);
  box(.582,.52,-1.722,.269,.327,.072,red);
  box(.603,.584,-1.764,.181,.113,.019,dark);
  box(.487,.325,-1.38,.145,.13,1.07,red);
  box(.485,.313,-1.91,.107,.079,.014,dark);
  k.rod(.13,[side*.565,.49,-1.33],[side*.565,.774,-1.33],red,12);
  k.rod(.066,[side*.565,.774,-1.33],[side*.565,.78,-1.33],dark,12);
  // Loose wiring at the missing lamps, ending in unplugged connectors.
  for(const [x,y,z,sign] of [[.62,.60,-1.77,-1],[.64,.77,2.15,1]]){
   const end=[side*(x-.074),y-(side>0?.25:.19),z+sign*.116];
   const lead=new T.CatmullRomCurve3([[side*x,y,z],[side*(x+.035),y-.07,z+.13*sign],end].map(p=>new T.Vector3(...p)));
   k.rod(.014,[side*x,y,z],[side*x,y,z+.04*sign],steel);
   k.add(new T.TubeGeometry(lead,8,.009,5),dark);
   k.box(.035,.047,.029,side<0?0xc2874a:steel,end,[0,.25,.27]);
  }
  k.as(ZINC);
  for(const x of [.25,.58])box(x,.297,-.04,.028,.034,.76,steel);
  for(const x of [.18,.52,.65])box(x,.40,2.278,.068,.038,.007,dark);
  for(const z of axles){
   // Bare suspension and rusty hubs. Five empty bolt holes in each flange.
   // Only the upper half of the arch is lined. There is daylight below the hub.
   k.add(new T.CylinderGeometry(.358,.358,.31,16,1,true,0,Math.PI),dark,[side*.644,.323,z],[0,0,Math.PI/2]);
   k.rod(.032,[side*.57,.73,z],[side*.67,.29,z],steel);
   for(let j=0;j<4;j++){
    const y=.48+j*.04;
    k.rod(.063,[side*(.67-(y-.29)*.23),y,z],[side*(.67-(y-.29)*.23),y+.016,z],0x383432,8);
   }
   k.rod(.035,[side*.36,.25,z+.15],[side*.71,.28,z],dark);
   axle(.63,.308,z,.093,.106,0x5f3427);
   axle(.732,.308,z,.123,.029,rust);
   axle(.76,.308,z,.049,.022,0x897562);
   axle(.78,.308,z,.028,.009,steel,6);
   for(let j=0;j<5;j++){
    const a=2*Math.PI*j/5;
    axle(.76,.308+.077*Math.cos(a),z+.077*Math.sin(a),.014,.004,dark,6);
   }
  }
 }
 k.as(PAINT).box(1.42,.066,.094,red,[0,.604,-1.798]);
 k.as(ZINC).box(1.32,.09,.062,steel,[0,.31,-1.831]);
 yield;add(k.done(),plainMaterial());
 atOnce(contactShadow(group,[-1.88,2.23],.84,{track:.71,axles:[-.80,.82]}));
 return group;
}
