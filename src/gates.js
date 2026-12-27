// The gates of a race, all of light: a pair of blades at every checkpoint, another pair where a radar measures, and an arch over the road
// where it starts, where a lap ends and at the finish. Until one is chosen there are three shapes, `?karogi=1`, `2` or `3`.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {H} from './height.js';
import {light} from './device.js';

/** Which shape stands on the road. tools/scenes.js changes it between two pictures. */
export const design={value:Number(typeof location==='object'&&/[?&]karogi=([1-3])/.exec(location.search)?.[1])||1};
const SIDE=6,DARK='#14191d',PALE='#faf9ee'; // metres from the middle of the road to a blade
/** Every kind has a colour and, on its arch, a word. */
const KINDS={gate:{ink:'#ffb52c'},start:{ink:'#1fae54',word:'STARTS'},lap:{ink:'#7d2be0',word:'APLIS'},finish:{ink:PALE,word:'FINIŠS'},radar:{ink:'#1440c4'}},names=Object.keys(KINDS);

// One picture holds everything: a strip for each arch, below them a tall cell for each blade, and a white corner for what has only a colour.
const WIDE=2048,TALL=1024,STRIP=160,CELL=[256,512],TOP=500,ARCH=[12.4,1.9]; // ARCH: the strip in metres
const cellOf=k=>[k*CELL[0],TOP,...CELL],stripOf=k=>[0,(k-1)*STRIP,WIDE,STRIP],WHITE=[WIDE-24,TALL-24,8,8];
const checks=(g,x,y,w,h,size,a=DARK,b=PALE)=>{for(let i=0;i*size<w-.01;i++)for(let j=0;j*size<h-.01;j++){g.fillStyle=(i+j)%2?a:b;g.fillRect(x+i*size,y+j*size,Math.min(size,w-i*size)+.004,Math.min(size,h-j*size)+.004)}};
const chevron=(g,x,y,w,h,t)=>{g.beginPath();g.moveTo(x+w,y);g.lineTo(x+w-t,y);g.lineTo(x,y+h/2);g.lineTo(x+w-t,y+h);g.lineTo(x+w,y+h);g.lineTo(x+t,y+h/2);g.closePath();g.fill()}; // points to the left, where the road is
const word=(g,text,x,y,size,ink)=>{g.fillStyle=ink;g.font=`italic 900 ${size}px "Arial Black",Arial,sans-serif`;g.textAlign='center';g.textBaseline='alphabetic';g.fillText(text,x,y+size*.36)};

/** The speed camera, its middle at 48,30. */
const CAMERA='M19 20h15l4-8h20l4 8h15v28H19z';
function camera(g,ink){
 g.strokeStyle=g.fillStyle=ink;g.lineJoin='round';g.lineWidth=4.4;g.stroke(new Path2D(CAMERA));
 g.beginPath();g.arc(48,33,9.5,0,7);g.stroke();g.beginPath();g.arc(48,33,3.6,0,7);g.fill();g.fillRect(66,25.5,6,3.5);
}

/** A flat sheet with a piece of the picture, seen from both sides unless `lone`. */
function sheet([a,b,c,d],x,y,w,h,{mirror=false,lone=false,ink=null}={}){
 const front=new T.PlaneGeometry(w,h).toNonIndexed(),uv=front.attributes.uv,tint=new T.Color(ink??0xffffff),color=new Float32Array(18);
 for(let i=0;i<6;i++){uv.setXY(i,(a+1+(mirror?1-uv.getX(i):uv.getX(i))*(c-2))/WIDE,1-(b+1+(1-uv.getY(i))*(d-2))/TALL);tint.toArray(color,i*3)}
 front.setAttribute('color',new T.BufferAttribute(color,3));
 if(lone)return [front.translate(x,y,0)];
 // From behind the words are not the wrong way round, and the mark still points at the road.
 const [back]=sheet([a,b,c,d],0,0,w,h,{mirror:!mirror&&!!x,lone:true,ink});
 return [front.translate(x,y,0),back.rotateY(Math.PI).translate(x,y,-.03)];
}
/** The same lying on the road, `z` metres before the gate. */
const lying=(area,x,z,w,deep,ink)=>sheet(area,0,0,w,deep,{lone:true,ink}).map(g=>g.rotateX(-Math.PI/2).translate(x,.06,z));

