// Every weed, flower, fallen leaf and spray of a bush, drawn in code into one picture of 8 by 6 tiles.
import * as T from 'three';
import {handOver} from './memory.js';
import {winter,festive} from './season.js';
import {part} from './device.js';
const {pick}=part('krumi');
import {once} from './once.js';

const names=['pienene','celmallapa','abolins','dadzis','natre','burkskis','biskresins','usne',
 'gara zale','skarene','margrietina','cigorins','ugunspuke','skabene','vibotne','pelaskis',
 'berza lapas','lielas lapas','sausa zale','sausi cemuri','cerinu lapas','jasminu lapas','spirejas lapas','hortenziju lapas',
 'cerini','piladzis','pluskoks','grimonis','mezroze','kaili zari','sarkani zari','miza',
 'jasmins','spireja','hortenzija','rozu krums','salvija','begonija','cerinu ziedi','jasminu ziedi',
 'peonija','floksis','samtene','hosta','lupina','rudbekija','klingerite','astilbe'];
/** The instance colour holds the plant kind. The extra leaves, bark and blossom tiles
 * (20–23, 31, 38–39) are chosen on the individual branches of that plant. */
export const tile=Object.fromEntries(names.map((n,i)=>[n,i]).filter(([n])=>n));
export const BUSH=24,GARDEN=36,ROWS=6;
/** The corner of the first tile and its size in the picture, a little inside its edge. */
export const U0=.002,V0=1-1/ROWS+.002,DU=.121,DV=1/ROWS-.004;
const S=256,TAU=Math.PI*2;

