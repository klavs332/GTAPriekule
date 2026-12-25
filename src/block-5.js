// Liepājas iela 5: a panel block of 3 storeys and 4 staircases. The street side (north) has white
// bands and window bands clad in dark corrugated sheets, both ends are blank sprayed concrete and
// loggias stand along the garden side. The loggia fronts are only visible from the ends.
import {skin} from './block-kit.js';

const PITCH=15.96; // from one staircase to the next: five bays of 3.19 m
const FLOORS=[1.92,4.62,7.36],BAND=[1.43,1.48,1.48]; // underside and height of the window bands
const SEAM=10.15,TOP=11.6,CAP=11.85,DEEP=-1.2,PLINTH=.7;
const STAIR=[2.67,1.362,5]; // underside, height of one panel, panels
const OUT=1.14,LOGGIA=9.1; // depth and height of the row of loggias

// The street side never sees the sun, so its paint is brighter here than that of the garden side.
const white=skin('plaster',0xf4f9f5),low=skin('plaster',0xe9eeea),plinth=skin('peeling',0xe4ebec),foot=skin('worn',0xada593);
const garden=skin('plaster',0xd6d9d6),gardenLow=skin('plaster',0xcaccc8);
const sheets=skin('corrugated',0x9ca6a5),castings=[0xf6f7f1,0xf3f4ee,0xefefe8,0xdededa].map(v=>skin('plaster',v)),grit=skin('plaster',0xb8bdb3),fin=skin('plaster',0xd0d5cc);
const concrete=skin('concrete',0xbab0a3),mossy=skin('worn',0x77776d),tin=0x737c80,flash=0x5b605f,lap=0x5d666b;
const pipe=0x728b74,boards=skin('planks',0x54483f);

// The street windows from the east, floor by floor from the top: [division, curtains, opened sash, frame].
// The two halves are hardly ever equal and one flat on the first floor still has its old wooden frames.
const OLD=0xcfcbbd;
const windows=[
  [[.5,'voile'],[.5,['dark','voile']],[.5,['blind','voile']],[.45,['bright','voile']],[.37,['dark','voile']],[.37,['dark','lace']],
   [.37,['bright','voile']],[.37,['dark','lace']],[.42,['dark','bright'],0],[.45,'roller',0],[.5,'voile'],[.5,'bright'],
   [.42,['voile','dark'],1],[.42,'lace'],[.47,'voile'],[.42,['dark','bright']]],
  [[.4,'voile',,OLD],[.35,'lace',,OLD],[.5,'lace'],[.5,'voile'],[.42,'voile',0],[.5,'voile'],
   [.5,['dark','plants']],[.5,'lace'],[.42,['blind','bright']],[.5,'dark'],[.5,['blind','plants']],[.5,'blind',0],
   [.42,['bright','voile']],[.37,['voile','bright']],[.42,'voile'],[.42,'voile']],
  [[.5,'plants'],[.5,['dark','plants']],[.42,['dark','drapes']],[.5,'dark'],[.5,['room','lace']],[.5,['dark','lace']],
   [.45,['dark','lace']],[.42,['voile','drapes']],[.5,'dark'],[.4,['dark','lace']],[.5,'room'],[.42,'room'],
   [.5,['lace','dark'],0],[.42,['dark','drapes']],[.4,'dark'],[.4,['dark','plants']]]
];
const tilted=[[2],[0,4],[],[0,3,4]]; // stair windows that stand open, counted from the bottom, per staircase
// Loggias from the west. 'boards' is the front one sees from the car park, the rest follows it.
const FRONTS=['boards','boards','sheet','boards','boards','corrugated','boards','white','boards','boards','sheet','boards'];
const GLAZED={'1,1':4,'4,2':5,'6,0':4,'9,1':5}; // stack,floor: panes

/** A window sash that is tilted in: its edge runs slanting and the gap beside it is dark. */
function tilt(f,x,y,w,h,share,side,d){
  const l=x-w/2,a=side?l+w*share+.05:l+.06,z=side?l+w-.06:l+w*share-.04,Y=y+h-.06,b=y+.06,lean=(z-a)*.2;
  f.quad([[a,b,d],[a+.05,b,d],[a+lean,Y,d],[a,Y,d]],0x39424a);
  f.quad([[a+.01,b,d+.006],[a+.06,b,d+.006],[a+lean+.05,Y,d+.006],[a+lean,Y,d+.006]],0xe9ebea);
  f.panel(a+lean,z,Y-.07,Y-.02,0xe3e6e5,d+.007);
}

