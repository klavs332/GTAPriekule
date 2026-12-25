// Liepājas iela 7: three storeys, four stairs. Peach plaster with orange pilasters towards the yard (west),
// bare concrete, red brick and loggias towards the street side (east).
import {skin} from './block-kit.js';
import {festive} from './season.js';

// The map outline is about a metre too wide for the real house, so both long walls stand a little inside it.
const INW=.6,INE=.6,INEND=.08;
const ROOF=10.75,PIL=10.95,BASE=.45,FOOT=-1.2;
const STAIRS=[8.35,24.6,40.85,57.1]; // middles of the stair bays, the same from either end
const LINES=[16.475,32.725,48.975]; // pilasters between the sections

const peach=0xd0b8a7,orange=0xb4745a;
const wallClean=skin('plaster',peach),wallMid=skin('plaster',0xcab29f),wallDirty=skin('plaster',0xc4ac97),wallTop=skin('plaster',0xbea58d);
const paint=skin('plaster',orange),paintLow=skin('plaster',0xb97a60);
const brick=skin('redbrick',0xc56a4c),grey=skin('plaster',0xe2e1db),concrete=skin('plaster',0xb3ada0),dark=skin('concrete',0x9a9588);
const OLD=0xd2cbbb,WHITE=0xf1f1ee,ZINC=0x8b9699,IRON=0x54443a;

// Yard windows, north to south: per stair the columns large, small, small, large, each from the ground floor up.
// [upright bars, glass, old wooden frame]
const o=1;
const YARD=[
  [[[[.36],['dark','blind']],[[.28,.66],'dark',o],[[.28,.66],'drapes',o]],
   [[[.66],['dark','bright']],[[.5],'plants',o],[[.5],'voile',o]],
   [[[.5],'dark',o],[[.28],'plants'],[[.55],'bright']],
   [[[.24,.62],'dark',o],[[.47],'roller'],[[.3,.68],['roller','roller','bright']]]],
  [[[[.22,.6],'lace',o],[[.3],['bright','drapes']],[[.4],'bright']],
   [[[.52],'voile',o],[[.5],'dark'],[[.48],'blind']],
   [[[.52],'plants'],[[.5],'voile',o],[[.52],['voile','dark']]],
   [[[.25],['dark','lace']],[[.33],'bright'],[[.27,.62],'voile']]],
  [[[[.25],['drapes','lace']],[[.33,.68],'dark'],[[.3],['bright','voile']]],
   [[[.5],['bright','dark']],[[.47],'voile'],[[.48],'bright']],
   [[[.5],['voile','dark']],[[.47],'lace'],[[.45],'bright']],
   [[[.33],'plants'],[[.33],'lace'],[[.33],'bright']]],
  [[[[.3,.66],'plants'],[[.32,.66],'drapes'],[[.32],'plants']],
   [[[.5],'voile',o],[[.47],'plants'],[[.5],'bright']],
   [[[.55],['voile','drapes']],[[.5],'lace'],[[.5],'bright']],
   [[[.3],'drapes'],[[.3],['voile','drapes']],[[.28],'bright']]]
];
const COLUMNS=[-6.1,-3.42,3.42,6.1],HEADS=[3.24,6.02,8.8];

// Windows between the loggias, south to north, from the ground floor up.
const STREET=[
  [[[.5],'dark'],[[.5],'dark'],[[.62],'bright']],
  [[[.24,.6],'plants'],[[.24],'lace'],[[.2,.6],'voile',o]],
  [[[.34,.66],'lace'],[[.24],'plants'],[[.22,.6],'lace']],
  [[[.3,.66],'dark'],[[.2,.6],'dark',o],[[.25,.62],'voile',o]]
];

