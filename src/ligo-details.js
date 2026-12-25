// The Līgo track for computers: earth walls with grass on their backs, tyre walls of single tyres, the
// finish gate, marshals' posts, banners, nets before the spectators and the paddock with its tents and
// trailers. Phones draw the plain scene of ligo-scene.js. The sponsors do not exist.
import * as T from 'three';
import {roadHeight} from './height.js';
import {edges,grid,route,ligoStart,beside,tracks,closeTo} from './ligo.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {instances,kit,plainMaterial} from './instances.js';
import {town} from './town.js';
import {near,foot} from './corners.js';
import {tread,tyre} from './tyres.js';
import {personShape} from './life-models.js';
import {groundMaps} from './ground.js';
import {cloud} from './water-bed.js';
import {ultra,pick} from './device.js';
import {december} from './season.js';

const TAU=Math.PI*2,steel=0x8b9190,dark=0x2b3033,red=0xa8262c,cream=0xe3ded0,wood=0x8a6f50,plank=0x9a8160;
const dice=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

// --- pictures ------------------------------------------------------------
const ADS=[['RIEPU ROBERTS','#17191b','#f2c01d','riepas · montāža · labi vārdi'],['MĀLU KAUSS','#f0ece0','#8d3a1c','Līgo rallijkrosa seriāls'],
 ['EĻĻAS MĀSA','#0f4a38','#f4f0df','maina ātri, runā daudz'],['GRANTS & GĀZE','#b3202a','#ffffff','šķembas · smilts · piegāde'],
 ['VENTIĻU BRĀĻI','#17375e','#ffffff','motoru remonts Priekulē'],['SPRAUSLAS','#e9e6dc','#1d5a86','tīra strūkla'],
 ['PĪRĀGU BOKSS','#e2902a','#23180d','karsti no plkst. 9'],['TURBO','#1d1f22','#e8452f','svilpj kā nākas']];
const SIGNS=[['LĪGO','#981d2b','#fff6df'],['LĪGO   /   FINIŠS','#1c2124','#fff6df'],['←   APLIS','#764213','#fff6df'],['DŽOKERS  ↑','#105a71','#fff6df'],['PRIEKULE  •  LĪGO','#85202b','#fff6df'],['STARTS','#1c2124','#fff6df']];
/** All printed cloth and boards in one picture: two columns of eight, the last row holds the numbers of the posts. */
function prints(){
 const S=pick(512,1024,1024,2048),W=S/2,H=S/8,canvas=document.createElement('canvas');canvas.width=canvas.height=S;
 const c=canvas.getContext('2d'),spots=new Map(),random=dice(5);
 const slot=(name,k,w=W)=>{const x=k%2*W,y=Math.floor(k/2)*H;spots.set(name,[x/S+.001,1-(y+H)/S+.001,(x+w)/S-.001,1-y/S-.001]);return [x,y]};
 const worn=(x,y,w,h)=>{
  for(let i=0;i<120;i++){c.fillStyle=random()<.55?'#0000000c':'#ffffff10';c.beginPath();c.ellipse(x+random()*w,y+random()*h,random()*w*.06,random()*h*.09,random()*3,0,7);c.fill()}
  const mud=c.createLinearGradient(0,y+h,0,y+h*.45);mud.addColorStop(0,'#6b563c9c');mud.addColorStop(1,'#6b563c00');c.fillStyle=mud;c.fillRect(x,y+h*.45,w,h*.55);
  c.fillStyle='#6b563c70';for(let i=0;i<70;i++){const r=random()*h*.018;c.beginPath();c.arc(x+random()*w,y+h-random()**2*h*.8,r,0,7);c.fill()}
 };
 ADS.forEach(([text,paper,ink,small],k)=>{
  const [x,y]=slot(text,k);c.save();c.beginPath();c.rect(x,y,W,H);c.clip();
  c.fillStyle=paper;c.fillRect(x,y,W,H);c.fillStyle=ink;
  if(k%3===0){c.globalAlpha=.9;c.beginPath();c.moveTo(x,y+H);c.lineTo(x+W*.10,y+H);c.lineTo(x+W*.17,y);c.lineTo(x,y);c.fill();c.globalAlpha=1}
  if(k%3===1)c.fillRect(x,y+H*.86,W,H*.055);
  c.textAlign='center';c.textBaseline='middle';const mid=x+W*(k%3===0?.57:.5);
  c.font=`italic 900 ${H*.47}px "Arial Black",Arial,sans-serif`;c.fillText(text,mid,y+H*.42,W*(k%3===0?.76:.92));
  c.font=`600 ${H*.135}px Arial,sans-serif`;c.fillText(small,mid,y+H*.755,W*.8);
  // Hems and eyelets.
  c.strokeStyle='#00000030';c.lineWidth=H*.012;c.strokeRect(x+H*.03,y+H*.03,W-H*.06,H*.94);c.fillStyle='#8d8d88';
  for(let i=0;i<=8;i++)for(const v of [.05,.95]){c.beginPath();c.arc(x+W*(.02+.96*i/8),y+H*v,H*.014,0,7);c.fill()}
  worn(x,y,W,H);c.restore();
 });
 SIGNS.forEach(([text,paper,ink],i)=>{
  const [x,y]=slot(text,8+i);c.save();c.beginPath();c.rect(x,y,W,H);c.clip();c.fillStyle=paper;c.fillRect(x,y,W,H);c.strokeStyle=ink;c.lineWidth=H*.035;c.strokeRect(x+H*.05,y+H*.05,W-H*.1,H*.9);
  c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.font=`900 ${H*.66}px Arial,sans-serif`;c.fillText(text,x+W/2,y+H*.53,W*.9);worn(x,y,W,H);c.restore();
 });
 for(let i=0;i<8;i++){const x=i*S/8,y=7*H;spots.set('T'+(i+1),[x/S+.001,.001,(x+S/8)/S-.001,1/8-.001]);c.fillStyle='#ffa329';c.fillRect(x,y,S/8,H);c.strokeStyle=c.fillStyle='#191d20';c.lineWidth=H*.05;c.strokeRect(x+H*.06,y+H*.06,S/8-H*.12,H*.88);c.textAlign='center';c.textBaseline='middle';c.font=`900 ${H*.62}px Arial,sans-serif`;c.fillText(i+1,x+S/16,y+H*.54);worn(x,y,S/8,H)}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=pick(2,4,8,16);
 return {map,spots};
}
/** An orange safety net, a hand's width in the picture. */
function mesh(){
 const S=128,canvas=document.createElement('canvas');canvas.width=canvas.height=S;const c=canvas.getContext('2d');
 c.clearRect(0,0,S,S);c.fillStyle='#e8641a';
 for(let i=0;i<4;i++){c.fillRect(0,i*S/4,S,S*.055);c.fillRect(i*S/4,0,S*.045,S)}
 c.fillStyle='#d05510';c.fillRect(0,0,S,S*.09);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=pick(1,2,4,8);return map;
}

