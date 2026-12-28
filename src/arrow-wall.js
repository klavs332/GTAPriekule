// The wall on the outside of a bend in a race: see-through and orange, its arrows run the way one has to drive.
// Only light, a curtain that fades upwards. Where it stands is in guide.js.
import * as T from 'three';
import {calm} from './device.js';

const TALL=2,STEP=1.1,POOL=1.8; // metres: the height, from one arrow to the next, the light on the ground to either side
const THIN=.05;

/**
 * One mesh of many walls. A run is {points:[[x,z],...],span}: the arrows go along the points, and `span` is
 * [from,to,level] of the bend in metres of the course: outside of it the wall is not shown.
 */
export function wallShape(runs,height){
 const pos=[],wall=[],spans=[],index=[];
 for(const {points,span} of runs){
  const n=points.length,marks=[0];for(let i=1;i<n;i++)marks.push(marks[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  const total=marks[n-1];if(n<2||total<.4)continue;
  const at=i=>points[Math.max(0,Math.min(n-1,i))];
  // The pattern fits a whole number of times, so that no arrow is cut.
  const fit=Math.max(1,Math.round(total/STEP))*STEP/total;
  const side=points.map(([x,z],i)=>{const [a,b]=at(i-1),[c,d]=at(i+1),l=Math.hypot(c-a,d-b)||1;return [-(d-b)/l,(c-a)/l]}); // to the right
  const spot=(i,off,up)=>{const x=points[i][0]+side[i][0]*off,z=points[i][1]+side[i][1]*off;return [x,height(x,z)+up,z]};
  for(let i=1;i<n;i++)for(const s of [1,-1]){
   const ends=[i-1,i].map(k=>Math.min(marks[k],total-marks[k]));
   // Both sides turn their back to each other, so one never sees the arrows of both.
   for(const flat of [0,1]){
    const k=pos.length/3;
    for(const [e,p] of [[0,i-1],[1,i]])for(const v of [0,1]){
     pos.push(...flat?spot(p,s*(THIN+v*POOL),.045):spot(p,s*THIN,.02+v*TALL));
     wall.push(marks[p]*fit,flat?v:v*TALL,flat,ends[e]);spans.push(...span);
    }
    if((s>0)===!!flat)index.push(k,k+1,k+3,k,k+3,k+2);else index.push(k,k+3,k+1,k,k+2,k+3);
   }
  }
 }
 const g=new T.BufferGeometry(),set=(name,list,size)=>g.setAttribute(name,new T.Float32BufferAttribute(list.length?list:new Array(size).fill(0),size));
 set('position',pos,3);set('wall',wall,4);set('span',spans,3);g.setIndex(index);return g;
}

const time={value:0};
/** `view` holds the metres of the course the car is at. */
export function wallMaterial(view){
 const m=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8});
 m.defines={GLOW:1};m.customProgramCacheKey=()=>'arrow-wall';
 m.onBeforeCompile=s=>{
  s.uniforms.view=view;s.uniforms.now=time;
  s.vertexShader='attribute vec4 wall;attribute vec3 span;varying vec4 at;varying vec3 part,spot;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n at=wall;part=span;spot=position;');
  s.fragmentShader=`uniform vec2 view;uniform float now;varying vec4 at;varying vec3 part,spot;
const vec3 HOT=vec3(1.,.16,.022),DEEP=vec3(.86,.075,.003),PALE=vec3(1.,.36,.10);
float line(float d,float w){float f=fwidth(d)+.004;return (1.-smoothstep(w-f*.5,w+f*.5,abs(d)))*min(1.,w*2./f);}
`+s.fragmentShader.replace('#include <map_fragment>',`
   float u=at.x,v=at.y,edge=at.w,y=v/${TALL.toFixed(1)},lean=abs(y-.5)*2.,run=now*(part.z>2.5?4.2:2.6);
   float mark=0.,halo=0.,rim=0.,glow=0.,body=0.,far=smoothstep(.25,.8,fwidth(u));vec3 tint=HOT;
   if(at.z<.5){
   float d=abs(fract((u+lean*.55-run)/${STEP})-.5)*${STEP},soft=fwidth(u)+.008,rise=pow(1.-y,1.25);
   mark=(1.-smoothstep(.11-soft,.11+soft,d))*(.6+.4*rise);halo=exp(-d*8.)*rise;
   mark=mix(mark,.22*rise,far);
   rim=line(v-.03,.035);glow=exp(-v*5.);
   float scan=mix(.5+.5*sin(v*95.-now*5.),.5,smoothstep(.01,.035,fwidth(v)));
   body=(.12+.58*rise)*(.72+.5*scan)*(1.-smoothstep(.8,1.,y));tint=mix(DEEP,HOT,.25+.3*y);
   mark*=1.-smoothstep(.78,.98,y);halo*=1.-smoothstep(.7,.95,y);
   }
   // What the wall throws on the road.
   float pool=at.z>.5?(1.-v)*(1.-v):0.,dark=nightState[0].x;
   float light=clamp(max(mark,rim),0.,1.),shine=clamp(halo*.38+glow*.45,0.,.7);
   vec3 paint=mix(mix(tint,HOT,shine),PALE,light*.55);paint=mix(paint,HOT*1.05,light*.45);
   float a=max(max(body,shine),light*.94);
   if(at.z>.5){paint=HOT;a=pool*mix(.26,.40,dark);}
   float away=distance(cameraPosition,spot);
   a*=1.-smoothstep(170.,200.,part.x-view.x);a*=1.-smoothstep(part.y,part.y+4.,view.x);
   // Gone where the camera is about to pass through it.
   a*=smoothstep(.5,2.2,away)*(1.-.55*smoothstep(90.,260.,away));
   if(a<.004)discard;
   diffuseColor.rgb*=paint*mix(1.,.86,dark);diffuseColor.a=a;`);
 };
 return m;
}
/** The mesh for a shape of wallShape(). */
export function arrowWall(geometry,material,name){
 const mesh=new T.Mesh(geometry,material);mesh.name=name;mesh.renderOrder=2;
 mesh.onBeforeRender=()=>{time.value=calm?0:performance.now()/1000%3600};
 return mesh;
}