function blade(g,kind,ink){
 const plain=kind==='gate'||kind==='radar',side=g.createLinearGradient(0,0,256,0);
 side.addColorStop(0,ink);side.addColorStop(plain?.6:.12,ink+(plain||kind==='lap'?'d8':'a0'));side.addColorStop(1,ink+'00');g.fillStyle=side;g.fillRect(0,0,256,512);
 g.fillStyle='#ffffff';g.fillRect(6,0,12,512);
 if(kind==='finish')for(let i=0;i<4;i++)for(let j=0;j<12;j++){g.fillStyle=(i+j)%2?'#14191dd0':'#ffffffe0';g.fillRect(24+i*42,j*42.7,42,42.7)}
 else if(kind==='radar'){ // the camera, and below it a scale as on a speedometer
  g.save();g.translate(-14,118);g.scale(2.6,1.9);camera(g,'#ffffff');g.restore();
  g.fillStyle='#ffffff';for(let k=0;k<6;k++)g.fillRect(34,256+k*38,k%2?62:126,18);
 }else{g.fillStyle='#ffffff';for(const y of plain?[190,290,390]:[120,210,300,390])chevron(g,38,y,plain?132:104,plain?84:72,plain?48:34)}
 // It goes out upwards.
 g.globalCompositeOperation='destination-in';const up=g.createLinearGradient(0,0,0,512);up.addColorStop(0,'#0000');up.addColorStop(.35,'#000d');up.addColorStop(1,'#000');g.fillStyle=up;g.fillRect(0,0,256,512);
}
function banner(g,kind,ink,w,h){
 const band=1.42;
 if(kind==='finish'){g.globalAlpha=.9;checks(g,0,0,w,band,band/4);g.globalAlpha=1;g.clearRect(3.1,0,w-6.2,band);g.fillStyle='#14191dd8';g.fillRect(3.1,0,w-6.2,band)}
 else{const c=g.createLinearGradient(0,0,w,0);const ends=ink+(kind==='lap'?'c8':'60');c.addColorStop(0,ends);c.addColorStop(.5,ink+(kind==='lap'?'':'e8'));c.addColorStop(1,ends);g.fillStyle=c;g.fillRect(0,0,w,band)}
 g.fillStyle='#ffffff';g.fillRect(0,0,w,.05);g.fillRect(0,band-.05,w,.05);
 const drip=g.createLinearGradient(0,band,0,h);drip.addColorStop(0,ink+'90');drip.addColorStop(1,ink+'00');g.fillStyle=drip;g.fillRect(0,band,w,h-band);
 word(g,KINDS[kind].word,w/2,band/2,1.02,'#ffffff');
}
/** The shape of one kind. `open`: without the arch, a real one already stands there. */
function shape(kind,open){
 const k=names.indexOf(kind),{ink,word}=KINDS[kind],cell=cellOf(k),edge=[cell[0]+6,cell[1]+440,12,60],arch=word&&!open,tall=arch?5.6:4.2,wide=word?1.2:1.5;
 const list=[-1,1].flatMap(s=>sheet(cell,s*(SIDE+(word?.55:.7)),tall/2+.05,wide,tall,{mirror:s<0}));
 if(kind==='finish')for(let i=0;i<12;i++)for(let j=0;j<2;j++)list.push(...lying(WHITE,i-5.5,j*.8-.4,1,.8,(i+j)%2?DARK:null));
 // Where a radar measures two lines and the bars between them lie across the road.
 else if(kind==='radar'){for(const z of [-.95,.95])list.push(...lying(WHITE,0,z,SIDE*2,.16,ink));for(let x=-5.4;x<6;x+=1.2)list.push(...lying(WHITE,x,0,.5,1.3,ink))}
 else list.push(...lying(edge,0,0,SIDE*2,word?.5:.22,ink));
 if(arch)list.push(...sheet(stripOf(k),0,4.85,12,ARCH[1]));
 return mergeGeometries(list);
}
/** What lies on the road between the marks, the same in every design. */
function ground(kind,wide=SIDE*2){
 const {ink,word}=KINDS[kind],list=[];
 if(kind==='finish')for(let i=0;i<12;i++)for(let j=0;j<2;j++)list.push(...lying(WHITE,i-5.5,j*.8-.4,1,.8,(i+j)%2?DARK:null));
 else if(kind==='radar'){for(const z of [-.95,.95])list.push(...lying(WHITE,0,z,wide,.16,ink));for(let x=-5.4;x<6;x+=1.2)list.push(...lying(WHITE,x,0,.5,1.3,ink))}
 else list.push(...lying(WHITE,0,0,wide,word?.3:.14,ink));
 return list;
}

