import * as T from 'three';
import {H} from './height.js';
import {part} from './device.js';
const {pick}=part('dumi');
// Flames from the exhaust of a petrol car, see backfire.js. Each one is a small volume of burning gas that the shader
// walks through, so it has depth from every side, also from straight behind, where the player sees it.
// Rims of the tailpipes as measured on the models: sideways, height, back from the middle, then half the width and height
// of the opening, and, where it does not point back, how far it is turned to the side in radians. Under some bumpers the pipe ends out of sight: `lip` is how far the bumper reaches behind the rim, and
// how high its lower edge is above the middle of the pipe.
const round=.033,pipes={
 fabia:[[-.37,.187,1.926,.022,.022]],zigulis:[[.30,.265,2.20,.018,.018]],twingo:[[.36,.205,1.63,.016,.016]],
 gc8:[[-.296,.307,2.23,.05,.05]],gsx:[[-.49,.225,2.025,.05,.05]],c5:[[-.16,.22,2.32,.046,.046],[.16,.22,2.32,.046,.046]],civic:[[.46,.217,2.006,.047,.047]],
 a4:[[-.49,.263,2.215,.033,.033],[.49,.263,2.215,.033,.033]],s4:[[-.456,.279,2.212,round,round],[-.374,.279,2.212,round,round]],
 audi80:[[-.42,.222,2.29,.027,.027]],audi80r:[[.22,.262,2.373,.042,.042]],passat:[[-.46,.268,2.24,.027,.027]],
 superb:[[-.504,.260,2.495,.062,.017],[.504,.260,2.495,.062,.017]],tt:[[-.298,.285,1.921,.040,.040],[.298,.285,1.921,.040,.040]],
 m4:[[-.380,.317,2.478,.036,.036],[-.290,.317,2.478,.036,.036],[.290,.317,2.478,.036,.036],[.380,.317,2.478,.036,.036]],
 m5e60:[[-.56,.291,2.45,.036,.036],[-.45,.285,2.45,.036,.036],[.45,.285,2.45,.036,.036],[.56,.291,2.45,.036,.036]],
 g63:[[-1.034,.40,.669,.045,.045,-1.4],[-1.034,.40,.801,.045,.045,-1.4],[1.034,.40,.669,.045,.045,1.4],[1.034,.40,.801,.045,.045,1.4]],
 e36ti:[[-.40,.288,2.055,.026,.026]],e36:[[-.40,.288,2.29,.026,.026],[-.335,.288,2.29,.026,.026]],e39:[[-.505,.262,2.415,.031,.031],[-.425,.262,2.415,.031,.031]],cls500:[[-.535,.355,2.51,.053,.027],[-.408,.355,2.51,.053,.027],[.408,.355,2.51,.053,.027],[.535,.355,2.51,.053,.027]]};
const lips={audi80:[.05,.03],passat:[.03,.03]};
const NEAR=160,MOST=10,INSIDE=.07,WIDE=.27; // INSIDE: it already burns that deep in the pipe
const STEPS=pick(12,18,26,38),SPARKS=pick(24,50,90,140),DOTS=MOST+SPARKS*3;

