// Rims some inches bigger or smaller inside the same tyre: the rubber gets thinner or thicker by as much as the rim grows or
// shrinks, and the wheel stays as tall as it was, as on a real car.
import * as T from 'three';
import {styleOf,finishOf,validOffset} from './rim-styles.js';
import {customRim,caliper} from './custom-rims.js';
const STEP=.0127,TREAD=.95; // metres an inch adds to the radius of the rim; from this share of the wheel outwards is the tread, which stays
const cut=new WeakMap(),into=new T.Matrix4(),back=new T.Matrix4(),v=new T.Vector3(),n=new T.Vector3();

/** How far the meshes under `pivot` reach from the axle: [[mesh,its matrix in the wheel,metres]]. The driver's view hides wheels, that changes nothing here. */
function reaches(pivot){
 pivot.updateWorldMatrix(true,true);into.copy(pivot.matrixWorld).invert();
 const list=[];
 pivot.traverse(o=>{
  if(!o.isMesh||o.name==='spun rim')return;
  const own=into.clone().multiply(o.matrixWorld),p=o.geometry.attributes.position;let far=0;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(own);far=Math.max(far,Math.hypot(v.y,v.z))}
  list.push([o,own,far]);
 });
 return list;
}
/** The rubber for a wheel that is scaled by `k`: below `bead` it goes with the rim, the tread stays where it was, the wall lies between. */
function rubber(source,own,k,bead,edge){
 const made=cut.get(source)||new Map();cut.set(source,made);
 const key=k.toFixed(5);if(made.has(key))return made.get(key);
 const g=source.clone(),P=source.attributes.position,N=source.attributes.normal,pos=new Float32Array(P.count*3),nor=new Float32Array(P.count*3),slope=(edge-bead*k)/(edge-bead);
 back.copy(own).invert();
 for(let i=0;i<P.count;i++){
  v.fromBufferAttribute(P,i).applyMatrix4(own);n.fromBufferAttribute(N,i).transformDirection(own);
  const r=Math.hypot(v.y,v.z),to=r<=bead?r*k:r<edge?bead*k+(r-bead)*slope:r,f=r>1e-6?to/r/k:1;
  // A wall squeezed towards the axle leans the other way. The scale of the whole wheel is undone here too.
  const tilt=r>bead&&r<edge?k/slope:r>=edge?k:1,s=r>1e-6?(n.y*v.y+n.z*v.z)/r*(tilt-1):0;
  if(s){n.y+=s*v.y/r;n.z+=s*v.z/r;n.normalize()}
  v.y*=f;v.z*=f;v.applyMatrix4(back).toArray(pos,i*3);n.transformDirection(back).toArray(nor,i*3);
 }
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.boundingBox=g.boundingSphere=null;
 made.set(key,g);return g;
}
// A replacement follows the spinning hub. The tread and original wheel positions stay put.
function measure({pivot,rolling}){
 const all=reaches(pivot),out=Math.max(...all.map(q=>q[2])),tyre=[],stock=[],side=Math.sign(pivot.position.x)||1;
 let bead=0,face=0;
 for(const [o,own,r] of all){
  if(r<=.92*out){stock.push([o,o.visible]);bead=Math.max(bead,r);continue}
  tyre.push({o,own,stock:o.geometry});
  const p=o.geometry.attributes.position;
  for(let i=0;i<p.count;i++)face=Math.max(face,side*v.fromBufferAttribute(p,i).applyMatrix4(own).x);
 }
 const paints=new Map();
 rolling.traverse(o=>{
  if(o.name==='spun rim')for(const m of [o.material,o.parent.material])paints.set(m,m.color.clone());
 });
 return {pivot,rolling,tyre,stock,paints,bead,face,side,edge:out*TREAD};
}
export function rimSize(wheels){
 const centers=wheels.map(w=>w.pivot.position.x);
 let parts=null,now=0,style,model,clampMesh,finish,shift=0,rearShift=0;
 return (inches,id,color,offset=0,rearOffset=offset)=>{
  const move=validOffset(offset)?offset:0;
  const back=validOffset(rearOffset)?rearOffset:move;
  if(move!==shift||back!==rearShift){
   wheels.forEach(({pivot,front},i)=>{pivot.position.x=centers[i]+Math.sign(centers[i])*(front?move:back)/100});
   shift=move;rearShift=back;
  }
  const next=styleOf(id),tone=finishOf(color);
  if(inches===now&&next===style&&tone===finish)return !!style;
  parts??=wheels.map(measure);
  if(next!==style||tone!==finish){
   if(model){model.geometry.dispose();model.material.dispose()}
   if(!next&&clampMesh){clampMesh.geometry.dispose();clampMesh.material.dispose();clampMesh=null}
   if(next)clampMesh??=caliper();
   model=next?customRim(tone?{...next,color:tone.color}:next):null;
   for(const p of parts){
    for(const [m,base] of p.paints)m.color.set(tone?.color||base);
    if(p.caliper&&!next){p.pivot.remove(p.caliper);p.caliper=null}
    if(p.rim)p.rolling.remove(p.rim);
    for(const [o,visible] of p.stock)o.visible=!next&&visible;
    p.rim=model?.clone();
    if(!p.rim)continue;
    p.rim.name='Pulveris';p.rim.userData.moves=true;
    p.rim.position.x=p.side*(p.face-.004);
    p.rim.rotation.y=p.side<0?Math.PI:0;
    p.rolling.add(p.rim);
    if(!p.caliper){
     p.caliper=clampMesh.clone();p.caliper.name='Pulveris caliper';
     p.caliper.position.x=p.rim.position.x;
     p.caliper.rotation.z=p.side<0?Math.PI:0;
     p.caliper.scale.setScalar(p.bead);
     p.pivot.add(p.caliper);
    }
   }
   style=next;finish=tone;
  }
  now=inches;
  for(const {pivot,edge,bead,tyre,rim} of parts){
   const k=1+inches*STEP/bead;pivot.scale.set(1,k,k);
   if(rim)rim.scale.setScalar(bead);
   for(const {o,own,stock} of tyre)o.geometry=inches?rubber(stock,own,k,bead,edge):stock;
  }
  return !!style;
 };
}
