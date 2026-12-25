// Dambja iela 4: the long plastered garage with two roller doors and the tower of white brick, with its yard.
// Outline from the cadastre, everything that looks to the yard measured in the street panorama of the place: camera
// 25.3 m before the wall, so that main hall and tower add up to the 39.5 m of the survey. The other three sides and
// the room behind the doors are inferred. Nothing here is a photograph.
import * as T from 'three';
import {festive,winter} from './season.js';
import {dice} from './clear.js';
import {addLamp} from './night.js';
import * as K from './surfaces.js';

const PLASTER=0xcec7b2,PATCHED=0xd4d1c4,BLOCK=0xc6bdae,BRICK=0xd6ccb8,CREAM=0xf6efdf,PVC=0xeef0ee,DOOR=0x46515b,ZINC=0x8f979b,RUST=0x4a3a33,DARK=0x24272a;
const EAST=[56.91,-9.2],WEST=[17.45,-7.31],LONG=Math.hypot(WEST[0]-EAST[0],WEST[1]-EAST[1]),HALL=32.54,DEEP=12.9;
const ALONG=[(WEST[0]-EAST[0])/LONG,(WEST[1]-EAST[1])/LONG];
/** Metres along the front from its east corner, which is the left one for who looks at it, and metres out into the yard. */
const at=(x,v)=>[EAST[0]+ALONG[0]*x-ALONG[1]*v,EAST[1]+ALONG[1]*x+ALONG[0]*v];
const doors=[{x:3.16,w:3.04,h:3.12,shut:.99,bars:[.39,.66]},{x:23.03,w:3.87,h:3.09,shut:1.37,bars:[.22,.45]}];

