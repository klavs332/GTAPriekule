// Things of the later scenes: the old bonnet with the list in chalk, keys, a stool, a big screen, fire. Metres, y is up.
import * as T from 'three';
import {enamel} from '../car.js';
export const own=m=>{m.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=o.userData.moves=true}});return m};
const mesh=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);return o};
/** A picture drawn by hand; draw(g,w,h) may be called again with redraw(). */
export function picture(w,h,draw,glow=true){
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;let was='';
 const redraw=(...a)=>{const now=JSON.stringify(a);if(now===was)return;was=now;g.clearRect(0,0,w,h);draw(g,w,h,...a);map.needsUpdate=true};
 return {map,redraw,material:glow?new T.MeshBasicMaterial({map}):null};
}
export const NAMES=['BARONS','KLĀVS','GATIS','E.Z','ĒRIKS + TOMASS','ANDA','EDUARDS','VELTA','ARVĪDS'];
/** The list on an old bonnet, 1.30 m wide and .95 high, facing +z. show({wiped,rings,crossed}): how far Arvīds is wiped off, the rings round Gatis, the line through Klāvs. */
export function board(){
 const group=new T.Group(),p=picture(1040,760,(g,w,h,wiped,rings,crossed,stage)=>{
  const rust=g.createLinearGradient(0,0,w,h);rust.addColorStop(0,'#1c211f');rust.addColorStop(1,'#262a27');g.fillStyle=rust;g.fillRect(0,0,w,h);
  for(let i=0;i<150;i++){const x=(i*263)%w,y=(i*491)%h;g.globalAlpha=.10+.12*((i*.37)%1);g.fillStyle=['#7a3f1c','#0c0f0e','#8d5a34','#3f4743'][i%4];g.beginPath();g.ellipse(x,y,5+(i*17)%46,3+(i*7)%16,i,0,7);g.fill()}
  g.globalAlpha=1;g.strokeStyle='#0c0f0e';g.lineWidth=8;g.beginPath();g.moveTo(90,h);g.lineTo(170,30);g.moveTo(w-90,h);g.lineTo(w-170,30);g.stroke();
  const chalk=(f)=>{for(const [dx,dy,a] of [[0,0,.85],[1.6,.8,.35],[-1.2,1.4,.3]]){g.save();g.translate(dx,dy);g.globalAlpha=a;f();g.restore()}};
  g.fillStyle=g.strokeStyle='#e9e7de';g.lineCap='round';g.textBaseline='middle';
  chalk(()=>{g.font='italic bold 58px "Segoe Print","Comic Sans MS",cursive';g.textAlign='center';g.fillText('MELNAIS SARAKSTS',w/2,58);g.lineWidth=4;g.beginPath();g.moveTo(180,94);g.lineTo(w-190,90);g.stroke()});
  NAMES.forEach((n,i)=>{const y=142+i*69,gone=n==='ARVĪDS'?wiped:0,out=stage>=2?i>1:false;chalk(()=>{g.globalAlpha*=(1-gone)*(out?.30:1);g.font='bold '+(i===0?60:52)+'px "Segoe Print","Comic Sans MS",cursive';g.textAlign='left';g.fillText('#'+(i+1),200+((i*13)%9),y);g.fillText(n,320+((i*7)%11),y+((i*5)%6)-3)});
   if(gone){g.globalAlpha=.16*gone;g.beginPath();g.ellipse(470,y,230,34,.02,0,7);g.fill();g.globalAlpha=1}
   if(out||n==='KLĀVS'&&crossed>0){const k=out?1:crossed;chalk(()=>{g.lineWidth=out?5:9;g.globalAlpha*=out?.35:1;g.beginPath();g.moveTo(190,y+6);g.lineTo(190+(n.length*36+170)*k,y-7*k+2);g.stroke()})}});
  for(let r=0;r<2;r++){const k=Math.max(0,Math.min(1,rings-r));if(k>0)chalk(()=>{g.lineWidth=8;g.beginPath();g.ellipse(418+r*6,142+2*69+r*3,150+r*14,41+r*8,-.03-r*.03,-2.2,-2.2+6.5*k);g.stroke()})}
 },false);
 const shape=new T.Shape();shape.moveTo(-.65,-.47);shape.quadraticCurveTo(0,-.53,.65,-.47);shape.lineTo(.57,.40);shape.quadraticCurveTo(0,.50,-.57,.40);shape.closePath();
 const g=new T.ExtrudeGeometry(shape,{depth:.028,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2,curveSegments:14}),q=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<q.count;i++){uv.setXY(i,q.getX(i)/1.32+.5,(q.getY(i)+.01)/1.0+.5);q.setZ(i,q.getZ(i)-.10*(q.getX(i)/.65)**2)}g.computeVertexNormals();
 const m=enamel(0xffffff,30,0x2a2a2a);m.map=p.map;group.add(new T.Mesh(g,m));own(group);
 const api={group,show(wiped=0,rings=0,crossed=0,stage=0){p.redraw(+wiped.toFixed(2),+rings.toFixed(2),+crossed.toFixed(2),stage)},
  /** A point of the board, for a hand: 0..1 across and down the picture. */
  point:(u,v,out=.05)=>{const x=(u-.5)*1.32;return new T.Vector3(x,.49-v,.04-.10*(x/.65)**2+out).applyMatrix4(group.matrix)}};
 group.updateMatrix();api.show();return api;
}
export function chalkStick(){return own(new T.Mesh(new T.CylinderGeometry(.0065,.0065,.07,10),enamel(0xf0eee4,8,0x222222)))}
/** Car keys on a ring, 9 cm. */
export function keys(color=0x111215){
 const g=new T.Group(),steel=enamel(0xa3a6a8,170,0xffffff),black=enamel(color,70,0x4a4a4a);
 g.add(mesh(new T.TorusGeometry(.014,.0013,6,22),steel),mesh(new T.CapsuleGeometry(.0125,.020,6,14).scale(1,1,.45),black,.004,-.034,0,0,0,.12),mesh(new T.BoxGeometry(.0085,.034,.0024),steel,.007,-.073,0,0,0,.12),mesh(new T.BoxGeometry(.020,.036,.003),enamel(0x7c1712,60,0x55504a),-.018,-.030,.002,0,.2,-.5));
 return own(g);
}
export function stool(){
 const g=new T.Group(),steel=enamel(0x55595c,90,0x888888);g.add(mesh(new T.CylinderGeometry(.17,.17,.045,26),enamel(0x3a1512,40,0x443330),0,.50,0));
 for(let i=0;i<4;i++){const a=i*Math.PI/2+.78;g.add(mesh(new T.CylinderGeometry(.011,.011,.52,8),steel,Math.cos(a)*.145,.245,Math.sin(a)*.145,Math.sin(a)*.16,0,-Math.cos(a)*.16))}
 g.add(mesh(new T.TorusGeometry(.15,.008,6,28).rotateX(Math.PI/2),steel,0,.19,0));return own(g);
}
/** The rag of a mechanic, hung over a hand: its fold is at the origin and runs along x. swing(t) moves its ends. */
export function rag(){
 const g=new T.PlaneGeometry(.15,.34,12,22),q=g.attributes.position,home=q.array.slice(),m=enamel(0x8d3a2c,6,0x120c0a);m.side=T.DoubleSide;const o=own(new T.Mesh(g,m));o.frustumCulled=false;
 return {group:o,swing(t){for(let i=0;i<q.count;i++){const x=home[i*3],s=home[i*3+1]+.03,d=Math.abs(s),k=Math.min(1,d/.05);
  // Over the hand, then down on both sides of it in folds that narrow.
  q.setXYZ(i,x*(1-.35*Math.min(1,d/.15))+.006*Math.sin(s*31+1),.012-.5*k*k*.05-Math.max(0,d-.05)*.94+.004*Math.sin(x*70+s*12),Math.sign(s)*(.020*Math.sin(Math.PI/2*k)+.010*Math.sin(x*62+Math.sign(s)*2)*Math.min(1,d/.08))+.05*Math.max(0,d-.05)*Math.sin(t*4.3))}q.needsUpdate=true;g.computeVertexNormals()}};
}
/** A plain box of wood, for a counter or a table. */
export function table(w=1.1,h=.92,d=.5,color=0x7a5a38){const g=new T.Group(),m=enamel(color,16,0x1c1812),dark=enamel(0x4a3622,10,0x100d0a);g.add(mesh(new T.BoxGeometry(w,.04,d),m,0,h-.02,0));for(const s of [-1,1]){g.add(mesh(new T.BoxGeometry(.05,h-.04,d-.06),dark,s*(w/2-.06),(h-.04)/2,0))}g.add(mesh(new T.BoxGeometry(w-.1,h*.45,.02),m,0,h*.62,-d/2+.05));return own(g)}
export function money(n=5){const g=new T.Group(),p=picture(256,136,(c,w,h)=>{c.fillStyle='#b9c4a9';c.fillRect(0,0,w,h);c.fillStyle='#7d9a77';c.fillRect(10,10,w-20,h-20);c.fillStyle='#e6e4cf';c.fillRect(150,22,80,92);c.fillStyle='#4d6b4c';c.font='bold 52px Arial';c.fillText('100',22,86)},false);p.redraw();const m=enamel(0xffffff,10,0x111111);m.map=p.map;for(let i=0;i<n;i++)g.add(mesh(new T.PlaneGeometry(.147,.077).rotateX(-Math.PI/2),m,.012*Math.sin(i*3),.002+.0012*i,.01*Math.cos(i*5),0,(i-2)*.13,0));for(const o of g.children)o.material.side=T.DoubleSide;return own(g)}
/** A screen of light on a wall. */
export function beam(w,h,p){const m=p.material;m.transparent=true;m.opacity=.92;m.depthWrite=false;m.polygonOffset=true;m.polygonOffsetFactor=-3;const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.renderOrder=3;return o}
/** Flames: a few ribbons that lick upwards. burn(t,strength). */
export function fire(n=16,size=1){
 const p=picture(128,256,(g,w,h)=>{const a=g.createRadialGradient(w/2,h*.78,4,w/2,h*.66,h*.62);a.addColorStop(0,'rgba(255,246,190,.95)');a.addColorStop(.25,'rgba(255,186,60,.85)');a.addColorStop(.55,'rgba(236,84,14,.5)');a.addColorStop(1,'rgba(120,20,0,0)');g.fillStyle=a;g.beginPath();g.moveTo(w*.5,4);g.bezierCurveTo(w*.62,h*.3,w*.98,h*.5,w*.8,h*.86);g.quadraticCurveTo(w*.5,h*1.04,w*.2,h*.86);g.bezierCurveTo(w*.02,h*.5,w*.44,h*.36,w*.5,4);g.fill()});p.redraw();
 const s=picture(128,128,(g,w)=>{const a=g.createRadialGradient(w/2,w/2,4,w/2,w/2,w/2);a.addColorStop(0,'rgba(26,24,23,.62)');a.addColorStop(1,'rgba(26,24,23,0)');g.fillStyle=a;g.fillRect(0,0,w,w)});s.redraw();
 const group=new T.Group(),flame=new T.SpriteMaterial({map:p.map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}),smoke=[];
 const tongues=Array.from({length:n},(_,i)=>{const o=new T.Sprite(flame.clone());group.add(o);return {o,i}});
 for(let i=0;i<14;i++){const o=new T.Sprite(new T.SpriteMaterial({map:s.map,transparent:true,depthWrite:false}));o.renderOrder=5;group.add(o);smoke.push(o)}
 return {group,burn(t,k=1){group.visible=k>.01;for(const {o,i} of tongues){const u=(t*(1.1+.5*((i*.37)%1))+i*.618)%1,a=i*2.4,r=.42*size*Math.sqrt(((i*.71)%1));o.position.set(Math.cos(a)*r*1.4,(.10+u*.62)*size*k,Math.sin(a)*r);const w=(.42+.2*Math.sin(t*9+i*3))*size*k*(1-u*.55);o.scale.set(w,w*2.1,1);o.material.opacity=Math.sin(Math.PI*Math.min(1,u*1.05))*.9*Math.min(1,k*1.5);o.material.rotation=.18*Math.sin(t*5+i*2)}
  smoke.forEach((o,i)=>{const u=(t*.22+i/14)%1;o.position.set((.25+u*1.7)*size*Math.sin(i*1.9)*.35+u*.9*size,(.6+u*3.4)*size,Math.cos(i*2.7)*.25*size*(1+u));o.scale.setScalar((.5+u*2.1)*size*Math.sqrt(k));o.material.opacity=.55*Math.sin(Math.PI*Math.min(1,u+.06))*k})}};
}
/** A cover of black cloth over a car, pulled off to one side: pull(0..1). `size` [wide,high,long]. */
export function cover([w,h,l]=[1.78,1.46,4.2]){
 const g=new T.PlaneGeometry(1,1,34,58).rotateX(-Math.PI/2),q=g.attributes.position,home=q.array.slice(),m=new T.MeshStandardMaterial({color:0x101114,roughness:.72,side:T.DoubleSide}),o=new T.Mesh(g,m);o.frustumCulled=false;own(o);
 const top=(x,z)=>{const nose=T.MathUtils.smoothstep(-z,.75,1.35),tail=T.MathUtils.smoothstep(z,1.55,2.0);return h*(1-.38*nose-.28*tail)};
 /** Where the bit `u`,`v` of the cloth is, -.5..+.5 across and from the bonnet to the boot. */
 const place=(k,u,v)=>{const z=v*(l+.5),wide=w/2+.05,s=u*2.6*wide+0,over=Math.max(0,Math.abs(s)-wide);let x=Math.sign(s)*Math.min(Math.abs(s),wide)+Math.sign(s)*.04*Math.sin(z*7+u*9),y=Math.max(.06,top(x,z)-over*1.05-.05*(Math.abs(s)/wide)**2);const ends=Math.max(0,Math.abs(z)-l/2);y=Math.max(.06,y-ends*3.5);
   // It runs off over the bonnet, folding up as it goes.
   const e=T.MathUtils.smoothstep(k*1.5-(z+l/2)/l*.5,0,1);x*=1-.55*e;const Z=z*(1-e)+(-l/2-1.0+.14*Math.sin(u*9+v*13))*e;y=y*(1-e)+(.10+.24*Math.abs(Math.sin(u*11+v*17)))*e+.5*Math.sin(Math.PI*e);return [x,y,Z]};
 return {group:o,place,pull(k){o.visible=k<.995;const a=q.array;for(let i=0;i<q.count;i++)a.set(place(k,home[i*3],home[i*3+2]),i*3);q.needsUpdate=true;g.computeVertexNormals()}};
}
/** A crowbar of light for the inside of a phone: the screen in the hand of an actor. */
export function screenOn(device,p){const s=device.children[1];s.material=p.material||new T.MeshBasicMaterial({map:p.map});return device}
// --- pieces of the recordings, pictures of our own scenes: 8 in a second, 12 in a row
import tape from './frames/video.jpg';
const [FW,FH,ROW]=[232,116,12];export const PIECES={window:[0,56],roll:[56,28]};
let reel=null;const reelReady=()=>reel??=new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=tape});
/** A screen on which a recording runs. `draw(g,w,h,frame,...)` with frame(n,x,y,w,h). Await it in props(). */
export async function screen(w,h,draw){
 const film=await reelReady();
 return picture(w,h,(g,W,H,...a)=>draw(g,W,H,(n,x=0,y=0,ww=W,hh=H,[u,v,k,l]=[0,0,1,1])=>{n=Math.floor(n);g.drawImage(film,(n%ROW+u)*FW+1,(Math.floor(n/ROW)+v)*FH+1,FW*k-2,FH*l-2,x,y,ww,hh)},...a));
}
/** The number of the picture `t` seconds into a piece. */
export const frameOf=(name,t)=>{const [a,n]=PIECES[name];return a+Math.max(0,Math.min(n-1,Math.floor(t*8)))};
/** A phone whose screen is `p`, held upright unless `lying`. */
export function phoneWith(make,p,sticker='',lying=true){const d=make(sticker,{lying});d.children[1].material.dispose();d.children[1].material=p.material;return d}
