import * as T from 'three';
import {wheelMesh} from './bmw-rims.js';

export const wheelCentre=rear=>({track:rear?.744:.752,height:.313});

// E46 M Sport mixed fitment, 8 and 8½ inch rims. Use the nominal rubber
// section to locate the shoulders and keep both beads seated on the rims.
export function bmwTyres(rear,lod){
 const side=wheelMesh(),crown=wheelMesh();
 const n=lod?40:72,width=rear?255:225,aspect=rear?35:40;
 const half=width/2,r=18*25.4/2+width*aspect/100;
 const shoulder=half*.913,bead=rear?117:110;
 const lower=[bead-6,233,165,0],edge=[shoulder,r-15,0,1];
 const wall=[lower,[bead-2,240,92,.092],[half+1,245,0,.172],
  [half-.3,251,8,.255],[half+1.9,270,0,.519],[half,288,2,.774],
  [half*.958,r-20,1,.928],edge];
 const outer=lod?[lower,wall[2],wall[4],wall[5],edge]:wall;
 const inner=(lod?[edge,wall[4],lower]:[edge,wall[5],wall[4],wall[2],lower]).map(([x,...rest])=>[-x,...rest]);
 side.sweep(n,outer,-1);
 side.sweep(n,inner,1);
 // Three continuous grooves between the outer shoulder blocks and the
 // central ribs. The finer lateral sipes use the repeating mould below.
 const section=[[1,15],[.93,6],[.817,1.9],[.582,.9],[.537,6.6,212],[.492,.75],
  [.047,0],[0,6.3,210],[-.047,0],[-.492,.75],[-.537,6.6,212],[-.582,.9],
  [-.817,1.9],[-.93,6],[-1,15]];
 const rings=lod?[section[0],section[1],section[2],[0,0],...section.slice(-3)]:section;
 crown.sweep(n,rings.map(([q,d,shade])=>[shoulder*q,r-d,shade,(1+q)*.5]),9);
 const tyre=side.geometry(),tread=crown.geometry();
 for(const g of [tyre,tread]){
  const {position:p,normal,uv}=g.attributes;
  for(let i=0;i<p.count;i++){
   if(g===tyre)uv.setX(i,uv.getX(i)+.5);
   if(Math.abs(Math.abs(p.getX(i))-.001*shoulder)>.0001)continue;
   const a=Math.atan2(p.getZ(i),p.getY(i));
   normal.setXYZ(i,Math.sign(p.getX(i))*.8,.6*Math.cos(a),.6*Math.sin(a));
  }
 }
 return {tyre,tread};
}

// Moulded lettering, fine interrupted ribs, rim protector and wear arrows.
// Lightness also supplies relief to Three's per-pixel bump mapping.
function sidewall(c,rear){
 c.fillStyle='#b9b8b6';c.fillRect(0,0,3072,144);
 const edge=(y,h,value)=>{c.fillStyle=value;c.fillRect(0,y,3072,h)};
 edge(0,9,'#a5a4a1');edge(127,17,'#858382');
 for(const y of [10,14,24,91,111,118,124]){
  edge(y,2,'#848382');edge(y+2,1.8,'#d7d4d0');
 }
 c.strokeStyle='#a5a5a3';c.lineWidth=1.2;c.beginPath();
 for(let i=0;i<3072;i+=4){c.moveTo(i,25);c.lineTo(i+22,90)}
 c.stroke();
 function letters(text,x,y,size,span,weight=600){
  c.font=weight+' '+size+'px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.lineWidth=2;c.strokeStyle='#8c8a88';c.strokeText(text,x+1,y+1,span);
  c.fillStyle='#d2d1ce';c.fillText(text,x,y,span);
 }
 for(let turn=0;turn<2;turn++){
  c.save();c.translate(turn*1536+768,0);
  letters(rear?'255/35 R18':'225/40 R18',0,54,34,270);
  letters('RADIAL  TUBELESS',0,79,13,170);
  letters('OUTSIDE',366,56,20,126);
  letters('EXTRA LOAD',-333,56,18,142);
  letters('SportContact',768,56,45,406,700);
  letters('TREADWEAR   •   TRACTION   •   TEMPERATURE',312,103,10,360);
  letters('STEEL BELTED RADIAL',-333,103,11,205);
  c.restore();
 }
 for(let x=35;x<3072;x+=384){
  c.fillStyle='#dedbd7';c.beginPath();c.moveTo(x,4);c.lineTo(x-7,18);c.lineTo(x+7,18);c.fill();
  for(let k=0;k<6;k++)edgeTick(x+17+5*k,17);
 }
 function edgeTick(x,y){c.fillStyle='#c3c2c0';c.fillRect(x,y,2,6)}
}

