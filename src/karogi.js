// Flags and banners of real cloth: folds are modelled, the light wind only moves them a little.
// Each flag keeps its rest shape in the geometry, so shadows and falling posts need nothing special.
import * as T from 'three';
import {light,medium,calm} from './device.js';

const time={value:0},pi=Math.PI;
/** Call once a frame. */
export function flutter(){if(!calm)time.value=performance.now()/1000%6283}

// Six flags in one picture, two by three.
const slots={lv:0,eu:1,red:2,ua:3};
let material;
function painted(){
 const c=document.createElement('canvas'),s=light?256:512;c.width=s*2;c.height=s;
 const g=c.getContext('2d');
 const flag=(slot,draw)=>{g.save();g.translate(slot%2*s,(slot>>1)*s/2);g.scale(s/512,s/512);g.beginPath();g.rect(0,0,512,256);g.clip();draw();
  // Hems, sewn double, and a little sun bleaching towards the free end.
  g.globalAlpha=.13;g.fillStyle='#000';g.fillRect(0,0,512,5);g.fillRect(0,251,512,5);g.fillRect(503,0,9,256);g.fillRect(0,0,12,256);
  g.globalAlpha=.16;const wash=g.createLinearGradient(150,0,512,0);wash.addColorStop(0,'#f2ece200');wash.addColorStop(1,'#f2ece2');g.fillStyle=wash;g.fillRect(0,0,512,256);
  g.restore()};
 const fill=(color,y,h)=>{g.fillStyle=color;g.fillRect(0,y,512,h)};
 flag(slots.lv,()=>{fill('#872434',0,256);fill('#efebe2',102.4,51.2)});
 flag(slots.eu,()=>{
  fill('#1c3c8f',0,256);g.fillStyle='#f2c92c';
  for(let i=0;i<12;i++){
   const a=i*pi/6,x=256+85*Math.sin(a),y=128-85*Math.cos(a);g.beginPath();
   for(let k=0;k<10;k++){const r=k%2?5.4:14,b=k*pi/5;g.lineTo(x+r*Math.sin(b),y-r*Math.cos(b))}
   g.fill();
  }
 });
 flag(slots.red,()=>{fill('#bb2839',0,256);fill('#ece8de',160,36)});
 flag(slots.ua,()=>{fill('#2a69b4',0,128);fill('#ecc62f',128,128)});
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=light?2:8;return map;
}
export function flagMaterial(){
 if(material)return material;
 material=new T.MeshLambertMaterial({map:painted(),side:T.DoubleSide});material.defines={NO_SNOW:1};
 material.customProgramCacheKey=()=>'flags';
 material.onBeforeCompile=s=>{
  s.uniforms.flagTime=time;
  // sway: metres of movement, phase, metres from the pole or the arm.
  s.vertexShader='attribute vec3 along,sway;uniform float flagTime;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
   float gust=.62+.38*sin(flagTime*.43+sway.y)+.15*sin(flagTime*1.13+sway.y*2.),run=sway.z*4.6-flagTime*3.4+sway.y;
   float billow=sway.x*gust*(sin(run)+.36*sin(run*2.17+1.3)),lean=sway.x*gust*(4.6*cos(run)+3.6*cos(run*2.17+1.3));
   vec3 rest=objectNormal;objectNormal=normalize(rest-along*lean);`)
   .replace('#include <begin_vertex>','#include <begin_vertex>\n transformed+=rest*billow;');
  // The sun shines through the thin cloth onto its other side.
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHTS > 0
    reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*max(0.,-dot(normal,directionalLights[0].direction))*.13;
   #endif`);
 };
 return material;
}
/**
 * One flag. The staff or the inner end of the arms is at the origin, the cloth runs along +x and its top edge starts at y=0.
 * `banner` hangs between two arms and has its stripes upright; otherwise it flies in a light wind, 0 slack to 1 stretched.
 */
