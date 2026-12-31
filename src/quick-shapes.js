// What three.js does to a shape corner by corner through vector objects, straight in the lists of numbers: the same sums
// in the same order, so that every bit of the result is the same. Only for shapes whose position and normal are plain
// Float32Arrays of three numbers a corner.
import {BufferAttribute,BufferGeometry,Sphere} from 'three';

/** geo.normalizeNormals() */
export function unitNormals(geo){
 const n=geo.attributes.normal.array;
 for(let i=0;i<n.length;i+=3){
  const x=n[i],y=n[i+1],z=n[i+2],l=1/(Math.sqrt(x*x+y*y+z*z)||1);
  n[i]=x*l;n[i+1]=y*l;n[i+2]=z*l;
 }
}
/** geo.computeVertexNormals() */
export function vertexNormals(geo){
 const p=geo.attributes.position.array,index=geo.index?.array;let normal=geo.attributes.normal;
 if(normal)normal.array.fill(0);else geo.setAttribute('normal',normal=new BufferAttribute(new Float32Array(p.length),3));
 const n=normal.array;
 if(index)for(let i=0;i<index.length;i+=3){
  const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3,X=p[b],Y=p[b+1],Z=p[b+2];
  const ax=p[c]-X,ay=p[c+1]-Y,az=p[c+2]-Z,bx=p[a]-X,by=p[a+1]-Y,bz=p[a+2]-Z;
  const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
  // All three are read before one is written: a corner that a triangle has twice counts once.
  const q=n[a]+x,r=n[a+1]+y,s=n[a+2]+z,t=n[b]+x,u=n[b+1]+y,v=n[b+2]+z,k=n[c]+x,l=n[c+1]+y,m=n[c+2]+z;
  n[a]=q;n[a+1]=r;n[a+2]=s;n[b]=t;n[b+1]=u;n[b+2]=v;n[c]=k;n[c+1]=l;n[c+2]=m;
 }else for(let i=0;i<p.length;i+=9){
  const X=p[i+3],Y=p[i+4],Z=p[i+5],ax=p[i+6]-X,ay=p[i+7]-Y,az=p[i+8]-Z,bx=p[i]-X,by=p[i+1]-Y,bz=p[i+2]-Z;
  n[i]=n[i+3]=n[i+6]=ay*bz-az*by;n[i+1]=n[i+4]=n[i+7]=az*bx-ax*bz;n[i+2]=n[i+5]=n[i+8]=ax*by-ay*bx;
 }
 unitNormals(geo);normal.needsUpdate=true;
}
const ACROSS=[0,0,1,0,1,1],DOWN=[0,1,0,1,1,0];
/**
 * new BoxGeometry(w,h,d).toNonIndexed(), without its groups. A shape of three.js throws Math.random four times for its
 * name, and that makes two shapes: the throws of the second one are kept, so that everything after it falls as before.
 */
export function plainBox(w,h,d){
 for(let i=0;i<4;i++)Math.random();
 const geo=new BufferGeometry(),p=new Float32Array(108),n=new Float32Array(108),uv=new Float32Array(72);
 let k=0;
 // The axes across, down and out of a side, and its size along each of them.
 function plane(a,b,c,across,down,W,H,D){
  for(let i=0;i<6;i++,k++){
   p[k*3+a]=(ACROSS[i]*W-W/2)*across;p[k*3+b]=(DOWN[i]*H-H/2)*down;p[k*3+c]=D/2;n[k*3+c]=D>0?1:-1;
   uv[k*2]=ACROSS[i];uv[k*2+1]=1-DOWN[i];
  }
 }
 plane(2,1,0,-1,-1,d,h,w);plane(2,1,0,1,-1,d,h,-w);
 plane(0,2,1,1,1,w,d,h);plane(0,2,1,1,-1,w,d,-h);
 plane(0,1,2,1,-1,w,h,d);plane(0,1,2,-1,-1,w,h,-d);
 geo.setAttribute('position',new BufferAttribute(p,3));geo.setAttribute('normal',new BufferAttribute(n,3));geo.setAttribute('uv',new BufferAttribute(uv,2));
 return geo;
}
/** geo.computeBoundingSphere() */
export function roundSphere(geo){
 const p=geo.attributes.position.array;
 if(!p.length)return geo.computeBoundingSphere();
 let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity,most=0;
 for(let i=0;i<p.length;i+=3){
  const u=p[i],v=p[i+1],w=p[i+2];
  if(u<x)x=u;if(u>X)X=u;if(v<y)y=v;if(v>Y)Y=v;if(w<z)z=w;if(w>Z)Z=w;
 }
 x=(x+X)*.5;y=(y+Y)*.5;z=(z+Z)*.5;
 for(let i=0;i<p.length;i+=3){
  const u=x-p[i],v=y-p[i+1],w=z-p[i+2],d=u*u+v*v+w*w;
  if(d>most)most=d;
 }
 const s=geo.boundingSphere??=new Sphere();s.center.set(x,y,z);s.radius=Math.sqrt(most);
}