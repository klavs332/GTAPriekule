import * as T from 'three';
import {H} from './height.js';
import {winter,december} from './season.js';
import {light,pick,ultra} from './device.js';
import {puffCloud} from './puffs.js';
import {CRUMB,LEAF,STONE,flecks} from './flecks.js';
import {surface} from './town.js';
import {gravelAt} from './neighbourhoods.js';
import {pavedAt} from './paving.js';
import {nightDeclare,nightUniforms} from './night.js';

/** Marks left by the four wheels: pressed snow in winter, rubber in summer. */
export function tracks(scene){
 const limit=winter?640:260,lanes=4;
 const pos=new Float32Array(limit*lanes*12),alpha=new Float32Array(limit*lanes*4),index=[];
 for(let i=0;i<limit*lanes;i++)index.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);
 const geo=new T.BufferGeometry();
 const P=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage),A=new T.BufferAttribute(alpha,1).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',P);geo.setAttribute('strength',A);geo.setIndex(index);
 // They only darken what is there, so they look right in the sun, in the shade and in the headlights.
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,
  blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,
  vertexShader:'attribute float strength;varying vec4 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=vec4(float(gl_VertexID&1)*2.-1.,strength,-p.z,position.x*.8+position.z);gl_Position=projectionMatrix*p;}',
  fragmentShader:`varying vec4 v;
  void main(){
   float side=abs(v.x),soft=max(.12,fwidth(v.x)*1.2),s=v.y*(1.-smoothstep(1.-soft,1.,side))*(1.-smoothstep(70.,130.,v.z));
   ${winter?`// Pressed blocks of the tread in the middle, crumbs pushed up at the edges.
   s*=mix(1.,.72+.28*step(.5,fract(v.w*9.+abs(v.x)*1.4)),smoothstep(22.,8.,v.z))*(1.-.65*smoothstep(.55,.95,side));
   gl_FragColor=vec4(mix(vec3(1.),vec3(.47,.55,.64),s),1.);`:`// The shoulders of a tyre press hardest.
   s*=.80+.20*smoothstep(.35,.8,side);
   gl_FragColor=vec4(mix(vec3(1.),vec3(.16,.16,.17),s),1.);`}
  }`});
 const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.renderOrder=1;scene.add(mesh);
 let head=0,last=null;
 function reset(){last=null}
 function clear(){alpha.fill(0);A.needsUpdate=true;last=null}
 function add(car,shape,type){
  const f=[Math.sin(car.dir),-Math.cos(car.dir)],g=[-f[1],f[0]],slip=Math.abs(car.slip);
  const mark=winter?(type===2?.5:.30)+Math.min(.28,slip*.5+Math.abs(car.spin||0)*.03):type===0&&(slip>.13||car.locked||car.scrub>.75)?Math.min(.5,slip*1.7+.12):0;
  const width=.1+Math.min(.12,slip*.16);
  // Rear wheels retrace the front ones unless the car turns or slides.
  const wide=slip>.035||Math.abs(car.steer)>.07,now=[],hard=[];
  for(const z of shape.axles)for(const s of [-1,1]){
   const x=car.x-f[0]*z+g[0]*s*shape.track,Z=car.z-f[1]*z+g[1]*s*shape.track;
   hard.push(z<0&&!wide?0:mark);
   now.push([x-g[0]*width,Z-g[1]*width,x+g[0]*width,Z+g[1]*width]);
  }
  if(!last){last={now,hard,mark};return}
  const d=Math.hypot(now[0][0]-last.now[0][0],now[0][1]-last.now[0][1]);
  if(d<.34)return;
  if(d<4&&(mark||last.mark)){
   const at=head*lanes;
   for(let i=0;i<lanes;i++){
    const o=(at+i)*12,k=(at+i)*4,p=last.now[i],q=now[i];
    for(const [j,x,z] of [[0,p[0],p[1]],[1,p[2],p[3]],[2,q[0],q[1]],[3,q[2],q[3]]]){
     pos[o+j*3]=x;pos[o+j*3+1]=H(x,z)+.022;pos[o+j*3+2]=z;
     alpha[k+j]=j<2?last.hard[i]:hard[i];
    }
   }
   P.addUpdateRange(at*12,lanes*12);A.addUpdateRange(at*4,lanes*4);
   P.needsUpdate=A.needsUpdate=true;
   head=(head+1)%limit;
  }
  last={now,hard,mark};
 }
 mesh.onAfterRender=()=>{P.clearUpdateRanges();A.clearUpdateRanges()};
 return {add,reset,clear};
}