function garage(k,b){
 const q=dice(41),front=k.wallBetween(EAST,WEST),g=(k.H(...at(3,.5))+k.H(...at(23,.5)))/2,foot=k.low-.7,eaves=g+6.42,top=g+10.4;
 const holes=[];
 /** White plastic window: dark glass, some with a transom. */
 const window=(w,x,y,W,h,transom=false,frame=PVC)=>{
  holes.push({x,y,w:W,h});w.reveal({x,y,w:W,h,depth:.12,color:0x8a8475});
  w.panel({x,y,w:W,h,v:-.12,whole:true,tile:K.rich?K.paneCell(W,h,K.DARK,K.sashes(1,3),q()):0,color:K.rich?frame:0x27323a});
  for(const s of [-1,1])w.box({x:x+s*(W/2-.04),y,v:-.12,w:.08,h,d:.05,color:frame});
  for(const e of [0,h-.08,...transom?[h-.56]:[]])w.box({x,y:y+e,v:-.12,w:W,h:.08,d:.05,color:frame});
  w.box({x,y:y-.05,v:-.03,w:W+.08,h:.05,d:.09,color:0x9c9689});
 };
 window(front,11.35,g+2.56,1.67,2.26,true);window(front,15.17,g+2.72,1.49,2.1);window(front,28.17,g+2.61,1.75,2.21,true);
 // The room behind a door that is half up: dark, with a lift, shelves and whatever lies about.
 for(const [i,{x,w,h,shut,bars}] of doors.entries()){
  const y=Math.max(...[-1.1,0,1.1].flatMap(d=>[.3,-1.5,-3.5,-5.6].map(v=>k.H(...at(x+d*w/2,v)))))+.04,H=g+h-y,a=x-w/2-1.1,c=x+w/2+1.1,V=-5.6,Y=g+4.6,room=(pts,col,tile,shade)=>k.face(pts.map(([u,e,v])=>{const [X,Z]=front.at(u,v);return [X,e,Z,u/3,e/3]}),col,tile,shade);
  holes.push({x,y,w,h:H});front.reveal({x,y,w,h:H,depth:.3,color:0x8a8475});
  room([[a,y,0],[c,y,0],[c,y,V],[a,y,V]],0x77746c,'stain',.42);room([[a,Y,V],[c,Y,V],[c,Y,0],[a,Y,0]],0x55534e,0,.3);
  room([[a,y,V],[c,y,V],[c,Y,V],[a,Y,V]],0x6d6a62,'plaster',.26);
  room([[a,y,-.3],[a,y,V],[a,Y,V],[a,Y,-.3]],0x6d6a62,'plaster',.3);room([[c,y,V],[c,y,-.3],[c,Y,-.3],[c,Y,V]],0x6d6a62,'plaster',.3);
  // Sections of the door, two light bars and the light rail at its lower edge.
  const low=g+h-shut,n=Math.round(shut/.33);
  for(let j=0;j<n;j++)front.box({x,y:low+j*shut/n+.012,v:-.3,w,h:shut/n-.018,d:.05,color:DOOR,far:true});
  front.box({x,y:low,v:-.31,w,h:shut,d:.03,color:0x2b3238});
  for(const s of bars)front.box({x:x-w/2+w*s,y:low,v:-.26,w:.06,h:shut,d:.025,color:PVC});front.box({x,y:low-.02,v:-.27,w,h:.055,d:.05,color:0xc3c9cb});
  if(i){ // two posts of a lift with a car's worth of parts on the floor
   for(const s of [-1,1]){front.box({x:x+s*1.45,y,v:-4.1,w:.26,h:2.7,d:.3,color:0x2c4a66,far:true});front.box({x:x+s*.95,y:y+.32,v:-4,w:.9,h:.1,d:.12,color:0x3a3f42})}
   front.box({x:x-.35,y:y+.02,v:-2.3,w:.75,h:.16,d:.5,color:0xb9b8b1});front.box({x:x+.9,y,v:-3.2,w:.7,h:.42,d:.5,color:0x5d4b3c});
   front.box({x:x-1.5,y:y+.005,v:-1.3,w:1.4,h:.02,d:.8,color:0x202223});
  }else{ // shelves, a bench and a wheel or two
   for(let j=0;j<3;j++)front.box({x:x-.9,y:y+.6+j*.62,v:-5.4,w:2.2,h:.05,d:.45,color:0x6b6250,far:true});
   for(let j=0;j<13;j++)front.box({x:x-1.85+(j%5)*.42,y:y+.65+Math.floor(j/5)*.62,v:-5.3,w:.2+.16*q(),h:.18+.22*q(),d:.25,color:[0x7a3128,0x365467,0x8d7b34,0x50565a,0x3f5a41][j%5]});
   front.box({x:x+1.1,y,v:-4.9,w:1.3,h:.85,d:.7,color:0x4a4038});front.box({x:x-1.25,y,v:-1.2,w:.1,h:1.1,d:.1,color:0x9a7a55});
  }
  // Steel in the corners of the opening and the hinges that were left from the old gate.
  for(const s of [-1,1]){front.box({x:x+s*(w/2+.05),y,w:.09,h:H,d:.012,color:0x7d7768});if(i)for(const e of [.75,2.1])front.box({x:x+s*(w/2+.42),y:g+e,w:.08,h:e<1?.42:.16,d:.06,color:0x6f6d68})}
  // Floodlight over the door with its cable.
  const X=i?23.1:2.83,L=g+(i?4.4:4.2);front.box({x:X,y:L,v:.12,w:.42,h:.27,d:.09,color:0x3b3f42});front.box({x:X,y:L+.03,v:.21,w:.36,h:.21,d:.008,color:0xe7e3cf});
  front.box({x:X,y:L+.09,w:.09,h:.09,d:.13,color:0x3b3f42});front.box({x:X-.02,y:g+h+.12,w:.02,h:L-g-h-.12,d:.015,color:0x55524b});front.box({x:X-.02,y:g+h+.12,w:.09,h:.12,d:.1,color:0x34383a});
 }
 // Plaster up to an uneven edge, over it four courses of bare concrete blocks and three of brick under the gutter.
 front.clad({x1:HALL,y0:foot,y1:g+5.27,holes,tile:'plaster',color:PLASTER});
 const edge=x=>x<10.4?5.27+.05*Math.sin(x*1.7):x<16?5.3+.09*Math.sin(x*2.3):x<20.6?5.62+.1*Math.sin(x*3):x<22.3?5.5:5.93+.1*Math.sin(x*1.3);
 for(let j=0;j<4;j++)for(let i=0,x=-(j%2)*.21;x<HALL;i++,x+=.42){
  const a=Math.max(0,x),c=Math.min(HALL,x+.42),y=5.27+j*.208,bare=y+.12>edge((a+c)/2);if(c-a<.03)continue;
  const s=.86+.2*q();front.panel({x:(a+c)/2,y:g+y,w:c-a-(bare?.014:0),h:.208-(bare?.014:0),v:bare?-.008:0,tile:bare?'stain':'plaster',color:bare?(q()<.22?0xccb9a4:BLOCK):PLASTER,shade:bare?s:1});
 }
 front.panel({x:HALL/2,y:g+5.27,w:HALL,h:.84,v:-.02,color:0x7f776a});
 for(const [j,d] of [0,.045,.09].entries())front.box({x:HALL/2,y:g+6.1+j*.107,v:0,w:HALL,h:.107,d:d+.01,color:BRICK,tile:'brick',far:true});
 // Where it was patched later the plaster is a little lighter.
 for(const [x,y,w,h] of [[14.75,.95,1.25,1.15],[25.9,.5,.8,1.9],[8.9,.4,1.7,.7],[30.4,3.1,1.2,.9],[19.1,4.7,1.7,.6]]){
  const n=11,P=Array.from({length:n},(_,i)=>{const t=i/n*Math.PI*2,r=.75+.5*q();return front.p(x+Math.cos(t)*w/2*r,g+y+h/2+Math.sin(t)*h/2*r,.006,(x+Math.cos(t))/3,Math.sin(t)/3)}),m=front.p(x,g+y+h/2,.006,x/3,0);
  for(let i=0;i<n;i++)k.face([m,P[i],P[(i+1)%n]].map(([X,Y,Z])=>[X+b.x,Y,Z+b.z]),PATCHED,'plaster');
 }
 // Damp foot of the wall.
 for(let x=0;x<HALL;x+=1.1){const y=k.H(...at(x+.5,.2));if(!doors.some(d=>x+1.1>d.x-d.w/2&&x<d.x+d.w/2))front.panel({x:x+.55,y:y-.1,w:1.1,h:.2+.16*q(),v:.004,tile:'stain',color:0x827c6d,far:false})}
 // Gutter with its three pipes.
 front.box({x:HALL/2-.05,y:eaves-.03,v:.13,w:HALL+.35,h:.12,d:.13,color:0xb4babc,far:true});
 for(const [x,to] of [[.14,.1],[14.1,.55],[HALL-.18,.25]]){front.pipe({x,y0:k.H(...at(x,.2))+to,y1:eaves,color:ZINC,v:.04});for(const e of [1.4,3.3,5.2])front.box({x,y:g+e,v:.02,w:.15,h:.04,d:.14,color:0x737a7d})}
 front.box({x:14.1,y:k.H(...at(14.1,.2))-.1,v:.03,w:.13,h:.68,d:.13,color:0xb5532f}); // the clay pipe it runs into

 // The hall behind: gables of brick, the east one goes up to a level parapet, and a low roof of corrugated sheet.
 const back=(x,d=DEEP)=>at(x,-d),A=EAST,B=at(HALL,0),C=back(HALL),D=b.p[5],rear=k.wallBetween(C,D),east=k.wallBetween(D,A);
 const rearHoles=[];for(let x=3;x<rear.L-2;x+=5.2){rear.window({x,y:g+2.7,w:1.6,h:1.9,style:'winDark',depth:.12});rearHoles.push({x,y:g+2.7,w:1.6,h:1.9})}
 rear.clad({y0:foot,y1:eaves,holes:rearHoles,tile:'brick',color:BRICK});
 east.clad({y0:foot,y1:g+7,tile:'brick',color:BRICK});east.box({x:east.L/2,y:g+7,v:-.34,w:east.L+.06,h:.07,d:.4,color:0x7d8285,far:true});
 k.wallBetween([A[0]+ALONG[0]*.3,A[1]+ALONG[1]*.3],[D[0]+ALONG[0]*.3,D[1]+ALONG[1]*.3]).clad({y0:eaves-.1,y1:g+7,tile:'brick',color:BRICK});
 front.panel({x:.15,y:eaves,w:.3,h:g+7-eaves,v:0,tile:'brick',color:BRICK});
 k.roof.pitched({pts:[at(.3,0),B,C,[D[0]+ALONG[0]*.3,D[1]+ALONG[1]*.3]],along:0,eaves:eaves+.03,ridge:eaves+.5,over:.12,color:0x9aa0a0,trim:0xa9afb0,thick:.07});

 // The tower: white brick on all sides, a dark course at the height of the hall, three small windows to the yard.
 const [w0,w1,w2,w3]=[b.p[3],b.p[2],b.p[1],b.p[0]],ring=[B,w0,w1,w2,w3,C],tall=k.wallBetween(B,w0),from=HALL;holes.length=0;
 for(const [x,y,w,h] of [[34.9,8.22,1.38,1.26],[37.95,8.22,1.42,1.26],[35.74,1.66,1.45,1.14]]){
  window(tall,x-from,g+y,w,h,false,0x9b978f);tall.box({x:x-from,y:g+y-.13,v:0,w:w+.35,h:.1,d:.09,color:0x7b6c5e});
  tall.panel({x:x-from,y:g+y+h,w:w+.4,h:.16,v:.006,color:0xb3a78f,tile:'stain'});
 }
 tall.clad({y0:foot,y1:top,holes:[...holes],tile:'brick',color:CREAM});
 const sides=[[C,B,g+6.2],[w0,w1],[w1,w2],[w2,w3],[w3,C]].map(([p,r,y=foot])=>{const w=k.wallBetween(p,r);w.clad({y0:y,y1:top,tile:'brick',color:CREAM});return w});
 sides[0].vent({x:7.4,y:g+7.35,w:.42,h:.2});
 for(const w of [tall,...sides.slice(1)])w.box({x:w.L/2,y:g+6.24,w:w.L+.06,h:.13,d:.07,color:0x857a68,tile:'brick',far:true}),w.box({x:w.L/2,y:g+6.37,w:w.L+.1,h:.1,d:.11,color:0x6d675d,far:true});
 for(const w of [tall,...sides])w.box({x:w.L/2,y:top-.22,w:w.L+.04,h:.12,d:.05,color:CREAM,tile:'brick',far:true});
 for(let i=0;i<9;i++)tall.panel({x:.4+i*.78,y:k.H(...at(HALL+.4+i*.78,.2))-.1,w:.78,h:.3+.35*q(),v:.005,tile:'stain',color:0xd3c9b4,far:false});
 k.roof.flat({pts:ring,y:top,over:.14,edge:.13,color:0x55575a,trim:0x5c5a55});
 {const [x,z]=at(40.4,-1.2);k.block({x,z,y:g-.6,w:1.9,d:1.5,h:1.5,color:0x9b968a,tile:'stain'});k.solid([at(39.6,-.5),at(41.3,-.5),at(41.3,-1.9)])}
 b.doorPoint=at(doors[1].x,.4);
}

