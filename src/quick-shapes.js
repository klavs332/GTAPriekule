// The town is put together from thousands of small shapes. three.js turns, lights and measures each of them corner by corner through
// vector objects. The same sums straight in the lists of numbers, in the same order, so that every bit of the result is the same.
// Whatever is not a plain list of three numbers a corner is still left to three.js.
import * as T from 'three';

const shape=T.BufferGeometry.prototype,list=T.BufferAttribute.prototype;
const plain=a=>a&&a.array instanceof Float32Array&&a.itemSize===3&&!a.normalized&&a.isBufferAttribute&&a.array.length===a.count*3;
const old={normals:shape.computeVertexNormals,sphere:shape.computeBoundingSphere,loose:shape.toNonIndexed,move:list.applyMatrix4,turn:list.applyNormalMatrix};

function unit(n){
 for(let i=0;i<n.length;i+=3){
  const x=n[i],y=n[i+1],z=n[i+2],l=1/(Math.sqrt(x*x+y*y+z*z)||1);
  n[i]=x*l;n[i+1]=y*l;n[i+2]=z*l;
 }
}
/** Adds the direction of every triangle to its three corners. */
function around(p,n,index){
 for(let i=0;i<index.length;i+=3){
  const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3,X=p[b],Y=p[b+1],Z=p[b+2];
  const ax=p[c]-X,ay=p[c+1]-Y,az=p[c+2]-Z,bx=p[a]-X,by=p[a+1]-Y,bz=p[a+2]-Z;
  const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
  // All three are read before one is written: a corner that a triangle has twice counts once.
  const q=n[a]+x,r=n[a+1]+y,s=n[a+2]+z,t=n[b]+x,u=n[b+1]+y,v=n[b+2]+z,k=n[c]+x,l=n[c+1]+y,m=n[c+2]+z;
  n[a]=q;n[a+1]=r;n[a+2]=s;n[b]=t;n[b+1]=u;n[b+2]=v;n[c]=k;n[c+1]=l;n[c+2]=m;
 }
}
shape.computeVertexNormals=function(){
 const {position,normal}=this.attributes,index=this.index;
 if(!plain(position)||normal&&(!plain(normal)||normal.count!==position.count)||index&&(index.array.length!==index.count||index.count%3)||!index&&position.count%3)return old.normals.call(this);
 const p=position.array,n=normal?normal.array:new Float32Array(p.length);
 if(normal)n.fill(0);else this.setAttribute('normal',new T.BufferAttribute(n,3));
 if(index)around(p,n,index.array);
 else for(let i=0;i<p.length;i+=9){
  const X=p[i+3],Y=p[i+4],Z=p[i+5],ax=p[i+6]-X,ay=p[i+7]-Y,az=p[i+8]-Z,bx=p[i]-X,by=p[i+1]-Y,bz=p[i+2]-Z;
  n[i]=n[i+3]=n[i+6]=ay*bz-az*by;n[i+1]=n[i+4]=n[i+7]=az*bx-ax*bz;n[i+2]=n[i+5]=n[i+8]=ax*by-ay*bx;
 }
 unit(n);this.attributes.normal.needsUpdate=true;
};
shape.computeBoundingSphere=function(){
 const a=this.attributes.position;
 if(!plain(a)||!a.count||this.morphAttributes.position)return old.sphere.call(this);
 const p=a.array;let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity,most=0,sum=0;
 for(let i=0;i<p.length;i+=3){
  const u=p[i],v=p[i+1],w=p[i+2];
  if(u<x)x=u;if(u>X)X=u;if(v<y)y=v;if(v>Y)Y=v;if(w<z)z=w;if(w>Z)Z=w;
 }
 x=(x+X)*.5;y=(y+Y)*.5;z=(z+Z)*.5;
 for(let i=0;i<p.length;i+=3){
  const u=x-p[i],v=y-p[i+1],w=z-p[i+2],d=u*u+v*v+w*w;
  sum+=d;if(d>most)most=d;
 }
 if(!(sum<Infinity))return old.sphere.call(this); // it says what is wrong
 const s=this.boundingSphere??=new T.Sphere();s.center.set(x,y,z);s.radius=Math.sqrt(most);
};
function apart(from,index,size){
 const to=new from.constructor(index.length*size);
 if(size===3)for(let i=0,k=0;i<index.length;i++,k+=3){const j=index[i]*3;to[k]=from[j];to[k+1]=from[j+1];to[k+2]=from[j+2]}
 else if(size===2)for(let i=0,k=0;i<index.length;i++,k+=2){const j=index[i]*2;to[k]=from[j];to[k+1]=from[j+1]}
 else for(let i=0,k=0;i<index.length;i++){const j=index[i]*size;for(let e=0;e<size;e++)to[k++]=from[j+e]}
 return to;
}
shape.toNonIndexed=function(){
 const all=Object.entries(this.attributes);
 if(!this.index||Object.keys(this.morphAttributes).length||this.morphTargetsRelative||all.some(([,a])=>!a.isBufferAttribute))return old.loose.call(this);
 const g=new T.BufferGeometry(),index=this.index.array;
 for(const [name,a] of all)g.setAttribute(name,new T.BufferAttribute(apart(a.array,index,a.itemSize),a.itemSize,a.normalized));
 for(const {start,count,materialIndex} of this.groups)g.addGroup(start,count,materialIndex);
 return g;
};
list.applyMatrix4=function(matrix){
 if(!plain(this))return old.move.call(this,matrix);
 const e=matrix.elements,p=this.array;
 const a=e[0],b=e[1],c=e[2],h=e[3],d=e[4],f=e[5],k=e[6],l=e[7],o=e[8],q=e[9],r=e[10],s=e[11],t=e[12],u=e[13],v=e[14],m=e[15];
 for(let i=0;i<p.length;i+=3){
  const x=p[i],y=p[i+1],z=p[i+2],w=1/(h*x+l*y+s*z+m);
  p[i]=(a*x+d*y+o*z+t)*w;p[i+1]=(b*x+f*y+q*z+u)*w;p[i+2]=(c*x+k*y+r*z+v)*w;
 }
 return this;
};
list.applyNormalMatrix=function(matrix){
 if(!plain(this))return old.turn.call(this,matrix);
 const [a,b,c,d,e,f,g,h,k]=matrix.elements,n=this.array;
 for(let i=0;i<n.length;i+=3){
  const x=n[i],y=n[i+1],z=n[i+2],X=a*x+d*y+g*z,Y=b*x+e*y+h*z,Z=c*x+f*y+k*z,l=1/(Math.sqrt(X*X+Y*Y+Z*Z)||1);
  n[i]=X*l;n[i+1]=Y*l;n[i+2]=Z*l;
 }
 return this;
};

const model=new T.BoxGeometry(2,2,2).toNonIndexed().attributes,signs=model.position.array,ways=model.normal.array,pictures=model.uv.array;
/** The same as new T.BoxGeometry(w,h,d).toNonIndexed(), without making a box with shared corners first. It has no groups: one material for all sides. */
export function plainBox(w,h,d){
 if(!(w>0&&h>0&&d>0))return new T.BoxGeometry(w,h,d).toNonIndexed();
 const n=signs.length,p=new Float32Array(n),x=w/2,y=h/2,z=d/2,g=new T.BufferGeometry();
 for(let i=0;i<n;i+=3){p[i]=signs[i]*x;p[i+1]=signs[i+1]*y;p[i+2]=signs[i+2]*z}
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(ways.slice(),3));
 g.setAttribute('uv',new T.BufferAttribute(pictures.slice(),2));
 return g;
}
