// What is handed to the graphics card and what is left out because it is not in the picture.
//
// The blades of grass around the car are one draw call a layer, whichever way the camera looks. Only the
// tufts that stand in the picture are handed to the graphics card: most of them are behind the camera,
// beyond its sides or on asphalt. grass.js goes on filling its own list and knows nothing about it.
import {Frustum,InstancedBufferAttribute,DynamicDrawUsage,Matrix4,Sphere,Vector3} from 'three';
const MOVE=.6,TURN=.045; // metres and radians the camera may move before the list is made again
const ROOM=2.6;          // metres of blades around the picture, so that nothing is missing until then, not even one the wind bends
/** `hide(true)` on the result leaves the blades out of a small picture, `hide(false)` brings them back.
 * Returns a function to call with the camera and the middle of the grass before every picture of `scene`; without a camera all blades are there. */
export function bladeView(scene){
 const sides=new Float64Array(16),layers=[],frustum=new Frustum(),matrix=new Matrix4(),way=new Vector3(),eye=new Vector3();
 scene.traverse(o=>{
  const g=o.geometry,all=g?.attributes.spot;if(!all||!g.isInstancedBufferGeometry)return;
  layers.push({mesh:o,geometry:g,all,lists:new Map()});show(layers.at(-1),listOf(layers.at(-1),null));
 });
 /** Every camera has a list of its own: the mirrors of a strong computer take turns with the driver's view in every frame. */
 function listOf(l,camera){
  let list=l.lists.get(camera);
  if(!list)l.lists.set(camera,list={all:l.all,part:new InstancedBufferAttribute(new Float32Array(l.all.array.length),4).setUsage(DynamicDrawUsage),count:0,version:-1,eye:new Vector3(),way:new Vector3(),fov:0,wide:0});
  return list;
 }
 function show({geometry:g},list){if(g.attributes.spot!==list.part)g.setAttribute('spot',list.part);g.instanceCount=list.count}
 function fill(l,camera,X,Z){
  const from=l.all.array,to=l.part.array,end=l.all.filled??from.length,{planes}=frustum;let n=0; // behind `filled` are leftovers
  // The grass is a square around the car, but the shader lets it end in a circle: nothing stands in the corners.
  let half=0;for(let i=0;i<end;i+=4){const d=from[i]-X;if(d>half)half=d;else if(-d>half)half=-d}
  half=(half+MOVE)*(half+MOVE);
  // Tens of thousands of tufts several times a second: the four sides of the picture as plain numbers.
  for(let k=0;k<4;k++){const {normal:p,constant}=planes[k];sides[k*4]=p.x;sides[k*4+1]=p.y;sides[k*4+2]=p.z;sides[k*4+3]=constant+ROOM}
  const a=sides[0],b=sides[1],c=sides[2],d=sides[3],e=sides[4],f=sides[5],g=sides[6],h=sides[7],p=sides[8],q=sides[9],r=sides[10],s=sides[11],t=sides[12],u=sides[13],v=sides[14],w=sides[15],all=!camera;
  for(let i=0;i<end;i+=4){
   if(!(from[i+3]>=0))continue;
   const x=from[i],y=from[i+1],z=from[i+2],dx=x-X,dz=z-Z;
   if(dx*dx+dz*dz>half)continue;
   if(!all&&(a*x+b*y+c*z+d<0||e*x+f*y+g*z+h<0||p*x+q*y+r*z+s<0||t*x+u*y+v*z+w<0))continue;
   to[n]=x;to[n+1]=y;to[n+2]=z;to[n+3]=from[i+3];n+=4;
  }
  l.count=n/4;
  if(n){l.part.clearUpdateRanges();l.part.addUpdateRange(0,n);l.part.needsUpdate=true}
 }
 const hidden=[];
 function hide(on){
  if(on)for(const {mesh} of layers){if(mesh.visible){mesh.visible=false;hidden.push(mesh)}}
  else while(hidden.length)hidden.pop().visible=true;
 }
 return Object.assign(look,{hide});
 function look(camera,x,z){
  if(!layers.length)return;
  if(camera){
   camera.updateMatrixWorld();eye.setFromMatrixPosition(camera.matrixWorld);camera.getWorldDirection(way);
   frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  }
  for(const layer of layers){
   if(!layer.mesh.visible)continue;
   const l=listOf(layer,camera);
   if(l.version!==l.all.version||camera&&(Math.abs(l.fov-camera.projectionMatrix.elements[5])>=.01||Math.abs(l.wide-camera.projectionMatrix.elements[0])>=.01||l.eye.distanceToSquared(eye)>=MOVE**2||l.way.distanceToSquared(way)>=TURN**2)){
    fill(l,camera,x,z);l.version=l.all.version;l.eye.copy(eye);l.way.copy(way);if(camera){l.fov=camera.projectionMatrix.elements[5];l.wide=camera.projectionMatrix.elements[0]}
   }
   show(layer,l);
  }
 }
}
const box=new Float64Array(7);
/** The middles and the largest scale of `count` matrices, into `box`. On its own because it only ever meets plain numbers: inside `fit`
 * every new kind of mesh made the browser throw the compiled loop away, and until it is compiled again each number is an object. */
function measure(array,count){
 box.fill(Infinity,0,3).fill(-Infinity,3,6)[6]=0;
 for(let i=0,k=0;i<count;i++,k+=16){
  const x=array[k+12],y=array[k+13],z=array[k+14];
  if(x<box[0])box[0]=x;if(y<box[1])box[1]=y;if(z<box[2])box[2]=z;if(x>box[3])box[3]=x;if(y>box[4])box[4]=y;if(z>box[5])box[5]=z;
  for(let j=k;j<k+12;j+=4){const x=array[j],y=array[j+1],z=array[j+2],s=x*x+y*y+z*z;if(s>box[6])box[6]=s}
 }
}
/**
 * Fits the bounds of an instanced mesh to what is in it now, so that it is left out of the views it is not in.
 * Above all out of the small map of the moving things, which is drawn in every frame. `spare` is room for
 * whatever falls over or grows.
 */
export function fit(mesh,spare=4){
 const {geometry}=mesh;measure(mesh.instanceMatrix.array,mesh.count);
 if(!geometry.boundingSphere)geometry.computeBoundingSphere();
 const [a,b,c,d,e,f,most]=box,{center,radius}=geometry.boundingSphere,sphere=mesh.boundingSphere??=new Sphere();
 const padding=(center.length()+radius)*Math.sqrt(most)+spare;
 sphere.center.set(a+d,b+e,c+f).multiplyScalar(.5);sphere.radius=Math.sqrt((d-a)**2+(e-b)**2+(f-c)**2)/2+padding;
 return padding;
}
/** Neighbourhoods are round. Drop the empty corners of the box without losing
 * the margin for the largest object, wind or a falling post from fit(). */
export function tighten(mesh,padding){
 const m=mesh.instanceMatrix.array,mid=mesh.boundingSphere.center;
 let reach=0;
 for(let i=12;i<mesh.count*16;i+=16)
  reach=Math.max(reach,(m[i]-mid.x)**2+(m[i+1]-mid.y)**2+(m[i+2]-mid.z)**2);
 mesh.boundingSphere.radius=Math.sqrt(reach)+padding;
}