// Loggias, south to north: [ground floor, first, second]. `up` and `low` are the two rows of four panels in the
// parapet (0: the panel is gone), `iron` its frame, `glazed` the panes above it, `wood` the old brown windows.
const g1=0xb0b3a5,g2=0xa0a395,g3=0xc3c6ba,d1=0x8b8d7f,d2=0x7d7f71,d3=0x9b9d90;
const DULL={up:[g2,g1,g2,g1],low:[d1,d2,d1,d2]},PALE={up:[g3,g3,g1,g3],low:[d3,g2,d3,d1]};
const LOGGIAS=[
  [{up:[g2,g1,g1,g2],low:[d1,0xa29e90,d2,d2]},{up:[g3,g1,g3,g1],low:[0xa19c8d,d1,d3,d1]},{up:[0x7f9148,0xb0ad8c,0xb0ad8c,0xb0ad8c],low:[d3,d1,d3,d1],iron:0x6c7a50}],
  [{...PALE,pots:[[1.7,'red'],[4.6,'mix']]},{...PALE,pots:[[5.2,'white']]},{...PALE,pots:[[3.2,'plum'],[4.4,'red'],[5.1,'plum']]}],
  [{maroon:1,glazed:{bars:6,frame:0x4a2422,glass:'lace',thick:.09}},{up:[0x5c4a3b,0x64503e,0x5c4a3b,0x64503e],low:[0x43403a,0x48443d,0x43403a,0x48443d],glazed:{bars:6,glass:['roller','bright','dark','bright','room','bright']},box:3.4},{...DULL,pots:[[.75,'pink'],[2.2,'red'],[3.5,'white'],[5.1,'pink',1.7]]}],
  [{up:[0x6f6552,0x6b614f,0xa59687,0x6a604e],low:[0x5a5243,0x575041,0x5a5243,0x5a5243],glazed:{bars:8,rows:[.5],frame:0xded8c8,glass:['voile','bright','room','bright','dark','plants','dark','drapes']}},{up:[g3,g1,g3,g3],low:[g2,0,g2,0],bent:1},{...DULL,wood:1}],
  [{up:[d3,d2,d1,0xa7a797],low:[d2,d1,d2,d1]},{up:[0x5f7f6c,g1,g3,g2],low:[d1,d2,d1,d2],shelf:3.2,pots:[[.35,'white'],[5.2,'pink']],vine:1.2},{up:[0x9fa49d,0xaaaea6,0x9fa49d,0xaaaea6],low:[0xa3a398,0x8f9086,0xb1b0a4,0xa3a398],pots:[[.35,'pink'],[5.2,'mix']],chair:3.1}],
  [{up:[d3,0x7f8378,d3,0x73776b],low:[0x47503f,0x4b5443,0x47503f,0x4b5443],wood:1,wide:1},{up:[0x9aa3ab,0xa2abb3,0x9aa3ab,0x9fa8b0],low:[0x8f98a0,0x99a2aa,0x959ea6,0x99a2aa],iron:0x8b949b,tight:1,glazed:{bars:6,glass:['dark','bright','bright','dark','bright','room']}},{up:[0xaaa9a3,0xb2b0a8,0xaaa9a3,0xb2b0a8],low:[0xa3a19b,0xaba8a0,0xa3a19b,0xaba8a0],iron:0xd8d2ba,planter:1.8}],
  [{up:[g2,g3,g1,d3],low:[d2,d1,d2,d1],pots:[[.9,'red'],[1.4,'yellow'],[4.1,'pink'],[5.2,'plum']],hang:2.8},{up:[d3,g2,d3,d3],low:[d1,d2,d1,d2],pots:[[1.6,'pink']],planter:4.9},{...PALE,pots:[[.8,'red'],[1.6,'red']]}],
  [{...DULL,wood:1,wall:0xc9a878},{up:[g2,g1,g2,g2],low:[d1,d1,d2,d1],wood:1},{up:[0x4b534c,0x59625a,0x4b534c,0x59625a],low:[0x454d46,0x4d554e,0x454d46,0x4d554e],tight:1,glazed:{bars:11,rows:[.74],frame:0xdedacd,glass:['bright','voile','bright','dark','bright','bright','dark','voile','dark','bright','dark']}}]
];
const FLOORS=[.8,3.6,6.4];
const PETALS={red:[0xc2332f,0xd8483c],pink:[0xd65f9b,0xe59ac0],white:[0xeceae4,0xe4d7e0],plum:[0x7c2440,0xa63050],yellow:[0xe3c53d,0xd9a52e],mix:[0xc2332f,0xe59ac0,0xeceae4]};

