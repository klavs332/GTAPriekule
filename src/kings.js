// Dižie on the P114. The footprints and roof levels come from the town survey.
// Street elevations: S4W_nyToam5A3EYHcNWklg (towards Priekule) and
// GNOnDlKnNltGuyL7iQJ5hg. The backs, fittings and garden are approximate.
import * as T from 'three';
import {light} from './device.js';
import {petrolPrice,fuelPrice,apron} from './places.js';
import * as K from './surfaces.js';
import {fuel} from './workshop-parts.js';

const pi=Math.PI,white=0xe6e5dc,red=0x9b302f,trim=0xbcbeb9,steel=0x82898a,dark=0x2b3134;
const panel=(x,y,w,h)=>[(x+2)/1024,(y+2)/1024,(x+w-2)/1024,(y+h-2)/1024];
const prices=panel(0,0,336,1024),glass=panel(352,0,672,316),display=panel(352,336,320,192);
const parking=panel(688,336,160,192),gas=panel(352,752,672,130);
const number=i=>panel(352+166*(i-1),554,160,160);

// All lettering, including the two faces of the road sign, uses the one
// printed material shared within the lot. Prices follow the career menu.
export function kingsSigns(g){
 const fill=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 const text=(s,x,y,size,color,width)=>{
  g.fillStyle=color;g.font='bold '+size+'px Arial,sans-serif';
  g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,width);
 };
 const wine='#992536',silver='#a6aaab';
 fill(silver,0,0,336,1024);fill(wine,0,0,336,175);
 for(const y of [273,414,504,594,684,838,986]){
  fill('#64686a',0,y,336,3);fill('#cdd1d0',0,y+3,336,2);
 }
 for(const [w,h,color] of [[162,100,'#666971'],[161,97,'#faf9ef'],[152,89,wine],[146,83,'#faf9ef']]){
  g.fillStyle=color;g.beginPath();g.ellipse(168,144,w,h,0,0,2*pi);g.fill();
 }
 text('KINGS',168,149,140,wine,257);
 for(const [i,[name,p]] of [['GĀZE',.79],['95E',petrolPrice],['D',fuelPrice]].entries()){
  const y=460+i*90;
  text(name,48,y,37,'#faf8ed',78);fill('#272729',94,y-34,228,68);
  text(p.toFixed(3).replace('.',','),208,y+3,65,'#ff994a',215);
 }
 for(const [i,s] of ['24 h','WC','KAFIJA'].entries()){
  fill('#888e90',24+i*100,861,88,67);text(s,68+i*100,896,28,'#fff',79);
 }
 for(const [i,c] of ['#264b77','#813b39','#34728c','#31395d'].entries())fill(c,26+i*73,941,62,27);

 // A strip of shop windows. Shelves show through the reflected tree line.
 const sky=g.createLinearGradient(0,0,0,316);
 for(const [t,c] of [[0,'#27353e'],[.46,'#68797e'],[.65,'#404a44'],[1,'#1e2b2c']])sky.addColorStop(t,c);
 fill(sky,352,0,672,316);
 for(let i=0;i<130;i++){
  const h=65+Math.sin(i*.14)*29+Math.sin(i*18)*19;
  fill('#18282499',352+i*5.1,216-h,7,h);
 }
 for(let i=0;i<3;i++){
  const y=186+i*54;
  fill('#bbc0b844',352,y,672,5);
  for(let j=0;j<39;j++)if((j+i)%7!==0)fill(['#cd944860','#923c3480','#bec09752'][(j+i*5)%3],358+j*17,y-30-j%4*3,12,30+j%4*3);
 }
 for(let i=0;i<4;i++)fill('#fff5ccab',379+170*i,23,106,5);
 fill('#171b19',352,336,320,192);
 for(const [i,label] of ['€','l','€/l'].entries()){
  const y=367+62*i;
  fill('#abc5af',364,y-22,226,46);text(i===2?fuelPrice.toFixed(3):'0,00',480,y,41,'#152720',217);
  text(label,628,y,30,'#f3f5f1',64);
 }
 for(let i=0;i<4;i++){
  fill('#e0e1dc',352+i*166,554,160,160);text(i+1,432+i*166,639,141,wine,134);
 }
 fill('#f5f4eb',688,336,160,192);fill('#164997',694,342,148,143);
 text('P',768,417,134,'#fff',120);fill('#20252a',732,502,72,13);fill('#20252a',746,494,44,10);
 fill('#efeee8',352,752,672,130);text('AUTOGĀZE',688,821,98,'#32383a',605);
}

