import * as T from 'three';
import {light} from './device.js';
import {surface,ultraSurface} from './car-finish.js';

// Smooth car bodies described by a plan outline, vertical profiles and a roof
// silhouette, all in metres. Lamps, shut lines and trim are painted in surface
// coordinates (distance along the outline, height), so they follow each corner.
const pi=Math.PI,clamp=T.MathUtils.clamp;

// 1 is the full model. Other players' cars and phones use coarser grids and artwork.
export const detail={grid:1,art:1};
const part=n=>Math.max(2,2*Math.round(n*detail.grid/2));

/** Monotone cubic through [key,value] pairs. Never overshoots a body line. */
export function curve(points){
 const n=points.length,x=points.map(p=>p[0]),y=points.map(p=>p[1]);
 const d=[],m=[];
 for(let i=0;i<n-1;i++)d.push((y[i+1]-y[i])/(x[i+1]-x[i]));
 for(let i=0;i<n;i++)m.push(i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2/(1/d[i-1]+1/d[i]));
 return v=>{
  if(v<=x[0])return y[0];
  if(v>=x[n-1])return y[n-1];
  let i=1;while(x[i]<v)i++;
  const h=x[i]-x[i-1],t=(v-x[i-1])/h,a=t*t,b=a*t;
  return (2*b-3*a+1)*y[i-1]+(b-2*a+t)*h*m[i-1]+(3*a-2*b)*y[i]+(b-a)*h*m[i];
 };
}

/** Finds the first point after the start whose coordinate `k` is not below z, or else the last. A trim asks for it thousands of times. */
function reached(points,k){
 const last=points.length-1,far=new Float64Array(last+1).fill(-Infinity);for(let i=1;i<=last;i++)far[i]=Math.max(far[i-1],points[i][k]);
 return z=>{let a=1,b=last;while(a<b){const m=a+b>>1;if(far[m]<z)a=m+1;else b=m}return a};
}

// Both the surface and its grid must start rounding at the same height.
const filletAt=(spec,z)=>typeof spec.fillet==='function'?spec.fillet(z):spec.fillet??.035;

