// A car model before and after the conversion, for tools/shot.mjs. Every query is one sheet of six views.
//   "model=.work/m4/m4.glb"           every part in a colour of its own, with a legend: name | material | triangles | from .. to
//   "model=.work/m4/m4.glb&plain"     the same in the model's own materials
//   "zebra=m4"                        stripes mirrored in the paint of data/cars/m4.bin. They must run on over a panel without steps
// `only=regex` shows only the parts whose "name | material" fits. `eye=x,y,z&at=x,y,z&fov=40` is one large view of your own.
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
let gl;
const file=async path=>{const r=await fetch('/file/'+path);if(!r.ok)throw Error('No '+path);return r.arrayBuffer()};
async function zebra(scene,kind){
 const d=await file('data/cars/'+kind+'.bin'),n=new DataView(d).getUint32(0,true),m=JSON.parse(new TextDecoder().decode(new Uint8Array(d,4,n))),b=d.slice(4+n);
 const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'varying vec3 n,p;void main(){n=normal;p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 n,p;void main(){vec3 r=reflect(normalize(p-cameraPosition),normalize(n));float a=atan(r.x,r.y)*16.,w=fwidth(a);gl_FragColor=vec4(vec3(smoothstep(-w,w,sin(a)))*.8+.1,1.);}'});
 for(const p of m.parts)if(/^(paint|carbon)$/.test(p.role)&&/^(body|cabin)$/.test(p.group)){
  const q=new Uint16Array(b,p.pos,p.count*3),P=new Float32Array(q.length),g=new T.BufferGeometry(),[at,c,bytes]=p.lods[0];
  q.forEach((v,i)=>P[i]=p.lo[i%3]+(p.hi[i%3]-p.lo[i%3])*v/65535);g.setAttribute('position',new T.BufferAttribute(P,3));
  g.setAttribute('normal',new T.BufferAttribute(new (p.normal16?Int16Array:Int8Array)(b,p.nor,p.count*3),3,true));
  g.setIndex(new T.BufferAttribute(new (bytes===2?Uint16Array:Uint32Array)(b,at,c),1));scene.add(new T.Mesh(g,mat));
 }
}
async function source(scene,path,only,plain){
 const {scene:model}=await new GLTFLoader().parseAsync(await file(path),''),parts=new Map();scene.add(model);model.updateMatrixWorld(true);
 model.traverse(o=>{
  if(!o.isMesh)return;
  const key=(/^object_/i.test(o.name)?o.parent.name+' '+o.name:o.name)+' | '+o.material.name;if(!only.test(key)){o.visible=false;return}
  if(!parts.has(key))parts.set(key,{color:new T.Color().setHSL(parts.size*.381966%1,.85,[.35,.55,.72][parts.size%3]),n:0,box:new T.Box3()});
  const p=parts.get(key);p.n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;p.box.expandByObject(o,true);
  if(!plain){const glass=/glass|window/i.test(key);o.material=new T.MeshLambertMaterial({color:p.color,side:T.DoubleSide,transparent:glass,opacity:glass?.35:1})}
 });
 const f=v=>v.toArray().map(x=>+x.toFixed(2)).join(' ');
 return [...parts].map(([k,p])=>['#'+p.color.getHexString(),k+' | '+Math.round(p.n)+' | '+f(p.box.min)+' .. '+f(p.box.max)]);
}
export async function render(q){
 const scene=new T.Scene();scene.background=new T.Color(0xffffff);scene.add(new T.HemisphereLight(0xffffff,0x777777,2.6));
 const sun=new T.DirectionalLight(0xffffff,1.6);sun.position.set(2,4,3);scene.add(sun);
 const legend=q.has('zebra')?(await zebra(scene,q.get('zebra')),[]):await source(scene,q.get('model'),new RegExp(q.get('only')||'.'),q.has('plain'));
 if(legend.length)await fetch('/log',{method:'POST',body:legend.map(l=>l[1]).join('\n')});
 const box=new T.Box3();scene.traverse(o=>{if(o.isMesh&&o.visible)box.expandByObject(o)});
 const c=box.getCenter(new T.Vector3()),r=box.getSize(new T.Vector3()).length()/2,look=(x,y,z)=>[c.clone().add(new T.Vector3(x,y,z).multiplyScalar(r*2.3)),c,34],xyz=k=>new T.Vector3(...q.get(k).split(',').map(Number));
 const own=q.has('eye'),views=own?[[xyz('eye'),q.has('at')?xyz('at'):c,Number(q.get('fov'))||40]]:[look(.55,.35,.8),look(-.55,.35,-.8),look(1,.12,0),look(0,.25,1),look(0,.25,-1),look(.05,1,0)];
 const cols=own?1:2,W=1600/cols,H=own?1000:500,h=Math.ceil(views.length/cols)*H,lines=Math.ceil(legend.length/3);
 gl??=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});gl.setPixelRatio(1);gl.setSize(1600,h);gl.setScissorTest(true);
 views.forEach(([e,t,fov],i)=>{
  const cam=new T.PerspectiveCamera(fov,W/H,r/400,r*20),x=i%cols*W,y=h-(1+Math.floor(i/cols))*H;cam.position.copy(e);cam.lookAt(t);
  gl.setViewport(x,y,W,H);gl.setScissor(x,y,W,H);gl.render(scene,cam);
 });
 const sheet=Object.assign(document.createElement('canvas'),{width:1600,height:h+lines*14+(lines?8:0)}),g=sheet.getContext('2d');
 g.fillStyle='#fff';g.fillRect(0,0,1600,sheet.height);g.drawImage(gl.domElement,0,0);g.font='11px Arial';
 legend.forEach(([color,text],i)=>{const x=Math.floor(i/lines)*533+4,y=h+4+i%lines*14;g.fillStyle=color;g.fillRect(x,y+1,14,11);g.fillStyle='#000';g.fillText(text,x+18,y+11,510)});
 return sheet;
}
