// Liepājas iela 5B: the long house in two halves, the eastern one a step further north.
// Places along the walls (u) were measured on the real house. `at` turns them into metres on our outline.
import {skin} from './block-kit.js';

const TOP=10,RIDGE=12.3,STEP=1.1;
const FLOORS=[6.2,3.5,.8],BIG=[7.05,4.35,1.65],SMALL=[7.62,4.92,2.22],STAIR=[7.7,5.57,3.45];
const WHITE=0xf2f3f0,OLD=0xb7b2a3,GRAPHITE=0x4a4d52;
const brick=skin('redbrick',0xe88a60),paleBrick=skin('redbrick',0xe08866),cement=skin('concrete',0x9d978a),pier=skin('plaster',0xb9b7b0);
const orange=skin('plaster',0xdab890),cream=skin('plaster',0xefd9bd);
const stairPaint=skin('plaster',0xe58c66),stairRed=skin('plaster',0xcf6d55),beam=skin('plaster',0xc3b89f),slate=skin('slate',0x92948f),slab=skin('concrete',0xb4ac9c);

// ---- North side. A window is 'bars glass flags': bars in hundredths of its width, or p for two sashes
// with a wide white panel between them. old: weathered wooden frames, tilt: a sash that is ajar. ----
// A bay: [from, to, wall tint, tint of the band over the ground floor, windows [centre, size, 3rd, 2nd, 1st floor]]
const EAST={from:1.3,to:49.65,stairs:[7.5,23.55,39.55],pilasters:[17.28,33.35],pipes:[1.98,17.95,34.05,48.85],risers:[2.45,16.9,32.95,48.45],
  stacks:[2.2,7.7,10.8,17.4,23.7,26.9,33.5,39.8,42.9,49],bays:[
  [1.3,7.5,0xfbd8a3,0,[3.45,1,'45 roller,bright','50 drapes','22,60 dark'],[5.93,0,'p stair','p stair,voile','50 bright old']],
  [11.02,17.28,0xf7d9b3,0xf7dfbf,[12.87,0,'50 bright','50 stair','50 blind old'],[15.5,1,'28,68 bright','45 stair tilt','30,66 lace old']],
  [17.7,23.55,0xfbdaaa,0,[19.55,1,'33,66 bright','30,64 bright','50 plants'],[22.2,0,'p voile','p voile','50 lace old']],
  [27.07,33.35,0xfbd8a3,0xf7dfbe,[28.5,0,'p stair tilt','p voile','p dark'],[31.2,1,'60 voile','60 voile','30,64 voile']],
  [33.77,39.55,0xefd2a0,0xfbedcf,[35.5,1,'33,72 voile','50 lace','22,64 plants'],[38.15,0,'p voile','p stair tilt','p dark']],
  [43.07,49.65,0xf4d3a0,0xfbf4dd,[44.72,0,'p voile','50 blind old','p dark,lace'],[47.5,1,'26,60 stair,voile,voile','25,62 room,voile,voile old','50 plants']]]};
const WEST={from:-1.1,to:53.9,stairs:[4.62,23.55,39.5],pilasters:[14.05,20.28,33.1],pipes:[14.62,32.75],risers:[13.4,32.4,48.45],
  stacks:[4.4,7.75,14.2,20.9,26.9,33.3,39.8,43,48.7],bays:[
  [-1.1,4.62,0xf1d8b4,0,[.45,1,'45 room,roller tilt','42 room,bright','45 drapes'],[3.15,0,'50 stair','28 bright','p lace']],
  [8.14,14.05,0xf7d4a1,0xf4dfbe,[9.42,0,'b voile tilt','p voile','p dark'],[12.35,1,'40 lace','45 lace','45 plants']],
  [14.47,20.28,0xfbd89e,0xfbeac8,[16.05,1,'50 bright','35,62 voile','48 hearts'],[18.75,0,'50 lace old','50 roller old','50 lace,dark old']],
  [20.7,23.55,0xf5dbae,0xfbeac8,[22.4,1,'26,68 bright old','26,60 voile old','48 voile,blind']],
  [27.07,33.1,0xf8daac,0xfbf2d8,[28.48,0,'50 bright','p voile tilt','p dark'],[31.18,1,'46 bright','42 stair,voile','46 plants']],
  [33.52,39.5,0xfbdaad,0xfbeacd,[35.22,1,'46 lace','42 voile','46 dark,plants'],[37.95,0,'p bright','p bright','p bright']],
  [43.02,48.9,0xf2d6aa,0xf7e7c8,[44.42,0,'p stair','50 bright','p plants'],[47.08,1,'30,62 voile,stair,voile','45 voile','46 voile,dark']]]};

