import * as T from 'three';
import {H} from './height.js';
import {light,pick} from './device.js';
// Diesel smoke of every car near the camera in one point cloud. Where a car's
// tailpipe ends: sideways, height, back from the middle.
const pipes={bmw:[-.43,.25,2.34],golf:[-.444,.221,1.826],bora:[-.35,.19,2.2],golf3:[-.42,.205,1.96],golf3t:[-.42,.205,1.97],e91:[-.48,.25,2.34],s4:[-.415,.279,2.27],passat:[-.46,.21,2.36],tt:[-.32,.285,1.95],e39:[-.465,.262,2.45],e46t:[-.43,.25,2.30],xc60:[-.55,.27,2.42],t5:[-.55,.30,3.05]};
const NEAR=140;
export function exhaust(scene){
 const limit=pick(110,180,300),live=[],owed=new Map();
 const pos=new Float32Array(limit*3),data=new Float32Array(limit*3),geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('puff',new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage));
 const cloud=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale:{value:600},night:{value:0}},
  vertexShader:'attribute vec3 puff;uniform float scale;varying vec2 v;void main(){v=puff.yz;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(260.,puff.x*scale/-p.z);}',
  // Lumpy edges, turned differently for every puff, so it does not look like a row of discs.
  fragmentShader:`uniform float night;varying vec2 v;
  void main(){
   vec2 p=(gl_PointCoord-.5)*2.;float d=length(p),a=atan(p.y,p.x)+v.y*6.3;
   d+=.11*sin(a*3.)+.07*sin(a*5.+v.y*9.)+.05*sin(p.x*9.+v.y*20.)*cos(p.y*8.);
   float body=smoothstep(1.,.12,d);if(body*v.x<.004)discard;
   gl_FragColor=vec4(mix(vec3(.055,.052,.05)+.05*(1.-body),vec3(.014),night),v.x*body);
  }`}));
 cloud.frustumCulled=false;cloud.renderOrder=4;cloud.visible=false;scene.add(cloud);
 /** `cars`: [{id,kind,x,z,dir,speed,soot}], soot from tuning.js. */
 return (dt,cars,camera,height,night=0)=>{
  for(const c of cars){
   const at=pipes[c.kind];if(!at||!(c.soot>.02)||Math.hypot(c.x-camera.position.x,c.z-camera.position.z)>NEAR){owed.delete(c.id);continue}
   let due=Math.min(6,(owed.get(c.id)||0)+dt*(14+70*c.soot)*(light?.45:1));
   const f=Math.sin(c.dir),g=-Math.cos(c.dir),back=at[2],n=Math.floor(due);
   for(let i=0;i<n;i++){
    due--;if(live.length>=limit)live.shift();
    // Spread over the distance driven since the last frame, or fast cars leave gaps.
    const late=Math.random()*dt*c.speed,x=c.x-f*(back+late)-g*at[0],z=c.z-g*(back+late)+f*at[0],out=1.4+Math.random()*1.3+c.soot*2.2;
    live.push({x,z,y:H(x,z)+at[1],vx:f*(c.speed*.30-out)+(Math.random()-.5)*.8,vz:g*(c.speed*.30-out)+(Math.random()-.5)*.8,vy:.25+Math.random()*.55,
     age:0,life:.7+Math.random()*.8+c.soot*1.3,size:.16+Math.random()*.14,grow:1.1+c.soot*2.4,dark:Math.min(.8,.16+c.soot*.95),turn:Math.random()});
   }
   owed.set(c.id,due);
  }
  let n=0;
  for(const p of live){
   p.age+=dt;if(p.age>p.life)continue;
   const k=Math.exp(-dt*2.1);p.vx=p.vx*k+dt*.35;p.vz=p.vz*k+dt*.12;p.vy+=dt*.18;
   p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
   const q=p.age/p.life;
   pos[n*3]=p.x;pos[n*3+1]=p.y;pos[n*3+2]=p.z;
   data[n*3]=p.size+p.grow*q**.75;data[n*3+1]=p.dark*(1-q)**1.5*Math.min(1,p.age*18);data[n*3+2]=p.turn;live[n++]=p;
  }
  live.length=n;geo.setDrawRange(0,n);cloud.visible=n>0;
  cloud.material.uniforms.scale.value=height*1.1;cloud.material.uniforms.night.value=night;
  if(n)geo.attributes.position.needsUpdate=geo.attributes.puff.needsUpdate=true;
 };
}
