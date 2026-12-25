import * as T from 'three';
import {town,inside,aabb,overlaps} from './town.js';
import {roadHeight,clamp} from './height.js';
import {winter,december} from './season.js';
import {pick,calm} from './device.js';
import {hollow,waterAt} from './water-bed.js';

// Low, fan-shaped fountain seen across the pond from Aizputes iela 12.
const jet={x:-150,z:-529};
function fountain(scene,ground){
 const geo=new T.BufferGeometry(),xyz=[],flight=[],level=hollow?waterAt(jet.x,jet.z):null,base=level??ground(jet.x,jet.z);
 let seed=6713;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<pick(1150,1950,2850,7600);i++){
   const a=rand()*6.283,r=2.3+rand()*1.5,x=r*Math.cos(a),z=r*Math.sin(a);
   xyz.push(x,.8+.37*rand(),z);
   flight.push(rand(),level===null?ground(jet.x+x,jet.z+z)-base:0);
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('flight',new T.Float32BufferAttribute(flight,2));
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,.5,0),4);
 const uniforms={time:{value:0},height:{value:720},sky:{value:new T.Color(0xd2dfe9)}};
 // Each droplet follows a parabola under gravity, then disperses in a
 // shallow ring. Both passes of a mirror see the same continuous flow.
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
   vertexShader:`attribute vec2 flight;
   uniform float time,height;
   varying float opacity;
   void main(){
     float age=fract(flight.x+time*sqrt(9.81/(8.*position.y))*.82);
     float t=min(1.,age/.82),foam=max(0.,(age-.82)/.18);
     vec3 p=position*vec3(t,4.*t*(1.-t),t);
     p.y+=.045+t*flight.y+foam*(1.-foam)*.18;
     vec4 eye=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*eye;
     gl_PointSize=clamp((${pick('.044','.044','.044','.026')}+.028*foam)*height*projectionMatrix[1][1]/max(.1,-eye.z),1.2,10.);
     opacity=(1.-foam)*.46*(1.-smoothstep(80.,128.,-eye.z));
   }`,
   fragmentShader:`uniform vec3 sky;
   varying float opacity;
   void main(){
     vec2 q=2.*gl_PointCoord-1.;
     gl_FragColor=vec4(sky*1.16,opacity*(1.-smoothstep(.1,1.,dot(q,q))));
     #include <colorspace_fragment>
   }`});
 const spray=new T.Points(geo,material),viewport=new T.Vector4();
 spray.position.set(jet.x,base,jet.z);
 spray.name='Priekule · strūklaka pie Aizputes ielas';
 spray.onBeforeRender=(renderer,scene)=>{
   uniforms.time.value=performance.now()*.001;
   uniforms.height.value=renderer.getCurrentViewport(viewport).w;
   if(scene.fog)uniforms.sky.value=scene.fog.color;
 };
 scene.add(spray);
 return spray;
}