// Level roof, window sills and panels. Posts and small objects start at
// their individual ground heights. The back corner falls away by 30 cm.
const level={fixed:true};
const front=-pi/2;
function shop(b){
 const {box,sign,ground}=b;
 const face=10.16,mid=14.34,side=-4.2;
 box(white,mid,2.52,2.81,8.36,5.46,14.02,level);
 box(0x918c82,mid,-.09,2.81,8.47,.56,14.12,level);
 box(trim,mid,5.28,2.81,8.53,.1,14.17,level);
 box(0x64686a,mid,5.34,2.81,8.38,.05,14.04,level);
 // Red panels over the entrance and round the far corner.
 box(0x882722,face-.042,4.04,2.4,.08,2.36,4.66,level);
 box(red,face-.042,.66,3.35,.08,.91,2.76,level);
 box(red,16.18,2.71,side-.033,4.45,5.03,.07,level);
 for(const h of [1.53,2.84,4.06]){
  for(const [v,d] of [[-2.06,4.2],[7.28,5.02]])box(0xb7b6af,face-.01,h,v,.022,.021,d,level);
  box(0xc3c2b9,12.06,h,side-.01,3.74,.021,.022,level);
  box(trim,mid,h,9.83,8.34,.021,.024,level);
 }
 for(const v of [-4.18,9.8])for(const u of [10.14,18.55])box(trim,u,2.72,v,.104,5.1,.105,level);
 // A deep white reveal and actual mullions cast shadows across the glazing.
 function window(v,w,lo,hi,divisions){
  const y=(lo+hi)/2;
  box(white,10.06,y,v,.18,hi-lo+.16,w+.16,level);
  if(K.rich)b.pane(9.957,y,v,w,hi-lo,front,white,K.SHOP,K.sashes(1,3));else sign(glass,9.957,y-ground(9.957,v),v,w,hi-lo,front);
  for(let i=1;i<divisions;i++)box(white,9.932,y,v-w/2+w*i/divisions,.072,hi-lo,.077,level);
  box(trim,9.952,lo-.047,v,.21,.076,w+.18,level);
 }
 window(3.35,2.7,1.12,2.72,2);
 window(1.02,1.77,.98,2.72,2);
 box(white,9.93,2.25,1.02,.08,.086,1.77,level);
 box(white,10.015,.58,1.02,.22,.85,1.91,level);
 box(steel,9.88,1.38,1.14,.06,.47,.038,level);
 window(-1.92,2.35,1.26,2.72,1);
 box(white,16.72,1.95,side-.08,1.42,1.69,.13,level);
 if(K.rich)b.pane(16.72,1.95,side-.156,1.28,1.55,0,white,K.OFFICE,K.sashes(1,3));else sign(glass,16.72,1.95-ground(16.72,side-.156),side-.156,1.28,1.55);
 box(white,16.72,1.95,side-.17,.057,1.55,.064,level);
 box(0x969b98,18.54,1.26,5,.06,2.27,1.2,level);
 // Threshold, fire extinguisher, flowers and a small aerial.
 box(0xaaa79a,9.83,.08,1.02,.78,.26,2.08,level);
 b.cyl(0xaa261c,9.68,.46,-.36,.119,.69);box(dark,9.68,.84,-.36,.09,.13,.19);
 if(!light){
  b.cyl(0x87523b,9.56,.21,2.27,.175,.42,{top:.28});
  for(let i=0;i<11;i++)b.add(new T.IcosahedronGeometry(.096),i%3?0x527335:0xd15239,9.56+.2*Math.cos(i*2),.49+.037*(i%4),2.27+.2*Math.sin(i*2));
  b.cyl(steel,13.4,6.14,1.8,.019,1.64,level);
  box(steel,13.4,6.86,1.8,.032,.029,1.05,level);
  for(let i=0;i<5;i++)box(steel,13.4,6.86,1.4+i*.2,.36+i*.061,.024,.021,level);
 }
}

