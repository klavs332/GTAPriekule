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
  label('215/40 R18',245,52,32);
  label('91 V',245,77,13);
  label('TUBELESS RADIAL',750,60,27);
  label('OUTSIDE',490,58,14);
 }
 lettering=new T.CanvasTexture(canvas);
 lettering.colorSpace=T.SRGBColorSpace;
 lettering.wrapS=T.RepeatWrapping;lettering.anisotropy=4;lettering.userData.shared=true;
 return lettering;
}

export function golfWheelFinish(mats){
 mats.rim=rimFinish(mats);
 const disc=mats.disc,coat=disc.onBeforeCompile;
 disc.customProgramCacheKey=()=>'golf-rotor';
 disc.onBeforeCompile=(sh,r)=>{
  coat.call(disc,sh,r);
  sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
   // Only the annulus swept by the pads is bright machined steel.
   float radius=length(carPoint.yz);
   vec2 axis=carPoint.yz/max(radius,.001);
   float gleam=pow(abs(dot(axis,vec2(.83,.558))),6.);
   float hub=smoothstep(.071,.077,radius);
   outgoingLight*=mix(.32,.54+.78*gleam,hub);
   #include <opaque_fragment>
  `);
 };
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

// The outer flange is bright turned metal, the spokes are cast silver.
// Keep the finish in axle space so the fine cuts rotate with the rim.
function rimFinish(mats){
 const m=finish(mats.alloy.clone(),'alloy'),before=m.onBeforeCompile;
 m.defines={...mats.alloy.defines};
 m.shininess=135;m.name='Golf rim';
 m.customProgramCacheKey=()=>'golf-split-rim';
 m.onBeforeCompile=(sh,r)=>{
  before.call(m,sh,r);
  sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
   float radius=length(carPoint.yz),outward=abs(carPoint.x);
   float aa=clamp(.65*fwidth(radius),.00024,.0018);
   float lip=smoothstep(.219,.224,radius);
   float day=nightState[0].w;
   float lathe=cos(6300.*radius)*(1.-smoothstep(.00035,.0016,fwidth(radius)));
   vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
   vec3 silver=outgoingLight*(1.12-.13*lip);
   silver+=day*(1.-occluded)*vec3(.045,.047,.05)*smoothstep(.057,.085,outward);
   silver+=lip*(.56*incident(ray,1.3)+day*(.097+.028*lathe));
   // Shadow catches under the raised flange and between the mounting
   // bolts. Folding the polar angle keeps all five bores identical.
   float a=atan(sign(carPoint.x)*carPoint.z,carPoint.y+.0000001);
   float u=mod(a-.10,1.256637)-.6283185;
   float hole=length(radius*vec2(cos(u),sin(u))-vec2(.050,0.));
   silver*=.9+.1*smoothstep(.0004,.002,abs(radius-.219));
   silver*=.13+.87*smoothstep(.007-aa,.009+aa,hole);
   silver+=day*.17*(1.-smoothstep(.0,.001+aa,abs(hole-.009)));
   silver*=1.-.58*smoothstep(.52,.89,occluded);
   // Cut the sky reflection on the inboard edge under the chassis.
   silver*=1.-.985*smoothstep(.197,.206,radius)*smoothstep(.59,.80,occluded);
   // Black enamel cap with a raised bright ring.
   float trim=1.-smoothstep(.0004,.0016,abs(radius-.029));
   vec3 cap=vec3(.007,.009,.012)*day+.08*outgoingLight;
   cap+=day*(.27*trim+.34*exp(-abs(radius-.024)*1650.));
   // A narrow silver crest rotates with the black centre cap.
   vec2 face=vec2(carPoint.z*sign(carPoint.x),carPoint.y);
   vec2 p=mat2(.866,.5,-.5,.866)*face;
   float badge=abs(p.y-.008+abs(abs(p.x)-.009)*1.58);
   float band=abs(p.y+.006);
   float ink=min(badge,max(band,abs(p.x)-.014));
   cap+=vec3(.69,.72,.74)*day*(1.-smoothstep(.00085,.0014+aa,ink))*(1.-smoothstep(.018,.021,radius));
   outgoingLight=rollOff(mix(cap,silver,smoothstep(.029,.031,radius)));
   #include <opaque_fragment>
  `);
 };
 return m;
}