// --- shapes ----------------------------------------------------------------
/** A person who stands: shape of the town's walkers with the arms bent, and another colour for the jacket. */
function standing(kind,seed,[lift,bend,spread=.1],[lift2,bend2,spread2=.1],top){
 const g=personShape({kind,seed}),{position:p,skinIndex:s,skinWeight:w,color:c}=g.attributes,v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),euler=new T.Euler(),X=new T.Vector3(1,0,0);
 const JACKETS=['#4a5866','#545c4e','#7e4a42','#2e3540','#6a6d70','#94835a','#4a5653'].map(q=>new T.Color(q)),mine=JACKETS[seed%7],paint=top&&new T.Color(top);
 const arm=(o,side,up,fold,wide)=>{ // the forearm first, then all of it from the shoulder
  if(o){v.set(side*.225,1.11,0);a.sub(v).applyAxisAngle(X,-fold).add(v)}
  v.set(side*.205,1.385,0);a.sub(v).applyEuler(euler.set(-up,0,side*wide)).add(v);
 };
 for(let i=0;i<p.count;i++){
  b.set(0,0,0);
  for(const k of [0,1,2,3]){
   const share=w.getComponent(i,k);if(!share)continue;const o=s.getComponent(i,k);a.fromBufferAttribute(p,i);
   if(o===7||o===8)arm(o===8,1,lift,bend,spread);if(o===9||o===10)arm(o===10,-1,lift2,bend2,spread2);
   b.addScaledVector(a,share);
  }
  p.setXYZ(i,b.x,b.y,b.z);
  // The jacket is every shade of its colour.
  if(paint){const s=c.getY(i)/mine.g;if(Math.abs(c.getX(i)-mine.r*s)+Math.abs(c.getZ(i)-mine.b*s)<.006&&s>.4&&s<1.4)c.setXYZ(i,paint.r*s,paint.g*s,paint.b*s)}
 }
 g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');g.computeVertexNormals();return g;
}
/** A lattice of tubes between two points, as stage builders use. */
function truss(k,[a,b,c],[d,e,f],size,color){
 const from=new T.Vector3(a,b,c),to=new T.Vector3(d,e,f),way=to.clone().sub(from),len=way.length();way.normalize();
 const side=new T.Vector3(Math.abs(way.y)>.9?1:0,Math.abs(way.y)>.9?0:1,0),other=new T.Vector3().crossVectors(way,side).normalize(),h=size/2;
 const at=(t,u,v)=>from.clone().addScaledVector(way,t*len).addScaledVector(side,u*h).addScaledVector(other,v*h).toArray();
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]],n=Math.max(2,Math.round(len/(size*1.6)));
 for(const [u,v] of corners)k.rod(.025,at(0,u,v),at(1,u,v),color,6);
 for(let i=0;i<n;i++)for(let j=0;j<4;j++){const [u,v]=corners[j],[p,q]=corners[(j+1)%4];k.rod(.011,at(i/n,...(i%2?[u,v]:[p,q])),at((i+1)/n,...(i%2?[p,q]:[u,v])),color,4)}
 for(const t of [0,1])for(let j=0;j<4;j++)k.rod(.018,at(t,...corners[j]),at(t,...corners[(j+1)%4]),color,5);
}
function gate(){
 const k=kit();
 for(const s of [-1,1]){
  truss(k,[s*7,.12,0],[s*7,5.55,0],.34,steel);
  k.box(1.1,.12,1.3,0x5f6462,[s*7,.06,0]).box(.62,.44,.62,0xa09c91,[s*7.0,.34,.62],[0,.1,0],.7).box(.62,.44,.62,0x99958a,[s*7.0,.34,-.62],[0,-.06,0],.7);
  // Chequered sleeves around the feet, soft for whoever slides into them.
  for(let i=0;i<4;i++)for(let j=0;j<2;j++)k.box(.30,.44,.60,(i+j)%2?0x1d2021:cream,[s*7+(j?.15:-.15),.36+i*.44,0]);
 }
 truss(k,[-7,5.38,0],[7,5.38,0],.34,steel);
 // Lamps on the beam, and the wires that hold the gate.
 for(const x of [-4.8,-1.6,1.6,4.8])k.box(.34,.24,.16,dark,[x,5.72,.10],[.35,0,0]).box(.28,.18,.02,0xe9e7da,[x,5.70,.19],[.35,0,0]);
 for(const s of [-1,1])for(const e of [-1,1])k.rod(.008,[s*7,5.3,0],[s*8.9,.05,e*2.6],0x4a4f50,3);
 return k.done();
}
function post(){
 const k=kit();
 for(const u of [-1,1])for(const v of [-.78,.78])k.box(.11,3.0,.11,wood,[u,.95,v],[0,0,0],.7);
 for(let i=0;i<13;i++)k.box(.165,.045,1.86,i%3?plank:0x86704f,[-1.06+i*.177,1.25,0]);
 for(const v of [-.85,.85])k.box(2.3,.14,.05,wood,[0,1.16,v]);
 for(const v of [-.84,.84])for(const y of [1.72,2.32])if(v<0||y>2)k.box(2.24,.10,.035,plank,[0,y,v]);
 for(const y of [1.72,2.32])k.box(.035,.10,1.7,plank,[1.05,y,0]);
 for(const s of [-1,1])k.rod(.028,[s*1.06,.05,-.78],[-s*1.06,1.1,-.78],wood,4).rod(.028,[s*1.06,.05,.78],[-s*1.06,1.1,.78],wood,4);
 // A ladder, a roof of boards, the extinguisher and the rolled flags.
 for(const v of [-.24,.24])k.rod(.032,[-1.75,.02,v],[-1.10,1.95,v],wood,5);
 for(let i=0;i<5;i++)k.box(.05,.035,.5,plank,[-1.66+i*.115,.28+i*.34,0]);
 for(const u of [-1,1])for(const v of [-.78,.78])k.box(.07,.75,.07,wood,[u,2.75,v]);
 k.box(2.5,.035,2.1,0x5f6a63,[0,3.17,0],[.09,0,0]).box(2.5,.02,2.1,0x4c564f,[0,3.145,0],[.09,0,0]);
 k.add(new T.CylinderGeometry(.075,.075,.46,10),0xb3231f,[.86,1.52,.62]).rod(.018,[.86,1.75,.62],[.86,1.84,.62],dark,6);
 for(const [x,c] of [[.62,0xe8c21c],[.70,0xc22a22],[.78,0x2f62a8]])k.rod(.012,[x,1.3,-.68],[x+.05,2.55,-.76],0xcdbf9f,4).add(new T.CylinderGeometry(.035,.05,.55,6),c,[x+.045,2.25,-.735],[0,0,-.04]);
 return k.done();
}
function hut(){
 const k=kit();
 // A shipping container below, an open deck with a roof above it.
 k.box(6.4,2.6,2.9,0xc9c5b5,[0,1.42,0],[0,0,0],.82);
 for(const z of [-1.47,1.47])for(let i=0;i<30;i++)k.box(.11,2.3,.05,i%2?0xd7d3c4:0xc2beae,[-3.05+i*.21,1.42,z],[0,0,0],.8);
 for(const y of [.14,2.70])for(const z of [-1.48,1.48])k.box(6.44,.15,.10,0x7d2a2c,[0,y,z]);
 for(const x of [-3.2,3.2])for(const z of [-1.46,1.46])k.box(.14,2.66,.14,0x7d2a2c,[x,1.42,z]);
 k.box(.95,2.0,.06,0x6b7376,[2.3,1.14,-1.51]).box(.05,.16,.05,dark,[2.66,1.15,-1.56]).box(1.5,.8,.06,0x26343c,[-1.9,1.72,-1.51]).box(1.6,.06,.12,cream,[-1.9,1.29,-1.53]);
 for(let i=0;i<24;i++)k.box(.255,.045,3.5,i%3?plank:0x86704f,[-3.0+i*.262,2.83,0]);
 for(const x of [-3.05,-1.02,1.02,3.05])for(const z of [-1.62,1.62])k.rod(.032,[x,2.85,z],[x,5.0,z],steel,7);
 for(const z of [-1.62,1.62])for(const y of [3.35,3.85])k.rod(.022,[-3.05,y,z],[3.05,y,z],steel,6);
 for(const x of [-3.05,3.05])for(const y of [3.35,3.85])k.rod(.022,[x,y,-1.62],[x,y,1.62],steel,6);
 // The roof is a sheet in waves.
 for(let i=0;i<34;i++)k.box(.215,.022,4.1,i%2?0xa9aeaa:0x969c98,[-3.52+i*.2135,5.07+(i%2)*.022,0],[.05,0,0]);
 k.box(2.0,.05,.6,0x9c8b70,[.9,3.62,-1.25]).box(.5,.34,.04,0x15191c,[.6,3.84,-1.2]).box(.42,.3,.3,dark,[-2.7,4.7,-1.7],[.3,.3,0]).box(.42,.3,.3,dark,[2.7,4.7,-1.7],[.3,-.3,0]);
 k.rod(.02,[-2.9,5.05,1.5],[-2.9,8.2,1.5],steel,5);
 for(let i=0;i<11;i++)k.box(.95,.045,.27,plank,[3.9,.25+i*.255,1.35-i*.27]); // stairs
 for(const x of [3.42,4.38])k.rod(.035,[x,.06,1.5],[x,2.85,-1.45],steel,5).rod(.02,[x,1.05,1.5],[x,3.8,-1.45],steel,5);
 return k.done();
}
/** A folding tent: four legs, a roof with a hanging edge, a wall at the back. Metres: 4.4 by 4.4. */
function tent(color,wall){
 const k=kit(),r=2.2,h=2.25,shade=new T.Color(color).multiplyScalar(.82).getHex();
 for(const a of [-1,1])for(const b of [-1,1]){k.box(.05,h,.05,0xc9ccc9,[a*r,h/2,b*r]).box(.18,.02,.18,steel,[a*r,.01,b*r]).add(new T.CylinderGeometry(.16,.18,.24,9),0x6f7274,[a*(r-.22),.12,b*(r-.22)])}
 for(const a of [-1,1])k.rod(.014,[-r,h-.45,a*r],[r,h-.1,a*r],0xb9bcb8,4).rod(.014,[r,h-.45,a*r],[-r,h-.1,a*r],0xb9bcb8,4);
 // Four sagging sides that meet in a point.
 const pos=[],n=8,rise=t=>h+1.05*(t*.72+.28*t*t);
 for(let s=0;s<4;s++){const c=Math.cos(s*TAU/4),q=Math.sin(s*TAU/4),put=(u,t)=>{const w=r*(1-t)*u,d=r*(1-t),y=rise(t)-.09*Math.sin(Math.PI*(u+1)/2)*(1-t);pos.push(w*c+d*q,y,-w*q+d*c)};
  for(let i=0;i<n;i++)for(let j=0;j<4;j++){const u=-1+2*i/n,v=-1+2*(i+1)/n,t=j/4,e=(j+1)/4;put(u,t);put(v,t);put(v,e);put(u,t);put(v,e);put(u,e)}}
 const roof=new T.BufferGeometry();roof.setAttribute('position',new T.Float32BufferAttribute(pos,3));roof.computeVertexNormals();k.add(roof,color);
 for(let s=0;s<4;s++)for(let i=0;i<8;i++){const x=(i-3.5)*.55,c=s*TAU/4;k.box(.55,.26+.05*(i%2),.012,i%2?color:shade,[x*Math.cos(c)+r*Math.sin(c),h-.13-.09*Math.sin(Math.PI*(i+.5)/8),-x*Math.sin(c)+r*Math.cos(c)],[0,c,0])}
 if(wall)k.box(4.36,2.1,.015,shade,[0,1.12,-r]);
 // What a team brings along.
 k.box(1.7,.05,.7,0xa8a391,[-.9,.76,-1.5]);for(const x of [-1.6,-.2])for(const z of [-1.8,-1.2])k.rod(.018,[x,0,z],[x,.75,z],steel,5);
 k.box(.72,.86,.46,0xa3231f,[1.35,.47,-1.55]);for(let i=0;i<5;i++)k.box(.66,.012,.01,0x3b3b3b,[1.35,.2+i*.15,-1.315]);
 k.box(.42,.25,.24,0x2c5a8c,[-1.3,.91,-1.5]).box(.3,.3,.2,0xd9d6ca,[-.7,.94,-1.52]).add(new T.CylinderGeometry(.13,.13,.36,9),0x3a6a3f,[-.35,.96,-1.5]);
 for(const [x,z,c] of [[.45,-1.6,0xb1211d],[.75,-1.75,0x2f5a34]])k.box(.17,.44,.34,c,[x,.23,z]).box(.05,.06,.2,c,[x,.48,z]);
 for(const [x,z,n] of [[1.55,.9,4],[-1.75,.6,3]])for(let i=0;i<n;i++){k.add(new T.TorusGeometry(.235,.095,7,14).rotateX(Math.PI/2),0x1b1c1d,[x+i*.012,.11+i*.2,z]).add(new T.CylinderGeometry(.17,.17,.14,10),i%2?0xc9cac6:0xd6d3c6,[x+i*.012,.11+i*.2,z])}
 // A jack on small wheels, a compressor, somebody's chair.
 k.box(1.0,.12,.26,0xc24a1c,[.2,.12,.55],[0,.5,0]).rod(.02,[-.25,.15,.8],[-.75,.95,1.1],0x3a3d3f,5);
 k.box(.36,.05,.36,0x2d4a6a,[-.5,.44,-.5]).box(.36,.44,.04,0x2d4a6a,[-.5,.68,-.68],[-.15,0,0]);for(const x of [-.66,-.34])k.rod(.014,[x,0,-.34],[x,.45,-.66],steel,4).rod(.014,[x,0,-.66],[x,.45,-.34],steel,4);
 return k.done();
}
/** A trailer for a car: deck of sheet, four small wheels, ramps and a drawbar. Its length lies along z. */
function trailer(){
 const k=kit(),grey=0x9ea4a3;
 for(const s of [-1,1]){
  k.box(.10,.14,4.5,0x7f8685,[s*.93,.52,0]).box(.46,.035,4.4,grey,[s*.66,.60,0]).box(.05,.13,4.4,0x8c9392,[s*.905,.66,0]);
  for(let i=0;i<11;i++)k.box(.44,.012,.05,0x7c8382,[s*.66,.625,-2+i*.4]);
  for(const z of [-.38,.38])k.add(new T.CylinderGeometry(.30,.30,.19,16).rotateZ(Math.PI/2),0x1c1d1e,[s*1.10,.30,z]).add(new T.CylinderGeometry(.17,.17,.20,12).rotateZ(Math.PI/2),0xc2c5c3,[s*1.105,.30,z]);
  k.box(.27,.035,1.62,0x59605f,[s*1.10,.66,0]).box(.27,.2,.03,0x59605f,[s*1.10,.57,.80]).box(.27,.2,.03,0x59605f,[s*1.10,.57,-.80]);
  k.box(.40,.05,1.7,0x8a908f,[s*.66,.33,3.02],[.36,0,0]).box(.09,.10,.05,0xb2241f,[s*.86,.50,2.27]).rod(.035,[s*.9,.5,-2.2],[0,.46,-3.5],0x7f8685,6);
 }
 for(const z of [-2.15,-1.1,0,1.1,2.15])k.box(1.8,.09,.08,0x7f8685,[0,.50,z]);
 k.box(1.98,.12,.04,0x31383a,[0,.42,2.26]).box(.5,.11,.015,0xe9e5d5,[0,.42,2.285]).rod(.03,[.22,.03,-3.0],[.22,.85,-3.0],steel,7).add(new T.CylinderGeometry(.09,.09,.06,10).rotateZ(Math.PI/2),dark,[.22,.09,-3.0]).box(.22,.26,.28,0x3c4446,[0,.72,-2.35]);
 return k.done();
}
/** What a person looks like from far away. */
function plainFigure(top,[left,right]){
 const k=kit(),skin=0xc99476;
 for(const s of [-1,1])k.add(new T.CylinderGeometry(.082,.052,.86,6),0x33383f,[s*.095,.47,0]).box(.09,.07,.24,0x1f1d1c,[s*.1,.035,.04]);
 k.add(new T.CylinderGeometry(.165,.172,.58,8).scale(1,1,.70),top,[0,1.15,0],[0,0,0],.85).add(new T.SphereGeometry(.115,7,5).scale(.8,1.15,.95),skin,[0,1.60,.01]).add(new T.SphereGeometry(.108,7,4,0,TAU,0,1.6),0x3b2f27,[0,1.64,-.012]);
 for(const [s,[lift,bend]] of [[1,left],[-1,right]]){
  const a=new T.Vector3(0,-.275,0).applyAxisAngle(new T.Vector3(1,0,0),-lift),b=new T.Vector3(0,-.28,0).applyAxisAngle(new T.Vector3(1,0,0),-lift-bend),p=[s*.205,1.385,0],q=[s*.225,1.385+a.y,a.z];
  k.rod(.055,p,q,top,6).rod(.045,q,[s*.19,q[1]+b.y,q[2]+b.z],top,6).add(new T.SphereGeometry(.045,5,4),skin,[s*.185,q[1]+b.y*1.13,q[2]+b.z*1.13]);
 }
 return k.done();
}
/** A tall flag on a bent pole, blown to one side. */
function feather(color,edge){
 const k=kit(),pos=[],bend=t=>[.02+.62*Math.max(0,t-.55)**2*4.9,4.1*t-.55*Math.max(0,t-.8)**2*4],n=14,tip=t=>.62*Math.min(1,.45+t*1.2)*(t>.86?1-(t-.86)*3.4:1);
 for(let i=0;i<n;i++){const [a,b]=bend(i/n),[c,d]=bend((i+1)/n);k.rod(.018-.010*i/n,[a,b,0],[c,d,0],0xd9dad6,5)}
 for(let i=0;i<n;i++)for(let j=0;j<3;j++){
  const at=(ti,tj)=>{const t=.17+.80*ti/n,[x,y]=bend(t),w=tip(t);return [x-(tj/3)*w*(t>.9?.6:1),y,.07*Math.sin(tj*1.5+t*7)*(tj/3)]};
  const [a,b,c,d]=[at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j)],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...a,...c,...b,...a,...d,...c],3));g.computeVertexNormals();k.add(g,i<2||j===2&&i%5<1?edge:color);
 }
 k.add(new T.CylinderGeometry(.05,.05,.3,7),dark,[.02,.12,0]).box(.62,.05,.08,dark,[0,.03,0]).box(.08,.05,.62,dark,[0,.03,0]);
 return k.done();
}
/** Dry grass and weeds for the backs of the banks, a clump half a metre wide. */
function weeds(){
 const pos=[],rgb=[],random=dice(404),tint=new T.Color();
 for(let i=0;i<20;i++){
  const a=random()*TAU,r=.24*Math.sqrt(random()),x=r*Math.cos(a),z=r*Math.sin(a),b=random()*TAU,h=.16+random()*.34,w=.008+random()*.007,lean=h*(.2+random()*.5),c=Math.cos(b),s=Math.sin(b);
  tint.set(random()<(december?.8:.35)?0xb4a468:random()<.5?0x6f8440:0x5d7436);
  const p=[[x-s*w,-.03,z+c*w,.4],[x+s*w,-.03,z-c*w,.4],[x+c*lean*.35+s*w*.8,h*.6,z+s*lean*.35-c*w*.8,.85],[x+c*lean*.35-s*w*.8,h*.6,z+s*lean*.35+c*w*.8,.85],[x+c*lean,h,z+s*lean,1.15]];
  for(const q of [0,1,2,0,2,3,3,2,4]){pos.push(p[q][0],p[q][1],p[q][2]);rgb.push(tint.r*p[q][3],tint.g*p[q][3],tint.b*p[q][3])}
 }
 const g=new T.BufferGeometry(),n=[];for(let i=0;i<pos.length;i+=3)n.push(0,1,0);
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));return g;
}

