// Straujupītes Scania. Local -X is the nose, +Z the driver's side.
// Cache one set of meshes for successive deliveries. No per-frame geometry.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {contactShadow} from './car.js';
import {sample} from './shader-work.js';
import {brand} from './tanker-logo.js';

const white=0xeef2f4,black=0x14191f,grey=0x353c44,silver=0xa8b5be,glass=0x243849;
const paint=new T.MeshLambertMaterial({name:'Scania',vertexColors:true});
const lampOf=()=>new T.MeshBasicMaterial({name:'Scania lampa'}),brake=lampOf(),head=lampOf(),indicators=[lampOf(),lampOf()];
const printed=map=>new T.MeshLambertMaterial({name:'Scania uzraksts',map,transparent:true,depthWrite:false});
let model;
/** One corner of each kind for the scene, so that its shaders are there before the drive: the lamps have one that nothing else in the town uses. */
export const tankerSamples=()=>[paint,head,printed(new T.DataTexture(new Uint8Array(4),1,1))].map(m=>sample(m,m.name));

// Bake static pieces together by colour attribute, including the distant wheels.
function*shape(level){
 const pos=[],norm=[],rgb=[],near=level===0,coarse=level===2;
 function add(g,x,y,z,c){
  const color=new T.Color(c),{position:p,normal:n}=g.attributes;
  for(let i=0;i<(g.index?.count??p.count);i++){
   const k=g.index?g.index.getX(i):i;
   pos.push(x+p.getX(k),y+p.getY(k),z+p.getZ(k));
   norm.push(n.getX(k),n.getY(k),n.getZ(k));rgb.push(color.r,color.g,color.b);
  }
  g.dispose();
 }
 const box=(x,y,z,w,h,d,c,r)=>add(r&&!coarse?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,c);
 const disc=(x,y,z,r,d,c)=>add(new T.CylinderGeometry(r,r,d,near?24:coarse?6:12,1,true).rotateX(Math.PI/2),x,y,z,c);
 const cap=(x,y,z,r,c)=>add(new T.CircleGeometry(r,near?24:coarse?6:12).rotateY(z<0?Math.PI:0),x,y,z,c);
 box(0,.88,0,8.85,.56,2,grey);
 box(1.37,2.34,0,6.23,2.03,2.46,white,.43);
 box(-3.23,2,0,2.49,2.77,2.39,white,.22);
 box(-4.46,2.51,0,.13,1.08,2.28,glass,.064);
 box(-4.47,1.873,0,.084,.173,1.13,white);
 box(-4.45,.69,0,.22,.62,2.38,white,.08);
 box(-4.495,1.28,0,.09,1.04,1.53,black);
 for(const side of [-1,1]){
  yield;
  const panel=(x,y,w,h,d,c)=>box(x,y,side*d,w,h,.066,c);
  panel(-3.54,2.51,1.5,1.04,1.2,glass);
  box(-1.06,.806,side*.972,1.69,.815,.489,grey);
  box(3.92,1.13,side*.976,1.08,1.265,.63,white);
  if(side<0)box(-.74,1.05,-1,1.983,1.37,.6,white);
  for(const x of [-2.919,1.18,2.565]){
   disc(x,.56,side*1.04,.556,.432,black);
   cap(x,.56,side*1.26,.556,black);
   cap(x,.56,side*1.27,.369,silver);
   if(near){
    yield;
    add(new T.TorusGeometry(.608,.07,5,20,Math.PI),x,.565,side*1.21,x<0?white:grey);
    cap(x,.56,side*1.28,.15,grey);
    cap(x,.56,side*1.29,.125,silver);
   }
  }
  if(coarse)continue;
  panel(-4.17,2.64,.18,.64,1.43,black);
  panel(-2.87,1.77,.27,.078,1.21,black);
  panel(3.92,1.17,.18,.14,1.3,black);
  box(-4.55,.9,side*.975,.08,.28,.385,grey);
  box(4.5,.84,side*.91,.12,.23,.55,black);
  box(1.34,3.415,side*.87,5.95,.046,.046,silver);
  if(!near)continue;
  for(const x of [-1.6,.25,2.1,4.31])box(x,3.28,side*.87,.045,.28,.046,silver);
  for(const y of [2.28,3.05])box(-4.17,y,side*1.32,.07,.07,.32,black);
  for(const y of [.45,.69])box(-4.04,y,side*1.21,.46,.075,.15,grey);
  panel(-3.95,2.51,.051,1,1.229,black);
  panel(-3.17,1.46,2.08,.04,1.2,silver);
  panel(1.37,1.288,6.21,.166,1.12,black);
  for(const x of [-1.59,.18,3.49,4.31])panel(x,1.38,.13,.06,1.3,0xff9318);
  box(-4.55,2.13,.56*side,.03,.033,.88,black);
  box(-4.57,1.81,.94*side,.05,.14,.4,black);
 }
 yield;
 if(!coarse){
  box(-3.2,3.32,0,2.22,.33,2.32,white,.16);
  box(-4.49,3.08,0,.23,.19,2.45,grey);
  for(let i=0;i<6;i++)box(-4.556,1.74-i*.216,0,.06,.076,1.66-.08*i,white);
  for(const z of [.817,1.137])box(4.61,2.22,z,.047,2.52,.045,silver);
  for(let i=0;i<10;i++)box(4.61,1.19+i*.234,.977,.044,.039,.334,silver);
  box(4.51,.483,0,.17,.172,2.45,silver);
  for(const x of [-.9,1,2.9])add(new T.CylinderGeometry(.32,.32,.11,12),x,3.4,0,grey);
 }
 yield;
 const g=new T.BufferGeometry();
 for(const [key,data] of Object.entries({position:pos,normal:norm,color:rgb}))g.setAttribute(key,new T.Float32BufferAttribute(data,3));
 return new T.Mesh(g,paint);
}

