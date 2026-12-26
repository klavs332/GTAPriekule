// What is drawn at given points of the last frame. A drawn line needs dozens of points and most of the
// town is a few huge merged meshes, so the triangles behind the drawing are picked out once for all of them.
import * as T from 'three';

/** `skip()` is the player's own car: one looks through it. `aim(u,v)` is the direction of a point, as three.js wants it. */
export function looker(scene,camera,skip,aim){
 // Leaves and railings are cut out of their texture, so a ray must pass through the holes.
 let pixel;
 function hole(material,uv){
  const {map}=material,image=map?.image;
  if(!material.alphaTest||!uv||!(image?.width>0)||image.data===null)return false; // a phone no longer has the picture, see handOver() in memory.js
  const p=map.transformUv(uv.clone()),u=Math.min(image.width-1,Math.floor(p.x*image.width)),v=Math.min(image.height-1,Math.floor(p.y*image.height));
  if(image.data)return image.data.length===image.width*image.height*4&&image.data[(v*image.width+u)*4+3]<255*material.alphaTest;
  pixel??=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d',{willReadFrequently:true});
  pixel.clearRect(0,0,1,1);pixel.drawImage(image,-u,-v);
  return pixel.getImageData(0,0,1,1).data[3]<255*material.alphaTest;
 }
 function seen(){
  const meshes=[];
  const own=skip(),collect=o=>{
   if(!o.visible||o===own)return;
   // Effects, the sky and the blades of grass are placed by their shaders, not by their geometry.
   const m=[].concat(o.material||[])[0];
   if(o.isMesh&&o.layers.test(camera.layers)&&!o.geometry.isInstancedBufferGeometry&&!(m.isShaderMaterial&&!o.isInstancedMesh)&&!(m.transparent&&!m.depthWrite))meshes.push(o);
   for(const c of o.children)collect(c);
  };
  collect(scene);return meshes;
 }
 /** The part of the view that holds all the directions. */
 function beam(aims){
  const points=aims.map(({x,y})=>[(x+1)/2,(1-y)/2]);
  const side=k=>{const all=points.map(p=>p[k]),from=Math.min(...all)-.002;return [from,Math.max(...all)+.002-from]};
  const [x,w]=side(0),[y,h]=side(1),eye=camera.clone(false),{aspect}=camera;
  eye.setViewOffset(aspect,1,x*aspect,y,w*aspect,h);
  return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(eye.projectionMatrix,camera.matrixWorldInverse));
 }
 const stand=(geometry,o,matrix,at)=>{
  const m=new T.Mesh(geometry,o.material);
  m.matrixWorld.copy(matrix);m.userData={of:o,at};return m;
 };
 /** The same mesh with only the triangles that reach into the beam, or null. */
 function part(o,planes){
  const {geometry}=o,{index,groups,drawRange}=geometry,position=geometry.attributes.position,inverse=o.matrixWorld.clone().invert();
  const local=planes.map(p=>p.clone().applyMatrix4(inverse)),out=new Uint8Array(position.count);
  for(let i=0;i<out.length;i++){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i);let code=0;
   for(let k=0;k<local.length;k++){const {normal:n,constant}=local[k];if(n.x*x+n.y*y+n.z*z+constant<0)code|=1<<k}
   out[i]=code;
  }
  const total=index?index.count:position.count,most=Math.min(total,drawRange.start+drawRange.count),kept=[],own=new T.BufferGeometry();
  for(const g of Array.isArray(o.material)?groups:[{start:0,count:total,materialIndex:0}]){
   const from=kept.length;
   for(let i=Math.max(g.start,drawRange.start),end=Math.min(most,g.start+g.count);i+2<end;i+=3){
    const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;
    if(!(out[a]&out[b]&out[c]))kept.push(a,b,c);
   }
   if(kept.length>from)own.addGroup(from,kept.length-from,g.materialIndex);
  }
  if(!kept.length)return null;
  own.attributes=geometry.attributes;own.setIndex(kept);own.boundingSphere=geometry.boundingSphere;
  return stand(own,o,o.matrixWorld);
 }
 function near(points){
  const view=beam(points),list=[],ball=new T.Sphere(),matrix=new T.Matrix4();
  for(const o of seen()){
   const {geometry}=o;
   if(o.isSkinnedMesh||o.isBatchedMesh||o.morphTargetInfluences?.length){list.push(o);continue}
   if(!geometry.attributes.position)continue;
   if(!geometry.boundingSphere)geometry.computeBoundingSphere();
   if(o.isInstancedMesh){
    for(let i=0;i<o.count;i++){
     o.getMatrixAt(i,matrix);matrix.premultiply(o.matrixWorld);
     if(matrix.determinant()&&view.intersectsSphere(ball.copy(geometry.boundingSphere).applyMatrix4(matrix)))
      list.push(stand(geometry,o,matrix,matrix.elements.slice(12,15)));
    }
   }else if(view.intersectsSphere(ball.copy(geometry.boundingSphere).applyMatrix4(o.matrixWorld))){
    const some=(geometry.index||geometry.attributes.position).count>600&&o.matrixWorld.determinant()?part(o,view.planes):o;
    if(some)list.push(some);
   }
  }
  return list;
 }
 function name(o,material){
  const what=[];
  for(;o&&o!==scene;o=o.parent){
   if(o.name)what.push(o.name);
   if(o.userData.building)what.push('b.i '+o.userData.building);
   if(o.userData.source)what.push(o.userData.source);else if(o.userData.high!==undefined)what.push('zeme (src/ground.js)');
  }
  if(material.name)what.push('materiāls '+material.name);
  return [...new Set(what)].join(' · ');
 }
 /**
  * What is at each of these points, [0..1, 0..1] from the top left corner. Null for the sky, else
  * {x,y,z,distance,what,normal, at: where the thing itself stands, if it is one of many alike}.
  */
 return points=>{
  if(!points.length)return [];
  const aims=points.map(p=>aim(...p)),list=near(aims),ray=new T.Raycaster(),turn=new T.Matrix3();ray.far=camera.far;
  return aims.map(to=>{
   ray.setFromCamera(to,camera);
   for(const {point,distance,object,face,uv} of ray.intersectObjects(list,false)){
    const material=[].concat(object.material)[face?.materialIndex??0]||[].concat(object.material)[0];
    if(hole(material,uv))continue;
    const normal=face?.normal.clone().applyNormalMatrix(turn.getNormalMatrix(object.matrixWorld));
    if(normal?.dot(ray.ray.direction)>0)normal.negate();
    return {x:point.x,y:point.y,z:point.z,distance,what:name(object.userData.of||object,material),normal:normal?.toArray(),at:object.userData.at};
   }
   return null;
  });
 };
}
