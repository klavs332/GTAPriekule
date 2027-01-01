import * as T from 'three';

// Distance to each end of the skin, then height of its seam below the lamps, in metres.
export const seams={
 fabia:[2.025,1.935,.55,.586],
 vespa:[.83,.995,.13,.13],vespa70:[.83,.995,.13,.13],
 bmw:[2.09,2.34,.53,.62],e46t:[2.13,2.34,.545,.655],golf:[2.17,1.98,.59,.645],
 golf3:[2.06,1.97,.524,.562],gc8:[2.11,2.23,.50,.53],gsx:[2.21,2.06,.505,.71],c5:[2.39,2.32,.49,.45],civic:[2.12,1.95,.49,.53],golf3t:[2.06,1.97,.524,.562],bora:[2.14,2.25,.505,.58],
 a4:[2.26,2.29,.565,.588],s4:[2.21,2.28,.565,.575],audi80:[2.20,2.28,.549,.556],audi80r:[2.20,2.28,.555,.600],passat:[2.30,2.41,.585,.665],b6:[2.28,2.45,.60,.57],superb:[2.325,2.544,.60,.75],tt:[2.08,1.94,.55,.605],
 e36ti:[2.03,2.01,.50,.60],e36:[2.03,2.24,.50,.60],e39:[2.28,2.50,.525,.64],xc60:[2.34,2.32,.62,.605],
 e91:[2.14,2.385,.522,.576],e91d:[2.14,2.385,.522,.576],e90:[2.14,2.385,.522,.60],m4:[2.185,2.47,.555,.66],m5e60:[2.29,2.53,.585,.70],g63:[2.33,2.50,.72,.72],cls500:[2.49,2.46,.46,.58],t5:[2.64,2.95,.68,.635],t5vp:[2.65,2.65,.68,.53],getz:[1.94,1.94,.507,.53],zigulis:[1.81,2.256,.50,.50],twingo:[1.784,1.651,.545,.645]
};

/** Where the bumpers of this car are: from the wheel arches, front and rear, outwards, and below the seams, front and rear. */
export const bumperEnds=(kind,axles)=>[...axles.map(z=>Math.abs(z)+.30),...seams[kind].slice(2)];

// Split triangles at the seam for a clean edge along the boot lid.
// Both pieces get the same UVs, shading and bent positions along the new edge.
/** At once, for the bumpers of the tuning kits. */
export function split(...a){const work=splitting(...a);for(;;){const {done,value}=work.next();if(done)return value}}
// In steps for dents.js. From the first change to the end it is one, so that no half of it is drawn.
function*splitting(g,rest,distance){
 const keep=[],loose=[],extra=[],index=g.index?.array,count=index?.length??distance.length;
 function cross(a,b){
  const t=distance[a]/(distance[a]-distance[b]);
  return distance.length+extra.push({a,b,t})-1;
 }
 for(let i=0;i<count;i+=3){
  if(i%6000===5997)yield;
  let a=index?index[i]:i,b=index?index[i+1]:i+1,c=index?index[i+2]:i+2;
  const A=distance[a]>0,B=distance[b]>0,C=distance[c]>0;
  if(A===B&&B===C){(A?loose:keep).push(a,b,c);continue}
  // Rotate until a is the corner on its own side of the cut.
  if(A===B)[a,b,c]=[c,a,b];
  else if(A===C)[a,b,c]=[b,c,a];
  const x=cross(a,b),y=cross(a,c);
  (distance[a]>0?loose:keep).push(a,x,y);
  (distance[a]>0?keep:loose).push(x,b,c,x,c,y);
 }
 if(!loose.length)return;
 yield;
 // Release the previous index if this panel was drawn with a dent already.
 g.dispose();
 function extend(src){
  const n=src.itemSize,dst=new T.BufferAttribute(new src.array.constructor((src.count+extra.length)*n),n,src.normalized);
  if(!src.isInterleavedBufferAttribute)dst.array.set(src.array);
  else for(let i=0;i<src.count;i++)for(let k=0;k<n;k++)dst.setComponent(i,k,src.getComponent(i,k));
  let i=src.count;
  for(const {a,b,t} of extra){
   for(let k=0;k<n;k++)dst.setComponent(i,k,src.getComponent(a,k)*(1-t)+src.getComponent(b,k)*t);
   i++;
  }
  return dst;
 }
 if(extra.length)for(const [name,attr] of Object.entries(g.attributes)){
  g.setAttribute(name,extend(attr));
  if(rest[name])rest[name]=extend(new T.BufferAttribute(rest[name],attr.itemSize)).array;
 }
 g.setIndex(keep);
 return piece(g,loose);
}

// Copy just the loose triangles. A later impact must not reshape a part lying on the road.
function piece(source,indices){
 const remap=new Map(),g=new T.BufferGeometry();
 for(let i=0;i<indices.length;i++){
  const j=indices[i];
  if(!remap.has(j))remap.set(j,remap.size);
  indices[i]=remap.get(j);
 }
 g.setIndex(indices);
 for(const [name,a] of Object.entries(source.attributes)){
  const n=a.itemSize,b=new T.BufferAttribute(new a.array.constructor(remap.size*n),n,a.normalized);
  for(const [from,to] of remap)for(let k=0;k<n;k++)b.setComponent(to,k,a.getComponent(from,k));
  g.setAttribute(name,b);
 }
 return g;
}