export const plantAtlas=once(()=>{
 const c=document.createElement('canvas'),size=pick(.5,.75,1);
 c.width=8*S*size;c.height=ROWS*S*size;
 const g=c.getContext('2d');g.scale(size,size);g.lineCap='round';
 let seed=4171,weed=true;
 // The plain dice of the town repeat themselves in long rows of draws, which shows as combed leaves.
 const R=()=>{let t=seed=seed+0x6D2B79F5|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};
 const r=(a,b)=>a+(b-a)*R();
 const hsl=(h,s,l)=>`hsl(${h} ${s*.82}% ${l}%)`;
 function line(p,width,color){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(p[0],p[1]);if(p.length>4)g.quadraticCurveTo(p[2],p[3],p[4],p[5]);else g.lineTo(p[2],p[3]);g.stroke()}
 function dot(x,y,q,color,flat=1){g.fillStyle=color;g.beginPath();g.ellipse(x,y,q,q*flat,0,0,TAU);g.fill()}
 // From its foot in the direction `a` (0 is up), one half lighter than the other. `teeth` cuts the edge.
 function leaf(x,y,long,wide,a,h,s,l,teeth=0,heart=false){
  // Greens as in the meadow around them: warmer and paler than a leaf held in the hand.
  if(weed&&h>70&&h<125){h=h*.72+20;l=l*.85+13}
  g.save();g.translate(x,y);g.rotate(a);
  for(const side of [-1,1]){
   g.fillStyle=hsl(h,s,l+side*3.5);g.beginPath();g.moveTo(0,0);
   const n=teeth||6;
   if(heart){
    const w=wide*side;
    g.bezierCurveTo(w*.69,long*.23,w*1.52,-long*.23,w*.64,-long*.60);
    g.quadraticCurveTo(w*.23,-long*.86,0,-long);
   }else for(let i=1;i<=n;i++){
    const t=i/n,w=wide*Math.sin(Math.PI*Math.min(1,t**.8))**.8;
    if(teeth)g.lineTo(side*wide*Math.sin(Math.PI*(t-.5/n)**.8)*1.15,-long*(t-.35/n));
    g.lineTo(side*w*(teeth?.62:1),-long*t);
   }
   g.closePath();g.fill();
  }
  g.strokeStyle=hsl(h-8,s*.7,l+13);g.lineWidth=Math.max(.7,wide*.07);g.beginPath();g.moveTo(0,0);g.lineTo(0,-long*.9);g.stroke();
  g.restore();
 }
 const at=(p,t)=>[(1-t)**2*p[0]+2*t*(1-t)*p[2]+t*t*p[4],(1-t)**2*p[1]+2*t*(1-t)*p[3]+t*t*p[5]];
 /** A stem from the ground to (x,y), bent a little. */
 function stem(x0,x,y,width,color){const p=[x0,254,x0+(x-x0)*.25,254-(254-y)*.6,x,y];line(p,width,color);return p}
 // Stems of uneven height, the ones at the sides lean out: head x and y, foot x.
 const heads=(n,wide,top,low,draw)=>{for(let i=0;i<n;i++){const u=(i+.5)/n-.5+r(-.42,.42)/n,y=i===n>>1?top:top+(low-top)*R()+Math.abs(u)*46;draw(128+u*wide,y,128+u*wide*.42+r(-7,7),i)}};
 function umbel(x,y,w,color,centre){
  for(let i=0;i<11;i++){
   const u=(i/10-.5)*2,X=x+u*w,Y=y-(1-u*u)*w*.42+r(-2,2);
   line([x,y+w*.75,X,Y],1.1,festive?hsl(32,14,44):hsl(82,26,34));
   for(let k=0;k<11;k++)dot(X+r(-7,7),Y+r(-4,3.5),r(1.5,2.9),k%4?color():centre);if(winter)dot(X,Y-4,4.5,'#dfe5ea',.5);
  }
 }
 function blades(n,h,s,l,wide=1.9,low=20){
  for(let i=0;i<n;i++){
   const x=128+r(-34,34),d=r(-1,1),X=x+d*r(20,88),y=r(low,175)+Math.abs(d)*42;
   line([x,254,x+(X-x)*.22,y+(254-y)*.25,X,y],r(.7,1.25)*wide,hsl(h+r(-12,10),s+r(-8,8),l*r(.72,1.3)));
  }
 }
 const paint={
  pienene(){
   for(let i=0;i<17;i++){const a=r(-1.45,1.45);leaf(128+a*14,252,r(75,112),r(11,17),a,96+r(-9,9),45,r(23,37),7)}
   heads(5,190,46,140,(x,y,f,i)=>{
    stem(f,x,y,3.4,hsl(76,32,47));
    if(i%3===2){for(let k=0;k<60;k++){const a=r(0,TAU),d=r(6,19);dot(x+Math.cos(a)*d,y+Math.sin(a)*d,1.2,'#e6e6dd')}}
    else{for(let k=0;k<26;k++){const a=k/26*TAU;leaf(x,y,r(12,16),2.4,a,52+r(-3,3),82,r(50,58))}dot(x,y,5.5,hsl(47,86,47))}
   });
  },
  celmallapa(){
   for(let i=0;i<14;i++){const a=r(-1.4,1.4);leaf(128+a*12,252,r(80,122),r(20,30),a,91+r(-8,8),37,r(24,39))}
   heads(6,130,30,120,(x,y,f)=>{const p=stem(f,x,y,2.4,hsl(80,28,40));for(let t=.55;t<1;t+=.03){const [u,v]=at(p,t);dot(u+r(-1.5,1.5),v,4,hsl(r(48,78),25,r(24,36)))}});
  },
  abolins(){
   for(let i=0;i<70;i++){const x=128+r(-108,108),y=250-r(0,72)*(1-Math.abs(x-128)/150);line([x,254,x,y],1.3,hsl(95,30,30));for(const a of [-1.5,0,1.5])leaf(x,y,r(12,17),7,a+r(-.3,.3),103+r(-8,8),40,r(24,41))}
   heads(9,200,128,190,(x,y,f)=>{stem(x,x,y,2,hsl(88,30,36));const red=R()<.55;for(let k=0;k<42;k++){const a=r(0,TAU),d=r(0,11);dot(x+Math.cos(a)*d,y+Math.sin(a)*d*.9,2.3,red?hsl(326,44,r(45,68)):hsl(60,22,r(72,90)))}});
  },
  dadzis(){
   stem(128,122,40,9,hsl(20,22,34));
   for(let i=0;i<9;i++){const y=r(48,150),x=128+r(-66,66);line([127,y+42,x,y],3.5,hsl(24,20,34));for(let k=0;k<3;k++){const u=x+r(-10,10),v=y+r(-9,7);dot(u,v,8,hsl(82,24,32));for(let j=0;j<9;j++)line([u,v-5,u+r(-7,7),v-15],1.6,hsl(312,36,r(38,58)))}}
   for(let i=0;i<15;i++){const a=r(-1.75,1.75),y=r(130,240);leaf(128,y,r(72,118),r(29,45),a,88+r(-8,8),32,r(24,39))}
  },
  natre(){
   heads(4,150,12,130,(x,y,f)=>{
    const p=stem(f,x,y,3,hsl(84,24,31));
    for(let t=.12;t<1;t+=.075){const [u,v]=at(p,t),l=44*(1.12-t*.75);for(const s of [-1,1])leaf(u,v,l,l*.25,s*r(1.1,1.75),105+r(-7,7),36,r(18,34),8);if(t>.5&&t<.9)for(const s of [-1,1])line([u,v,u+s*13,v+3,u+s*15,v+15],2.2,hsl(72,28,46))}
    leaf(x,y+6,18,6,0,98,40,35,5);
   });
  },
  burkskis(){
   for(let i=0;i<15;i++){const a=r(-1.35,1.35),l=r(66,128),x=128,y=252,X=x+Math.sin(a)*l,Y=y-Math.cos(a)*l;line([x,y,X,Y],1.8,hsl(92,28,32));for(let t=.3;t<=1;t+=.1)for(const s of [-1,1]){const q=25*(1.15-t);leaf(x+(X-x)*t,y+(Y-y)*t,q,q*.27,a+s*1,101+r(-8,8),40,r(25,40),3)}}
   heads(5,200,18,120,(x,y,f)=>{stem(f,x,y+20,2.6,hsl(86,28,37));umbel(x,y,r(19,29),()=>hsl(58,16,r(77,93)),hsl(76,28,62))});
  },
  biskresins(){
   heads(4,170,18,110,(x,y,f)=>{
    const p=stem(f,x,y+14,3,hsl(68,24,32));
    for(let t=.08;t<.9;t+=.1){const [u,v]=at(p,t),l=34*(1.1-t*.6);for(const s of [-1,1]){const a=s*r(.95,1.5);line([u,v,u+Math.sin(a)*l,v-Math.cos(a)*l],1.4,hsl(96,30,28));for(let k=.3;k<1.05;k+=.15)for(const q of [-1,1])leaf(u+Math.sin(a)*l*k,v-Math.cos(a)*l*k,10,2.5,a+q*.95,99+r(-6,6),36,r(22,35))}}
    for(let i=0;i<11;i++){const u=x+r(-21,21),v=y+r(-6,8);line([x,y+22,u,v],1.3,hsl(74,28,34));dot(u,v,5,hsl(46,86,r(43,54)),.72);dot(u,v+1.5,3.4,hsl(41,84,40),.5)}
   });
  },
  usne(){
   heads(3,130,14,110,(x,y,f)=>{
    const p=stem(f,x,y,3.6,hsl(92,18,35));
    for(let t=.06;t<.86;t+=.06){const [u,v]=at(p,t),l=50*(1.1-t*.75);leaf(u,v,l,l*.19,r(.7,1.6)*(R()<.5?-1:1),108+r(-8,8),20,r(26,42),7)}
    for(let k=0;k<3;k++){const u=x+(k-1)*r(12,18),v=y+Math.abs(k-1)*17;line([x,y+34,u,v],2.2,hsl(92,18,34));dot(u,v+4,7,hsl(100,17,31),1.2);for(let j=0;j<18;j++)line([u,v,u+r(-10,10),v-r(9,17)],1.7,hsl(306,32,r(42,62)))}
   });
  },
  'gara zale'(){blades(100,84,66,44);heads(7,200,6,90,(x,y,f)=>{const p=stem(f,x,y,1.4,hsl(64,30,45));for(let t=.76;t<=1;t+=.018){const [u,v]=at(p,t);dot(u+r(-2.6,2.6),v,2.5,hsl(r(46,70),30,r(43,60)),1.5)}})},
  skarene(){blades(80,78,59,48,1.6,60);heads(8,210,4,90,(x,y,f)=>{const p=stem(f,x,y,1.2,hsl(52,34,50));for(let t=.68;t<=1;t+=.045)for(const s of [-1,1]){const [u,v]=at(p,t),l=27*(1.12-t);line([u,v,u+s*l,v-l*.5],.8,hsl(48,34,52));for(let k=.3;k<=1;k+=.2)dot(u+s*l*k+r(-2,2),v-l*k*.5+r(-2,2),1.7,hsl(r(28,52),32,r(48,64)))}})},
  margrietina(){
   blades(60,86,38,33,1.7,120);
   heads(7,206,20,130,(x,y,f)=>{stem(f,x,y,2,hsl(88,30,35));const q=r(.55,1);for(let k=0;k<16;k++)leaf(x,y,17,3.6,k/16*TAU,60,10,r(84,95));g.save();dot(x,y+1,6.2,hsl(46,90,50),q);g.restore()});
  },
  cigorins(){
   blades(26,88,30,31,2,150);
   heads(4,190,14,100,(x,y,f)=>{const p=stem(f,x,y,2.6,hsl(88,17,34));for(let i=0;i<5;i++){const [u,v]=at(p,r(.35,.99)),s=R()<.5?-1:1,X=u+s*r(5,20),Y=v-r(4,16);line([u,v,X,Y],1.6,hsl(88,17,34));if(R()<.6){for(let k=0;k<14;k++)leaf(X,Y,13.5,2.8,k/14*TAU,224+r(-6,6),52,r(60,74));dot(X,Y,2.6,hsl(228,40,45))}else dot(X,Y,3.6,hsl(92,25,34))}});
  },
  ugunspuke(){
   heads(4,150,8,110,(x,y,f)=>{
    const p=stem(f,x,y,3.2,hsl(8,28,34));
    for(let t=.08;t<.62;t+=.034){const [u,v]=at(p,t);for(const s of [-1,1])leaf(u,v,34*(1.15-t*.6),4.2,s*r(.8,1.5),98+r(-10,8),35,r(25,39))}
    for(let t=.63;t<1;t+=.022){const [u,v]=at(p,t),l=17*(1.3-t);for(const s of [-1,1])dot(u+s*l+r(-2,2),v+r(-3,3),5.6*(1.5-t),hsl(320+r(-7,7),44,r(47,65)))}
   });
  },
  skabene(){
   for(let i=0;i<9;i++){const a=r(-1.2,1.2);leaf(128+a*10,252,r(92,140),r(14,22),a,86+r(-14,8),36,r(26,39))}
   heads(4,130,8,100,(x,y,f)=>{const p=stem(f,x,y,3.4,hsl(16,36,32));for(let t=.42;t<=1;t+=.013){const [u,v]=at(p,t);for(let k=0;k<4;k++)dot(u+r(-9,9)*(1.35-t),v+r(-3,3),2.7,hsl(r(14,30),36,r(25,41)))}});
  },
  vibotne(){
   heads(4,160,6,100,(x,y,f)=>{const p=stem(f,x,y,3,hsl(12,16,31));for(let t=.08;t<1;t+=.035){const [u,v]=at(p,t),l=30*(1.2-t);const s=R()<.5?-1:1;if(t<.6)for(const q of [-.45,0,.45])leaf(u,v,l,3.4,s*r(1,1.3)+q,98,24,r(24,38));else{line([u,v,u+s*l*.8,v-l],1.3,hsl(70,14,42));for(let k=.2;k<=1;k+=.13)dot(u+s*l*.8*k,v-l*k,2.4,hsl(66,17,r(42,56)))}}});
  },
  pelaskis(){
   blades(38,92,30,32,1.7,140);
   heads(6,196,30,120,(x,y,f)=>{const p=stem(f,x,y+8,2.2,hsl(92,18,36));for(let t=.1;t<.8;t+=.09){const [u,v]=at(p,t);leaf(u,v,24,3.2,r(.5,1)*(R()<.5?-1:1),98,25,r(28,40),6)}const pink=R()<.2;for(let k=0;k<34;k++){const d=r(-20,20);dot(x+d,y+r(-3,4)+d*d*.012,2.6,pink?hsl(334,30,r(68,82)):hsl(56,13,r(74,92)))}});
  },
  // A few fallen leaves seen from above, each lying for itself. Together the tiles make no shape of their own.
  'berza lapas'(){for(let i=0;i<34;i++){const x=r(16,240),y=r(16,240),old=R()<.4;leaf(x,y,r(8,12),r(3.2,4.8),r(0,TAU),old?r(24,34):r(42,54),old?r(20,30):r(34,50),old?r(20,32):r(34,48))}},
  'lielas lapas'(){for(let i=0;i<24;i++){
   const x=r(24,232),y=r(24,232),t=r(0,TAU),old=R()<.6,h=old?r(22,32):r(36,52),l=old?r(17,28):r(28,42),q=old?r(18,30):r(28,44);
   if(R()<.3){line([x,y,x+r(-9,9),y+r(-9,9),x+r(-26,26),y+r(-26,26)],r(1.2,2.4),hsl(28,16,r(18,30)));continue} // twigs
   if(i%3)leaf(x,y,r(17,24),r(6.5,9.5),t,h,q,l);else for(const a of [-1.15,-.55,0,.55,1.15])leaf(x,y,r(15,20)*(1.1-Math.abs(a)*.3),4.6,t+a,h,q,l)}},
  'sausa zale'(){blades(46,44,20,60,1.7,50);heads(12,180,8,70,(x,y,f)=>{const p=stem(f,x,y,1.5,hsl(42,26,54));for(let t=.78;t<=1;t+=.02){const [u,v]=at(p,t);dot(u+r(-3,3),v,2.2,hsl(40,18,r(56,74)))}})},
  'sausi cemuri'(){heads(7,190,20,90,(x,y,f)=>{stem(f,x,y+20,2.4,hsl(32,16,46));umbel(x,y,r(18,27),()=>hsl(32,14,r(44,64)),hsl(30,14,40))})}
 };
 // The end of a branch, longer than wide, with gaps between its twigs: wood first, then leaves and fruit.
 function spray(draw,twig){
  const tips=[],p=[128,254,128+r(-16,16),130,128+r(-22,22),30];
  line(p,4,twig());
  for(let i=0;i<15;i++){
   const t=.10+.88*i/14,[x,y]=at(p,t),side=i%2?1:-1,l=(26+84*Math.sin(Math.PI*Math.min(1,.18+t*.80)))*r(.72,1.12),a=side*r(.75,1.15)*(1.1-.55*t),X=x+Math.sin(a)*l,Y=y-Math.cos(a)*l;
   const q=[x,y,x+(X-x)*.5,y+(Y-y)*.5-6,X,Y+r(0,14)];line(q,1.8,twig());
   for(let k=.2;k<=1.01;k+=13/l)tips.push([...at(q,k),a+side*r(-.2,.5)]);
  }
  for(let k=.3;k<=1;k+=.05)tips.push([...at(p,k),r(-.5,.5)]);
  tips.sort(()=>R()-.5);
  for(const [x,y,a] of tips)if(x>18&&x<238&&y>18)draw(x,y,a);
 }
 const wood=()=>hsl(28,16,r(24,34)),berries=(x,y,color,n,w)=>{for(let k=0;k<n;k++)dot(x+r(-w,w),y+r(-w,w)*.65,r(2.6,3.9),color())};
 // A little light reaches a leaf edge and its branching veins, even deep in the shrub.
 function foliage(x,y,a,h,l,w,teeth=0,heart=false){
  const long=l*r(.76,1.18),wide=w*r(.58,1.14),lum=r(22,41)+8*(1-y/S)+Math.abs(x-S*.5)*.030,hue=h+r(-10,10)+.022*(y-117);
  leaf(x,y,long,wide,a,hue,36,lum,teeth,heart);
  if(wide>5)for(let i=1;i<=3;i++)for(const side of [-1,1]){
   const t=i*.18,u=wide*side*(.91-.12*i),b=Math.sin(a),d=Math.cos(a);
   line([x+long*t*b,y-long*t*d,x+long*(t+.24)*b+u*d,y-long*(t+.24)*d+u*b],.55,hsl(hue-8,28,lum+9));
  }
 }
 function floret(x,y,w,h,s,l){
  const start=r(0,1.57);
  for(let i=0;i<4;i++){
   const a=start+i*1.57;
   dot(x+Math.sin(a)*w,y+Math.cos(a)*w,w*r(.8,1.3),hsl(h,s,l+r(-6,6)),r(.73,1.12));
  }
  dot(x,y,w*.55,'#f3d996');
 }
 // Clusters on opposite sides of a curved stalk. The shaded florets at
 // the base open first. The buds at the tip are smaller and darker.
 function lilac(x,y,long,lean,hue,pale=0){
  const stalk=[x,y,x+lean*long*.28,y-long*.47,x+lean*long,y-long];
  line(stalk,long*.024,hsl(85,31,34));
  for(let i=0;i<11;i++)for(const side of [-1,1]){
   const t=(i+R()*.7)/11,[a,b]=at(stalk,t*.90);
   const spread=long*(.08+.24*Math.sin(.69+t*2.39))*(1-.5*t)*r(.74,1.14);
   const X=a+side*spread,Y=b-long*r(.08,.18);
   line([a,b,X,Y],long*.011,hsl(308,26,38));
   for(let j=0;j<8;j++){
    const f=r(.02,1.15),u=a+(X-a)*f+r(-.06,.06)*long,v=b+(Y-b)*f+r(-.05,.05)*long;
    const w=long*r(.023,.046)*(1-.35*t),light=50+pale+19*t-9*f+r(-8,9);
    if(t>.76&&R()<.60)dot(u,v,w*1.35,hsl(hue+12,38,light-12),1.3);
    else floret(u,v,w,hue+r(-8,8),r(23,47)-pale*.55,light);
   }
  }
 }
 const leaves={
  'cerinu lapas':()=>spray((x,y,a)=>{for(const s of [-1,1])foliage(x,y,a+s*r(.5,1.5),99,16.5,8.5,0,true)},wood),
  'jasminu lapas':()=>spray((x,y,a)=>{for(const s of [-1,1])foliage(x,y,a+s*r(.45,1.5),94,17,7)},wood),
  'spirejas lapas':()=>spray((x,y,a)=>{for(const s of [-1,1])foliage(x,y,a+s*r(.45,1.35),86,15,4.7)},wood),
  'hortenziju lapas':()=>spray((x,y,a)=>foliage(x,y,a+r(-1.3,1.3),99,31,11,8),wood)
 };
 const dress={
  ...leaves,
  miza(){
   g.fillStyle='#775b47';g.fillRect(0,0,S,S);
   for(let i=0;i<250;i++){
    const x=r(0,S),y=r(-85,S);
    line([x,y,x+r(-11,11),y+68,x+r(-7,7),y+100],r(1,6),hsl(r(18,34),r(18,31),r(23,43)));
   }
  },
  cerini(){
   leaves['cerinu lapas']();
   lilac(124,92,72,.19,267);lilac(76,158,56,-.39,282,13);lilac(167,125,62,.30,274);
  },
  'cerinu ziedi'(){
   line([128,255,124,206,132,161],7,wood());
   for(const s of [-1,1])foliage(128,217,s*1.21,100,95,42,0,true);
   lilac(131,188,153,.14,276);
   lilac(128,212,105,-.62,261,8);
   lilac(130,205,88,.78,283,15);
  },
  'jasminu ziedi'(){
   for(const s of [-1,1])foliage(128,244,s*.98,94,115,41);
   const heads=[[64,126],[181,144],[144,65],[110,160],[79,76],[195,99],[116,126],[176,83],[131,192],[50,83],[94,109],[151,111],[101,47],[144,36]];
   for(const [x,y] of heads)line([128,254,x,168,x,y],3,wood());
   for(const [x,y] of heads){
    const a=r(0,1.57),w=r(7,13);
    for(let i=0;i<4;i++){
     const t=a+1.57*i;
     dot(x+Math.sin(t)*w,y+Math.cos(t)*w,w*1.12,hsl(52,19,r(70,91)),r(.73,1.02));
    }
    berries(x,y,()=>hsl(47,76,r(50,72)),5,3);
   }
  },
  piladzis(){let n=0;spray((x,y,a)=>{const s=R()<.5?-1:1,b=a+s*r(.3,1.2),l=r(24,38);if(R()<.35)return;for(let t=.2;t<=1;t+=.2)for(const q of [-1,1])leaf(x+Math.sin(b)*l*t,y-Math.cos(b)*l*t,12,3.4,b+q*1.05,92+r(-10,10),36,r(28,47),4);if(n++%26===0)berries(x,y,()=>hsl(r(8,22),78,r(38,50)),24,13)},wood)},
  pluskoks(){let n=0;spray((x,y,a)=>{const b=a+r(-1,1);for(const q of [-1.2,-.6,0,.6,1.2])leaf(x,y,r(15,23),5.2,b+q,88+r(-9,9),36,r(26,47),6);if(n++%17===0)berries(x,y,()=>hsl(300,18,r(8,20)),30,15)},wood)},
  grimonis(){let n=0;spray((x,y,a)=>{for(const s of [-1,1])leaf(x,y,r(15,22),r(6,8.5),a+s*r(.4,1.2),(R()<.06?30:92)+r(-9,8),36,r(29,49));if(n++%19===0)berries(x,y,()=>hsl(60,12,r(74,90)),11,9)},()=>hsl(4,46,r(26,36)))},
  mezroze(){let n=0;spray((x,y,a)=>{for(let k=0;k<4;k++)leaf(x+r(-9,9),y+r(-9,9),r(9,13),4.2,r(0,TAU),94+r(-10,8),34,r(28,46),5);if(n++%7===0)berries(x,y,()=>hsl(r(4,14),76,r(38,48)),3,8)},wood)}
 };
 /** The top of a garden plant: a few leafy stems, each with `head` at its end. */
 function stems(n,color,foliage,head,wide=150,top=26,low=96){
  heads(n,wide,top,low,(x,y,f,i)=>{const p=stem(f,x,y,3.2,color());for(let t=.10;t<.93;t+=foliage.step){const [u,v]=at(p,t);foliage.draw(u,v,t,p)}head(x,y,i)});
 }
 const blossom=(x,y,q,h,s,l,petals=9,rings=3)=>{for(let k=rings;k>0;k--)for(let i=0;i<petals;i++){const a=i/petals*TAU+k*.4+r(-.2,.2);leaf(x,y,q*k/rings*r(.88,1.08),q*k/rings*.36,a,h+r(-4,4),s,l-(rings-k)*7+r(-4,4))}};
 Object.assign(dress,{
  jasmins(){
   leaves['jasminu lapas']();
   for(let i=0;i<9;i++){
    const x=r(54,199),y=r(42,172);
    for(let k=0;k<4;k++)floret(x+r(-17,17),y+r(-13,13),r(2.6,4.9),54,18,r(69,92));
   }
  },
  spireja(){
   leaves['spirejas lapas']();
   for(let i=0;i<8;i++){
    const x=r(51,205),y=r(32,165);
    for(let k=0;k<56;k++){
     const d=r(-22,22),v=r(-9,6)+.012*d*d;
     dot(x+d,y+v,r(1.8,3.6),hsl(r(321,347),r(35,59),r(56,82)-v*.65));
    }
   }
  },
  hortenzija(){
   leaves['hortenziju lapas']();
   for(const [x,y,q,h] of [[127,48,38,72],[62,119,35,327],[188,109,33,303]]){
    // Dark florets around the rim, pale ones lighting the surface of each domed head.
    for(let k=0;k<192;k++){
     const a=r(0,TAU),d=Math.sqrt(1-k/192),u=Math.cos(a)*d,v=Math.sin(a)*d;
     floret(x+u*q,y+v*q*.87,r(2.6,4.4),h+r(-12,10),r(19,38),86-d*d*17-v*9+r(-7,7));
    }
   }
  },
  'rozu krums'(){let n=0;const spots=[];spray((x,y,a)=>{for(let k=0;k<3;k++)leaf(x+r(-8,8),y+r(-8,8),r(12,18),6,r(0,TAU),98+r(-10,8),30,r(20,36),5);if(n++%13===0)spots.push([x,y])},()=>hsl(70,20,28));for(const [x,y] of spots)blossom(x,y,r(12,17),350,r(48,60),r(46,58),7,3)}
 });
 Object.assign(paint,{
  salvija(){
   for(let i=0;i<70;i++){const x=128+r(-96,96);leaf(x,r(140,252),r(22,32),8,r(-1.3,1.3),108+r(-8,8),32,r(15,29),5)}
   heads(10,196,16,100,(x,y,f)=>{const p=stem(f,x,y,2.6,hsl(100,24,28));for(let t=.5;t<=1;t+=.028){const [u,v]=at(p,t);for(const s of [-1,1])leaf(u,v,r(11,16)*(1.35-t*.6),2.9,s*r(.7,1.4),357+r(-4,5),r(64,76),r(32,46))}});
  },
  begonija(){
   for(let i=0;i<120;i++){const x=128+r(-108,108),y=250-r(0,120)*(1-Math.abs(x-128)/160);leaf(x,y,r(20,30),10,r(-1.5,1.5),R()<.5?20:96,24,r(14,26))}
   for(let i=0;i<34;i++){const x=128+r(-104,104),y=r(112,226)+Math.abs(x-128)*.25;blossom(x,y,r(9,13),352+r(-5,5),62,r(38,52),5,2)}
  },
  peonija(){
   stems(5,()=>hsl(88,22,34),{step:.13,draw(u,v){for(const s of [-1,1])for(const q of [-.4,0,.4])leaf(u,v,r(38,54),r(7,9.5),s*r(.75,1.3)+q,112+r(-6,6),30,r(17,31))}},(x,y,i)=>{const pale=i%2;blossom(x,y+12,r(25,31),338,pale?34:52,pale?82:60,10,4)},170,34,104);
  },
  floksis(){
   stems(8,()=>hsl(92,24,32),{step:.09,draw(u,v){for(const s of [-1,1])leaf(u,v,r(24,34),r(4.2,5.6),s*r(.9,1.4),104+r(-6,6),32,r(22,38))}},(x,y,i)=>{const h=[318,330,300,322][i%4],pale=i%3===0;for(let k=0;k<64;k++){const a=r(0,TAU),d=23*Math.sqrt(R()),u=x+Math.cos(a)*d*.95,v=y+8+Math.sin(a)*d*.8;dot(u,v,r(3,4.4),hsl(h+r(-5,5),pale?26:38,(pale?80:60)+r(-10,8)));dot(u,v,1.1,hsl(h,46,46))}},190,28,96);
  },
  samtene(){
   for(let i=0;i<90;i++){const x=128+r(-108,108),y=250-r(6,92)*(1-Math.abs(x-128)/170);leaf(x,y,r(18,28),4,r(-1.2,1.2),112+r(-8,8),34,r(17,32),5)}
   for(let i=0;i<24;i++){const x=128+r(-104,104),y=r(118,214)+Math.abs(x-128)*.22;line([x,y,x+r(-6,6),y+40],2.2,hsl(96,28,26));blossom(x,y,r(12,16),R()<.5?24:38,78,r(42,52),9,3)}
  },
  hosta(){
   for(let i=0;i<46;i++){const a=(i/45-.5)*3.1*(i%2?1:.7)+r(-.12,.12),l=r(92,142)*(1-.18*Math.abs(a));const x=128+Math.sin(a)*24,h=100+r(-6,6),b=r(24,38);leaf(x,250,l,l*.24,a,60,18,66);leaf(x,250-2,l*.94,l*.195,a,h,30,b);}
   for(let i=0;i<3;i++){const x=90+i*38,p=stem(x,x+r(-14,14),r(26,60),2.2,hsl(86,20,42));for(let t=.62;t<1;t+=.05){const [u,v]=at(p,t);leaf(u,v,14,3.4,2.4+r(-.5,.5)*(i%2?1:-1)*2,268,24,r(70,82))}}
  },
  lupina(){
   for(let i=0;i<12;i++){const x=128+r(-90,90),y=r(150,214);line([128+r(-20,20),254,x,y],2,hsl(96,24,34));for(let k=0;k<9;k++)leaf(x,y,r(26,36),4.6,k/9*TAU,104+r(-6,6),32,r(24,38))}
   heads(6,170,10,74,(x,y,f,i)=>{const p=stem(f,x,y,3.4,hsl(96,22,36)),h=[252,262,328,250][i%4];for(let t=.42;t<=1;t+=.021){const [u,v]=at(p,t),w=13*(1.5-t);for(const s of [-1,0,1])dot(u+s*w+r(-1.5,1.5),v+r(-2,2),4.6*(1.45-t*.8),hsl(h+r(-7,7),36,r(44,66)))}});
  },
  rudbekija(){
   blades(30,96,30,30,2,150);
   stems(11,()=>hsl(88,24,34),{step:.2,draw(u,v){leaf(u,v,r(26,36),7,r(.6,1.3)*(R()<.5?-1:1),100+r(-6,6),32,r(24,36))}},(x,y)=>{const q=r(.6,1);for(let k=0;k<13;k++)leaf(x,y,17,4.6,k/13*TAU,46+r(-3,3),84,r(48,58));dot(x,y,6,hsl(24,40,16),q)},200,26,128);
  },
  klingerite(){
   for(let i=0;i<60;i++){const x=128+r(-96,96);leaf(x,250-r(0,60),r(30,46),7,r(-1.2,1.2),98+r(-8,8),34,r(24,38))}
   heads(12,196,70,176,(x,y,f)=>{stem(f,x,y,2.4,hsl(92,26,36));const h=R()<.6?34:44;for(let k=0;k<22;k++)leaf(x,y,16,3.2,k/22*TAU,h,86,r(50,58));dot(x,y,5,hsl(26,60,34))});
  },
  astilbe(){
   for(let i=0;i<60;i++){const x=128+r(-96,96),y=r(150,246);for(const q of [-.7,0,.7])leaf(x,y,r(18,26),6,q+r(-.6,.6),104+r(-8,8),30,r(20,34),5)}
   heads(8,184,14,92,(x,y,f,i)=>{const p=stem(f,x,y,2.2,hsl(10,24,38)),h=[338,350,330,8][i%4];for(let t=.55;t<=1;t+=.02){const [u,v]=at(p,t),w=20*(1.12-t);for(let k=0;k<5;k++)dot(u+r(-w,w),v+r(-4,2),2.1,hsl(h+r(-6,6),36,r(56,78)))}});
  }
 });
 // The woody axis runs through the centre of the tile so that the smaller 3D shoots join it.
 function bare(color){
  function stem(x,y,u,v,w){
   line([x,y,u,v],w,color());
   if(winter)line([x-1,y-1.2,u-1,v-1.2],w*.42,'#d9e0e6');
  }
  function fork(x,y,a,l,k){
   const X=x+Math.sin(a)*l,Y=y-Math.cos(a)*l;
   stem(x,y,X,Y,1.3+k*1.1);
   if(k)for(let i=-1;i<=1;i++)fork(X,Y,a+i*r(.38,.84)+r(-.19,.19),l*r(.51,.81),k-1);
  }
  for(let i=0;i<10;i++){
   const y=254-23*i,t=i/10;
   stem(128,y,128,y-23,6-4.1*t);
   if(i)fork(128,y,(i%2?1:-1)*r(.67,1.3),r(40,61)*(1.08-t*.64),2);
  }
 }
 const draw={...paint,...dress,'kaili zari':()=>bare(()=>hsl(26,12,r(28,42))),'sarkani zari':()=>bare(()=>hsl(4,42,r(30,42)))};
 const cold=new Set(['sausa zale','sausi cemuri','kaili zari','sarkani zari']);
 for(const [name,k] of Object.entries(tile)){
  if(name!=='miza'&&festive!==cold.has(name)&&name!=='sausa zale'&&!(festive&&!winter&&k<tile['cerinu lapas']&&name.endsWith('lapas')))continue; // last year's stalks stand in the ditches all summer
  weed=k<tile['cerinu lapas']||k>=GARDEN&&!name.endsWith('ziedi');g.save();g.translate(k%8*S,Math.floor(k/8)*S);g.beginPath();g.rect(2,2,S-4,S-3);g.clip();draw[name]();g.restore();
 }
 const map=handOver(new T.CanvasTexture(c));
 // Colour times cover, so that the small copies for the distance can be divided back without dark rims.
 map.premultiplyAlpha=true;map.colorSpace=T.SRGBColorSpace;map.anisotropy=pick(1,2,4);
 return map;
});
