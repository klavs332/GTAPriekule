import * as T from 'three';
import {soak} from './rain.js';
import {seldom} from './seldom.js';

const grown=list=>{const more=new list.constructor(2*list.length);more.set(list);return more};
/** A mesh in the making, its corners and triangles in typed arrays that grow. In plain lists they took twice the room, and every step of the growth left a copy behind. */
export class Patch{
  count=0;faces=0;xyz=new Float32Array(192);uv=new Float32Array(128);index=new Uint32Array(384);
  constructor(shaded=false){this.rgb=shaded?new Float32Array(192):null}
  corner(x,y,z,u,v,light=1){
    const n=this.count++;
    if(3*n===this.xyz.length){this.xyz=grown(this.xyz);this.uv=grown(this.uv);if(this.rgb)this.rgb=grown(this.rgb)}
    const {xyz,uv,rgb}=this,k=3*n;
    xyz[k]=x;xyz[k+1]=y;xyz[k+2]=z;uv[2*n]=u;uv[2*n+1]=v;
    if(rgb)rgb[k]=rgb[k+1]=rgb[k+2]=light;
  }
  triangle(a,b,c){
    const k=3*this.faces++;
    if(k===this.index.length)this.index=grown(this.index);
    const {index}=this;index[k]=a;index[k+1]=b;index[k+2]=c;
  }
  geometry(){
    const g=new T.BufferGeometry(),n=this.count,index=this.index.subarray(0,3*this.faces);
    g.setAttribute('position',new T.BufferAttribute(this.xyz.slice(0,3*n),3));
    g.setAttribute('uv',new T.BufferAttribute(this.uv.slice(0,2*n),2));
    if(this.rgb)g.setAttribute('color',new T.BufferAttribute(this.rgb.slice(0,3*n),3));
    g.setIndex(new T.BufferAttribute(n<=65535?new Uint16Array(index):index.slice(),1));
    normals(g);return g;
  }
}
/** What computeVertexNormals() of three.js works out, number by number, but without its vectors. */
export function normals(g){
  const p=g.attributes.position.array,index=g.index.array,out=new Float32Array(p.length);
  for(let i=0;i<index.length;i+=3){
    const a=3*index[i],b=3*index[i+1],c=3*index[i+2];
    const x=p[b],y=p[b+1],z=p[b+2],ax=p[c]-x,ay=p[c+1]-y,az=p[c+2]-z,bx=p[a]-x,by=p[a+1]-y,bz=p[a+2]-z;
    const u=ay*bz-az*by,v=az*bx-ax*bz,w=ax*by-ay*bx;
    // All three are read before the first is written, for a triangle that uses a corner twice.
    const au=out[a]+u,av=out[a+1]+v,aw=out[a+2]+w,bu=out[b]+u,bv=out[b+1]+v,bw=out[b+2]+w,cu=out[c]+u,cv=out[c+1]+v,cw=out[c+2]+w;
    out[a]=au;out[a+1]=av;out[a+2]=aw;out[b]=bu;out[b+1]=bv;out[b+2]=bw;out[c]=cu;out[c+1]=cv;out[c+2]=cw;
  }
  for(let i=0;i<out.length;i+=3){
    const x=out[i],y=out[i+1],z=out[i+2],k=1/(Math.sqrt(x*x+y*y+z*z)||1);
    out[i]=x*k;out[i+1]=y*k;out[i+2]=z*k;
  }
  g.setAttribute('normal',new T.BufferAttribute(out,3));
}

