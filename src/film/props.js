// The things people hold in the cutscenes: a bottle of beer with its cap, the yellow metal lighter with one
// scratched corner, a phone, and the soft shade under what lies or leans somewhere. Metres, y is up.
import * as T from 'three';
import {enamel} from '../car.js';

const own=m=>{m.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=o.userData.moves=true}});return m};
const paper=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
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
