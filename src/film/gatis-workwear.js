import * as T from 'three';
import {HG} from '../places.js';

// One small atlas for the washed jersey, bib and straps. Mipmaps filter the
// twill and the individual stitches as soon as the camera steps back.
function tailoring(badge){
 const c=document.createElement('canvas');c.width=c.height=512;
 const g=c.getContext('2d',{willReadFrequently:true});
 const stroke=(path,color,width,dash=[])=>{g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);g.stroke(new Path2D(path))};
 const stitch=path=>{
  stroke(path,'#10172288',2.4);stroke(path,'#c1a276',1,[2.8,1.3]);
 };
 // Short folds pull away from the straps. The lit edge is just above the trough.
 const crease=(x,y,w,angle)=>{
  g.save();g.translate(x,y);g.rotate(angle);g.scale(w,6);
  for(const [dy,tint] of [[-.95,'#dbccc222'],[0,'#10131c66']]){
   const shade=g.createRadialGradient(0,dy,0,0,dy,1);
   shade.addColorStop(0,tint);shade.addColorStop(1,tint.slice(0,7)+'00');
   g.fillStyle=shade;g.fillRect(-1,dy-1,2,2);
  }
  g.restore();
 };
 g.fillStyle=badge===HG?'#22252a':'#41474c';g.fillRect(0,0,512,260);
 g.save();g.translate(256,0);
 // Darker under the collar, the buckles and the raised edges of the webbing.
 crease(-145,145,48,-.4);crease(-153,163,43,-.63);crease(-37,176,57,-.15);
 crease(48,154,60,.32);crease(151,115,39,.63);crease(169,107,48,.43);
 const neck='M-81 27 Q-72 85 0 84 Q72 85 81 27';
 stroke(neck,'#0c0e1299',17);stroke(neck,'#42464a',12);stroke(neck,'#71777c',8,[.8,1.2]);
 stroke(neck,'#2d3237',6);
 for(const side of [-1,1]){
  g.save();g.scale(side,1);
  g.save();g.shadowBlur=13;g.shadowColor='#06090bf0';g.lineCap='round';
  stroke('M89 29 Q105 92 92 152 L93 233','#06070ad9',22);
  stroke('M93 170 L93 210','#0f1117bd',29);
  g.restore();
  const seam='M159 45 Q221 120 206 244';
  stroke(seam,'#212830',4);stroke(seam,'#75797a',1.4,[3,1]);
  g.restore();
 }
 // Embroidered patch on the left breast.
 g.translate(158,147);g.rotate(-.05);
 g.fillStyle='#11151a';g.fillRect(-39,-13,78,30);
 g.fillStyle='#242d37';g.fillRect(-38,-13,76,27);
 stroke('M-36 -11h72v23h-72z','#db904a',1.45,[2.7,.7]);
 g.fillStyle='#f0e2c6';g.font='bold 16px sans-serif';g.textAlign='center';g.fillText(badge,0,6,58);
 g.restore();
 g.fillStyle=badge===HG?'#282d34':'#4b627b';g.fillRect(0,260,512,252);
 // Seam paths follow the islands of the original worksuit UV map.
 g.save();g.translate(0,271);g.scale(1.6,1.6);g.translate(-105,-230);
 stitch('M116 241 Q194 243 280 239');stitch('M118 245 Q194 247 278 243');
 stitch('M121 241 L123 300 M272 239 L269 300 M138 300 Q192 305 258 293');
 g.restore();
 g.save();g.translate(-62,-76);g.scale(1,.69);
 stitch('M432 497 Q448 581 458 665 Q461 753 441 840 M457 497 Q479 581 480 665 Q478 753 457 840');
 stitch('M492 497 Q507 581 502 665 Q498 753 482 840 M509 497 Q531 581 526 665 Q529 753 507 840');
 g.restore();
 // Broken diagonal ribs, with small variations in the dye.
 const pixels=g.getImageData(0,0,512,512),p=pixels.data;
 let seed=79;
 for(let y=0,i=0;y<512;y++)for(let x=0;x<512;x++,i+=4){
  seed=(seed*16807)%2147483647;
  const dye=.91+.18*seed/2147483647+((x+2*y)%5-2)*(y<260?.018:.038);
  for(let j=i;j<i+3;j++)p[j]*=dye;
 }
 g.putImageData(pixels,0,0);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}

export function workwear(pic,std,seam,badge='GATIS'){
 pic.tailoring??=tailoring(badge);
 return std({map:pic.cloth,normalMap:pic.clothn,normalScale:new T.Vector2(1.4,1.4),side:T.DoubleSide},'gatis-workwear',s=>{
  seam(s);
  s.uniforms.tailoringMap={value:pic.tailoring};
  // Lay out the shirt in millimetres before skinning. The seams stay pinned
  // to the cloth even while the shoulder shapes change.
  s.vertexShader='varying vec4 vThread;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vec2 panel=vec2(uv.x,1.-uv.y)*1024.;
  vec2 at=vec2(256.,1650.)+position.xy*vec2(1000.,-1000.);
  float cover=0.,shirt=0.;
  if(panel.x>322.&&panel.x<707.&&panel.y<349.){
   shirt=1.;
   cover=smoothstep(.003,.060,position.z)*(1.-smoothstep(208.,241.,abs(at.x-256.)))*(1.-smoothstep(209.,251.,at.y));
  }else if(panel.x<330.&&panel.y>225.&&panel.y<378.){
   at=(panel-vec2(105.,230.))*1.6+vec2(0.,271.);
   cover=1.-smoothstep(305.,352.,panel.y);
  }else if(panel.x>421.&&panel.x<541.&&panel.y>490.&&panel.y<842.){
   at=panel*vec2(1.,.69)-vec2(62.,76.);cover=1.;
  }
  vThread=vec4(at/512.,cover,shirt);`);
  s.fragmentShader='uniform sampler2D tailoringMap;varying vec4 vThread;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec3 sewn=texture2D(tailoringMap,vec2(vThread.x,1.-vThread.y)).rgb;
  float stain=clamp(.36+(diffuseColor.g-.012)*mix(13.,130.,vThread.w),.36,1.45);
  vec3 cloth=mix(diffuseColor.rgb*1.85,vec3(.044,.054,.062)*stain,vThread.w);
  diffuseColor.rgb=mix(cloth,sewn*stain,vThread.z);`);
 });
}