export function shell(spec){
 // Resample the plan outline by arc length: front centre, right side, rear centre.
 const smooth=new T.CatmullRomCurve3(spec.plan.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal');
 smooth.arcLengthDivisions=4000;
 const N=420,pts=smooth.getSpacedPoints(N).map(p=>[Math.max(0,p.x),p.z]);
 pts[0][0]=pts[N][0]=0;
 const at=[0];
 for(let i=1;i<=N;i++)at.push(at[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 const length=at[N];
 const [front,side,rear,shoulder,deck,sill]=[spec.front,spec.side,spec.rear,spec.shoulder,spec.deck,spec.sill].map(curve);
 const arch=spec.arch,quarter=spec.quarter&&curve(spec.quarter);
 // Outward normals at the outline points, blended in between: stepped normals show as streaks.
 const normals=pts.map((_,i)=>{
  if(i===0||i===N)return [0,i?1:-1];
  const a=pts[Math.max(0,i-5)],b=pts[Math.min(N,i+5)],x=b[1]-a[1],z=a[0]-b[0],l=Math.hypot(x,z);
  return [x/l,z/l];
 });
 function plan(s){
  const f=clamp(s/length,0,1)*N,i=Math.min(N-1,Math.floor(f)),t=f-i;
  const a=normals[i],b=normals[i+1],nx=a[0]*(1-t)+b[0]*t,nz=a[1]*(1-t)+b[1]*t;
  const l=Math.hypot(nx,nz);
  return [pts[i][0]*(1-t)+pts[i+1][0]*t,pts[i][1]*(1-t)+pts[i+1][1]*t,nx/l,nz/l];
 }
 /** Body surface at distance s from the front centre and height y. */
 function surf(s,y,off=0){
  const [px,pz,nx,nz]=plan(s),top=shoulder(pz);
  // The waist crease of the doors may fade out into a plain rear `quarter`.
  const fade=quarter?T.MathUtils.smoothstep(pz,.95,1.6):0;
  let inset=nx*nx*(fade?side(y)*(1-fade)+quarter(y)*fade:side(y))+nz*nz*(nz<0?front(y):rear(y));
  const fillet=filletAt(spec,pz),k=clamp((y-top+fillet)/fillet,0,1),round=fillet*(1-Math.sqrt(Math.max(0,1-k*k)));
  // `hatch`: no ledge below the glass. Flank and tail lean in gradually and meet the pillars at the same angle.
  const t=spec.hatch?T.MathUtils.smoothstep(pz,-.9,-.45):0;
  inset+=round*(1-t);
  if(t){const {height,side:flank,rear:tail}=spec.hatch,q=clamp((y-top+height)/height,0,1);inset+=t*(nx*nx*flank+(nz>0?nz*nz*tail:0))*height*q*q/2}
  // Wheel arches swell towards a crisp lip.
  if(nx>.7)for(const axle of spec.axles){
   const r=Math.hypot(pz-axle,y-spec.radius)-arch;
   inset-=(spec.flare??.019)*Math.exp(-((r/(r<0?.055:.11))**2))*clamp((y-.2)*8,0,1);
  }
  if(spec.relief)inset-=spec.relief(px,pz,y);
  return [px-nx*(inset-off),y,pz-nz*(inset-off),nx,nz];
 }
 const sideS=[];
 for(let i=0;i<=N;i++)sideS.push([pts[i][1],at[i]]);
 /** Outline distance for a longitudinal position on the flank. */
 const alongSide=reached(sideS,0);
 function sz(z){
  const i=alongSide(z);
  const [a,b]=[sideS[i-1],sideS[i]];
  return a[1]+(b[1]-a[1])*clamp((z-a[0])/Math.max(1e-6,b[0]-a[0]),0,1);
 }
 // Edge between flank and bonnet, boot or glasshouse.
 const rim=pts.map((p,i)=>{const y=shoulder(p[1]);return surf(at[i],y)});
 const alongRim=reached(rim,2);
 function halfWidth(z){
  const i=alongRim(z);
  const a=rim[i-1],b=rim[i],t=clamp((z-a[2])/Math.max(1e-6,b[2]-a[2]),0,1);
  return a[0]+(b[0]-a[0])*t;
 }
 // The rim lies inboard of the outline, so its height needs its own lookup.
 function edge(z){
  const i=alongRim(z);
  const a=rim[i-1],b=rim[i],t=clamp((z-a[2])/Math.max(1e-6,b[2]-a[2]),0,1);
  return a[1]+(b[1]-a[1])*t;
 }
 return {spec,length,surf,sz,shoulder,edge,deck,sill,rim,halfWidth,at,plan};
}

function grid(rows,cols,point,skip){
 const pos=[],uv=[],index=[];
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
  const p=point(i,j);pos.push(p[0],p[1],p[2]);uv.push(p[3],p[4]);
 }
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  if(skip?.(i,j))continue;
  const a=i*(cols+1)+j,b=a+1,c=a+cols+1,d=c+1;
  // Mirrored diagonals keep both halves of the car alike.
  if(j<cols/2)index.push(a,c,d,a,d,b);else index.push(a,c,b,b,c,d);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(index);g.computeVertexNormals();
 return g;
}

export const wallY=[.1,1.1]; // vertical range of the flank artwork
export function wallGeometry(body){
 const {length,surf,sill,plan,shoulder,spec}=body,cols=2*part(132),rows=detail.grid<1?15:30;
 const wall=grid(rows,cols,(k,j)=>{
  const i=k*30/rows;
  // Concentrate columns at both corners, where the outline turns fastest.
  const f=Math.abs(j/cols*2-1),s=length*(f-.012*Math.sin(4*pi*f)),sign=j<cols/2?-1:1;
  const [,pz]=plan(s),top=shoulder(pz),low=sill(pz),r=filletAt(spec,pz);
  const mid=Math.min(spec.crease??9,top-r-.05),t=i<=15?i/15:(i-15)/7;
  const y=i>22?top-r+r*Math.sin((i-22)/8*pi/2):!spec.crease?low+(top-r-low)*i/22:i<=15?low+(mid-low)*(1-(1-t)**1.5):mid+(top-r-mid)*t**1.4;
  const p=surf(s,y);
  return [sign*p[0],y,p[2],s/length,(y-wallY[0])/(wallY[1]-wallY[0])];
 });
 // Both halves meet at the rear centre. Their edge normals see faces on one side only,
 // so take those of the next column and make them symmetric to hide the join.
 const normal=wall.getAttribute('normal');
 for(let k=0;k<=rows;k++)for(const j of [0,cols]){
  const i=k*(cols+1)+j,from=i+(j?-1:1),y=normal.getY(from),z=normal.getZ(from),l=Math.hypot(y,z)||1;
  normal.setXYZ(i,0,y/l,z/l);
 }
 // On a hatch without a ledge the whole tail mirrors the sky: both halves have to agree.
 if(spec.hatch)for(let k=0;k<=rows;k++)for(let j=1;j<cols/2;j++){
  const a=k*(cols+1)+j,b=k*(cols+1)+cols-j,x=normal.getX(b)-normal.getX(a),y=normal.getY(a)+normal.getY(b),z=normal.getZ(a)+normal.getZ(b),l=Math.hypot(x,y,z)||1;
  normal.setXYZ(a,-x/l,y/l,z/l);normal.setXYZ(b,x/l,y/l,z/l);
 }
 return wall;
}

export const deckZ=[-2.3,2.5];
/** Distance of a bonnet ridge from the middle of the car. */
const ridge=(spec,z)=>spec.fold[0]+(z+2.02)*spec.fold[1];
/** Height of the bonnet or boot lid at x, z. `dome` raises the bonnet between the two creases placed by `fold`. */
export function deckHeight({halfWidth,edge,deck,rim,spec},x,z){
 const h=edge(z),u=Math.min(1,Math.abs(x)/halfWidth(z)),smooth=T.MathUtils.smoothstep;
 const rise=smooth(z-rim[0][2],0,spec.nose??.2)*smooth(rim.at(-1)[2]-z,0,spec.lip??.2);
 let y=h+Math.max(0,deck(z)-h)*(1-u**(z>0?spec.crown??2.5:2.5))*rise;
 if(spec.dome&&spec.pressed&&z<0){
  // Two pressed ridges: a tight fall on the outside, a slow one towards the middle.
  const v=ridge(spec,z),a=Math.abs(x),on=smooth(z-rim[0][2],-.02,.10)*smooth(-z,-spec.cowl-.10,-spec.cowl+.45);
  y+=spec.dome*on*(a>v?1-smooth(a,v,v+.055):1-.45*smooth(v-a,0,.16));
 }else if(spec.dome&&z<0){const v=spec.fold[0]+(z+2.02)*spec.fold[1];y+=spec.dome*smooth(z-rim[0][2],0,.16)*smooth(rim.at(-1)[2]-z,0,.2)*(1-smooth(Math.abs(x),v-.02,v+.06))}
 return y;
}
/** Bonnet and boot lid. The cabin floor between them stays open. */
export function deckGeometry(body,from,to){
 const {halfWidth,rim}=body,rows=part(44),cols=part(body.spec.dome?60:36);
 const first=Math.max(from,rim[0][2]+.0015),last=Math.min(to,rim.at(-1)[2]-.0015);
 return grid(rows,cols,(i,j)=>{
  const f=i/rows,ease=from<-2?f*f*.45+f*.55:to>2?1-((1-f)**2*.45+(1-f)*.55):f;
  const z=first+(last-first)*ease,w=halfWidth(z),t=j/cols*2-1;
  let u=Math.sign(t)*(1-(1-Math.abs(t))**1.25);
  // `pressed`: one column of the grid runs along each ridge, so the edge stays straight and crisp.
  if(body.spec.pressed&&from<0){const a=Math.abs(t),k=.6,v=Math.min(.86,ridge(body.spec,z)/w);u=Math.sign(t)*(a<k?v*(1-(1-a/k)**1.5):v+(1-v)*((a-k)/(1-k))**1.4)}
  // The outer edge tucks under the wing, so that no daylight shows through the seam.
  const rim=Math.abs(t)===1?.006:0,x=w*u+rim*Math.sign(t),y=deckHeight(body,x,z)-rim;
  return [x,y,z,(x+1)/2,(z-deckZ[0])/(deckZ[1]-deckZ[0])];
 });
}

/** Windscreen, roof and rear screen. uv = (position along silhouette, 0 centre..1 edge). */
export function roofGrid(body){
 const {silhouette,tuck,hatch,bow=9}=body.spec,n=silhouette.length-1,sub=detail.grid<1?5:9;
 // A lower `bow` rounds the roof further in towards the middle. `tuck` leans the flanks further in towards the tail.
 const lean=z=>body.spec.lean+(tuck?tuck(z):0);
 const lines=[0,1,2,3].map(k=>curve(silhouette.map((p,i)=>[i,p[k]])));
 function edge(q){
  const [zc,yc,ze,ye]=lines.map(f=>f(q)),low=body.edge(ze);
  return {zc,yc,ze,ye,x:body.halfWidth(ze)-Math.max(0,ye-low)*lean(ze)};
 }
 const cols=part(28),across=part(12);
 // With a `hatch` the rear screen ends exactly on the curved rim of the tail.
 const last=edge(n),rimZ=x=>{const r=body.rim;let i=r.length-1;while(i>1&&r[i-1][0]<x)i--;const a=r[i],b=r[i-1];return a[2]+(b[2]-a[2])*clamp((x-a[0])/Math.max(1e-6,b[0]-a[0]),0,1)};
 const settle=(q,a)=>{
  if(!hatch||q<n-1)return [0,0];
  const f=T.MathUtils.smoothstep(q,n-1,n),w=a*a,z=rimZ(a*last.x);
  return [f*(z-last.zc-(last.ze-last.zc)*w),f*(body.shoulder(z)-.004-last.yc-(last.ye-last.yc)*(.5*w+.5*a**9))];
 };
 /** Point on the roof or a screen: position along the silhouette, 0 centre..1 edge. */
 function point(q,a){const {zc,yc,ze,ye,x}=edge(q),w=a*a,[dz,dy]=settle(q,a);return [a*x,yc+(ye-yc)*(.5*w+.5*a**bow)+dy,zc+(ze-zc)*w+dz]}
 const top=grid(n*sub,cols,(i,j)=>{
  const q=i/sub,t=j/cols*2-1,a=1-(1-Math.abs(t))**1.35,p=point(q,a);
  return [Math.sign(t)*p[0],p[1],p[2],q/n,a];
 });
 const sides=[-1,1].map(sign=>grid(n*sub,across,(i,j)=>{
  const {ze,ye,x}=edge(i/sub),low=Math.min(ye,body.edge(ze)-.004),r=sign>0?1-j/across:j/across;
  const y=ye+(low-ye)*r,w=x+(ye-y)*lean(ze)+.012*Math.sin(pi*r);
  return [sign*w,y,ze,(ze-sideZ[0])/(sideZ[1]-sideZ[0]),(y-sideY[0])/(sideY[1]-sideY[0])];
 }));
 // The rear pillar of a `hatch` tapers to a sliver, where averaged face normals would fold the reflection.
 if(hatch)sides.forEach((g,k)=>{
  const v=g.getAttribute('normal'),sign=k?1:-1;
  for(let i=0;i<=n*sub;i++){
   const f=T.MathUtils.smoothstep(i/sub,n-3,n-1.2);if(!f)continue;
   const {ze}=edge(i/sub),slope=lean(ze),turn=(body.halfWidth(ze-.03)-body.halfWidth(ze+.03))/.06,l=Math.hypot(1,slope,turn);
   for(let j=0;j<=across;j++){
    const m=i*(across+1)+j,s=v.getX(m)*sign<0?-1:1;
    const p=[v.getX(m)*(1-f)+s*f*sign/l,v.getY(m)*(1-f)+s*f*slope/l,v.getZ(m)*(1-f)+s*f*turn/l],h=Math.hypot(...p)||1;
    v.setXYZ(m,p[0]/h,p[1]/h,p[2]/h);
   }
  }
 });
 return {top,sides,edge,point,n};
}
export const sideZ=[-1.2,2.1],sideY=[.88,1.46];

/** Twin canvases. The first holds colour; the second gloss (R), brake glow (G) and reverse or headlight glow (B). */
export function artwork(w,h,fromX,toX,fromY,toY,paint){
 w=Math.round(w*detail.art);h=Math.round(h*detail.art);
 const make=scale=>{
  const c=document.createElement('canvas');c.width=w*scale;c.height=h*scale;
  const g=c.getContext('2d');
  g.setTransform(w*scale/(toX-fromX),0,0,-h*scale/(toY-fromY),-fromX*w*scale/(toX-fromX),toY*h*scale/(toY-fromY));
  return [c,g];
 };
 const [color,a]=make(1),[mask,b]=make(.5);
 for(const g of [a,b]){g.lineJoin=g.lineCap='round'}
 a.fillStyle=paint;a.fillRect(fromX,fromY,toX-fromX,toY-fromY);
 b.fillStyle='#800000';b.fillRect(fromX,fromY,toX-fromX,toY-fromY);
 // Clear glass has gloss 1. Bright trim stops at the paint's .5, so that the blend from a window seal to its pane can be told apart.
 const rgb=(gloss,brake=0,lamp=0)=>`rgb(${(gloss<1&&!brake&&!lamp?Math.min(gloss,.505):gloss)*255|0},${brake*255|0},${lamp*255|0})`;
 function trace(g,p,close,soft){
  g.beginPath();
  if(!soft){for(const q of p)g.lineTo(...q);if(close)g.closePath();return}
  const v=new T.CatmullRomCurve3(p.map(([x,y])=>new T.Vector3(x,y,0)),close,'centripetal').getPoints(p.length*9);
  for(const q of v)g.lineTo(q.x,q.y);
  if(close)g.closePath();
 }
 const art={
  fill(p,tint,gloss=.5,{soft=false,brake=0,lamp=0}={}){
   trace(a,p,true,soft);a.fillStyle=tint;a.fill();
   trace(b,p,true,soft);b.fillStyle=rgb(gloss,brake,lamp);b.fill();
  },
  line(p,tint,width,gloss=.1,{soft=false,close=false}={}){
   trace(a,p,close,soft);a.strokeStyle=tint;a.lineWidth=width;a.stroke();
   trace(b,p,close,soft);b.strokeStyle=rgb(gloss);b.lineWidth=width;b.stroke();
  },
  /** Faint detail in the colour only; the lamp or gloss below it stays. */
  sketch(p,tint,width){trace(a,p);a.strokeStyle=tint;a.lineWidth=width;a.stroke()},
  disc(x,y,r,tint,gloss=.5,{brake=0,lamp=0,ry=r}={}){
   for(const [g,s] of [[a,tint],[b,rgb(gloss,brake,lamp)]]){g.beginPath();g.ellipse(x,y,r,ry,0,0,2*pi);g.fillStyle=s;g.fill()}
  },
  rect(x,y,X,Y,tint,gloss,o){art.fill([[x,y],[X,y],[X,Y],[x,Y]],tint,gloss,o)},
  gradient(x0,y0,x1,y1,stops){const g=a.createLinearGradient(x0,y0,x1,y1);for(const [t,c] of stops)g.addColorStop(t,c);return g},
  /** A shut line: a dark gap with the light catching its lower edge. */
  gap(p,soft=true,close=false){
   art.line(p.map(([x,y])=>[x+.0035,y-.0035]),'#ffffff38',.004,.6,{soft,close});
   art.line(p,'#05070b',.0065,.05,{soft,close});
  },
  clip(p,soft,draw){
   for(const g of [a,b]){g.save();trace(g,p,true,soft);g.clip()}
   draw();for(const g of [a,b])g.restore();
  },
  ctx:a
 };
 art.textures=()=>[color,mask].map((c,i)=>{
  const t=new T.CanvasTexture(c);t.anisotropy=8;
  if(!i)t.colorSpace=T.SRGBColorSpace;
  return t;
 });
 return art;
}

/** Clear-coated paint, plastic, lamps and glass share a program per layer. */
export function coachwork([map,mask],{shine=70,arches=null,glass=false,lights}){
 const m=new T.MeshPhongMaterial({map,shininess:shine,specular:shine>100?0x303030:0x777777,side:T.DoubleSide,transparent:glass,depthWrite:!glass});
 if(light&&!glass)arches||=[0,0,0,0]; // one program for all its parts
 m.defines={NO_SNOW:1};m.userData.finish=mask;if(!glass)m.userData.body='art';
 m.customProgramCacheKey=()=>'coachwork'+(glass?'g':'')+(arches?'a':'');
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{roadside:{value:surface.map},finish:{value:mask},lamps:lights,
   axles:{value:new T.Vector4(...(arches||[0,0,0,0]))}});
  shader.vertexShader='varying vec3 body;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n body=position;');
  if(ultraSurface){
   Object.assign(shader.uniforms,ultraSurface.uniforms);
   shader.fragmentShader=ultraSurface.withSun(shader.fragmentShader,false);
  }
  shader.fragmentShader=`uniform sampler2D finish;uniform vec2 lamps;uniform vec4 axles;varying vec3 body;
  `+shader.fragmentShader.replace('void main() {',(ultraSurface?ultraSurface.declare:surface.shader)+'\nvoid main() {').replace('#include <map_fragment>',`
   vec3 trim=texture2D(finish,vMapUv).rgb;
   ${arches?'if(min(length(body.zy-axles.xz),length(body.zy-axles.yz))<axles.w)discard;':''}
   ${glass?'if(trim.r<.86)discard;':'if(trim.r>=.86&&trim.g+trim.b<.02)discard;'}
   #include <map_fragment>
   ${glass?'':'float seal=smoothstep(.515,.56,trim.r)*(1.-step(.008,trim.g+trim.b));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0035,.004,.005),seal);trim.r=mix(trim.r,.27,seal);'}
  `).replace('#include <specularmap_fragment>','float specularStrength=trim.r*1.7;').replace('#include <opaque_fragment>',ultraSurface?`{
   ${ultraSurface.begin}
   ${glass?`
    vec4 pane=windowpane(vec3(.004,.007,.008)*nightState[0].w,face,eye,gl_FrontFacing?.46:.82,body);
    outgoingLight=rollOff(pane.rgb);diffuseColor.a=pane.a;
   `:`
    // The artwork tells paint from trim, lamps and seals by their gloss.
    float gloss=min(1.,trim.r*2.),glow=trim.g+trim.b;
    vec3 lit=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
    float painted=smoothstep(.90,.985,gloss)*(1.-step(.02,glow));
    float fresnel=.045+.955*pow(1.-clamp(dot(face,eye),0.,1.),5.);
    vec3 plain=lit*(1.-fresnel*gloss)+incident(reflect(-eye,face),mix(4.5,.6,gloss*gloss))*fresnel*(.25+.75*gloss);
    float dust=roadDust(body);
    plain=mix(plain,DUST*daylightHere(face),dust*.8);
    // The shading painted into the artwork is there for the simpler light of the other levels.
    outgoingLight=mix(plain,paintwork(diffuseColor.rgb*1.2,lit*1.2,body,face,eye,0.),painted);
    outgoingLight+=diffuseColor.rgb*trim.g*lamps.x*vec3(3.2,1.4,1.2)+vec3(1.,.97,.9)*trim.b*lamps.y;
    outgoingLight=rollOff(outgoingLight);
   `}
   }
   #include <opaque_fragment>
  `:`
   vec3 eye=normalize(vViewPosition);
   ${glass?`
    vec4 pane=windowGlass(reflectedLight.directSpecular,normal,eye);
    outgoingLight=rollOff(pane.rgb);diffuseColor.a=pane.a;
   `:`
    // The artwork tells paint from trim and lamps by the gloss.
    float gloss=trim.r*2.,painted=smoothstep(.88,.98,gloss)*(1.-step(.02,trim.g+trim.b));
    float away=1.-clamp(dot(eye,normal),0.,1.);
    vec3 coated=paintwork(diffuseColor.rgb,reflectedLight.indirectDiffuse,reflectedLight.directDiffuse,reflectedLight.directSpecular*.45,0.,normal,eye,body);
    vec3 plain=outgoingLight+mirrored*gloss*(.05+.6*away*away*away*away);
    outgoingLight=mix(plain,coated,painted);
    outgoingLight+=diffuseColor.rgb*trim.g*lamps.x*vec3(3.2,1.4,1.2)+vec3(1.,.97,.9)*trim.b*lamps.y;
    outgoingLight=rollOff(max(vec3(0.),outgoingLight));
   `}
   #include <opaque_fragment>
  `);
 };
 return m;
}