const shed=k=>{ // dark sheet, a light corrugated roof that falls to the back
 k.box(2.4,1.86,1.35,0x33383c,[0,.9,0]);
 for(let i=0;i<20;i++)for(const s of [-1,1])k.box(.035,1.84,.02,0x3e444a,[-1.14+i*.12,.92,s*.68]);
 for(let i=0;i<11;i++)for(const s of [-1,1])k.box(.02,1.84,.035,0x3e444a,[s*1.205,.92,-.6+i*.12]);
 k.box(2.62,.03,1.62,0x8d9496,[0,1.93,0],[.07,0,0]);for(let i=0;i<14;i++)k.box(.09,.035,1.64,i%2?0xa7adaf:0x9aa1a3,[-1.24+i*.191,1.955,0],[.07,0,0]);
 // The old frame of pipes behind it.
 const v=-.6,R=RUST;k.rod(.03,[1.12,1.8,v],[1.12,3.72,v],R);k.rod(.03,[1.12,3.72,v],[3.2,3.72,v],R);k.rod(.03,[-3.98,3.72,v],[-1.3,3.72,v],R);k.rod(.03,[-1.3,3.72,v],[-1.3,1.8,v],R);
 k.rod(.025,[-1.3,2.92,v],[1.12,2.92,v],R);
 for(const [x,d] of [[1.12,1],[-1.3,-1]]){k.rod(.022,[x,3.3,v],[x+.42*d,3.72,v],R);k.rod(.022,[x,2.2,v],[x-.35*d,1.85,v],R)}
};
const trailer=k=>{ // car transporter: two rails with a grid between them, four wheels, a winch and a nose wheel
 const z=0xa9b0b3,d=0x5e6568;
 for(const s of [-1,1]){k.box(.44,.05,4.5,z,[s*.72,.6,-.3]);for(let i=0;i<22;i++)k.box(.40,.012,.03,d,[s*.72,.632,-2.45+i*.2]);k.box(.05,.13,4.5,0xbfc5c7,[s*.97,.56,-.3]);k.box(.05,.13,4.5,z,[s*.49,.54,-.3])}
 for(let i=0;i<6;i++)k.box(1.95,.07,.07,d,[0,.5,-2.4+i*.85]);for(const s of [-1,1])k.rod(.045,[s*.7,.5,1.9],[0,.48,3.35],z,8);
 k.box(.12,.1,.5,d,[0,.5,3.5]);k.box(.2,.32,.24,0x24282b,[.02,.78,2.05]);k.rod(.03,[0,.1,3.1],[0,.95,3.1],z,8);k.add(new T.CylinderGeometry(.13,.13,.08,14),0x1d1e20,[0,.13,3.1],[0,0,Math.PI/2]);
 for(const s of [-1,1])for(const a of [-.95,-.28]){k.add(new T.CylinderGeometry(.29,.29,.19,20),0x1c1d1f,[s*.98,.29,a],[0,0,Math.PI/2]);k.add(new T.CylinderGeometry(.16,.16,.2,14),0xb7bcbe,[s*.98,.29,a],[0,0,Math.PI/2])}
 for(const s of [-1,1]){k.box(.26,.03,1.5,0x9ba2a5,[s*.98,.63,-.62]);k.box(.22,.13,.05,0xa3312a,[s*.8,.5,-2.57])}
 k.box(1.7,.1,.04,0xd6d8d6,[0,.42,-2.57]);k.box(1.7,.34,.04,0x33393c,[0,.8,-2.5]);
};
const barbecue=k=>{k.box(1.2,.72,.62,0x17181a,[0,.42,0]);const g=new T.CylinderGeometry(.33,.33,.86,14,1,false,0,Math.PI);g.rotateZ(Math.PI/2);g.rotateX(-Math.PI/2);k.add(g,0x1b1c1e,[0,.78,0]);k.box(1.36,.34,.56,0x1a1b1d,[0,.66,0]);k.box(.12,.03,.01,0xb8bcbc,[-.1,.86,.3])};
const scooter=k=>{const c=0x222527;k.rod(.03,[-.42,.16,0],[-.32,1.12,-.1],c,8);k.rod(.018,[-.33,1.12,-.34],[-.33,1.12,.14],c,6);k.box(.82,.05,.15,c,[.05,.14,0]);for(const x of [-.46,.48])k.add(new T.CylinderGeometry(.11,.11,.05,16),0x121314,[x,.11,0],[Math.PI/2,0,0]);k.box(.16,.03,.12,c,[.46,.24,0])};
const tyres=n=>k=>{for(let i=0;i<n;i++)k.add(new T.TorusGeometry(.23,.1,7,18),0x1d1e20,[Math.sin(i*2.7)*.03,.1+i*.2,Math.cos(i*3)*.03],[Math.PI/2,0,0])};
const drum=(c,h=.86)=>k=>{k.add(new T.CylinderGeometry(.28,.28,h,18),c,[0,h/2,0]);for(const e of [.3,.6])k.add(new T.TorusGeometry(.285,.013,5,18),c,[0,h*e*1.1,0],[Math.PI/2,0,0]);k.add(new T.CylinderGeometry(.25,.25,.02,16),0x121314,[0,h,0])};
const cover=k=>{ // concrete ring with the old iron lid
 k.add(new T.CylinderGeometry(.5,.54,.16,26),0xa3a29d,[0,.0,0]);k.add(new T.CylinderGeometry(.36,.36,.012,24),0x94938f,[0,.085,0]);
 for(let i=0;i<22;i++){const a=i*Math.PI/11;k.box(.05,.012,.05,0x6b3a30,[Math.cos(a)*.31,.092,Math.sin(a)*.31],[0,-a,0])}
};