/** A round bunch of leaves and petals, e.g. a hanging basket: small tilted diamonds. */
function bunch(k,f,u,y,d,kind,size=1,n=15){
  const r=k.random,cols=PETALS[kind];
  for(let i=0;i<n;i++){
    const a=r()*6.3,q=Math.sqrt(r())*.27*size,e=(.055+r()*.045)*size*Math.sqrt(18/n),U=u+Math.cos(a)*q,Y=y+Math.sin(a)*q*.95-(i%5?0:.1*size),D=d+(.27*size-q)*(r()-.3),t=(r()-.5)*e*2;
    const shade=.8+r()*.25;
    if(!festive)f.quad([[U,Y-e,D-t],[U+e,Y,D+t],[U,Y+e,D+t],[U-e,Y,D-t]],i%5<2?(i%2?0x557340:0x46602f):cols[i%cols.length],shade);
  }
}
/** Runs of rain from y downwards between a and b. */
function runs(k,f,a,b,y,long,n,d,cols){
  const r=k.random;
  for(let i=0;i<n;i++){ // each one narrows to a point
    const w=.03+r()*.08,u=a+.02+r()*(b-a-w-.04),D=d+.011+i*.0004;
    f.quad([[u+w*(.3+r()*.4),y-long*(.3+r()*.7),D],[u+w,y,D],[u,y,D]],skin('plaster',cols[i%cols.length]));
  }
}
/** Thin television aerial on a pole. */
function mast(f,u,d,h,[...bars]){
  const y=ROOF-.15,Y=ROOF+h;f.box(u-.016,u+.016,y,Y,d,d+.032,0x5c6162);
  for(const [e,l,up] of bars)if(up)f.box(u-.008,u+.008,Y-e-l/2,Y-e+l/2,d+.03,d+.045,0x6a6e6f);else f.box(u-l/2,u+l/2,Y-e,Y-e+.016,d+.03,d+.045,0x6a6e6f);
}
/** Concrete strip along the foot of a wall, following the ground. */
function apron(f,a,b,w){
  const n=Math.ceil((b-a)/3.5),g=(u,d)=>f.ground(u,d)+.05;
  for(let i=0;i<n;i++){
    const l=a+(b-a)*i/n,q=a+(b-a)*(i+1)/n-.02,s=skin('concrete',i%2?0xa9a598:0xa09c8f);
    f.quad([[l,g(l,w),w],[q,g(q,w),w],[q,g(q,0),-.1],[l,g(l,0),-.1]],s,1,'flat');
    f.quad([[l,g(l,w)-.3,w],[q,g(q,w)-.3,w],[q,g(q,w),w],[l,g(l,w),w]],s,.8);
  }
}
/** Bar in the plane across the wall, from [y,d] to [Y,D]. */
function strut(f,u,w,[y,d],[Y,D],t,col){
  const L=Math.hypot(Y-y,D-d),a=(D-d)/L*t/2,b=(Y-y)/L*t/2,l=u-w/2,q=u+w/2;
  const A=[y-a,d+b],B=[Y-a,D+b],C=[Y+a,D-b],E=[y+a,d-b],at=(v,p)=>[v,p[0],p[1]];
  for(const [m,n,dim] of [[A,B,1],[B,C,1],[C,E,.8],[E,A,.7]])f.quad([at(l,m),at(q,m),at(q,n),at(l,n)],col,dim);
  f.quad([at(l,E),at(l,A),at(l,B),at(l,C)],col,.8);f.quad([at(q,A),at(q,E),at(q,C),at(q,B)],col,.8);
}
/** LED lamp on a bent arm at the top of a pilaster. */
function lamp(f,u,d){
  strut(f,u,.05,[10.15,d+.05],[11.15,d+.05],.05,0x8d9393);
  strut(f,u,.05,[11.13,d+.05],[11.6,d+.3],.05,0x8d9393);
  strut(f,u,.26,[11.52,d+.26],[11.98,d+.52],.07,0x565c5e);
}

function yard(k){
  const f=k.edge(0,-INW),L=f.L-INEND;
  // The rain has left darker stripes beside the columns of windows and under the roof.
  STAIRS.forEach((c,i)=>{
    const from=i?LINES[i-1]:INEND,to=i<3?LINES[i]:L;
    const cuts=[[from,c-1.44],[c+1.44,to]];
    cuts.forEach(([a,b],side)=>{
      const cols=[0,1].map(j=>j+side*2),spans=cols.map(j=>[c+COLUMNS[j]-.86,c+COLUMNS[j]+.86]);
      const strips=[[a,spans[0][0],0],[...spans[0],cols[0]+1],[spans[0][1],spans[1][0],0],[...spans[1],cols[1]+1],[spans[1][1],b,0]];
      for(const [l,r,col] of strips){
        const holes=[];
        if(col)YARD[i][col-1].forEach(([bars,glass,old],n)=>{
          const large=col===1||col===4,h=large?1.42:.84;
          holes.push({x:(l+r)/2,y:HEADS[n]-h,w:1.66,h,bars,glass,frame:old?OLD:WHITE,thick:old?.05:.062,reveal:.17,sill:ZINC});
        });
        if(col)f.wall({a:l,b:r,y:BASE,Y:9.05,skin:wallClean,holes});
        else{f.panel(l,r,BASE,1.5,wallClean);f.panel(l,r,1.5,3.4,wallMid);f.panel(l,r,3.4,9.05,wallDirty)}
        f.panel(l,r,9.05,ROOF,wallTop);
        runs(k,f,l,r,ROOF-.02,1.5,col?9:6,0,[0xb39a83,0xb79f87,0xc7af99]);
        if(col)for(const Y of [6.9,4.1])runs(k,f,l+.1,r-.1,Y+(col===1||col===4?.35:.95)-.05,.9,4,0,[0xcab29f,0xc8b09c]);
      }
      f.panel(a,b,FOOT,BASE,paintLow,-.05);
      for(const u of side?[c+3.05,c+6.5]:[c-6.5,c-2.9]){f.panel(u-.14,u+.14,.09,.35,0x9a6550,-.04);f.panel(u-.09,u+.09,.14,.3,0x3a2f2a,-.03)};
    });
    stairs(k,f,c,i);
    apron(f,from,c-2.1,.75);apron(f,c+2.1,to,.75);
  });
  // Pilasters. The outer ones fill the corners.
  for(const u of LINES)f.box(u-.21,u+.21,FOOT,PIL,-.3,.25,paint);
  f.box(INEND+.015,.47,FOOT,PIL,-.3,.25,paint);f.box(L-.39,L-.015,FOOT,PIL,-.3,.25,paint);
  for(const [a,b] of [[INEND-.02,.5],...LINES.map(u=>[u-.24,u+.24]),[L-.42,L+.02]])f.box(a,b,PIL,PIL+.04,-.35,.28,0x6e7674,true);
  f.box(.4,L-.4,ROOF,ROOF+.05,-.3,.05,0x6e7674,true); // zinc edge
  lamp(f,L-.2,.25);lamp(f,LINES[1],.25);lamp(f,.28,.25);
  f.aircon(45.65,3.33);strut(f,45.35,.03,[3.33,.06],[3.33,.4],.03,0x555a5a);strut(f,45.95,.03,[3.33,.06],[3.33,.4],.03,0x555a5a);
  f.panel(L-.32,L-.07,2.5,2.67,0xbdb08a,.266); // small yellow plate on the corner
  f.panel(57.17,57.23,2.98,3.26,0xe6e2da,.012); // bare plaster over the fourth entrance
  return f;
}

