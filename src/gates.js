// The gates of a race: a pair of marks at every checkpoint, and an arch over the road where it starts, where a lap ends and at the finish.
// Three designs to choose from, `?karogi=1`, `2` or `3`: cloth flags, light, and the boards and blown-up arches of a rally.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {H} from './height.js';
import {light} from './device.js';

/** Which design stands on the road: 1, 2 or 3. tools/scenes.js changes it between two pictures. */
export const design={value:Math.min(3,Math.max(1,Number(typeof location==='object'&&/[?&]karogi=(\d)/.exec(location.search)?.[1])||1))};
const SIDE=6,DARK='#14191d',PALE='#faf9ee'; // metres from the middle of the road to a mark
/** Every kind has a colour and, on its arch, a word. */
const KINDS={gate:{ink:'#ffb52c'},start:{ink:'#1fae54',word:'STARTS'},lap:{ink:'#2467c9',word:'APLIS'},finish:{ink:PALE,word:'FINIŠS'}},names=Object.keys(KINDS);

// One picture holds everything: a strip for each arch, below them a tall cell for each mark, and a white corner for what has only a colour.
const WIDE=2048,TALL=1024,STRIP=160,CELL=[256,512],TOP=500;
const cellOf=k=>[k*CELL[0],TOP,...CELL],stripOf=k=>[0,(k-1)*STRIP,WIDE,STRIP],WHITE=[WIDE-24,TALL-24,8,8];
const checks=(g,x,y,w,h,size,a=DARK,b=PALE)=>{for(let i=0;i*size<w-.01;i++)for(let j=0;j*size<h-.01;j++){g.fillStyle=(i+j)%2?a:b;g.fillRect(x+i*size,y+j*size,Math.min(size,w-i*size)+.004,Math.min(size,h-j*size)+.004)}};
const chevron=(g,x,y,w,h,t)=>{g.beginPath();g.moveTo(x+w,y);g.lineTo(x+w-t,y);g.lineTo(x,y+h/2);g.lineTo(x+w-t,y+h);g.lineTo(x+w,y+h);g.lineTo(x+t,y+h/2);g.closePath();g.fill()}; // points to the left, where the road is
const word=(g,text,x,y,size,ink)=>{g.fillStyle=ink;g.font=`italic 900 ${size}px "Arial Black",Arial,sans-serif`;g.textAlign='center';g.textBaseline='alphabetic';g.fillText(text,x,y+size*.36)};

/** A flat or bent sheet with a piece of the picture on both of its faces. `bend` moves a point [x,y] of it and gives its z. */
function sheet(area,x,y,w,h,{mirror=false,bend=null,nx=1,ny=1,z=0,both=true}={}){
 const [a,b,c,d]=area,front=new T.PlaneGeometry(w,h,nx,ny),p=front.attributes.position,uv=front.attributes.uv;
 for(let i=0;i<p.count;i++){
  if(bend)p.setZ(i,bend(p.getX(i)/w+.5,p.getY(i)/h+.5));
  uv.setXY(i,(a+1+(mirror?1-uv.getX(i):uv.getX(i))*(c-2))/WIDE,1-(b+1+(1-uv.getY(i))*(d-2))/TALL);
 }
 front.computeVertexNormals();front.translate(x,y,z);
 const n=front.attributes.normal,shade=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++)shade.fill(bend?Math.min(1,.86+n.getX(i)*.55+n.getY(i)*.2):1,i*3,i*3+3);
 front.setAttribute('color',new T.BufferAttribute(shade,3));
 if(!both)return [front.toNonIndexed()];
 // From behind the words are not the wrong way round.
 const back=front.clone();back.scale(-1,1,1);back.translate(2*x,0,0);
 const q=back.attributes.position;for(let i=0;i<q.count;i++)q.setZ(i,q.getZ(i)-.03);
 return [front.toNonIndexed(),back.toNonIndexed()];
}
/** A solid thing of one colour, or `ink(face)` for each triangle, a little darker away from the sun. */
function solid(shape,ink){
 const g=shape.index?shape.toNonIndexed():shape,n=g.attributes.normal,uv=g.attributes.uv,color=new Float32Array(n.count*3),c=new T.Color();
 for(let i=0;i<n.count;i++){
  if(i%3===0||typeof ink!=='function')c.set(typeof ink==='function'?ink(i/3):ink);
  const s=.80+.20*(n.getX(i)*.35+n.getY(i)*.75+n.getZ(i)*.55);
  color.set([c.r*s,c.g*s,c.b*s],i*3);uv.setXY(i,(WHITE[0]+4)/WIDE,1-(WHITE[1]+4)/TALL);
 }
 g.setAttribute('color',new T.BufferAttribute(color,3));return g;
}
const rod=(x,y,h,r,ink)=>solid(new T.CylinderGeometry(r*.85,r,h,8).translate(x,y+h/2,0),ink);
const box=(w,h,d,x,y,z,ink)=>solid(new T.BoxGeometry(w,h,d).translate(x,y,z),ink);
const both=f=>[-1,1].flatMap(f);