/** The soil of the banks: the stones and clods of the gravel road on the slope, grass on the back. */
function soil(){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 m.onBeforeCompile=s=>{
  s.uniforms.dirt=groundMaps.dirt;s.uniforms.lawn=groundMaps.lawn;
  s.vertexShader='attribute float sod;varying float vSod;varying vec3 clod;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n clod=position;vSod=sod;');
  s.fragmentShader='uniform sampler2D dirt,lawn;varying float vSod;varying vec3 clod;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   // Steep sides are read along the slope, so nothing is stretched.
   vec2 at=clod.xz+vec2(clod.y*.62,clod.y*.48);
   vec3 near_=texture2D(dirt,at*.41).rgb,far_=texture2D(dirt,at*.093+.4).rgb;
   float grain=near_.g-.345,rise=grain*1.6+(far_.g-.345)*1.5;
   vec3 earth=mix(vec3(.385,.325,.255),vec3(.575,.505,.415),smoothstep(-.35,.45,rise))+grain*.95;
   vec3 turf=texture2D(lawn,at*.43).rgb/vec3(.36,.42,.20)*mix(vec3(${december?'.37,.35,.22':'.36,.40,.19'}),vec3(.47,.45,.27),smoothstep(-.2,.3,far_.g-.345));
   vec3 paint=mix(earth,turf,smoothstep(.36,.64,vSod+rise*.5));
   diffuseColor.rgb*=pow(max(paint,vec3(.02)),vec3(2.2));
  `).replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
   {
    vec3 px=-dFdx(vViewPosition),py=-dFdy(vViewPosition);float foot=max(length(px),length(py)),high=.085*(1.-smoothstep(.02,.09,foot));
    if(high>.001){vec2 slope=vec2(dFdx(rise),dFdy(rise))*high;vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1)*faceDirection;
     vec3 lean=sign(det)*(slope.x*r1+slope.y*r2);normal=normalize(abs(det)*normal-lean*min(1.,.8*abs(det)/max(length(lean),1e-9)));}
   }`);
 };
 return m;
}