function stairs(k,f,c,i){
  const l=c-1.44,q=c+1.44,rows=[3.62,5.82,8.02];
  const glass=[['plants','stair','plants'],['plants','stair','plants'],'bright','stair'][i];
  const holes=rows.map((y,n)=>({x:c+.02,y,w:2.76,h:.84,bars:[.335,.665],glass:n?(n+i)%2?'bright':'stair':glass,frame:WHITE,thick:.06,reveal:.17,sill:ZINC}));
  f.wall({a:l,b:q,y:2.5,Y:9.05,skin:wallClean,holes});f.panel(l,q,9.05,ROOF,wallTop);
  runs(k,f,l,q,ROOF-.02,1.5,14,0,[0xb39a83,0xb79f87,0xc7af99]);for(const y of [8,5.8])runs(k,f,l,q,y-.03,.9,7,0,[0xcab29f,0xc8b09c]);
  if(i===2){ // the middle sash of the first landing is usually tipped open
    strut(f,c+.02,.8,[5.94,-.13],[6.56,-.02],.05,WHITE);f.quad([[c-.32,6.0,-.088],[c+.36,6.0,-.088],[c+.36,6.5,.001],[c-.32,6.5,.001]],0x46545b);
  }
  for(const s of [-1,1]){
    const u=c+s*1.65;
    f.box(u-.21,u+.21,2.4,PIL,-.3,.25,paint);
    f.box(u-.24,u+.24,PIL,PIL+.04,-.35,.28,0x6e7674,true);
    f.box(u-.25,u+.25,2.6,2.7,0,.32,ZINC); // flashing where the pilaster meets the canopy
    f.box(u-.24,u+.24,FOOT,2.45,0,.42,paintLow); // wider pier beside the doors
  }
  // The yard rises towards the south, the landings with it.
  const Y0=Math.max(-.02,f.ground(c,1.5)+.15),tall=2.32-Y0;
  // Two doors: to the cellar on the left, to the stairs on the right. Raw cement round the pier between them.
  const open=i===2,brown=0x4a2e25,frame=0x3b251e,D=.02,cement=0xa8a698;
  f.wall({a:l,b:q,y:FOOT,Y:2.5,skin:paintLow,d:D,holes:[
    {kind:'door',x:c-.86,y:Y0,w:1.08,h:tall,look:'panel',color:brown,frame,reveal:.14},
    ...(open?[{kind:'open',x:c+.75,y:Y0,w:1.3,h:tall}]:[
      {kind:'door',x:c+.35,y:Y0,w:.5,h:tall,look:'panel',color:brown,frame,reveal:.14},
      {kind:'door',x:c+1.0,y:Y0,w:.8,h:tall,look:'glazed',color:0x5a392e,frame,reveal:.14}])]});
  for(const u of [c-.29,c+.07])f.panel(u-.035,u+.035,Y0,2.4,cement,D+.012);
  f.panel(l,q,2.32,2.4,cement,D+.012);
  if(open){ // this one always stands open: dark hall with flaking walls, a white inner door swung out
    const h={x:c+.75,y:Y0,w:1.3,h:tall};
    f.reveal(h.x,h.y,h.w,h.h,D,-1.1,skin('peeling',0xb08d5f));f.panel(c+.1,c+1.4,Y0,2.32,0x2a2320,-1.1);
    f.door({x:c+.36,y:Y0,w:.48,h:tall-.02,look:'panel',color:brown,frame,reveal:0,d:-.1});
    k.wall(f.world(c+1.37,.3),f.world(c+1.43,1.12)).door({x:.41,y:Y0+.03,w:.82,h:tall-.08,look:'glazed',color:0xe9e9e4,frame:0xe9e9e4,reveal:0});
  }
  // Small plate with the flat numbers, a bracket and a basket of flowers.
  f.panel(c-.24,c+.02,2.2,2.3,0xdad8cc,D+.02);
  strut(f,c-.11,.03,[1.75,D+.03],[1.98,D+.22],.03,0x2e2b29);
  if(open)f.box(c-.2,c-.02,1.2,1.38,D+.1,D+.28,0xa5583a,true);
  else bunch(k,f,c-.11,1.36,D+.2,i===1?'pink':'red',i===1?1.35:1.05,48);
  // Thin canopy with a zinc edge, posts at its outer corners.
  const s=.04*(i%2?1:-1),w=3.86,x=c+s,out=1.22;
  f.box(x-w/2,x+w/2,2.43,2.58,.02,out,skin('concrete',0x9b978c),true);
  f.box(x-w/2-.03,x+w/2+.03,2.45,2.6,out-.02,out+.03,ZINC,true);
  for(const e of [-1,1])f.box(x+e*(w/2+.015)-.02,x+e*(w/2+.015)+.02,2.45,2.6,.1,out,ZINC,true);
  f.panel(x-w/2,x+w/2,2.4,2.44,0x5f5a52,.44);
  f.quad([[x-w/2-.03,2.602,out+.03],[x+w/2+.03,2.602,out+.03],[x+w/2+.03,2.66,.0],[x-w/2-.03,2.66,.0]],ZINC,1,'flat');
  for(const u of [c-1.6,c+1.6])f.box(u-.03,u+.03,f.ground(u,out-.15)-.2,2.42,out-.18,out-.12,0x5b3b32,true);
  f.steps({x:c,w:[4.3,4.3,4.1,3.9][i],y:Y0,depth:1.45,run:.34,n:i<2?2:1});
}