/** Old joints between the panels: crumbling grey and brown edges with run-off, drawn as uneven pieces. */
function stains(k,f,{a,z,y,w,up=false,cut=[],brown=.7,step=.26}){
  const r=k.random,tones=[0x86706b,0x948480,0xa79f9b,0x7a6560],put=(p,c,d)=>{
    if(up)f.quad([[p[0][1],p[0][0],d],[p[1][1],p[1][0],d],[p[2][1],p[2][0],d],[p[3][1],p[3][0],d]],c);else f.quad(p.map(q=>[...q,d]),c);
  };
  let u=a,e=w*.5,g=w*.5;
  while(u<z-.01){
    const n=Math.min(z,u+step*(.6+r())),E=w*(.4+r()*.25),G=w*(r()<.2?.9+r()*.5:.4+r()*.35),m=(u+n)/2;
    if(!cut.some(([p,q])=>m>p&&m<q)){
      const c=skin('plaster',r()<brown?k.pick(tones):0xb9bab8);
      if(up)put([[u,y+e],[u,y-g],[n,y-G],[n,y+E]],c,.012);else put([[u,y-g],[n,y-G],[n,y+E],[u,y+e]],c,.012);
    }
    e=E;g=G;u=n;
  }
  // The mortar line in the middle has stayed white here and there.
  for(let i=0,n=(z-a)/1.6|0;i<n;i++){
    const s=a+r()*(z-a-.9),t=s+.3+r()*.6,o=(r()-.5)*.03;
    if(up)f.panel(y-.02+o,y+.02+o,s,t,0xc7cbca,.02);else if(!cut.some(([p,q])=>t>p&&s<q))f.panel(s,t,y-.02+o,y+.02+o,0xc7cbca,.02);
  }
}

/** Ribs of a cast panel from a to z: folds that are lit from one side. */
function ribs(f,a,z,y,Y,d,rough){
  const n=Math.round((z-a)/.115),e=(z-a)/n;
  for(let i=0;i<n;i++){
    const u=a+i*e;
    f.quad([[u,y,d],[u+e*.55,y,d+.05],[u+e*.55,Y,d+.05],[u,Y,d]],rough,.8);
    f.quad([[u+e*.55,y,d+.05],[u+e,y,d],[u+e,Y,d],[u+e*.55,Y,d+.05]],rough,1.03);
  }
}

/** Staircase: five ribbed panels that stand out above the porch. */
function staircase(k,f,c,index){
  const r=k.random,rough=castings[index],[y0,h,n]=STAIR,D=.25,a=c-1.6,z=c+1.6,Y=y0+n*h,rib=D-.045;
  f.quad([[a,y0,0],[a,y0,D],[a,Y,D],[a,Y,0]],rough,.8,'d');f.quad([[z,y0,D],[z,y0,0],[z,Y,0],[z,Y,D]],rough,.8,'d');
  f.quad([[a,Y,D],[z,Y,D],[z,Y,0],[a,Y,0]],mossy,1,'flat');f.quad([[a,y0,0],[z,y0,0],[z,y0,D],[a,y0,D]],mossy,.6,'flat');
  f.panel(a,a+.3,y0,Y,rough,D);f.panel(z-.3,z,y0,Y,rough,D);ribs(f,a+.3,c-.16,y0,Y,rib,rough);
  for(let i=0;i<n;i++){
    const y=y0+i*h,t=y+h,sill=y+.6,open=sill+.5,l=c-.16,q=c+1.24;
    // Smooth edges and lintels round the ribbed fields.
    f.panel(a+.3,l,t-.12,t,rough,D+.006);f.panel(l,z-.3,open,t,rough,D);f.panel(q,z-.3,y,open,rough,D);
    ribs(f,l,q,y+.03,sill,rib,rough);
    f.window({x:(l+q)/2,y:sill,w:q-l,h:.5,d:D,reveal:.1,bars:[.47],thick:.05,glass:'stair',frame:0xeef0ef,sill:0x9da19f,wall:rough});
    if(tilted[index].includes(i))tilt(f,(l+q)/2,sill,q-l,.5,.47,0,D-.09);
    if(i)f.panel(a,z,y-.018,y+.018,0x9ba3a6,D+.012);
    // Paint has come off along the edges, most of it at the very top.
    for(let j=0;j<(i===n-1?9:4+index);j++){
      const left=r()<.5,w=.03+r()*.07,u=left?a+r()*.2:z-.3+r()*.2,v=y+r()*(h-.6);
      f.panel(u,u+w,v,v+.1+r()*.3,skin('plaster',k.pick([0xaaa59c,0xbab5ac,0x98938a])),D+.007);
    }
    f.panel(l-.06,q+.04,open,open+.06+r()*.05,skin('plaster',0xaaa69d),D+.01);
  }
}

