// The things people hold in the cutscenes: a bottle of beer with its cap, the yellow metal lighter with one
// scratched corner, a phone, and the soft shade under what lies or leans somewhere. Metres, y is up.
import * as T from 'three';
import {enamel} from '../car.js';

const own=m=>{m.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=o.userData.moves=true}});return m};
const paper=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
const clamp01=v=>Math.max(0,Math.min(1,v)),mix=(a,b,t)=>a+(b-a)*t;
const lathe=(list,n=26)=>new T.LatheGeometry(list.map(([r,y])=>new T.Vector2(r,y)),n);

/** Half a litre, 24 cm. Its middle is at the origin, the neck looks up. {group,cap,beer} */
export function bottle(){
 const group=new T.Group(),glass=enamel(0x9a4c14,150,0xe8d7bc),inner=enamel(0x5a2a08,30,0x302010);
 glass.transparent=true;glass.opacity=.80;glass.emissive?.set(0x2a1204);inner.emissive?.set(0x241004);
 const body=new T.Mesh(lathe([[0,-.120],[.029,-.120],[.0325,-.116],[.0330,-.108],[.0330,.018],[.0318,.034],[.0265,.054],[.0190,.072],[.0150,.088],[.0136,.108],[.0136,.112],[.0152,.114],[.0152,.119],[.0125,.1205],[.0105,.1205],[.0105,.100]]),glass);
 const beer=new T.Mesh(lathe([[0,-.112],[.029,-.110],[.0300,-.100],[.0300,.016],[.0285,.033],[.0235,.053],[.0160,.071],[.0118,.082],[0,.082]],18),inner);
 const label=new T.Mesh(new T.CylinderGeometry(.0334,.0334,.074,30,1,true),enamel(0xffffff,14,0x181818));
 label.material.map=paper(512,192,(g,w,h)=>{
  g.fillStyle='#d9c48c';g.fillRect(0,0,w,h);g.fillStyle='#7a1512';g.fillRect(0,14,w,10);g.fillRect(0,h-24,w,10);
  for(const x of [w*.25,w*.75]){g.fillStyle='#7a1512';g.textAlign='center';g.font='bold 46px Georgia,serif';g.fillText('GAISMAS',x,88);g.font='italic 27px Georgia,serif';g.fillStyle='#2e2413';g.fillText('gaišais alus',x,124);g.font='16px Georgia,serif';g.fillText('0,5 l · alk. 5,2 %',x,150)}
  g.globalAlpha=.2;for(let i=0;i<60;i++){g.fillStyle=i%2?'#fff':'#5a4320';g.fillRect((i*137)%w,(i*71)%h,1+i%4,8+i%17)}
 });
 label.position.y=-.045;
 const collar=new T.Mesh(new T.CylinderGeometry(.0148,.0186,.017,24,1,true),enamel(0xd9c48c,14,0x181818));collar.position.y=.080;
 const cap=crown();cap.position.y=.1195;
 // Cold out of the cool box: drops on the glass.
 const drops=new T.InstancedMesh(new T.SphereGeometry(.0011,6,4),enamel(0x8d8f8c,240,0xffffff),70),m=new T.Matrix4();
 for(let i=0;i<70;i++){const a=i*2.39996,y=-.004+.056*((i*.618)%1)-(i%3?0:.105),r=y>.018?.033-(y-.018)*.36:.0335,s=.6+1.1*((i*.377)%1);m.makeScale(s,s*1.25,s*.7).setPosition(Math.sin(a)*r,y,Math.cos(a)*r);drops.setMatrixAt(i,m)}
 group.add(beer,body,label,collar,cap,drops);own(group);drops.castShadow=beer.castShadow=false;drops.frustumCulled=false;body.renderOrder=3;
 return {group,cap,beer};
}
/** The cap alone, 26 mm across. */
export function crown(){
 const n=84,g=new T.CylinderGeometry(.0128,.0152,.0062,n,1),p=g.attributes.position;
 for(let i=0;i<p.count;i++)if(p.getY(i)<0){const k=1+.05*Math.sign(Math.sin(Math.atan2(p.getX(i),p.getZ(i))*21));p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}
 g.computeVertexNormals();return own(new T.Mesh(g,enamel(0x8c1a14,120,0x9a8a80)));
}
/** A petrol lighter of yellow metal, 57 mm, one corner scratched to the brass. Its middle is at the origin. {group,lid} */
export function lighter(){
 const group=new T.Group(),w=.038,h=.036,d=.013,top=.020;
 const side=paper(256,384,(g,W,H)=>{
  g.fillStyle='#e0a30c';g.fillRect(0,0,W,H);
  const shine=g.createLinearGradient(0,0,W,H);shine.addColorStop(0,'#fff3');shine.addColorStop(.5,'#0000');shine.addColorStop(1,'#0003');g.fillStyle=shine;g.fillRect(0,0,W,H);
  g.lineCap='round';for(let i=0;i<34;i++){const x=(i*83)%W,y=(i*131)%H;g.strokeStyle=i%3?'#8a620622':'#fff2';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+18-(i*7)%36,y+26);g.stroke()}
  // The corner that went along the asphalt.
  g.beginPath();g.moveTo(W,H);g.lineTo(W-74,H);g.lineTo(W-62,H-14);g.lineTo(W-44,H-20);g.lineTo(W-36,H-40);g.lineTo(W-16,H-50);g.lineTo(W-10,H-74);g.lineTo(W,H-80);g.closePath();g.fillStyle='#7d6f52';g.fill();
  for(let i=0;i<30;i++){g.strokeStyle=['#d9d2bd','#5c5341','#b8a55e'][i%3];g.lineWidth=1+i%3;g.beginPath();g.moveTo(W-4-i*3.4,H);g.lineTo(W,H-4-i*3.6);g.stroke()}
 });
 const mat=enamel(0xffffff,190,0xc9b68a);mat.map=side;const chrome=enamel(0x9b9da0,220,0xffffff);
 const block=(H,y)=>{
  const s=new T.Shape(),r=.0045,x=w/2,z=d/2;s.moveTo(-x+r,-z);s.lineTo(x-r,-z);s.quadraticCurveTo(x,-z,x,-z+r);s.lineTo(x,z-r);s.quadraticCurveTo(x,z,x-r,z);s.lineTo(-x+r,z);s.quadraticCurveTo(-x,z,-x,z-r);s.lineTo(-x,-z+r);s.quadraticCurveTo(-x,-z,-x+r,-z);
  const g=new T.ExtrudeGeometry(s,{depth:H-.0016,bevelEnabled:true,bevelThickness:.0008,bevelSize:.0008,bevelSegments:2,curveSegments:5}).rotateX(-Math.PI/2).translate(0,-H/2+.0008,0),q=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<q.count;i++)uv.setXY(i,q.getX(i)/w+.5,(q.getY(i)+y+.0285)/.057);
  return new T.Mesh(g,mat);
 };
 const body=block(h,-.0105);body.position.y=-.0105;
 const lid=new T.Group(),cover=block(top,.0185);cover.position.set(w/2,.0185-.0078,0);lid.position.set(-w/2,.0078,0);lid.add(cover);
 const hinge=new T.Mesh(new T.CylinderGeometry(.0016,.0016,.010,8).rotateX(Math.PI/2),chrome);hinge.position.set(-w/2-.0005,.0078,0);
 const chimney=new T.Mesh(new T.BoxGeometry(.026,.015,.0105),chrome);chimney.position.y=.0135;
 group.add(body,lid,hinge,chimney);own(group);return {group,lid};
}
/** Somebody's phone, its back with a sticker. Stands upright, the screen looks to +Z. */
export function phone(sticker='',{lying=true}={}){
 const w=lying?.158:.076,h=lying?.076:.158,group=new T.Group();
 group.add(new T.Mesh(new T.BoxGeometry(w,h,.0085),enamel(0x15171a,120,0x777777)));
 const glow=new T.Mesh(new T.PlaneGeometry(w-.006,h-.006),new T.MeshBasicMaterial({color:0x6d7c86}));glow.position.z=.0045;group.add(glow);
 const lens=new T.Mesh(new T.CylinderGeometry(.0055,.0055,.0024,16).rotateX(Math.PI/2),enamel(0x050608,240,0xffffff));lens.position.set(-w/2+.016,h/2-.016,-.0050);group.add(lens);
 const lamp=new T.Mesh(new T.CircleGeometry(.0032,12).rotateY(Math.PI),new T.MeshBasicMaterial({color:0xffffff}));lamp.position.set(-w/2+.031,h/2-.016,-.0046);group.add(lamp);
 if(sticker){
  const s=new T.Mesh(new T.PlaneGeometry(.070,.034).rotateY(Math.PI),enamel(0xffffff,10,0x111111));s.position.set(-.022,-.010,-.0046);s.rotation.z=.07;
  s.material.map=paper(280,136,(g,W,H)=>{g.fillStyle='#e9e6dc';g.fillRect(0,0,W,H);g.strokeStyle='#1d2a6b';g.lineWidth=9;g.strokeRect(9,9,W-18,H-18);g.fillStyle='#10131a';g.font='bold 92px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(sticker,W/2,H/2+6);g.fillStyle='#e9e6dc';for(let i=0;i<9;i++)g.fillRect((i*67)%W,(i*41)%H,22,3)});
  group.add(s);
 }
 return own(group);
}
/** The soft dark place where something touches. Lies flat, `strength` 0..1. */
export function shade(w,d,strength=.6){
 shade.map??=paper(64,64,(g,W)=>{const r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'#000');r.addColorStop(.45,'#000a');r.addColorStop(1,'#0000');g.fillStyle=r;g.fillRect(0,0,W,W)});
 const m=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:shade.map,transparent:true,opacity:strength,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 m.renderOrder=4;return m;
}

/**
 * Cuts the driver's door out of the body of a car that is otherwise closed. `box` [front,rear,sill] in the metres of the
 * car, which looks to -Z. {open(angle), dispose()}: dispose() leaves the car as it was.
 */
export function carDoor(auto,{front=-.62,rear=.42,sill=.24,wide=.48}={}){
 const hinge=new T.Group(),undo=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),m=new T.Matrix4();
 auto.group.updateWorldMatrix(true,true);const home=new T.Matrix4().copy(auto.chassis.matrixWorld).invert();
 hinge.position.set(-.80,0,front);auto.chassis.add(hinge);
 const meshes=[];auto.chassis.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.userData.contactShadow&&o.geometry.index&&o.material&&!Array.isArray(o.material))meshes.push(o)});
 for(const o of meshes){
  if(o.parent===hinge)continue;
  const g=o.geometry,p=g.attributes.position,index=g.index,stay=[],go=[];m.multiplyMatrices(home,o.matrixWorld);
  for(let i=0;i<index.count;i+=3){
   const t=[index.getX(i),index.getX(i+1),index.getX(i+2)];
   a.fromBufferAttribute(p,t[0]).applyMatrix4(m);b.fromBufferAttribute(p,t[1]).applyMatrix4(m);c.fromBufferAttribute(p,t[2]).applyMatrix4(m);
   const x=(a.x+b.x+c.x)/3,y=(a.y+b.y+c.y)/3,z=(a.z+b.z+c.z)/3;
   // The glass of the door leans in with the pillar, the frame of the windscreen stays.
   const inner=wide-Math.max(0,y-.95)*.12,screen=y>.95?front+(y-.95)*1.25:front;
   (x<-inner&&y>sill&&y<1.36&&z>screen&&z<rear?go:stay).push(...t);
  }
  if(!go.length)continue;
  const whole=g.index;g.setIndex(stay);undo.push(()=>g.setIndex(whole));
  const part=new T.BufferGeometry();for(const [n,v] of Object.entries(g.attributes))part.setAttribute(n,v);part.setIndex(go);
  const leaf=new T.Mesh(part,o.material);leaf.matrixAutoUpdate=false;leaf.matrix.makeTranslation(.80,0,-front).multiply(m);leaf.castShadow=o.castShadow;leaf.receiveShadow=true;leaf.userData.moves=true;leaf.renderOrder=o.renderOrder;leaf.frustumCulled=false;hinge.add(leaf);
 }
 // The inside of the door and the dark behind it.
 const card=new T.Mesh(new T.BoxGeometry(.05,.62,rear-front-.05),enamel(0x202225,14,0x181818));card.position.set(.045,.60,(rear-front)/2);card.castShadow=card.userData.moves=true;hinge.add(card);
 return {hinge,parts:hinge.children.length-1,open(angle){hinge.rotation.y=-angle},dispose(){for(const f of undo)f();hinge.removeFromParent();card.geometry.dispose();card.material.dispose()}};
}