function loggia(k,f,l,r,s,n,data){
  const F=FLOORS[n],top=n===2?9.2:F+2.6,w=r-l,x=(l+r)/2,D=-.12,H=F+2.38,old=data.wood,frame=old?(n===2?0x4a352c:0x7a6a5a):WHITE;
  // Behind it: a large window with the balcony door at its middle side, a narrow door with a window near the stairs.
  const at=(a,b)=>s>0?[r-b,r-a]:[l+a,l+b],holes=[]; // a..b metres from the pilaster between the sections
  const glazed=(a,b,sill,bars,look)=>{const [p,q]=at(a,b);holes.push({x:(p+q)/2,y:F+sill,w:q-p,h:H-F-sill,bars,glass:look,frame,reveal:.07,sill:false,thick:.06})};
  const pick=n===2?['bright','voile','bright']:n?['voile','dark','drapes']:['drapes','dark','drapes'];
  glazed(.25,2.02,.84,data.wide?[.33,.66]:[s>0?.62:.38],data.wide?'drapes':k.pick(pick));
  glazed(2.02,2.8,.04,[],k.pick(['dark','voile','dark']));
  glazed(3.95,4.6,.04,[],k.pick(['dark','bright','voile']));
  glazed(4.6,5.72,.84,data.wide?[.5]:[],k.pick(pick));
  f.loggia({x,y:F,w,h:top-F,depth:1.33,d:D,back:{skin:skin('plaster',data.wall??(n?0xe3dcc6:0xdcd2b8)),holes},sides:brick,ceiling:0xc9c2ae,floor:0x8b867c});
  f.box(l,r,F-.2,F+.02,-1.4,D+.01,dark,true); // edge of the floor slab
  // Parapet: two rows of old panels in an iron frame, with a slit between them.
  const e=w/4,P=-.06,iron=data.iron??IRON;
  if(data.maroon){
    f.box(l+.02,r-.02,F-.05,F+1.17,P-.07,P,skin('boards',0x4a2422),true);
  }else{
    for(let j=0;j<4;j++){
      const a=l+j*e+.02,b=a+e-.04,g=data.tight?.6:.63;
      const up=data.up[j],low=data.low[j];
      if(up)f.panel(a,b,F+g,F+1.17,skin('worn',up),P-.02);
      if(low)f.panel(a,b,F-.02,F+(data.tight?.58:.5),skin('worn',low),P-.02);
      else{f.panel(a,b,F-.02,F+.2,skin('worn',0xb9b5a8),P-.03);f.quad([[a+.1,F+.55,P-.02],[a+.42,F+.55,P-.02],[a+.27,F+.36,P-.02]],0x5f574c)}
    }
    for(let j=0;j<=4;j++){const u=Math.min(r-.045,l+j*e);f.box(u,u+.045,F-.04,F+1.2,P-.04,P,iron)}
    for(const y of [F-.05,F+1.17])f.box(l,r,y,y+.05,P-.045,P+.01,iron,true);
    for(const y of [F+.48,F+.6])f.panel(l,r,y,y+.035,iron,P+.006);
  }
  if(data.glazed){
    f.box(l,r,F+1.17,F+1.25,-.3,P+.03,data.maroon?0x3d1e1c:0xd9d6cc,true);
    f.glazing({x,y:F+1.25,w:w-.02,h:top-F-1.25,d:P-.04,...data.glazed});
  }
  const u=v=>l+v;
  if(data.box)f.box(u(data.box)-.5,u(data.box)+.5,F+.78,F+.92,P,P+.22,skin('planks',0x7a5a41),true);
  if(data.planter!==undefined){f.box(u(data.planter)-.38,u(data.planter)+.38,F+1.05,F+1.2,P,P+.2,0xa3543a,true);for(let j=0;j<4;j++)bunch(k,f,u(data.planter)-.27+j*.18,F+1.3,P+.1,j%2?'red':'mix',.55)}
  if(data.shelf){f.box(u(data.shelf)-.35,u(data.shelf)+.35,F+1.5,F+1.56,-1.44,-1.25,0x2b2826,true);bunch(k,f,u(data.shelf)+.05,F+1.75,-1.33,'red',.8)}
  if(data.vine)f.ivy(u(data.vine)-.3,F+.1,1.5,1.9,P-.35,7);
  if(data.chair)f.panel(u(data.chair)-.4,u(data.chair)+.42,F+.55,F+.95,0xd4726a,P-.2);
  if(data.hang){bunch(k,f,u(data.hang),F+2.1,-.5,'white',1);bunch(k,f,u(data.hang)+.45,F+2.2,-.5,'plum',.8)}
  for(const [v,kind,size=1.1] of data.pots||[])bunch(k,f,u(v),F+1.34+(size>1.2?.18:0),P-.1,kind,size);
}