/** Porch: rusty canopy on slanting concrete walls, the green cellar door and the brown house door, which stands open. */
function porch(k,f,c){
  const floor=.2,top=2.47,back=-.12,out=.72;
  // Slab with a tin edge. Rust and moss run down from the top.
  f.box(c-1.95,c+1.85,top,top+.17,0,.97,concrete,true);
  f.box(c-1.98,c+1.88,top+.02,top+.2,.94,1,0x737d7e,true);
  f.quad([[c-1.95,top+.18,.95],[c+1.85,top+.18,.95],[c+1.85,top+.18,0],[c-1.95,top+.18,0]],mossy,.8,'flat');
  for(let u=c-1.98,h=.05;u<c+1.87;){ // rust with an uneven lower edge
    const q=Math.min(u+.1+k.random()*.28,c+1.88),H=.03+k.random()*.08;
    f.quad([[u,top+.2-h,1.006],[q,top+.2-H,1.006],[q,top+.2,1.006],[u,top+.2,1.006]],skin('plaster',k.pick([0x85604f,0x77706a,0x6e6a60,0x8d7a6e])));u=q;h=H;
  }
  // Three walls whose front edge leans out towards the ground.
  for(const [a,z] of [[c-1.85,c-1.5],[c-.4,c+.12],[c+1.32,c+1.7]]){
    const g=-.7,D=out,B=out+.24,s=skin('plaster',0xe9e8de);
    f.quad([[a,g,B],[z,g,B],[z,top,D],[a,top,D]],s);
    f.quad([[a,g,back],[a,g,B],[a,top,D],[a,top,back]],s,.86,'d');f.quad([[z,g,B],[z,g,back],[z,top,back],[z,top,D]],s,.86,'d');
  }
  // Cellar door with its small dark window.
  const g=c-.95,s=skin('plaster',0xc4c3ba);
  f.door({x:g,y:floor,w:1.1,h:top-floor,d:0,reveal:-back,color:0x37574d,frame:0x31493f,wall:s});
  f.panel(g-.36,g+.36,top-.62,top-.2,0x1c2f2a,back-.008);
  for(let i=0;i<5;i++){const u=g-.4+k.random()*.75,y=floor+.5+k.random()*1.1;f.panel(u,u+.05+k.random()*.08,y,y+.04,0x8d8a7a,back-.01)}
  // Hall behind the house door: green walls and the first flight of stairs.
  const a=c+.12,z=c+1.32,E=back-1.7,hall=0x33463c;
  f.quad([[a,floor,0],[a,floor,E],[a,top,E],[a,top,0]],hall,.8);f.quad([[z,floor,E],[z,floor,0],[z,top,0],[z,top,E]],hall,.7);
  f.panel(a,z,floor,top,0x161b1a,E);f.quad([[a,top,E],[z,top,E],[z,top,0],[a,top,0]],0x202422,.6,'flat');
  f.quad([[a,floor,0],[z,floor,0],[z,floor,E],[a,floor,E]],0x67625a,.7,'flat');
  for(let i=0;i<6;i++)f.box(a+.2,z-.1,floor+i*.17,floor+(i+1)*.17,E,back-.75-i*.16,0x55534f);
  for(const [u,v] of [[a,a+.07],[z-.07,z]])f.panel(u,v,floor,top,0x4b2521,back+.01);
  f.panel(a+.07,z-.07,top-.08,top,0x4b2521,back+.01);
  const leaf=z-.03; // folded back along the wall on the right
  f.box(leaf-.05,leaf,floor+.02,top-.1,back+.04,back+1.1,0x55332e,true);
  f.quad([[leaf-.056,top-1.05,back+.42],[leaf-.056,top-1.05,back+.56],[leaf-.056,top-.3,back+.56],[leaf-.056,top-.3,back+.42]],0x39474b);
  f.box(leaf-.1,leaf-.05,floor+.95,floor+1.15,back+.94,back+1,0xb9bab6,true);
  f.panel(c-.3,c-.02,top-.17,top-.09,0xe9e9e4,out+.03); // the flats behind this door
  // Landing: its right half is one step lower at the front.
  const step=concrete;
  f.box(c-2,c-.35,-1,floor,0,1.8,step);f.box(c-.35,c+1.85,-1,floor,0,1.4,step);f.box(c-.35,c+1.65,-1,floor-.15,1.4,1.8,step);
}