/**
 * Is there loose gravel at this place, as it is painted? Many small streets are unpaved on the pictures of the town, although
 * they are driven like asphalt, and a few the other way round. See dress() in ground.js.
 */
export function gravelly(x,z){
 const {q,r,type}=surface({x,z});
 if(type>1||!r)return false;
 if(q.d>r.w/2+.24||!r.name||r.outside||r.w<3.4&&!r.track)return type===1;
 return gravelAt(r,z)&&(type===1||!pavedAt(x,z));
}
/**
 * What the wheels throw up: snow in winter, dust and small stones on gravel, more of it on the dry clay of the Līgo
 * track, and in summer the leaves and petals along the road that whirl up behind a passing car.
 */
export function spray(scene){
 const bits=flecks(scene),cloud=puffCloud(scene,winter?
  {name:'Priekule · sniega putekļi',limit:pick(90,150,260,460),tint:[.95,.98,1.02],dark:[.27,.29,.33],solid:.45,clear:[1,5],largest:300,drag:1.9,lift:-1.5,wind:[.3,.1],grow:.8,fade:1.1,soon:14,floor:H}:
  {name:'Priekule · ceļa putekļi',limit:pick(90,160,260,460),tint:december?[.52,.50,.46]:[.80,.735,.64],dark:[.12,.112,.10],solid:.5,clear:[1.2,4.6],largest:pick(180,260,420),drag:1.5,calm:1.1,lift:.05,wind:[.45,.16],grow:.62,fade:1.5,soon:7,rise:.18,floor:H});
 const rate=pick(.4,.6,1,1.6),puffs=winter?rate:pick(.8,.9,1.1,1.6),thick=pick(1.35,1.2,1,1); // phones have fewer, but denser puffs
 let owed=0,stones=0,leaves=0,X=1e9,Z_=0,loose=false;
 return (dt,car,shape,height,type,dirt)=>{
  const v=Math.abs(car.speed),energy=Math.min(1,Math.abs(Math.sin(car.slip))*v*.13+Math.min(1,Math.abs(car.spin||0)*.10)*(car.gas?1:0)+Math.max(0,v-(winter?9:11))*.014);
  if(!winter&&(car.x-X)**2+(car.z-Z_)**2>4){X=car.x;Z_=car.z;loose=gravelly(X,Z_)} // every two metres is enough
  const gravel=!winter&&type<2&&loose;
  const amount=winter?energy:dirt?Math.min(1,energy*.64+Math.max(0,v-3)*.035):gravel?Math.min(1,energy*.8+Math.max(0,v-4)*.03):0;
  owed=Math.min(14,owed+dt*amount*puffs*(winter?120:december?22:85)); // damp gravel hardly dusts
  const fx=Math.sin(car.dir),fz=-Math.cos(car.dir),tx=Math.sin(car.dir+car.slip)*car.speed,tz=-Math.cos(car.dir+car.slip)*car.speed;
  for(;owed>=1;owed--){
   const s=Math.random()<.5?-1:1,z=shape.axles[Math.random()<(car.spinRear?.5:.8)?1:0],late=Math.random()*dt; // with four-wheel drive all four throw it
   const x=car.x-fx*z-fz*s*shape.track-tx*late,Z=car.z-fz*z+fx*s*shape.track-tz*late,back=(car.spin||0)*.35;
   if(winter)cloud.add(x,H(x,Z)+.12,Z,tx*.40-fx*back+(Math.random()-.5)*2.2,.5+Math.random()*(.9+energy*2.2),tz*.40-fz*back+(Math.random()-.5)*2.2,
    .8+Math.random()*1.1,.24+Math.random()*.3,.7+Math.random()*.9+energy*1.4,.16+.24*energy);
   else cloud.add(x,H(x,Z)+.14,Z,tx*.30-fx*back+(Math.random()-.5)*1.5,.25+Math.random()*(.5+energy),tz*.30-fz*back+(Math.random()-.5)*1.5,
    1.6+Math.random()*2.4,.3+Math.random()*.35,2.2+Math.random()*2.6,(.10+.17*amount)*thick);
  }
  // Stones and crumbs of snow come off the tread in a low fan.
  stones=Math.min(6,stones+(winter||gravel||dirt?dt*rate*(Math.max(0,v-5)*1.3+energy*46):0));
  for(;stones>=1;stones--){
   const s=Math.random()<.5?-1:1,z=shape.axles[Math.random()<.7?1:0],x=car.x-fx*z-fz*s*shape.track,Z=car.z-fz*z+fx*s*shape.track,out=(Math.random()-.5)*2.6,back=1+Math.random()*(2.2+energy*5);
   bits.add(winter?CRUMB:STONE,x,H(x,Z)+.10,Z,tx*.55-fx*back-fz*out,.6+Math.random()*(1.4+energy*1.8),tz*.55-fz*back+fx*out,.5+Math.random()*.7,winter?.012+Math.random()*.035:.008+Math.random()*Math.random()*.022);
  }
  if(!winter&&v>10&&!gravel&&!dirt){
   leaves+=dt*rate*(v-9)*(type===2?.9:.32);
   for(;leaves>=1;leaves--){
    const b=(shape.axles[1]||1.3)+Math.random()*1.4,s=(Math.random()-.5)*2.6,x=car.x-fx*b-fz*s,Z=car.z-fz*b+fx*s;
    bits.add(LEAF,x,H(x,Z)+.05,Z,tx*(.25+.3*Math.random())-fz*s*.8,.9+Math.random()*1.5,tz*(.25+.3*Math.random())+fx*s*.8,1.6+Math.random()*1.6,.022+Math.random()*.03);
   }
  }
  cloud.update(dt,height);bits.update(dt,height);
 };
}

