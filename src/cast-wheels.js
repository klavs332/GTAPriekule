// Every car gets the same kind of rim: cast silver with a turned lip over a dark well. The shape of
// the rim itself says where its face, its gaps and its lip are, so any casting fits. At speed the
// spokes dissolve into a disc with their average shape, as the eye and a camera see them. A disc
// takes a tenth of the triangles, asks for no textures and is not drawn at all below walking pace.
import * as T from 'three';
import {finish} from './car-finish.js';

const CELLS=112,RINGS=12,CUT=.045,smooth=T.MathUtils.smoothstep;
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();

/** Looks at a rim from outside (+X) and measures it ring by ring. */
function*measure(g){
 const {position:p,normal,cavity}=g.attributes,index=g.index,count=index?index.count:p.count,at=i=>index?index.getX(i):i;
 let radius=0;for(let i=0;i<p.count;i++)radius=Math.max(radius,Math.hypot(p.getY(i),p.getZ(i)));
 const high=new Float32Array(CELLS*CELLS).fill(-1),tone=new Float32Array(CELLS*CELLS),k=CELLS/2/radius;
 let work=0;
 for(let i=0;i<count;i+=3){
  if((work+=25)>9000){work=0;yield}
  const I=at(i),J=at(i+1),K=at(i+2);
  a.fromBufferAttribute(p,I);b.fromBufferAttribute(p,J);c.fromBufferAttribute(p,K);
  if(Math.max(a.x,b.x,c.x)<0)continue;
  const area=(b.y-a.y)*(c.z-a.z)-(c.y-a.y)*(b.z-a.z);if(Math.abs(area)<1e-10)continue;
  const cell=v=>Math.min(CELLS-1,Math.max(0,Math.floor((v+radius)*k))),face=n.fromBufferAttribute(normal,I).x,shade=cavity?cavity.getX(I):0;
  const y0=cell(Math.min(a.y,b.y,c.y)),z0=cell(Math.min(a.z,b.z,c.z)),y1=cell(Math.max(a.y,b.y,c.y)),z1=cell(Math.max(a.z,b.z,c.z));work+=(y1-y0+1)*(z1-z0+1);
  for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++){
   const Y=(y+.5)/k-radius,Z=(z+.5)/k-radius;
   const v=((Y-a.y)*(c.z-a.z)-(c.y-a.y)*(Z-a.z))/area,w=((b.y-a.y)*(Z-a.z)-(Y-a.y)*(b.z-a.z))/area;
   if(v<0||w<0||v+w>1)continue;
   const x=a.x+v*(b.x-a.x)+w*(c.x-a.x),o=y*CELLS+z;
   if(x>high[o]){high[o]=x;tone[o]=(.45+.55*Math.abs(face))*(1-.7*shade)}
  }
 }
 const face=new Float32Array(RINGS).fill(-1),rings=Array.from({length:RINGS},()=>[]);
 for(let y=0;y<CELLS;y++)for(let z=0;z<CELLS;z++){
  const r=Math.hypot(y+.5-CELLS/2,z+.5-CELLS/2)/CELLS*2;if(r<1)rings[Math.floor(r*RINGS)].push(y*CELLS+z);
 }
 yield;
 // The face is the ninth tenth of each ring from below: a stray bolt or the valve does not count.
 const share=[],light=[];
 rings.forEach((cells,i)=>{
  const h=cells.map(o=>high[o]).sort((p,q)=>p-q);face[i]=h[Math.floor(h.length*.92)];
  const solid=cells.filter(o=>high[o]>face[i]-CUT);
  share[i]=solid.length/cells.length;light[i]=solid.reduce((s,o)=>s+tone[o],0)/solid.length;
 });
 // From here outwards the rim is whole and looks the same however fast it turns.
 let whole=RINGS;while(whole>2&&share[whole-1]>.97)whole--;
 return {radius,face,share,light,whole};
}