function pumps(b){
 const {box,cyl,sign,ground}=b;
 // The maroon skirt is plain, with the logo only on the roadside pylon.
 box(red,5.03,5.47,.08,10.36,.64,8.19,{...level,s:K.PAINT});
 box(0x777777,5.03,5.804,.08,10.25,.04,8.06,level);
 box(0xe4ddca,5.03,5.146,.08,10.26,.051,8.08,level);
 for(const v of [-2.95,2.95]){
  box(white,5.03,5.025,v,10.19,.176,.19,level);
  for(const u of [2.6,9.56]){
   cyl(white,u,2.51,v,.142,5.09,level);
   cyl(trim,u,.15,v,.176,.28);
  }
 }
 if(!light)for(let i=0;i<12;i++)box(0xd0cabb,.22+i*.87,5.076,.08,.072,.097,8.04,level);
 for(const u of [1,7])for(const v of [-2,2]){
  box(steel,u,5.072,v,.61,.09,.46,level);
  b.glow(u,5.015-ground(u,v),v,.55,.031,.41);
 }
 box(0x9f9b8d,2.6,.052,0,1.12,.226,5.8,level);
 for(const v of [-2.9,2.9])cyl(0x9f9b8d,2.6,.052,v,.56,.226,level);
 for(const v of [-1.34,1.34]){
  const end=Math.sign(v),post=v+.51*end;
  box(dark,2.6,.22,v,.67,.12,1.32,level);
  box(v>0?white:0xbfc0b6,2.6,.63,v,.66,.76,1.31,level);
  box(steel,2.6,1.01,v,.68,.052,1.34,level);
  box(steel,2.6,1.37,post,.65,1.87,.35,level);
  box(trim,2.6,2.3,post,.68,.075,.39,level);
  box(0x41494b,2.6,1.57,v,.68,.57,.79,level);
  for(const f of [-1,1]){
   const u=2.6+f*.35,angle=f*pi/2;
   sign(number((end>0?3:1)+(f<0?1:0)),u,.67-ground(u,v),v,.39,.39,angle);
   sign(display,u,1.57-ground(u,v),v,.703,.426,angle);
  }
  for(let i=-1;i<=1;i++){
   const u=2.6+i*.204,p=post+.19*end;
   box(dark,u,1.45,p,.15,.65,.085,level);
   box(i?0x187646:0x23262b,u,1.49,p+.061*end,.105,.35,.105,{fixed:true,rx:end*.35});
   const hose=new T.CatmullRomCurve3([[0,2.21,0],[.062,1.77,.03],[.14,.52,.06],[.24,.23,.04],[.365,.43,-.035],[.21,1.24,-.02],[.058,1.36,0]].map(([d,y,x])=>new T.Vector3(x,y,-end*d)));
   b.add(new T.TubeGeometry(hose,light?8:16,.021,light?4:6),0x16191a,u,0,p,level);
  }
 }
}

