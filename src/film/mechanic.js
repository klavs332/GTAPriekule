// The mechanic at Hades Garage. The workshop suit and moving joints come from
// the same rig as Gatis. Shape the skin and the roots of the beard together.
import * as T from 'three';
import {castActor} from './actors.js';
import {shape} from './team/shape.js';
import {contours} from './team/contours.js';
import {light} from '../device.js';

function groom(row,p,st,tris,color){
 const keep=[],smooth=T.MathUtils.smoothstep;
 let seed=213;
 const random=()=>(seed=seed*16807%2147483647)/2147483647;
 // One pair of triangles per lock, two roots then two tips. Short at the
 // temples, full under the jaw, tapering towards the end of the chin.
 for(let i=0;i<tris.length;i+=6){
  const v=tris[i],w=tris[i+1];
  if(st[2*v+1]>32767)continue;
  const x=p[3*v],a=Math.abs(x),y=p[3*v+1],brow=(st[2*v]+st[2*w])*.5/65535*row.uv[2]+row.uv[0]>.375;
  if(y>(brow?1.783:1.75))continue;
  const jaw=smooth(a,.025,.059),under=1-smooth(y,1.628,1.672+.045*jaw);
  const length=brow?0:under*(.034-.010*jaw)*(.64+.58*random());
  const grey=!brow&&random()<.12,shade=(grey?168:76)*(.63+.65*random());
  const dx=length*(.32*(random()-.5)+x*1.6),dz=length*(.31+.28*random());
  for(const k of [0,1,2,4]){
   const j=tris[i+k],tip=k>=2;
   if(tip){p[j*3]+=dx;p[j*3+1]-=length;p[j*3+2]+=dz}
   const tint=tip?shade:.65*shade;
   color.set([tint,tint*.87,tint*.82],4*j);
  }
  for(let k=0;k<6;k++)keep.push(tris[i+k]);
 }
 return new Uint16Array(keep);
}

export async function mechanic(){
 const actor=await castActor('gatis',{map:()=>import('./team/kristians.jpg'),index:2,iris:[.55,.69,.78],
  opening:.73,groom,shape:(...args)=>shape(2,...args),badge:'HADES'});
 actor.group.name='Hades Garage · mehāniķis';
 const skin=actor.group.getObjectByName('gatis skin').geometry;
 if(!light)contours(skin);
 // The cropped beard darkens the skin between the strands along the jaw.
 const {position:p,color}=skin.attributes,s=T.MathUtils.smoothstep;
 for(let i=0;i<p.count;i++){
  const a=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i);
  if(a>.088||y>1.75||y<1.6)continue;
  const side=s(a,.018,.069);
  const stubble=s(z,.12-.084*side,.145-.071*side)*(1-s(y,1.658+.041*side,1.677+.045*side));
  const k=1-.86*stubble;
  color.setXYZ(i,color.getX(i)*k,color.getY(i)*k,color.getZ(i)*k);
 }
 actor.group.traverse(o=>{
  if(/skin|hair/.test(o.name))o.receiveShadow=false;
  if(/skin|clothes/.test(o.name)){
   const m=o.material;m.emissiveMap=m.map;m.emissive.setRGB(.29,.23,.20);
  }
 });
 return actor;
}

// Backwards baseball cap. Origin between the eyes, bill towards the nape.
export function baseballCap(){
 const cap=new T.Group(),pi=Math.PI;
 const twill=new T.MeshStandardMaterial({color:0x17191e,roughness:.89,side:T.DoubleSide});
 const trim=new T.MeshStandardMaterial({color:0x34363b}),steel=new T.MeshStandardMaterial({color:0x999389,metalness:.63,roughness:.32});
 function sew(geometry,m,x,y,z){
  const mesh=new T.Mesh(geometry,m);mesh.position.set(x,y,z);mesh.castShadow=mesh.userData.moves=true;cap.add(mesh);return mesh;
 }
 const crown=new T.SphereGeometry(1,48,20,0,2*pi,0,pi/2),p=crown.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),y=p.getY(i);
  // Arched opening just over the strap.
  const gap=z>.8?.031*Math.sqrt(Math.max(0,1-(x/.44)**2)):0;
  p.setXYZ(i,.095*x,.092*y+gap*(1-y)**3,.121*z);
 }
 crown.computeVertexNormals();
 sew(crown,twill,0,.048,-.084);
 sew(new T.CylinderGeometry(.095,.094,.018,48,1,true,.43,2*pi-.86),twill,0,.041,-.084).scale.z=1.27;
 sew(new T.SphereGeometry(1,32,12),twill,0,.041,-.236).scale.set(.093,.006,.071);
 sew(new T.SphereGeometry(.006,12,8),trim,0,.141,-.084);
 for(let i=0;i<6;i++){
  const a=i*pi/3+pi/6,points=[];
  for(let j=0;j<=14;j++){
   const k=pi*j/28;
   points.push(new T.Vector3(.095*Math.cos(k)*Math.sin(a),.048+.092*Math.sin(k),-.084+.121*Math.cos(k)*Math.cos(a)));
  }
  sew(new T.TubeGeometry(new T.CatmullRomCurve3(points),16,.0008,4),trim,0,0,0);
 }
 sew(new T.CylinderGeometry(.096,.096,.014,24,1,true,-.5,1),trim,0,.041,-.084).scale.z=1.27;
 for(const x of [-.024,-.01])sew(new T.BoxGeometry(.002,.019,.004),steel,x,.041,.036);
 for(const y of [.033,.049])sew(new T.BoxGeometry(.016,.002,.004),steel,-.017,y,.036);
 sew(new T.BoxGeometry(.04,.012,.003),twill,-.041,.039,.033).rotation.y=-.37;
 cap.rotation.x=-.056;
 return cap;
}
