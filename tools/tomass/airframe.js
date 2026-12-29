// Original game fuselage with an open, recessed port exit for the new camera.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function detail(jet){
 const hull=jet.children.find(m=>m.geometry.type==='LatheGeometry');
 const rings=[[-18,.03,-.43],[-17.88,.41,-.40],[-17.6,.72,-.34],[-16.7,1.22,-.19],[-15.1,1.66,-.02],[-13,1.85,0],[10.405,1.85,0],[11.595,1.85,0],[11.7,1.85,0],[13,1.71,.12],[15.4,1.18,.44],[17,.63,.77],[18.6,.10,1.08]];
 const mesh=new T.LatheGeometry(rings.map(([z,r])=>new T.Vector2(r,z)),128).rotateX(Math.PI/2);
 const p=mesh.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+rings[i%rings.length][2]);
 const idx=mesh.index.array,faces=[];
 for(let i=0;i<idx.length;i+=3){
  const [a,b,c]=idx.subarray(i,i+3);
  const mid=(fn)=>(fn(a)+fn(b)+fn(c))/3;
  if(mid(i=>p.getX(i))<0&&Math.abs(mid(i=>p.getY(i)))<1.10&&Math.abs(mid(i=>p.getZ(i))-11)<.6)continue;
  faces.push(a,b,c);
 }
 mesh.setIndex(faces);mesh.computeVertexNormals();hull.geometry=mesh;hull.name='Korpuss';
 for(const item of jet.children.slice()){
  if(item.position.x< -1.7&&item.position.z===11)jet.remove(item);
 }
 const layers=new Map();
 function add(color,geo){
  if(!layers.has(color))layers.set(color,[]);
  layers.get(color).push(geo.toNonIndexed());
 }
 const box=(col,x,y,z,w,h,d)=>add(col,new T.BoxGeometry(w,h,d).translate(x,y,z));
 const white=0xe6e9df,dark=0x141b20,al=0x78838a;
 box(dark,.4,0,11,.06,2.4,1.42);
 box(al,-.78,-1.052,11,2.23,.09,1.21);
 box(dark,-.78,1.095,11,2.23,.09,1.21);
 for(const sign of [-1,1]){
  const z=11+sign*.619;
  box(white,-.69,0,z,2.42,2.29,.064);
  box(dark,-1.84,.01,z,.144,2.21,.074);
  box(al,-1.91,.01,z,.04,2.21,.032);
  for(let i=0;i<21;i++){
   add(0x44484c,new T.CylinderGeometry(.010,.01,.012,8).rotateZ(Math.PI/2).translate(-1.934,-.97+i*.097,z));
  }
  for(let i=0;i<3;i++)box(dark,-.2-i*.47,0,z-sign*.039,.043,2.17,.063);
  for(const z of [-12.64,-11,-7.2,-4,-1.25,2.15,5.1,7.6,9.78]){
   if(sign<0)continue;
   add(0x989d99,new T.TorusGeometry(1.849,.005,5,96).translate(0,0,z));
  }
  // Trailing edges, flap fairings, navigation lights.
  for(let i=0;i<4;i++){
   const x=4.5+i*2.88;
   add(0xb9c0bf,new T.SphereGeometry(1,16,10).scale(.124,.135,1.08).translate(x*sign,-.91+.077*(x-3),3.22+x*.096));
  }
  for(let i=0;i<38;i++){
   const z=-11.47+i*.578;
   const g=new T.TorusGeometry(.144,.012,6,20).scale(.99,1.37,1).rotateY(1.57).translate(1.852*sign,.31,z);
   add(0x707b84,g);
  }
  for(let i=0;i<3;i++){
   box(0xeaeae2,sign*5.45,-.66,-4.67+i*.33,.064,.065,.115);
  }
 }
 for(const [color,items] of layers){
  const m=new T.Mesh(mergeGeometries(items),new T.MeshStandardMaterial({color,metalness:.45,roughness:.34,side:T.DoubleSide}));
  m.name='Apšuvums';jet.add(m);
 }
}

export function fittings({Head,Spine2}){
 const fabric=new T.MeshStandardMaterial({name:'Neilons',color:0x34362f,roughness:.77});
 const buckle=new T.MeshStandardMaterial({name:'Titāns',color:0x55595e,roughness:.24,metalness:.94});
 const red=new T.MeshStandardMaterial({name:'Rokturis',color:0xd43a0d,roughness:.41});
 function block(mat,x,y,z,w,h,d){
  const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*.33),mat);
  o.position.set(x,y,z);Spine2.add(o);return o;
 }
 block(fabric,0,-.091,.181,.305,.039,.028).rotation.x=-.14;
 block(buckle,.022,-.091,.203,.061,.049,.016);
 for(let s of [-1,1]){
  const x=s*.126;
  for(let offset of [-1,1]){
   block(buckle,x+.029*offset,.019,.191,.008,.075,.009);
   block(buckle,x,.019+.034*offset,.191,.065,.009,.009);
   block(fabric,x+.021*offset,-.07,.186,.003,.27,.005).rotation.x=-.128;
  }
  block(buckle,x,.019,.194,.062,.010,.009);
  block(fabric,x,.098,.161,.064,.037,.026);
  block(buckle,x,.137,.157,.056,.018,.023);
  const rivet=new T.Mesh(new T.SphereGeometry(.0025,10,8),buckle);
  rivet.position.set(.067*s,.101,.128);Head.add(rivet);
 }
 const pull=new T.Mesh(new T.TorusGeometry(.024,.005,9,24),red);
 pull.name='ReleaseRing';pull.position.set(-.132,-.039,.205);Spine2.add(pull);return pull;
}