// ---- South side. Loggias from the left pier to the right one, windows of the room behind as [centre, width, window, door]. ----
// front: what the parapet is made of, glazed: [columns, frame, rows], back: tint of the wall behind.
const sheet=(t=0xd5d3ca)=>({skin:skin('corrugated',t)}),pebble=(t=0xc0b9ab,rail)=>({skin:skin('pebble',t),rail});
const two=(l='33,66 voile',r='30,64 drapes')=>[[1.45,1.7,l],[4.5,2.1,r]];
const S_WEST={from:.95,to:56.6,bays:[
  {a:15.3,b:21.6,floors:[
    {front:sheet(0xd3d0c5),rail:0x8b7355,back:0xe0dcd2,wins:[[1.5,1.5,'55 room,roller'],[4.5,2.3,'30 room']],dish:[5.7,1.75,.5,0x6a7076],flowers:[[3.6,.5],[5.3,.5]]},
    {front:sheet(0xb9c2c8),glazed:[5,WHITE],wins:two()},{front:sheet(0xcfcdc4),glazed:[6,WHITE,[.5]],wins:two()}]},
  {a:21.6,b:27.9,floors:[
    {rails:[0xb9ae90,4],wins:[[1.7,2.3,'72 dark,bright',1],[5,1.6,'50 dark']]},{front:pebble(),wins:two('50 dark')},{front:pebble(),wins:two()}]},
  {a:27.9,b:34.2,split:3.35,floors:[
    {rails:[0xb9ae90,4,0,3.2],pickets:[3.45,6.1],right:0xe0dcd2,wins:[[1.55,1.6,'36 dark,bright',1],[5,1.7,'33,66 dark']]},{front:pebble(),wins:two('50 dark','50 drapes')},{front:pebble(),wins:two()}]},
  {a:34.2,b:40.5,floors:[
    {pickets:[.15,6.1],wins:[[1.5,1.7,'50 dark,bright'],[4.6,2.5,'36,64 bright']]},
    {front:pebble(0xb8ac99),wins:[[1.75,1.3,'50 drapes red'],[4.7,2.3,'33,66 voile']],dish:[5.4,1.75,.48]},
    {front:sheet(0xc9c8c0),laundry:[[2.2,.5,0xa9a0c8],[2.7,.45,0xb8b0d4],[3.2,.45,0xd8b04c],[3.7,.5,0x8d7fb0]],wins:[[1.4,.9,'50 room'],[4.6,2.3,'33,66 drapes']]}]},
  {a:40.5,b:46.8,floors:[
    {rails:[0xc2bba6,4],crate:[2,.9],flowers:[[4,.9]],wins:[[1.75,2.1,'60 blind,room'],[4.8,1.5,'50 voile']]},
    {front:{skin:skin('plaster',0xe2e3e0)},glazed:[5,WHITE],wins:two()},{front:pebble(0xb3a793),wins:two('33,66 voile','50 voile')}]},
  {a:46.8,b:50.1,wall:['50 roller','50 blind','50 voile']},
  {a:50.1,b:56.4,floors:[
    {front:{skin:skin('boards',0x54443a)},crate:[4.3,1.1],back:0xb9a58e,wins:[[1.45,1.6,'50 bright'],[4.65,2.5,'33 bright']]},
    {front:{skin:skin('tiles',0xc9c8c2)},glazed:[4,GRAPHITE],wins:two('50 voile','50 roller')},
    {front:pebble(0xa9beaf),wins:[[1.4,1.6,'33,66 voile'],[4.6,2.5,'30,55,80 drapes']],dish:[6.3,1.85,.46]}]}]};
const S_EAST={from:-.2,to:46.9,bays:[
  {a:-.1,b:5.75,floors:[
    {front:pebble(0xd0c6af,0x8a4a3c),glazed:[8,0xdedcd2],wins:two()},
    {rails:[0x8e8c74,3],rug:[[.1,1.1,0xa0603a,.2,.95],[1.1,4.4,0x8b6a48,.35,.85],[4.3,5.5,0x9a4c36,.1,.45]],wins:[[1.9,1.6,'60 roller,room',1],[4.7,1.1,'50 bright']]},
    {front:pebble(0xb0a28c,0x3b3632),wins:two('50 voile','33,66 voile')}]},
  {a:5.75,b:9.05,wall:['30,66 voile','36 dark,blind','36 dark,voile']},
  {a:9.05,b:15.1,floors:[
    {front:sheet(0xdcdcd8),laundry:[[2.65,.75,0x7a2260]],wins:[[1.2,1.5,'33,66 dark,voile,voile'],[4.4,2.4,'30,60 bright']],dish:[.1,2.4,.42]},
    {front:pebble(0xc4beb3),wins:[[1.2,1.5,'60 blind,dark'],[4.4,2.4,'33 bright']]},
    {front:{skin:skin('corrugated',0xc9b888)},glazed:[6,WHITE],wins:two()}]},
  {a:15.1,b:21.15,floors:[
    {rails:[0x8a705e,3,0,9,.16],laundry:[[3.1,.5,0xc2264e],[3.75,.65,0xd86a4a],[4.5,.35,0xb52c50,-.6]],wins:[[1.6,2.2,'60 bright,dark'],[5,1.2,'50 room']]},
    {front:pebble(0xbbc9bb),glazed:[8,0xe6e6e0],wins:two()},
    {front:pebble(0xa19482,0x3b3632),wins:[[1.7,2,'30,64 drapes'],[4.9,1.3,'50 drapes']],dish:[5.9,2.35,.44]}]},
  {a:21.15,b:24.45,wall:['36,64 voile','30,62 lace','36,62 drapes']},
  {a:24.45,b:30.5,floors:[
    {front:pebble(0xbec2b3),glazed:[8,0xe2e2da],wins:two()},
    {front:pebble(0xbcb4a4),wins:[[1.3,1.4,'50 voile'],[4.1,2.2,'33,66 voile']],basket:2.6,dish:[4.35,1.5,.44]},
    {rails:[0xa8a294,2],wins:[[1.2,1.4,'33,66 lace'],[4.2,2.2,'50 drapes']],dish:[.1,2.5,.42]}]},
  {a:30.5,b:36.55,floors:[
    {front:pebble(0xb2c5b4),back:0xd6d2c6,wins:[[1.5,2.3,'78 dark,bright'],[4.8,1.5,'33 dark,bright']],chair:.7},
    {front:{skin:skin('sheet',0x5f6368)},backSheet:0x54575c,wins:[[1.5,2.3,'78 voile'],[4.9,1.4,'40 room,bright']]},
    {front:pebble(0xafa494,0x3f3a35),wins:[[1.6,2.2,'33,66 voile'],[4.7,1.5,'50 voile']]}]},
  {a:36.55,b:39.85,wall:['36,64 blind','50 dark,voile','50 roller']},
  {a:39.85,b:45.95,floors:[
    {rails:[0xa5ad9c,3,0,9,.2],back:0xd6d2c6,boxes:1,wins:[[1.3,1.4,'50 voile'],[4.2,2.3,'20,80 room,bright,bright']],dish:[5.9,1.6,.44]},
    {front:sheet(0xccd2d8),wins:[[1.3,1.4,'50 dark,voile'],[4.2,2.4,'33,60 dark,bright,bright']],flowers:[[.4,.4],[5,.9]]},
    {front:{skin:skin('sheet',0xddd8cc)},grille:1,wins:[[1.4,1.3,'50 drapes'],[4.4,2.2,'36,66 drapes red']]}]}]};