// Cut a convex road marking into the same flat faces as the terrain. Its
// four-metre grid has breaks at x, z and x+z (the diagonal of each cell).
// Carry the texture coordinates [x,z,u,v] through every cut. `out` is a Patch.
export function roadQuad(ground,out,a,b,c,d,lift=.003){
  for(let i=0;i<4;i++){whole[i]=a[i];whole[4+i]=b[i];whole[8+i]=c[i];whole[12+i]=d[i]}
  split(ground,out,lift,whole,16,0);
}
/** The same with the four corners one after another in a list of 16 numbers. */
export function roadPiece(ground,out,corners,lift=.003){split(ground,out,lift,corners,16,0)}
// Corners lie flat, four numbers each. The lists serve every cut anew: for each axis what lies before the line and, by turns, what lies behind it.
const whole=[],parts=[0,1,2].map(()=>[[],[],[]]);
const along=(p,i,axis)=>axis===2?p[i]+p[i+1]:p[i+axis];
function split(ground,out,lift,p,n,axis){
  if(n<12)return;
  if(axis===3)return emit(ground,out,lift,p,n);
  let min=Infinity,max=-Infinity;
  for(let i=0;i<n;i+=4){const s=along(p,i,axis);min=Math.min(min,s);max=Math.max(max,s)}
  const low=parts[axis][0];
  for(let line=4*(Math.floor(min/4)+1);line<max;line+=4){
    const high=parts[axis][p===parts[axis][1]?2:1];
    let l=0,h=0,k=n-4,s=along(p,k,axis)-line;
    for(let i=0;i<n;i+=4){
      const t=along(p,i,axis)-line;
      if(s*t<0){
        const f=s/(s-t);
        for(let j=0;j<4;j++)low[l++]=high[h++]=p[k+j]+f*(p[i+j]-p[k+j]);
      }
      if(t<=0)for(let j=0;j<4;j++)low[l++]=p[i+j];
      if(t>=0)for(let j=0;j<4;j++)high[h++]=p[i+j];
      k=i;s=t;
    }
    split(ground,out,lift,low,l,axis+1);
    p=high;n=h;
  }
  split(ground,out,lift,p,n,axis+1);
}
function emit(ground,out,lift,p,n){
  const first=out.count,start=out.faces;
  // Both sides of the street face up, regardless of input winding.
  // At map scale a very small corner can collapse in the GPU buffer.
  const x=Math.fround(p[0]),z=Math.fround(p[1]);
  for(let i=4,k=first+1;i<n-4;i+=4,k++){
    const area=(Math.fround(p[i])-x)*(Math.fround(p[i+5])-z)-(Math.fround(p[i+1])-z)*(Math.fround(p[i+4])-x);
    if(area>0)out.triangle(first,k+1,k);
    if(area<0)out.triangle(first,k,k+1);
  }
  if(out.faces===start)return;
  for(let i=0;i<n;i+=4)out.corner(p[i],ground(Math.fround(p[i]),Math.fround(p[i+1]))+lift,p[i+1],p[i+2],p[i+3]); // the height at the place the buffer can hold
}

// Keep surfaces grouped by street area. Draw decals before the car's contact
// shadow so that a parked car still shades a painted line or a drain.
export function roadMeshes(scene,cells,material,name,reach){
  const meshes=[],walk=!material.transparent;
  soak(material,walk?{film:'.8',pool:'wetPool(wetSpot.xz)*.35',dark:'.52'}:{dark:'.66'});
  for(const [id,patch] of cells){
    const g=patch.geometry();g.computeBoundingSphere();cells.delete(id); // the geometry has its own copy
    const m=new T.Mesh(g,material);
    m.name=name;
    if(material.transparent)m.renderOrder=-1;
    m.receiveShadow=true;m.matrixAutoUpdate=false;
    scene.add(m);meshes.push(m);
  }
  // In a list of numbers: looking each one up in its shape took longer than anything else the game does in a frame.
  const rings=new Float64Array(meshes.length*3);
  meshes.forEach(({geometry:{boundingSphere:{center,radius}}},i)=>rings.set([center.x,center.z,(radius+reach)**2],i*3));
  return seldom((x,z)=>{
    for(let i=0,k=0;i<meshes.length;i++,k+=3){
      const near=(x-rings[k])**2+(z-rings[k+1])**2<rings[k+2];
      if(meshes[i].visible!==near)meshes[i].visible=near;
    }
  });
}
