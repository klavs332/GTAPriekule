import * as T from 'three';
import {soak} from './rain.js';
import {seldom} from './seldom.js';

// Cut a convex road marking into the same flat faces as the terrain. Its
// four-metre grid has breaks at x, z and x+z (the diagonal of each cell).
// Carry the texture coordinates [x,z,u,v] through every cut.
export function roadQuad(ground,{xyz,uv,index},a,b,c,d,lift=.003){
  function emit(p){
    const first=xyz.length/3,start=index.length;
    // Both sides of the street face up, regardless of input winding.
    // At map scale a very small corner can collapse in the GPU buffer.
    const x=Math.fround(p[0][0]),z=Math.fround(p[0][1]);
    for(let i=1;i<p.length-1;i++){
      const q=p[i],r=p[i+1],x1=q[0],z1=q[1],x2=r[0],z2=r[1],k=first+i;
      const area=(Math.fround(x1)-x)*(Math.fround(z2)-z)-(Math.fround(z1)-z)*(Math.fround(x2)-x);
      if(area>0)index.push(first,k+1,k);
      if(area<0)index.push(first,k,k+1);
    }
    if(index.length===start)return;
    for(let i=0;i<p.length;i++){
      const q=p[i],x=q[0],z=q[1];
      xyz.push(x,ground(Math.fround(x),Math.fround(z))+lift,z); // the height at the place the buffer can hold
      uv.push(q[2],q[3]);
    }
  }
  function split(p,axis){
    if(p.length<3)return;
    if(axis===3)return emit(p);
    const at=v=>axis===2?v[0]+v[1]:axis?v[1]:v[0];
    let min=Infinity,max=-Infinity;
    for(let i=0;i<p.length;i++){const s=at(p[i]);if(s<min)min=s;if(s>max)max=s}
    for(let line=4*(Math.floor(min/4)+1);line<max;line+=4){
      const low=[],high=[];
      let prev=p[p.length-1],s=at(prev)-line;
      for(let i=0;i<p.length;i++){
        const v=p[i],t=at(v)-line;
        if(s*t<0){
          const f=s/(s-t),a=prev[0],b=prev[1],c=prev[2],d=prev[3];
          const cut=[a+f*(v[0]-a),b+f*(v[1]-b),c+f*(v[2]-c),d+f*(v[3]-d)];
          low.push(cut);high.push(cut);
        }
        if(t<=0)low.push(v);
        if(t>=0)high.push(v);
        prev=v;s=t;
      }
      split(low,axis+1);
      p=high;
    }
    split(p,axis+1);
  }
  split([a,b,c,d],0);
}

// Keep surfaces grouped by street area. Draw decals before the car's contact
// shadow so that a parked car still shades a painted line or a drain.
export function roadMeshes(scene,cells,material,name,reach){
  const meshes=[],walk=!material.transparent;
  soak(material,walk?{film:'.8',pool:'wetPool(wetSpot.xz)*.35',dark:'.52'}:{dark:'.66'});
  for(const {xyz,uv,index,rgb} of cells.values()){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    if(rgb)g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();
    const m=new T.Mesh(g,material);
    m.name=name;
    if(material.transparent)m.renderOrder=-1;
    m.receiveShadow=true;m.matrixAutoUpdate=false;
    scene.add(m);meshes.push(m);
    for(const list of [xyz,uv,index,rgb])if(list)list.length=0; // the geometry has its own copy
  }
  cells.clear();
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