/** Each design paints its cells (256 x 512) and its strips, measured in metres, and builds a kind from them. `open`: no arch, a real one already stands there. */
const designs={
 // 1. Cloth: slim feather flags, and a banner between two poles.
 1:{
  strip:[12.4,1.35],
  cell(g,kind,ink){
   const feather=()=>{g.beginPath();g.moveTo(6,508);g.lineTo(6,120);g.bezierCurveTo(8,40,80,6,176,6);g.bezierCurveTo(262,70,258,300,214,430);g.lineTo(6,508);g.closePath()};
   feather();g.save();g.clip();g.fillStyle=ink;g.fillRect(0,0,256,512);
   if(kind==='finish')checks(g,0,0,256,512,64);
   else if(kind==='gate'){g.fillStyle=DARK;for(const y of [150,250,350])chevron(g,62,y,120,84,52)}
   else{g.fillStyle=PALE;g.fillRect(0,392,256,26);g.fillRect(0,434,256,14)}
   g.restore();feather();g.lineWidth=9;g.strokeStyle=DARK;g.stroke();
  },
  paint(g,kind,ink,w,h){
   g.fillStyle=ink;g.fillRect(0,0,w,h);
   if(kind==='finish'){checks(g,0,0,w,h,h/4);g.fillStyle=DARK;g.fillRect(3,0,w-6,h)}
   else{g.fillStyle=PALE;g.fillRect(0,.07,w,.06);g.fillRect(0,h-.13,w,.06);for(const s of [0,1,2]){g.fillRect(.5+s*.5,.3,.26,h-.6);g.fillRect(w-.76-s*.5,.3,.26,h-.6)}}
   word(g,KINDS[kind].word,w/2,h/2,.98,PALE);
  },
  build(kind,cell,strip,open){
   const list=both(s=>{
    const curve=new T.CatmullRomCurve3([[0,0],[0,1.4],[.01,2.7],[.10,3.25],[.36,3.60],[.80,3.70]].map(([x,y])=>new T.Vector3(s*(SIDE+x),y,0)));
    return [solid(new T.TubeGeometry(curve,18,.035,6),0xe9e6da),solid(new T.CylinderGeometry(.17,.26,.16,10).translate(s*SIDE,.08,0),0x22282c),
     ...sheet(cell,s*(SIDE+.58),2.2,1.16,3.04,{mirror:s<0,nx:8,ny:12,bend:(u,v)=>{const out=s>0?u:1-u;return .09*out*Math.sin(out*5.5+v*3.2)}})];
   });
   if(strip&&!open)list.push(...both(s=>[rod(s*(SIDE+.2),0,6.05,.10,0xd9dcda),solid(new T.SphereGeometry(.15,10,8).translate(s*(SIDE+.2),6.1,0),KINDS[kind].ink)]),
    ...sheet(strip,0,5.18,12.2,1.33,{nx:40,ny:3,bend:(u,v)=>.05*Math.sin(u*31+v*2)}));
   return list;
  }},
 // 2. Light: nothing stands there, two blades of light and a line on the road.
 2:{
  glass:true,strip:[12.4,1.9],
  cell(g,kind,ink){
   const side=g.createLinearGradient(0,0,256,0);const gate=kind==='gate';side.addColorStop(0,ink);side.addColorStop(gate?.6:.12,ink+(gate?'d8':'a0'));side.addColorStop(1,ink+'00');g.fillStyle=side;g.fillRect(0,0,256,512);
   g.fillStyle='#ffffff';g.fillRect(6,0,12,512);
   if(kind==='finish')for(let i=0;i<4;i++)for(let j=0;j<12;j++){g.fillStyle=(i+j)%2?'#14191dd0':'#ffffffe0';g.fillRect(24+i*42,j*42.7,42,42.7)}
   else{g.fillStyle='#ffffff';for(const y of gate?[190,290,390]:[120,210,300,390])chevron(g,38,y,gate?132:104,gate?84:72,gate?48:34)}
   // It goes out upwards.
   g.globalCompositeOperation='destination-in';const up=g.createLinearGradient(0,0,0,512);up.addColorStop(0,'#0000');up.addColorStop(.35,'#000d');up.addColorStop(1,'#000');g.fillStyle=up;g.fillRect(0,0,256,512);g.globalCompositeOperation='source-over';
  },
  paint(g,kind,ink,w,h){
   const band=1.42;
   if(kind==='finish'){g.globalAlpha=.9;checks(g,0,0,w,band,band/4);g.globalAlpha=1;g.clearRect(3.1,0,w-6.2,band);g.fillStyle='#14191dd8';g.fillRect(3.1,0,w-6.2,band)}
   else{const c=g.createLinearGradient(0,0,w,0);c.addColorStop(0,ink+'60');c.addColorStop(.5,ink+'e8');c.addColorStop(1,ink+'60');g.fillStyle=c;g.fillRect(0,0,w,band)}
   g.fillStyle='#ffffff';g.fillRect(0,0,w,.05);g.fillRect(0,band-.05,w,.05);
   const drip=g.createLinearGradient(0,band,0,h);drip.addColorStop(0,ink+'90');drip.addColorStop(1,ink+'00');g.fillStyle=drip;g.fillRect(0,band,w,h-band);
   word(g,KINDS[kind].word,w/2,band/2,1.02,'#ffffff');
  },
  build(kind,cell,strip,open){
   const tall=strip&&!open?5.6:4.2,list=both(s=>sheet(cell,s*(SIDE+(strip?.55:.7)),tall/2+.05,strip?1.2:1.5,tall,{mirror:s<0}));
   // The line on the road is the bright edge of the cell, laid down.
   const edge=[cell[0]+6,cell[1]+440,12,60],lay=(area,deep,z)=>{const [g]=sheet(area,0,0,SIDE*2,deep,{both:false});g.rotateX(-Math.PI/2);g.translate(0,.06,z);return g};
   if(kind==='finish')for(let i=0;i<12;i++)for(let j=0;j<2;j++){const [g]=sheet(WHITE,0,0,1,.8,{both:false});g.rotateX(-Math.PI/2);g.translate(i-5.5,.06,j*.8-.4);if((i+j)%2)g.attributes.color.array.fill(.012);list.push(g)}
   else{const g=lay(edge,strip?.5:.22,0),c=new T.Color(KINDS[kind].ink);for(let i=0;i<6;i++)g.attributes.color.setXYZ(i,c.r,c.g,c.b);list.push(g)}
   if(strip&&!open)list.push(...sheet(strip,0,4.85,12,1.9));
   return list;
  }},
 // 3. Rally: boards on legs at the checkpoints, a blown-up arch at both ends.
 3:{
  strip:[8.6,.92],
  cell(g,kind,ink){ // the board takes the upper half, the lower one is the striped foot
   g.fillStyle=ink;g.beginPath();g.roundRect(4,4,248,248,30);g.fill();
   if(kind==='finish'){g.save();g.clip();checks(g,4,4,248,248,62);g.restore()}
   else{g.fillStyle=kind==='gate'?DARK:PALE;chevron(g,44,54,92,148,46);chevron(g,122,54,92,148,46)}
   g.lineWidth=11;g.strokeStyle=DARK;g.beginPath();g.roundRect(10,10,236,236,25);g.stroke();
   g.save();g.beginPath();g.rect(0,262,256,250);g.clip();g.fillStyle=kind==='gate'?DARK:PALE;g.fillRect(0,262,256,250);g.fillStyle=kind==='finish'?DARK:ink;
   for(let i=-2;i<4;i++){g.beginPath();g.moveTo(i*110,512);g.lineTo(i*110+55,512);g.lineTo(i*110+305,262);g.lineTo(i*110+250,262);g.fill()}g.restore();
  },
  paint(g,kind,ink,w,h){g.fillStyle=kind==='finish'?'#c3202b':ink;g.fillRect(0,0,w,h);g.fillStyle=PALE;g.fillRect(0,0,w,.05);g.fillRect(0,h-.05,w,.05);word(g,KINDS[kind].word,w/2,h/2,.84,PALE)},
  build(kind,cell,strip,open){
   const [a,b]=cell,board=[a,b,256,256],foot=[a,b+264,256,246],arch=strip&&!open;
   const list=arch?[]:both(s=>[...sheet(board,s*(SIDE+.35),1.95,1.5,1.5,{mirror:s<0,z:.05}),...sheet(foot,s*(SIDE+.35),.72,1.3,.55,{mirror:s<0,z:.05}),
    ...both(e=>[rod(s*(SIDE+.35)+e*.52,0,2.5,.04,0x3a4146),box(.09,.07,1,s*(SIDE+.35)+e*.52,.04,0,0x3a4146)])]);
   if(arch){
    const R=.56,path=new T.CurvePath(),at=[[-6.5,-.1],[-6.5,3.9],[-4.9,5.75],[4.9,5.75],[6.5,3.9],[6.5,-.1]].map(([x,y])=>new T.Vector3(x,y,0));
    for(let i=1;i<at.length;i++)path.add(new T.LineCurve3(at[i-1],at[i]));
    // Rings of cloth: 44 along the arch and 16 round it.
    const long=44,round=16,ink=KINDS[kind].ink;
    list.push(solid(new T.TubeGeometry(path,long,R,round),f=>{
     const q=Math.floor(f/2),i=Math.floor(q/round),j=q%round;
     if(kind==='finish')return (i+Math.floor(j/2))%2?DARK:PALE;
     return i%11===4||i%11===6?PALE:ink;
    }),...both(s=>box(1.5,.12,1.5,s*6.5,.06,0,0x23292d)));
    const [front,back]=sheet(strip,0,5.75,8.6,.92,{z:R+.03});back.translate(0,0,-2*R-.03);
    list.push(front,back);
   }
   return list;
  }}
};

