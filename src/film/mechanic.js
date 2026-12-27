// The mechanic at H.G. The workshop suit and moving joints come from
// the same rig as Gatis. Shape the skin and the roots of the beard together.
import * as T from 'three';
import {HG} from '../places.js';
import {portraitActor} from './team/actor.js';
import {svilpe} from './team/profiles.js';

function groom(row,p,st,tris,color){
 const keep=[],smooth=T.MathUtils.smoothstep;
 let seed=213;
 const random=()=>(seed=seed*16807%2147483647)/2147483647;
 // One pair of triangles per lock. Leave the roots on the moving face.
 // Spread the sides below the jaw, keeping the moustache clear of the lips.
 for(let i=0;i<tris.length;i+=6){
  const v=tris[i],w=tris[i+1];
  if(st[2*v+1]>32767)continue;
  const x=p[3*v],a=Math.abs(x),y=p[3*v+1],brow=(st[2*v]+st[2*w])*.5/65535*row.uv[2]+row.uv[0]>.375;
  if(y>(brow?1.783:1.75))continue;
  const jaw=smooth(a,.021,.065),under=1-smooth(y,1.642+.017*jaw,1.673+.048*jaw);
  const length=brow?0:under*(.074-.018*jaw)*(.54+.61*random());
  const grey=!brow&&random()<.24,shade=(brow?76:grey?211:118)*(.64+.56*random());
  const dx=length*(.38*(random()-.5)+x*2.9),dz=length*(.28+.32*random());
  for(const k of [0,1,2,4]){
   const j=tris[i+k],tip=k>=2;
   if(tip){p[j*3]+=dx;p[j*3+1]-=length;p[j*3+2]+=dz}
   if(!brow)color[4*j+3]=Math.min(255,color[4*j+3]*(.63+.69*under));
   const tint=tip?shade:.69*shade;
   color.set([tint,tint*.87,tint*.82],4*j);
  }
  for(let k=0;k<6;k++)keep.push(tris[i+k]);
 }
 return new Uint16Array(keep);
}

export async function mechanic(){
 const {actor}=await portraitActor(svilpe.index,svilpe,{groom,badge:HG});
 actor.group.name=HG+' · '+svilpe.name;
 actor.group.traverse(o=>{
  if(/skin|hair/.test(o.name))o.receiveShadow=false;
  if(/skin|clothes/.test(o.name)){
   const m=o.material;m.emissiveMap=m.map;m.emissive.setRGB(.19,.16,.15);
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
