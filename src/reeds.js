import * as T from 'three';
import {town,inside,aabb,overlaps} from './town.js';
import {roadHeight,clamp} from './height.js';
import {winter,december} from './season.js';
import {pick} from './device.js';
import {hollow,waterAt} from './water-bed.js';
import {gusts,windUniforms,blow} from './wind.js';
import {seldom} from './seldom.js';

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

// One clump in local metres, one high. The outer blades arch over and hang at the end, the straight
// shoots stand in the middle. `cobs` puts the brown heads of cattail on a few bare stems instead.
function tuft(cobs=false){
 const xyz=[],rgb=[],index=[],parts=pick(2,3,3,5),n=cobs?pick(3,4,5,6):pick(6,10,15,24);
 for(let i=0;i<n;i++){
   const a=i*2.4+.3*Math.sin(i*5.1),c=Math.cos(a),s=Math.sin(a),j=(i*.618)%1,old=!cobs&&i%4===1;
   const h=cobs?1.02-.34*j:1.04-.52*j,lean=cobs?.03+.05*j:.03+.36*j*j,w=cobs?.0035:.0062+.004*((i*.37)%1),root=.02+.10*((i*.71)%1),k=xyz.length/3;
   function vertex(d,y,r,t,dry=0){
     xyz.push(c*d-s*r,y,s*d+c*r);
     rgb.push(t*(1+.75*dry),t*(1+.26*dry),t*(.90+.12*dry));
   }
   for(let q=0;q<=parts;q++){
     const t=q/parts,d=root+lean*Math.pow(t,1.9),y=-.14+(h+.14)*(t-.16*lean*Math.pow(t,3.4)),shade=.20+.92*Math.pow(t,.7);
     if(q<parts||cobs)for(const side of [-1,1])vertex(d,y,w*side*(1-.45*t),shade,old?.75:Math.max(0,t-.82)*2);
     else vertex(d,y,0,shade*1.05,old?.9:.45);
     if(q){const m=k+q*2-2;index.push(m,m+1,m+2);if(q<parts||cobs)index.push(m+1,m+3,m+2)}
   }
   if(!cobs)continue;
   // The cob: a velvet cylinder below the end of the stem.
   const m=xyz.length/3,x=root+lean,sides=6;
   for(const [y,r,t] of [[h-.02,.001,.5],[h-.035,.0135,.62],[h-.17,.0135,.42],[h-.18,.002,.3]])for(let q=0;q<sides;q++){
     const b=q*Math.PI*2/sides;xyz.push(c*x+Math.cos(b)*r,y,s*x+Math.sin(b)*r);rgb.push(t*1.05,t*.52,t*.36);
   }
   for(let ring=0;ring<3;ring++)for(let q=0;q<sides;q++){const u=m+ring*sides+q,v=m+ring*sides+(q+1)%sides;index.push(u,u+sides,v,v,u+sides,v+sides)}
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 // Lit like the lawn behind them, not each blade for itself.
 g.setAttribute('normal',new T.Float32BufferAttribute(xyz.map((v,i)=>i%3===1?1:v*1.6),3));
 g.setIndex(index);g.normalizeNormals();
 return g;
}

// Include footpaths, which are too narrow for the driving surface lookup.
function clearance(x,z,paths){
 let gap=12;
 for(let n=0;n<paths.length;n++){
   const {p,w,box}=paths[n],pad=gap+w*.5;
   if(!overlaps(box,x-pad,z-pad,x+pad,z+pad))continue;
   for(let i=1;i<p.length;i++){
     const u=p[i-1][0],v=p[i-1][1],dx=p[i][0]-u,dz=p[i][1]-v;
     const t=clamp(((x-u)*dx+(z-v)*dz)/Math.max(.001,dx*dx+dz*dz),0,1);
     gap=Math.min(gap,Math.sqrt((x-u-dx*t)**2+(z-v-dz*t)**2)-w*.5);
   }
 }
 return gap;
}

export function reeds(scene){
 if(winter)return ()=>{};
 const ground=roadHeight(),cells=new Map(),meshes=[];
 const water=town.zones.filter(([kind])=>kind==='water').map(([,p])=>({p,box:aabb(p)}));
 for(const {p,box} of water){
   const aizputes=inside(jet.x,jet.z,p);
   const [x,z,X,Z]=box,paths=town.roads.filter(r=>overlaps(r.box,x-18,z-18,X+18,Z+18));
   // A shared edge between water polygons is not a bank.
   const nearby=water.filter(o=>overlaps(o.box,x-2,z-2,X+2,Z+2));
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
       const height=thick?.85+.50*rand():.34+.42*rand();
       for(let d=.08;d<span;d+=thick?.06+.08*rand():.10+.16*rand()){
         const off=side*(.04+rand()*rand()*(thick?1.5:1.0));
         const x=Math.fround(a+dx*(next+d)-dz*off),z=Math.fround(b+dz*(next+d)+dx*off);
         if(z<town.bounds[1]+1||nearby.some(o=>overlaps(o.box,x,z,x,z)&&inside(x,z,o.p)))continue;
         const gap=clearance(x,z,paths);
         if(gap<.65)continue;
         const h=Math.min(height,gap<12?.39:1)*(.45+.55*Math.sin(Math.PI*d/span))*(.62+.38*rand());
         const key=Math.floor(x/96)*1000+Math.floor(z/96);
         if(!cells.has(key))cells.set(key,[]);
         cells.get(key).push([x,ground(x,z),z,h,rand()*6.28,.60+.45*rand(),rand()]);
       }
       next+=span+(thick?1+rand()*4:4.8+rand()*16);
     }
     next-=len;
   }
 }
 const geo=tuft(),heads=tuft(true),mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 // They bend to the same gusts as the trees and the grass.
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,windUniforms);
   shader.vertexShader='uniform float time;\n'+gusts+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     #ifdef USE_INSTANCING
     vec2 from=instanceMatrix[3].xz;
     float up=max(0.,position.y),gust=.2+1.1*gusts(from,time);
     vec2 lean=vec2(.8,.6)*up*up*length(instanceMatrix[1].xyz)*gust*(.06+.09*sin(time*2.1+dot(from,vec2(.7,1.1))));
     transformed.x+=dot(lean,instanceMatrix[0].xz)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);
     transformed.z+=dot(lean,instanceMatrix[2].xz)/dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz);
     #endif`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
 };
 mat.defines={NO_SNOW:1};
 const matrix=new T.Matrix4(),scale=new T.Vector3(),tint=new T.Color(),straw=new T.Color(0xa99c66);
 for(const clumps of cells.values()){
   // Cattail stands in the tall stretches, a few cobs together.
   const cattail=clumps.filter(({0:x,2:z,3:h,6:r})=>h>.62&&r<.5&&Math.sin(x*.9)+Math.sin(z*.7)>.1);
   for(const [shape,list] of [[geo,clumps],[heads,cattail]]){
     if(!list.length)continue;
     const mesh=new T.InstancedMesh(shape,mat,list.length);
     list.forEach(({0:x,1:y,2:z,3:h,4:a,5:w,6:r},i)=>{
       if(shape===heads){h=h*1.12+.08;w=1;a+=1.1}else w*=.55+.5*h;
       mesh.setMatrixAt(i,matrix.makeRotationY(a).scale(scale.set(w,h,w)).setPosition(x,y,z));
       mesh.setColorAt(i,shape===heads?tint.setHex(0x8f8f62):tint.setHex(0x66743f).lerp(straw,december?.72+.28*r:r*r*.42).multiplyScalar(.86+.28*(r*9.7%1)));
     });
     mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
     mesh.name='Priekule · dīķmalas zāle';scene.add(mesh);meshes.push(mesh);
   }
 }
 const spray=fountain(scene,ground),reach=pick(32,54,78);
 const near=seldom((x,z)=>{
   spray.visible=!december&&(x-jet.x)**2+(z-jet.z)**2<128**2;
   for(const mesh of meshes){
     const {center,radius}=mesh.boundingSphere;
     mesh.visible=(x-center.x)**2+(z-center.z)**2<(reach+radius)**2;
   }
 });
 return (x,z)=>{blow();near(x,z)};
}