/** A trough of flowers that hangs under or stands on a sill. */
function trough(k,f,x,y,cols,d){f.flowers(x,y+.03,.6,d-.02,cols)}

/** Broad leaves of a hosta beside a porch. */
function hosta(k,f,x,d){
  const y=f.ground(x,d)-.02;
  for(let i=0;i<22;i++){
    const a=k.random()*6.28,R=.2+k.random()*.36,h=.24+k.random()*.3,c=Math.cos(a),s=Math.sin(a),w=.12+k.random()*.07,o=x+(k.random()-.5)*.5,e=d+(k.random()-.5)*.3;
    f.quad([[o,y+.03,e],[o+c*R*.7-s*w,y+h,e+s*R*.7+c*w],[o+c*R*1.2,y+h*.55,e+s*R*1.2],[o+c*R*.7+s*w,y+h,e+s*R*.7-c*w]],skin('leaves',k.pick([0xffffff,0xe6f0cf,0xc9dcb0])));
  }
}

/** A garden hydrant pipe of old: the green stub that stands in front of every joint. */
function stub(f,u){
  const g=f.ground(u,.2)-.1;f.box(u-.035,u+.035,g,1.4,.05,.12,pipe);f.box(u-.06,u+.06,1.4,1.52,.03,.15,pipe,true);
  f.box(u-.16,u+.07,1.32,1.37,.06,.11,pipe,true);f.box(u-.055,u+.055,g,g+.45,.03,.14,pipe);
}

