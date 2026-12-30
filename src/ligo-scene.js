import * as T from 'three';
import {roadHeight} from './height.js';
import {atVecpils,circuit,walls,tips,lanes,local,fork as leaves,back as returns} from './vecpils.js';
import {edges as ligoEdges,grid,route as oval,ligoStart,beside,tracks as ligoTracks,closeTo} from './ligo.js';
import {basic,light,medium,pick} from './device.js';
import {festive} from './season.js';
import {ligoDetails,earthBanks,soil} from './ligo-details.js';
import {sample} from './shader-work.js';

/** The paint of what stands beside the track, of the stones, and a board with something written on it. */
const paints=()=>[new T.MeshLambertMaterial(),new T.MeshLambertMaterial({flatShading:true})],written=map=>new T.MeshLambertMaterial({map,side:T.DoubleSide});
const PLAIN=basic?0:pick(18,28,38); // metres to a piece of the tyre wall, beyond which all of it is plain
// Repeated shapes are instanced. Only the nearby sections need individual
// tyre profiles. A continuous dark core remains visible from across the field.
function build(group,cross=false){
 const route=cross?circuit.p:oval,tracks=cross?lanes:ligoTracks,edges=cross?walls:ligoEdges;
 const y=roadHeight(),cube=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,8);
 const rubber=new T.LatheGeometry([[.20,-.12],[.36,-.12],[.42,-.082],[.42,.082],[.36,.12],[.20,.12],[.20,-.12]].map(p=>new T.Vector2(...p)),light?8:14);
 // From some way off a tyre is only its outline. Most of them are that far.
 const plain=new T.LatheGeometry([[.20,-.12],[.40,-.118],[.42,0],[.40,.118],[.20,.12]].map(p=>new T.Vector2(...p)),light?7:10);
 const pebble=new T.IcosahedronGeometry(.5,0);
 const batches=new Map(),parts=new Map(),[material,stony]=paints();
 const obj=new T.Object3D(),color=new T.Color();
 let seed=2506;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function place(geo,x,h,z,w,height,d,angle,paint,tilt=0,roll=0){
  obj.position.set(x,h,z);obj.rotation.set(tilt,-angle,roll,'YXZ');obj.scale.set(w,height,d);
  obj.updateMatrix();
  const cell=geo===rubber?40:geo===pebble?28:0,id=cell?cell+':'+Math.floor(x/cell)+','+Math.floor(z/cell):geo.uuid;
  if(!batches.has(id))batches.set(id,{geo,rows:[]});
  batches.get(id).rows.push([obj.matrix.clone(),paint]);
 }
 const banks=cross?earthBanks(group,y,rand):null;
 const soil=[],tones=[];
 function triangle(a,b,c,shade,tint=.78+rand()*.32){
  soil.push(...a,...b,...c);
  color.setHex(shade).multiplyScalar(tint);
  for(let i=0;i<3;i++)tones.push(color.r,color.g,color.b);
 }
 function earth(line,side,tops){
  let last;
  for(let i=0;i<line.length;i++){
   const [x,z]=line[i],height=tops[i];
   const cross=[[-.69,-.12],[.26,height],[1.3,height-.12],[3.3,-.17]].map(([u,h])=>{
    const [a,b]=beside(line,i,side*(u+rand()*.21));return [a,y(a,b)+h,b];
   });
   if(last)for(let k=0;k<3;k++){
    const c=[0x877663,0xa39079,festive?0x889047:0x86bb32][k];
    triangle(last[k],cross[k],cross[k+1],c);triangle(last[k],cross[k+1],last[k+1],c);
   }
   if(i===0||i===line.length-1){
    const [a,b,c,d]=i===0?cross.slice().reverse():cross;
    triangle(a,b,c,0x877663,.9);triangle(a,c,d,0x877663,.9);
   }
   last=cross;
  }
 }
 for(const {line,bank,tops,side,give} of edges){
  if(bank){if(banks)banks.add(line,side,tops,!!give);else earth(line,side,tops);continue}
  let along=.39;
  for(let i=1;i<line.length;i++){
   const [a,b]=line[i-1],[u,v]=line[i],dx=u-a,dz=v-b,len=Math.hypot(dx,dz);
   const x=(a+u)/2,z=(b+v)/2,high=2+Number(x>2065&&z> -1365&&z< -1230);
   place(cube,x,y(x,z)+.12,z,len+.04,high*.21,.48,Math.atan2(dz,dx),0x382e27,0,Math.atan2(y(u,v)-y(a,b),len));
   for(;along<len;along+=.86){
    const x=a+dx*along/len,z=b+dz*along/len,h=y(x,z),scale=.93+rand()*.1;
    for(let k=0;k<high;k++){
     const tint=cross?(Math.floor((along+i)/1.7)+k)%2?0xc23a30:0xf0ebdf:[0x332d28,0x494138,0x423930,0x52473a,0x635444][Math.floor(rand()*5)];
     place(rubber,x+rand()*.045,h+.087+k*.228,z+rand()*.045,scale,1,scale,rand()*3,tint,rand()*.09-.045,rand()*.08-.04);
    }
   }
   along-=len;
  }
 }
 // Stones thrown out of the lane lie along both sides of it.
 for(const {p,w} of tracks)for(const side of [-1,1])for(let i=1;i<p.length;i++){
  const len=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
  for(let n=Math.floor(len*(cross?pick(0,.35,.8):pick(0,1.5,4))+rand());n>0;n--){
   const u=side*(w/2+.35-1.9*rand()**1.6),t=rand(),a=beside(p,i-1,u),b=beside(p,i,u);
   const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,size=.035+.085*rand()**2.2;
   if(tracks.some(o=>o.p!==p&&closeTo([x,z],o.p,o.w/2-1.6)))continue;
   place(pebble,x,y(x,z)+size*.28,z,size*(1+rand()*.6),size*(.55+rand()*.4),size,rand()*6,[0xccc5bb,0xe6dac8,0xb0aaa3,0xf6ecdb,0xd8c4ab][Math.floor(rand()*5)],rand()*.7,rand()*.7);
  }
 }
 if(banks)banks.finish('Vecpils');
 else{
  const bank=new T.BufferGeometry();
  bank.setAttribute('position',new T.Float32BufferAttribute(soil,3));bank.setAttribute('color',new T.Float32BufferAttribute(tones,3));bank.computeVertexNormals();
  const soilMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  soilMaterial.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 bankPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbankPos=position;');
   shader.fragmentShader='varying vec3 bankPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 sand=fract((bankPos+vec3(3.2,0.,.42))*vec3(4.01,2.31,7.1));
    float grit=fract((sand.x+sand.y*1.71)*sand.z*131.54);
    diffuseColor.rgb*=.74+.52*grit;
   `);
  };
  const earthworks=new T.Mesh(bank,soilMaterial);
  earthworks.receiveShadow=earthworks.castShadow=true;group.add(earthworks);
 }

 // Local coordinates: across the road, height above the base, forward.
 function frame(x,z,dir){
  const h=y(x,z),c=Math.cos(dir),s=Math.sin(dir);
  const at=(u,v)=>[x+c*u+s*v,z+s*u-c*v];
  function box(u,b,v,w,t,d,col,shape=cube,roll=0){
   const [X,Z]=at(u,v);place(shape,X,h+b,Z,w,t,d,dir,col,0,roll);
  }
  function sign(u,b,v,w,t,label,bg,fg='#fff6df'){
   const [X,Z]=at(u,v),id=label+bg;
   if(!parts.has(id)){
    const el=document.createElement('canvas');el.width=512;el.height=128;
    const ctx=el.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);
    ctx.strokeStyle=fg;ctx.lineWidth=5;ctx.strokeRect(6,6,500,116);
    ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 88px Arial';
    ctx.fillText(label,256,69,458);
    const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    parts.set(id,written(map));
   }
   const board=new T.Mesh(new T.PlaneGeometry(w,t),parts.get(id));
   board.position.set(X,h+b,Z);board.rotation.y=-dir;board.receiveShadow=true;group.add(board);
  }
  return {at,box,sign,h};
 }
 const steel=0x5d6160,cream=0xe6e1d3,dark=0x282e31,red=0xab202d,wood=0x806344;
 // Two boards flank the start. The race ends to its left, at the chequered line.
 if(!cross)for(const side of [-1,1]){
  const [x,z]=beside(grid,7,side*9.5),{box,sign}=frame(x,z,ligoStart.dir);
  box(0,2.1,0,.115,5.2,.115,steel);
  box(side*.69,4.19,0,1.35,.76,.045,red);box(side*.69,4.19,-.01,1.36,.16,.058,cream);
  box(0,1.55,-.14,2.6,.9,.09,dark);sign(0,1.55,-.19,2.57,.87,'LĪGO','#981d2b');
 }
 const heading=Math.atan2(route[1][0]-route[0][0],route[0][1]-route[1][1]);
 const finish=frame(...route[0],heading);
 for(const side of [-1,1]){
  finish.box(side*7,2.05,0,.17,5.3,.17,steel);
  for(let k=0;k<9;k++)finish.box(side*7,.21+k*.45,0,.23,.45,.23,k%2?red:cream);
 }
 finish.box(0,4.78,0,14.4,1.21,.2,dark);
 finish.sign(0,4.78,-.108,6.45,1.16,cross?'VECPILS   /   FINIŠS':'LĪGO   /   FINIŠS','#21272a');
 for(const s of [-1,1])for(let i=0;i<10;i++)for(let j=0;j<3;j++)
  if((i+j)%2===0)finish.box(s*(3.46+.39*i),4.39+j*.39,-.11,.39,.39,.04,cream);

 const head=new T.SphereGeometry(.5,8,6);
 function person(F,u,b,v,shirt){
  const {box}=F,scale=.9+rand()*.14,skin=rand()<.4?0xbb7950:0xd9a078;
  const jeans=rand()<.5?0x303743:0x434e5e,stance=rand()*.16,fold=rand()>.57;
  for(const s of [-1,1]){
   box(u+s*(.097+stance*.35),b+.4*scale,v,.158,.82*scale,.19,jeans,round,s*stance);
   box(u+s*(.097+stance*.76),b+.042,v,.172,.12,.275,dark);
   box(u+s*.265,b+1.12*scale,v,.14,.44*scale,.18,shirt,round,s*.16);
   box(u+s*(fold?.17:.29),b+(fold?1.02:.83)*scale,v-(fold?.1:0),.108,.33*scale,.124,skin,round,fold?-s*1.25:s*.05);
  }
  box(u,b+1.09*scale,v,.49,.69*scale,.36,shirt,round);
  box(u,b+1.57*scale,v,.25,.335*scale,.26,skin,head);
  box(u,b+1.712*scale,v,.266,.17,.27,rand()<.6?dark:wood,head);
 }
 // Put the fork marker on the island, to the left of the longer route.
 if(!cross){
  const fork=frame(2197,-1208,2.43);
  for(const side of [-1,1])fork.box(side*1.17,.92,0,.09,2.6,.09,steel);
  fork.box(0,1.96,0,3.8,1.54,.12,dark);
  fork.sign(0,2.32,-.07,3.72,.72,'←   APLIS','#764213');
  fork.sign(0,1.58,-.07,3.72,.72,'DŽOKERS  ↑','#105a71');
 }
 // As in the onboard video: blue barrels along the inside of the straight before the line, and here a board where the Joker leaves to the right.
 else{
  const BOARD=9; // metres behind the tip of the island, where its bank is firm
  const p=circuit.p,from=p.indexOf(returns);let along=0;
  for(let i=from;i<p.length+26;i++){
   const k=i%(p.length-1),[x,z]=beside(p,k,circuit.w/2+2.3),[u,v]=p[(k+1)%(p.length-1)];along+=Math.hypot(u-p[k][0],v-p[k][1]);
   if(along<5.4)continue;
   along=0;const F=frame(x,z,0);F.box(0,1.12,0,.6,.9,.6,0x2447a8,round);for(const h of [.82,1.42])F.box(0,h,0,.63,.05,.63,0x18317a,round);
  }
  const at=tips[0],dx=at[0]-leaves[0],dz=at[1]-leaves[1],far=Math.hypot(dx,dz);
  const F=frame(at[0]+dx/far*BOARD,at[1]+dz/far*BOARD,Math.atan2(dx,-dz));
  for(const side of [-1,1])F.box(side*2,1.6,0,.12,4,.12,steel);
  F.box(0,3.2,0,6.4,2.5,.14,dark);
  F.sign(0,3.8,-.08,6.2,1.18,'←   APLIS','#764213');
  F.sign(0,2.6,-.08,6.2,1.18,'DŽOKERS   →','#105a71');
 }
 // Elevated marshal platforms and the white timing hut seen on the first bend.
 const posts=cross?[local(99,-78,1.5),local(58,-5,-1.5),local(97,31,1.3),local(22,99,-1.5),
  local(43,182,3),local(-12,77,-1.5),local(31,-54,0),local(-98,-43,-1.5)]:[
  [2116,-1360,3.55],[2180,-1240,.65],[2214,-1199,2.8],[2189,-1340,4.1],
  [2123,-1395,2.1],[2038,-1434,0],[1928,-1377,1.2],[2040,-1342,.2]
 ];
 for(const [i,[x,z,a]] of posts.entries()){
  const F=frame(x,z,a),{box,sign}=F;
  for(const u of [-1,1])for(const v of [-.78,.78])box(u,.97,v,.11,2.98,.11,wood);
  box(0,1.17,0,2.32,.19,1.8,wood);
  for(const v of [-.8,.8])for(const h of [1.73,2.31])box(0,h,v,2.2,.083,.086,steel);
  for(const s of [-1,1])box(s,2.31,0,.086,.083,1.65,steel);
  box(0,1.86,-.87,1.14,.65,.06,0xe39c27);
  sign(0,1.86,-.91,1.14,.64,'T '+(i+1),'#ffa329','#191d20');
  person(F,0,1.26,.15,0xfc7824);
 }
 const hut=cross?frame(...local(93,-137,1.23)):frame(2095,-1330,Math.PI+.19);
 hut.box(0,1,0,6.4,2.75,3.4,cream);hut.box(0,2.57,0,6.45,.38,3.42,dark);
 for(const s of [-1,1])hut.box(s*3.1,2.92,0,.13,1.52,3.42,steel);
 hut.box(0,3.96,0,7.3,.18,4.04,0xa9aea9);
 for(let i=-1;i<=1;i++)hut.box(i*2.08,3.19,0,.093,1.6,3.45,steel);
 hut.sign(0,1.7,-1.72,5.9,.94,cross?'VECPILS':'PRIEKULE  •  LĪGO','#85202b');
 person(hut,1.1,2.69,.2,0xf3ae29);person(hut,-1,2.69,.2,0x35527a);

 // Spectators behind taped boundaries, the pink parasol at the S and two pit tents.
 const shirts=[0xd5d1ba,0x27323a,0x475782,0x638445,0xb93321,0xc0ad40,0x607590];
 for(const [x,z,dir,count] of cross?[local(78,-160,-.36,38),local(-48,-142,1.34+Math.PI,41),local(92,-23,-.09,36),local(-103,-82,Math.PI,24)]:[[2037,-1301,ligoStart.dir,23],[2128,-1399,1.52,18],[1981,-1450,1.01,12],[2141,-1320,2.1,14],[2070,-1330,1.63,10]]){
  const F=frame(x,z,dir);
  for(let i=0;i<count;i++){
   const u=rand()*2.75,v=(i-count/2)*1.13+(rand()-.5)*.49;
   const [a,b]=F.at(u,v);
   if(i%3===0)F.box(-1.1,y(a,b)-F.h+.38,v,.075,1.45,.075,wood);
   F.box(-1.1,y(a,b)-F.h+.84,v,.035,.075,1.18,i%2?red:cream);
   if(!light||i%2)person(F,u,y(a,b)-F.h,v,shirts[Math.floor(rand()*shirts.length)]);
  }
 }
 const parasol=cross?frame(...local(99,-11,0)):frame(2124,-1398,0);
 parasol.box(0,1.1,0,.07,2.35,.07,steel);
 parasol.box(0,2.45,0,1,.62,1,0xd9759f,new T.CylinderGeometry(.13,1.63,1,8));
 for(const [x,z,dir,col] of cross?[local(24,-182,-.35,red),local(26,-176,-.35,cream),local(28,-170,-.35,0x395d92)]:[[2090,-1292,.9,0x395d92],[2114,-1264,.9,cream],[2041,-1288,ligoStart.dir,red]]){
  const {box}=frame(x,z,dir);
  for(const a of [-2,2])for(const b of [-2,2])box(a,.97,b,.065,2.66,.065,steel);
  box(0,2.29,0,4.38,.33,4.38,col);
  box(0,2.84,0,1,.85,1,col,new T.CylinderGeometry(.37,3.09,1,4).rotateY(Math.PI/4));
 }
 for(const {geo,rows} of batches.values()){
  const mesh=new T.InstancedMesh(geo,geo===pebble?stony:material,rows.length);
  for(const [i,[matrix,paint]] of rows.entries()){
   mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(paint));
  }
  mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.castShadow=geo!==pebble;
  // Up to this distance, on a phone and on a computer.
  mesh.userData.seen=geo===pebble?pick(0,22,34):geo===rubber?light?57:126:0;
  group.add(mesh);
  if(geo!==rubber)continue;
  const far=new T.InstancedMesh(plain,material,rows.length);
  far.instanceMatrix=mesh.instanceMatrix;far.instanceColor=mesh.instanceColor;far.boundingSphere=mesh.boundingSphere;
  far.receiveShadow=far.castShadow=true;far.visible=false;group.add(far);
  Object.assign(mesh.userData,{far,box:new T.Box2().setFromPoints(rows.map(([{elements:e}])=>new T.Vector2(e[12],e[14])))});
 }
 return banks?.update;
}
export function ligoScene(scene){
 let verge;
 const cross=new T.Group();cross.name='Vecpils';cross.visible=false;
 // Vecpils is built when he comes near. Nobody may wait for its shaders then.
 scene.add(cross,sample(soil(),'Vecpils vaļņi'),sample(written(new T.DataTexture(new Uint8Array(4),1,1)),'Vecpils dēļi'),...paints().map(m=>sample(m,'Vecpils',true)));
 const group=new T.Group(),here=new T.Vector2();group.name='Līgo';scene.add(group);let details=null;
 /** Ahead of time, while loading: otherwise the first drive there freezes the picture. */
 update.build=()=>{if(group.children.length)return;if(light||medium)build(group);else details=ligoDetails(group)};
 return update;
 function update(x,z){
  group.visible=x>1360&&x<2790&&z< -650&&z> -2000;
  cross.visible=atVecpils(x,z);
  if(cross.visible){
   if(!cross.children.length)verge=build(cross,true);
   verge?.(x,z);
  }else{
   if(!group.visible)return;
   update.build();
   if(details){details(x,z);return}
  }
  here.set(x,z);
  for(const m of (cross.visible?cross:group).children)if(m.userData.seen){
   const {center,radius}=m.boundingSphere;
   const {far,box,seen}=m.userData,shown=Math.hypot(center.x-x,center.z-z)<radius+seen;
   m.visible=shown&&(!far||box.distanceToPoint(here)<PLAIN);if(far)far.visible=shown&&!m.visible;
  }
 }
}
