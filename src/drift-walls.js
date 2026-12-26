// The walls of a drift contest: painted concrete barriers with boards between them, and stacks of tyres
// where cars run wide. A few draw calls in all. Where they stand is in drift-tracks.js.
import * as T from 'three';
import {handOver} from './memory.js';
import {roadHeight} from './height.js';
import {pick,ultra} from './device.js';
import {tread,tyre} from './tyres.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {stacks} from './drift-tracks.js';

// Half the width of a barrier at these heights, and how far up the picture that is.
const PROFILE=[[.30,-.14,0],[.30,.09,.12],[.18,.34,.36],[.125,.93,.93],[.09,.98,1]];
function barrier(){
 const pos=[],uv=[],index=[],quad=(p,t)=>{const n=pos.length/3;p.forEach(q=>pos.push(...q));t.forEach(q=>uv.push(...q));index.push(n,n+1,n+2,n,n+2,n+3)};
 // Both long sides carry the picture the right way round. Every face has its own corners, so edges stay sharp.
 for(const s of [1,-1])for(let i=0;i<PROFILE.length-1;i++){
  const [a,b,v]=PROFILE[i],[c,d,w]=PROFILE[i+1];
  quad([[s*a,b,s*.5],[s*a,b,-s*.5],[s*c,d,-s*.5],[s*c,d,s*.5]],[[0,v],[1,v],[1,w],[0,w]]);
 }
 const [w,h]=PROFILE.at(-1);quad([[w,h,.5],[w,h,-.5],[-w,h,-.5],[-w,h,.5]],[[0,.96],[1,.96],[1,.99],[0,.99]]);
 for(const s of [1,-1])for(let i=0;i<PROFILE.length-1;i++){
  const [a,b,v]=PROFILE[i],[c,d,w]=PROFILE[i+1];quad([[-s*a,b,s*.5],[s*a,b,s*.5],[s*c,d,s*.5],[-s*c,d,s*.5]],[[.002,v],[.012,v],[.012,w],[.002,w]]);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
}
// Red, white and the boards.
const LOOKS=[['#b8271c'],['#e4e1d8'],['#16324a','#ffd166','PRIEKULES DRIFTS'],['#a32a1c','#fff4df','TURBO'],['#1f5675','#f4fbff','SPRAUSLAS'],['#17211b','#8dff9a','ČIPOJU VISU']];
function picture(){
 const W=pick(512,1024,1024,2048),H=W/4,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H*LOOKS.length;
 const c=canvas.getContext('2d');let seed=77;const rand=()=>(seed=seed*16807%2147483647)/2147483647;
 LOOKS.forEach(([paint,ink,text],row)=>{
  c.save();c.translate(0,(LOOKS.length-1-row)*H);c.beginPath();c.rect(0,0,W,H);c.clip();c.scale(W/1024,W/1024);
  c.fillStyle='#a3a19b';c.fillRect(0,0,1024,256);
  c.fillStyle=paint;c.fillRect(0,0,1024,196);
  // Paint has chipped off along the lower edge and the corners.
  for(let i=0;i<70;i++){c.fillStyle='#a3a19b';const x=rand()*1024,r=2+rand()*7;c.beginPath();c.ellipse(x,196+rand()*4,r*1.6,r,0,0,7);c.fill()}
  for(let i=0;i<26;i++){const e=rand()<.5?rand()*14:1010+rand()*14,y=rand()*196;c.beginPath();c.ellipse(e,y,2+rand()*5,2+rand()*6,0,0,7);c.fill()}
  if(text){
   c.fillStyle=ink;c.fillRect(24,20,976,5);c.fillRect(24,168,976,5);
   c.textAlign='center';c.textBaseline='middle';c.font='800 104px Inter,Arial,sans-serif';c.fillText(text,512,100,930);
  }
  // Pores, dirt splashed up from below and black marks where tyres have rubbed.
  for(let i=0;i<1500;i++){c.fillStyle=rand()<.6?'#00000016':'#ffffff18';c.fillRect(rand()*1024,rand()*256,1+rand()*3,1+rand()*2)}
  const dirt=c.createLinearGradient(0,256,0,110);dirt.addColorStop(0,'#2d2820a8');dirt.addColorStop(1,'#2d282000');c.fillStyle=dirt;c.fillRect(0,110,1024,146);
  c.lineCap='round';
  for(let i=0;i<9;i++){const x=rand()*900,y=120+rand()*90;c.strokeStyle='#15131133';c.lineWidth=2+rand()*7;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+70,y-8+rand()*12,x+90+rand()*170,y+rand()*12);c.stroke()}
  // Slots for the forklift, and the dark joint at either end.
  c.fillStyle='#1c1a18';for(const x of [230,700])c.fillRect(x,228,94,28);
  c.fillStyle='#1c1a18b0';c.fillRect(0,0,7,256);c.fillRect(1017,0,7,256);
  c.restore();
 });
 const map=handOver(new T.CanvasTexture(canvas));map.colorSpace=T.SRGBColorSpace;map.anisotropy=pick(2,4,8,16);return map;
}
const TALL=4,HIGH=.225; // tyres in a stack, metres each
/** Four tyres on top of each other, turned from one outline. */
function stack(around,fine){
 const p=[],shade=[],add=(r,y,s)=>{p.push(new T.Vector2(r,y));shade.push(s)};
 for(let i=0;i<TALL;i++){
  const y=i*HIGH;
  if(fine){add(.262,y+.004,.25);add(.318,y+.035,.9);add(.335,y+.11,1);add(.318,y+.19,.9);add(.262,y+HIGH-.004,.25)}
  else{add(.30,y,.5);add(.332,y+HIGH/2,1)}
 }
 const top=TALL*HIGH;add(.235,top,1);add(.19,top-.02,.7);add(.18,top-.16,.15);add(0,top-.18,.06);
 const g=new T.LatheGeometry(p,around),colour=[];
 for(let i=0;i<=around;i++)for(const s of shade){const q=ultra?s*.45:s;colour.push(q,q,q)}
 g.setAttribute('color',new T.Float32BufferAttribute(colour,3));return g;
}
/** Strong computers see four single tyres with tread and side walls, none of them lying quite straight. */
function pile(around){
 const parts=[];
 for(let i=0;i<TALL;i++){
  const g=tyre(around).toNonIndexed(),n=g.attributes.position.count,shade=new Float32Array(n*3),p=g.attributes.position;g.scale(.79,.93,.79);
  // Dark inside, and where one lies on the other.
  for(let k=0;k<n;k++){const r=Math.hypot(p.getX(k),p.getZ(k)),s=Math.min(1,Math.max(.12,(r-.16)*9))*(1-.45*Math.min(1,Math.abs(p.getY(k))/.115)**6);shade.fill(s,k*3,k*3+3)}
  g.setAttribute('color',new T.BufferAttribute(shade,3));
  g.rotateX(.02*Math.sin(i*5+1));g.rotateY(i*1.9);g.translate(.014*Math.sin(i*3.1),(i+.5)*HIGH,.014*Math.cos(i*2.3));parts.push(g);
 }
 return mergeGeometries(parts);
}
const MOST=760,STACKS=900,NEAR=pick(18,30,48,34);
export function driftWalls(scene){
 const solid=barrier(),row=new T.InstancedBufferAttribute(new Float32Array(MOST),1),concrete=new T.MeshStandardMaterial({map:picture(),roughness:.84});solid.setAttribute('row',row);
 concrete.onBeforeCompile=sh=>{sh.vertexShader='attribute float row;\n'+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv.y=(clamp(vMapUv.y,.012,.988)+row)/'+LOOKS.length+'.;')};
 concrete.customProgramCacheKey=()=>'drift-walls';
 const rubber=new T.MeshStandardMaterial({vertexColors:true,roughness:.93});
 const make=(g,m,most)=>{const mesh=new T.InstancedMesh(g,m,most);mesh.name='drift-walls';mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=1;scene.add(mesh);return mesh};
 const mesh=make(solid,concrete,MOST),near=make(ultra?pile(18):stack(pick(8,10,14),true),ultra?new T.MeshStandardMaterial({map:tread(),vertexColors:true,roughness:.93}):rubber,STACKS),far=make(stack(pick(5,6,8,14),ultra),rubber,STACKS);
 const pose=new T.Object3D(),paint=(ultra?[0x46433f,0x524d48,0x3e3c3a,0xc23a2a,0x4a4743,0xe6e2d6]:[0x17181a,0x1c1c1e,0x141517,0xb3261b,0x18191b,0xdad7cd]).map(c=>new T.Color(c));
 // One of each under the ground until the first frame, so that the shaders are ready before a contest.
 pose.position.y=-500;pose.updateMatrix();for(const m of [mesh,near,far]){m.setMatrixAt(0,pose.matrix);if(m!==mesh)m.setColorAt(0,paint[0])}
 let shown=null,drawn=false,list=[],from=null;
 function build(walls){
  shown=walls;from=null;const height=roadHeight();let n=0;
  for(const {x,z,dx,dz,tyres} of walls){
   if(tyres||n>=MOST)continue;
   const a=height(x,z),b=height(x+dx,z+dz),length=Math.hypot(dx,dz);
   pose.position.set(x+dx/2,(a+b)/2,z+dz/2);pose.rotation.set(-Math.atan2(b-a,length),Math.atan2(dx,dz),0,'YXZ');pose.scale.set(1,1,length+.01);
   pose.updateMatrix();mesh.setMatrixAt(n,pose.matrix);
   // Short pieces have no room for words.
   row.array[n]=n%7===3&&length>2.2?2+(n-3)/7%4:n%2;n++;
  }
  mesh.count=n;mesh.instanceMatrix.needsUpdate=row.needsUpdate=true;
  list=stacks(walls).slice(0,STACKS).map(({x,z},i)=>{
   pose.position.set(x,height(x,z)-.01,z);pose.rotation.set(.02*Math.sin(i*7),i*2.4,.02*Math.sin(i*5));pose.scale.setScalar(1);pose.updateMatrix();
   return {x,z,matrix:pose.matrix.clone(),colour:paint[i%paint.length]};
  });
 }
 /** Round tyres near the car, plain ones farther away. */
 function sort(car){
  from=[car.x,car.z];near.count=far.count=0;
  for(const s of list){const m=Math.hypot(s.x-car.x,s.z-car.z)<NEAR?near:far;m.setMatrixAt(m.count,s.matrix);m.setColorAt(m.count++,s.colour)}
  for(const m of [near,far])m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
 }
 /** `walls` of the track, or null. */
 return (walls,car)=>{
  mesh.visible=near.visible=far.visible=!!walls||!drawn;drawn=true;
  if(!walls)return;
  if(walls!==shown)build(walls);
  if(!from||Math.hypot(car.x-from[0],car.z-from[1])>6)sort(car);
 };
}