/** Draws a window from its description. */
function pane(f,x,y,w,h,code,d=0,sill=0xb4b2ab){
  const [bars,glass,...flags]=code.split(' '),old=flags.includes('old'),frame=old?OLD:WHITE,P=bars==='p'||bars==='b';
  const list=(glass==='hearts'?'voile':glass).split(',');
  f.window({x,y,w,h,d,frame,sill:old?0x97928a:sill,thick:old?.05:.06,wall:0xb8a88c,bars:P?[.5]:bars.split(',').map(v=>v/100),glass:list.length>1?list:list[0]});
  const D=d-.105;
  if(P)f.panel(x-w*.1,x+w*.1,y+.05,y+h-.05,bars==='b'?skin('plaster',0xb98f70):0xf6f7f5,D);
  if(glass==='hearts')for(const [a,b] of [[-.62,1.05],[-.35,.55],[-.55,.2],[-.2,1],[.2,.95],[.55,.6],[.25,.35],[.6,1.1]])f.panel(x+a-.09,x+a+.09,y+b,y+b+.17,0xb03a34,D);
  if(flags.includes('red'))f.panel(x+w/2-.4,x+w/2-.06,y+.06,y+h-.06,0x7c2b2c,D);
  if(flags.includes('tilt')){ // a sash that leans into the street a little
    const e=P?.4:1-bars.split(',').pop()/100,a=x+w/2-w*e+.02,b=x+w/2-.02;tilt(f,a,b,y+.03,y+h-.03,d);
  }
}
function tilt(f,a,b,y,Y,d=0){
  const q=(e,c,o)=>f.quad([[a+e,y+e,d-.1+o],[b-e,y+e,d-.1+o],[b-e,Y-e,d-.045+o],[a+e,Y-e,d-.045+o]],c);
  q(0,WHITE,0);q(.06,0x8b9ba4,.008);
}
/** Torn edge between two coats: a crooked line, one coat over the other. */
function ragged(k,f,a,b,y,s,up,size=.2,d=.012){
  let h=size*.4;const z=up?1:-1;
  for(let u=a;u<b-.05;){
    const w=Math.min(b-u,.16+k.random()*.5),n=Math.max(.03,Math.min(size,h+(k.random()-.5)*size*1.1)),q=[[u,y-z*.02,d],[u+w,y-z*.02,d],[u+w,y+z*n,d],[u,y+z*h,d]];
    f.quad(up?q:q.reverse(),s);u+=w;h=n;
  }
}
/** Rain marks: narrow upright streaks, lighter or darker than the coat they run over. */
function streaks(k,f,a,b,y,Y,tints,n,d=.01){
  for(let i=0;i<n;i++){const w=.04+k.random()*.13,u=a+k.random()*(b-a-w),h=(Y-y)*(.35+k.random()*.6),o=(Y-y-h)*k.random()*.3;f.quad([[u+w*.3,Y-o-h,d],[u+w*.7,Y-o-h,d],[u+w,Y-o,d],[u,Y-o,d]],tints[i%tints.length])}
}
/** Creeper on a pier or a low front: loose tufts, denser in the middle. */
function creeper(k,f,x,y,w,h,n){
  const s=[skin('leaves',0xffffff),skin('leaves',0xd8dfb8),skin('leaves',0xb9c795)],r=k.random;
  for(let i=0;i<n;i++){
    const R=.16+r()*.26,u=x+(r()+r()-1)*w*.5,v=y+Math.pow(r(),.8)*h,d=.27+r()*.14,a=r()*1.5,q=e=>[u+R*Math.cos(a+e)*(.7+r()*.5),v+R*Math.sin(a+e)*(.8+r()*.6),d+(r()-.5)*.12];
    f.quad([q(0),q(1.57),q(3.14),q(4.71)],s[i%3]);
  }
}