/** A banner with a word that goes out at both ends, on both of the next two designs. */
function sash(g,kind,ink,w,h){
 const dark=kind==='finish',c=g.createLinearGradient(0,0,w,0),tint=dark?DARK:ink;
 for(const [at,a] of [[0,'00'],[.16,'e0'],[.5,'ff'],[.84,'e0'],[1,'00']])c.addColorStop(at,tint+a);
 g.fillStyle=c;g.fillRect(0,0,w,h);
 if(dark)for(const y of [0,h-.3])checks(g,0,y,w,.3,.15);
 else{g.fillStyle='#ffffff';g.fillRect(0,0,w,.05);g.fillRect(0,h-.05,w,.05)}
 word(g,KINDS[kind].word,w/2,h/2,dark?.84:1.08,'#ffffff');
 g.globalCompositeOperation='destination-in';const fade=g.createLinearGradient(0,0,w,0);for(const [at,a] of [[0,'2'],[.14,'f'],[.86,'f'],[1,'2']])fade.addColorStop(at,'#000'+a);g.fillStyle=fade;g.fillRect(0,0,w,h);
}

// 2. A corridor: three frames one behind the other, and between them low walls whose arrows run ahead.
const POST=[.8,4.2],SIDEWALL=[7,1.25],DEEP=[3.5,0,-3.5],BEAM=[12.4,1.4]; // DEEP: metres before the gate
const postOf=k=>[k*104,TOP,100,500],wallOf=k=>[560,TOP+k*96,1024,92];
function post(g,kind,ink,w,h){
 if(kind==='finish')checks(g,0,0,w,h,.2);
 else{const c=g.createLinearGradient(0,0,w,0);c.addColorStop(0,ink);c.addColorStop(1,ink+'90');g.fillStyle=c;g.fillRect(0,0,w,h)}
 g.fillStyle='#ffffff';g.fillRect(0,0,.07,h);
 if(kind==='radar'){g.save();g.translate(w/2+.03,.95);g.scale(.0102,.0102);g.translate(-48,-30);camera(g,'#ffffff');g.restore();g.fillStyle='#ffffff';for(let k=0;k<7;k++)g.fillRect(.18,1.6+k*.34,k%2?.24:.46,.1)}
}
function along(g,kind,ink,w,h){
 if(kind==='finish')checks(g,0,0,w,h,h/4);
 else{g.fillStyle=ink+'c0';g.fillRect(0,0,w,h);g.fillStyle='#ffffff';for(let x=.35;x<w-.6;x+=1.1)chevron(g,x,.34,.55,.72,.22)}
 g.globalCompositeOperation='destination-in';const up=g.createLinearGradient(0,0,0,h);up.addColorStop(0,'#0000');up.addColorStop(.5,'#000c');up.addColorStop(1,'#000');g.fillStyle=up;g.fillRect(0,0,w,h);
 g.globalCompositeOperation='source-over';g.fillStyle=kind==='finish'?'#ffffff':ink;g.fillRect(0,h-.09,w,.09);
}
function corridor(kind,open){
 const k=names.indexOf(kind),{ink,word}=KINDS[kind],arch=word&&!open,list=ground(kind);
 DEEP.forEach((z,n)=>{
  const h=arch?5.5:POST[1]-n*.55,wide=arch?.42:POST[0]-n*.14; // at a checkpoint they get smaller ahead
  for(const s of [-1,1])list.push(...sheet(postOf(k),s*(SIDE+.05+wide/2),h/2+.03,wide,h,{mirror:s<0}).map(g=>g.translate(0,0,z)));
  if(arch&&n)list.push(...sheet(WHITE,0,5.42,SIDE*2+.1,.2,{ink:kind==='finish'?DARK:ink}).map(g=>g.translate(0,0,z)));
 });
 for(const s of [-1,1])list.push(...sheet(wallOf(k),0,SIDEWALL[1]/2+.03,...SIDEWALL,{mirror:s<0,lone:true}).map(g=>g.rotateY(-s*Math.PI/2).translate(s*(SIDE+.05),0,0)));
 if(arch)list.push(...sheet(stripOf(k),0,4.8,...BEAM).map(g=>g.translate(0,0,DEEP[0]+.04)));
 return mergeGeometries(list);
}

