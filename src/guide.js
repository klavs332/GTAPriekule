// The way of a race painted on the road ahead: a soft band with arrows along the
// line the opponents drive. It lies on the triangles of the ground, a few centimetres up.
import * as T from 'three';
import {roadHeight} from './height.js';
import {racingLine} from './rivals.js';
const STEP=2,HALF=.75,ACROSS=3;
/** Metres of road that carry arrows: a little more at speed. */
export const reach=speed=>115+Math.min(45,Math.abs(speed))*1.9;

// Points a metre apart on a smooth curve through `list`, the first at `from` metres.
function smooth(list,from=0){
 const out=[],at=i=>list[Math.max(0,Math.min(list.length-1,i))];let far=from,last=null;
 for(let i=0;i<list.length-1;i++){
  const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2),n=Math.max(1,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])));
  for(let k=0;k<n||k===n&&i===list.length-2;k++){
   const t=k/n,p=[0,1].map(j=>b[j]+.5*t*(c[j]-a[j]+t*(2*a[j]-5*b[j]+4*c[j]-d[j]+t*(3*(b[j]-c[j])+d[j]-a[j]))));
   if(last)far+=Math.hypot(p[0]-last[0],p[1]-last[1]);
   out.push([...p,far]);last=p;
  }
 }
 return out;
}
const paths=new WeakMap();
/** The path of a race from the grid to the finish line, [x,z,metres]. Its metres are those of `race.left`. */
export function racePath(route){
 if(!paths.has(route)){
  const {x,z}=racingLine(route),list=[];
  for(let i=0;i<=route.last;i++)list.push([x[i],z[i]]);
  // The tight line is a little shorter than the road, so count in metres of the road.
  const path=smooth(list),marks=[0];
  for(let i=1;i<list.length;i++)marks.push(marks[i-1]+Math.max(1,Math.round(Math.hypot(list[i][0]-list[i-1][0],list[i][1]-list[i-1][1]))));
  for(let i=1;i<marks.length;i++)for(let k=marks[i-1];k<=marks[i];k++)path[k][2]=(i-1+(k-marks[i-1])/(marks[i]-marks[i-1])-route.first)*STEP;
  paths.set(route,path);
 }
 return paths.get(route);
}
/** Where the car is on the path, in metres, looking only between `from` and `to`. */
export function progress(path,x,z,from,to){
 let best=Infinity,at=from;
 for(const [u,v,m] of path){
  if(m<from)continue;if(m>to)break;
  const d=(u-x)**2+(v-z)**2;if(d<best){best=d;at=m}
 }
 return at;
}
/** The arrows of a running race(), or null when there is none and after the finish. */
export function raceCourse(race){
 if(!race||race.state==='done')return null;
 const at=race.route.length-race.left;return {path:racePath(race.route),from:at-24,to:at+12};
}
/** The arrows of the time trial: along the track, the car between two checkpoints. */
export function trialCourse(track,points,next){
 if(!paths.has(track)){
  // The checkpoints are corners of the track itself, and it passes them in order.
  const path=smooth(track),marks=[];let k=0;
  for(const [x,z] of points){while(k<path.length-1&&Math.hypot(path[k][0]-x,path[k][1]-z)>.01)k++;marks.push(path[k][2]);if(marks.length<points.length)k++}
  paths.set(track,{path,marks});
 }
 const {path,marks}=paths.get(track);
 return {path,from:marks[next-1]-6,to:marks[next]+6};
}
/** Three points across the road at every metre, for the mesh and for the tests. */
export function ribbon(path){
 const height=roadHeight(),pos=new Float32Array(path.length*ACROSS*3),along=new Float32Array(path.length*ACROSS*2),index=[];
 for(const [i,[x,z,m]] of path.entries()){
  const [ax,az]=path[Math.max(0,i-1)],[bx,bz]=path[Math.min(path.length-1,i+1)],n=Math.hypot(bx-ax,bz-az)||1,dx=(bx-ax)/n,dz=(bz-az)/n;
  for(let j=0;j<ACROSS;j++){
   const side=j-1,u=x-dz*side*HALF,v=z+dx*side*HALF,k=i*ACROSS+j;
   pos.set([u,height(u,v)+.05,v],k*3);along.set([m,side],k*2);
   if(i&&j)index.push(k-ACROSS-1,k-1,k,k-ACROSS-1,k,k-ACROSS);
  }
 }
 return {pos,along,index};
}

export function guide(scene){
 const view={value:new T.Vector2(0,100)};
 const material=new T.MeshBasicMaterial({color:0x16e06a,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-12});
 material.defines={GLOW:1};material.customProgramCacheKey=()=>'guide';
 material.onBeforeCompile=s=>{
  s.uniforms.view=view;
  s.vertexShader='attribute vec2 along;varying vec2 way;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n way=along;');
  s.fragmentShader='uniform vec2 view;varying vec2 way;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   float side=abs(way.y),ahead=way.x-view.x;
   // Arrows every five metres. Far away they melt into the band instead of flickering.
   float p=way.x+side*1.1,blur=fwidth(p),phase=abs(fract(p/5.)-.5)*5.;
   float arrow=mix(1.-smoothstep(.62-blur*.5,.62+blur*.5,phase),.62,smoothstep(1.2,3.5,blur));
   float rim=1.-smoothstep(1.-max(.06,fwidth(way.y)*1.5),1.,side);
   float shown=smoothstep(2.5,8.,ahead)*(1.-smoothstep(view.y*.7,view.y,ahead));
   diffuseColor.rgb*=mix(.62,1.,arrow)*mix(1.,.86,nightState[0].x);
   diffuseColor.a=rim*shown*mix(.32,.90,arrow);`);
 };
 const mesh=new T.Mesh(new T.BufferGeometry(),material);
 mesh.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));mesh.geometry.setAttribute('along',new T.BufferAttribute(new Float32Array(6),2));
 mesh.frustumCulled=false;mesh.renderOrder=1;mesh.visible=false;mesh.name='guide';scene.add(mesh);
 let shown=null,drawn=false;
 /** `course`: {path,from,to}, the car is somewhere between those metres. Null hides the arrows. */
 return {update(course,car){
  // The very first frame, still behind the loading screen, draws an empty triangle: the
  // shader is then ready and the start of a race does not freeze.
  mesh.visible=!!course||!drawn;drawn=true;if(!course)return;
  const {path}=course;
  if(path!==shown){
   shown=path;mesh.geometry.dispose();
   const {pos,along,index}=ribbon(path),geo=mesh.geometry=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('along',new T.BufferAttribute(along,2));geo.setIndex(index);
  }
  const at=progress(path,car.x,car.z,course.from,course.to),far=reach(car.speed);
  view.value.set(at,far);
  // Only the visible stretch goes to the graphics card.
  let a=0,b=path.length-1;while(a<b&&path[a][2]<at)a++;while(b>a&&path[b][2]>at+far)b--;
  const row=(ACROSS-1)*6;mesh.geometry.setDrawRange(a*row,(b-a)*row);
 },hide(){mesh.visible=false}};
}
