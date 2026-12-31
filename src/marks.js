import * as T from 'three';
import {roadHeight} from './height.js';
import {mound} from './jump.js';
import {roadSpecs as specs} from './specs.js';
import {light,pick} from './device.js';
import {lawnColour} from './grass.js';
import {footing,rubbing,imprint,carry,TURF} from './tread.js';
import {clods} from './clods.js';
import {soak} from './rain.js';
import {onPhoto} from './extent.js';

// Summer marks of every wheel near the camera: turf pressed flat or torn to the soil, furrows in gravel, rubber
// and mud on asphalt. All of them are one mesh, a ring of quads in which the newest writes over the oldest.
// (Tracks in snow are in snow.js.)
const LIMIT=pick(4000,7000,16000),SIZE=12,NEAR=pick(45,70,95),PAD=1.75;

/** `trace` is metres across and along, how plain and how deep; `sort` the kind of ground, half the width, and red gravel or not. */
const vertex=`attribute vec2 lean;attribute vec4 trace;attribute vec3 sort;uniform float head;varying vec2 spot;varying vec4 mark;varying float old;flat varying vec3 kind;\n`;
const shape=`
 // Metres across the mark in units of the tyre, with an edge as ragged as the ground.
 vec2 rough=texture2D(clumps,spot*.83).rg-.5,fine=texture2D(clumps,spot.yx*2.9).rg-.5;
 float a=mark.x,m=mark.y,press=mark.z,dig=mark.w,half_=kind.y,q=abs(a)/half_,rise=0.,alpha=0.;
 vec3 tone=vec3(0.);
 if(kind.x>2.5){
  // Soil or dust printed by the blocks of the tread, less of it with every turn of the wheel.
  float far=clamp(fwidth(m)/.02,0.,1.);
  float block=smoothstep(-.5,.5,sin((m+abs(a)*.4+fine.r*.012)*142.)+rough.g*.7)*smoothstep(.03,.11,abs(q-.36));
  float worn=smoothstep(.72-press*.75,1.02-press*.62,.5+rough.r*.9+fine.g*.9);
  alpha=smoothstep(1.02,.90,q+fine.r*.25)*mix(block,.55,far)*worn*min(1.,press*1.5)*.82;
  tone=mix(vec3(.27,.225,.18),vec3(.42,.355,.285),clamp(.4+fine.r*1.4,0.,1.));
 }else if(kind.x>1.5){
  float bound=mix(.35,1.12,dig),edge=q+rough.r*.75+fine.r*.45+(1.-dig)*(texture2D(clumps,spot*.37).g-.5)*1.7;
  float soil=smoothstep(bound+.13,bound-.10,edge)*smoothstep(.03,.22,dig);
  // Crumbs and torn tufts lie beside the rut.
  float crumbs=smoothstep(.16,.24,fine.g)*smoothstep(bound+.62,bound+.05,edge)*smoothstep(.25,.7,dig);
  soil=max(soil,crumbs*.85);
  float lip=smoothstep(.32,.0,abs(edge-bound))*dig;
  // The crushed stones of the race track, three sizes larger, are the lumps of a torn sward.
  vec4 lumps=texture2D(stones,spot*mat2(.21,.17,-.17,.21)+rough*.02);float crumb=texture2D(grit,spot*1.3).r-.5;
  rise=-.045*dig*smoothstep(bound,bound-.5,edge)+.022*lip+((fine.r+fine.g*.7)*.016+lumps.b*.030+crumb*.012)*soil;
  vec3 aerial=texture2D(photo,${onPhoto('spot.x','spot.y')}).rgb;
  // Blades bent away from the eye shine, bent towards it they show their dark side, as in a mown lawn.
  vec3 lawn_=lawnColour(spot,aerial)*(1.02+.17*sheen)+vec3(.018,.018,.014);
  lawn_*=mix(vec3(1.),texture2D(lawn,spot*.417).rgb/vec3(.36,.42,.20),.6)*(1.+fine.r*.25);
  float pressed=press*smoothstep(1.12,.72,q+rough.g*.35)*(.72+.6*rough.r)*(1.-.35*smoothstep(.22,.0,abs(q-.05)));
  vec3 earth=mix(vec3(.175,.145,.118),vec3(.43,.36,.285),clamp(.10+fine.r*.55+rough.g*.7+lip*.22+lumps.b*.42+crumb*.75+(lumps.a-.5)*.25*lumps.b,0.,1.));
  earth=mix(earth,lawn_*.8,smoothstep(.14,.30,-fine.g+lip*.12)*.55*(1.-.6*dig*smoothstep(1.,.4,q))); // roots and straw in it
  alpha=soil+(1.-soil)*pressed*.8;
  tone=mix(lawn_,earth,soil/max(alpha,.001));
 }else if(kind.x>.5){
  float edge=q+rough.r*.42+fine.r*.36;
  float furrow=smoothstep(1.05,.62,edge)*dig,ridge=smoothstep(.36,.04,abs(edge-1.28))*dig*(.75+rough.g);
  vec4 stone=texture2D(stones,spot/2.6);
  // Rolling packs the fines into two bands under the shoulders of the tyre.
  float packed=press*smoothstep(1.02,.8,q+fine.r*.2)*(.45+.55*smoothstep(.15,.5,q))*(.8+rough.g);
  rise=-.040*furrow+.028*ridge+(stone.b-.4)*(.014*ridge+.008*furrow)+fine.r*.012*furrow;
  vec3 deep=mix(vec3(.335,.305,.27),vec3(.50,.465,.415),clamp(.32+fine.g*.9+rough.r*.6+stone.b*.3+(texture2D(grit,spot*.9).r-.5)*.8,0.,1.));
  deep=mix(deep,mix(vec3(.36,.345,.33),vec3(.68,.645,.60),stone.a),smoothstep(.34,.62,stone.b)*.7);
  vec3 loose=mix(vec3(.64,.585,.515),mix(vec3(.45,.43,.42),vec3(.84,.80,.75),stone.a),smoothstep(.25,.5,stone.b)*.8);
  vec3 clay=mix(vec3(1.),vec3(1.03,.985,.95),kind.z);
  deep*=clay;loose*=clay;
  float dark=max(furrow*.70,packed*.34);
  alpha=dark+(1.-dark)*ridge*.78;
  tone=mix(loose,deep,dark/max(alpha,.001));
 }else{
  // Rubber stays on top of the stones. The shoulders press harder; sliding sideways wipes out the grooves.
  float chips=texture2D(grit,spot*.39).r-.5,streak=texture2D(clumps,vec2(a*2.1,m*.09)).r-.5;
  float groove=smoothstep(.10,.03,abs(q-.30))+smoothstep(.09,.03,abs(q-.66));
  float shoulder=.72+.42*smoothstep(.55,.92,q);
  alpha=press*smoothstep(1.06,.86,q+fine.r*.16)*shoulder*(1.-.6*groove*(1.-dig))*clamp(.92+streak*1.1-chips*1.3+rough.r*.35,0.,1.35);
  tone=vec3(.062,.063,.068);
 }
 alpha*=old;
 if(alpha<.006)discard;
 diffuseColor=vec4(pow(max(tone,vec3(.01)),vec3(2.2)),min(alpha,.97));`;