function street(k,f){
  const L=f.L,M=L/2,stairs=[-1.5,-.5,.5,1.5].map(v=>M+v*PITCH),END=.38,r=k.random;
  // Places of the windows, from the east.
  const at=[];stairs.forEach((c,i)=>{at.push(c-(i?6.6:6.35),c-3.03,c+3.03,c+(i<3?6.6:6.35))});
  const runs=[END,...stairs.flatMap(c=>[c-1.6,c+1.6]),L-END],joints=[1,2,3].map(i=>M+(i-2)*PITCH);
  for(let i=0;i<runs.length;i+=2){
    const a=runs[i],z=runs[i+1];
    f.panel(a,z,DEEP,PLINTH,plinth,.03);f.quad([[a,PLINTH,.03],[z,PLINTH,.03],[z,PLINTH,0],[a,PLINTH,0]],0x6d7376,1,'flat');
    f.panel(a,z,PLINTH-.02,PLINTH+.015,0x62686b,.034);
    f.panel(a,z,PLINTH,FLOORS[0],low);
    FLOORS.forEach((y,n)=>{
      const Y=y+BAND[n],row=windows[2-n],d=-.09;
      const holes=at.map((x,j)=>[x,row[j]]).filter(([x])=>x>a&&x<z).map(([x,[bar,glass,,frame]])=>({x,y:y+.035,w:1.42,h:BAND[n]-.085,bars:[bar],glass,frame:frame??0xf1f3f2,thick:frame?.075:.06,reveal:.004,sill:false}));
      f.wall({a,b:z,y,Y,skin:sheets,d,holes});
      at.forEach((x,j)=>{if(x>a&&x<z&&row[j][2]!==undefined)tilt(f,x,y+.035,1.42,BAND[n]-.085,row[j][0],row[j][2],d-.012)});
      // The sheets overlap half way up.
      let u=a;for(const h of [...holes,{x:z+.71}]){f.panel(u,h.x-.71,y+.72,y+.75,lap,d+.008);u=h.x+.71}
      f.box(a,z,y-.035,y+.012,d-.02,.04,flash,true);f.box(a,z,Y-.02,Y+.035,d-.02,.022,mossy,true);
      f.panel(a,z,Y+.03,n<2?FLOORS[n+1]-.03:TOP,white);
    });
  }
  for(const c of stairs)f.panel(c-1.6,c+1.6,STAIR[0]+STAIR[1]*STAIR[2]-.02,TOP,white);
  // Joints: a dirty line all along, and uprights at the staircases and between them.
  stains(k,f,{a:END,z:L-END,y:SEAM,w:.2});
  for(const c of stairs)for(const u of [c-1.62,c+1.62])stains(k,f,{a:8.95,z:TOP,y:u,w:.12,up:true,brown:.45});
  for(const u of [...joints,stairs[0]-4.1,stairs[3]+4.1])stains(k,f,{a:8.95,z:TOP,y:u,w:.11,up:true,brown:.3});
  for(const u of joints)for(let n=0;n<3;n++)f.panel(u-.01,u+.01,n?FLOORS[n-1]+BAND[n-1]+.05:PLINTH+.02,FLOORS[n]-.035,0xa3a9ab,.006);
  // Coping: weathered slabs with a clamp on every joint.
  f.box(END-.05,L-END+.05,TOP,CAP,-.3,.13,skin('worn',0x9b9b92),true);
  for(let u=END;u<L-END-.2;){const n=Math.min(L-END,u+.5+r()*1.2);f.panel(u,n,TOP-.02-r()*.09,TOP+.03,skin('worn',k.pick([0x6d6a62,0x7e7b72,0x5d5a54])),.02);u=n+r()*.4}
  for(let u=END+1;u<L-1;u+=.7+r()*1.6)f.panel(u,u+.2+r()*.5,TOP+.1+r()*.05,CAP+.004,skin('worn',0x5c5e52),.137);
  for(const c of [...stairs.flatMap(c=>[c-4.7,c-1.6,c+1.6,c+4.7]),...joints])f.box(c-.17,c+.17,CAP-.08,CAP+.1,-.2,.17,skin('worn',0x55544d));

  stairs.forEach((c,i)=>{staircase(k,f,c,i);porch(k,f,c)});
  for(const u of [END+.3,...joints.map(u=>u+.15),L-END-.3])stub(f,u);
  for(const u of [END+1.6,stairs[0]-2.6,...joints.flatMap(u=>[u-2.3,u+2.3]),stairs[3]+2.6,L-END-2.6])f.vent(u,.24,.22,.24,0x262a2b,.03);
  // Cast lines in the lowest panel of the first bay.
  f.panel(END+.05,2.6,1.22,1.245,0x8f9698,.008);f.panel(3.5,stairs[0]-2.05,1.2,1.225,0x8f9698,.008);

  // What the people who live here have added.
  const [T,F]=[FLOORS[2],FLOORS[0]],bright=[0xc6394a,0xe3b93d,0x6d4a9a],pink=[0xc65a9a,0x7a55b5,0xd884b4];
  for(const j of [0,1])trough(k,f,at[j]-(j?0:.35),T+.03,bright,.05);
  trough(k,f,at[6]-.2,F-.05,[0xeceae4,0xc6394a],.04);trough(k,f,at[7]+.1,F-.05,[0xb6c24a,0x5b3a55],.04);
  for(const [j,o] of [[8,-.25],[8,.3],[9,-.3]])trough(k,f,at[j]+o,F+.24,pink,-.07);
  f.vent(joints[1]-.4,FLOORS[0]+BAND[0]+.12,.22,.22,0x3d302b,.01); // air hole of a stove
  for(const j of [10,11])for(const o of [-.35,.35])f.box(at[j]+o-.02,at[j]+o+.02,F-.22,F-.07,0,.1,0x4d4744,true); // empty brackets
  f.box(at[10]+2.2,at[10]+2.4,F-.28,F-.08,0,.03,0x7a4a38);f.panel(at[10]+2.28,at[10]+2.32,F-.7,F-.28,0xa88f78,.008);
  f.box(stairs[2]+1.99,stairs[2]+2.02,F-1.2,4.1,.05,.075,0xb9bcba);f.box(stairs[2]+1.95,stairs[2]+2.06,4.05,4.15,.03,.08,0xd9dad5); // cable
  f.box(joints[0]-.02,joints[0]+.12,8.9,9.05,0,.08,0xbdb08a,true);
  // Street sign and number on the first panel, floodlights under the coping.
  f.panel(.72,1.05,3.72,4.02,0x8fb3b5,.012);f.panel(.62,1.12,3.52,3.68,0xe2e2dc,.014);f.number(1.32,3.5,'5',.2);
  for(const [u,y] of [[M+.1,11.15]]){f.box(u-.03,u+.03,y+.2,CAP+.35,.14,.2,0x4b5152,true);f.box(u-.13,u+.13,y,y+.34,.17,.3,0x3b4244,true);f.box(u-.025,u+.025,y-1.1,y,.02,.06,0x8b8f8e)}
  // Edges of the end walls, seen from the front.
  for(const [a,z] of [[0,END],[L-END,L]])f.box(a,z,DEEP,CAP-.02,-.3,.1,skin('plaster',0xc4c0b2));
  for(const [c,s] of [[stairs[2],-1],[stairs[2],1],[stairs[1],1]])for(const o of [2.45,3.15])hosta(k,f,c+s*o,.75);
}