/** The disc of the turning spokes. Colour and alpha are what a ring shows on average. */
function dish({radius,face,share,light,whole},low){
 const pos=[],colour=[],index=[],sides=low?16:28;
 const ring=(r,x,s,l)=>{for(let j=0;j<sides;j++){const t=2*Math.PI*j/sides;pos.push(x+.0035,r*Math.cos(t),r*Math.sin(t));colour.push(l,l,l,s)}};
 ring(.0005,face[0],share[0],light[0]);
 for(let i=0;i<whole;i+=low?3:1)ring((i+.5)/RINGS*radius,face[i],share[i],light[i]);
 const last=Math.min(whole,RINGS-1);ring(whole/RINGS*radius,(face[whole-1]+face[last])/2,share[whole-1],light[whole-1]);
 for(let i=1;i<pos.length/3/sides;i++)for(let j=0;j<sides;j++){const p=(i-1)*sides+j,q=(i-1)*sides+(j+1)%sides;index.push(p,p+sides,q,q,p+sides,q+sides)}
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colour,4));
 g.setIndex(index);g.computeVertexNormals();return g;
}

/** `form` is a uniform: radius, where the whole outer ring starts, blur 0..1. `extra` is {key,code,spun}: caps and bolts, still and turning. */
export function silver(like,extra,form,face,spun){
 // Black pressed steel stays dull and keeps the colours it was given.
 const {vertexColors}=like,{steel}=like.userData,m=new T.MeshPhongMaterial({vertexColors:spun||vertexColors,side:spun?T.FrontSide:T.DoubleSide,shininess:90,specular:0x6a6c6e,transparent:!!spun,depthWrite:!spun});
 if(steel){m.shininess=14;m.specular.set(0x1c1916)}
 m.color.set(steel?spun?steel:0xffffff:vertexColors&&!spun?0xd6d8da:0xbfc3c7);
 m.defines={NO_SNOW:1,...spun&&{SPUN:1}};m.name=spun?'spun rim':like.name||'cast rim';finish(m,steel?'matte':'wheel');
 const before=m.onBeforeCompile,key=m.customProgramCacheKey(),code=extra?.[spun?'spun':'code']||'';
 m.customProgramCacheKey=()=>key+(steel?'-steel':'')+(spun?'-spun':'')+(code?'-'+extra.key:'');
 m.onBeforeCompile=(sh,r)=>{
  before.call(m,sh,r);
  Object.assign(sh.uniforms,{rimForm:form,rimFace:{value:face}},extra?.uniforms);
  sh.vertexShader='varying vec3 rimAxle,rimOut;\n'+sh.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n rimAxle=normalMatrix*vec3(1.,0.,0.);rimOut=normalMatrix*vec3(0.,position.yz);');
  sh.fragmentShader=(extra?.declare||'')+`uniform vec3 rimForm;uniform float rimFace[${RINGS}];varying vec3 rimAxle,rimOut;
   // Metres below the face of the rim at this radius.
   float rimDeep(vec3 p){
    float at=clamp(length(p.yz)/rimForm.x*${RINGS}.-.5,0.,${RINGS-1}.);int i=min(int(at),${RINGS-2});
    return mix(rimFace[i],rimFace[i+1],at-float(i))-p.x;
   }
  `+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   ${spun?'':`if(rimForm.z>0.&&length(carPoint.yz)<rimForm.y&&rimDeep(carPoint)<${CUT}
    &&fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))<rimForm.z)discard;`}`)
   .replace('#include <opaque_fragment>',`${code}${spun?'diffuseColor.a*=rimForm.z;':''}\n#include <opaque_fragment>`);
 };
 return m;
}

/** Shares the normals of the drawn castings again, by the area of the faces: a broad flat face stays flat
 * and only the narrow bevels round it turn. Folds sharper than about 45 degrees stay sharp. */