function yard(y){
 const q=dice(812),area=(points,fill,o)=>y.pave(points.map(p=>at(...p)),fill,{over:true,...o}),facing=358-2.74; // the way the front looks
 const put=(x,v,turn,size,build,o)=>y.solo(...at(x,v),facing+turn,size,build,o);
 // The old concrete first, the new slab over it, bare earth before the tower.
 area([[-4,16],[23,16],[31,14.6],[38,15],[41,21],[38,29],[20,31],[4,31],[-3,27]],'#989184');
 area([[25.6,.1],[39.6,.1],[41.5,5],[39,11],[32,14.4],[24,15.4]],'#8d7058');
 area([[-.6,.05],[26.9,.05],[26.2,4],[22.6,16.1],[-1.1,16.1]],'#a99f90');
 area([[21.4,.05],[26.9,.05],[26.6,1.1],[21.8,1.05]],'#8f7566');
 if(!winter){
  // Joints of the slab and the cracks beyond the drain.
  const line=(points,w,c)=>{const l=[],r=[];points.forEach(([x,v],i)=>{const a=points[Math.max(0,i-1)],e=points[Math.min(points.length-1,i+1)],L=Math.hypot(e[0]-a[0],e[1]-a[1])||1,n=[-(e[1]-a[1])/L*w/2,(e[0]-a[0])/L*w/2];l.push([x+n[0],v+n[1]]);r.unshift([x-n[0],v-n[1]])});area([...l,...r],c,{open:true})};
  for(const x of [5.2,11.4,17.6])line([[x,.1],[x,16]],.05,'#918a7e');for(const v of [5.4,10.8])line([[-.8,v],[24.4,v]],.05,'#918a7e');
  line([[17.6,3],[19.4,7],[20.3,11],[22.4,16]],.05,'#857e73');
  for(let i=0;i<26;i++){let x=-2+q()*30,v=17+q()*10,a=q()*6.3;const p=[[x,v]];for(let j=0;j<6;j++){a+=(q()-.5)*1.3;x+=Math.cos(a)*.75;v=Math.max(16.6,v+Math.sin(a)*.75);p.push([x,v])}line(p,.07,i%3?'#8a8274':'#7d7a5c')}
 }
 // Channel drain between the two: a dark grating in a light frame.
 const [ox,oz]=at(11,16.2),zero=y.H(ox,oz),level=x=>y.H(...at(x,16.2))-zero;
 y.solo(ox,oz,facing,null,k=>{for(let x=-1;x<22.4;x++){
  const p=level(x),n=level(x+1),tilt=[0,0,Math.atan(n-p)],h=(p+n)/2,u=x-10.5;
  k.box(1.004,.06,.2,0xb4b5af,[u,h,0],tilt);k.box(1.004,.06,.13,0x35393b,[u,h+.004,0],tilt);
  for(let j=0;j<8;j++)k.box(.03,.06,.13,0x7d8385,[u-.44+j*.125,h+(j-3.5)*.125*(n-p)+.006,0],tilt);
 }},{solid:false});
 put(14.85,19.4,0,null,cover,{solid:false});
 // Grass in the cracks.
 if(!festive&&!winter){const [gx,gz]=at(12,21),low=y.H(gx,gz);y.solo(gx,gz,facing,null,k=>{for(let i=0;i<110;i++){
  const x=-2+q()*31,v=16.6+q()*10.5,long=.25+.5*q(),way=q()*3.1;for(let j=0;j<16;j++){
   const s=(q()-.5)*long,a=x-12+Math.cos(way)*s+(q()-.5)*.1,c=v-21+Math.sin(way)*s+(q()-.5)*.1,h=.04+.09*q(),g=new T.ConeGeometry(.013,h,3,1,true);
   k.add(g,[0x7d8a4c,0x8c9459,0x6b7a40,0xa09a66][j%4],[a,y.H(...at(a+12,21+c))-low+h/2-.01,c],[(q()-.5)*1.3,q()*6,(q()-.5)*1.3]);
  }
 }},{solid:false})}
 // The two floodlights over the doors.
 for(const [x,h] of [[2.83,4.3],[23.1,4.5]]){const [X,Z]=at(x,.9);addLamp(X,y.H(...at(x,.4))+h,Z,{kind:'shop',x:X,z:Z,down:false})}
 // What stands there, from left to right.
 put(-1.4,2.6,0,[.7,.7],tyres(6));put(-.75,3.3,0,null,tyres(3),{solid:false});put(-2.1,2.2,0,[.6,.6],drum(0x24272a));put(-2.1,3.1,20,[.6,.6],drum(0x2c3a55,.62));
 put(3.2,6.9,33,[2.1,5],trailer);put(7.58,6.4,0,[2.5,1.5],shed);
 put(7.85,8.7,90,null,k=>{k.box(1.1,1.1,.03,0x8a9091,[0,.62,0]);for(let i=0;i<10;i++)k.box(.03,1.1,.05,0xa3a9aa,[-.5+i*.11,.62,0]);for(const s of [-1,1])k.rod(.025,[s*.55,0,0],[s*.55,1.2,0],0x7a8081)},{solid:false});
 y.car(...at(11.1,4.9),facing+180,1,0xb9bdbb);y.car(...at(14.75,4),facing+168,2,0xb4b9bd);y.car(...at(19.3,4.4),facing-34,0,0xb7bbbd,1.09);
 put(16.75,.62,0,[1.3,.7],barbecue);put(18.1,.4,0,null,scooter,{solid:false});
}

export const designs=new Map([[659613513,garage]]);
export {yard};