function north(k,f,h,at){
  const box=(a,b,y,Y,d,D,s,all)=>f.box(at(a),at(b),y,Y,d,D,s,all);
  h.bays.forEach(([a,b,tint,band,...wins],n)=>{
    const A=at(a),B=at(b),holes=wins.flatMap(([c,big,...codes])=>codes.map((code,i)=>({code,kind:'open',x:at(c),y:(big?BIG:SMALL)[i],w:big?1.6:1.58,h:big?1.4:.83})));
    const main=skin('plaster',tint),low=skin(n%2?'peeling':'plaster',n%2?0xd9ceb8:0xddd4c0),pale=skin('plaster',band||tint);
    const part=(y,Y,s,d=0)=>f.wall({a:A,b:B,y,Y,skin:s,d,holes:holes.filter(q=>q.y<Y&&q.y+q.h>y)});
    // Coats of paint of different age, one above the other.
    part(-1.2,.02,skin('worn',n%2?0xa65f45:0x9b9080),.035);f.quad([[A,.02,.035],[B,.02,.035],[B,.05,0],[A,.05,0]],0x8d8474);
    part(.02,1.12,low);part(1.12,3.03,main);
    if(band){part(3.03,4.08,pale);part(4.08,TOP,main);ragged(k,f,A,B,4.08,pale,true,.24)}else part(3.03,TOP,main);
    ragged(k,f,A,B,1.12,main,false,.22);ragged(k,f,A,B,.05,skin('plaster',0x9f9682),true,.3);
    for(const y of [3.03,5.74,8.47])f.panel(A,B,y,y+.018,skin('plain',tint,.62),.008);
    for(const q of holes)pane(f,q.x,q.y,q.w,q.h,q.code);
    const mark=[skin('plaster',tint,.88),skin('plaster',tint,.8)];
    for(const q of holes)streaks(k,f,q.x-q.w*.5,q.x+q.w*.5,q.y-.7,q.y-.04,mark,2);
    streaks(k,f,A,B,8.9,9.75,mark,5);streaks(k,f,A,B,.35,1.05,[0xbfb49b,0xd3c9b2],7);
    f.vent(A+(B-A)*.42,-.02,.3,.2,0x35322d,.04);
  });
  const pilaster=u=>{box(u,u+.42,.12,9.8,0,.28,brick);box(u-.03,u+.45,-1.2,.12,0,.32,cement)};
  h.pilasters.forEach(pilaster);
  h.stairs.forEach((p,n)=>{pilaster(p);pilaster(p+3.1);entrance(k,f,at,p,n,h)});
  for(const u of h.pipes){f.pipe(at(u),f.ground(at(u))+.05,9.8,0x82898c);f.box(at(u)-.05,at(u)+.05,9.74,9.84,.04,.5,0x82898c,true)}
  for(const u of h.risers){const x=at(u),g=f.ground(x);box2(f,x,g-.1,g+1.25,.07);f.box(x-.09,x+.09,g+1.1,g+1.2,.08,.26,0x4b3a30,true);f.box(x-.08,x+.08,g+.45,g+.55,.08,.24,0x4b3a30,true)}
}
const box2=(f,x,y,Y,w)=>f.box(x-w/2,x+w/2,y,Y,.12,.12+w,0x4b3a30,true);

/** Stairwell between two brick pilasters, the porch under it. */
function entrance(k,f,at,p,n,h){
  const A=at(p+.42),B=at(p+3.1),m=(A+B)/2,g=f.ground(m,.4)+.16,L=at(p+.06),R=at(p+3.46);
  const holes=STAIR.map(y=>({kind:'open',x:m,y,w:B-A-.08,h:.77}));
  f.wall({a:A,b:B,y:2.62,Y:8.47,skin:h===EAST?stairPaint:stairRed,holes});f.panel(A,B,8.47,TOP,stairRed);
  f.panel(A,B,2.2,2.62,skin('plaster',0x9a9282));ragged(k,f,A,B,2.62,skin('plaster',0xa08d7a),true,.34);
  if(h===WEST&&n===2)for(let i=0;i<7;i++)f.panel(A+.4+i*.24,A+.52+i*.24,8.85+k.random()*.1,9.15+k.random()*.15,skin('peeling',0xc58a72),.01);
  STAIR.forEach((y,i)=>streaks(k,f,A,B,i?y+.8:8.5,i?STAIR[i-1]-.02:9.8,[h===EAST?0xc06a4a:0xb35a46,h===EAST?0xeca884:0xd98770],5));
  STAIR.forEach((y,i)=>{
    const w=B-A-.08,glass=['bright','stair','bright'];
    f.window({x:m,y,w,h:.77,bars:[.34,.68],glass:i===2?['room','bright','stair']:glass,frame:WHITE,sill:0xc6c4bd,wall:0x9b4a34,thick:.06});
    if((i+n)%3||h===EAST&&i)tilt(f,m-w*.14,m+w*.16,y+.04,y+.73);
  });
  // Two doors with a brick pier between them: planks to the cellar, sheet iron to the stairs.
  const l=A+.17,q=l+.88,r=q+.42,z=Math.min(B-.05,r+1.12);
  f.wall({a:A,b:B,y:-1.2,Y:2.2,skin:cement,holes:[{kind:'open',x:(l+q)/2,y:g,w:q-l,h:1.98-g},{kind:'open',x:(r+z)/2,y:g,w:z-r,h:1.98-g}]});
  f.box(q,r,g,2.02,-.05,.05,brick);
  f.door({x:(l+q)/2,y:g,w:q-l,h:1.98-g,color:0xa98170,frame:0x8a6355,reveal:.08,wall:0x9d978a});
  f.reveal((r+z)/2,g,z-r,1.98-g,0,-.1,0x8a8377);f.panel(r,z,g,1.98,0x43261f,-.1);
  f.panel(r,z,1.86,1.9,0x2c1a15,-.09);f.panel(r+.06,z-.06,g+.02,1.84,0x4a2a22,-.088);
  f.panel(r+.3,r+.44,1.02,1.72,0x20292d,-.08);f.box(z-.2,z-.17,.72,.92,-.09,-.03,0xc4c4be);f.panel(r+.35,r+.63,1.9,1.97,0xc9c6b8,-.075);
  // Concrete cheeks, wider at the foot.
  for(const [a,b] of [[L,A+.1],[B-.02,R]]){
    const y=-1.2,Y=2.02,d=1.12,e=.78,s=skin('plaster',0xaba497);
    f.quad([[a,y,d],[b,y,d],[b,Y,e],[a,Y,e]],s);
    f.quad([[a,y,0],[a,y,d],[a,Y,e],[a,Y,0]],s,.82,'d');f.quad([[b,y,d],[b,y,0],[b,Y,0],[b,Y,e]],s,.82,'d');
  }
  f.canopy({x:(L+R)/2,y:2.02,w:R-L+.42,depth:1.42,t:.17,skin:skin('concrete',0x87928c),top:0x5e6a5c});
  for(let i=0;i<7;i++){const u=L+(R-L)*(i+.5)/7;f.box(u-.24,u+.24,2.25,2.27+k.random()*.07,.05,.5+k.random()*.7,skin('plaster',i%2?0x6f6a50:0x7d745c))}
  for(const u of [L-.1,R+.1])f.box(u-.03,u+.03,f.ground(u,1.3)-.2,2.02,1.27,1.34,0x9a6a52,true);
  f.steps({x:(L+R)/2,w:R-L+.3,y:g-.02,depth:1.5,n:1,skin:skin('concrete',0xa9a297)});
}