/** Blank end: sprayed insulation held by plugs, pale joints, a tin edge that sags like the roof behind it. */
function end(k,f,left){
  const L=f.L,sag=u=>.24*Math.sin(Math.PI*Math.min(1,Math.max(0,u/L)))**1.5;
  f.panel(0,L,DEEP,.5,foot,-.05);f.quad([[0,.5,0],[0,.5,-.05],[L,.5,-.05],[L,.5,0]],0x55524a,1,'flat');
  f.panel(0,L,.5,11.3,grit);
  const n=8;
  for(let i=0;i<n;i++){
    const a=i*L/n,z=(i+1)*L/n,A=CAP-.27-sag(a),Z=CAP-.27-sag(z);
    f.quad([[a,11.3,0],[z,11.3,0],[z,Z,0],[a,A,0]],grit);
    f.quad([[a,A-.02,.06],[z,Z-.02,.06],[z,Z+.29,.06],[a,A+.29,.06]],tin);
    f.quad([[a,A-.02,0],[z,Z-.02,0],[z,Z-.02,.06],[a,A-.02,.06]],tin,.5,'flat');
    f.quad([[a,A+.29,.06],[z,Z+.29,.06],[z,Z+.29,-.3],[a,A+.29,-.3]],tin,1.1,'flat');
    f.quad([[z,Z-.1,-.3],[a,A-.1,-.3],[a,A+.29,-.3],[z,Z+.29,-.3]],tin,.7);
  }
  const line=skin('plaster',0xd2d4c9);
  for(const y of [2.72,5,7.22,9.4])f.panel(0,L,y-.014,y+.014,line,.008);
  for(const v of [.34,.68]){const u=(left?1-v:v)*L;f.panel(u-.01,u+.01,.5,11.3,line,.006)}
  // Plugs in staggered rows.
  for(let j=0;j<15;j++)for(let i=0;i<10;i++){
    const u=.45+(i+(j%2)/2)*(L-.6)/10+(k.random()-.5)*.12,y=.85+j*.71+(k.random()-.5)*.08,e=.035;
    f.quad([[u-e,y,.007],[u,y-e,.007],[u+e,y,.007],[u,y+e,.007]],0xcbcec4);
  }
  // Paler run-off below the low point of the roof.
  for(const [u,w,y] of [[.29,.22,6.2],[.52,.5,3.4],[.58,.25,7.5]]){const x=(left?1-u:u)*L;f.quad([[x-w*.2,y,.004],[x+w*.2,y,.004],[x+w/2,11.3,.004],[x-w/2,11.3,.004]],skin('plaster',0xc0c4b9))}
}