/** The crate of the story: twenty places, one handle broken off and tied up with two yellow cable ties. Its middle is at the origin, that handle looks to +X. */
export function crate(bottles=20){
 const group=new T.Group(),W=.40,D=.30,H=.24,red=enamel(0x8f1d14,40,0x3a2a24),dark=enamel(0x4c0f0a,20,0x1c1210),tie=enamel(0xf2c500,60,0x6a5a20);
 const box=(w,h,d,x,y,z,m=red)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);group.add(o);return o};
 box(W,.012,D,0,-H/2+.006,0,dark);
 for(const s of [-1,1]){
  box(W,H*.62,.012,0,-H*.19,s*(D/2-.006));box(W,.026,.018,0,H/2-.013,s*(D/2-.009));for(const x of [-.19,-.065,.065,.19])box(.02,H,.017,x,0,s*(D/2-.0085));
  // The short sides with the hole for the hand.
  box(.012,H*.55,D,s*(W/2-.006),-H*.225,0);for(const z of [-1,1])box(.016,H,.05,s*(W/2-.008),0,z*(D/2-.025));
 }
 box(.020,.030,D,-W/2+.010,H/2-.015,0);
 const stub=box(.020,.030,.105,W/2-.010,H/2-.015,-.095),loose=box(.020,.030,.150,W/2-.004,H/2-.030,.062);loose.rotation.x=.17;stub.rotation.x=-.05;
 for(const z of [-.034,.118]){
  const t=new T.Mesh(new T.TorusGeometry(.021,.0032,6,16).rotateY(z<0?.12:-.1),tie);t.position.set(W/2-.006,H/2-.022,z);t.scale.x=.85;group.add(t);
  box(.009,.009,.010,W/2+.012,H/2-.012,z,tie);box(.002,.004,.075,W/2+.016,H/2+.014,z+.022,tie).rotation.x=-.75;
 }
 const sign=new T.Mesh(new T.PlaneGeometry(.25,.075),enamel(0xffffff,14,0x181818));sign.material.map=paper(400,120,(g,w,h)=>{g.fillStyle='#8f1d14';g.fillRect(0,0,w,h);g.fillStyle='#e3cf97';g.textAlign='center';g.font='bold 74px Georgia,serif';g.fillText('GAISMAS',w/2,84)});
 for(const s of [-1,1]){const o=s>0?sign:sign.clone();o.position.set(0,-.045,s*(D/2+.001));o.rotation.y=s>0?0:Math.PI;group.add(o)}
 const glass=enamel(0x5a2c0c,150,0xe8d7bc),body=lathe([[0,-.10],[.031,-.10],[.033,-.09],[.033,.022],[.0265,.058],[.0150,.092],[.0140,.122],[.0140,.127]],12),top=lathe([[.0158,.120],[.0152,.128],[.0128,.132],[0,.132]],12),n=Math.min(20,bottles);
 const all=new T.InstancedMesh(body,glass,n),caps=new T.InstancedMesh(top,enamel(0xa82018,120,0x9a8a80),n),m=new T.Matrix4();
 for(let i=0;i<n;i++){m.makeRotationY(i*1.7).setPosition(-.152+.076*(i%5),.0,-.105+.070*Math.floor(i/5));all.setMatrixAt(i,m);caps.setMatrixAt(i,m)}
 group.add(all,caps);own(group);all.frustumCulled=caps.frustumCulled=false;return group;
}
/** A hand under the rim of a short side of the crate, whose middle is at `c`. `q` 1 for the left hand, -1 for the right; to(left,up,ahead) => a direction of the room. */
export function rimHold(q,c,to){
 const f=to(-q*.30,-.10,.95),palm=to(-q*.80,.60,.0),out=to(q,0,0),bar=c.map((n,i)=>n+out[i]*.212+(i===1?.070:0));
 return {at:bar.map((n,i)=>n-f[i]*.085-palm[i]*.030),f,palm,curl:[.35,.62,.66,.70,.72],reach:.3};
}
/** Where that hand must be: the bar at the end of the crate. */
export const rimAt=(q,c,to)=>new T.Vector3(...c.map((n,i)=>n+to(q,0,0)[i]*.196+(i===1?.092:0)));