function street(k){
  const f=k.edge(2,-INE),L=f.L,top=ROOF,zinc=0xb4bab7;
  const copings=[];
  STAIRS.forEach((c,i)=>{
    const from=i?LINES[i-1]+.22:.5,to=i<3?LINES[i]-.22:L-.5;
    for(const u of [c-1.65,c+1.65]){f.box(u-.22,u+.22,FOOT,PIL,-.3,0,brick);copings.push([u-.25,u+.25])}
    // Loggias either side, the first and the last row of the table belong to the ends of the house.
    for(const s of [-1,1]){
      const l=s<0?from:c+1.87,r=s<0?c-1.87:to,row=LOGGIAS[i*2+(s>0?1:0)];
      row.forEach((data,n)=>loggia(k,f,l,r,s,n,data));
      f.panel(l,r,FOOT,.62,concrete,-.24); // cellar wall under the lowest floor
      if((i*2+(s>0))%2===1)f.window({x:(l+r)/2-.4,y:.1,w:1,h:.3,bars:[.5],glass:'dark',d:-.24,reveal:.03,sill:false});
      // Bare concrete band under the roof with the marks of its fixings.
      f.panel(l,r,9.2,top,skin('plaster',(i+s)%2?0xcbcac4:0xd5d4ce),-.09);runs(k,f,l,r,top-.02,1.5,30,-.09,[0x96948c,0xaaa8a1,0x86857d,0xd2d1cb]);f.quad([[l,9.2,-.13],[r,9.2,-.13],[r,9.2,-.09],[l,9.2,-.09]],dark,.6,'flat');
      for(let u=l+.35;u<r-.1;u+=.82){f.panel(u-.02,u+.02,9.74,9.79,0x3f3d39,-.078);if((u*7|0)%3===0)f.panel(u-.05,u+.05,9.42,9.73,0x8b8982,-.079)}
    }
    // The bay of single windows. Darker cement round it where the panels were filled in.
    const a=c-1.43,b=c+1.43,d=-.24;
    f.wall({a,b,y:BASE,Y:9.45,skin:grey,d,holes:STREET[i].map(([bars,glass,old],n)=>({x:c+(i%2?.06:-.02),y:HEADS[n]-1.42,w:2.02,h:1.42,bars,glass,frame:old?0xb9ab98:WHITE,thick:.06,reveal:.1,sill:0xb5b3ac}))});
    f.panel(a,b,FOOT,BASE,concrete,d-.05);
    f.box(a,b,9.45,top,d,-.17,skin('plaster',0xcccbc5),true);runs(k,f,a,b,top-.02,1.25,14,-.17,[0x9c9a93,0xb0aea7,0xe0dfd9]);for(const y of [9.4,7.3,4.5,1.75])runs(k,f,a+.45,b-.45,y,1,8,d,[0xc9c7be,0xcdcbc3,0xc3c1b7]);
    const rim=skin('plaster',0xb3ada0),x=c+(i%2?.06:-.02);
    for(const Y of HEADS){f.panel(a+.01,x-1.04,Y-1.5,Y+.1,rim,d+.012);f.panel(x+1.04,b-.01,Y-1.5,Y+.1,rim,d+.012);if(Y<9)f.panel(x-1.04,x+1.04,Y+.01,Y+.09,rim,d+.012)}
    f.panel(a+.5,b-.6,9.36,9.45,0xa2988a,d+.012);
    if(i)f.panel(i===2?b-1.15:b-.85,b-.02,i===2?10.1:10.15,top-.02,skin('plaster',0xa29d92),-.154); // new patch in the band
  });
  // A patch of fallen plaster at both ends of the first band, damp marks low on the wall.
  const bare=skin('peeling',0xb5a893);
  for(const [a,b,y] of [[.52,1.1,10.05],[1.1,1.75,10.25],[1.75,2.0,10.5],[4.2,4.8,10.4],[4.8,5.6,10.2],[5.6,6.45,9.9]])f.panel(a,b,y,top-.01,bare,-.078);
  f.panel(23.4,24.3,1.0,1.5,skin('peeling',0xb9b4a7),-.228);f.panel(24.9,25.8,.6,1.3,skin('peeling',0xb9b4a7),-.228);
  f.panel(40.9,42.1,.75,1.6,skin('peeling',0xb2aea2),-.228);f.box(40.1,40.55,.3,1.1,-.24,-.1,0x7f8a8b,true);
  // Section pilasters in brick, the two at the ends plastered and painted.
  for(const u of LINES){f.box(u-.22,u+.22,FOOT,PIL,-.3,0,brick);copings.push([u-.25,u+.25])}
  for(const [a,b] of [[0,.5],[L-.5,L]]){f.box(a,b,FOOT,PIL,-.3,0,paint);copings.push([a-.02,b+.03])}
  for(const [a,b] of copings)f.box(a,b,PIL,PIL+.05,-.35,.03,zinc,true);
  f.box(.5,L-.5,top,top+.06,-.4,-.04,zinc,true);
  // Loose aerial leads down two of the pilasters.
  for(const [u,y] of [[LINES[1]-.1,1.2],[LINES[1]+.06,4.6],[LINES[2]-.05,.7]])f.box(u,u+.018,y,10.7,0,.025,0x37393a);
  return f;
}