const vertexShader=`
attribute vec4 size,burn;attribute vec3 nozzle;varying vec3 at;
flat varying vec3 eye;flat varying vec4 vSize,vBurn;flat varying vec3 vNozzle;
void main(){
 vSize=size;vBurn=burn;vNozzle=nozzle;
 // The box reaches from inside the pipe to the tip. Its matrix only turns and moves it.
 at=vec3(position.xy*2.*size.y,mix(-${INSIDE},size.x,position.z+.5));
 eye=transpose(mat3(instanceMatrix))*(cameraPosition-instanceMatrix[3].xyz);
 gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(at,1.);
}`;
const fragmentShader=`
uniform float night;varying vec3 at;flat varying vec3 eye;
flat varying vec4 vSize,vBurn;flat varying vec3 vNozzle; // length, half width, height of the lip, its reach | age 0..1, seconds, seed, strength | pipe opening, bend
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
void main(){
 vec3 ray=normalize(at-eye),low=vec3(-vSize.y,-vSize.y,-${INSIDE}),high=vec3(vSize.y,vSize.y,vSize.x);
 vec3 a=(low-eye)/ray,b=(high-eye)/ray,near3=min(a,b),far3=max(a,b);
 float from=max(0.,max(near3.x,max(near3.y,near3.z))),to=min(far3.x,min(far3.y,far3.z));if(to<=from)discard;
 float q=vBurn.x,time=vBurn.y,seed=vBurn.z,power=vBurn.w,len=vSize.x;
 float reach=min(1.,.38+q*4.2),loose=smoothstep(.55,1.,q)*.20,leap=(to-from)/float(${STEPS});
 // Every pixel starts a little elsewhere, or the steps would show as slices.
 float t=from+leap*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+time*7.));
 vec3 light=vec3(0.);float seen=1.;
 for(int i=0;i<${STEPS};i++,t+=leap){
  vec3 p=eye+ray*t;
  if(p.z<vSize.w&&p.y>vSize.z)continue; // behind the bumper
  float s=max(0.,p.z)/len,u=s/reach;if(u>1.1)continue;
  // Hot gas rises, and no two bangs leave quite straight.
  p.xy-=vec2(vNozzle.z*.16*s*s,.10*s*s*len);
  // A tight jet the shape of the opening, then a ball that rolls up, then tongues that thin out.
  float open=smoothstep(0.,.42,s),wide=(.030+.078*power)*(1.-.60*smoothstep(.45,1.05,u))*(1.+.30*q);
  float r=length(p.xy/mix(vNozzle.xy,vec2(wide),open));
  if(r>1.75)continue;
  vec3 flow=vec3(p.xy*21.,p.z*7.5-time*58.)+seed;
  float big=noise(flow),fine=noise(flow*2.7+vec3(0.,time*9.,-time*40.));
  float torn=(big*.60+fine*.40-.52)*(.25+1.75*smoothstep(.03,.5,s));
  float body=1.-r+torn*1.15-1.5*smoothstep(.72,1.08,u)-2.2*(1.-smoothstep(loose-.12,loose+.10,s+torn*.12))*step(.001,loose);
  if(body<=0.)continue;
  float thick=smoothstep(0.,.34,body)*(1.-q*q*.55);
  // Nearly white in the core near the pipe, then yellow, orange and at last a sooty dark red.
  float heat=clamp(body*.80+.40-.50*u-.42*q+torn*.70,0.,1.);
  vec3 c=mix(vec3(.55,.035,.004),vec3(1.5,.27,.018),smoothstep(.05,.38,heat));
  c=mix(c,vec3(2.3,.90,.11),smoothstep(.36,.68,heat));c=mix(c,vec3(3.3,2.35,1.05),smoothstep(.68,1.,heat));
  // Blue where fuel and air have only just met: the skin of the jet at the rim.
  float blue=(1.-smoothstep(.05,.30,s))*smoothstep(-.30,.50,r)*(1.-.5*q);
  c=mix(c,vec3(.02,.22,.95),blue*.92);
  float soot=smoothstep(.45,1.,q)*(1.-smoothstep(.10,.32,heat));
  float gone=1.-exp(-thick*leap*mix(34.,15.,open));
  light+=seen*gone*c*(1.-soot*.85)*mix(1.,.8,blue);seen*=1.-gone*mix(.72,.55,soot);
  if(seen<.03)break;
 }
 float cover=1.-seen;if(cover<.004)discard;
 // After dark the glow of post.js comes on top. As bright as by day, the flame would be one white blot.
 gl_FragColor=vec4(light/cover*mix(1.,.42,night),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 // It adds light, but also covers part of what is behind it: against a bright road light alone would be white.
 float end=1.-smoothstep(.72,1.,q);gl_FragColor=vec4(gl_FragColor.rgb*cover,cover*.85)*end;
}`;