/**
 * The tailgates, in the metres of a car that looks to -Z. `cells`: what lies on the good side of all walls of one of them belongs to the lid, `skin` says
 * which triangles are painted sheet, cut along the shut line; every other thing (lamp, plate, badge, pane) goes or stays as a whole. `wide` [[y,x]...]
 * is half the opening from below, `pane` [low,high,share] the window in it, `hinge` [y,z], `room` how the sides of the cabin are lined.
 */
export const BOOTS={
 getz:{hinge:[1.415,1.40],skin:(o,role)=>role<2,cells:[
  [([x])=>.521-x,([x])=>.521+x,([,y])=>y-.533,([,y])=>.955-y,([,,z])=>z-1.55],
  [([,y])=>y-.955,([,y,z])=>z-1.639+.588*(y-.966),([,,z])=>z-1.386]],
  wide:[[.538,.517],[.945,.517],[.985,.68],[1.12,.668],[1.27,.630],[1.385,.575]],pane:[1.035,1.352,.90],bed:.605,room:[.70,.575,.93,1.37]},
 golf:{hinge:[1.42,1.425],skin:o=>/ paint$/.test(o.name),cells:[
  [([x,y])=>.502+(y-.69)*.173-x,([x,y])=>.502+(y-.69)*.173+x,([x,y])=>y-.19-x,([x,y])=>y-.19+x,([,y])=>y-.646,([,y])=>.910-y,([,,z])=>z-1.6],
  [([,y])=>y-.910,([,y,z])=>z-1.69+(y-.98)*.675,([,,z])=>z-1.418]],
  wide:[[.652,.45],[.695,.495],[.905,.535],[.945,.72],[1.08,.675],[1.24,.585],[1.385,.485]],pane:[1.035,1.365,.93],bed:.631}
};
/** Opens the boot of a car of the scene, whose back it cuts along the shut line. The car keeps geometries of its own afterwards. {hinge, open(angle)}: 0 is shut. */
export function bootLid(auto,{cells,skin,hinge:[high,back],wide,pane:[from,to,share],bed,room}){
 const hinge=new T.Group(),m=new T.Matrix4(),low=wide[0][0],top=wide.at(-1)[0];
 auto.group.updateWorldMatrix(true,true);const home=new T.Matrix4().copy(auto.group.matrixWorld).invert();
 hinge.position.set(0,high,back);auto.group.add(hinge);
 const half=y=>{for(let i=1;i<wide.length;i++)if(y<=wide[i][0]||i===wide.length-1){const [a,p]=wide[i-1],[b,q]=wide[i];return p+(q-p)*Math.max(0,Math.min(1,(y-a)/(b-a)))}};
 const meshes=[];auto.group.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.userData.contactShadow&&!Array.isArray(o.material))meshes.push(o)});
 // How far back the outside of the lid reaches, seen from behind in squares of 1 cm.
 const W=160,H=Math.ceil((top-low)*100)+8,far=new Float32Array(W*H).fill(-9);
 const seen=q=>{for(let k=2;k<q.length;k++){
  const [a,b,c]=[q[0],q[k-1],q[k]].map(c=>[c[0]*100+W/2,(c[1]-low)*100+4,c[2]]),d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(Math.abs(d)<1e-7)continue;
  for(let y=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])));y<=Math.min(H-1,Math.max(a[1],b[1],c[1]));y++)for(let x=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])));x<=Math.min(W-1,Math.max(a[0],b[0],c[0]));x++){
   const u=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/d,w=((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/d;if(u>=-1e-6&&w>=-1e-6&&u+w<1.000001)far[y*W+x]=Math.max(far[y*W+x],a[2]+u*(b[2]-a[2])+w*(c[2]-a[2]));
  }}};
 for(const o of meshes)cutPanel(o,hinge,m.multiplyMatrices(home,o.matrixWorld),cells,skin,seen);
 /** The outside at a place of the lid; at its very edge that of the nearest square within. */
 const outside=(x,y)=>{const Y=Math.max(4,Math.min(H-5,Math.round((y-low)*100)+4));let X=Math.round(x*100)+W/2;for(let i=0;i<14;i++,X-=Math.sign(X-W/2))for(const h of [0,1,-1,2])if(far[(Y+h)*W+X]>0)return far[(Y+h)*W+X];return back};
 const sheet=(cols,rows,point,color,shine,side=T.DoubleSide)=>{ // point(i,j) => place or null for a hole
  const at=[],index=[],id=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const p=point(i,j);id.push(p?at.length/3:-1);if(p)at.push(...p)}
  for(let j=1;j<rows;j++)for(let i=1;i<cols;i++){const a=id[(j-1)*cols+i-1],b=id[(j-1)*cols+i],c=id[j*cols+i-1],d=id[j*cols+i];if(Math.min(a,b,c,d)>=0)index.push(a,b,d,a,d,c)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setIndex(index);g.computeVertexNormals();
  const o=new T.Mesh(g,enamel(color,shine,0x1c1c1c));o.material.side=side;o.castShadow=o.receiveShadow=o.userData.moves=true;return o;
 };
 // The lining of the lid: a hollow panel below, a padded frame round the window.
 const u=[-1,-.975,-.95,-.93,-share,-.55,0,.55,share,.93,.95,.975,1],v=[low,low+.018,low+.04,low+.11,low+.13,low+.27,from-.07,from-.03,from,(from+to)/2,to,(to+top)/2,top];
 const deep=[.004,.028,.034,.034,.022,.022,.034,.034,.008,.034,.008,.030,.010],edge=k=>[.004,.024,.034,.034][Math.min(k,12-k)];
 const lining=(i,j)=>{const y=v[j],x=u[i]*half(y),window=j>8&&j<10;return [x,y-high,outside(x,y)-Math.min(edge(i)??9,window?(i===4||i===8?.008:.034):deep[j])-back]};
 const panel=sheet(13,13,lining,0x25272a,16);
 { // the hole of the window
  const g=panel.geometry,keep=[];for(let k=0;k<g.index.count;k+=6){const q=k/6,i=q%12,j=Math.floor(q/12);if(!(i>=4&&i<8&&(j===8||j===9)))for(let h=0;h<6;h++)keep.push(g.index.getX(k+h))}g.setIndex(keep);g.computeVertexNormals();
 }
 hinge.add(panel);
 const latch=new T.Mesh(new T.BoxGeometry(.07,.035,.03),enamel(0x8d9094,90,0x666666));latch.position.set(0,low+.03-high,outside(0,low+.03)-.045-back);latch.userData.moves=true;hinge.add(latch);
 // The jamb round the opening, the dark inside and its floor.
 const ring=[...wide.map(([y,x])=>[x,y]),...wide.toReversed().map(([y,x])=>[-x,y]),...[-.75,-.5,-.25,0,.25,.5,.75,1].map(k=>[k*wide[0][1],low])],n=ring.length;
 auto.group.add(sheet(n,3,(i,j)=>{const [x,y]=ring[i],z=outside(x*.985,Math.min(y,top-.02));const lip=y===low;return [x+Math.sign(x)*(j===0?.012:0),lip?[low-.018,Math.max(low,bed-.01),bed+.012][j]:y,z-(lip?[.002,.035,.075]:[.012,.018,.10])[j]]},0x141517,20));
 const width=wide[1][1]+.03,rear=outside(0,low)-.03,deepIn=.80,tall=.34,cave=new T.Mesh(new T.BoxGeometry(width*2,tall,deepIn,1,5,1).translate(0,bed+tall/2-.005,rear-deepIn/2),new T.MeshLambertMaterial({color:0x17181a,side:T.BackSide}));
 { // its open end stays within the slope of the back
  const p=cave.geometry.attributes.position;for(let i=0;i<p.count;i++)if(p.getZ(i)>rear-.01)p.setZ(i,Math.min(rear,outside(half(Math.max(low,p.getY(i)))*.96,Math.max(low,p.getY(i)))-.05));
 }
 const mat=new T.Mesh(new T.PlaneGeometry(width*2,deepIn).rotateX(-Math.PI/2),enamel(0x24262a,6,0x0c0c0c));mat.position.set(0,bed,rear-deepIn/2);mat.receiveShadow=true;
 auto.group.add(cave,mat);
 if(room){ // a cabin that is only paint and glass from outside gets walls, a roof and the back of its seats
  const [a,b,y0,y1]=room,front=rear-deepIn+.03;
  auto.group.add(sheet(6,2,(i,j)=>{const s=i<3?1:-1,k=i<3?i:5-i,[x,y]=[[width-.01,bed+tall-.03],[a,y0],[b,y1]][k];return [s*x,y,j?(k===2?back-.02:k?back+.235:rear-.02):front]},0x33353a,8));
  for(const s of [-1,1]){const o=new T.Mesh(new T.BoxGeometry(.60,.66,.13),enamel(0x2b2d31,6,0x101010));o.position.set(s*.315,.93,front+.02);o.rotation.x=.16;o.receiveShadow=true;const h=new T.Mesh(new T.BoxGeometry(.24,.14,.09),o.material);h.position.set(0,.41,0);o.add(h);auto.group.add(o)}
  const dark=new T.Mesh(new T.PlaneGeometry(a*2,y1-low),new T.MeshBasicMaterial({color:0x0b0c0d}));dark.position.set(0,(y1+low)/2,front-.03);auto.group.add(dark);
 }
 return {hinge,open(angle){hinge.rotation.x=-angle}};
}
/** Splits a mesh between the car and its lid: sheet metal along the walls of the cells, keeping paint, normals and UVs on both sides of each cut, the rest in whole pieces. */
export function cutPanel(o,hinge,m,cells,skin,seen){
 const a=new T.Vector3(),g=o.geometry,names=Object.keys(g.attributes),sizes=names.map(k=>g.attributes[k].itemSize),p=g.attributes.position,n=g.index?g.index.count:p.count,role=g.attributes.surface,at=k=>g.index?g.index.getX(k):k;
 const place=new Float32Array(p.count*3);let last=-9;for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i).applyMatrix4(m).toArray(place,i*3);last=Math.max(last,a.z)}
 if(last<1.386)return;
 // Loose things are found by the corners their triangles share.
 const shadow=o.material.colorWrite===false,cut=k=>shadow||skin(o,role?role.getX(at(k)):0),up=new Map(),key=k=>role?at(k):[0,1,2].reduce((n,c)=>n*32768+Math.round(place[at(k)*3+c]*5e3)+16384,0),root=k=>{while(up.get(k)!==k)k=up.get(k);return k},near=i=>Math.max(place[at(i)*3+2],place[at(i+1)*3+2],place[at(i+2)*3+2])>1.2,ends=new Map(),name=[];
 for(let i=0;i<n;i+=3)if(near(i)&&!cut(i)){
  const q=[0,1,2].map(h=>name[i+h]=key(i+h));for(const k of q)if(!up.has(k))up.set(k,k);for(const k of [q[1],q[2]]){const x=root(k),y=root(q[0]);if(x!==y)up.set(x,y)}
 }
 name.forEach((k,i)=>{const r=root(k);let b=ends.get(r);if(!b)ends.set(r,b=[9,9,9,-9,-9,-9]);for(let c=0;c<3;c++){const x=place[at(i)*3+c];b[c]=Math.min(b[c],x);b[c+3]=Math.max(b[c+3],x)}});
 const goes=new Map([...ends].map(([r,b])=>{const c=[0,1,2].map(i=>(b[i]+b[i+3])/2);return [r,!cells.some(walls=>walls.every(w=>w(c)>0))?0:b[3]-b[0]>.9?2:1]}));
 // A corner is its place in the car and then everything the mesh knows about it.
 const corner=k=>{const c=[place[k*3],place[k*3+1],place[k*3+2]];for(let u=0;u<names.length;u++)for(let w=0;w<sizes[u];w++)c.push(g.attributes[names[u]].getComponent(k,w));return c};
 const stay=[],go=[],fan=(to,q)=>{for(let k=2;k<q.length;k++)to.push(q[0],q[k-1],q[k])};
 for(let i=0;i<n;i+=3){
  if(!near(i)){stay.push(at(i),at(i+1),at(i+2));continue}
  // A pane shapes the lid as the sheet does, a badge does not.
  if(!cut(i)){const g=goes.get(root(name[i]));(g?go:stay).push(at(i),at(i+1),at(i+2));if(g>1)seen([0,1,2].map(k=>corner(at(i+k))));continue}
  let rest=[[0,1,2].map(k=>corner(at(i+k)))];
  for(const walls of cells){
   const next=[];
   for(let q of rest){
    const kept=[];
    for(const side of walls){
     const inn=[],out=[];
     q.forEach((c,k)=>{const d=q[(k+1)%q.length],u=side(c),w=side(d);(u>=0?inn:out).push(c);if(u>=0!==w>=0){const f=u/(u-w),e=c.map((v,h)=>v+(d[h]-v)*f);inn.push(e);out.push(e)}});
     if(out.length>2)kept.push(out);q=inn;if(q.length<3)break;
    }
    if(q.length>2){fan(go,q);if(!shadow)seen(q)}next.push(...kept);
   }
   rest=next;
  }
  for(const q of rest)fan(stay,q);
 }
 if(!go.length)return;
 const made=list=>{const q=new T.BufferGeometry();let from=3;names.forEach((k,u)=>{const size=sizes[u],to=new Float32Array(list.length*size);list.forEach((c,h)=>{for(let w=0;w<size;w++)to[h*size+w]=c.length?c[from+w]:g.attributes[k].getComponent(c,w)});from+=size;q.setAttribute(k,new T.BufferAttribute(to,size))});return q};
 o.geometry=made(stay);if(shadow)return;
 const leaf=new T.Mesh(made(go),o.material);leaf.name=o.name;leaf.matrixAutoUpdate=false;leaf.matrix.makeTranslation(-hinge.position.x,-hinge.position.y,-hinge.position.z).multiply(m);leaf.renderOrder=o.renderOrder;leaf.castShadow=o.castShadow;leaf.receiveShadow=leaf.userData.moves=true;
 if(o.material.transparent&&o.material.side===T.FrontSide){const both=leaf.material=o.material.clone();both.side=T.DoubleSide;both.onBeforeCompile=o.material.onBeforeCompile;both.customProgramCacheKey=o.material.customProgramCacheKey} // an open pane shows its inside
 leaf.onBeforeRender=o.onBeforeRender;hinge.add(leaf);
}