/** Blank end wall. `south`: seen from outside it starts at the yard, the north one ends there. */
function gable(k,south){
  const f=k.edge(south?1:3,-INEND),L=f.L,m=(a,b)=>south?[a,b]:[L-b,L-a]; // metres from the yard corner of the map outline
  const E=L-INE,yard=INW-.25,soot=south?paint:skin('plaster',0x9c6350),end=south?paint:skin('plaster',0x9a604b);
  const plain=skin('plaster',south?0xcab096:0xcfb79c);
  f.panel(...m(yard,1.4),BASE,ROOF,plain);
  f.panel(...m(3.45,E-1.1),BASE,ROOF,skin('plaster',south?0xcdb298:0xd0b89d));
  f.box(...m(1.4,3.45),BASE,PIL,-.02,.06,soot,true);
  f.box(...m(E-1.1,E),FOOT,PIL,-.02,INEND,end,true);
  f.panel(...m(yard,E-1.05),FOOT,BASE,paintLow,-.05);
  f.quad([[m(yard,E)[0],BASE,-.05],[m(yard,E)[1],BASE,-.05],[m(yard,E)[1],BASE,0],[m(yard,E)[0],BASE,0]],paintLow,.5,'flat');
  // Seams between the storeys show through the plaster.
  for(const y of [3.12,5.9,8.68])f.panel(...m(3.47,E-1.12),y,y+.018,south?0xc6ab91:0xc6ad92,.011);
  f.box(...m(yard,E-1.1),ROOF,ROOF+.05,-.3,.05,south?0xaeb4b2:0x4f5352,true);
  f.box(...m(E-1.12,E+.03),PIL,PIL+.05,-.35,INEND+.03,0xaeb4b2,true);
  const r=k.random;
  runs(k,f,...m(3.5,E-1.15),ROOF-.02,4,26,0,[south?0xc6aa8f:0xc6ad92,south?0xc2a68b:0xbfa68b]);
  if(!south)runs(k,f,...m(1.45,3.4),PIL-.05,8,18,.06,[0x8c5745,0x935d4a]);
  apron(f,...m(yard,E),.8);
  if(south){ // paint has flaked off the chimney band, most of it between the first and the third storey
    for(let i=0;i<64;i++){
      const y=i<14?.5+r()*.7:1.6+r()*6.2,u=1.5+r()*1.75,w=(.04+r()*.2)*(i<14?1.4:1),h=.02+r()*.07;
      f.panel(u,Math.min(3.43,u+w),y,y+h,i%3?0xc9bda6:0xbcae97,.072);
    }
    f.panel(.95,1.0,3.9,4.35,0xd9d2c4,.012);
  }else{ // heads of the insulation anchors: a grid of pale dots
    for(let y=.95,j=0;y<10.4;y+=.74,j++)for(let u=3.8+(j%2)*.3;u<E-1.3;u+=.92)f.panel(L-u-.035,L-u+.035,y,y+.07,0xd6c3a9,.012);
    for(let y=1.1;y<10.6;y+=.95)for(const u of [1.75,2.4,3.05])f.panel(L-u-.035,L-u+.035,y,y+.07,0xac7863,.072);
  }
  f.number(m(.95,.95)[0],2.5,'7',.26);
}