// 3. A curtain: light that comes up out of the road, strong at the sides and thin in the middle, and one drives through it.
const HALF=[6.6,3.4],halfOf=k=>[k%3*682,330+(k/3|0)*336,680,334],nameOf=k=>[k===2?1024:0,k===3?162:0,1024,160]; // half of it, the inner end on the left
function curtain(g,kind,ink,w,h){
 const arch=!!KINDS[kind].word;
 if(kind==='finish')checks(g,0,0,w,h,.425);
 else{g.fillStyle=ink;g.fillRect(0,0,w,h);
  for(let x=0;x<w;x+=.22){g.fillStyle=(x/.22|0)%2?'#ffffff16':'#00000010';g.fillRect(x,0,.22,h)}}
 // Out upwards and towards the middle.
 g.globalCompositeOperation='destination-in';
 const up=g.createLinearGradient(0,0,0,h);up.addColorStop(0,'#0000');up.addColorStop(.45,'#0009');up.addColorStop(1,'#000f');g.fillStyle=up;g.fillRect(0,0,w,h);
 const side=g.createLinearGradient(0,0,w,0);for(const [at,a] of arch?[[0,'#0003'],[.5,'#0006'],[1,'#000f']]:[[0,'#0000'],[.42,'#0002'],[.62,'#000d'],[1,'#000f']])side.addColorStop(at,a);g.fillStyle=side;g.fillRect(0,0,w,h);
 g.globalCompositeOperation='source-over';
 if(kind==='radar'){g.save();g.translate(w-1.15,1.45);g.scale(.02,.02);g.translate(-48,-30);camera(g,'#ffffff');g.restore();g.fillStyle='#ffffff';for(let k=0;k<7;k++)g.fillRect(w-.42-k*.3,k%2?2.65:2.35,.1,k%2?.4:.7)}
 else if(kind!=='finish')for(let k=0;k<3;k++){g.globalAlpha=1-k*.27;g.fillStyle='#ffffff';chevron(g,w-1.15-k*.95,1.45,.85,1.3,.38)}
 g.globalAlpha=1;g.fillStyle='#ffffff';g.fillRect(w-.07,0,.07,h);
}
function veil(kind,open){
 const k=names.indexOf(kind),{ink,word}=KINDS[kind],list=ground(kind);
 for(const s of [-1,1]){
  // Its inner end is in the middle of the road, so the back is turned by hand.
  const [front]=sheet(halfOf(k),0,0,...HALF,{mirror:s<0,lone:true}),[back]=sheet(halfOf(k),0,0,...HALF,{mirror:s>0,lone:true});
  list.push(front.translate(s*HALF[0]/2,HALF[1]/2+.03,0),back.rotateY(Math.PI).translate(s*HALF[0]/2,HALF[1]/2+.03,-.03));
  if(word&&!open)list.push(...sheet(WHITE,s*(HALF[0]-.035),2.75,.07,5.5));
 }
 if(word&&!open)list.push(...sheet(nameOf(k),0,4.7,HALF[0]*2,1.6));
 return mergeGeometries(list);
}
const looks={
 1:{shape,parts:()=>names.flatMap((kind,i)=>{const {ink,word}=KINDS[kind];return [[cellOf(i),g=>blade(g,kind,ink),...CELL],...word?[[stripOf(i),g=>banner(g,kind,ink,...ARCH),...ARCH]]:[]]})},
 2:{shape:corridor,parts:()=>names.flatMap((kind,i)=>{const {ink,word}=KINDS[kind];return [[postOf(i),g=>post(g,kind,ink,...POST),...POST],[wallOf(i),g=>along(g,kind,ink,...SIDEWALL),...SIDEWALL],...word?[[stripOf(i),g=>sash(g,kind,ink,...BEAM),...BEAM]]:[]]})},
 3:{shape:veil,parts:()=>names.flatMap((kind,i)=>{const {ink,word}=KINDS[kind];return [[halfOf(i),g=>curtain(g,kind,ink,...HALF),...HALF],...word?[[nameOf(i),g=>sash(g,kind,ink,HALF[0]*2,1.6),HALF[0]*2,1.6]]:[]]})}
};
function paint(look){
 const canvas=document.createElement('canvas'),k=light?.5:1;canvas.width=WIDE*k;canvas.height=TALL*k;
 const g=canvas.getContext('2d');
 // Each part on a sheet of its own, as some of them rub out what is below them.
 for(const [[x,y,w,h],draw,a,b] of look.parts()){
  const own=document.createElement('canvas');own.width=w*k;own.height=h*k;const c=own.getContext('2d');c.scale(w*k/a,h*k/b);draw(c);g.drawImage(own,x*k,y*k);
 }
 g.scale(k,k);g.fillStyle='#ffffff';g.fillRect(WIDE-40,TALL-40,40,40);
 return canvas;
}
const pictureOf=canvas=>{const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map};

