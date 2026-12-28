import * as T from 'three';
import {H} from './height.js';
import {winter,december} from './season.js';
import {light,pick,ultra,part} from './device.js';
const flying=part('dumi');
import {puffCloud} from './puffs.js';
import {CRUMB,LEAF,STONE,flecks} from './flecks.js';
import {footing} from './tread.js';
import {ICE} from './town.js';
import {nightDeclare,nightUniforms,sky} from './night.js';

/** Snow pressed by the four wheels in winter. The marks of summer are in marks.js. */
export function tracks(scene){
 const limit=640,lanes=4;
 const pos=new Float32Array(limit*lanes*12),alpha=new Float32Array(limit*lanes*4),index=[];
 for(let i=0;i<limit*lanes;i++)index.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);
 const geo=new T.BufferGeometry();
 const P=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage),A=new T.BufferAttribute(alpha,1).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',P);geo.setAttribute('strength',A);geo.setIndex(index);
 // They only darken what is there, so they look right in the sun, in the shade and in the headlights.
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,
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
 function add(car,shape){
  const f=[Math.sin(car.dir),-Math.cos(car.dir)],g=[-f[1],f[0]],slip=Math.abs(car.slip);
  const more=Math.min(.28,slip*.5+Math.abs(car.spin||0)*.03);let mark=0;
  const width=.1+Math.min(.12,slip*.16);
  if(last){ // the first wheel tells whether it is time for the next piece, before anybody asks for the ground
   const z=shape.axles[0],x=car.x-f[0]*z-g[0]*shape.track-g[0]*width-last.now[0][0],Z=car.z-f[1]*z-g[1]*shape.track-g[1]*width-last.now[0][1];
   if(x*x+Z*Z<.34*.34)return;
  }
  // Rear wheels retrace the front ones unless the car turns or slides.
  const wide=slip>.035||Math.abs(car.steer)>.07,now=[],hard=[];
  for(const z of shape.axles)for(const s of [-1,1]){
   const x=car.x-f[0]*z+g[0]*s*shape.track,Z=car.z-f[1]*z+g[1]*s*shape.track;
   const deep=(footing(x,Z)===2?.5:.30)+more;mark=Math.max(mark,deep);
   hard.push(z<0&&!wide?0:deep);
   now.push([x-g[0]*width,Z-g[1]*width,x+g[0]*width,Z+g[1]*width]);
  }
  if(!last){last={now,hard,mark};return}
  const d=Math.hypot(now[0][0]-last.now[0][0],now[0][1]-last.now[0][1]);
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

// A little fan at each contact patch. The four wheels take turns, even at a low frame rate.
// Both clouds are shared with the other cars. A close race costs at most one more car's worth of spray.
function wheelSnow(bits,cloud,rate){
 const emitters=new WeakMap(),near=pick(30,45,65,80),nearby=[];
 function emit(dt,c,shape,share){
  const air=shape.air||c.air;
  if(air?.flying||air?.roof)return;
  const speed=Math.abs(c.speed),slip=c.slip||0,spin=c.gas?c.spin||0:0;
  const roll=Math.min(1,Math.max(0,speed-2)/31),slide=Math.min(1,Math.abs(Math.sin(slip))*speed*.13+Math.abs(spin)*.10);
  const energy=Math.min(1,roll*.72+slide);
  if(!energy)return;
  let wheel=emitters.get(shape);
  if(!wheel)emitters.set(shape,wheel={owed:0,next:0});
  wheel.owed=Math.min(12,wheel.owed+dt*rate*share*Math.min(120,roll*105+slide*120));
  if(wheel.owed<1)return;
  const f=Math.sin(c.dir),g=-Math.cos(c.dir),tx=Math.sin(c.dir+slip)*c.speed,tz=-Math.cos(c.dir+slip)*c.speed;
  for(;wheel.owed>=1;wheel.owed--){
   const i=wheel.next;wheel.next=(i+1)%4;
   if((i<2?air?.front:air?.rear)?.free)continue;
   const side=i&1?1:-1,z=shape.axles[i>>1],late=Math.random()*dt;
   const x=c.x-f*z-g*side*shape.track-tx*late,Z=c.z-g*z+f*side*shape.track-tz*late;
   if(footing(x,Z)===ICE)continue;
   // A reduced particle count on phones and distant cars should not slow down the snow building up.
   if(shape.snow)shape.snow.value=Math.min(1,shape.snow.value+1/(175*rate*Math.max(.1,share)));
   const y=H(x,Z),out=side*(.45+energy+Math.random()*(.55+energy*3.7)),back=spin*.35+Math.sign(c.speed)*roll*(1+Math.random()*3);
   // A narrow bright core just behind the tyre opens into a plume of fine powder.
   const trail=.38+Math.random()*.26;
   cloud.add(x,y+.09,Z,tx*trail-f*back-g*out,.28+Math.random()*(.5+energy*.9+slide*1.6),tz*trail-g*back+f*out,
    .65+Math.random()*.5+slide*.55,.36+Math.random()*.32,.95+Math.random()*.9+energy*1.15+slide,.32+energy*.35+slide*.08);
   // A handful of grains shares one trajectory. The shader spreads them out as they fall.
   const carry=.46+Math.random()*.31;
   bits.add(CRUMB,x,y+.09,Z,tx*carry-f*back-g*out*1.16,.65+Math.random()*(.75+energy*1.85+slide),tz*carry-g*back+f*out*1.16,
    .29+Math.random()*.22,.016+Math.random()*(.014+slide*.009));
  }
 }
 return (dt,c,shape,others,shapeOf,camera)=>{
  if(!(dt>0))return;
  emit(dt,c,shape,1);
  if(!others?.length)return;
  let total=0;
  for(const o of others){
   if(o.ghost||Math.abs(o.speed)<.5)continue;
   const d=(o.x-camera.position.x)**2+(o.z-camera.position.z)**2;
   if(d>=near*near)continue;
   const model=shapeOf(o.id);if(!model?.axles||model.group?.visible===false)continue;
   const weight=.65*(1-d/(near*near));
   nearby.push(o,model,weight);total+=weight;
  }
  for(let i=0;i<nearby.length;i+=3)emit(dt,nearby[i],nearby[i+1],nearby[i+2]/Math.max(1,total));
  nearby.length=0;
 };
}

// Many small streets look unpaved although they are driven like asphalt.
const throws=(x,z)=>{const g=footing(x,z);return g>=1&&g<2};
/**
 * What the wheels throw up: snow in winter, dust and small stones on gravel, more of it on the dry clay of the Līgo
 * track, and in summer the leaves and petals along the road that whirl up behind a passing car.
 */
export function spray(scene){
 const bits=flecks(scene),cloud=puffCloud(scene,winter?
  {name:'Priekule · sniega putekļi',limit:flying.pick(90,150,260,460),tint:[1.16,1.21,1.28],dark:[.32,.37,.45],solid:.32,clear:[1,4],largest:300,drag:1.9,lift:-1.5,wind:[.3,.1],grow:.58,fade:1.25,soon:27,rise:.13,floor:H}:
  {name:'Priekule · ceļa putekļi',limit:flying.pick(90,160,260,460),tint:december?[.52,.50,.46]:[.86,.80,.71],dark:[.12,.112,.10],solid:.5,clear:[1.2,4.6],largest:flying.pick(180,260,420),drag:1.5,calm:1.1,lift:.05,wind:[.45,.16],grow:.62,fade:1.5,soon:7,rise:.18,floor:H});
 const rate=flying.pick(.4,.6,1,1.6),puffs=flying.pick(.8,.9,1.1,1.6),thick=flying.pick(1.35,1.2,1,1); // phones have fewer, but denser puffs
 let owed=0,stones=0,leaves=0,X=1e9,Z_=0,loose=false;
 function dust(dt,car,shape,type,dirt){
  const v=Math.abs(car.speed),energy=Math.min(1,Math.abs(Math.sin(car.slip))*v*.13+Math.min(1,Math.abs(car.spin||0)*.10)*(car.gas?1:0)+Math.max(0,v-11)*.014);
  const fx=Math.sin(car.dir),fz=-Math.cos(car.dir),tx=Math.sin(car.dir+car.slip)*car.speed,tz=-Math.cos(car.dir+car.slip)*car.speed;
  if((car.x-X)**2+(car.z-Z_)**2>4){X=car.x;Z_=car.z;loose=false;for(const z of shape.axles)for(let s=-1;s<2;s+=2)loose||=throws(X-fx*z-fz*s*shape.track,Z_-fz*z+fx*s*shape.track)} // every two metres is enough
  const gravel=loose;
  const amount=dirt?Math.min(1,energy*.64+Math.max(0,v-3)*.035):gravel?Math.min(1,energy*.9+Math.max(0,v-3)*.05):0;
  owed=Math.min(14,owed+dt*amount*puffs*(december?22:85*(1-sky.wet))); // damp gravel hardly dusts, wet gravel not at all
  for(;owed>=1;owed--){
   const s=Math.random()<.5?-1:1,z=shape.axles[Math.random()<(car.spinRear?.5:.8)?1:0],late=Math.random()*dt; // with four-wheel drive all four throw it
   const x=car.x-fx*z-fz*s*shape.track-tx*late,Z=car.z-fz*z+fx*s*shape.track-tz*late,back=(car.spin||0)*.35;
   if(!throws(x,Z))continue;
   cloud.add(x,H(x,Z)+.14,Z,tx*.30-fx*back+(Math.random()-.5)*1.5,.25+Math.random()*(.5+energy),tz*.30-fz*back+(Math.random()-.5)*1.5,
    1.6+Math.random()*2.4,.3+Math.random()*.35,2.2+Math.random()*2.6,(.16+.26*amount)*thick);
  }
  // Stones come off the tread in a low fan.
  stones=Math.min(6,stones+(gravel||dirt?dt*rate*(Math.max(0,v-5)*1.3+energy*46):0));
  for(;stones>=1;stones--){
   const s=Math.random()<.5?-1:1,z=shape.axles[Math.random()<.7?1:0],x=car.x-fx*z-fz*s*shape.track,Z=car.z-fz*z+fx*s*shape.track,out=(Math.random()-.5)*2.6,back=1+Math.random()*(2.2+energy*5);
   if(!throws(x,Z))continue;
   bits.add(STONE,x,H(x,Z)+.10,Z,tx*.55-fx*back-fz*out,.6+Math.random()*(1.4+energy*1.8),tz*.55-fz*back+fx*out,.5+Math.random()*.7,.008+Math.random()*Math.random()*.022);
  }
  if(v>10&&!gravel&&!dirt){
   leaves+=dt*rate*(v-9)*(type===2?.9:.32)*(1-sky.wet);
   for(;leaves>=1;leaves--){
    const b=(shape.axles[1]||1.3)+Math.random()*1.4,s=(Math.random()-.5)*2.6,x=car.x-fx*b-fz*s,Z=car.z-fz*b+fx*s;
    bits.add(LEAF,x,H(x,Z)+.05,Z,tx*(.25+.3*Math.random())-fz*s*.8,.9+Math.random()*1.5,tz*(.25+.3*Math.random())+fx*s*.8,1.6+Math.random()*1.6,.022+Math.random()*.03);
   }
  }
 }
 const snow=winter&&wheelSnow(bits,cloud,rate);
 let burst=0;
 function bank(car,shape,heap){
  // Through a bank: the loose snow bursts away from the end of the car that breaks it, nose, side or tail, to both sides and hangs
  // in the air behind. `along` and `side` tell where it gave way, metres ahead of the middle and to the right of it.
  const v=Math.abs(car.speed),fx=Math.sin(car.dir),fz=-Math.cos(car.dir),tx=Math.sin(car.dir+car.slip)*car.speed,tz=-Math.cos(car.dir+car.slip)*car.speed;
  burst=Math.min(24,burst+heap.sunk*rate*7*Math.min(1,.45+v/6+Math.abs(car.spin||0)*.06));
  for(;burst>=1;burst--){
   const s=Math.max(-1,Math.min(1,heap.side*.6+(Math.random()*2-1)*.8)),b=heap.along+(Math.random()-.5)*1.3,x=car.x+fx*b-fz*s*.95,Z=car.z+fz*b+fx*s*.95,out=s*(1+v*.16);
   cloud.add(x,H(x,Z)+.25+Math.random()*.3,Z,tx*.55-fz*out,.8+Math.random()*(1+Math.min(3,v*.16)),tz*.55+fx*out,.9+Math.random()*1.1,.3+Math.random()*.4,1.1+Math.random()*1.4,.34);
   if(Math.random()<.7)bits.add(CRUMB,x,H(x,Z)+.3,Z,tx*.6-fz*out*1.4,1+Math.random()*(1.5+v*.12),tz*.6+fx*out*1.4,.6+Math.random()*.7,.018+Math.random()*.045);
  }
 }
 return (dt,car,shape,height,type,dirt,heap=null,others,shapeOf,camera)=>{
  if(winter)snow(dt,car,shape,others,shapeOf,camera);
  else dust(dt,car,shape,type,dirt);
  if(heap)bank(car,shape,heap);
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