function south(k,f,h,at){
  const last=h.bays.length-1,W=h===S_WEST;
  // Piers: painted ones beside the windows of the stair side rooms, bare concrete elsewhere.
  const pier_=(u,paint)=>f.box(at(u)-.2,at(u)+.2,-1.2,9.95,-.08,.24,paint?orange:pier);
  h.bays.forEach((v,n)=>{
    const A=at(v.a),B=at(v.b),before=h.bays[n-1];
    pier_(v.a,v.wall||before?.wall||W&&!n);
    if(v.wall){
      f.wall({a:A,b:B,y:-1.2,Y:TOP,skin:cream,d:.06,holes:v.wall.map((code,i)=>({code,kind:'open',x:(A+B)/2,y:[7.12,4.42,1.72][i],w:1.78,h:1.36}))});
      v.wall.forEach((code,i)=>pane(f,(A+B)/2,[7.12,4.42,1.72][i],1.78,1.36,code,.06));
      return;
    }
    const l=A+.2,r=B-.2,w=r-l,x=(l+r)/2,X=u=>A+u*(B-A)/6.2;
    // Concrete beam over the top loggia, brick base under the lowest.
    f.panel(l,r,8.55,TOP,beam);ragged(k,f,l,r,8.56,skin('plaster',0xa79f8b),true,.16);
    f.panel(l,r,-1.2,.5,skin('redbrick',0xb98c76),-.12);f.box(l,r,.45,.8,-.14,.02,slab,true);
    v.floors.forEach((o,i)=>{
      const y=FLOORS[i],top=[8.55,6.05,3.35][i],back=o.backSheet?skin('sheet',o.backSheet,1.25):skin('plaster',o.back||0xf0d9b6,1.28);
      const holes=o.wins.map(([c,W_,code,door])=>({kind:'open',code,x:X(c),y:y+(door?.08:.93),w:W_,h:door?2.2:1.36}));
      f.loggia({x,y,w,h:top-y,depth:1.25,back:{skin:back,holes},sides:brick,ceiling:0xc9bfac,wall:beam});
      for(const q of holes)pane(f,q.x,q.y,q.w,q.h,q.code,-1.25,false);
      if(o.right)f.wall({a:X(v.split),b:r,y,Y:top,skin:skin('plaster',o.right),d:-1.235,holes});
      if(v.split)f.box(X(v.split)-.12,X(v.split)+.12,y,top,-1.25,-.1,brick);
      if(i<2){f.box(l,r,y-.15,y+.02,-.1,.03,slab,true);ragged(k,f,l,r,y-.15,slab,false,.05,.03)}
      front(k,f,o,{l,r,x,w,y,top,X});
    });
  });
  const e=h.bays[last].b;pier_(e,false);
  for(const u of W?[21.6,40.5,56.5]:[9.05,24.65,36.4,46.1])f.pipe(at(u)+.05,f.ground(at(u))+.05,9.8,0x868d90,.24);
}