/** Crumbs of a side window. */
export function crumbs(n=60,seed=3){
 const m=new T.InstancedMesh(new T.TetrahedronGeometry(.0065),enamel(0x9fb6b0,240,0xffffff),n),at=[];let r=seed;const dice=()=>(r=(r*16807)%2147483647)/2147483647;dice();
 for(let i=0;i<n;i++)at.push({x:dice()*2-1,z:dice()*2-1,late:dice()**2,turn:dice()*6,size:.5+dice()});
 m.frustumCulled=false;m.castShadow=false;m.userData.moves=true;return {mesh:m,at};
}

/**
 * Beer that runs out of a bottle. run(from,speed,t,[begins,ends],low) bends it, all in the metres of the parent: `from` the mouth, `speed` along the neck. It is as wide as
 * the mouth where it leaves, thins as it falls, comes to a point at both ends and breaks into drops, which are gone below `low`. {mesh}
 */
export function stream(beads=22){
 const rows=30,round=8,WHOLE=.21,FALLS=.50,g=new T.CylinderGeometry(1,1,1,round,rows,true),p=g.attributes.position,m=enamel(0xd8962e,220,0xffffff);m.transparent=true;m.opacity=.66;m.emissive?.set(0x3a2206);
 const mesh=new T.Mesh(g,m),drops=new T.InstancedMesh(new T.SphereGeometry(1,8,6),m,beads),at=new T.Vector3(),way=new T.Vector3(),a1=new T.Vector3(),a2=new T.Vector3(),q=new T.Quaternion(),size=new T.Vector3(),place=new T.Matrix4(),Y=new T.Vector3(0,1,0),X=new T.Vector3(1,0,0);
 for(const o of [mesh,drops]){o.frustumCulled=false;o.castShadow=false;o.userData.moves=true}mesh.add(drops);
 const dice=k=>{const x=Math.sin(k*127.1+3.7)*43758.5453;return x-Math.floor(x)};
 return {mesh,run(from,speed,t,[a,b],low=-Infinity){
  // Where that which left `s` seconds ago is by now. It wobbles more the longer it falls.
  const fall=(s,wild=1)=>{const born=t-s,w=.055*s*wild;way.set(speed.x,speed.y-9.8*s,speed.z);return at.set(from.x+speed.x*s+w*Math.sin(born*31),from.y+speed.y*s-4.9*s*s,from.z+speed.z*s+w*Math.cos(born*27))};
  const old=Math.min(WHOLE,t-a),young=clamp01(t-b),long=Math.max(0,old-young);
  for(let i=0;i<=rows;i++){
   const u=i/rows,s=young+long*u,born=t-s,gulp=1+.22*Math.sin(born*41)+.12*Math.sin(born*77);
   // Whole at the glass while it runs, a point where it tears off and where it ends.
   const tip=Math.sqrt(1-Math.max(0,(u-.55)/.45)**2),tail=young>0?Math.sqrt(Math.min(1,u/.3)):1,r=long>.004?.0088*mix(1,gulp,Math.min(1,s/.05))/(1+5.5*s)*tip*tail:0;
   fall(s);way.normalize();a1.crossVectors(way,Math.abs(way.y)<.9?Y:X).normalize();a2.crossVectors(way,a1);
   for(let j=0;j<=round;j++){const w=j/round*Math.PI*2,c=Math.cos(w)*r,n=Math.sin(w)*r;p.setXYZ(i*(round+1)+j,at.x+a1.x*c+a2.x*n,Math.max(low,at.y+a1.y*c+a2.y*n),at.z+a1.z*c+a2.z*n)}
  }
  p.needsUpdate=true;g.computeVertexNormals();
  // Each drop leaves the end of the stream again and again.
  for(let i=0;i<beads;i++){
   const first=.12+.10*dice(i),every=FALLS-first,k=(t+dice(i+30)*every)/every,s=first+(k-Math.floor(k))*every,born=t-s,on=born>a&&born<b+.02;
   fall(s,2+3*dice(i+60));const r=on&&at.y>low?(.0018+.0026*dice(i+90)**2)*Math.min(1,(s-first)/.03):0;
   drops.setMatrixAt(i,place.compose(at,q.setFromUnitVectors(Y,way.normalize()),size.set(r,r*1.25,r)));
  }
  drops.instanceMatrix.needsUpdate=true;
 }};
}
/** Drops on the eye of the player: run(eye,towards,age). They hit, hang and creep down. {mesh} */
export function drops(n=16){
 // Clear in the middle, a dark rim with the light of the sky in it.
 const map=paper(128,128,g=>{
  const r=g.createRadialGradient(64,58,8,64,64,60);r.addColorStop(0,'#ffe9b010');r.addColorStop(.62,'#f0c06a22');r.addColorStop(.84,'#7a480f66');r.addColorStop(.95,'#4a2a0830');r.addColorStop(1,'#4a2a0800');g.fillStyle=r;g.fillRect(0,0,128,128);
  g.filter='blur(3px)';g.fillStyle='#fffc';g.beginPath();g.ellipse(46,34,13,7,-.6,0,7);g.fill();g.strokeStyle='#ffe2a099';g.lineWidth=5;g.beginPath();g.arc(64,64,43,.5,2.4);g.stroke();
 });
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),n),look=new T.Matrix4(),place=new T.Matrix4(),e=new T.Vector3(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),side=new T.Vector3(),high=new T.Vector3(),size=new T.Vector3();
 mesh.frustumCulled=false;mesh.userData.moves=true;
 const dice=k=>{const x=Math.sin(k*127.1+3.7)*43758.5453;return x-Math.floor(x)};
 return {mesh,run(eye,to,age){
  look.lookAt(eye,to,up);q.setFromRotationMatrix(look);side.set(1,0,0).applyQuaternion(q);high.set(0,1,0).applyQuaternion(q);const far=to.clone().sub(eye).normalize().multiplyScalar(.13);
  for(let i=0;i<n;i++){
   const born=dice(i)*2.6,a=age-born,life=3+dice(i+40)*5,k=a<=0||a>life?0:Math.min(1,a/.05)*Math.min(1,(life-a)/.8),r=(.0020+.0065*dice(i+80)**2)*k,run=Math.max(0,a-.4)*.004*(.4+dice(i+60));
   e.copy(eye).add(far).addScaledVector(side,(dice(i+20)-.5)*.17).addScaledVector(high,(dice(i+30)-.42)*.10-run);
   mesh.setMatrixAt(i,place.compose(e,q,size.set(r,r*(1.1+run*40),1)));
  }
  mesh.instanceMatrix.needsUpdate=true;
 }};
}
/** The light round a small lamp that looks at the camera. */
export function shine(size=.16){
 const map=paper(128,128,g=>{const r=g.createRadialGradient(64,64,1,64,64,63);r.addColorStop(0,'#fff');r.addColorStop(.10,'#f4f8ffcc');r.addColorStop(.35,'#cfe0ff3a');r.addColorStop(1,'#cfe0ff00');g.fillStyle=r;g.fillRect(0,0,128,128)});
 const m=new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));m.userData.moves=true;return m;
}
