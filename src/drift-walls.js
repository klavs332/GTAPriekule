// The concrete barriers of a drift contest, drawn in one call: red and white, a wide foot and a
// narrow top. Where they stand is in drift-tracks.js.
import * as T from 'three';
import {roadHeight} from './height.js';
// Half the width of a barrier at these heights.
const PROFILE=[[.30,-.12],[.30,.08],[.17,.32],[.11,.86]];
function barrier(){
 const pos=[],index=[],ring=[...PROFILE,...PROFILE.map(([w,y])=>[-w,y]).reverse()];
 // Sides and top. Every face has its own corners, so the edges stay sharp.
 for(let i=0;i<ring.length-1;i++){
  const [a,b]=ring[i],[c,d]=ring[i+1],n=pos.length/3;
  pos.push(a,b,-.5,a,b,.5,c,d,.5,c,d,-.5);index.push(n,n+2,n+1,n,n+3,n+2);
 }
 for(const s of [-1,1])for(let i=0;i<PROFILE.length-1;i++){
  const [a,b]=PROFILE[i],[c,d]=PROFILE[i+1],n=pos.length/3;
  pos.push(-a,b,s*.5,a,b,s*.5,c,d,s*.5,-c,d,s*.5);s>0?index.push(n,n+1,n+2,n,n+2,n+3):index.push(n,n+2,n+1,n,n+3,n+2);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();return g;
}
const MOST=420;
export function driftWalls(scene){
 const mesh=new T.InstancedMesh(barrier(),new T.MeshStandardMaterial({color:0xffffff,roughness:.86}),MOST);
 mesh.name='drift-walls';mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=1;
 const pose=new T.Object3D(),red=new T.Color(0xc22a1e),white=new T.Color(0xe6e4dc);
 // One of them under the ground until the first frame, so that its shader is ready before a contest.
 pose.position.y=-500;pose.updateMatrix();mesh.setMatrixAt(0,pose.matrix);mesh.setColorAt(0,white);scene.add(mesh);
 let shown=null,drawn=false;
 /** `walls` of the track, or null. */
 return walls=>{
  mesh.visible=!!walls||!drawn;drawn=true;
  if(!walls||walls===shown)return;
  shown=walls;const height=roadHeight();mesh.count=Math.min(MOST,walls.length);
  for(let i=0;i<mesh.count;i++){
   const {x,z,dx,dz}=walls[i],a=height(x,z),b=height(x+dx,z+dz),length=Math.hypot(dx,dz);
   pose.position.set(x+dx/2,(a+b)/2,z+dz/2);pose.rotation.set(-Math.atan2(b-a,length),Math.atan2(dx,dz),0,'YXZ');pose.scale.set(1,1,length+.03);
   pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);mesh.setColorAt(i,i%2?red:white);
  }
  mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
 };
}