/** What stands at the front edge of one loggia. */
function front(k,f,o,{l,r,x,w,y,top,X}){
  const H=.95,D=0;
  if(o.front)f.parapet({x,y,w,h:H,...o.front,rail:o.rail??o.front.rail??0x8c8677});
  if(o.glazed){const [bars,frame,rows=[]]=o.glazed;f.glazing({x,y:y+H+.045,w,h:top-y-H-.045,d:-.03,bars,rows,frame,glass:['bright','stair','voile','bright'],thick:.05})}
  if(o.rails){ // [colour, bars, from, to, height of one]
    const [c,n,a=0,b=9,t=.045]=o.rails,L=Math.max(l,X(a)),R=Math.min(r,X(b));
    for(let i=0;i<n;i++){const Y=y+.14+i*(H-.14)/(n-1||1)-(t>.1?.04:0);f.box(L,R,Y,Y+t,-.06,-.03,t>.1?skin('planks',c):c,true)}
    for(const u of [L+.04,(L+R)/2,R-.04])f.box(u-.02,u+.02,y,y+H,-.085,-.06,0x6d6a5e);
  }
  if(o.pickets){
    const L=Math.max(l,X(o.pickets[0])),R=Math.min(r,X(o.pickets[1])),n=Math.round((R-L)/.2),e=(R-L)/n;
    for(let i=0;i<n;i++){const u=L+(i+.5)*e;f.box(u-.062,u+.062,y+.12,y+H-.1,-.05,-.02,skin('boards',i%5?0x7d4a38:0x693d2e))}
    for(const v of [.16,H-.18])f.box(L,R,y+v,y+v+.07,-.09,-.05,0x6b3a2a,true);f.box(L,R,y+H-.06,y+H,-.1,0,0xb07a46,true);
  }
  for(const [a,b,c,m,t] of o.rug||[])f.box(X(a),X(b),y+m,y+t,-.03,.02,skin('peeling',c),true);
  if(o.crate)for(let i=0;i<4;i++)f.box(X(o.crate[0])-o.crate[1]/2,X(o.crate[0])+o.crate[1]/2,y+.3+i*.14,y+.41+i*.14,-.01,.03,0xb9713c);
  for(const [u,s,c,v=0] of o.laundry||[])f.panel(X(u)-s/2,X(u)+s/2,y+1.02+v,y+1.55+v,skin('plaster',c),v?.03:-.12);
  for(const [u,s] of o.flowers||[])f.flowers(X(u),y+H+.24,s,-.12);
  if(o.boxes)for(let i=0;i<5;i++)f.flowers(l+.5+i*(w-1)/4,y+H+.12,.6,.02,i%2?[0xd8c040,0xe6d25a]:[0xc03a48,0xd8c040]);
  if(o.basket)f.flowers(X(o.basket),y+1.55,.55,-.35,[0xb9302f,0xc24a3c]);
  if(o.chair)for(let i=0;i<3;i++)f.box(X(o.chair)-.2,X(o.chair)+.2,y+1+i*.13,y+1.05+i*.13,-.3,-.27,0x9a6238,true);
  if(o.grille){ // iron bars in a diamond pattern
    const n=8,e=w/n;for(let i=0;i<n;i++)for(const s of [1,-1]){const a=l+i*e+(s<0?e:0),b=a+s*e;f.quad([[a-.012,y+H+.1,D-.05],[a+.012,y+H+.1,D-.05],[b+.012,top,D-.05],[b-.012,top,D-.05]],0x7d2f2a)}
  }
  if(o.dish)dish(f,X(o.dish[0]),y+o.dish[1],o.dish[2],o.dish[3]);
}
/** A big dish on the edge of a pier; `c` for one that isn't white. */
function dish(f,x,y,R,c){
  if(!c)return f.dish(x,y,.2,R);
  f.box(x-.02,x+.02,y-.03,y+.03,-.1,.3,0x777b7c,true);
  const p=i=>[x+R*Math.cos(i*Math.PI/5),y+R*Math.sin(i*Math.PI/5),.42-.12*Math.sin(i*Math.PI/5)];
  for(let i=0;i<10;i+=2)f.quad([[x,y,.3],p(i),p(i+1),p(i+2)],c);
}

/** Floodlight on an arm at the corner of the roof. */
function flood(f,x){
  f.quad([[x-.025,9.3,.05],[x+.025,9.3,.05],[x+.025,10.15,.8],[x-.025,10.15,.8]],0x7d8283);
  f.quad([[x-.13,10.05,.95],[x+.13,10.05,.95],[x+.13,10.32,.7],[x-.13,10.32,.7]],0x6a6f70);
}