function pattern(c){
 c.fillStyle='#cac7c1';c.fillRect(0,0,640,640);
 // Eight unequal pitches per tile. The longitudinal channels line up
 // with the depressions in the section, even on the wider rear tyre.
 for(const centre of [0,.537,-.537]){
  const y=320*(1+centre);
  for(const [w,color] of [[36,'#ece8e2'],[31,'#827f7a'],[22,'#363532']]){
   c.fillStyle=color;c.fillRect(0,y-w/2,640,w);
  }
 }
 const pitches=[0,85,157,243,320,398,474,562];
 for(const sign of [-1,1]){
  c.save();c.translate(0,320);c.scale(1,sign);
  c.lineJoin='round';c.lineCap='round';
  for(let i=-1;i<=8;i++){
   const x=pitches[(i+8)%8]+Math.floor(i/8)*640+(sign<0?22:0);
   const blocks=new Path2D();
   blocks.moveTo(x,329);
   blocks.bezierCurveTo(x+2,308,x+1,245,x+23,213);
   blocks.lineTo(x+45,173);
   blocks.moveTo(x+55,174);
   blocks.bezierCurveTo(x+47,121,x+54,83,x+102,34);
   blocks.lineTo(x+106,23);
   for(const [w,color] of [[17,'#e1ded6'],[14,'#84807d'],[10,'#41403e']]){
    c.strokeStyle=color;c.lineWidth=w;c.stroke(blocks);
   }
   c.strokeStyle='#6b6967';c.lineWidth=3.6;
   c.beginPath();c.moveTo(x+30,318);c.lineTo(x+32,287);c.lineTo(x+26,276);
   c.quadraticCurveTo(x+33,241,x+55,221);
   c.moveTo(x+86,174);c.quadraticCurveTo(x+91,104,x+133,72);
   c.moveTo(x+52,286);c.lineTo(x+49,324);
   c.stroke();
   c.lineWidth=2;c.strokeStyle='#9f9e99';
   c.beginPath();c.moveTo(x+17,312);c.quadraticCurveTo(x+19,244,x+34,230);
   c.moveTo(x+104,149);c.lineTo(x+134,106);c.stroke();
  }
  c.restore();
 }
}
const maps=new Map();
export function rubberMap(key){
 if(typeof Path2D==='undefined'||typeof document==='undefined')return null;
 if(!maps.has(key)){
  const canvas=document.createElement('canvas'),tread=key==='tread';
  canvas.width=tread?640:3072;canvas.height=tread?640:144;
  const c=canvas.getContext('2d');
  if(tread)pattern(c);else sidewall(c,key==='rear');
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;
  map.anisotropy=4;map.userData.shared=true;maps.set(key,map);
 }
 return maps.get(key);
}

// A small loaded footprint. Use the axle's current orientation so the
// flattened part stays on the road while the wheel turns and steers.
export function finishRubber(m,key,lod){
 const tread=key==='tread';
 m.map=rubberMap(key);
 if(!lod){m.bumpMap=m.map;m.bumpScale=tread?1.67:1.55}
 const compile=m.onBeforeCompile,prior=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>prior+'-rubber-'+key;
 m.onBeforeCompile=(shader,renderer)=>{
  compile.call(m,shader,renderer);
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 down=-vec3(modelMatrix[0].y,modelMatrix[1].y,modelMatrix[2].y);
   float height=dot(position,down);
   float load=smoothstep(.265,.316,height);
   transformed.x+=.003*load*sign(position.x)*smoothstep(.068,.11,abs(position.x));
   transformed-=down*max(0.,height-.3129);
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float arch=1.-.74*smoothstep(.449,.66,hull.y);
   float footprint=.39+.61*smoothstep(-.008,.084,hull.y);
   float grit=fract(52.982*fract(dot(floor(carPoint.yz*1734.),vec2(.06711,.00584))));
   float grain=(grit-.5)*.24*(1.-smoothstep(.00054,.0028,length(fwidth(carPoint))));
   outgoingLight*=footprint*arch*(1.+grain);
   #include <opaque_fragment>`);
 };
}