// A shallow central dish sweeps into eight Y spokes. Each fork opens at
// 103 mm and fans out to a narrow foot on the recessed bolt shelf.
function splitRim(casting,n,low){
 const lip=[[-92,232,224],[-63,206,216],[50,206,164],[74,207,75],[77,211,8],
  [77,219,58],[80,220,3],[99,224,6],[105,225,0],[106,228,0],[106,236,4],[103,239,35],[96,239,100]];
 casting.sweep(n,low?[lip[0],lip[2],lip[4],lip[6],lip[8],lip[10],lip[12]]:lip);
 casting.sweep(low?24:40,[[85,0,9],[84,29,60],[86,32,1],[84,36,17],[83,59,32],[87,73,4],[52,77,151]]);
 // r, outward depth, inner and outer edges of a single branch, in mm.
 const roots=[[64,84,0,26],[77,89,0,25],[103,96,0,20],[111,97,6,20],
  [135,96,12.5,26],[170,91,22,36],[196,83,29.5,43],[209,76,28.5,48]];
 const stations=low?[roots[0],roots[2],roots[4],roots[7]]:roots;
 const section=low?[[0,-18,180],[0,-3,29],[.5,0,0],[1,-3,29],[1,-18,180]]:
  [[.04,-21,185],[0,-3,34],[.14,-.4,1],[.81,0,0],[1,-3,38],[.96,-21,185]];
 for(let i=0;i<8;i++)for(const s of [-1,1]){
  const a=i*tau/8+.24;
  let previous;
  for(const [r,x,inner,outer] of stations){
   const row=section.map(([u,dx,shade],k)=>{
    // Bridge the full width of the fork at the root. The inner
    // side below the split lies on the centre plane.
    const stem=inner===0&&k<2;
    return casting.point(a,x+(stem&&k===1?0:dx),r,s*(inner+(outer-inner)*(stem?0:u)),stem?0:shade);
   });
   if(previous){
    // No internal wall down the middle of the solid root.
    if(inner===0)casting.join(previous.slice(1),row.slice(1),false);
    else casting.join(previous,row,false);
   }
   previous=row;
  }
 }
 // Recessed lug bolts on a 100 mm circle, and a ring of smaller fasteners.
 function bolt(a,pcd,profile){
  let previous;
  for(const [x,r,shade] of profile){
   const row=Array.from({length:6},(_,k)=>{
    const u=k*tau/6;
    return casting.point(a,x,pcd+r*Math.cos(u),r*Math.sin(u),shade);
   });
   if(previous)casting.join(previous,row);
   previous=row;
  }
 }
 for(let i=0;i<5;i++){
  bolt(i*tau/5+.1,50,low?[[87,0,197],[87,12,228],[83,15,62]]:
   [[88,0,205],[88,8,204],[87,9,130],[86,10,250],[85,13,244],[83,15,20]]);
 }
 if(!low)for(let i=0;i<16;i++){
  bolt(i*tau/16+.24,214,[[82,0,240],[82,4.9,233],[81,5.5,16],[76,6.8,229]]);
 }
}

// Dimensions in mm. Both sides use one mirrored casting. The local y/z
// coordinates remain centred on the axle for the brushed rotor finish.
export function golfWheel(wheel,side,z,mats){
 const low=detail.grid<1,n=low?26:56;
 const casting=wheelMesh(),wall=wheelMesh(),tread=wheelMesh();
 const tyre=[[95,231,144,0],[102,241,34,.10],[105,248,9,.21],[107,269,1,.51],[105,285,3,.78],[95,300,0,1]];
 const outer=low?[tyre[0],tyre[1],tyre[3],tyre[5]]:tyre;
 wall.sweep(n,outer,-1);
 wall.sweep(n,[tyre[5],tyre[3],tyre[1],tyre[0]].map(([x,...t])=>[-x,...t]),1);
 const grooves=[[95,300],[89,310],[78,315],[55,316],[51,310,180],[47,316],[4,317],[0,311,200]];
 const arc=low?[grooves[0],grooves[1],grooves[2],[0,317]]:grooves;
 const crown=[...arc,...arc.slice(0,-1).reverse().map(([x,...t])=>[-x,...t])];
 tread.sweep(n,crown.map(([x,r,ao])=>[x,r,ao,(x+95)/190]),9);
 splitRim(casting,n,low);
 for(const [piece,material] of [[wall,mats.rubber],[tread,mats.tread],[casting,mats.rim]]){
  wheel.add(piece.geometry(),material,null,[0,side<0?Math.PI:0,0]);
 }
 const disc=z<0?.144:.116;
 wheel.add(new T.CylinderGeometry(disc,disc,.016,low?20:40),mats.disc,[side*.027,0,0],[0,0,Math.PI/2]);
 wheel.add(new T.CylinderGeometry(.187,.187,.005,low?20:40),mats.dark,[0,0,0],[0,0,Math.PI/2]);
}