export function*resurface(g){
 const p=g.attributes.position,nm=g.attributes.normal,faces=[],spots=new Map(),keys=[];
 for(let i=0;i<p.count;i+=3){
  if(i%1200===1197)yield;
  a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);
  const f=new T.Vector3().crossVectors(b,c),size=f.length()||1e-12;faces.push({f,u:f.clone().divideScalar(size)});
  for(let j=i;j<i+3;j++){
   const key=[p.getX(j),p.getY(j),p.getZ(j)].map(v=>Math.round(v*2e4)).join();keys.push(key);
   if(!spots.has(key))spots.set(key,[]);spots.get(key).push(faces.length-1);
  }
 }
 yield;
 for(let i=0;i<p.count;i++){
  if(i%1500===1499)yield;
  const {u}=faces[Math.floor(i/3)];n.set(0,0,0);
  for(const k of spots.get(keys[i]))if(faces[k].u.dot(u)>.70)n.add(faces[k].f);
  // The outer face of a pressed shape is cut into long slivers. Only its general direction counts.
  if(Math.abs(u.x)>.9)n.normalize().multiplyScalar(.25).setX(Math.sign(u.x));
  n.normalize();nm.setXYZ(i,n.x,n.y,n.z);
 }
}

const forms=new Map(),box=new T.Box3(),size=new T.Vector3(),into=new T.Matrix4(),own=new T.Matrix4();
/** The mesh with the spokes: clearly smaller than the tyre, and the richest of those at the very outside. */
function findRim(rolling,side){
 rolling.updateWorldMatrix(true,true);into.copy(rolling.matrixWorld).invert();
 const all=[];let tyre=0;
 rolling.traverse(o=>{
  if(!o.isMesh)return;
  o.geometry.computeBoundingBox();own.multiplyMatrices(into,o.matrixWorld);box.copy(o.geometry.boundingBox).applyMatrix4(own);
  const across=Math.max(box.getSize(size).y,size.z);tyre=Math.max(tyre,across);
  all.push({o,across,out:side>0?box.max.x:-box.min.x,back:side>0?box.min.x:-box.max.x,flip:own.elements[0]*side<0});
 });
 const rims=all.filter(r=>r.across>.5*tyre&&r.across<.9*tyre&&r.o.geometry.attributes.position.count>300),out=Math.max(...rims.map(r=>r.out)),count=r=>r.o.geometry.attributes.position.count;
 const rim=rims.filter(r=>r.out>out-.02).sort((p,q)=>count(q)-count(p))[0];
 // Grooves and bolts laid on top of the spokes have to go with them.
 if(rim)rim.inlaid=all.filter(r=>r!==rim&&r.across>.15*tyre&&r.back>out-.03).map(r=>r.o);
 return rim;
}

/** Gives the wheels their castings. Returns update(front m/s, rear m/s, driver's view). */
export function*castWheels(wheels,kind,radius,low){
 const spin=[new T.Vector3(),new T.Vector3()],mats=[],spun=[[],[]],inlays=[[],[]];
 for(const wheel of wheels){
  const axle=wheel.front?0:1,rim=findRim(wheel.rolling,Math.sign(wheel.pivot.position.x)||1);
  if(!rim)continue;
  const {o,flip}=rim;
  // The outside always points along +X, whichever side of the car the casting was made for.
  if(flip){o.geometry.rotateY(Math.PI);o.rotation.y+=Math.PI}
  const key=[kind,axle,!!low,o.geometry.attributes.position.count].join();
  if(!forms.has(key)){yield;const form=yield*measure(o.geometry);yield;forms.set(key,{form,disc:dish(form,low)})}
  const {form,disc}=forms.get(key);
  if(!mats[axle]){
   spin[axle].set(form.radius,form.whole/RINGS*form.radius,0);
   mats[axle]=[false,true].map(blurred=>silver(o.material,o.geometry.userData.cast||o.material.userData.cast,{value:spin[axle]},form.face,blurred));
  }
  o.material=mats[axle][0];
  const mesh=new T.Mesh(disc,mats[axle][1]);
  mesh.name='spun rim';mesh.userData.moves=true;mesh.visible=false;mesh.renderOrder=3;
  o.add(mesh);spun[axle].push(mesh);inlays[axle].push(...rim.inlaid);yield;
 }
 return (front,rear,hidden)=>{
  for(let i=0;i<2;i++){
   const share=hidden?0:smooth(Math.abs(i?rear:front)*.31/radius,5,9.5);
   spin[i].z=share;for(const mesh of spun[i])mesh.visible=share>0;
   for(const mesh of inlays[i])mesh.visible=share<.5;
  }
 };
}