function*build(){
 const root=new T.Group(),details=new T.Group(),badges=new T.Group(),wheels=[];
 const levels=[];for(const level of [0,1,2]){levels.push(yield*shape(level));yield}
 root.add(...levels,details,badges);
 function panel(group,x,y,z,w,h,ang,m){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),m);
  mesh.position.set(x,y,z);mesh.rotation.y=ang;group.add(mesh);
 }
 function*print(w,h,draw){
  yield;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');ctx.textAlign='center';draw(ctx);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return printed(map);
 }
 const logo=yield*print(1024,320,g=>{
  const image=new Image();
  image.onload=()=>{g.drawImage(image,0,0,1024,244);logo.map.needsUpdate=true};
  image.src=brand;
  g.fillStyle='#419938';g.font='bold 49px Arial';g.fillText('Degvielas vairumtirdzniecība',512,286,955);
  g.fillStyle='#129ac9';g.font='bold 30px Arial';g.fillText('• Dīzeļdegviela      • Benzīns      • Gāze',512,317);
 });
 const badge=yield*print(256,48,g=>{g.font='900 48px Arial';g.fillText('SCANIA',128,42)});
 panel(details,-4.525,1.876,0,.85,.155,-Math.PI/2,badge);
 panel(badges,4.495,2.32,-.06,1.5,.47,Math.PI/2,logo);
 const rim=yield*print(128,128,g=>{
  for(let i=0;i<10;i++){g.beginPath();g.arc(64+45*Math.cos(i*Math.PI/5),64+45*Math.sin(i*Math.PI/5),8,0,Math.PI*2);g.fill()}
 });
 const phone=yield*print(512,128,g=>{
  g.fillStyle='#129ac9';g.font='bold 45px Arial';g.fillText('www.straujupite.lv',256,50);g.fillText('Tālr. 8440',256,108);
 });
 panel(details,-.74,1.44,-1.31,1.72,.43,Math.PI,phone);
 panel(details,4.50,1.90,-.06,.96,.24,Math.PI/2,phone);
 const warning=yield*print(96,96,g=>{g.translate(48,48);g.rotate(Math.PI/4);g.fillStyle='#da2212';g.fillRect(-33,-33,66,66);g.rotate(-Math.PI/4);g.fillStyle='black';g.font='bold 38px Arial';g.fillText('3',0,14)});
 for(const s of [-1,1]){
  const a=s>0?0:Math.PI;
  panel(badges,1.025,2.535,s*1.239,5.27,1.48,a,logo);
  panel(details,4.06,2.76,s*1.24,.39,.39,a,warning);
  panel(details,-4.601,.885,s*.976,.31,.16,-Math.PI/2,head);
  panel(details,4.57,.84,s*.89,.33,.15,Math.PI/2,brake);
  const lamp=indicators[s>0?0:1];
  panel(details,-4.603,1.009,s*.976,.31,.049,-Math.PI/2,lamp);
  panel(details,4.57,.84,s*1.126,.115,.15,Math.PI/2,lamp);
  for(const x of [-2.919,1.18,2.565]){
   const w=new T.Group();w.position.set(x,.56,s*1.303);
   panel(w,0,0,0,.708,.708,a,rim);details.add(w);wheels.push(w);
  }
 }
 root.rotation.y=Math.PI/2;
 root.traverse(m=>{if(m.isMesh)m.userData.moves=m.receiveShadow=true});
 return {root,levels,wheels,details,badges};
}

/** The lorry, made in steps: at once it stopped the picture for 40 to 80 ms. */
export function*tankerSteps(ground,sky){
 const group=new T.Group(),{root,levels,wheels,details,badges}=model??=yield*build();
 group.name='Straujupītes Scania';group.rotation.order='YXZ';group.add(root);
 yield*contactShadow(group,[-4.5,4.5],1.22,{axles:[2.92,-1.18,-2.565],track:1.04});
 let blink=0,spin=0;
 return {group,release(){group.remove(root)},update(dt,c,away){
  const f=Math.sin(c.dir),g=-Math.cos(c.dir),y=(a,b)=>ground(c.x+f*a-g*b,c.z+g*a+f*b);
  const a=y(2.5,0),b=y(-2.5,0);
  group.position.set(c.x,(a+b)/2+.004,c.z);
  group.rotation.set(-Math.atan((a-b)/5),Math.PI-c.dir,Math.atan((y(0,-1)-y(0,1))/2));
  levels.forEach((m,i)=>m.visible=i===(away<65?0:away<160?1:2));
  levels[0].castShadow=away<55;badges.visible=away<160;details.visible=away<85;
  spin=(spin+c.speed*dt/.556)%(2*Math.PI);
  for(const w of wheels)w.rotation.z=spin;
  blink=(blink+dt)%.72;
  head.color.setHex(sky.night>.3?0xfffce4:0xd9e8ef);
  brake.color.setHex(c.braking?0xff3010:0xa91611);
  indicators.forEach((m,i)=>m.color.setHex(blink<.36&&(c.loose||c.signal===(i?1:-1))?0xffaa18:0x9b560c));
 }};
}