export function marks(scene,land){
 const ground=roadHeight(),data=new Float32Array(LIMIT*4*SIZE),index=new Uint32Array(LIMIT*6);
 for(let i=0;i<LIMIT;i++)index.set([i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3],i*6);
 const geo=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(data,SIZE).setUsage(T.DynamicDrawUsage);
 let at=0;for(const [name,n] of [['position',3],['lean',2],['trace',4],['sort',3]]){geo.setAttribute(name,new T.InterleavedBufferAttribute(buffer,n,at));at+=n}
 geo.setIndex(new T.BufferAttribute(index,1));geo.setDrawRange(0,0);
 const material=new T.MeshLambertMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
 material.defines={NO_SNOW:1};material.name='riepu pēdas';
 const head={value:0};
 material.onBeforeCompile=shader=>{
  const {photo,clumps,stones,grit,lawn}=land.look;
  Object.assign(shader.uniforms,{head,photo,clumps,stones,grit,lawn});
  shader.vertexShader=vertex+shader.vertexShader
   .replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(vec3(lean.x,1.,lean.y));')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    spot=position.xz;mark=trace;kind=sort;
    // The oldest ones fade before they are written over.
    old=1.-smoothstep(.80,.99,mod(head-1.-floor(float(gl_VertexID)/4.)+${LIMIT}.,${LIMIT}.)/${LIMIT}.);`);
  shader.fragmentShader=`uniform sampler2D stones,grit,photo,lawn;varying vec2 spot;varying vec4 mark;varying float old;flat varying vec3 kind;\n${lawnColour}`+shader.fragmentShader
   .replace('#include <map_fragment>',`
    // Which way the wheel went: the direction in which the metres along grow.
    vec2 dx=dFdx(spot),dy=dFdy(spot);float det=dx.x*dy.y-dx.y*dy.x;
    vec2 went=vec2(dy.y*dFdx(mark.y)-dx.y*dFdy(mark.y),dx.x*dFdy(mark.y)-dy.x*dFdx(mark.y))/(abs(det)>1e-9?det:1e-9);
    vec2 sight=spot-cameraPosition.xz;
    float sheen=dot(went,sight)/max(.01,length(went)*length(sight));
    ${shape}`)
   .replace('#include <normal_fragment_begin>',`
    vec3 normal=normalize(vNormal);
    {
     vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),u=cross(py,normal),v=cross(normal,px);float area=dot(px,u);
     vec2 step_=vec2(dFdx(rise),dFdy(rise))*smoothstep(34.,9.,length(vViewPosition));
     normal=normalize(abs(area)*normal-sign(area)*clamp(step_.x*u+step_.y*v,-abs(area)*1.1,abs(area)*1.1));
    }
    vec3 nonPerturbedNormal=normal;`);
 };
 soak(material,{film:'step(kind.x,.5)+step(2.5,kind.x)',dark:'.7'});
 const mesh=new T.Mesh(geo,material);mesh.name='Priekule · riepu pēdas';mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.renderOrder=1;scene.add(mesh);

 let next=0,full=false;
 const cars=new Map(),rub=[0,0,0,0],print={},dirt=clods(scene,ground);
 const fresh=()=>({x:0,z:0,on:false,open:-1,type:null,work:0,along:0,load:0,lx:0,lz:0,rx:0,rz:0,press:0,dig:0,half:0,sort:-1,bent:0,most:0,owed:0,nx:0,nz:0});
 const height=(x,z)=>ground(x,z)+mound(x,z)+.012;
 // The wheel in question, and the new end of its mark. Handed on one by one each of these numbers would be made into an object,
 // for four wheels of every car in every frame.
 const now={x:0,z:0,f:0,g:0,along:0,across:0},tip={lx:0,lz:0,rx:0,rz:0,half:0,along:0,press:0,dig:0};
 /** Both corners at one end of the mark of `w`: where it was, `w` itself, or `tip`. */
 function end(o,e,w,sort,half,tone){
  for(let i=0;i<2;i++,o+=SIZE){
   const x=i?e.rx:e.lx,z=i?e.rz:e.lz;
   data[o]=x;data[o+1]=height(x,z);data[o+2]=z;data[o+3]=w.nx;data[o+4]=w.nz;
   data[o+5]=i?e.half:-e.half;data[o+6]=e.along;data[o+7]=e.press;data[o+8]=e.dig;data[o+9]=sort;data[o+10]=half;data[o+11]=tone;
  }
 }
 /** One wheel at [x,z], heading [f,g], all in `now`: carries its last quad on to here, or begins another one. */
 function wheel(w,dt,tyre,shown,all,type){
  const {x,z,f,g,along,across}=now,speed=Math.hypot(along,across);
  if(!w.on||(x-w.x)**2+(z-w.z)**2>36){
   const load=w.load;Object.assign(w,fresh(),{on:true,x:x-f*.12,z:z-g*.12,load:w.on?0:load});
  }
  const dx=x-w.x,dz=z-w.z,d=Math.hypot(dx,dz);
  w.work+=speed*dt;
  if(d<.05&&w.work<.12)return 0;
  if(w.type===null){ // looked up once for each piece
   w.type=type??footing(x,z);
   w.nx=ground(x-1,z)-ground(x+1,z);w.nz=ground(x,z-1)-ground(x,z+1);w.nx/=2;w.nz/=2;
  }
  const slide=w.work/Math.max(.34,d),p=imprint(w.type,slide,dt>0?speed:0,w.load,print);
  // A single quick frame does not decide, the ground remembers the hardest moment of the piece.
  const dig=p.dig=Math.max(p.dig,w.most||0);w.most=dig;
  const heavy=dig>.03||p.sort===0&&p.press>0,seen=p.sort>=0&&(heavy||shown&&p.press>0&&(p.sort!==2&&p.sort!==1||all));
  const long=heavy||p.sort===3?.34:Math.min(.95,.4+.025*Math.abs(d/Math.max(dt,.001)));
  if(seen){
   if(w.open<0){w.open=next;next=(next+1)%LIMIT;if(!next)full=true}
   const turned=d>.06,ux=turned?dx/d:f,uz=turned?dz/d:g,side=speed>.5?Math.min(1,Math.abs(across)/Math.hypot(across,along,2)):0;
   const half=tyre*(1-.1*side)+p.wide,wide=half*PAD,ex=turned?x:x+f*.12,ez=turned?z:z+g*.12;
   const sideways=p.sort===0?Math.min(1,Math.abs(across)*.5):dig,o=w.open*4*SIZE,tone=w.type===1.5?1:0;
   if(w.sort!==p.sort||w.half===0){ // another ground, or the beginning of a mark
    w.lx=w.x+uz*wide;w.lz=w.z-ux*wide;w.rx=w.x-uz*wide;w.rz=w.z+ux*wide;
    w.half=wide;w.press=p.sort===0?p.press*.4:p.press;w.dig=sideways;w.sort=p.sort;
   }
   tip.lx=ex+uz*wide;tip.lz=ez-ux*wide;tip.rx=ex-uz*wide;tip.rz=ez+ux*wide;tip.half=wide;tip.along=w.along+Math.max(d,.05);tip.press=p.press;tip.dig=sideways;
   end(o,w,w,p.sort,half,tone);end(o+2*SIZE,tip,w,p.sort,half,tone);
   buffer.addUpdateRange(o,4*SIZE);buffer.needsUpdate=true;
   if(p.sort===TURF&&land.press){
    const bent=dig>.4?2:1;
    if(bent>w.bent||d>=long){w.bent=bent;land.press(w.x,w.z,ex,ez,half+(bent===2?.05:0),bent)}
   }
   if(d>=long){w.lx=tip.lx;w.lz=tip.lz;w.rx=tip.rx;w.rz=tip.rz;w.half=wide;w.press=p.press;w.dig=sideways}
  }else if(d>=long)w.sort=-1;
  const on=w.type;
  if(d>=long){
   w.load=carry(w.load,on,dig,d);
   w.x=x;w.z=z;w.along+=d;w.work=0;w.open=-1;w.type=null;w.bent=0;w.most=0;
  }
  return on>=2&&on<3?dig:0;
 }
 function car(id,c,shape,spec,dt,mine,types){
  let wheels=cars.get(id);if(!wheels)cars.set(id,wheels=[fresh(),fresh(),fresh(),fresh()]);
  if(Math.abs(c.speed)<.02&&!c.spin)return;
  const f=Math.sin(c.dir),g=-Math.cos(c.dir),back=c.speed<0?-1:1;
  rubbing(c,shape.axles,spec,rub);
  // In a straight line the rear wheels run in the marks of the front ones.
  const wide=Math.abs(c.slip||0)>.03||Math.abs(c.steer)>.05;
  for(let i=0;i<4;i+=shape.track===0?2:1){
   if(i<2&&c.body?.nose>.02){wheels[i]=fresh();continue} // up in the air, on one wheel
   const rear=i>>1,s=i&1?1:-1,k=shape.axles[rear],x=c.x-f*k-g*s*shape.track,z=c.z-g*k+f*s*shape.track;
   const along=now.along=rub[rear*2],across=now.across=rub[rear*2+1];now.x=x;now.z=z;now.f=f*back;now.g=g*back;
   const dig=wheel(wheels[i],dt,shape.track===0?.035:.105,rear===(back>0?1:0)||wide,mine||!light,types?.[i]);
   if(dig>.08)dirt.thrown(dt,x,z,f,g,along,across,dig,wheels[i]);
  }
 }
 return {
  /** `type` is one for the car, then each wheel looks for itself, or a list: front left, front right, rear left, rear right. */
  add(c,shape,type,dt=.016){if(shape?.axles)car('me',c,shape,c.spec||specs[c.kind],dt,true,Array.isArray(type)?type:null)},
  /** Opponents and friends near the camera. `shapeOf(id)` gives the model with its axles. */
  others(dt,list,shapeOf,camera,size){
   for(const o of list){
    const shape=!o.ghost&&shapeOf(o.id);if(!shape?.axles)continue;
    if(Math.hypot(o.x-camera.position.x,o.z-camera.position.z)>NEAR){cars.delete(o.id);continue}
    car(o.id,o,shape,o.spec||specs[o.kind],dt,false);
   }
   if(cars.size>list.length+1)for(const id of cars.keys())if(id!=='me'&&!list.some(o=>o.id===id))cars.delete(id);
   head.value=next;geo.setDrawRange(0,(full?LIMIT:next)*6);
   dirt.update(dt,size);
  },
  reset(){cars.delete('me')},
  clear(){next=0;full=false;cars.clear();geo.setDrawRange(0,0);dirt.clear()},
  get count(){return full?LIMIT:next},mesh
 };
}