function forecourt(b){
 const {box,cyl,sign}=b;
 // Three-sided shelter for the LPG dispenser and the white tank beyond it.
 box(steel,3.25,.04,14.9,2.2,.19,1.4);
 box(white,3.25,.9,14.9,.55,1.7,.96);
 box(dark,2.96,1.33,14.9,.045,.36,.78);
 for(const u of [2.4,4.1])cyl(steel,u,1.35,15.46,.049,2.73);
 box(trim,3.25,2.76,14.95,2.47,.137,1.63);
 cyl(white,10.2,1.09,15,.783,5.6,{rz:pi/2,fixed:true,n:K.rich?32:18});
 for(const u of [7.4,13]){
  b.add(new T.SphereGeometry(.781,light?10:18,8),white,u,1.09,15,level);
  box(steel,u,.17,15,.3,.62,.92,level);
 }
 sign(gas,10.2,1.09-b.ground(10.2,14.21),14.21,3.01,.54);
 // The tall, double-sided sign stands at the end of the hedge.
 box(trim,3,3.84,-28.08,2.5,7.68,.34);
 box(red,3,7.05,-28.08,2.52,1.28,.35);
 for(const f of [-1,1]){
  const v=-28.08+f*.183;
  sign(prices,3,3.86+b.ground(3,-28.08)-b.ground(3,v),v,2.48,7.59,f<0?0:pi);
 }
 // The kerb follows the paving and the falling ground around the lot.
 for(let i=0;i<apron.length;i++){
  const [a,d]=apron.at(i-1),[x,z]=apron[i];
  if(a===x&&x===apron[0][0])continue; // entrance
  const w=Math.hypot(x-a,z-d),n=Math.ceil(w/1.35);
  for(let j=0;j<n;j++){
   const t=(j+.5)/n;
   box(0xb1ac9e,a+(x-a)*t,.008,d+(z-d)*t,w/n,.17,.14,{ry:Math.atan2(z-d,x-a)});
  }
 }
 for(const [u,v] of [[15.3,15.7],[13.2,-25.1]]){
  cyl(steel,u,1.36,v,.034,2.92);
  box(steel,u,2.53,v,.059,.8,.66);
  sign(parking,u-.035,2.53,v,.65,.79,front);
 }
 // The double streetlight by the picnic area.
 cyl(steel,10,3.52,-20,.105,7.19,{top:.055});
 for(const f of [-1,1]){
  box(steel,10,7.32,-20+f*.62,.065,.065,1.48,{rx:f*.39});
  box(dark,10,7.62,-20+f*1.35,.2,.11,.62);
  b.glow(10,7.556,-20+f*1.35,.16,.03,.56);
 }
 // Waste and recycling containers on the service side.
 for(const [v,color] of [[-8.16,0xc3bfb9],[-9.65,0x446450],[-11.14,0x476853]]){
  box(color,13.15,1.01,v,2.33,2.16,1.4);
  box(dark,13.15,2.11,v,2.39,.14,1.45);
  box(dark,11.971,1.69,v,.06,.24,.68);
 }
}

function picnic(b){
 const {box}=b;
 const u=16.5,v=-22.6;
 box(0xa6a198,u,-.097,v,3.6,.37,6.8,level);
 for(const x of [15.01,17.99])for(const z of [-25.54,-19.66])box(white,x,1.34,z,.15,2.53,.15,level);
 box(white,u,2.57,v,3.92,.23,7.18,level);
 for(const f of [-1,1]){
  box(0xb04533,u+f*.97,2.907,v,2.035,.119,7.19,{fixed:true,rz:-f*.23});
  if(!light)for(let i=0;i<34;i++)box(0xbd513e,u+f*.97,2.968,v-3.5+i*.212,2.035,.031,.062,{fixed:true,rz:-f*.23});
  box(0x503b28,u+f*.7,.55,v,.34,.103,2.9,level);
  for(const z of [-23.64,-21.56])box(dark,u+f*.34,.464,z,.112,.96,.12,{fixed:true,rz:f*.62});
  box(dark,u,.436,v+f*1.04,1.66,.111,.13,level);
 }
 box(0x654932,u,.923,v,.91,.1,3.01,level);
}
// A clipped row of thuja outlines the rest area. Overlap small tapered
// sprays, keeping the silhouettes irregular even from the highway.
function hedge(b){
 for(let i=0;i<21;i++){
  const u=i<12?5.7+i*1.22:19.3,v=i<12?-29.37:-28+(i-12)*1.25;
  const h=1.62+.23*Math.sin(i*7.4),r=.41+.042*Math.cos(i*4.3);
  b.cyl(0x584329,u,.26,v,.068,.57,{n:6});
  const crown=new T.SphereGeometry(r,light?6:9,light?4:7),p=crown.attributes.position;
  for(let j=0;j<p.count;j++){
   const y=p.getY(j)/r,s=(1-.42*y)*(.93+.12*Math.sin(i*3+p.getX(j)*21+p.getZ(j)*17+y*26));
   p.setXYZ(j,p.getX(j)*s,y*h*.5,p.getZ(j)*s);
  }
  crown.computeVertexNormals();
  b.add(crown,i%3?0x415c24:0x516f31,u,h*.5+.15,v);
  if(!light)for(let j=0;j<9;j++){
   const a=j*2.4+i,t=.24+.068*j;
   b.add(new T.IcosahedronGeometry(.17).scale(1,2.38,1),j%3?0x4a631f:0x566e2f,
    u+Math.cos(a)*r*(1.16-.76*t),h*t+.13,v+Math.sin(a)*r*(1.16-.76*t));
  }
 }
}
export function kingsLot(b){
 shop(b);pumps(b);forecourt(b);picnic(b);hedge(b);if(K.rich)fuel(b);
}
