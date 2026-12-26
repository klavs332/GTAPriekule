// The red crown cap of a Mežpils bottle, the first thing to collect in free driving.
// All of it is drawn here: the letters are strokes, so they look the same on every computer.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {light,medium} from './device.js';

const pi=Math.PI,TEETH=21; // as on every real crown cap
export const SIZE=1.1; // metres across: far larger than life, so it is seen from a moving car
const RED='#c4101f',GOLD='#e3b354',PALE='#f7dc97',WHITE='#fffaf0';

/** MEŽPILS in strokes, each letter 1 high with y down: its width and its lines. */
const LETTERS={
 M:[.98,[[0,1],[0,0]],[[.05,.06],[.49,.74],[.93,.06]],[[.98,0],[.98,1]]],
 E:[.6,[[.6,0],[0,0],[0,1],[.6,1]],[[0,.49],[.53,.49]]],
 Z:[.72,[[.02,0],[.7,0],[.02,1],[.72,1]],[[.15,-.36],[.36,-.17],[.57,-.36]]],
 P:[.64,'P'],I:[0,[[0,0],[0,1]]],L:[.56,[[0,0],[0,1],[.56,1]]],S:[.62,'S']};
function word(g,text,cx,y,h,gap){
 const all=[...text].map(k=>LETTERS[k]),width=all.reduce((s,l)=>s+l[0]*h+gap,-gap);let x=cx-width/2;
 for(const [w,...lines] of all){
  g.beginPath();
  for(const l of lines){
   if(l==='P'){g.moveTo(x,y+h);g.lineTo(x,y);g.lineTo(x+.35*h,y);g.arc(x+.35*h,y+.29*h,.29*h,-pi/2,pi/2);g.lineTo(x,y+.58*h)}
   else if(l==='S'){g.moveTo(x+.59*h,y+.13*h);g.bezierCurveTo(x+.46*h,y-.06*h,x+.02*h,y-.06*h,x+.03*h,y+.27*h);g.bezierCurveTo(x+.04*h,y+.56*h,x+.61*h,y+.42*h,x+.6*h,y+.74*h);g.bezierCurveTo(x+.58*h,y+1.07*h,x+.12*h,y+1.06*h,x,y+.85*h)}
   else l.forEach(([u,v],i)=>g[i?'lineTo':'moveTo'](x+u*h,y+v*h));
  }
  g.stroke();x+=w*h+gap;
 }
}
/** A hop cone of overlapping scales, its tip away from the stalk. */
function hop(g,x,y,s,turn){
 g.save();g.translate(x,y);g.rotate(turn);g.scale(s,s);
 for(let row=4;row>=0;row--){const w=[.62,.95,1,.78,.4][row],v=row*.42-.8,n=row===4?1:row%2?2:3;
  for(let i=0;i<n;i++){const u=(i-(n-1)/2)*w*(n===2?.85:.62);g.beginPath();g.moveTo(u-.36*w,v-.2);g.quadraticCurveTo(u-.42*w,v+.42,u,v+.72);g.quadraticCurveTo(u+.42*w,v+.42,u+.36*w,v-.2);g.closePath();g.fillStyle=GOLD;g.fill();g.stroke()}}
 g.restore();
}
/** The printed face, drawn 1000 wide around its middle. */
export function capFace(size=light?256:medium?512:1024){
 const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');g.scale(size/1000,size/1000);g.translate(500,500);
 const disc=(r,fill)=>{g.beginPath();g.arc(0,0,r,0,2*pi);g.fillStyle=fill;g.fill()},ring=(r,w,col)=>{g.beginPath();g.arc(0,0,r,0,2*pi);g.lineWidth=w;g.strokeStyle=col;g.stroke()};
 g.fillStyle=RED;g.fillRect(-500,-500,1000,1000);
 const deep=g.createRadialGradient(0,-60,60,0,0,370);deep.addColorStop(0,'#d81a2a');deep.addColorStop(1,'#b00c1a');disc(362,deep);
 ring(356,13,GOLD);ring(337,4,PALE);
 g.lineJoin='round';g.lineCap='round';
 // The shield with its M, between two hop cones.
 g.strokeStyle='#8c0a15';g.lineWidth=.09;
 for(const s of [-1,1]){hop(g,s*138,-178,52,s*.55);g.save();g.beginPath();g.moveTo(s*158,-222);g.quadraticCurveTo(s*150,-262,s*105,-268);g.lineWidth=9;g.strokeStyle=GOLD;g.stroke();g.restore()}
 g.beginPath();g.moveTo(-68,-278);g.lineTo(68,-278);g.lineTo(68,-190);g.quadraticCurveTo(64,-128,0,-98);g.quadraticCurveTo(-64,-128,-68,-190);g.closePath();
 g.fillStyle='#17120f';g.fill();g.lineWidth=12;g.strokeStyle=GOLD;g.stroke();
 g.lineWidth=15;g.strokeStyle=PALE;word(g,'M',0,-238,74,0);
 // The name with a dark edge below it, as if pressed into the tin.
 g.lineCap='square';g.lineJoin='miter';g.miterLimit=3;
 g.lineWidth=20;g.strokeStyle='#7d0812';word(g,'MEZPILS',0,-6,94,34);
 g.strokeStyle=WHITE;word(g,'MEZPILS',0,-12,94,34);
 // Three ears of barley below.
 g.strokeStyle=GOLD;g.fillStyle=GOLD;g.lineCap='round';
 for(const a of [-.62,0,.62]){g.save();g.translate(0,292);g.rotate(a);g.lineWidth=7;g.beginPath();g.moveTo(0,0);g.lineTo(0,-132);g.stroke();
  for(let i=0;i<5;i++)for(const s of [-1,1]){g.save();g.translate(s*10,-52-i*17);g.rotate(s*.5);g.beginPath();g.ellipse(0,0,6.5,14,0,0,2*pi);g.fill();g.restore()}
  g.restore()}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=light?2:8;return map;
}
/** A soft studio for the lacquer to mirror: the scene itself has no reflections to lend. */
function studio(){
 const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d'),sky=g.createLinearGradient(0,0,0,128);
 for(const [k,v] of [[0,'#dfe9f2'],[.44,'#9fb2c0'],[.5,'#f0ead8'],[.56,'#5a5a50'],[1,'#25282a']])sky.addColorStop(k,v);
 g.fillStyle=sky;g.fillRect(0,0,256,128);g.fillStyle='#fff';for(const x of [28,150])g.fillRect(x,14,34,30);
 const map=new T.CanvasTexture(c);map.mapping=T.EquirectangularReflectionMapping;map.colorSpace=T.SRGBColorSpace;return map;
}
// Radius and depth of the tin from the middle of the face to its toothed edge, for a cap 1 across.
const OUT=[[0,.012],[.16,.010],[.30,.003],[.355,-.006],[.392,-.022],[.415,-.05],[.428,-.09],[.442,-.13],[.459,-.168],[.476,-.196]];
/** A surface turned about z whose edge is pressed into teeth. */
function shell(profile,turn,flip){
 const p=[],uv=[],index=[];
 for(const [r,z] of profile)for(let i=0;i<=turn;i++){
  const a=i/turn*2*pi,deep=Math.min(1,Math.max(0,(-z-.03)/.15)),wave=Math.cos(a*TEETH),R=r+deep*.024*(wave>0?Math.sqrt(wave):wave);
  p.push(R*Math.sin(a),R*Math.cos(a),z);uv.push(.5+R*Math.sin(a),.5+R*Math.cos(a));
 }
 for(let j=1;j<profile.length;j++)for(let i=0;i<turn;i++){const a=(j-1)*(turn+1)+i,b=a+turn+1;flip?index.push(a,b,a+1,a+1,b,b+1):index.push(a,a+1,b,a+1,b+1,b)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
 // The seam of the turn has one normal.
 const n=g.attributes.normal;for(let j=0;j<profile.length;j++){const a=j*(turn+1),b=a+turn,v=new T.Vector3().fromBufferAttribute(n,a).add(new T.Vector3().fromBufferAttribute(n,b)).normalize();n.setXYZ(a,...v);n.setXYZ(b,...v)}
 return g;
}
let kit;
function parts(){
 if(kit)return kit;
 const turn=TEETH*(light?4:medium?6:10),envMap=studio(),coat=(o)=>new T.MeshStandardMaterial({envMap,envMapIntensity:.75,...o});
 const inner=OUT.slice(3).map(([r,z])=>[r-.013,z-(z>-.19?.012:0)]);
 const rim=[OUT.at(-1),[.470,-.202],inner.at(-1)];
 const tin=mergeGeometries([shell(inner,turn,true),shell(rim,turn,false)]);
 // The plastic seal inside, with its two raised rings.
 const seal=shell([[0,-.020],[.24,-.020],[.25,-.028],[.265,-.028],[.275,-.020],[.32,-.020],[.33,-.034],[.36,-.034],[.374,-.02]],light?24:48,true);
 for(const g of [tin,seal])g.scale(SIZE,SIZE,SIZE);
 const face=shell(OUT,turn,false).scale(SIZE,SIZE,SIZE);
 const map=capFace();
 kit={face,tin,seal,red:coat({map,metalness:.3,roughness:.24,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.1}),metal:coat({color:0xc9c6bd,metalness:.85,roughness:.32}),plastic:coat({color:0xe6e2d6,roughness:.6,envMapIntensity:.4})};
 return kit;
}
/** A golden glow on a card that always faces the camera, open in the middle so it never veils the letters. */
let glowMap;
function glow(){
 if(!glowMap){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,22,64,64,64);r.addColorStop(0,'#ffce5c00');r.addColorStop(.2,'#ffce5ccc');r.addColorStop(.5,'#ffb83a50');r.addColorStop(1,'#ffae2000');g.fillStyle=r;g.fillRect(0,0,128,128);glowMap=new T.CanvasTexture(c);glowMap.colorSpace=T.SRGBColorSpace}
 const s=new T.Sprite(new T.SpriteMaterial({map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.5}));s.scale.setScalar(SIZE*2.1);return s;
}
/** One cap standing upright with its face towards +z; `turn(seconds)` spins it and lets it float. */
export function makeCap({halo=true}={}){
 const {face,tin,seal,red,metal,plastic}=parts(),group=new T.Group(),cap=new T.Group();
 for(const [g,m] of [[face,red],[tin,metal],[seal,plastic]]){const o=new T.Mesh(g,m);o.position.z=.1*SIZE;o.castShadow=true;o.userData.moves=true;cap.add(o)}
 cap.position.y=1.05;cap.rotation.x=-.1;cap.rotation.order='YXZ';group.add(cap);
 let shine=null;if(halo){shine=glow();shine.position.y=1.05;group.add(shine)}
 return {group,cap,turn(t){cap.rotation.y=t*1.9;cap.position.y=1.05+.09*Math.sin(t*2.3);if(shine){shine.position.y=cap.position.y;shine.material.opacity=.45+.12*Math.sin(t*2.3)}}};
}
/** The cap from the front as a picture for the panels: the same print, with the teeth around it. */
export function capPicture(canvas){
 const n=canvas.width=canvas.height=320,g=canvas.getContext('2d'),edge=k=>{g.beginPath();for(let i=0;i<=420;i++){const a=i/420*2*pi,w=Math.cos(a*TEETH),r=k*(.475+.021*(w>0?Math.sqrt(w):w))*n;g.lineTo(r*Math.sin(a),-r*Math.cos(a))}g.closePath()};
 g.translate(n/2,n/2);const tin=g.createLinearGradient(-n/3,-n/2,n/3,n/2);tin.addColorStop(0,'#f0505c');tin.addColorStop(.45,RED);tin.addColorStop(1,'#7d0812');edge(1);g.fillStyle=tin;g.fill();
 const face=capFace(512);g.save();g.beginPath();g.arc(0,0,.385*n,0,2*pi);g.clip();g.drawImage(face.image,-n/2,-n/2,n,n);g.restore();face.dispose();
}
const FAR=190,GONE=.55; // metres from which a cap is seen; seconds in which a collected one flies off
/** Those that still lie in the town. `height(x,z)` is the ground. */
export function capField(scene,places,height){
 const list=places.map(([x,z])=>{const one=makeCap();one.group.position.set(x,height(x,z),z);one.group.visible=false;scene.add(one.group);return {...one,x,z,left:0}});
 let had=null,time=0;
 return {
  /** `collected` are the numbers of those he has, null while none is to be seen. */
  show(collected){had=collected},
  take(i){list[i].left=GONE},
  /** Is one near enough to be seen turning? */
  near:(x,z)=>!!had&&list.some((c,i)=>!had.includes(i)&&Math.hypot(c.x-x,c.z-z)<45),
  update(dt,x,z){
   time+=dt;
   for(let i=0;i<list.length;i++){
    const c=list[i],going=c.left>0;if(going)c.left-=dt;
    const seen=c.group.visible=!!had&&(c.x-x)**2+(c.z-z)**2<FAR*FAR&&(c.left>0||!had.includes(i));
    if(!seen)continue;
    c.turn(time+i);
    const k=going?1-c.left/GONE:0;c.group.scale.setScalar(Math.max(.01,1+.5*Math.sin(k*pi)-k*k));
    if(going){c.cap.position.y+=1.6*k;c.cap.rotation.y+=k*9}
   }
  }
 };
}