export function flames(scene){
 const live=[],sparks=[];
 const over={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor};
 const add=(mesh,name,order)=>{mesh.name=name;mesh.frustumCulled=false;mesh.renderOrder=order;mesh.visible=false;scene.add(mesh);return mesh};
 const each=(geo,name,n)=>{const a=new T.InstancedBufferAttribute(new Float32Array(MOST*n),n).setUsage(T.DynamicDrawUsage);geo.setAttribute(name,a);return a};
 const box=new T.BoxGeometry(1,1,1),size=each(box,'size',4),burn=each(box,'burn',4),nozzle=each(box,'nozzle',3);
 const fire=add(new T.InstancedMesh(box,new T.ShaderMaterial({...over,uniforms:{night:{value:0}},vertexShader,fragmentShader}),MOST),'Priekule · izpūtēja liesmas',5);

 // The glow in the air around it and the sparks: size, colour (-1 is a glow, otherwise how hot the spark is), strength.
 const pos=new Float32Array(DOTS*3),data=new Float32Array(DOTS*3),geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('dot',new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage));geo.setDrawRange(0,0);
 const dots=add(new T.Points(geo,new T.ShaderMaterial({...over,uniforms:{scale:{value:600}},
  vertexShader:'attribute vec3 dot;uniform float scale;varying vec2 v;void main(){v=dot.yz;vec4 p=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(dot.x*scale/max(.1,-p.z),v.x<0.?1.:1.6,420.);}',
  fragmentShader:`varying vec2 v;
  void main(){
   float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
   gl_FragColor=vec4(v.x<0.?vec3(1.,.36,.07):mix(vec3(1.6,.22,.02),vec3(3.2,1.9,.7),v.x),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   gl_FragColor=vec4(gl_FragColor.rgb*(v.x<0.?pow(1.-d,2.5)*smoothstep(.64,.44,gl_PointCoord.y):smoothstep(1.,.3,d))*v.y,0.);
  }`})),'Priekule · izpūtēja dzirksteles',6);

 // Its light on the road.
 const flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),lit=each(flat,'lit',1);
 const road=add(new T.InstancedMesh(flat,new T.ShaderMaterial({...over,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  vertexShader:'attribute float lit;varying vec3 v;void main(){v=vec3(uv*2.-1.,lit);gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 v;void main(){float d=length(v.xy);if(d>1.)discard;gl_FragColor=vec4(vec3(1.,.40,.10)*pow(1.-d,2.)*v.z,0.);}'}),MOST),'Priekule · liesmu gaisma uz ceļa',2);

 const body=new T.Matrix4(),m=new T.Matrix4(),turn=new T.Euler(0,0,0,'YXZ'),p=new T.Vector3(),out=new T.Vector3(),up=new T.Vector3(0,1,0);
 /** Where the body of the car is. The model itself leans, dives and is lowered, and its pipes with it. */
 const stand=(c,chassis)=>{
  if(chassis){chassis.updateWorldMatrix(true,false);return body.copy(chassis.matrixWorld)}
  return body.makeRotationFromEuler(turn.set(0,-c.dir,0)).setPosition(c.x,H(c.x,c.z)+(c.up||0),c.z);
 };
 /**
  * `cars`: [{id,kind,x,z,dir,speed,bang}], bang is how strong a pop goes off in this frame. `chassisOf(id)` is the
  * sprung part of that car's model, if there is one, `pipesOf(id)` its tailpipes when a body kit has brought others.
  */
 return (dt,cars,camera,height,night=0,chassisOf=()=>null,pipesOf=()=>null)=>{
  for(const c of cars){
   const own=pipesOf(c.id),ends=own||pipes[c.kind];if(!ends||!c.bang||Math.hypot(c.x-camera.position.x,c.z-camera.position.z)>NEAR)continue;
   // Of two pipes sometimes only one spits.
   const only=ends.length>1&&Math.random()<.35?Math.floor(Math.random()*ends.length):-1;stand(c,chassisOf(c.id));
   ends.forEach((at,i)=>{
    if(only>=0&&i!==only)return;if(live.length>=MOST)live.shift();
    live.push({id:c.id,kind:c.kind,at,lip:own?null:lips[c.kind],age:0,life:.13+.15*c.bang*(.7+.6*Math.random()),long:(.30+.85*c.bang**1.5)*(.85+.3*Math.random()),bend:Math.random()*2-1,seed:Math.random()*90,power:.45+.55*c.bang});
    // Burning soot flies out with the first bang and stays behind on the road.
    const f=Math.sin(c.dir),g=-Math.cos(c.dir),v=c.speed||0;
    for(let n=Math.round(SPARKS*.13*c.bang*(.4+Math.random()));n>0;n--){
     if(sparks.length>=SPARKS)sparks.shift();
     const turn=at[5]||0;p.set(at[0],at[1],at[2]+.03).applyMatrix4(body);out.set((Math.random()-.5)*.55,(Math.random()-.35)*.45,1).applyAxisAngle(up,turn).transformDirection(body).multiplyScalar(3+6*Math.random()*c.bang);
     sparks.push({x:p.x,y:p.y,z:p.z,vx:out.x+f*v*.8,vy:out.y,vz:out.z+g*v*.8,age:0,life:.18+.38*Math.random(),big:.010+.010*Math.random()});
    }
   });
  }
  let n=0,k=0;
  for(const o of live){
   const c=cars.find(c=>c.id===o.id&&c.kind===o.kind),q=o.age/o.life;if(!c||q>=1)continue;live[k]=o;
   const [x,y,z,rx,ry,turn=0]=o.at,side=Math.sin(turn),back=Math.cos(turn),fade=(1-q)**.7,flick=.8+.4*Math.random();stand(c,chassisOf(c.id));
   m.makeRotationY(turn).setPosition(x,y,z).premultiply(body);fire.setMatrixAt(k,m);
   size.setXYZW(k,o.long,WIDE,o.lip?o.lip[1]:9,o.lip?o.lip[0]:-9);burn.setXYZW(k,q,o.age,o.seed,o.power);nozzle.setXYZ(k,rx,ry,o.bend);
   p.set(x+side*(.10+o.long*.25),y,z+back*(.10+o.long*.25)).applyMatrix4(body);p.toArray(pos,n*3);
   data[n*3]=1.1+1.3*o.power;data[n*3+1]=-1;data[n*3+2]=(.10+.07*night)*fade*o.power*flick;n++;
   const wide=2.2+1.8*o.power;p.set(x+side*(.15+o.long*.3),y,z+back*(.15+o.long*.3)).applyMatrix4(body);
   m.makeRotationY(-c.dir).scale(out.set(wide,1,wide)).setPosition(p.x,H(p.x,p.z)+.035+(c.up||0),p.z);road.setMatrixAt(k,m);lit.setX(k,(.05+.17*night)*fade*o.power*flick);
   o.age+=dt;k++;
  }
  live.length=k;let left=0;const drag=Math.exp(-dt*3.2);
  for(const s of sparks){
   s.age+=dt;if(s.age>=s.life)continue;sparks[left++]=s;
   s.vx*=drag;s.vz*=drag;s.vy=s.vy*drag-7*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;
   const low=H(s.x,s.z)+.02;if(s.y<low){s.y=low;s.vy=Math.abs(s.vy)*.35}
   // Three dots behind one another make a short streak.
   const q=s.age/s.life;
   for(let i=0;i<3;i++){const b=i*.0035;pos[n*3]=s.x-s.vx*b;pos[n*3+1]=s.y-s.vy*b;pos[n*3+2]=s.z-s.vz*b;data[n*3]=s.big*(1-.2*i);data[n*3+1]=1-q;data[n*3+2]=(1-q*q)*(1-.28*i);n++}
  }
  sparks.length=left;
  fire.count=road.count=k;fire.material.uniforms.night.value=night;fire.visible=road.visible=k>0;geo.setDrawRange(0,n);dots.visible=n>0;dots.material.uniforms.scale.value=height*1.1;
  if(k)fire.instanceMatrix.needsUpdate=road.instanceMatrix.needsUpdate=size.needsUpdate=burn.needsUpdate=nozzle.needsUpdate=lit.needsUpdate=true;
  if(n)geo.attributes.position.needsUpdate=geo.attributes.dot.needsUpdate=true;
 };
}