// --- the place ---------------------------------------------------------------
/** Builds everything into `group` and returns the function for every frame. */
export function ligoDetails(group){
 const y=roadHeight(),random=dice(2506),updates=[];
 const many=(name,near,o)=>{const k=instances(group,{name:'Līgo · '+name,near,...o});updates.push(k.update);return k};
 const solid=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;group.add(o);return o};
 /** Local places: `u` across, `v` ahead of `dir`. A shape made with kit() looks back along -v with its +z. */
 const frame=(x,z,dir)=>{const c=Math.cos(dir),s=Math.sin(dir);return {x,z,dir,h:y(x,z),yaw:-dir,at:(u,v)=>[x+c*u+s*v,z+s*u-c*v]}};
 const {map,spots}=prints();
 const cloth={p:[],n:[],uv:[],index:[]};
 /** Printed cloth or a board from the left lower to the right upper corner, seen from -v. `slack` lets it sag and fold. */
 function print(F,u,b,v,w,h,name,slack=0,turn=0){
  const [a,c,d,e]=spots.get(name),nu=slack?10:1,nv=slack?3:1,first=cloth.p.length/3,cos=Math.cos(turn),sin=Math.sin(turn),[nx,nz]=[F.at(sin,-cos),F.at(0,0)].reduce((p,q)=>[p[0]-q[0],p[1]-q[1]]);
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   const s=i/nu,t=j/nv,q=(s-.5)*w,fold=slack*(.05*Math.sin(s*9.4+name.length)*(1-t*.5)+.035*Math.sin(s*23+t*4)*(1-t));
   const [X,Z]=F.at(u+q*cos+fold*sin,v+q*sin-fold*cos),ground=slack?y(X,Z):F.h;
   cloth.p.push(X,ground+b+(t-.5)*h-slack*.045*Math.sin(Math.PI*s)*(t),Z);cloth.n.push(nx,.12*slack,nz);cloth.uv.push(a+(d-a)*s,c+(e-c)*t);
  }
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=first+j*(nu+1)+i;cloth.index.push(k,k+1,k+nu+2,k,k+nu+2,k+nu+1)}
 }

 const lanes=near(16);for(const t of tracks)for(let i=1;i<t.p.length;i++)lanes.add(t.p[i-1],t.p[i],14,[t.p[i-1],t.p[i],t]);
 /** Is this spot within `m` metres of the edge of a lane, other than `mine`? */
 const onLane=(x,z,m,mine)=>lanes.at(x,z).some(([a,b,t])=>{if(t===mine)return false;const [u,v]=foot(x,z,a,b);return Math.hypot(u-x,v-z)<t.w/2+m});

 // Banks and tyre walls. The profile of a bank is the one that cars feel, see cushion.js.
 const wall={p:[],c:[],sod:[],index:[]},tyres=many('riepas',tyre(pick(8,10,12,18)),{far:tyre(8,true),lod:pick(20,24,26,42),reach:pick(57,90,126,190),shadow:pick(0,30,40,70),
  material:new T.MeshLambertMaterial({map:tread()})}),grass=many('zāle uz vaļņiem',weeds(),{reach:pick(0,30,42,75)});
 const rows=[],core=kit();
 for(const {line,bank,tops,side} of edges){
  if(bank){
   const parts=ultra?3:2,PROFILE=[[-.74,-.14,0],[-.42,.24,0],[-.08,.66,0],[.26,1,0],[.72,.99,.45],[1.3,.88,.85],[2.2,.42,1],[3.3,-.20,1]];let last=null;
   for(let i=0;i<line.length;i++)for(let q=0;q<(i<line.length-1?parts:1);q++){
    const t=q/parts,row=wall.p.length/3,top=tops[i]+((tops[i+1]??tops[i])-tops[i])*t;
    PROFILE.forEach(([u,h,sod],k)=>{
     const A=beside(line,i,u),B=i<line.length-1?beside(line,i+1,u):A,j=k&&k<7?.09:0,x=A[0]+(B[0]-A[0])*t+(random()-.5)*j*2,z=A[1]+(B[1]-A[1])*t+(random()-.5)*j*2;
     const height=h<0?h:h*top+(random()-.5)*j*1.1;
     wall.p.push(x,y(x,z)+height,z);const s=.86+random()*.2-(k<2?.14:0);wall.c.push(s,s,s);wall.sod.push(Math.min(1,sod*.9+(cloud(x,z,2.3)-.5)*.7));
     if(sod>.4&&k<7&&random()<(ultra?.62:.3))grass.put({x:x+(random()-.5)*.5,z:z+(random()-.5)*.5,y:y(x,z)+height-.02,yaw:random()*6,scale:.75+random()*.8,color:[0xffffff,0xe6dcc0,0xd8e0c0][Math.floor(random()*3)]});
    });
    if(last!==null)for(let k=0;k<7;k++)wall.index.push(last+k,row+k+1,row+k,last+k,last+k+1,row+k+1);
    last=row;
   }
   continue;
  }
  let along=.39,n=0;
  for(let i=1;i<line.length;i++){
   const [a,b]=line[i-1],[u,v]=line[i],dx=u-a,dz=v-b,len=Math.hypot(dx,dz),x=(a+u)/2,z=(b+v)/2,high=2+Number(x>2065&&z> -1365&&z< -1230);
   core.box(.32,high*.20,len+.04,0x1d1b19,[x,y(x,z)+high*.105,z],[-Math.atan2(y(u,v)-y(a,b),len),Math.atan2(dx,dz),0]);
   for(;along<len;along+=.86,n++){
    const X=a+dx*along/len,Z=b+dz*along/len,h=y(X,Z);
    // Some stretches are painted in groups of red and white, most tyres are just old.
    const painted=cloud(X,Z,31)>.52,group_=Math.floor(n/4)%2,tilt=random()<.06;
    for(let k=0;k<high;k++){
     const paint=painted&&(k===high-1||group_)?(group_?0xd8433a:0xf6f1e4):[0x5a5754,0x66625d,0x4d4b49,0x77706a,0x847a6d][Math.floor(random()*5)];
     tyres.put({x:X+(random()-.5)*.07,y:h+.105+k*.236,z:Z+(random()-.5)*.07,yaw:random()*6,pitch:(random()-.5)*(tilt?.22:.07),roll:(random()-.5)*.07,scale:.94+random()*.1,color:paint});
    }
   }
   along-=len;
  }
  rows.push({line,side});
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(wall.p,3));g.setAttribute('color',new T.Float32BufferAttribute(wall.c,3));g.setAttribute('sod',new T.Float32BufferAttribute(wall.sod,1));g.setIndex(wall.index);g.computeVertexNormals();
 solid(g,soil()).name='Līgo · zemes vaļņi';solid(core.done(),plainMaterial()).name='Līgo · riepu serde';

 // Stones thrown out of the lane lie along both sides of it.
 const pebble=many('šķembas',kit().add(new T.IcosahedronGeometry(.5,0),0xffffff,[0,.1,0],[0,0,0],.55).done(),{reach:pick(0,22,34,48)});
 for(const lane of tracks)for(const side of [-1,1])for(let {p,w}=lane,i=1;i<p.length;i++){
  const len=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
  for(let n=Math.floor(len*pick(0,1.5,4,7)+random());n>0;n--){
   const u=side*(w/2+.45-2.1*random()**1.6),t=random(),a=beside(p,i-1,u),b=beside(p,i,u),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,size=.028+.10*random()**2.8;
   if(onLane(x,z,-1.6,lane))continue;
   pebble.put({x,z,y:y(x,z),yaw:random()*6,pitch:random()*.7,roll:random()*.7,scale:size*(1+random()*.5),sy:size*(.55+random()*.4),color:[0xa39c90,0xb9ac98,0x8b867d,0xc4b79f,0xa8957b][Math.floor(random()*5)]});
  }
 }
 // Printed cloth on posts behind some of the tyre walls, never where another lane or the way to the paddock runs.
 const ways=town.roads.filter(r=>r.k==='track'&&r.box[2]>1890&&r.box[0]<2260&&r.box[3]>-1470&&r.box[1]<-1160),clear=(x,z,m)=>!onLane(x,z,m)&&!ways.some(r=>closeTo([x,z],r.p,r.w/2+m-.8));
 const frames=kit(),W=5.2;let ad=0,framed=0;
 for(const {line,side} of rows){
  let run=1.5;
  for(let i=1;i<line.length;i++){
   const [a,b]=line[i-1],[u,v]=line[i],len=Math.hypot(u-a,v-b);run+=len;if(run<W+1.1)continue;
   const dx=(u-a)/len,dz=(v-b)/len,nx=-dz*side,nz=dx*side,x=(a+u)/2+nx*.85,z=(b+v)/2+nz*.85;
   if(cloud(x,z,38)<.55||![-1,0,1].every(k=>clear(x+dx*k*W/2,z+dz*k*W/2,1.35)))continue;
   run=0;const F=frame(x,z,Math.atan2(nx,-nz)),flip=ad++;
   print(F,0,1.02,0,W-.1,.92,ADS[(flip*3+(flip>>3))%8][0],1);
   for(const k of [-1,0,1]){const [X,Z]=F.at(k*W/2,.05),h=y(X,Z);frames.rod(.028,[X,h-.2,Z],[X,h+1.56,Z],wood,6);framed++}
   for(const top of [.555,1.48]){const [A,B]=[-1,1].map(k=>{const [X,Z]=F.at(k*W/2,.02);return [X,y(X,Z)+top,Z]});frames.rod(.006,A,B,0x777c7b,3)}
  }
 }
 // Start and finish.
 const put=(k,F,shape,u=0,b=0,v=0,turn=0)=>{const [x,z]=F.at(u,v);k.push([shape,x,F.h+b,z,F.yaw+turn])},placed=[];
 for(const side of [-1,1]){
  const [x,z]=beside(grid,7,side*9.5),F=frame(x,z,ligoStart.dir),k=kit();
  truss(k,[0,.05,0],[0,4.65,0],.24,steel);
  k.box(.9,.1,.9,0x5f6462,[0,.05,0]).box(.5,.36,.5,0xa09c91,[0,.28,.42],[0,.1,0],.7).box(2.72,.98,.05,dark,[0,1.55,.13]).box(1.5,.92,.05,dark,[side*.75,4.18,.13]);
  for(const e of [-1,1])k.rod(.008,[0,4.5,0],[side*1.5,.05,e*2.2],0x4a4f50,3);
  put(placed,F,k.done());print(F,0,1.55,-.165,2.64,.92,'LĪGO');print(F,side*.75,4.18,-.165,1.42,.86,'STARTS');
 }
 const over=frame(...route[0],Math.atan2(route[1][0]-route[0][0],route[0][1]-route[1][1]));
 put(placed,over,gate());
 {const k=kit();k.box(13.4,1.24,.05,0x202426,[0,4.72,.22]);for(const s of [-1,1])for(let i=0;i<9;i++)for(let j=0;j<3;j++)k.box(.40,.40,.02,(i+j)%2?0x1b1e20:cream,[s*(3.28+.40*i),4.32+j*.40,.255]);put(placed,over,k.done())}
 print(over,0,4.72,-.262,6.1,1.20,'LĪGO   /   FINIŠS');
 // The fork marker stands on the island, to the left of the longer route.
 const fork=frame(2197,-1208,2.43),posts_=kit();
 for(const s of [-1,1])posts_.box(.10,2.75,.10,wood,[s*1.17,1.1,-.02],[0,0,0],.7).rod(.035,[s*1.17,1.7,-.05],[s*1.17,.02,-1.1],wood,5);
 posts_.box(3.84,1.58,.05,dark,[0,1.96,.05]);put(placed,fork,posts_.done());
 print(fork,0,2.33,-.082,3.72,.72,'←   APLIS');print(fork,0,1.59,-.082,3.72,.72,'DŽOKERS  ↑');
 // People: near by with faces and hands, further away in plain shapes.
 const toTrack=(x,z)=>{let best=null,least=1e9;for(const {p} of tracks)for(const [u,v] of p){const d=(u-x)**2+(v-z)**2;if(d<least){least=d;best=[u,v]}}return Math.atan2(best[0]-x,best[1]-z)};
 const POSES=[[[.06,.12],[.06,.10]],[[.55,1.75,-.28],[.50,1.70,-.30]],[[.1,.15],[1.05,1.55,-.05]],[[.42,1.95,-.12],[.42,1.9,-.12]],[[2.65,.35,.18],[.08,.12]],[[.62,1.35,-.35],[.66,1.4,-.32]],[[.08,.2],[.75,1.9,-.1]],[[2.5,.5,.1],[2.55,.45,.12]]];
 const COLOURS=[0xb93321,0x27323a,0xd5d1ba,0x475782,0x638445,0xc0ad40,0x607590,0x3a3f44];
 const folk=COLOURS.map((c,i)=>many('skatītāji '+i,standing(i%3===1?'coat':'jacket',i*5+2,...POSES[i],c),{far:plainFigure(c,POSES[i]),lod:pick(0,12,16,30),reach:pick(60,90,130,190),shadow:pick(0,0,30,60)}));
 const marshal=many('tiesneši',standing('jacket',3,[.3,1.5,-.1],[.06,.15],0xf07a24),{far:plainFigure(0xf07a24,POSES[6]),lod:pick(0,12,16,30),reach:pick(60,90,130,190),shadow:pick(0,0,30,60)});
 const lone=(who,F,u,b,v,turn=0)=>{const [x,z]=F.at(u,v);who.put({x,z,y:b===null?y(x,z):F.h+b,yaw:toTrack(x,z)+turn,scale:.94+random()*.11})};

 const tower=many('tiesnešu torņi',post(),{reach:pick(130,180,260,420),shadow:pick(0,40,60,100)});
 for(const [i,[x,z,a]] of [[2116,-1360,3.55],[2180,-1240,.65],[2214,-1199,2.8],[2189,-1340,4.1],[2123,-1395,2.1],[2038,-1434,0],[1928,-1377,1.2],[2040,-1342,.2]].entries()){
  const F=frame(x,z,a);tower.put({x,z,y:F.h,yaw:F.yaw});print(F,0,1.86,-.90,1.14,.64,'T'+(i+1));frames.box(1.18,.68,.03,dark,[...F.at(0,-.875)].flatMap((q,k)=>k?[F.h+1.86,q]:[q]),[0,F.yaw,0]);lone(marshal,F,-.25,1.275,.05,.25);
 }
 const F=frame(2095,-1330,Math.PI+.19);put(placed,F,hut());print(F,-.2,2.30,-1.545,4.6,.62,'PRIEKULE  •  LĪGO');
 lone(marshal,F,1.1,2.855,-1.0);lone(folk[1],F,-1,2.855,-.9,.3);
 // Spectators behind an orange net on wooden posts.
 const net={p:[],uv:[],index:[]};
 for(const [x,z,dir,count] of [[2037,-1301,ligoStart.dir,23],[2128,-1399,1.52,18],[1981,-1450,1.01,12],[2141,-1320,2.1,14],[2070,-1330,1.63,10]]){
  const F=frame(x,z,dir),half=count*1.13/2+.6,n=Math.max(2,Math.round(half*2/2.4)),parts=4;
  for(let i=0;i<=n;i++){const [X,Z]=F.at(-1.1,-half+half*2*i/n),h=y(X,Z);frames.rod(.034,[X,h-.25,Z],[X+(random()-.5)*.07,h+1.22+random()*.08,Z+(random()-.5)*.07],i%4?wood:0x74604a,6)}
  for(let i=0;i<=n*parts;i++){
   const t=i/(n*parts),[X,Z]=F.at(-1.06+.05*Math.sin(i*2.1),-half+half*2*t),h=y(X,Z),sag=.10*Math.sin(Math.PI*(i%parts)/parts);
   net.p.push(X,h+.07+sag*.2,Z,X,h+1.12-sag,Z);net.uv.push(t*half*2/.42,0,t*half*2/.42,2.5);
   if(i){const k=net.p.length/3-4;net.index.push(k,k+2,k+3,k,k+3,k+1)}
  }
  for(let i=0;i<count;i++)lone(folk[Math.floor(random()*8)],F,random()**1.4*2.75-.35,null,(i-count/2)*1.13+(random()-.5)*.49,(random()-.5)*.7);
 }
 const ng=new T.BufferGeometry();ng.setAttribute('position',new T.Float32BufferAttribute(net.p,3));ng.setAttribute('uv',new T.Float32BufferAttribute(net.uv,2));ng.setIndex(net.index);ng.computeVertexNormals();
 const nets=new T.Mesh(ng,new T.MeshLambertMaterial({map:mesh(),alphaTest:.45,side:T.DoubleSide}));nets.name='Līgo · tīkli';nets.receiveShadow=true;group.add(nets);
 // The pink parasol at the S, the tents of the teams, their trailers and tall flags.
 {const F=frame(2124,-1398,0),k=kit();k.rod(.03,[0,0,0],[0,2.75,0],0xcfd2cf,7).add(new T.ConeGeometry(1.62,.55,12,1,true),0xd9759f,[0,2.5,0]);for(let i=0;i<12;i++)if(i%2)k.add(new T.ConeGeometry(1.63,.555,1,1,true,i*TAU/12,TAU/12),0xf0d9e2,[0,2.503,0]);k.add(new T.CylinderGeometry(.24,.27,.14,10),0x6c6f70,[0,.07,0]);put(placed,F,k.done())}
 for(const [i,[x,z,dir,col]] of [[2090,-1292,.9,0x395d92],[2114,-1264,.9,0xd9d6cb],[2041,-1288,ligoStart.dir,0xa8262c]].entries())put(placed,frame(x,z,dir),tent(col,i!==1));
 const drag=many('piekabes',trailer(),{reach:pick(90,140,190,280),shadow:pick(0,30,40,70)});
 for(const [x,z,dir] of [[2087,-1297.6,.9],[2119.4,-1268.2,.9],[2036.4,-1291.6,ligoStart.dir+.1],[2070.4,-1281.5,.05]])drag.put({x,z,y:y(x,z),yaw:-dir});
 const flags=COLOURS.slice(0,1).concat(0x17375e,0xe2902a,0x0f4a38).map((c,i)=>many('karogi '+i,feather(c,cream),{reach:pick(110,160,240,380),shadow:pick(0,40,50,80)}));
 let k=0;for(const [x,z,dir] of [[2041,-1301,ligoStart.dir],[2093,-1337.5,Math.PI],[2057,-1361.6,1.3],[2033,-1361.4,1.3],[2094,-1296.5,.9],[2109.6,-1267.6,.9]])if(clear(x,z,1.2))flags[k++%4].put({x,z,y:y(x,z),yaw:-dir+(random()-.5)*.4});
 // Everything that stands once is one mesh, and so is everything printed.
 const all=[];for(const [shape,x,h,z,yaw] of placed){shape.rotateY(yaw);shape.translate(x,h,z);all.push(shape)}if(framed)all.push(frames.done());
 const still=solid(mergeGeometries(all),plainMaterial());still.name='Līgo · būves';for(const a of all)a.dispose();
 const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(cloth.p,3));cg.setAttribute('normal',new T.Float32BufferAttribute(cloth.n,3));cg.setAttribute('uv',new T.Float32BufferAttribute(cloth.uv,2));cg.setIndex(cloth.index);cg.computeVertexNormals();
 const printed=new T.MeshLambertMaterial({map,side:T.DoubleSide});
 // From behind a banner is only cloth, its letters are not seen the wrong way round.
 printed.customProgramCacheKey=()=>'banner';
 printed.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.51,.48),.93)*.85;')};
 solid(cg,printed).name='Līgo · baneri';
 return (x,z)=>{for(const f of updates)f(x,z)};
}