/** Garden side: a loggia in every other bay, so that they pair up where two sections meet. */
function loggias(k,f){
  const L=f.L,M=L/2,bay=PITCH/5,edge=.16,r=k.random,railOf={boards,sheet:skin('sheet',0xa9afae),corrugated:skin('corrugated',0x7d868a),white:skin('planks',0xc9c9c0)};
  let stack=0;
  for(let s=0;s<4;s++)for(let b=0;b<5;b++){
    const a=s||b?M+(s-2)*PITCH+b*bay:0,z=s<3||b<4?M+(s-2)*PITCH+(b+1)*bay:L,x=(a+z)/2;
    f.panel(a,z,9.05,TOP,garden);
    if(b%2){ // two bays of plain rooms between the loggias, clad like the street side
      f.panel(a,z,DEEP,PLINTH,plinth,.03);f.panel(a,z,PLINTH-.02,PLINTH+.015,0x62686b,.034);f.quad([[a,PLINTH,.03],[z,PLINTH,.03],[z,PLINTH,0],[a,PLINTH,0]],0x6d7376,1,'flat');
      f.panel(a,z,PLINTH,FLOORS[0],gardenLow);f.vent(x,.24,.22,.24,0x262a2b,.03);
      FLOORS.forEach((y,n)=>{
        const Y=y+BAND[n],bar=k.pick([.5,.5,.42,.58]);
        f.wall({a,b:z,y,Y,skin:sheets,d:-.09,holes:[{x,y:y+.035,w:1.9,h:BAND[n]-.085,bars:r()<.35?[.33,.67]:[bar],reveal:.004,sill:false,thick:.06,frame:r()<.12?OLD:0xf1f3f2}]});
        f.box(a,z,y-.05,y+.015,-.11,.045,flash,true);f.box(a,z,Y-.02,Y+.05,-.11,.03,mossy,true);
        f.panel(a,z,Y+.03,n<2?FLOORS[n+1]-.03:9.05,garden);
      });
      continue;
    }
    const lone=stack===0||stack===11,l=stack===0?.16:a+(b===0?edge/2:0),q=stack===11?L-.16:z-(b===4?edge/2:0),i=stack++;
    // Back of the loggias: a window and a door on each floor.
    const levels=FLOORS.map(y=>y-.95),swap=b===4;
    f.wall({a,b:z,y:DEEP,Y:9.05,skin:skin('plaster',0xb9bab2),holes:levels.flatMap(y=>[
      {x:x+(swap?.45:-.45),y:y+.85,w:1.4,h:1.4,bars:[.5],reveal:.004,sill:false,frame:r()<.15?OLD:0xe9ebea},
      {kind:'door',x:x+(swap?-.75:.75),y:y+.06,w:.78,h:2.19,look:'glazed',color:0xe4e6e4,frame:0xe9ebea,reveal:.004}])});
    // Walls on both sides. The ones at the ends of the house are what one sees from the car park.
    for(const [u,v,own] of [[l,l+edge,b!==0||i===0],[q-edge,q,true]])if(own)f.box(u,v,DEEP,LOGGIA-.22,0,OUT,fin);
    f.panel(l+edge,q-edge,DEEP,.8,plinth,OUT-.06);f.vent(x,.24,.25,.22,0x262a2b,OUT-.06);
    levels.forEach((y,n)=>{
      const s=i===0?'boards':FRONTS[(i*5+n*3)%12],h=1.08,w=q-l-2*edge;
      f.box(l+edge,q-edge,y-.17,y,0,OUT-.04,concrete,true);
      f.box(l+.03,q-.03,y-.1,y+h,OUT+.02,OUT+.09,railOf[s]);f.box(l+.02,q-.02,y+h,y+h+.04,OUT,OUT+.11,0x483e38);
      const panesHere=GLAZED[i+','+n];
      if(panesHere)f.glazing({x,y:y+h,w,h:2.52-h,d:OUT-.02,bars:panesHere,rows:[.68],frame:i%2?0xe8eae8:0xcfcabb,glass:['bright','voile']});
      else if(r()<.4){ // washing lines
        const c=[0xd8d4c8,0x8aa4b8,0xc58a86,0x9db09a];for(let j=0,u=l+.5;j<4;j++){const e=.3+r()*.35;f.panel(u,u+e,y+1.75-r()*.35,y+2.2,k.pick(c),OUT-.35);u+=e+.1}
        f.box(l+edge,q-edge,y+2.2,y+2.215,OUT-.36,OUT-.345,0x9b9d9a);
      }
      if(n===2&&(i%4===0||lone)||n===1&&i%5===2)trough(k,f,x+(i%2?.5:-.6),y+h,[0xc6394a,0xd884b4,0x5f7f3c],OUT+.12);
      if(i%4===3&&n===2)f.dish(l+.5,y+.75,OUT+.09,.3);
    });
    // Tin sheet that shelters the lowest loggia, and the arm of a washing line above it.
    if(i%3===0){f.quad([[l-.02,3.38,OUT+.58],[q,3.38,OUT+.58],[q,3.52,OUT],[l-.02,3.52,OUT]],0x3a4342,1,'flat');f.quad([[l-.02,3.35,OUT],[q,3.35,OUT],[q,3.36,OUT+.58],[l-.02,3.36,OUT+.58]],0x3a4342,.7,'flat')}
    if(lone)f.box(x-1.1,x-1.07,6.1,6.13,OUT,OUT+.45,0x5a5e5e,true);
    // Beam and roof of the stack. The roof goes on over both where two of them meet.
    const A=b===0&&i?a:l,Z=b===4&&i<11?z:q;
    f.box(A,Z,LOGGIA-.22,LOGGIA-.02,0,OUT+.02,skin('worn',0xc9cabd),true);
    const g=skin('sheet',0x5c6761),ra=A-(b||!i?.1:0),rz=Z+(i===11||b!==4?.1:0);
    f.quad([[ra,LOGGIA-.03,OUT+.36],[rz,LOGGIA-.03,OUT+.36],[rz,LOGGIA+.2,0],[ra,LOGGIA+.2,0]],g,1,'flat');
    f.quad([[ra,LOGGIA+.13,0],[rz,LOGGIA+.13,0],[rz,LOGGIA-.1,OUT+.36],[ra,LOGGIA-.1,OUT+.36]],0x3f4542,.7,'flat');
    f.panel(ra,rz,LOGGIA-.1,LOGGIA-.03,0x4a524e,OUT+.36);
    for(const [u,w] of [[ra,1],[rz,0]])f.quad(w?[[u,LOGGIA+.13,0],[u,LOGGIA-.1,OUT+.36],[u,LOGGIA-.03,OUT+.36],[u,LOGGIA+.2,0]]:[[u,LOGGIA-.1,OUT+.36],[u,LOGGIA+.13,0],[u,LOGGIA+.2,0],[u,LOGGIA-.03,OUT+.36]],0x4a524e);
  }
  stains(k,f,{a:.1,z:L-.1,y:SEAM,w:.13,brown:.5,step:.7});
  for(const v of [-1.5,-1,-.5,0,.5,1,1.5])stains(k,f,{a:9.4,z:TOP,y:M+v*PITCH,w:.1,up:true,brown:.3,step:.6});
  f.box(-.02,L+.02,TOP,CAP,-.3,.13,skin('worn',0x9b9b92),true);
}

