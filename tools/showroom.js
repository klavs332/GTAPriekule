// Look at the actual driving model under a fixed lighting rig. This scene is
// independent of town streaming so it can also be used for small A/B captures.
import * as T from 'three';
import {makeCar} from '../src/cars.js';
import {texturesReady} from '../src/imported.js';
import {directionUV,probe,probeReady} from '../src/car-finish.js';
import {light} from '../src/device.js';
import {rivals} from '../src/rivals.js';
import {fresh,pack,surfaces} from '../src/stickers.js';
import asphalt from '../data/materials/asphalt_01.jpg';

// Show the same lightweight cars, colours and plates as the two career rivals.
const opponents={
 e91:{remote:true,color:'#7c858c',plate:'ĒRIKS'},
 e46t:{remote:true,color:'#0b0c0e',plate:'TOMASS'}
};

// Project the reflection panorama onto a finite dome and a horizontal road.
// Camera motion then has parallax, and the tyres stay on their contact patches.
async function surroundings(scene){
 const grain=await new T.TextureLoader().loadAsync(asphalt);
 grain.wrapS=grain.wrapT=T.RepeatWrapping;
 grain.anisotropy=8;
 const dome=new T.Mesh(new T.SphereGeometry(110,24,16),new T.ShaderMaterial({
  uniforms:{trees:{value:probe},grain:{value:grain}},side:T.BackSide,depthWrite:false,
  vertexShader:`
   varying vec3 ray;
   void main(){
    ray=position-cameraPosition;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 ray;
   uniform sampler2D trees,grain;
   ${directionUV}
   void main(){
    vec3 r=normalize(ray);
    float t=min(42.,cameraPosition.y/max(.0001,-r.y));
    vec3 p=cameraPosition+r*t;
    float distanceFromCar=length(p);
    // Keep distant verticals straight, even at bumper height.
    vec3 d=normalize(cameraPosition+42.*r-vec3(0.,1.54,0.));
    float blur=max(.55,log2(float(textureSize(trees,0).x)/1260.));
    vec3 rgb=radianceAt(trees,directionUV(d),blur);
    float tex=texture2D(grain,p.xz*.53).g-.312;
    float wear=texture2D(grain,p.xz*.103).g-.312;
    float dust=texture2D(grain,p.xz*.041).g-.312;
    float blend=1.-smoothstep(4.,13.,distanceFromCar);
    vec3 road=vec3(.144,.138,.131)*max(.29,1.+tex*9.4+wear*3.1+dust*2.7);
    // Soft shade from the canopy at the sides of the road.
    vec3 shade=normalize(vec3(p.x*.108+.31,.66,p.z*.124-.39));
    float surfaceVariation=radianceAt(trees,directionUV(shade),2.6).g;
    road*=.68+.68*smoothstep(.02,1.15,surfaceVariation);
    rgb=mix(rgb,road,blend);
    rgb=mix(rgb,vec3(dot(rgb,vec3(.27,.59,.14))),.20);
    rgb=1.-exp(-rgb*vec3(1.62,1.64,1.66));
    float edge=1.-dot(normalize(vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)),-r);
    gl_FragColor=vec4(rgb*max(.64,1.-edge*1.95),1.);
    #include <colorspace_fragment>
   }`
 }));
 dome.renderOrder=1;scene.add(dome);
 const shadow=new T.Mesh(new T.PlaneGeometry(24,24).rotateX(-Math.PI/2),
  new T.ShadowMaterial({opacity:.39,color:0x101a24,depthWrite:false}));
 shadow.receiveShadow=true;scene.add(shadow);
}
export async function makeStage(id='bmw',kit,plate,boss,stickers){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.04,144);
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.debug.onShaderError=(gl,p,v,f)=>{throw Error(gl.getShaderInfoLog(v)+' '+gl.getShaderInfoLog(f))};
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const sun=new T.DirectionalLight(0xfff1de,2.52);
 sun.position.set(5.1,9.3,-8);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-3.6,right:3.6,bottom:-3.6,top:3.6,near:.1,far:23});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.setScalar(1024);
 sun.shadow.normalBias=.012;sun.shadow.bias=-.00015;sun.shadow.radius=6;
 scene.add(new T.HemisphereLight(0xd8e8ff,0xd4c4ae,2.16),sun,sun.target);
 const car=makeCar(id,{phone:light,...!kit&&!boss&&opponents[id],kit,stickers,...plate&&{plate},...boss&&{color:boss.color,plate:boss.plate,livery:boss.livery}});
 scene.add(car.group);
 const paint=car.paint;
 await Promise.all([surroundings(scene),texturesReady(id),probeReady]);
 return {id,kit,plate,boss,stickers,car,canvas:renderer.domElement,dispose(){
  car.dispose();renderer.dispose();renderer.forceContextLoss();
 },draw({w,h,angle,height,distance,ty=.65,fov=26,steer=0,brake,lamps=.1,color,offset,target}){
  if(w!==renderer.domElement.width||h!==renderer.domElement.height)renderer.setSize(w,h,false);
  if(color&&paint)paint.set(color);
  car.update(0,0,steer,brake,false,0,lamps);
  camera.aspect=w/h;camera.fov=fov;camera.updateProjectionMatrix();
  const a=angle*Math.PI/180;
  camera.position.set(Math.sin(a)*distance,height,-Math.cos(a)*distance);
  const centre=offset??(-1.95*Math.sin(2*a)/distance);
  if(target){
   camera.position.x+=target[0];camera.position.z+=target[2];
   camera.lookAt(...target);
  }else camera.lookAt(centre*Math.cos(a),ty,.105+centre*Math.sin(a));
  renderer.render(scene,camera);
 }};
}

let stage;
// node tools/shot.mjs tools/showroom.js .work/photos "name=front&angle=38&w=1920&h=1080" "car=golf&kit=gti"
// "boss=velta": the car the boss of that race drives, as it is on the cards after him. See tools/bosu_auto.py.
export async function render(q){
 const boss=q.has('boss')?rivals(q.get('boss')).at(-1):undefined;
 const id=boss?.kind||q.get('car')||'bmw';
 const kit=boss?.kit||q.get('kit')||undefined;
 const plate=q.get('plate')||undefined;
 // stickers=[{"id":"la","on":"b","a":0,"b":62,...}]: what is left out is as on a new one, see src/stickers.js.
 const stickers=q.has('stickers')?pack(JSON.parse(q.get('stickers')).map(s=>({...fresh(s.id,surfaces.find(f=>f.id===(s.on||'b'))),...s}))):undefined;
 if(stage?.id!==id||stage.kit!==kit||stage.plate!==plate||stage.boss?.id!==boss?.id||stage.stickers!==stickers){
  stage?.dispose();
  stage=await makeStage(id,kit,plate,boss,stickers);
 }
 const n=(k,v)=>q.has(k)?Number(q.get(k)):v;
 stage.draw({w:n('w',1440),h:n('h',810),angle:n('angle',43),height:n('height',1.08),
  distance:n('distance',6.6),fov:n('fov',26),ty:n('ty',.65),color:q.has('paint')?'#'+q.get('paint'):null,
  offset:n('offset',undefined),steer:n('steer',0),brake:q.has('brake'),lamps:n('lamps',.1)});
 return stage.canvas;
}
