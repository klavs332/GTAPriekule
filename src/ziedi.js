// Peldu iela 3: the flower kiosk by the car park. Sheet metal siding under a tall, peeling fascia, from the
// street view of 2026 and the outline and height on the register. The back and the south end are guesses.
import {festive} from './season.js';

const both=[-1,1],pi=Math.PI;
const LONG=10.17,DEEP=6.77,TOP=3.7,LOW=2.58,OUT=.34;
const SIDING=0xb9b0a1,SEAM=0x9f9688,RUST=0x8a5a50,FOLD=0x74483f,PEELED=0x7f9078,TRIM=0xeeeee8,BROWN=0x4c3837,GLASS=0x344354,IRON=0x343d3c,ZINC=0x67696b,BLUE=0x4a5f7c;
/** The parcel locker at the corner, on the ground as [x,z] for the collisions. */
export const lockerOutline=[[-168.5,-402.75],[-167.75,-402.75],[-167.75,-401.7],[-168.5,-401.7]];

/** x runs along the front to the south, z out of it towards the car park. */
function kiosk({box,drum,ball,limb,shape,local,label,wall}){
 const front=DEEP/2,left=-LONG/2;
 wall(0,0,LONG,DEEP,LOW+.35,SIDING,-.25);
 box(0,.02,0,LONG+.08,.5,DEEP+.08,0x8d8577);
 // Siding and fascia have the same folded seams on all four sides.
 for(const [turn,w,d] of [[0,LONG,DEEP],[pi/2,DEEP,LONG],[pi,LONG,DEEP],[-pi/2,DEEP,LONG]])local(0,0,turn,()=>{
  const n=Math.round(w/.3),W=w+2*OUT,m=Math.round(W/.27);
  for(let i=1;i<n;i++)box(i*w/n-w/2,1.42,d/2+.008,.035,2.32,.016,SEAM);
  box(0,(TOP+LOW)/2,d/2+OUT-.03,W,TOP-LOW,.06,RUST);
  for(let i=0;i<=m;i++)box(i*(W-.04)/m-W/2+.02,(TOP+LOW)/2,d/2+OUT+.008,.04,TOP-LOW,.02,FOLD);
  // The red paint comes off along the lower edge. An older green one shows.
  for(let i=0;i<m;i++){
   const x=(i+.5)*(W-.04)/m-W/2+.02,h=.03+.3*Math.max(0,Math.sin(i*2.7+turn)*Math.sin(i*.9+1))**2,t=.08*Math.sin(i*5);
   shape([[-.1,0],[.1,0],[.1,h*.5],[t,h],[t-.04,h*.7],[-.1,h*.3]],PEELED,x,LOW,d/2+OUT-.002,.008);
  }
 });
 box(0,LOW+.03,0,LONG+2*OUT-.05,.05,DEEP+2*OUT-.05,0x5d5347);
 box(0,TOP-.1,0,LONG+2*OUT-.1,.08,DEEP+2*OUT-.1,0x5b5a58);
 // The door with its step and a bent sheet over it.
 const door=-2.92;
 box(door,1.2,front+.03,1.42,2.16,.08,BROWN);
 box(door,1.3,front+.075,.82,1.72,.03,GLASS);
 box(door+.02,1.18,front+.095,.24,.33,.008,TRIM);
 box(door+.52,1.12,front+.1,.05,.22,.05,ZINC);
 box(door,.05,front+.4,1.7,.2,.8,0x9b958a);
 const R=1.5,reach=.62,bend=t=>[door+R*Math.sin(t),2.32+R*(Math.cos(t)-Math.cos(reach))];
 for(let i=0;i<8;i++){
  const t=-reach+(i+.5)*reach/4,[x,y]=bend(t);
  box(x,y,front+.46,R*reach/4+.02,.022,.9,0xc6bda9,-t);
 }
 for(const s of both){
  const x=door+s*R*Math.sin(reach)*.97;
  limb([x,2.32,front],[x,2.32,front+.88],.016,IRON);limb([x,1.75,front+.02],[x,2.3,front+.72],.014,IRON);
 }
 // The shop window with its flower pots.
 const wx=.6,ww=3.6,wy=1.55,wh=1.42;
 box(wx,wy,front+.03,ww,wh,.08,TRIM);
 for(const s of both)box(wx+s*ww/4,wy,front+.075,ww/2-.13,wh-.16,.02,GLASS);
 for(let i=0;i<6;i++){
  const x=wx-ww/2+.4+i*.56,y=wy-.5+.05*(i%2);
  if(Math.abs(x-wx)<.1)continue;
  drum(x,y,front+.09,.07,.15,0x9ed034,.095,8);
  for(let j=0;j<3;j++)ball(x+(j-1)*.08,y+.19+.07*(j%2),front+.09,.075,j%2?0x4d7a34:0x3e6a2e);
 }
 // The sign: a sunflower and the word for flowers.
 const sx=-1.1,sy=2.98,sz=front+OUT+.045;
 box(sx,sy,sz-.015,1.36,.68,.03,0xd3dab0);
 label('Ziedi',sx+.21,sy,sz+.006,.86,.38,'transparent','#26301f');
 const flower=(r,k)=>Array.from({length:28},(_,i)=>{const a=i*pi/14,q=r*(i%2?k:1);return [q*Math.cos(a),q*Math.sin(a)]});
 shape(flower(.24,.68),0xf0a12b,sx-.42,sy,sz,.008);shape(flower(.1,.95),0x4b2a18,sx-.42,sy,sz+.008,.006);
 // An old television aerial.
 limb([-.9,TOP-.1,1.6],[-.9,TOP+1.75,1.6],.02,ZINC);
 limb([-1.75,TOP+1.62,1.6],[-.75,TOP+1.62,1.6],.013,0xa89f7c);
 for(let i=0;i<7;i++)limb([-1.7+i*.14,TOP+1.62,1.36-.01*i],[-1.7+i*.14,TOP+1.62,1.84+.01*i],.007,0xa89f7c,.007,5);
 // The parcel locker at the corner, in blue with a bright drawing.
 local(left-.72,front-.29,0,()=>{
  box(0,.95,0,1.02,1.9,.72,BLUE);
  shape([[-.51,0],[.51,0],[.3,.13],[-.3,.13]],BLUE,0,1.9,-.36,.72);
  box(0,.06,.01,1.06,.16,.74,0x2b3340);
  box(-.27,1.55,.365,.34,.27,.012,0xc8322f);box(-.27,1.13,.365,.13,.32,.012,TRIM);
  for(const [x,y,r,c] of [[.2,1.62,.17,0xc05a4a],[.24,1.2,.2,0x5a7fb8],[-.05,.86,.17,0x5fae95],[.27,.7,.18,0x6a56a0],[-.24,.52,.15,0x4a86a8]])shape(flower(r,.78),c,x,y,.36,.008);
  box(0,.3,.365,.7,.05,.012,TRIM);
 });
 if(festive)for(let i=0;i<=40;i++)ball(left-OUT+i*(LONG+2*OUT)/40,LOW-.05-.05*Math.sin(i*pi/4)**2,front+OUT+.03,.022,0xffe2a0);
}
export const ziediSites={'659613546':['Peldu iela 3 · Ziedi',-165.04,-396.45,-pi/2,kiosk]};