/**
 * The gates on the road. The function takes the next one: {at:[x,z],dir,kind,open,half,radar,start}, or nothing. `kind`: 'gate', 'lap' or
 * 'finish', `open`: a real arch already stands there, `half` the road to either side, `start` {at,dir,half} of the line behind him that he has yet to leave.
 */
export function gates(scene,car){
 const made={};
 const make=look=>{
  const material=new T.MeshBasicMaterial({map:pictureOf(paint(look)),vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8});material.defines={GLOW:1};
  const meshes={};
  for(const [kind,{word}] of Object.entries(KINDS))for(const open of word&&kind!=='start'?[false,true]:[false]){
   const m=meshes[kind+(open?' open':'')]=new T.Mesh(look.shape(kind,open),material);m.name='vārti '+kind;m.visible=false;scene.add(m);
  }
  return meshes;
 };
 let meshes=made[design.value]=make(looks[design.value]);
 const put=({at:[x,z],dir,half=SIDE,open},kind)=>{
  const arch=!!KINDS[kind].word&&!open,m=meshes[kind+(KINDS[kind].word&&open?' open':'')];
  m.visible=true;m.position.set(x,H(x,z),z);m.rotation.y=-dir;
  m.scale.x=arch?Math.min(1,(half+1.4)/SIDE):1; // in a narrow street the arch is narrower, houses stand close
 };
 // Over the blades of a radar hangs the sign of a speed camera, and the road shows through it.
 const picture=document.createElement('canvas');picture.width=384;picture.height=240;
 {const g=picture.getContext('2d');g.scale(4,4);g.fillStyle='#0b2a8cc8';g.strokeStyle='#ffffff';
  g.beginPath();g.roundRect(1,1,94,58,6);g.fill();g.lineWidth=3;g.beginPath();g.roundRect(4,4,88,52,4);g.stroke();camera(g,'#ffffff')}
 const film=new T.MeshBasicMaterial({map:pictureOf(picture),transparent:true,opacity:.85,depthWrite:false});film.defines={GLOW:1};
 const sign=new T.Mesh(new T.PlaneGeometry(5.12,3.2),film);sign.visible=false;scene.add(sign);
 return target=>{
  for(const k in meshes)meshes[k].visible=false;
  meshes=made[design.value]??=make(looks[design.value]);
  sign.visible=!!target?.radar;if(!target)return;
  put(target,target.radar?'radar':target.kind||'gate');if(target.start)put(target.start,'start');
  if(target.radar){ // about as large on the screen from afar as from near, and near it also gives way
   const [x,z]=target.at,far=Math.hypot(car.x-x,car.z-z),s=Math.min(1.9,Math.max(.42,far/62));
   sign.scale.set(s,s,1);sign.position.set(x,H(x,z)+3.3+1.6*s,z);sign.rotation.y=-target.dir;film.opacity=.85*Math.min(1,.45+far/45);
  }
 };
}
