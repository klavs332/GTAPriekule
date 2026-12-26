// Small stones on the verges close to the camera, where gravel has been thrown out of a drive or an unpaved street
// (blue in ground-worn.js). One draw call, and only while they are large enough to be seen.
import * as T from 'three';
import {H} from './height.js';

const REACH=17,STEP=.42,MOST=520;
const hash=(i,j)=>{let r=Math.imul(i,374761393)+Math.imul(j,668265263);r=Math.imul(r^r>>>13,1274126177);return ((r^r>>>16)>>>0)/4294967296};
/** A broken stone, one metre across: no two corners alike, a little flat. */
function shape(){
 const g=new T.IcosahedronGeometry(.5,0),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.74+.5*hash(Math.round(x*50)+Math.round(y*70)*3,Math.round(z*60));
  p.setXYZ(i,x*k*1.15,y*k*.72,z*k);
 }
 g.computeVertexNormals();return g; // three corners of its own for each face, so the faces stay flat
}
/** `gravel(x,z)` is 0 to 1 on grass and earth, 0 elsewhere and null where the ground is not painted yet. */
export function stones(scene,gravel){
 const mesh=new T.InstancedMesh(shape(),new T.MeshLambertMaterial(),MOST);
 mesh.name='Priekule · akmentiņi';mesh.count=0;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;
 mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(MOST*3),3);
 for(const a of [mesh.instanceMatrix,mesh.instanceColor])a.setUsage(T.DynamicDrawUsage);
 scene.add(mesh);
 const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),at=new T.Vector3(),size=new T.Vector3(),tint=new T.Color();
 let X=Infinity,Z=Infinity,rest=0;
 return (x,z)=>{
  if(rest-->0||(X-x)**2+(Z-z)**2<9)return;
  let n=0,waiting=false;const R=REACH+3;
  for(let i=Math.floor((x-R)/STEP);i<=(x+R)/STEP;i++)for(let j=Math.floor((z-R)/STEP);j<=(z+R)/STEP;j++){
   const r=hash(i,j);if(r>.34||n>=MOST)continue;
   const a=(i+hash(j,i))*STEP,b=(j+hash(i+7,j))*STEP,d=Math.hypot(a-x,b-z);if(d>R)continue;
   const much=gravel(a,b);if(much===null){waiting=true;continue}
   if(r>much*.34)continue;
   // Many small ones, few as large as a fist.
   const k=hash(i-3,j+5),s=(.016+.062*k**3.2)*Math.min(1,(R+2-d)/5);
   q.setFromEuler(e.set((hash(i,j+9)-.5)*.7,k*40,(hash(i+4,j)-.5)*.7));
   m.compose(at.set(a,H(a,b)+s*.12,b),q,size.setScalar(s)).toArray(mesh.instanceMatrix.array,n*16);
   const g=.42+.34*hash(i+2,j-6);tint.setRGB(g*1.03,g*.985,g*.90,T.SRGBColorSpace).toArray(mesh.instanceColor.array,n*3);
   n++;
  }
  mesh.count=n;mesh.visible=n>0;
  for(const a of [mesh.instanceMatrix,mesh.instanceColor]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
  if(waiting)rest=12;else{X=x;Z=z}
 };
}
