// Fallback for consoles without WebGL 2. Both backends see the same town, vehicle, materials and camera.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {softwareRenderer} from './software-renderer.js';
import {webgl1Renderer} from './webgl1-renderer.js';

// Trees are normally drawn from an atlas made with WebGL at startup. Keep their surveyed dimensions,
// individual colours and falling motion with a single crown and trunk per instance.
export function simpleTree({across,from=.16,cone,girth}){
 const base=Math.max(.16,from),wide=across*.47;
 const crown=cone?new T.ConeGeometry(wide,1-base,7).toNonIndexed():new T.IcosahedronGeometry(1,1).scale(wide,(1-base)/2,wide);
 crown.translate(0,(1+base)/2,0);
 const trunk=new T.CylinderGeometry(.012,girth||.024,base+.15,5,1,true).toNonIndexed().translate(0,(base+.15)/2,0);
 const geometry=mergeGeometries([trunk,crown],true);
 return {geometry,material:[new T.MeshLambertMaterial({color:0xb28575}),new T.MeshLambertMaterial()]};
}

export function basicRenderer(canvas){
 let gl,backend;
 try{
  gl=canvas.getContext('webgl',{alpha:false,antialias:false});
  if(gl)backend=webgl1Renderer(gl);
 }catch(error){
  if(gl){
   // A driver may accept WebGL but reject the program. A canvas with a context
   // cannot switch to 2D. Replace it before makeWorld installs the controls.
   console.warn(error);
   const fresh=canvas.cloneNode(false);canvas.replaceWith(fresh);canvas=fresh;
  }
 }
 backend??=softwareRenderer(canvas);
 const frustum=new T.Frustum(),clip=new T.Matrix4(),instance=new T.Matrix4(),sphere=new T.Sphere(),tint=new T.Color();
 const FAR=135;
 let camera,fy;
 function part(o,transform,mat,start,end,land){
  if(mat?.visible&&mat.color&&mat.opacity>=.08&&!mat.isShaderMaterial&&end>start)backend.mesh(o,transform,mat,start,end,land,tint,frustum);
 }
 function object(o){
  if(!o.isMesh||!o.layers.test(camera.layers)||o.geometry.isInstancedBufferGeometry)return;
  const g=o.geometry,land=o.userData.high!==undefined;
  if(g.attributes.position?.itemSize!==3)return;
  if(!g.boundingSphere)g.computeBoundingSphere();
  const {start,count}=g.drawRange,end=Math.min(start+count,(g.index||g.attributes.position).count);
  for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
   let transform=o.matrixWorld;tint.setRGB(1,1,1);
   if(o.isInstancedMesh){
    o.getMatrixAt(i,instance);transform=instance.premultiply(o.matrixWorld);
    if(o.instanceColor)o.getColorAt(i,tint);
   }
   sphere.copy(g.boundingSphere).applyMatrix4(transform);
   const distance=sphere.center.distanceTo(camera.position)-sphere.radius;
   if(distance>FAR||sphere.radius*fy<distance*.8||!frustum.intersectsSphere(sphere))continue;
   if(Array.isArray(o.material)){
    for(const group of g.groups)part(o,transform,o.material[group.materialIndex],Math.max(start,group.start),Math.min(end,group.start+group.count),land);
   }else part(o,transform,o.material,start,end,land);
  }
 }
 function render(scene,eye){
  camera=eye;scene.updateMatrixWorld();camera.updateMatrixWorld();
  clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(clip);
  fy=canvas.height*.5*camera.projectionMatrix.elements[5];
  backend.begin(camera);
  // Opaque roads first, then transparent contact shadows, glass and markings.
  for(const o of scene.children)if(o.userData.high!==undefined)o.traverseVisible(object);
  for(const o of scene.children)if(o.userData.high===undefined)o.traverseVisible(object);
  backend.end();
 }
 return {domElement:canvas,render,extensions:{has:()=>false},setDrawingBufferSize:backend.setDrawingBufferSize};
}
