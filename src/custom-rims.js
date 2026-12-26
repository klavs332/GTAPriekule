import * as T from 'three';
import {spokes} from './rim-styles.js';

// One vertex-coloured mesh per wheel, axle along X, zero at the polished outer edge.
export function customRim(s){
 const pos=[],rgb=[],paint=new T.Color(),tau=2*Math.PI,silver='#dfe6ee',dark='#292b31',r=1-s.lip,d=-s.depth;
 function quad(a,b,c,e,color,light=1){
  paint.set(color).multiplyScalar(light);
  for(const p of [a,b,c,a,c,e]){pos.push(...p);rgb.push(paint.r,paint.g,paint.b)}
 }
 function ring(x1,r1,x2,r2,color,n=56,y=0,z=0){
  const at=(x,r,i)=>[x,y+r*Math.cos(i*tau/n),z+r*Math.sin(i*tau/n)];
  for(let i=0;i<n;i++)quad(at(x1,r1,i),at(x2,r2,i),at(x2,r2,i+1),at(x1,r1,i+1),color);
 }
 function studs(count,rad,size,x,color){
  for(let i=0;i<count;i++){
   const y=rad*Math.cos(tau*i/count),z=rad*Math.sin(tau*i/count);
   ring(x,size,x+.013,size*.8,color,6,y,z);ring(x+.013,0,x+.013,size*.8,color,6,y,z);
  }
 }
 // Recessed brake disc and barrel, stepped polished lip, inset face.
 ring(-.39,0,-.39,.99,dark);ring(-.38,.29,-.38,.69,'#53555b');
 ring(-.38,.69,-.38,.715,'#878990');ring(-.4,.99,-.01,.99,'#555960');
 ring(-.01,.99,0,.974,silver);ring(0,.974,0,.94,'#fafcff');
 ring(0,.94,d+.035,r+.02,'#a2abba');ring(d+.035,r+.02,d,r-.035,silver);
 ring(d,r-.035,-.39,r-.035,dark);
 if(s.bolts)studs(s.bolts,r+.006,.019,d+.02,dark);
 spokes(s,(a,start,left,end,right,w1,w2)=>{
  const c=Math.cos(a),q=Math.sin(a);
  function section(t){
   const y=start+(end-start)*t,z=left+(right-left)*t,w=(w1+(w2-w1)*t)/2;
   const x=d-.065*(1-t)**2+.035*Math.sin(t*Math.PI);
   const p=(u,v)=>[x+u,y*c-(z+v)*q,y*q+(z+v)*c];
   return [p(-.068,-w),p(-.014,-w),p(0,-w*.7),p(0,w*.7),p(-.014,w),p(-.068,w)];
  }
  let prev=section(0);
  for(let j=1;j<=3;j++){
   const next=section(j/3);
   for(let k=0;k<6;k++){const l=(k+1)%6;quad(prev[k],next[k],next[l],prev[l],s.color,[.54,1.3,1,.78,.45,.4][k])}
   prev=next;
  }
 });
 ring(-.38,.24,d-.022,.24,s.color,32);ring(d-.022,.24,d,.21,s.color,32);
 ring(d,0,d,.21,s.color,32);studs(5,.159,.036,d,dark);studs(5,.159,.021,d+.014,silver);
 ring(d,.104,d+.025,.094,silver,24);ring(d+.025,0,d+.025,.094,dark,24);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
 return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,metalness:.34,roughness:.32,side:T.DoubleSide}));
}