/**
 * Falling flakes, entirely on the graphics card. Three curtains around the camera: large flakes close by that tumble
 * and hang in the wind, the snowfall of the street, and far away only a fine drift. Lamps and headlights light them up.
 */
export function snowfall(scene){
 if(!winter)return ()=>{};
 const [near,middle,far]=[pick(60,120,260,420),pick(540,900,1500,3000),pick(0,0,900,2600)],count=near+middle+far,seed=new Float32Array(count*4);
 for(let i=0;i<count;i++)seed.set([Math.random(),Math.random(),Math.random(),i<near?0:i<near+middle?1:2],i*4);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3));geo.setAttribute('seed',new T.BufferAttribute(seed,4));
 const uniforms={time:{value:0},eye:{value:new T.Vector3()},gone:{value:new T.Vector3()},scale:{value:600},...nightUniforms};
 const points=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
  vertexShader:nightDeclare+`attribute vec4 seed;uniform float time,scale;uniform vec3 eye,gone;varying vec4 v;varying vec3 lit;varying vec2 along;
  void main(){
   float layer=seed.w;vec3 s=seed.xyz;
   vec3 box=layer<.5?vec3(9.,6.,9.):layer<1.5?vec3(34.,17.,34.):vec3(96.,30.,96.);
   float heavy=fract(s.x*13.7+s.z*5.1);
   vec3 p=s*box;p.y-=time*(.75+.75*heavy);
   // The wind comes in slow gusts and takes light flakes farther than heavy ones.
   float gust=.8+.5*sin(time*.23)+.3*sin(time*.61+2.);
   p.xz+=vec2(.75,.28)*(time*.8+2.2*sin(time*.23)*-1.)*(1.2-.5*heavy);
   p.xz+=vec2(sin(time*(1.1+heavy)+s.y*40.),cos(time*(.9+heavy)+s.x*37.))*(.16+.22*(1.-heavy))*gust;
   p=mod(p-eye,box)-box*.5;
   vec3 world=eye+p;vec4 c=viewMatrix*vec4(world,1.);float away=length(p.xz),reach=box.x*.5;
   float fade=smoothstep(reach,reach*.55,away)*smoothstep(.35,1.4,-c.z);
   if(layer>1.5)fade*=smoothstep(11.,19.,away);
   float size=(layer<.5?.008+.010*s.z:layer<1.5?.012+.014*s.z:.030)*scale/max(.1,-c.z);
   gl_Position=projectionMatrix*c;
   // A driving camera draws the flakes out into short streaks.
   vec3 fly=mat3(viewMatrix)*(vec3(.6,-1.1,.22)*.016-gone*.6);vec4 q=projectionMatrix*(c+vec4(fly,0.));
   vec2 run=(q.xy/max(.05,q.w)-gl_Position.xy/max(.05,gl_Position.w))*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.)*scale*.5;
   float draw_=min(length(run),46.);along=draw_>.3?normalize(run):vec2(0.,1.);
   float dot_=clamp(size,1.3,16.),whole=dot_+draw_;
   gl_PointSize=min(64.,whole);
   v=vec4(fade*min(1.,size/1.3)*(layer>1.5?.55:.92)*mix(1.,.45,draw_/(whole)),dot_/whole,s.x,layer);
   lit=mix(vec3(.96,.975,1.),vec3(.155,.17,.215),nightState[0].x);
   if(nightState[0].x>.05){
    int cars=int(nightState[0].y);
    for(int i=0;i<${light?2:pick(2,2,3)};i++){if(i>=cars)break;lit+=headlight(world,i)*beamColour(i)*.95;}
    ${ultra?`vec2 g;vec4 ids;vec3 way;if(lampSquare(world,g,ids))for(int k=0;k<4;k++){if(ids[k]<0.)break;lit+=lampRay(ids[k],world,way)*.75;}`:'lit+=lampsAt(world)*vec3(.95,.66,.38)*.8;'}
    ${light?'':pick('','','lit+=carGlow(world,vec3(0.,1.,0.))*.8;')}
    v.x*=mix(1.,min(1.,.25+dot(lit,vec3(.45))),nightState[0].x); // what no lamp reaches is hardly seen
   }
  }`,
  fragmentShader:`varying vec4 v;varying vec3 lit;varying vec2 along;
  void main(){
   vec2 c=(gl_PointCoord-.5)*2.;c.y=-c.y;
   float s=max(0.,abs(dot(c,along))-(1.-v.y)),t=dot(c,vec2(-along.y,along.x)),d=sqrt(s*s+t*t)/v.y;
   // Close by a flake is a loose tuft, not a disc.
   if(v.w<.5){float a=atan(c.y,c.x)+v.z*40.;d+=.22*sin(a*3.+v.z*9.)+.12*sin(a*7.);}
   float a=v.x*smoothstep(1.,.25,d);if(a<.01)discard;
   gl_FragColor=vec4(min(lit,vec3(1.15)),a);
  }`}));
 points.frustumCulled=false;points.renderOrder=5;points.name='Priekule · sniegs';scene.add(points);
 const last=new T.Vector3();let known=false;
 return (dt,camera,height)=>{
  uniforms.time.value+=dt;const {eye,gone}=uniforms;
  // How far the camera went since the last picture, unless it jumped.
  gone.value.copy(camera.position).sub(last);
  if(!known||!dt||gone.value.lengthSq()>9)gone.value.set(0,0,0);
  known=true;last.copy(camera.position);eye.value.copy(camera.position);uniforms.scale.value=height;
 };
}