function build(k){
  const n5=k.edge(5),s3=k.edge(3),n7=k.edge(7),s1=k.edge(1);
  // The eastern half: its street wall stands half a metre behind the line on the map.
  const NE=k.wall(n5.world(.5,-.5),n5.world(50.16,-.5)),SE=k.wall(s3.world(-.62,0),s3.world(48,0));
  const NW=k.wall(n7.world(-1.3,.15),n7.world(54.6,.15)),SW=k.wall(s1.world(.45,0),s1.world(57,0));
  const scale=(h,a,b)=>u=>a+(u-h.from)*(b-a)/(h.to-h.from);
  const ne=scale(EAST,0,NE.L),nw=scale(WEST,.49,NW.L),se=scale(S_EAST,0,SE.L),sw=scale(S_WEST,0,SW.L);
  north(k,NE,EAST,ne);north(k,NW,WEST,nw);south(k,SE,S_EAST,se);south(k,SW,S_WEST,sw);

  // What people keep under their windows.
  for(const [u,cols] of [[35.2,[0xc2302c,0xd8453a]],[35.75,[0xc2302c,0xd8453a]]])NE.flowers(ne(u),1.32,.36,.03,cols);
  NW.flowers(nw(30.75),1.5,.62,.05,[0xd8457a,0xe06a92,0xe8e4d8]);NW.flowers(nw(31.7),1.5,.5,.05,[0xd8c040,0xb8b4c8]);
  NE.box(ne(46.72),ne(46.72)+.42,4.38,4.5,.02,.3,0xb5aa92,true);
  // North wall, west end: bare brick with a concrete corner.
  const b0=nw(48.9);NW.panel(b0,NW.L,-1.2,TOP,paleBrick);NW.panel(b0,NW.L,-1.2,-.02,cement,.03);
  NW.box(NW.L-.3,NW.L,-1.2,9.95,-.02,.06,pier);NW.panel(NW.L-.42,NW.L-.3,3.4,4.9,skin('peeling',0xb9b4a8),.012);
  NW.pipe(NW.L-.38,NW.ground(NW.L)+.05,9.8,0x9aa0a2);NW.number(NW.L-1,2.3,'5B',.36);flood(NW,NW.L-.05);

  // East gable: insulated and clad, with a flue wall that runs through it.
  const EG=k.wall(s3.world(48,0),n5.world(.5,-.5)),gl=EG.L,clad=skin('plaster',0xefe9d5),cut=gl-1.2;
  EG.panel(0,gl,.12,TOP,clad,.1);EG.panel(0,gl,-1.2,.12,cement,.02);EG.quad([[0,.12,.02],[gl,.12,.02],[gl,.12,.1],[0,.12,.1]],0x8c877a);
  for(const u of [.95,cut-2.5,cut+.1])EG.panel(u,u+.025,.12,TOP,skin('plain',0xb5af9c),.108);
  EG.box(cut-2.35,cut,.12,12.7,-.1,.2,clad);
  EG.number(gl-.55,2.2,'5B',.34,.1);EG.box(gl-.5,gl-.32,4.15,4.35,.1,.4,0xe8e8e4,true);
  NE.box(-.1,.52,.12,9.97,-.02,.1,clad);NE.box(-.1,.52,-1.2,.12,-.02,.04,cement);flood(NE,.08);
  NE.number(.24,2.1,'5B',.32,.1);NE.number(1.05,4.55,'5B',.2);SE.box(SE.L-.12,SE.L+.1,-1.2,9.95,-.02,.2,clad);

  // The walls of the step between the halves.
  const step=k.wall(n5.world(50.16,-.5),n5.world(50.16,-5)),fold=k.wall(s1.world(57,0),s1.world(57,-4.5));
  step.panel(0,step.L,.05,TOP,orange,.05);step.panel(0,step.L,-1.2,.05,cement,.03);
  for(const [u,y,w] of [[.4,6.6,1.2],[.7,4.9,1.6],[.3,3.4,.9],[1.1,7.6,1.3]])step.panel(u,u+w,y,y+.02,0x8a6a44,.062);
  NE.box(NE.L-.4,NE.L+.05,.05,9.95,-.02,.09,orange);NE.panel(NE.L-.5,NE.L-.4,.05,9.95,brick,.02);flood(NE,NE.L-.1);
  fold.panel(0,fold.L,-1.2,TOP,skin('plaster',0xbdbdb7));streaks(k,fold,0,3,1,9.8,[0x9d9e9b,0x8d8f8d,0xaaaaa5],14);

  // South wall, west end: set back, with a blind painted part.
  const c=sw(11.25),Bk=k.wall(s1.world(.45,-STEP),s1.world(.45+c,-STEP)),back=k.wall(s1.world(.45+c,-STEP),s1.world(.45+c,0));
  const blind=sw(5.85),wins=[[7.15,1.24,['50 roller','50 room tilt','50 voile']],[10.1,1.84,['33,66 roller','45 voile','50 voile']]].flatMap(([u,w,l])=>l.map((code,i)=>({code,kind:'open',x:sw(u),y:[7.12,4.42,1.72][i],w,h:1.36})));
  Bk.box(0,blind,-.05,9.92,-.02,.12,skin('plaster',0xdcb68a));Bk.panel(0,blind,-1.2,-.05,cement,.03);Bk.panel(blind*.52,blind*.52+.03,-.05,9.9,0xeccb9c,.128);
  Bk.wall({a:blind,b:c,y:-1.2,Y:TOP,skin:cream,holes:wins});for(const q of wins)pane(Bk,q.x,q.y,q.w,q.h,q.code);
  Bk.pipe(.12,Bk.ground(0)+.05,9.8,0x9aa3a8,.12);back.panel(0,back.L,-1.2,TOP,orange);
  SW.box(c,sw(12.05),-1.2,9.95,-.06,.1,orange);
  SW.wall({a:sw(12.05),b:sw(15.3),y:-1.2,Y:TOP,skin:cream,holes:['33,66 blind','40 drapes','33,66 room'].map((code,i)=>({code,kind:'open',x:sw(13.3),y:[7.12,4.42,1.72][i],w:1.86,h:1.36}))});
  ['33,66 blind','40 drapes','33,66 room'].forEach((code,i)=>pane(SW,sw(13.3),[7.12,4.42,1.72][i],1.86,1.36,code));

  westGable(k,NW,Bk);
  roofs(k,{NE,SE,NW,SW,Bk,c,ne,nw,sw});
  // Creeper on the piers and the low fronts.
  const ivy=(f,x,y,w,h,n)=>creeper(k,f,x,y,w,h,n);
  ivy(SW,sw(15.2),0,.7,7,60);ivy(SW,sw(11.9),0,.3,3.6,22);ivy(SW,sw(35.1),0,1.7,6,90);
  ivy(SE,se(27.6),0,5.6,1.8,110);ivy(SE,se(32.4),-.1,3.4,1.7,60);ivy(SE,se(37.4),-.2,2.8,1.4,45);ivy(SE,se(40.1),0,.5,2.7,22);ivy(SE,se(21.3),0,.5,1.7,12);
}

