// Service cart, reel and inspection light. Local origin is the front left hub.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {shade} from './props.js';

export function bay(parent,floor,night){
 const cart=new T.Group(),parts=new Map(),pi=Math.PI;
 cart.position.set(1.69,floor(1.69,1.14)+.018,1.14);cart.rotation.y=-.49;parent.add(cart);
 const rubber=0x171b22,steel=0x939da6,paint=night?0x156c92:0xba261a,amber=0xf9aa18;
 function fit(g,c,x,y,z,rx=0,ry=0,rz=0){
  if(!parts.has(c))parts.set(c,[]);
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
  parts.get(c).push(g.index?g.toNonIndexed():g);
 }
 const box=(c,w,h,d,...p)=>fit(new T.BoxGeometry(w,h,d),c,...p);
 const tube=(c,r,h,...p)=>fit(new T.CylinderGeometry(r,r,h,16),c,...p);
 const hose=(c,r,points,steps)=>fit(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),steps,r,7),c,0,0,0);
 // Swivel castors, folded handles and five drawers. Leave the top one ajar.
 for(const x of [-.29,.29])for(const z of [-.16,.16]){
  tube(rubber,.054,.041,x,.054,z,pi/2);tube(steel,.027,.046,x,.054,z,pi/2);
  box(steel,.041,.087,.033,x,.109,z);
 }
 box(rubber,.74,.62,.47,0,.445,0);
 for(const side of [-1,1])box(paint,.046,.64,.48,side*.356,.45,0);
 for(let i=0;i<5;i++){
  const y=.22+.118*i,z=i===4?.082:0;
  box(paint,.65,.107,.44,0,y,z+.024);
  box(steel,.59,.017,.024,0,y+.031,z+.254);
  box(rubber,.56,.012,.018,0,y+.016,z+.254);
 }
 box(rubber,.79,.041,.53,0,.78,0);
 box(steel,.74,.013,.48,0,.805,0);
 for(let i=0;i<8;i++){
  const x=.04*i-.08,r=.011+.0008*i;
  tube(steel,r,.054,x,.84,.16);tube(rubber,.7*r,.003,x,.868,.16);
 }
 // Spray can, oil bottle and a long breaker bar.
 tube(amber,.037,.19,-.25,.91,.036);tube(rubber,.035,.038,-.25,1.02,.036);
 tube(rubber,.042,.148,-.16,.884,.036);tube(paint,.026,.057,-.16,.975,.036);
 tube(steel,.011,.47,.087,.83,-.105,0,0,pi/2);
 tube(rubber,.018,.145,.257,.834,-.105,0,0,pi/2);tube(steel,.027,.036,-.144,.833,-.105);
 // A coiled airline hanging clear of the wheels.
 tube(steel,.015,.15,-.43,.687,0,0,0,pi/2);
 const coil=[];
 for(let i=0;i<=120;i++){
  const a=i*pi/10;coil.push([-.391-i*.00081,.505+.159*Math.cos(a),.128*Math.sin(a)]);
 }
 hose(amber,.009,coil,160);
 hose(amber,.009,[coil.at(-1),[-.54,.56,.14],[-.56,.16,.13],[-.59,.055,.28],[-.61,.017,.55],[-.42,.017,.65],[-.31,.017,.5]],35);
 tube(steel,.015,.085,-.31,.018,.46,pi/2);
 // Twin LED strips on a telescopic mast.
 tube(rubber,.022,.78,.28,1.18,-.18);tube(steel,.014,.59,.28,1.77,-.18);
 box(rubber,.53,.19,.075,.28,2.045,-.18);
 for(const y of [2.01,2.08])box(0xfff3cf,.48,.037,.013,.28,y,-.132);
 for(const [color,geos] of parts){
  const material=color===0xfff3cf?new T.MeshBasicMaterial({color}):new T.MeshPhongMaterial({color,shininess:35,specular:0x393e41});
  const mesh=new T.Mesh(mergeGeometries(geos),material);
  mesh.castShadow=mesh.receiveShadow=true;cart.add(mesh);
 }
 const contact=shade(1.38,.9,.81);contact.position.y=.014;cart.add(contact);
 // Two work lights for the night shoot only. Kept off the town outside the scene.
 if(night){
  const key=new T.PointLight(0xffd69a,6,5,2),rim=new T.PointLight(0x82cfff,4,5,2);
  key.position.set(1.5,2.03,1.45);rim.position.set(-1.85,1.56,1.72);
  parent.add(key,rim);
 }
}
