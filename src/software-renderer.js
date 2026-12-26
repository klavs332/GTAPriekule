// The same meshes and driving camera when a console does not expose WebGL 2.
// Rasterise into a small depth buffer. The dashboard and menus stay at screen resolution.
import * as T from 'three';
import {sky} from './night.js';

const NEAR=.08,FAR=135;
const clamp=x=>Math.min(255,Math.max(0,x));
const rgb=(r,g,b)=>0xff000000|clamp(b)<<16|clamp(g)<<8|clamp(r);
const srgb=Float32Array.from({length:256},(_,i)=>255*new T.Color(i/255,0,0).convertLinearToSRGB().r);
const channel=x=>srgb[clamp(x*255+.5)|0];

// Read a canvas only once, and let the pixels go when its tile leaves the town.
function pictures(){
 const cache=new WeakMap(),sheet=document.createElement('canvas'),pen=sheet.getContext('2d',{willReadFrequently:true});
 return (map,land)=>{
  const image=map?.image;
  if(image?.data instanceof Uint8Array&&image.data.length===image.width*image.height*4)return image;
  if(!image?.width||!image.height||image.data||image.complete===false||map.isRenderTargetTexture)return null;
  const last=cache.get(image);
  if(last&&last.version===map.version)return last.result;
  let result=null;
  try{
   const width=Math.min(land?768:256,image.width),height=Math.min(land?768:256,image.height);
   if(land&&image.getContext&&width===image.width&&height===image.height){
    result=image.getContext('2d').getImageData(0,0,width,height);
   }else{
    sheet.width=width;sheet.height=height;
    pen.drawImage(image,0,0,width,height);
    result=pen.getImageData(0,0,width,height);
   }
  }catch{} // A texture supplied only to the GPU can still use its material colour.
  cache.set(image,{version:map.version,result});return result;
 };
}