// One clump in local metres. The outer blades arch away from the straight
// shoots. All the ponds share this mesh, including the dry tips.
function tuft(){
 const xyz=[],rgb=[],index=[];
 for(let i=0;i<pick(6,9,13);i++){
   const a=i*2.4,c=Math.cos(a),s=Math.sin(a),j=i%5;
   const h=1-.12*j,lean=.045+.051*j,w=.011+.002*j;
   const k=xyz.length/3;
   function vertex(d,y,r,t){
     xyz.push(c*d-s*r,y,s*d+c*r);
     rgb.push(t,t,t*.87);
   }
   for(const side of [-1,1])vertex(.025,-.14,w*side,.17);
   for(const side of [-1,1])vertex(lean*.41,h*.69,w*side*.73,.94);
   xyz.push(c*lean,h,s*lean);
   rgb.push(i%4?1.18:1.75,1.26,1.04);
   index.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 g.setIndex(index);g.computeVertexNormals();
 return g;
}

// Include footpaths, which are too narrow for the driving surface lookup.
function clearance(x,z,paths){
 let gap=12;
 for(const {p,w,box} of paths){
   const pad=gap+w*.5;
   if(!overlaps(box,x-pad,z-pad,x+pad,z+pad))continue;
   for(let i=1;i<p.length;i++){
     const [u,v]=p[i-1],[a,b]=p[i],dx=a-u,dz=b-v;
     const t=clamp(((x-u)*dx+(z-v)*dz)/Math.max(.001,dx*dx+dz*dz),0,1);
     gap=Math.min(gap,Math.sqrt((x-u-dx*t)**2+(z-v-dz*t)**2)-w*.5);
   }
 }
 return gap;
}

export function reeds(scene){
 if(winter)return ()=>{};
 const ground=roadHeight(),cells=new Map(),meshes=[];
 for(const [kind,p] of town.zones){
   if(kind!=='water')continue;
   const aizputes=inside(jet.x,jet.z,p);
   const [x,z,X,Z]=aabb(p),paths=town.roads.filter(r=>overlaps(r.box,x-18,z-18,X+18,Z+18));
   let seed=Math.round(x*1173+z*439);
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   // Follow the mapped bank with long gaps of mown lawn between patches.
   let next=rand()*8;
   for(let i=0;i<p.length;i++){
     const [a,b]=p.at(i-1),[u,v]=p[i],len=Math.hypot(u-a,v-b);
     if(len<.1)continue;
     const dx=(u-a)/len,dz=(v-b)/len;
     const side=inside((a+u)*.5-dz*.1,(b+v)*.5+dx*.1,p)?-1:1;
     // Taller reeds flank the little viewing point on the west bank.
     const thick=aizputes&&Math.max(a,u)<-156&&Math.max(b,v)<-490&&Math.min(b,v)>-570;
     if(thick)next=rand()*1.7;
     while(next<len){
       const span=Math.min(len-next,thick?5+rand()*8:1+rand()*3.4);
       const height=thick?.62+.36*rand():.24+.34*rand();
       for(let d=.08;d<span;d+=thick?.042+.058*rand():.14+.15*rand()){
         const off=side*(.04+rand()*(thick?.93:.32));
         const x=a+dx*(next+d)-dz*off,z=b+dz*(next+d)+dx*off;
         if(z<town.bounds[1]+1||inside(x,z,p))continue;
         const gap=clearance(x,z,paths);
         if(gap<.65)continue;
         const h=Math.min(height,gap<12?.39:1)*(.6+.4*Math.sin(Math.PI*d/span))*(.77+.23*rand());
         const key=Math.floor(x/96)*1000+Math.floor(z/96);
         if(!cells.has(key))cells.set(key,[]);
         cells.get(key).push([x,ground(x,z),z,h,rand()*6.28,.72+.5*rand(),rand()]);
       }
       next+=span+(thick?1+rand()*4:4.8+rand()*16);
     }
     next-=len;
   }
 }
 const geo=tuft(),mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),time={value:0};
 // They bend to the same gusts as the trees and the grass.
 mat.onBeforeCompile=shader=>{
   shader.uniforms.time=time;
   shader.vertexShader='uniform float time;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     #ifdef USE_INSTANCING
     vec2 from=instanceMatrix[3].xz;
     float up=max(0.,position.y),gust=.55+.45*sin(time*.37-dot(from,vec2(.031,.022)));
     vec2 lean=vec2(.8,.6)*up*up*length(instanceMatrix[1].xyz)*gust*(.06+.09*sin(time*2.1+dot(from,vec2(.7,1.1))));
     transformed.x+=dot(lean,instanceMatrix[0].xz)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);
     transformed.z+=dot(lean,instanceMatrix[2].xz)/dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz);
     #endif`);
 };
 const matrix=new T.Matrix4(),scale=new T.Vector3(),tint=new T.Color(),straw=new T.Color(0xb7a865);
 for(const clumps of cells.values()){
   const mesh=new T.InstancedMesh(geo,mat,clumps.length);
   clumps.forEach(([x,y,z,h,a,w,r],i)=>{
     mesh.setMatrixAt(i,matrix.makeRotationY(a).scale(scale.set(w,h,w)).setPosition(x,y,z));
     mesh.setColorAt(i,tint.setHex(december?0x8f8354:0x687d43).lerp(straw,r*r*.78));
   });
   mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
   mesh.name='Priekule · dīķmalas zāle';scene.add(mesh);meshes.push(mesh);
 }
 const spray=fountain(scene,ground),reach=pick(32,54,78);
 return (x,z)=>{
   if(!calm)time.value=performance.now()/1000%6283;
   spray.visible=!december&&(x-jet.x)**2+(z-jet.z)**2<128**2;
   for(const mesh of meshes){
     const {center,radius}=mesh.boundingSphere;
     mesh.visible=(x-center.x)**2+(z-center.z)**2<(reach+radius)**2;
   }
 };
}
