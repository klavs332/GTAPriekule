// The overhead wires. On computers every one is a thin ribbon that always faces the eye: as thick as a
// real cable near by, and far away never thinner than a pixel but fainter instead, so that it does not
// crumble into dots. Phones draw plain lines.
import * as T from 'three';
import {level} from './device.js';
import {winter} from './season.js';

const ribbon=level==='full',STEPS=ribbon?12:8,CORNERS=[[0,-1],[1,-1],[1,1],[0,-1],[1,1],[0,1]];
export const wireList=()=>({p:[],way:[],shade:[]});
/** Hangs a wire from a to b ([x,y,z]) with `sag` metres in the middle. Returns its place in the list, for `cutWire`. */
export function hangWire(list,a,b,sag,{radius=.007,tone=1}={}){
 const start=list.p.length,at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*sag*t*(1-t),a[2]+(b[2]-a[2])*t];
 for(let k=0;k<STEPS;k++){
  const p=at(k/STEPS),q=at((k+1)/STEPS);
  if(!ribbon){list.p.push(...p,...q);continue}
  // Neighbouring pieces share the direction of the curve at their joint.
  const slope=t=>[b[0]-a[0],b[1]-a[1]-4*sag*(1-2*t),b[2]-a[2]],ends=[slope(k/STEPS),slope((k+1)/STEPS)];
  for(const [e,s] of CORNERS){list.p.push(...e?q:p);list.way.push(...ends[e],s*radius);list.shade.push(tone)}
 }
 return {start,count:list.p.length-start};
}
const view={value:1080};
let shared;
function material(){
 if(shared)return shared;
 const color=winter?0x59636b:0x2c3133;
 if(!ribbon)return shared=new T.LineBasicMaterial({color});
 shared=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
 shared.customProgramCacheKey=()=>'wires';
 shared.onBeforeCompile=s=>{
  s.uniforms.viewHeight=view;
  s.vertexShader='attribute vec4 way;attribute float shade;uniform float viewHeight;varying float vThin,vShade;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec3 along=mat3(modelViewMatrix)*way.xyz,across=cross(along,mvPosition.xyz);
   float pixel=-mvPosition.z*2./(projectionMatrix[1][1]*viewHeight),wide=max(abs(way.w),.62*pixel);
   vThin=clamp(abs(way.w)/wide,.30,1.);vShade=shade;
   mvPosition.xyz+=across*(sign(way.w)*wide/max(1e-6,length(across)));
   gl_Position=projectionMatrix*mvPosition;`);
  s.fragmentShader='varying float vThin,vShade;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   diffuseColor=vec4(mix(${winter?'vec3(.055,.062,.072),vec3(.20,.22,.24)':'vec3(.016,.018,.019),vec3(.17,.18,.185)'},vShade),vThin);`);
 };
 return shared;
}
/** The mesh of a list. `rest` holds the wires as they were hung. */
export function wireMesh(list,name='Priekule · vadi'){
 const g=new T.BufferGeometry(),rest=new Float32Array(list.p),attr=new T.BufferAttribute(rest.slice(),3);
 g.setAttribute('position',attr);
 if(ribbon){g.setAttribute('way',new T.Float32BufferAttribute(list.way,4));g.setAttribute('shade',new T.Float32BufferAttribute(list.shade,1))}
 g.computeBoundingSphere();
 const mesh=new (ribbon?T.Mesh:T.LineSegments)(g,material());mesh.name=name;mesh.matrixAutoUpdate=false;
 if(ribbon){mesh.renderOrder=2;mesh.onBeforeRender=(r)=>{const t=r.getRenderTarget();view.value=t?t.height:r.domElement.height}}
 return {mesh,attr,rest};
}
/** Lets a wire fall out of sight, or puts it back. */
export function cutWire({attr,rest},{start,count},gone){
 for(let i=0;i<count;i++)attr.array[start+i]=rest[gone?start+i%3:start+i];
 attr.addUpdateRange(start,count);attr.needsUpdate=true;
}