function make(d,number){
 const canvas=document.createElement('canvas'),k=light?.5:1;canvas.width=WIDE*k;canvas.height=TALL*k;
 const g=canvas.getContext('2d');g.scale(k,k);
 const area=(at,draw,w,h)=>{g.save();g.beginPath();g.rect(...at);g.clip();g.translate(at[0],at[1]);g.scale(at[2]/w,at[3]/h);draw();g.restore()};
 names.forEach((kind,i)=>{
  const {ink,word}=KINDS[kind];
  area(cellOf(i),()=>d.cell(g,kind,ink),...CELL);
  if(word)area(stripOf(i),()=>d.paint(g,kind,ink,...d.strip),...d.strip);
 });
 g.fillStyle='#ffffff';g.fillRect(WIDE-40,TALL-40,40,40);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const material=new T.MeshBasicMaterial({map,vertexColors:true,...d.glass?{transparent:true,depthWrite:false}:{alphaTest:.5}});material.defines={GLOW:1};
 const group=new T.Group();group.name='vārti '+number;
 /** One mesh for each kind, and for the ends of a lap another without its arch. */
 const meshes={};
 names.forEach((kind,i)=>{for(const open of i?[false,true]:[false]){
  const m=meshes[kind+(open?' open':'')]=new T.Mesh(mergeGeometries(d.build(kind,cellOf(i),i?stripOf(i):null,open)),material);m.visible=false;group.add(m);
 }});
 return {group,show(kind,open){for(const [name,m] of Object.entries(meshes))m.visible=name===kind+(open&&kind!=='gate'?' open':'')}};
}

