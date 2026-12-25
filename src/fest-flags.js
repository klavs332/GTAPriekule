// Strings of little flags over the closed streets of the festival, and the banner over the line. Two draw calls.
// Where they hang is in street-fest.js.
import * as T from 'three';
import {roadHeight} from './height.js';
import {pick} from './device.js';
import {kit,plainMaterial} from './instances.js';

const HIGH=5.4,SAG=.55,EACH=pick(.9,.7,.5,.42); // metres: the posts, how deep a string hangs, from flag to flag
const PAINT=[0xb8232f,0xf2efe6,0xf2b632,0x2f7f4f,0x2b6fb0];
function picture(){
 const canvas=document.createElement('canvas');canvas.width=pick(512,1024,1024);canvas.height=canvas.width/8;
 const c=canvas.getContext('2d');c.scale(canvas.width/1024,canvas.width/1024);
 c.fillStyle='#8e1b2b';c.fillRect(0,0,1024,128);c.fillStyle='#f6f1e4';c.fillRect(0,8,1024,5);c.fillRect(0,115,1024,5);
 c.textAlign='center';c.textBaseline='middle';c.font='800 74px Inter,Arial,sans-serif';c.fillText('IKARA SVĒTKI',512,67,700);
 // A wing on either side of the words.
 for(const s of [-1,1]){c.save();c.translate(512+s*400,66);c.scale(s,1);c.fillStyle='#f2b632';for(let i=0;i<4;i++){c.beginPath();c.moveTo(-44,-30+i*17);c.lineTo(62-i*20,-38+i*19);c.lineTo(48-i*20,-24+i*19);c.lineTo(-44,-19+i*17);c.fill()}c.restore()}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=pick(2,4,8,16);return map;
}
function build(flags){
 const height=roadHeight(),k=kit(),cloth=[],paint=[],colour=new T.Color();let sign=null;
 for(const {a,b,dir,sign:named} of flags){
  const ya=height(...a),yb=height(...b),n=Math.max(4,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/EACH));
  for(const [[x,z],y] of [[a,ya],[b,yb]])k.rod(.045,[x,y-.3,z],[x,y+HIGH+.1,z],0xd8d6cf,6);
  const at=t=>[a[0]+(b[0]-a[0])*t,ya+(yb-ya)*t+HIGH-SAG*4*t*(1-t),a[1]+(b[1]-a[1])*t];
  for(let i=0;i<n;i++){
   const p=at(i/n),q=at((i+1)/n),m=p.map((v,j)=>(v+q[j])/2);k.rod(.008,p,q,0x3a3a38,3);
   const l=.42,u=p.map((v,j)=>m[j]+(v-m[j])*l*2*.9),w=q.map((v,j)=>m[j]+(v-m[j])*l*2*.9);
   cloth.push(...u,...w,m[0]+Math.sin(dir)*.05*Math.sin(i*2.3),m[1]-.36,m[2]-Math.cos(dir)*.05*Math.sin(i*2.3));
   colour.set(PAINT[i%PAINT.length]);for(let j=0;j<3;j++)paint.push(colour.r,colour.g,colour.b);
  }
  if(named)sign={x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,y:(ya+yb)/2+HIGH-.95,dir,wide:Math.hypot(b[0]-a[0],b[1]-a[1])*.86};
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(cloth,3));g.setAttribute('color',new T.Float32BufferAttribute(paint,3));g.computeVertexNormals();
 return {posts:k.done(),cloth:g,sign};
}
export function festFlags(scene){
 const add=(m,name)=>{const mesh=new T.Mesh(new T.BufferGeometry(),m);mesh.name=name;mesh.visible=false;mesh.castShadow=true;scene.add(mesh);return mesh};
 const posts=add(plainMaterial(),'fest-posts'),cloth=add(plainMaterial(),'fest-flags'),front=new T.PlaneGeometry(1,1/8);
 let shown=null,banner=null;
 /** `shut` from street-fest.js, or null. */
 return shut=>{
  if(shut===shown)return;
  shown=shut;posts.visible=cloth.visible=!!shut;if(banner)banner.visible=!!shut;if(!shut)return;
  posts.geometry.dispose();cloth.geometry.dispose();const made=build(shut.flags);posts.geometry=made.posts;cloth.geometry=made.cloth;
  if(!banner){
   // Two sides, so that the words read right from both.
   const m=new T.MeshStandardMaterial({map:picture(),roughness:.9});banner=new T.Group();for(const s of [0,1]){const p=new T.Mesh(front,m);p.rotation.y=s*Math.PI;p.position.z=s?-.02:.02;p.castShadow=!s;banner.add(p)}banner.name='fest-banner';scene.add(banner);
  }
  banner.visible=!!made.sign;if(made.sign){const {x,y,z,dir,wide}=made.sign;banner.position.set(x,y,z);banner.rotation.y=-dir;banner.scale.set(wide,wide,1)}
 };
}
