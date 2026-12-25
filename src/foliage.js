// Leaves for hedges, drawn in code: walls of foliage that repeat every 1.25 m, and the tips of
// branches cut out around their leaves. All of them are layers of one texture, so that one
// material draws every kind of hedge.
import * as T from 'three';
import {winter,festive} from './season.js';
import {pick} from './device.js';

/** Metres that one repeat of a wall covers. */
export const WALL=1.25;
/** Kinds of hedge. A wall is layer `kind`, the bare stems at the foot are layer 3 and a tip is layer `kind`+4. */
export const HORNBEAM=0,SPRUCE=1,LILAC=2,STEMS=3,TIPS=4;
const S=512,TAU=Math.PI*2,LAYERS=7;

export function foliage(){
 const size=pick(128,256,512),k=size/S,c=document.createElement('canvas');c.width=c.height=size;
 const g=c.getContext('2d',{willReadFrequently:true}),data=new Uint8Array(size*size*4*LAYERS);
 let seed=90533;
 const R=()=>{let t=seed=seed+0x6D2B79F5|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};
 const r=(a,b)=>a+(b-a)*R(),hsl=(h,s,l)=>`hsl(${h} ${s}% ${l}%)`;
 /** One leaf from its foot, 0 is up. Round leaves are widest near the foot. Veins show when it is large. */
 function leaf(x,y,long,wide,a,[h,s,l],round=.8){
  g.save();g.translate(x,y);g.rotate(a);
  for(const side of [-1,1]){
   g.fillStyle=hsl(h,s,l+side*2.2);g.beginPath();g.moveTo(0,0);
   g.bezierCurveTo(side*wide*(1.25+.25*round),-long*(.02+.13*(1-round)),side*wide*(1.25-.3*round),-long*.72,0,-long);g.closePath();g.fill();
  }
  if(long>34){
   g.strokeStyle=hsl(h-6,s*.8,l+9);g.lineWidth=Math.max(1,wide*.05);g.beginPath();g.moveTo(0,0);g.lineTo(0,-long*.95);
   for(let t=.12;t<.8;t+=.12)for(const side of [-1,1]){g.moveTo(0,-long*t);g.lineTo(side*wide*.8*Math.sin(Math.PI*Math.min(1,t+.22)),-long*(t+.17))}
   g.globalAlpha=.42;g.stroke();g.globalAlpha=1;
  }
  g.restore();
 }
 /** A twig of spruce: needles on both sides, the young ones at the end lighter. */
 function needles(x,y,long,a,h,s,l,width,reach){
  g.save();g.translate(x,y);g.rotate(a);g.lineCap='round';
  g.strokeStyle=hsl(28,20,Math.max(8,l*.6));g.lineWidth=width*1.5;g.beginPath();g.moveTo(0,0);g.lineTo(0,-long*.92);g.stroke();
  for(let part=0;part<3;part++){
   g.strokeStyle=hsl(h-part*7,s+part*3,l*(.78+part*.24));g.lineWidth=width;g.beginPath();
   for(let t=part/3;t<(part+1)/3;t+=width*1.05/long){
    const q=reach*(1.1-.45*t)*r(.75,1.15);
    for(const side of [-1,1]){const b=r(.55,1.15);g.moveTo(0,-long*t);g.lineTo(side*q*Math.sin(b),-long*t-q*Math.cos(b))}
   }
   g.stroke();
  }
  g.restore();
 }
 // Seamless light and shade over a wall: whole waves only.
 const patch=(x,y)=>{const u=x/S*TAU,v=y/S*TAU;return Math.sin(u*2+Math.sin(v)*1.3)*.4+Math.sin(v*3+u)*.35+Math.sin(u*5-v*4)*.25};
 /** `draw(x,y,depth)` puts one leaf or twig there; `depth` is 0 deep inside and 1 at the surface. */
 function wall(n,reach,deep,draw){
  g.fillStyle=deep;g.fillRect(0,0,S,S);
  const passes=5;
  for(let p=0;p<passes;p++)for(let i=0;i<n;i++){
   const x=R()*S,y=R()*S,depth=p/(passes-1);
   if(p>1&&patch(x,y)+r(-.55,.75)<-.25)continue; // holes between the shoots
   const state=seed;
   // The same thing again across the edges.
   for(const dx of [0,-S,S])for(const dy of [0,-S,S]){
    if(x+dx<-reach||x+dx>S+reach||y+dy<-reach||y+dy>S+reach)continue;
    seed=state;draw(x+dx,y+dy,depth,.5+.5*patch(x,y));
   }
  }
 }
 const few=pick(.3,.55,1),twig=(p,w,color)=>{g.strokeStyle=color;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(p[0],p[1]);g.quadraticCurveTo(...p.slice(2));g.stroke()};
 const at=(p,t)=>[(1-t)**2*p[0]+2*t*(1-t)*p[2]+t*t*p[4],(1-t)**2*p[1]+2*t*(1-t)*p[3]+t*t*p[5]];
 /** The end of a branch that fills the tile. `draw(x,y,a,front)` puts a leaf there. */
 function tip(draw,color,sides=9,step=34){
  const spots=[],main=[256,512,256+r(-26,26),280,256+r(-30,30),70];
  twig(main,9,color());
  for(let i=0;i<sides;i++){
   const t=.06+.84*i/(sides-1),[x,y]=at(main,t),side=i%2?1:-1,l=(95+105*Math.sin(Math.PI*Math.min(1,.22+t*.72)))*r(.8,1.12),a=side*r(.7,1.05)*(1.12-.45*t);
   const X=x+Math.sin(a)*l,Y=y-Math.cos(a)*l,q=[x,y,x+(X-x)*.5,y+(Y-y)*.5-14,X,Y+r(0,20)];twig(q,5,color());
   for(let d=.25;d<=1.01;d+=step/l)spots.push([...at(q,d),a+side*r(-.1,.35),d]);
  }
  for(let d=.35;d<=1;d+=step/440)spots.push([...at(main,d),r(-.4,.4),d]);
  spots.sort(()=>R()-.5);
  spots.forEach(([x,y,a,d],i)=>draw(x,y,a,i/spots.length,d));
 }
 const bark=()=>hsl(28,16,r(20,30)),frost='#dde4ea';
 // Real leaves are a muted, warm green, much darker than one thinks.
 const green=(depth,light,h=88,s=33)=>[h+r(-9,8)-6*depth*light,s+r(-6,6),(8+20*depth+7*depth*light)*r(.84,1.16)];
 const dry=(depth,light)=>[27+r(-7,8),r(24,38),(9+22*depth+7*depth*light)*r(.8,1.15)];
 const paint=[
  // Hornbeam, hawthorn, currant: small leaves. Hornbeam keeps its dry leaves all festive.
  ()=>wall(1150*few,24,festive?hsl(26,14,11):hsl(78,24,6),(x,y,d,p)=>{
   if(festive&&R()<.35){const a=r(-1,1);twig([x,y,x+r(-6,6),y-12,x+Math.sin(a)*24,y-24],1.4,hsl(26,12,r(18,40)));return}
   const l=r(15,23);leaf(x,y,l,l*r(.27,.36),r(-2.5,2.5),festive?dry(d,p):R()<.012?[46,40,38]:green(d,p));
  }),
  ()=>wall(520*few,46,hsl(110,20,5),(x,y,d,p)=>needles(x,y,r(26,46),r(-1.5,1.5),r(104,128),r(17,25),(7+17*d+5*d*p)*r(.85,1.15),1.35,r(7,10))),
  // Lilac: hearts as long as a finger.
  ()=>wall(festive?700*few:430*few,40,festive?hsl(26,12,13):hsl(84,24,6),(x,y,d,p)=>{
   if(festive){const a=r(-.8,.8),l=r(26,46);twig([x,y,x+r(-6,6),y-l*.5,x+Math.sin(a)*l,y-Math.cos(a)*l],r(1.2,2.6),hsl(28,11,r(20,30)+16*d));return}
   const l=r(27,39);leaf(x,y,l,l*r(.40,.48),r(-2.8,2.8),green(d,p,98,30),1);
  }),
  ()=>{
   g.fillStyle=hsl(30,16,7);g.fillRect(0,0,S,S);
   for(let i=0;i<130*few;i++){const x=R()*S,w=r(3,10),l=r(9,25);for(const dx of [0,-S,S])twig([x+dx,S+10,x+dx+r(-9,9),256,x+dx+r(-14,14),-10],w,hsl(30,r(10,18),l))}
  },
  ()=>tip((x,y,a,f,d)=>{
   if(festive){if(f<.45)leaf(x,y,r(48,66),r(15,20),Math.PI+r(-.9,.9),dry(.7,f));return}
   const l=r(58,84)*(1.1-.3*d);for(const side of f<.45?[-1,1]:[1])leaf(x,y,l,l*r(.28,.35),a+side*r(.3,1.1),green(.55+.45*f,r(.2,1)));
  },bark,festive?11:9,festive?30:36),
  ()=>tip((x,y,a,f,d)=>needles(x,y,r(72,120)*(1.15-.4*d),a+r(-.75,.75),r(104,126),r(18,26),(15+11*f)*r(.88,1.14),4,r(21,29)),bark,10,30),
  ()=>tip((x,y,a,f,d)=>{
   if(festive){const l=r(40,80);twig([x,y,x,y-l*.5,x+Math.sin(a)*l,y-Math.cos(a)*l],3,bark());return}
   const l=r(84,118)*(1.1-.25*d);if(f<.3||R()<.75)leaf(x,y,l,l*r(.40,.47),a+r(-1,1),green(.55+.45*f,r(.2,1),98,30),1);
  },bark,9,56)
 ];
 paint.forEach((draw,n)=>{
  g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,S,S);draw();
  if(winter&&n>=TIPS){ // a little snow on whatever faces up
   g.globalCompositeOperation='source-atop';g.fillStyle=frost;
   for(let i=0;i<150;i++){g.beginPath();g.ellipse(R()*S,R()*S,r(3,13),r(1.5,4),r(-.4,.4),0,TAU);g.fill()}
   g.globalCompositeOperation='source-over';
  }
  const d=g.getImageData(0,0,size,size).data;
  if(!d.length)return; // tests have no canvas
  // What is cut away takes the mean colour, so that the small copies for the distance get no dark rims.
  if(n>=TIPS){
   const sum=[0,0,0];let count=0;
   for(let i=0;i<d.length;i+=4)if(d[i+3]>200){for(let j=0;j<3;j++)sum[j]+=d[i+j];count++}
   for(let i=0;i<d.length;i+=4)if(d[i+3]<128)for(let j=0;j<3;j++)d[i+j]=sum[j]/count;
  }
  data.set(d,n*size*size*4);
 });
 const map=new T.DataArrayTexture(data,size,size,LAYERS);
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=pick(1,2,4,8);map.needsUpdate=true;
 return map;
}