// The reinforcement, two mounts and the radiator behind the plastic cover, in one draw.
function reinforcement(sign,tip,top,half){
 const positions=[],colors=[],normals=[],tint=new T.Color(),cube=new T.BoxGeometry().toNonIndexed();
 function block(x,y,z,w,h,d,color){
  tint.setHex(color);
  const {position:p,normal:n}=cube.attributes;
  for(let i=0;i<p.count;i++){
   positions.push(x+w*p.getX(i),y+h*p.getY(i),sign*(tip-z)+d*p.getZ(i));
   normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(...tint);
  }
 }
 block(0,top-.17,.46,half*1.52,.32,.28,0x15181b);
 if(sign<0)for(let i=0;i<10;i++)block(0,top-.29+i*.034,.27,.87,.012,.02,0x3e4547);
 for(const side of [-1,1]){
  block(side*half*.61,top-.13,.31,.16,.17,.34,0x34383b);
  block(side*half*.61,top-.13,.13,.09,.082,.025,0x121416);
 }
 block(0,top-.13,.204,half*1.68,.112,.1,0x52565a);
 block(0,top-.13,.152,half*1.62,.038,.009,0x292c30);
 const g=new T.BufferGeometry();
 for(const [name,data] of [['position',positions],['normal',normals],['color',colors]])g.setAttribute(name,new T.Float32BufferAttribute(data,3));
 const bar=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}));
 bar.castShadow=bar.userData.moves=true;
 return bar;
}

const vertical=new T.Vector3(0,1,0);
export function bumper({axles,chassis,track},kind,scene,ground,blocked,sign,blow){
 const rear=sign>0?1:0,s=seams[kind],tip=s[rear],top=s[rear+2];
 const sill=Math.abs(axles[rear])+.36,beam=kind==='t5'&&rear;
 const cover=new T.Group(),bounds=new T.Box3(),point=new T.Vector3(),velocity=new T.Vector3();
 const matrix=new T.Matrix4();
 let bar,age=0,spin=0,twist=0;
 const near=({center:c,radius:r})=>c.y-r<top+.05&&c.z*sign+r>Math.max(sill,tip-.6);
 // Test the undamaged vertices in car space. The cut runs back towards each wheel arch.
 function*take({mesh,into},g,rest){
  if(Array.isArray(mesh.material)||g.drawRange.count!==Infinity)return false;
  const n=rest.position.length/3,distance=new Float32Array(n);
  let any=false;
  for(let i=0;i<n;i++){
   const {x,y,z}=point.fromArray(rest.position,3*i).applyMatrix4(into),end=z*sign;
   const side=T.MathUtils.smoothstep(Math.abs(x),.40,.8);
   distance[i]=beam?Math.min(end-2.81,3.03-end,y-.408,top-y):
    Math.min(end-sill,end-tip+.27+.30*side,top+(rear?.012:.035)*side-y);
   if(distance[i]>0)any=true;
  }
  if(!any)return false;
  yield;const skin=yield*splitting(g,rest,distance);
  if(!skin)return false;
  const panel=new T.Mesh(skin,mesh.material);
  panel.matrix.copy(into);panel.matrixAutoUpdate=false;
  panel.castShadow=mesh.castShadow;panel.userData.moves=true;
  panel.renderOrder=mesh.renderOrder;
  skin.computeBoundingBox();bounds.union(skin.boundingBox.clone().applyMatrix4(into));
  // Keep the already cut pieces on the car while the other panels are in the queue.
  if(!cover.parent)chassis.add(cover);
  cover.add(panel);
  return true;
 }
 function release(){
  const centre=bounds.getCenter(new T.Vector3());
  for(const mesh of cover.children)mesh.matrix.setPosition(point.setFromMatrixPosition(mesh.matrix).sub(centre));
  chassis.localToWorld(cover.position.copy(centre));chassis.getWorldQuaternion(cover.quaternion);
  const side=T.MathUtils.clamp(blow.x,-1,1);
  velocity.set(side*1.85,.56,sign*Math.min(2.4,blow.speed*.083)).applyQuaternion(cover.quaternion);
  spin=-sign*3.4;twist=side*sign*1.7;
  bar=reinforcement(sign,tip,top,track||.75);
  chassis.add(bar);scene.add(cover);
 }
 function drop(){
  cover.removeFromParent();
  for(const m of cover.children)m.geometry.dispose();
  cover.clear();
 }
 // The centre of a curved cover can be much higher than its torn corners.
 function bottom(){
  cover.updateMatrix();
  let low=Infinity;
  for(const panel of cover.children){
   const e=matrix.multiplyMatrices(cover.matrix,panel.matrix).elements,p=panel.geometry.attributes.position.array;
   for(let i=0;i<p.length;i+=3)low=Math.min(low,p[i]*e[1]+p[i+1]*e[5]+p[i+2]*e[9]+e[13]);
  }
  return low;
 }
 function update(dt,pending){
  if(!bar){
   if(pending||!cover.children.length)return;
   release();
  }
  if(!cover.parent)return;
  age+=dt;
  if(age>10){drop();return}
  if(!velocity.lengthSq())return;
  const p=cover.position;
  for(let left=dt;left>0;left-=.02){
   const step=Math.min(left,.02);
   if(blocked?.(p.x+velocity.x*step,p.z+velocity.z*step,.16,true)){
    velocity.x*=-.23;velocity.z*=-.23;
   }
   velocity.y-=9.81*step;p.addScaledVector(velocity,step);
   cover.rotateX(step*spin);cover.rotateOnWorldAxis(vertical,step*twist);
   const sink=ground(p.x,p.z)+.008-bottom();
   if(sink>0){
    p.y+=sink;velocity.y=Math.abs(velocity.y)*.28;
    const friction=Math.exp(-step*9);
    velocity.x*=friction;velocity.z*=friction;spin*=.74;twist*=.78;
    if(velocity.lengthSq()<.012&&Math.abs(spin)<.06){velocity.setScalar(0);break}
   }
  }
 }
 function dispose(){
  drop();
  if(bar){bar.removeFromParent();bar.geometry.dispose();bar.material.dispose()}
 }
 return {near,take,update,dispose};
}