/**
 * The gates on the road. The function takes the next one: {at:[x,z],dir,kind,open,half,radar,start}, or nothing. `kind`: 'gate', 'lap' or
 * 'finish', `open`: a real arch already stands there, `half` the road to either side, `start` {at,dir,half} of the line behind him that he has yet to leave.
 */
export function gates(scene,car){
 const made={};
 const look=()=>made[design.value]??=[0,1].map(()=>{const one=make(designs[design.value],design.value);one.group.visible=false;scene.add(one.group);return one});
 look();
 const put=({group,show},{at:[x,z],dir,half=SIDE,open},kind)=>{
  group.visible=true;show(kind,open);group.position.set(x,H(x,z),z);group.rotation.y=-dir;
  group.scale.x=kind==='gate'||open?1:Math.min(1,(half+1.4)/SIDE); // in a narrow street the arch is narrower, houses stand close
 };
 // Over the marks where a radar measures hangs the sign of a speed camera, and the road shows through it.
 const picture=document.createElement('canvas');picture.width=384;picture.height=240;
 {const g=picture.getContext('2d');g.scale(4,4);g.lineJoin='round';g.fillStyle='#ffb52cb0';g.strokeStyle='#0d1215';
  g.beginPath();g.roundRect(1,1,94,58,6);g.fill();g.lineWidth=3;g.beginPath();g.roundRect(4,4,88,52,4);g.stroke();
  g.lineWidth=4.4;g.stroke(new Path2D('M19 20h15l4-8h20l4 8h15v28H19z'));g.beginPath();g.arc(48,33,9.5,0,7);g.stroke();g.fillStyle='#0d1215';g.beginPath();g.arc(48,33,3.6,0,7);g.fill();g.fillRect(66,25.5,6,3.5)}
 const map=new T.CanvasTexture(picture);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const film=new T.MeshBasicMaterial({map,transparent:true,opacity:.85,depthWrite:false});film.defines={GLOW:1};
 const sign=new T.Mesh(new T.PlaneGeometry(5.12,3.2),film);sign.visible=false;scene.add(sign);
 return target=>{
  for(const pair of Object.values(made))for(const one of pair)one.group.visible=false;
  if(!(sign.visible=!!target?.radar)&&!target)return;
  const [next,first]=look();
  put(next,target,target.kind||'gate');if(target.start)put(first,target.start,'start');
  if(target.radar){ // about as large on the screen from afar as from near, and near it also gives way
   const [x,z]=target.at,far=Math.hypot(car.x-x,car.z-z),s=Math.min(1.9,Math.max(.42,far/62));
   sign.scale.set(s,s,1);sign.position.set(x,H(x,z)+3.3+1.6*s,z);sign.rotation.y=-target.dir;film.opacity=.85*Math.min(1,.45+far/45);
  }
 };
}