export function flagShape({kind='lv',w=1.7,h=.85,banner=false,wind=.55,seed=1}){
 const nu=light?6:medium?9:banner?12:22,nv=light?4:medium?6:banner?16:10,slot=slots[kind],e=1e-3;
 const at=(u,v)=>{
  if(banner){
   // Tight at both arms, slack between them, more so at the free edge.
   const slack=Math.sin(pi*v),free=.35+.65*u;
   return [u*w-.035*slack*(u-.35),-(1-v)*h,
    slack*free*(.075*Math.sin(seed*2.1)+.030*Math.sin(u*7+v*3.1+seed)+.020*Math.sin(u*13.-v*5.2+seed*3.))+.010*Math.sin(u*19+seed)*(1-slack)];
  }
  // The upper edge sinks away from the staff; folds start in its corner and run down the cloth.
  const drop=1.05*(1-wind),reach=u*w*(1-.34*drop*drop*u-.10*(1-wind)),d=1-v,q=u*(1-.12*d);
  const fold=Math.sin(q*(9.5+2.5*(1-wind))-d*(1.6+1.4*drop)+seed*1.7),second=Math.sin(q*17.-d*4.1+seed*2.9);
  const deep=(.045+.075*(1-wind))*w/1.7*Math.pow(u,.75);
  return [reach+.05*deep*second,-d*h*(1-.03*u)-w*drop*(.30*u+.42*u*u)-.02*Math.sin(d*pi)*u,deep*(fold+.35*second)];
 };
 const p=[],n=[],a=[],uv=[],sway=[],index=[],A=new T.Vector3(),B=new T.Vector3(),O=new T.Vector3();
 for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
  const u=i/nu,v=j/nv,U=u>.5?-e:e,V=v>.5?-e:e,o=at(u,v);
  A.fromArray(at(u+U,v)).sub(O.fromArray(o)).multiplyScalar(Math.sign(U)).normalize();
  B.fromArray(at(u,v+V)).sub(O).multiplyScalar(Math.sign(V));
  p.push(...o);a.push(A.x,A.y,A.z);B.cross(A).negate().normalize();n.push(B.x,B.y,B.z);
  const [fu,fv]=banner?[1-v,1-u]:[u,v];
  uv.push((slot%2+.004+.992*fu)/2,1-((slot>>1)+.008+.984*(1-fv))/2);
  sway.push(banner?.020*Math.sin(pi*v)*(.3+.7*u):.034*w/1.7*u,seed*2.3,u*w+(banner?v*.6:-(1-v)*.35));
 }
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const q=i*(nv+1)+j,r=q+nv+1;index.push(q,r,q+1,q+1,r,r+1)}
 const g=new T.BufferGeometry();
 for(const [name,list,size] of [['position',p,3],['normal',n,3],['along',a,3],['uv',uv,2],['sway',sway,3]])g.setAttribute(name,new T.Float32BufferAttribute(list,size));
 g.setIndex(index);return g;
}
export function flagMesh(options){
 const m=new T.Mesh(flagShape(options),flagMaterial());m.castShadow=m.receiveShadow=true;m.geometry.computeBoundingSphere();m.geometry.boundingSphere.radius+=.3;
 return m;
}
/** Several flags in the town grid drawn at once. Each can fall with its post: `spans` are what the post moves. */
export function flagRow(){
 const parts=[],hung=[];
 return {
  add({x,y,z,yaw,...options}){
   const g=flagShape({seed:parts.length+1,...options}).toNonIndexed().rotateY(yaw).translate(x,y,z),q=g.attributes.along;
   const c=Math.cos(yaw),s=Math.sin(yaw);
   for(let i=0;i<q.count;i++)q.setXYZ(i,q.getX(i)*c+q.getZ(i)*s,q.getY(i),q.getZ(i)*c-q.getX(i)*s);
   const one={start:parts.reduce((sum,p)=>sum+p.attributes.position.count,0),count:g.attributes.position.count,spans:()=>hung.map(({attr,normal})=>({attr,start:one.start*3,count:one.count*3,normal}))};
   parts.push(g);return one;
  },
  finish(scene){
   if(!parts.length)return;
   const g=new T.BufferGeometry();
   for(const name of Object.keys(parts[0].attributes)){
    const size=parts[0].attributes[name].itemSize,attr=new T.Float32BufferAttribute(parts.flatMap(p=>[...p.attributes[name].array]),size);
    if(size===3&&name!=='sway'){attr.setUsage(T.DynamicDrawUsage);hung.push({attr,normal:name!=='position'})}
    g.setAttribute(name,attr);
   }
   for(const p of parts)p.dispose();
   g.computeBoundingSphere();g.boundingSphere.radius+=15;
   const m=new T.Mesh(g,flagMaterial());m.name='karogi';m.castShadow=m.receiveShadow=true;scene.add(m);
  }
 };
}
