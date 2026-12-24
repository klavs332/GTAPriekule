import * as T from 'three';
import {wheelMesh} from './bmw-rims.js';
import {rubberMap} from './bmw-tyres.js';
import {finish} from './car-finish.js';
import {detail} from './bodywork.js';

const tau=2*Math.PI;
let lettering;
function sidewall(){
 if(typeof document==='undefined')return null;
 if(lettering)return lettering;
 const canvas=document.createElement('canvas');
 canvas.width=2048;canvas.height=120;
 const c=canvas.getContext('2d');
 c.fillStyle='#adaeac';c.fillRect(0,0,2048,120);
 c.strokeStyle='#898986';c.lineWidth=.85;c.beginPath();
 for(let i=0;i<2048;i+=4){c.moveTo(i,26);c.lineTo(i+20,91)}
 c.stroke();
 for(const y of [8,17,25,92,102,112]){
  c.fillStyle='#696966';c.fillRect(0,y,2048,2);
  c.fillStyle='#ccccca';c.fillRect(0,y+2,2048,1);
 }
 c.textBaseline='middle';c.textAlign='center';
 for(let i=0;i<2;i++){
  const label=(word,x,y,size)=>{
   c.font='bold '+size+'px Arial';
   c.fillStyle='#666665';c.fillText(word,x+1024*i+1,y+1);
   c.fillStyle='#d5d4d1';c.fillText(word,x+1024*i,y);
  };
  label('205/55 R16',245,52,32);
  label('91 V',245,77,13);
  label('TUBELESS RADIAL',750,60,27);
  label('OUTSIDE',490,58,14);
 }
 lettering=new T.CanvasTexture(canvas);
 lettering.colorSpace=T.SRGBColorSpace;
 lettering.wrapS=T.RepeatWrapping;lettering.anisotropy=4;lettering.userData.shared=true;
 return lettering;
}

export function golfRubber(mats){
 for(const [m,map] of [[mats.rubber,sidewall()],[mats.tread,rubberMap('tread')]]){
  m.map=map;m.color.set(0x48494a);
  if(detail.grid===1){m.bumpMap=map;m.bumpScale=1.35}
  finish(m,'rubber');
  const before=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'-golf';
  m.onBeforeCompile=(sh,r)=>{
   before.call(m,sh,r);
   sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 down=-vec3(modelMatrix[0].y,modelMatrix[1].y,modelMatrix[2].y);
    float height=dot(position,down);
    transformed-=down*max(0.,height-.313);
    transformed.x+=.003*sign(position.x)*smoothstep(.277,.314,height);
   `);
   sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight*=(1.-.6*smoothstep(.43,.64,hull.y))*(.36+.64*smoothstep(.0,.08,hull.y));
    #include <opaque_fragment>
   `);
  };
 }
}

// Dimensions in mm. Both sides use one mirrored casting. The local y/z
// coordinates remain centred on the axle for the brushed rotor finish.
export function golfWheel(wheel,side,z,mats,medal){
 const low=detail.grid<1,n=low?26:56;
 const casting=wheelMesh(),wall=wheelMesh(),tread=wheelMesh();
 const tyre=[[91,207,144,0],[99,217,34,.10],[101,230,9,.21],[103,258,1,.51],[102,282,3,.78],[95,300,0,1]];
 const outer=low?[tyre[0],tyre[1],tyre[3],tyre[5]]:tyre;
 wall.sweep(n,outer,-1);
 wall.sweep(n,[tyre[5],tyre[3],tyre[1],tyre[0]].map(([x,...t])=>[-x,...t]),1);
 const grooves=[[95,300],[89,310],[78,315],[55,316],[51,310,180],[47,316],[4,317],[0,311,200]];
 const arc=low?[grooves[0],grooves[1],grooves[2],[0,317]]:grooves;
 const crown=[...arc,...arc.slice(0,-1).reverse().map(([x,...t])=>[-x,...t])];
 tread.sweep(n,crown.map(([x,r,ao])=>[x,r,ao,(x+95)/190]),9);
 const lip=[[-92,209,196],[-67,191,187],[59,193,142],[85,194,81],[96,202,9],[99,205,1],[99,212,1],[97,215,22],[89,215,92]];
 casting.sweep(n,low?[lip[0],lip[2],lip[4],lip[6],lip[8]]:lip);
 casting.sweep(low?20:40,[[86,0,122],[86,27,42],[89,30,1],[85,34,13],[83,60,30],[88,73,4],[55,77,110]]);
 // Five pairs of wide ribs with rounded shoulders and a shallow step at
 // each root. The mounting holes lie between the pairs on a 100 mm circle.
 for(let i=0;i<5;i++){
  const a=i*tau/5;
  for(const s of [-1,1]){
   const stations=[[65,87,18,17],[83,92,18,22],[119,96,15,24],[171,94,15,26],[194,90,20,28],[201,88,21,28]];
   const section=low?[[-1,-5,37],[0,0,0],[1,-5,37],[.8,-23,174],[-.8,-23,174]]:
    [[-1,-6,39],[-.92,-2,7],[-.6,0,0],[.6,0,0],[.92,-2,7],[1,-6,39],[.84,-25,159],[-.84,-25,159]];
   let prev;
   for(const [r,x,w,d] of low?[stations[0],stations[2],stations[5]]:stations){
    const row=section.map(([u,dx,shade])=>casting.point(a,x+dx,r,w*u+s*d,shade));
    if(prev)casting.join(prev,row);prev=row;
   }
  }
  let prev;
  const bolt=low?[[86,0,177],[86,12,212],[84,14,30]]:[[88,0,98],[88,8,105],[87,9,147],[85,9,247],[85,12,249],[86,14,42],[83,16,12]];
  for(const [x,r,shade] of bolt){
   const row=Array.from({length:6},(_,k)=>casting.point(a+tau/10,x,50+r*Math.cos(k*tau/6),r*Math.sin(k*tau/6),shade));
   if(prev)casting.join(prev,row);prev=row;
  }
 }
 for(const [piece,material] of [[wall,mats.rubber],[tread,mats.tread],[casting,mats.alloy]]){
  wheel.add(piece.geometry(),material,null,[0,side<0?Math.PI:0,0]);
 }
 const disc=z<0?.144:.116;
 wheel.add(new T.CylinderGeometry(disc,disc,.016,low?20:40),mats.disc,[side*.027,0,0],[0,0,Math.PI/2]);
 wheel.add(new T.CylinderGeometry(.187,.187,.005,low?20:40),mats.dark,[0,0,0],[0,0,Math.PI/2]);
 wheel.add(medal(.027,low?18:32),mats.emblem,[side*.089,0,0],[0,side*Math.PI/2,0]);
}