function roof(k,w,e){
  const L=w.L;
  k.slab([w.world(INEND+.02,-.02),w.world(L-INEND-.02,-.02),e.world(INEND+.02,-.12),e.world(L-INEND-.02,-.12)],{y:ROOF-.3,t:.2,skin:skin('felt',0x74787a)});
  const dir=k.along(w.world(0),w.world(0,-1)),red=skin('redbrick',0xb4694c),cap=0x6b675f;
  // Ventilation stacks on the cross walls, with a row of openings under the lid.
  for(const [u,wide] of [[.4,.5],...LINES.map(v=>[v,.6]),[L-.4,.5]]){
    const end=u<1||u>L-1,s=end?skin('redbrick',0xd18a66):red,Y=11.48;
    k.stack({at:w.world(u,-1.82),dir,l:2.04,w:wide,y:ROOF-.15,Y,skin:s,cap});
    for(const side of [-1,1]){
      const g=side>0?k.wall(w.world(u+wide/2,-.8),w.world(u+wide/2,-2.84)):k.wall(w.world(u-wide/2,-2.84),w.world(u-wide/2,-.8));
      for(let i=0;i<4;i++){const v=.32+i*.47;g.panel(v-.12,v+.12,11.24,11.42,0x25211e,.012)}
    }
  }
  // Low vent pipes between the stacks and what stands on the roof for television.
  for(const c of STAIRS)for(const [u,d] of [[c-3.4,-2.6],[c+3.4,-2.6]])k.stack({at:w.world(u,d),l:.2,w:.2,y:ROOF-.12,Y:ROOF+.42,skin:0x8b8f8e,cap:0x5b5f5f});
  const yagi=[[.08,.5],[.2,.7],[.32,.8],[.5,.95]],rods=[[.3,.55,1],[.75,.5,1],[.2,.4],[.6,.4]];
  mast(e,16.75,-.4,2.6,[...yagi,[.9,.6]]);mast(e,31.35,-.4,1.05,[[.03,1.5]]);for(let i=0;i<8;i++)e.box(30.65+i*.19,30.665+i*.19,ROOF+.93,ROOF+1.12,-.37,-.355,0x6a6e6f);
  mast(e,32.4,-.4,1.5,rods);mast(e,49.35,-.4,2.4,[]);mast(e,51,-.4,2.1,rods);
  mast(w,L-2.4,-3.2,1.7,yagi);mast(w,56.6,-2.4,1.5,rods);
}

function build(k){
  const w=yard(k),e=street(k);
  gable(k,true);gable(k,false);
  roof(k,w,e);
}

const DOORS=[[-333.63,-965.97,-1,-.031],[-334.14,-949.72,-1,-.031],[-334.64,-933.48,-1,-.031],[-335.14,-917.24,-1,-.031]];
/** Per house: its id in town.buildings, the doors as [x,z,out x,out z] and what builds it. */
export const houses=[{id:627441584,doors:DOORS,build}];