function build(k){
  const N=k.edge(3),S=k.edge(1),back=-.5-OUT;
  // The outline on the map runs along the edge of the roof: the walls stand half a metre inside it.
  const ne=N.world(.6,-.4),nw=N.world(N.L-.6,-.4),sw=S.world(.6,back),se=S.world(S.L-.6,back);
  const f=k.wall(ne,nw),g=k.wall(sw,se);
  street(k,f);loggias(k,g);
  end(k,k.wall(nw,sw),true);end(k,k.wall(se,ne),false);
  k.wall(nw,sw).number(.36,2.72,'5',.26);
  // Felt roof that falls from both edges to a gutter in the middle.
  const at=(u,t)=>k.lerp(f.world(u),g.world(g.L-u),t),L=f.L,felt=skin('felt',0x7c868c);
  for(const [a,b] of [[0,.5],[1,.5]])k.slab([at(.2,a),at(L-.2,a),at(L-.2,b),at(.2,b)],{y:0,t:.1,rise:[11.62,11.62,11.36,11.36],skin:felt,edge:tin});
  const M=L/2,way=k.along(f.world(0),f.world(L)),brick=skin('silicate',0xb3aea4);
  // Shafts and pipes that show above the coping, and the aerials.
  for(const [u,t,l] of [[M-10,.45,1],[M+6.5,.4,1.1],[M-23,.55,1],[L-1.6,.42,.9]]){
    k.stack({at:at(u,t),dir:way,l:l*.75,w:.55,y:11.2,Y:12.05,skin:brick,cap:0x4d5253});
    k.stack({at:at(u,t),dir:way,l:l+.15,w:.85,y:12.2,Y:12.27,skin:0x3f4445,cap:0x3f4445});
    k.stack({at:at(u,t),dir:way,l:l*.6,w:.3,y:12.05,Y:12.2,skin:0x3f4445});
  }
  k.stack({at:at(M-3,.4),l:.14,w:.14,y:11.2,Y:12.75,skin:0x4d5253});
  k.aerial(at(L-1.6,.36),12,2.6,way+.3);k.aerial(at(10.5,.35),11.4,2.6,way-.5);k.aerial(at(M+17,.3),11.4,3.2,way+.2);
  k.aerial(g.world(4.2,.5),LOGGIA,1.5,way+.4);
  // Floodlight on an arm at the north-west corner.
  f.box(L-.12,L-.08,11.45,11.5,.1,.75,0x6f7475,true);f.box(L-.2,L,11.42,11.52,.65,1.05,0x4b5152,true);
  f.box(.1,.14,11.45,11.5,.1,.45,0x6f7475,true);f.box(.03,.22,11.36,11.56,.4,.6,0x3b4244,true);
}

/** Per house: its id in town.buildings, the doors as [x,z,out x,out z] and what builds it. */
export const houses=[{id:627441579,doors:[[-271.42,-789.12,.027,-1],[-287.37,-789.55,.027,-1],[-303.33,-789.98,.027,-1],[-319.28,-790.41,.027,-1]],build}];