/** West gable: a brick flank, red piers and a stack of loggias under a gable of brown boards. */
function westGable(k,NW,Bk){
  const f=k.wall(NW.world(NW.L),Bk.world(0,.1)),L=f.L,red=skin('plaster',0x9f3f33),R=-.4,p=3.35,grey=skin('plaster',0xcfcabc),l=6.9,r=L-.5;
  const holes=FLOORS.map((y,i)=>({kind:'open',x:(l+r)/2,y,w:r-l,h:2.5}));
  const small=[7.12,4.42,1.72].map((y,i)=>({kind:'open',x:2,y,w:1.3,h:1.36,code:['50 voile','50 blind','50 voile'][i]}));
  f.wall({y:-1.2,Y:TOP,skin:grey,d:R,holes:[...holes,...small]});
  for(const q of small)pane(f,q.x,q.y,q.w,q.h,q.code,R,0x3c3b38);
  FLOORS.forEach((y,i)=>{
    f.loggia({x:(l+r)/2,y,w:r-l,h:2.5,depth:1.1,d:R,sides:grey,back:{skin:cream,holes:[{x:l+1.2,y:y+.93,w:1.6,h:1.36,sill:false}]},
      front:{skin:skin('boards',0xbdb9ae),h:.95,rail:0x33302c},glazed:i?undefined:{bars:4,frame:WHITE,glass:['bright','voile','dark','bright'],h:1.55}});
    f.box(l,r,y-.18,y,R,R+.05,slab,true);
  });
  f.box(0,.42,-1.2,9.6,R,0,pier);f.box(p,p+.5,-1.2,9.6,R,0,red);f.box(L-.5,L,-1.2,9.6,R,0,red);
  f.box(0,L,9.55,TOP+.02,R,0,skin('boards',0x8a6848),true);
}

function roofs(k,{NE,SE,NW,SW,Bk,c,ne,nw,sw}){
  const wood=skin('boards',0xd2ab7e),clad=skin('plaster',0xefe9d5),flue=skin('plaster',0xe9eae6);
  const look={t:.08,over:.45,skin:slate,edge:0x747672,soffit:skin('planks',0xb08c66),eave:TOP};
  k.gable([NE.world(0),NE.world(NE.L),SE.world(0),SE.world(SE.L)],{...look,over:.62,ridge:RIDGE,end:.25,gables:clad});
  // The west end is narrower, so its ridge lies lower.
  const w0=nw(realPlace(NW,SW.world(c)));
  k.gable([NW.world(0),NW.world(w0),SW.world(c),SW.world(SW.L)],{...look,ridge:RIDGE,end:.2,gables:skin('plaster',0xb9b9b3)});
  k.gable([NW.world(w0),NW.world(NW.L),Bk.world(0),Bk.world(c)],{...look,ridge:RIDGE-.19,end:.18,gables:skin('boards',0x9a7450)});
  // Boarded eaves and gutters.
  for(const [f,a,b,col,d,y] of [[NE,-.2,NE.L+.2,0x5b5f60,.6,9.66],[NW,.9,NW.L+.15,0x5b5f60,.42,9.84],[SE,.6,SE.L+.2,0x5a6470,.6,9.75],[SW,c,SW.L+.1,0x5a6470,.42,9.8],[Bk,-.15,c,0x5a6470,.42,9.8]]){
    f.box(a,b,y,y+.07,-.05,d,wood,true);f.box(a,b,9.86,9.94,d+.02,d+.1,col,true);
  }
  // Flue walls across the northern slope: one over every bearing wall.
  const across=k.along(NE.world(0,0),NE.world(0,-1));
  const stacks=(f,list,at)=>list.forEach((u,i)=>{const x=at(u),y=10.2;
    k.stack({at:f.world(x,-2.3),dir:across,l:2.1,w:.48,y,Y:12.95,skin:flue,cap:0xa5a69e});
    f.quad([[x-.245,12.55,-1.245],[x+.245,12.55,-1.245],[x+.245,12.95,-1.245],[x-.245,12.95,-1.245]],skin('worn',0xc4c7c0));
  });
  stacks(NE,EAST.stacks.slice(1),ne);stacks(NW,WEST.stacks,nw);
  // Flue of the east gable, level with its cladding.
  k.stack({at:NE.world(.35,-2.38),dir:across,l:2.35,w:.8,y:10,Y:12.7,skin:clad,cap:0x9a9c98});
  // Pots near the ridge and aerials.
  for(const [f,u,d] of [[NW,nw(29.6),-5.2],[SW,sw(55),-5]])k.stack({at:f.world(u,d),l:.8,w:.5,y:11.2,Y:12.75,skin:flue,cap:0x7e7f78});
  for(const [f,u,d,h] of [[SW,sw(24.4),-5,1.9],[SW,sw(30.6),-5.6,2],[SW,sw(46.6),-4.6,3.6],[SW,sw(55.2),-5.6,3.4],[NW,nw(1.2),-5,1.6],[NE,ne(41.5),-5.8,1.5]])k.aerial(f.world(u,d),11.6,h,.5);
}
/** How far along wall f the point q lies, as a real-house coordinate of the west half. */
function realPlace(f,q){
  const [a,b]=f.world(0),[c,d]=f.world(1),u=(q[0]-a)*(c-a)+(q[1]-b)*(d-b);
  return WEST.from+(u-.49)*(WEST.to-WEST.from)/(f.L-.49);
}

/** Per house: its id in town.buildings, the doors as [x,z,out x,out z] and what builds it. */
export const houses=[{id:627441577,doors:[[-314.64,-821.03,0.02,-1],[-331.13,-821.41,0.02,-1],[-347.55,-821.79,0.02,-1],[-363.63,-819.49,0.02,-1],[-382.7,-819.93,0.02,-1],[-398.76,-820.3,0.02,-1]],build}];