export function softwareRenderer(canvas){
 const ctx=canvas.getContext('2d',{alpha:false}),picture=pictures();
 if(!ctx)throw Error('Xbox pārlūkā neizdevās ieslēgt arī Canvas 2D.');
 const view=new T.Matrix4(),colour=new T.Color();
 let w,h,frame,pixels,depth,fx,fy,cx,cy,night;
 let x,y,z,u,v,out,capacity=0;
 function setDrawingBufferSize(width,height,ratio){
  const scale=Math.min(ratio,Math.sqrt(115200/(width*height)));
  const a=Math.max(1,Math.round(width*scale)),b=Math.max(1,Math.round(height*scale));
  if(a===w&&b===h)return;
  canvas.width=w=a;canvas.height=h=b;
  frame=ctx.createImageData(w,h);pixels=new Uint32Array(frame.data.buffer);depth=new Float32Array(w*h);
 }
 function space(count){
  if(count+2<=capacity)return;
  capacity=count+2;
  [x,y,z,u,v]=Array.from({length:5},()=>new Float32Array(capacity));
  out=new Uint8Array(capacity);
 }
 let texture,alpha,red,green,blue,side,bias;
 // Screen-space gradients of reciprocal depth and of the two perspective-correct texture coordinates.
 function triangle(a,b,c){
  const ax=x[a],ay=y[a],bx=x[b],by=y[b],cx=x[c],cy=y[c];
  const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,area=dx*ey-dy*ex;
  if(Math.abs(area)<.12||side===T.FrontSide&&area>0||side===T.BackSide&&area<0)return;
  const top=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),bottom=Math.min(h,Math.ceil(Math.max(ay,by,cy)-.5));
  if(top>=bottom)return;
  const za=1/z[a],zb=1/z[b],zc=1/z[c];
  const zx=((zb-za)*ey-(zc-za)*dy)/area,zy=((zc-za)*dx-(zb-za)*ex)/area;
  let ua=0,va=0,ux=0,uy=0,vx=0,vy=0;
  if(texture){
   ua=u[a]*za;va=v[a]*za;
   const ub=u[b]*zb-ua,uc=u[c]*zc-ua,vb=v[b]*zb-va,vc=v[c]*zc-va;
   ux=(ub*ey-uc*dy)/area;uy=(uc*dx-ub*ex)/area;
   vx=(vb*ey-vc*dy)/area;vy=(vc*dx-vb*ex)/area;
  }
  const ab=dx/dy,ac=ex/ey,bc=(cx-bx)/(cy-by),flat=!texture&&alpha===1,ink=rgb(red,green,blue);
  for(let row=top;row<bottom;row++){
   const sy=row+.5,offset=sy-ay;
   const cut=(ay>sy)!==(by>sy),left=cut?ax+ab*offset:bx+bc*(sy-by);
   const right=(ay>sy)!==(cy>sy)?ax+ac*offset:bx+bc*(sy-by);
   const start=Math.max(0,Math.ceil(Math.min(left,right)-.5)),end=Math.min(w,Math.ceil(Math.max(left,right)-.5));
   let q=za+zx*(start+.5-ax)+zy*offset;
   for(let i=row*w+start,to=row*w+end;i<to;i++,q+=zx){
    if(q+bias<=depth[i])continue;
    if(flat){pixels[i]=ink;depth[i]=q+bias;continue}
    let r=red,g=green,b=blue,opacity=alpha;
    if(texture){
     const delta=i-row*w+.5-ax;
     const s=(ua+ux*delta+uy*offset)/q,t=(va+vx*delta+vy*offset)/q;
     const k=4*(((s-Math.floor(s))*texture.width|0)+((t-Math.floor(t))*texture.height|0)*texture.width),data=texture.data;
     opacity*=data[k+3]/255;
     if(opacity<.06)continue;
     r*=data[k]/255;g*=data[k+1]/255;b*=data[k+2]/255;
    }
    if(opacity<1){
     const old=pixels[i];r=r*opacity+(old&255)*(1-opacity);g=g*opacity+(old>>8&255)*(1-opacity);b=b*opacity+(old>>16&255)*(1-opacity);
    }
    depth[i]=q+bias;pixels[i]=rgb(r,g,b);
   }
  }
 }
 // A large road triangle may extend behind the camera. Clip it before the perspective divide.
 function edge(i,j,k){
  const t=(NEAR-z[i])/(z[j]-z[i]);
  x[k]=cx+((x[i]-cx)*z[i]*(1-t)+(x[j]-cx)*z[j]*t)/NEAR;
  y[k]=cy+((y[i]-cy)*z[i]*(1-t)+(y[j]-cy)*z[j]*t)/NEAR;
  z[k]=NEAR;u[k]=u[i]+(u[j]-u[i])*t;v[k]=v[i]+(v[j]-v[i])*t;
 }
 function clipped(a,b,c,n){
  if(!((out[a]^out[c])&16)){const d=a;a=b;b=c;c=d}
  if(!((out[a]^out[b])&16)){const d=a;a=c;c=b;b=d}
  edge(a,b,n);edge(a,c,n+1);
  if(!(out[a]&16))triangle(a,n,n+1);
  else{triangle(n,b,c);triangle(n,c,n+1)}
 }
 // Keep the hot projection loop on contiguous floats, including for large, merged blocks.
 function project(pos,lo,hi,m){
  let mask=63;
  const xx=fx*m[0],xy=fx*m[4],xz=fx*m[8],x0=fx*m[12];
  const yx=-fy*m[1],yy=-fy*m[5],yz=-fy*m[9],y0=-fy*m[13];
  for(let j=lo,k=lo*3;j<hi;j++,k+=3){
   const X=pos[k],Y=pos[k+1],Z=pos[k+2];
   const d=z[j]=-(m[2]*X+m[6]*Y+m[10]*Z+m[14])||.00001,q=1/d;
   const a=x[j]=cx+(xx*X+xy*Y+xz*Z+x0)*q;
   const b=y[j]=cy+(yx*X+yy*Y+yz*Z+y0)*q;
   mask&=out[j]=d<NEAR?16:(d>FAR?32:0)|(a<0?1:a>w?2:0)|(b<0?4:b>h?8:0);
  }
  return !mask;
 }
 const unpacked=new WeakMap();
 function positions(p){
  if(p.array instanceof Float32Array&&!p.isInterleavedBufferAttribute)return p.array;
  let entry=unpacked.get(p);
  const version=p.isInterleavedBufferAttribute?p.data.version:p.version;
  if(entry?.version!==version||!entry){
   const data=new Float32Array(p.count*3);
   for(let j=0;j<p.count;j++){data[j*3]=p.getX(j);data[j*3+1]=p.getY(j);data[j*3+2]=p.getZ(j)}
   unpacked.set(p,entry={version,data});
  }
  return entry.data;
 }
 // Buildings and street furniture are merged by material. Cull short runs of adjacent
 // triangles independently so the corner of one house cannot pull in a whole block.
 const runs=new WeakMap(),sphere=new T.Sphere(),bounds=new T.Box3(),point=new T.Vector3();
 const STEP=96;
 function sections(p){
  const version=p.isInterleavedBufferAttribute?p.data.version:p.version;
  const old=runs.get(p);
  if(old&&old.version===version)return old.parts;
  const parts=[];
  for(let i=0;i<p.count;i+=STEP){
   bounds.makeEmpty();
   for(let j=i;j<Math.min(p.count,i+STEP);j++)bounds.expandByPoint(point.fromBufferAttribute(p,j));
   parts.push(bounds.getBoundingSphere(new T.Sphere()));
  }
  runs.set(p,{version,parts});return parts;
 }
 function mesh(o,world,mat,first,last,land,tint,frustum){
  const g=o.geometry;
  if(g.index||last-first<STEP*4||g.attributes.position.usage!==T.StaticDrawUsage)return draw(o,world,mat,first,last,land,tint);
  const parts=sections(g.attributes.position);
  let start=first;
  for(let i=Math.floor(first/STEP);i*STEP<last;i++){
   sphere.copy(parts[i]).applyMatrix4(world);
   const d=sphere.center.distanceTo(camera.position)-sphere.radius;
   if(d<FAR&&sphere.radius*fy>d&&frustum.intersectsSphere(sphere))continue;
   if(i*STEP>start)draw(o,world,mat,start,i*STEP,land,tint);
   start=(i+1)*STEP;
  }
  if(start<last)draw(o,world,mat,start,last,land,tint);
 }
 function draw(o,world,mat,first,last,land,tint){
  const geo=o.geometry,{position:p,uv,normal,color}=geo.attributes,idx=geo.index?.array;
  if(!p||p.itemSize!==3||!last||last<=first)return;
  view.multiplyMatrices(camera.matrixWorldInverse,world);
  const m=view.elements,n=p.count;
  space(n);
  // Multi-material meshes share the vertex buffer. Only project the range each part actually uses.
  let lo=first,hi=last;
  if(idx){
   lo=0;hi=n;
   if(first||last<idx.length){
    lo=n;hi=0;
    for(let i=first;i<last;i++){lo=Math.min(lo,idx[i]);hi=Math.max(hi,idx[i]+1)}
   }
  }
  if(!project(positions(p),lo,hi,m))return;
  texture=uv&&picture(mat.map,land);
  if(texture){
   if(mat.map.matrixAutoUpdate)mat.map.updateMatrix();
   const tm=mat.map.matrix.elements;
   for(let j=lo;j<hi;j++){
    const s=uv.getX(j),t=uv.getY(j);
    u[j]=tm[0]*s+tm[3]*t+tm[6];
    const v0=tm[1]*s+tm[4]*t+tm[7];v[j]=mat.map.flipY?1-v0:v0;
   }
  }
  side=mat.side;alpha=mat.transparent?mat.opacity:1;bias=mat.polygonOffset?.00008:0;
  colour.copy(mat.color).multiply(tint);
  if(mat.emissive)colour.add(mat.emissive);
  const R=channel(colour.r),G=channel(colour.g),B=channel(colour.b),paint=color&&mat.vertexColors;
  const e=world.elements,lit=!mat.isMeshBasicMaterial&&!land&&normal;
  const gain=o.isInstancedMesh?1/world.getMaxScaleOnAxis():1;
  for(let j=first;j<last;j+=3){
   const a=idx?idx[j]:j,b=idx?idx[j+1]:j+1,c=idx?idx[j+2]:j+2;
   if(out[a]&out[b]&out[c])continue;
   const cut=(out[a]|out[b]|out[c])&16;
   if(!cut){
    const area=(x[b]-x[a])*(y[c]-y[a])-(y[b]-y[a])*(x[c]-x[a]);
    if(Math.abs(area)<.25||side===T.FrontSide&&area>0||side===T.BackSide&&area<0)continue;
   }
   const d=(z[a]+z[b]+z[c])/3,fog=Math.max(0,Math.min(1,(d-45)/(FAR-45)));
   let light=1;
   if(lit){
    const nx=normal.getX(a),ny=normal.getY(a),nz=normal.getZ(a);
    const up=e[1]*nx+e[5]*ny+e[9]*nz,sun=e[0]*nx+e[4]*ny+e[8]*nz;
    light=Math.max(.46,Math.min(1.2,.86+(.29*up+.21*sun)*gain));
   }
   const shade=light*(1-fog)*(1-night*Math.min(.65,.24+d*.02)),mist=fog*(1-.83*night);
   red=R*shade*(paint?channel(color.getX(a))/255:1)+mist*200;
   green=G*shade*(paint?channel(color.getY(a))/255:1)+mist*215;
   blue=B*shade*(paint?channel(color.getZ(a))/255:1)+mist*220;
   if(cut)clipped(a,b,c,n);else triangle(a,b,c);
  }
 }
 let camera;
 function begin(eye){
  camera=eye;
  const p=camera.projectionMatrix.elements;
  fx=w*.5*p[0];fy=h*.5*p[5];cx=w*.5*(1-p[8]);cy=h*.5*(1+p[9]);
  night=sky.night;depth.fill(1/FAR);
  for(let row=0;row<h;row++){
   const t=Math.min(1,row*2/h),day=1-.9*night;
   pixels.fill(rgb((98+102*t)*day,(168+47*t)*day,220*day+10*night),row*w,(row+1)*w);
  }
 }
 return {setDrawingBufferSize,begin,mesh,end(){ctx.putImageData(frame,0,0)}};
}
