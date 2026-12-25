// Liepājas iela 1, 3 and 5A: one Soviet series in light silicate brick, three storeys high.
// All three are laid out in halves of two staircases that mirror about their middle, so the
// places of the windows are shared. What differs is measured per house: the stair windows,
// the entrances, every flat's own frames and curtains, dishes, pipes and the ends of the house.
import {skin} from './block-kit.js';

// The brick is a thick one, 10 cm a course. Stretchers and headers alternate, so 22 cm is their mean.
const brick=(tint,dim=1)=>({...skin('silicate',tint,dim),mx:1.76,my:2.4});
const SILL=[1.9,4.71,7.52],TALL=1.28,WIDE=1.98,SMALL=1.38,PLINTH=.5,TOP=10.08,RIDGE=12.05;
const VERGE=.27,INSET=-.15,JOG=.8;

// Metres from the middle of a half (17 m each way): wide and narrow rooms.
const FRONT=[-14.8,-11.5,-5,-1.78,1.78,5,11.5,14.8],BACK=[-14.87,-11.65,-8.7,-5.35,-1.78,1.78,5.35,8.7,11.65,14.87];
const STAIRS=[-8.46,8.46];
const wide=at=>{const v=Math.abs(at);return v>14||v<6&&v!==5};

/**
 * One window in three or four signs: division (3, 2, n: narrow left, N: narrow right), what is behind the
 * glass, the sash that is tilted open (- none) and an old frame (o wood brown, k dark brown, g grey).
 */
const GLASS={d:'dark',v:'voile',c:'drapes',b:'blind',r:'roller',p:'plants',w:'bright',l:'lace',m:'room'};
// Curtains differ from sash to sash and from flat to flat.
const CURTAINS={3:[['drapes','voile','drapes'],['drapes','dark','voile']],2:[['voile','drapes'],['drapes','dark']]};
const FRAMES={o:0x84503a,k:0x3d2d26,g:0xb5b0a3},WHITE=0xeceded;
const DIVIDE={3:[.335,.665],2:[.48],n:[.33],N:[.63]};

function pane(f,x,y,w,h,code,{reveal=.13,frame,lintel}={}){
  const [div,glass,tilt='-',old]=code,bars=DIVIDE[div],D=-reveal,colour=FRAMES[old]??frame??WHITE;
  f.window({x,y,w,h,bars,glass:glass==='c'?CURTAINS[div]?.[Math.abs(Math.round(x+y*2))%2]??'drapes':GLASS[glass],frame:colour,reveal,sill:false,thick:old?.05:.062,wall:f.skin});
  if(tilt!=='-'){ // the tilted sash: its top leans into the room
    const e=[0,...bars,1],i=+tilt,l=x-w/2+w*e[i]+.06,q=x-w/2+w*e[i+1]-.06,Y=y+h-.06,s=i?-1:1;
    f.panel(l,q,Y-.13,Y,0x20282d,D+.004);
    f.panel(l,q,Y-.19,Y-.12,colour,D+.01,.93);
    const a=s>0?l:q;f.quad([[a-.03,y+.06,D+.012],[a+.03,y+.06,D+.012],[a+.03+s*.09,Y-.13,D+.012],[a-.03+s*.09,Y-.13,D+.012]],colour,.93);
  }
  if(lintel)f.panel(x-w/2-.27,x+w/2+.27,y+h,y+h+.17,lintel,.008);
}
/** Sill of bricks on edge with a strip of sheet metal on top. */
function sill(f,x,y,w,metal,under=f.sill){
  f.box(x-w/2-.13,x+w/2+.13,y-.1,y-.015,-.01,.06,under,true);
  f.box(x-w/2-.1,x+w/2+.1,y-.018,y+.008,-.02,.085,metal);
}

/** Rooms on a wall: `at` is where each stands, rows of codes go from the top storey down. */
function rooms(f,at,rows,style,holes){
  at.forEach((x,i)=>rows.forEach((row,j)=>{
    const code=row[i],floor=2-j;if(!code||code==='.')return;
    const big=at.wide[i],w=big?WIDE:SMALL,y=SILL[floor],h=style.tall??TALL;
    holes.push({x,y,w,h,kind:'open'});
    pane(f,x,y,w,h,code,{lintel:floor&&style.bare?undefined:style.lintel});
    sill(f,x,y,w,code[3]?0x77736a:floor?0x6b6860:0xa9afb1);
  }));
}
/** The shell of one wall: plinth, brick, and the courses that step out under the eaves. */
function shell(f,style,holes,{eaves=true,to=TOP,plinth=PLINTH,skin:s=style.brick}={}){
  f.wall({y:plinth,Y:to,skin:s,holes:holes.map(h=>({...h,kind:'open'}))});
  f.wall({y:-1.3,Y:plinth,skin:style.plinth,d:-.04,holes:holes.filter(h=>h.y<plinth).map(h=>({...h,kind:'open'}))});
  f.quad([[f.L,plinth,-.04],[0,plinth,-.04],[0,plinth,0],[f.L,plinth,0]],0x4c4a45,.7);
  if(!eaves)return;
  for(let i=0;i<3;i++){
    const y=9.64+i*.1,d=.06*(i+1);
    f.panel(-.04*i,f.L+.04*i,y,y+.1,style.brick,d,i%2?.93:1.02);
    f.quad([[0,y,d-.06],[f.L,y,d-.06],[f.L,y,d],[0,y,d]],0xcbc4b8,.95);
  }
  for(let u=1.2;u<f.L-.6;u+=2.42)f.panel(u-.07,u+.07,9.5,9.6,0x24221f,.006);
  // Half-round gutter, here a slim box with a dark inside.
  f.box(-VERGE,f.L+VERGE,9.95,10.05,.37,.47,style.gutter,true);
}
/** Downpipe: from the gutter back to the wall and down in lengths of different age. */
function pipe(f,u,style,rust=0,foot=1){
  const g=Math.max(f.ground(u,.3),-.6),old=0x826f66,c=style.pipe,b=.055;
  const cut=[Math.abs(foot)>1?1.5:g+.18,g+1.6,3.3,6.1,9.5];
  for(let i=0;i<4;i++)f.box(u-b,u+b,cut[i],cut[i+1]-(i<3?.02:0),.05,.16,rust>>i&1?old:c);
  for(let i=1;i<4;i++)f.box(u-.075,u+.075,cut[i]-.05,cut[i],.0,.18,0x55595a);
  f.quad([[u-b,9.5,.16],[u+b,9.5,.16],[u+b+.12,9.95,.44],[u-b+.12,9.95,.44]],c);
  f.quad([[u+b,9.5,.05],[u+b,9.5,.16],[u+b+.12,9.95,.44],[u+b+.12,9.95,.33]].reverse(),c,.75);
  f.quad([[u-b,9.5,.16],[u-b,9.5,.05],[u-b+.12,9.95,.33],[u-b+.12,9.95,.44]].reverse(),c,.75);
  if(Math.abs(foot)>1){ // the lower end is gone: a long slanting piece leads the water away
    f.quad([[u-b+foot,.12,.13],[u+b+foot,0,.13],[u+b,1.5,.17],[u-b,1.6,.17]],0x646b69);return}
  f.quad([[u-b+.25*foot,g+.03,.5],[u+b+.25*foot,g+.03,.5],[u+b,g+.2,.16],[u-b,g+.2,.16]],c);
}
/** Grille of the kitchen vents: zinc, beside or under the window. */
const grille=(f,u,y)=>{f.panel(u-.075,u+.075,y-.12,y+.12,0x8b9195,.012);for(const v of [-.05,.02])f.panel(u-.05,u+.05,y+v,y+v+.03,0x4c5356,.018)};
/** Cellar window: louvres on one side, a dark pane on the other. */
function cellar(f,u,w=1.25){
  const g=Math.max(.04,f.ground(u)+.03),Y=PLINTH-.04;if(Y-g<.1)return;
  f.panel(u-w/2,u+w/2,g,Y,0x23211e,-.02);
  for(let y=g+.05;y<Y-.03;y+=.09)f.panel(u-w/2+.03,u,y,y+.035,0x6d6457,-.014);
}
const hole=(f,u,y=.6)=>{f.panel(u-.13,u+.13,y-.08,y+.08,0x25211d,.006);f.panel(u-.13,u-.05,y-.08,y+.08,0x7d6c5c,.012)};
/** Lamp on a pole that leans out from under the eaves. */
function lamp(f,u,lean=-.35,y=9.25,d=.26){
  const x=u+lean,c=0x73797b;
  f.box(u-.025,u+.025,y-.3,y+.35,d,d+.05,c,true);f.box(u-.02,u+.02,y-.2,y-.16,0,d,c,true);
  f.quad([[u-.025,y+.3,d+.04],[u+.025,y+.3,d+.04],[x+.025,y+1.1,d+.54],[x-.025,y+1.1,d+.54]],c);
  f.quad([[u-.025,y+.3,d],[u-.025,y+.3,d+.04],[x-.025,y+1.1,d+.54],[x-.025,y+1.1,d+.5]],c,.8);
  f.box(x-.09,x+.09,y+1.06,y+1.13,d+.48,d+.92,0x7d8385,true);
}
/** Dish that looks to the south: `turn` is how far it swings from the wall towards larger u, in radians. */
function dish(f,u,y,R=.45,turn=.9){
  const s=Math.sin(turn),c=Math.cos(turn),lift=.3,n=12,grey=0xd3d4cf;
  // Its own axes: along the rim (a), up (b), and the direction it faces (n), with d kept clear of the wall.
  const at=(a,b,o)=>{const q=o*Math.cos(lift)-b*Math.sin(lift),v=b*Math.cos(lift)+o*Math.sin(lift);return [u+a*c+q*s,y+v,.42+R*.75*s-a*s+q*c]};
  for(let i=0;i<n;i++){const [e,g]=[i,i+1].map(v=>v*2*Math.PI/n);f.quad([at(0,0,-.1),at(R*.92*Math.cos(e),R*Math.sin(e),.05),at(R*.92*Math.cos(g),R*Math.sin(g),.05)],grey,.86+.14*Math.sin(e))}
  f.box(u-.025,u+.025,y-.35,y+.05,.02,.07,0x5d6163,true);f.box(u-.02,u+.02,y-.05,y,.02,.42+R*.75*s-.05,0x5d6163,true);
  const [m,v,d]=at(0,-R*.55,R*1.05);f.box(m-.035,m+.035,v-.03,v+.03,d-.05,d+.05,0x33373a,true);
  const [m0,v0,d0]=at(0,-R,.05);f.quad([[m0,v0-.012,d0],[m,v-.012,d],[m,v+.012,d],[m0,v0+.012,d0]],0x5d6163);
}
const cable=(f,a,z,y,c=0x4b4640)=>f.panel(a,z,y-.016,y+.016,c,.02);
/** Black riser that bends into the wall beside the staircase. */
function riser(f,u,y,Y,to,c=0x2f3032){f.box(u-.025,u+.025,y,Y,.02,.07,c);f.box(Math.min(u,to),Math.max(u,to),Y-.05,Y,.02,.07,c,true)}
/** Meter cabinet of the electricity company. */
function cabinet(f,u,w,h){
  const g=f.ground(u,.3);f.box(u-w/2,u+w/2,g-.2,g+h,.12,.5,0x78838a);f.box(u-w/2-.03,u+w/2+.03,g+h,g+h+.05,.08,.54,0x596268);
  f.panel(u-w/2,u+w/2,g-.1,g+.14,0x59636a,.51);f.panel(u-.13,u+.13,g+h*.62,g+h*.62+.08,0xd8a93a,.51);
  f.quad([[u-.08,g+h*.76,.51],[u+.08,g+h*.76,.51],[u,g+h*.76+.14,.51]],0xd8a93a);
}
/** Rusty stand of the gas pipe with its valves. */
function gas(f,u,Y=1.6){const g=f.ground(u,.1);f.box(u-.03,u+.03,g,Y,.08,.14,0x7a5644);for(const v of [.35,.75])f.box(u-.08,u+.08,g+v,g+v+.07,.05,.18,0x6a4636)}

const door=(kind,colour,glass)=>({kind,colour,glass});
/**
 * Entrance under its slab: two unequal leaves in a frame, posts, landing.
 * e: {leaves, frame, piers (red brick on both sides), slab:'metal'|'concrete', shift of the slab, posts, post colour, open}
 */
function entrance(f,x,e,style,holes){
  const y=Math.max(.05,f.ground(x,.4)+.1),Y=2.28,w=2.12,l=x-w/2,q=x+w/2,D=-(e.deep??.1),cap=2.33;
  holes.push({x,y,w,h:Y-y});
  f.reveal(x,y,w,Y-y,0,D,e.piers?skin('redbrick',0xa06a59):f.skin);
  f.panel(l,q,Y-.07,Y,e.frame,D);f.panel(l,l+.07,y,Y-.07,e.frame,D);f.panel(q-.07,q,y,Y-.07,e.frame,D);
  const m=x-.1+(e.middle??0),post=.09;f.panel(m-post,m+post,y,Y-.07,e.frame,D+.015,.92);
  [[l+.07,m-post],[m+post,q-.07]].forEach(([a,z],i)=>{
    const v=e.leaves[i],s=v.kind==='plain'?v.colour:{...skin('boards',v.colour),mx:v.kind==='ribs'?.75:1.5};
    f.panel(a,z,y,Y-.07,s,D-.02);
    if(v.glass){const [c,b,t,gw]=v.glass,u=a+(z-a)*c;f.panel(u-gw/2-.02,u+gw/2+.02,y+b-.02,y+t+.02,e.frame,D-.013,.8);f.panel(u-gw/2,u+gw/2,y+b,y+t,i?0x4c5a60:0x2a2a2b,D-.007)}
    const h=i?a+.09:z-.09;f.box(h-.02,h+.02,y+.9,y+1.12,D-.02,D+.03,0xb9b9b4);
  });
  f.panel(x-.13,x+.13,Y-.05,Y+.045,0xd9d4c2,e.piers?.17:.012);
  if(e.piers)for(const s of [-1,1]){const u=x+s*(w/2+.15);f.box(u-.15,u+.15,-1,cap,0,.16,skin('redbrick',0xa06a59))}
  const c=x+e.shift,W=e.width??3.1,out=1.38,metal=e.slab==='metal';
  const top=metal?0x8a9599:skin('concrete',0xb9b5a9),face=metal?0x7f8b90:skin('concrete',0xb0aca0);
  f.box(c-W/2,c+W/2,cap,cap+(metal?.19:.13),0,out,face,true);
  f.panel(c-W/2+.02,c+W/2-.02,cap+.002,cap+.03,metal?0xb4bcbe:0x5e5c55,out+.006);
  // The slab falls away from the wall; its two sides are closed with thin wedges.
  const low=cap+(metal?.19:.13)+.005,l0=c-W/2+.02,q0=c+W/2-.02;
  f.quad([[l0,low,out-.01],[q0,low,out-.01],[q0,cap+.3,.02],[l0,cap+.3,.02]],top,.95);
  f.quad([[l0,low-.01,.02],[l0,low-.01,out-.01],[l0,cap+.3,.02]],face,.85);
  f.quad([[q0,low-.01,out-.01],[q0,low-.01,.02],[q0,cap+.3,.02]],face,.85);
  if(!metal)f.panel(x-1.45,x+1.45,cap+.3,cap+.78,skin('plaster',0xe6e0d4),.014); // rendered patch over the slab
  else f.box(c-W/2+.12,c+W/2-.12,cap+.28,cap+.36,0,.13,e.piers?skin('concrete',0xaaa598):0x93a0a4,true);
  for(const u of e.posts){const g=f.ground(x+u,1.2);f.box(x+u-.04,x+u+.04,g-.1,cap,1.14,1.22,e.post,true)}
  const g=f.ground(x,1.3);f.box(x-1.6,x+1.6,Math.min(g,y)-.4,y-.02,-.2,1.42,skin('concrete',0xc6c1b5));
  f.box(x+.1,x+.95,y-.05,y-.006,.3,.8,0x4a433c); // doormat
}
/** The ladder of low windows that lights the stairs. */
function ladder(f,x,L,style,mirror,holes){
  for(let i=0;i<L.rows;i++){
    const y=L.y+i*L.step;holes.push({x,y,w:L.w,h:L.h});
    const bars=mirror?[1-L.bar]:[L.bar],D=-.17;
    f.window({x,y,w:L.w,h:L.h,bars,reveal:.17,sill:false,frame:L.frame,glass:'stair',thick:L.thick,wall:f.skin});
    if(L.open.includes(i)){const l=x-L.w/2+(mirror?L.w*bars[0]+.05:.06),q=l+L.w*Math.min(L.bar,1-L.bar)*.9;f.panel(l,q,y+L.h-.2,y+L.h-.06,0x1c2226,D+.004)}
    if(L.old){ // weathered wood: brown rot on top, a sheet on the slope of the sill
      f.panel(x-L.w/2,x+L.w/2,y+L.h-.05,y+L.h,0x5b4636,D+.006);
      f.quad([[x-L.w/2-.04,y-.09,.05],[x+L.w/2+.04,y-.09,.05],[x+L.w/2+.04,y+.02,-.12],[x-L.w/2-.04,y+.02,-.12]],0xa3a8a7);
    }else if(i<L.white)sill(f,x,y,L.w,0xe6e7e4,0xd9d9d4);
    else sill(f,x,y,L.w,0x8b887f);
    const over=y+L.h;f.panel(x-L.w/2-.27,x+L.w/2+.27,over,over+L.band,L.lintel,.01);
  }
}

/** Two staircases of the front, u of the middle `m`. The same for the back. */
const place=(m,k,list)=>{const a=list.map(v=>m+v*k);a.wide=list.map(wide);return a};

/** Finishes shared by the walls of a house, kept on the wall itself for the holes in it. */
const dress=(f,s)=>{f.skin=s.brick;f.sill=s.ledge;return f};
/** House number on a gable, small opening to the attic under the ridge. */
function attic(f,u,white){
  if(white){f.window({x:u,y:10.35,w:.56,h:.76,bars:[],glass:'bright',reveal:0,d:.03,sill:0x9a978e});return}
  f.panel(u-.42,u+.42,10.3,10.86,0x26221e,.006);
  for(let i=0;i<4;i++)f.panel(u-.38,u+.38,10.34+i*.13,10.39+i*.13,0x6b5b4c,.012);
  f.box(u-.5,u+.5,10.2,10.3,0,.06,f.sill,true);
}
const roofs=(k,q,s,ends=s.brick)=>k.gable(q,{eave:TOP,ridge:RIDGE,over:.39,end:VERGE,t:.11,skin:s.roof,edge:s.verge,soffit:s.soffit,gables:ends});
/** Chimney walls that stand across the house: from `a` to `b` metres behind the wall f. */
function chimney(k,f,u,a,b,s,Y=13.25){
  const p=f.world(u,-a),q=f.world(u,-b);
  k.stack({at:[(p[0]+q[0])/2,(p[1]+q[1])/2],dir:k.along(p,q),l:b-a,w:.46,y:9.9,Y,skin:s.stack,cap:s.cap});
}

const base={
  plinth:skin('concrete',0xc6beaf),roof:skin('slate',0x9fa3a3),verge:0x4e423a,soffit:0x5c5148,gutter:0x596463,pipe:0x98a3a8,
  stack:skin('worn',0xe8e5dc),cap:0xb9b6ac,lintel:skin('concrete',0xd2cabb)
};
const PVC={rows:5,white:3,y:3.24,step:1.045,h:.7,w:1.42,bar:.44,frame:WHITE,thick:.06,band:.14};

const S1={...base,brick:brick(0xe5e0d9),ledge:brick(0xd3cbbc),
  ladder:{...PVC,lintel:skin('concrete',0xc9c1b1),open:[]}};
const S3={...base,brick:brick(0xe9e4dd),ledge:brick(0xd6cebe),tall:1.32,
  ladder:{rows:7,y:2.77,step:.893,h:.56,w:2.02,bar:.33,frame:0xa7a498,thick:.045,band:.2,old:true,lintel:skin('concrete',0xd8cebc),open:[]}};
const S5={...base,brick:brick(0xe8e2d9),ledge:brick(0xd3ccbe),bare:true,verge:0xc9c8c0,soffit:0x6a5e52,
  ladder:{...PVC,white:0,y:3.32,step:.975,h:.66,w:1.46,bar:.5,band:.02,lintel:brick(0xcfc8ba),open:[]}};

const W1=[door('ribs',0x4a2a22,[.55,.45,1.65,.2]),door('ribs',0x47271f,[.35,.4,1.95,.26])];
const E1={leaves:W1,frame:0x3f2720,piers:true,slab:'metal',shift:.15,posts:[-.85,1.2],post:0xa06f5e,middle:.05};
const W3=[door('boards',0x6f4336,[.42,1.2,1.85,.42]),door('plain',0x744035,[.42,1.05,1.85,.17])];
const R3=[door('ribs',0x50302a,[.5,.8,1.8,.2]),door('plain',0x5c3029,[.45,1.05,1.9,.17])];
const E3={leaves:W3,frame:0x5f3a2c,slab:'metal',shift:-.15,posts:[-1.45,1.05],post:0x6d4436};
const W5=[door('ribs',0x55332a,[.5,1.05,1.75,.24]),door('plain',0x4a2a25,[.45,1.2,1.75,.2])];
const E5={leaves:W5,frame:0x5d3d30,slab:'concrete',shift:0,width:3.3,deep:.3,posts:[-1.2,1.25],post:0x6e463b};

/** Things on a wall that are at home in one place only. */
function extras(f,list,to=v=>v){
  for(const [what,U,...v] of list){const u=to(U);({
    dish:(y,R,turn)=>dish(f,u,y,R,turn),lamp:(...v)=>lamp(f,u,...v),cable:(z,y)=>cable(f,u,to(z),y),riser:(y,Y,z,c)=>riser(f,u,y,Y,to(z),c),
    cabinet:(w,h)=>cabinet(f,u,w,h),gas:Y=>gas(f,u,Y),box:(w,y,Y,d,c)=>f.box(u-w/2,u+w/2,y,Y,.01,d,c,true),
    flowers:(y,w,cols)=>f.flowers(u,y,w,.05,cols),cellar:w=>cellar(f,u,w),hole:y=>hole(f,u,y),aircon:y=>f.aircon(u,y),
    number:(y,t,s)=>f.number(u,y,t,s),pins:(y,Y)=>{for(let e=y;e<Y;e+=.27)f.panel(u-.03,u+.03,e,e+.09,0x34302c,.03)}
  })[what](...v)}
}

/** Front or back of one half, with its stairs when it is the front. */
function side(f,s,m,k,{at,rows,stairs,pipes,vents,more=[],plinth}){
  dress(f,s);const holes=[],p=place(m,k,at);
  if(stairs)STAIRS.forEach((v,i)=>{entrance(f,m+v*k,stairs[i],s,holes);ladder(f,m+v*k,{...s.ladder,open:stairs[i].airing??[]},s,stairs[i].mirror,holes)});
  rooms(f,p,rows,s,holes);shell(f,s,holes,{plinth});
  for(const [v,rust,foot] of pipes)pipe(f,m+v*k,s,rust,foot);
  for(const v of vents)for(const y of SILL)grille(f,m+v*k,s.bare?y-.32:y+1.12);
  extras(f,more,v=>m+v*k);
}

/** Houses 1 and 3: two halves pushed .8 m past each other, long side towards west and east. */
function stepped(k,s,plan){
  const w=k.edge(0),e=k.edge(2),M=w.L/2,near=-INSET,far=-INSET-JOG;
  const q={nw:w.world(VERGE,far),mw:w.world(M,far),Mw:w.world(M,near),sw:w.world(w.L-VERGE,near),
    se:e.world(VERGE,far),Me:e.world(M,far),me:e.world(M,near),ne:e.world(e.L-VERGE,near)};
  const north=[q.nw,q.mw,q.me,q.ne],south=[q.Mw,q.sw,q.se,q.Me];
  const fw=[k.wall(q.nw,q.mw),k.wall(q.Mw,q.sw)],fe=[k.wall(q.se,q.Me),k.wall(q.me,q.ne)];
  const H=fw[0].L;
  const unit=H/33.94;
  fw.forEach((f,i)=>side(f,s,H/2,unit,plan.front[i]));
  fe.forEach((f,i)=>side(f,s,H/2,unit,plan.back[i]));
  for(const f of [k.wall(q.mw,q.Mw),k.wall(q.Me,q.me)]){dress(f,s);shell(f,s,[],{eaves:false})}
  roofs(k,north,s,plan.north);roofs(k,south,s);
  // Vents beside every staircase in front, one wall for the middle flats at the back.
  for(const f of fw)for(const v of STAIRS)for(const o of [-1.35,1.35])chimney(k,f,H/2+(v+o)*unit,1.35,3.9,s);
  for(const f of fe)for(const v of [-10,10])chimney(k,f,H/2+v*unit,2.4,6.1,s,12.8);
  return {gableS:dress(k.wall(q.sw,q.se),s),gableN:dress(k.wall(q.ne,q.nw),s),fw,fe,q};
}
/** Blind end wall with one window per storey near the corner at u. */
function gable(f,s,u,rows,opt={}){
  const holes=[],at=[u];at.wide=[true];
  if(rows)rooms(f,at,rows.map(v=>[v]),s,holes);
  shell(f,s,holes,{eaves:false,...opt});
}
/** Aerials on the ridge: a thin mast, a boom and its rods. */
function aerials(k,f,list,depth){
  for(const [u,h,turn] of list){
    const p=f.world(u,-depth),g=k.wall(p,[p[0]+Math.cos(turn),p[1]+Math.sin(turn)]),Y=11.8+h,c=0x6d7274;
    g.box(-.018,.018,11.8,Y,-.018,.018,c,true);g.box(-.5,.6,Y-.16,Y-.135,-.012,.012,c,true);
    for(let i=0;i<6;i++){const l=.36-.035*i,x=-.42+i*.18;g.box(x-.008,x+.008,Y-.155,Y-.135,-l,l,c,true)}
  }
}

const PIPES=[[-10.05,0],[.62,0],[10.2,0]];
const HOUSE1={
  front:[{at:FRONT,stairs:[E1,E1],pipes:[[-10.45,5,-1],[-.05,2],[10.1,4]],vents:[-12.65,-3.9,3.9,12.65],rows:[
      ['3w1','2w','2w0','3w1','3w1','2w','2w','3w1'],
      ['3c-o','2v-o','2b','3v1','2r','2b0','2d','3v'],
      ['3c','2r','2p','3c','3p','2p','2l','3p']],
    more:[['dish',-2.95,2.75,.48],['lamp',-.3,-.35],['riser',6.8,2.3,4.2,7.6],['riser',6.8,-.3,2.3,6.8,0x7c878c],['cabinet',6.1,.72,1.4],['cellar',1.4],['cellar',14.6],['cellar',-14.6],
      ['hole',-11,.6],['hole',-5.8,.6],['box',-6.75,.32,.45,.75,.03,0x4a3029],['hole',11.1,.62],['box',-3.6,.1,2.15,2.5,.07,0x5b3a30],['cable',9.6,16.9,4.05]]},
  {at:FRONT.slice(0,7),stairs:[{...E1,airing:[]},E1],pipes:[[-10.45,7,-1],[-.1,2],[10.1,0]],vents:[-12.65,-3.9,3.9,12.5],rows:[
      ['3w1','2w0','2v','3v','3r','2w0','2v'],
      ['3v1','2w','2r0','3v1','3b1','2b','2l-g'],
      ['3c','2p','2c0','3c1','Nb','2b','2c-g']],
    more:[['lamp',-16.75,-.3],['lamp',.1,.05],['cable',-16.9,6.4,4.05],['dish',-9.6,4.1,.45],['dish',-9.5,3.25,.36],['dish',-7.15,4.1,.42],['dish',-6.65,2.65,.5],['dish',3.45,5.75,.42],['dish',12.75,5.75,.42],
      ['riser',6.75,2.3,4.2,7.6],['riser',6.75,-.1,2.3,6.75,0x7c878c],['cabinet',5.95,.72,1.45],['cellar',-14.6],['hole',5.2,.65],['hole',12,.62],['hole',-5.4,.62],
      ['box',-3.4,.1,1.5,1.8,.07,0x5b3a30],['flowers',2.95,1.82,.55,[0xa8325a,0xc04870,0x8c2f4c]],['flowers',4.1,1.8,.55,[0xa8325a,0xd8c65a,0xe8e2ea]],['flowers',6.05,1.8,.4,[0x7a5aa8,0xb8a8d8,0xc84a4a]]]}],
  back:[{at:BACK,pipes:[[-10.05,0],[.62,0],[10.2,0]],vents:[-10.6,9.7],rows:[
      ['3v','2v','2v0','3v','3w1','3v','3w1','2w1','2w','3w'],
      ['3c','2c','2v','3v','3v','3d','3v','2c-o','2d','3w'],
      ['3c','2c','2c0','3v','3c','3v','3l','2c','2p','3c']],
    more:[['cellar',-11.2],['cellar',3],['hole',-8,.62],['gas',-9.4,1.1]]},
  {at:BACK,pipes:[[-10.2,0],[-.62,0],[10.05,1]],vents:[-9.7,10.6],rows:[
      ['3w1','2v','2v0','3v','3l','3d','3d-o','2v','2r','3w'],
      ['3d1','2w','2w0','3d','3w','3d','3w1','2d','2v0','3w'],
      ['3c','2c','2c','3v0','3c','3p','3w','2w','2c','3v']],
    more:[['cellar',-1.8],['cellar',5.6],['cellar',12],['hole',-7,.62],['cable',-2,16.7,4.05]]}]
};
const RENDER=skin('plaster',0xd9d2b6);
const HOUSE3={north:RENDER,
  front:[{at:FRONT,stairs:[{...E3,airing:[4]},{...E3,shift:.15,posts:[-1.05,1.5],airing:[4]}],pipes:[[-10.4,0],[.35,4],[10.05,0]],vents:[-12.65,-3.75,3.75,12.6],rows:[
      ['3w1','2w0','2w0','2w0','3w1','2w0','2v','3w'],
      ['2w0','2b','2v-g','3v','3v','2v','2w0','nw'],
      ['3p1','2c','2l','2v','3p1','2p','2v','3c']],
    more:[['dish',-10,5,.42],['dish',.95,8.15,.52],['dish',3.7,5.55,.46],['lamp',-.2,.35],['gas',-6.55,1.55],['gas',6.6,1.5],['cellar',4],['hole',-11.2,.6],['hole',-5.2,.55],['hole',11.6,.6],['box',-3.35,.05,2.2,2.6,.25,0x6b4a3c]]},
  {at:FRONT.slice(0,7),stairs:[{...E3,leaves:R3,frame:0x43231c,mirror:true,airing:[]},{...E3,leaves:R3,frame:0x4a271f,shift:.15,posts:[-1.05,1.5],airing:[4]}],pipes:[[-10.5,6],[.4,2],[10.05,0]],vents:[-12.65,-3.85,3.85,12.6],rows:[
      ['3w0','2w0','2w0','3w','3w','2w1','2w0'],
      ['3v1','2w0','2v','3v1','3v','2b','2w'],
      ['3c-k','2p-k','Nd','3c','3p','2d','2d']],
    more:[['dish',-16.05,2.7,.45],['dish',-7.1,6.9,.48],['dish',.25,8.5,.52],['dish',1.4,7.6,.46],['dish',10.55,8.6,.52],['dish',13.1,3.7,.42],['lamp',.7,-.4],
      ['box',-6.35,.16,3.85,4.2,.12,0xe6e6e2],['box',-5,2.9,1.55,1.62,.1,0xa5813f],['riser',-6.35,.6,3.9,-6.35,0xcfcfca],['cabinet',6.35,.58,1.95],['riser',7.05,.1,2.3,7.3,0xb43a30],['gas',9.95,1.35],
      ['hole',-10.8,.6],['cellar',4.6,.9],['box',3.55,.05,2.5,2.9,.22,0x54392f]]}],
  back:[{at:BACK,pipes:[[-10.05,2],[.62,2],[10.2,2]],vents:[-10.55,9.7],rows:[
      ['3v','2w','2v-g','3v','3v','3w1','3w1','2w0','2w0','3v-g'],
      ['3d','2d','2d-o','3v-o','3v','3d','3v0','2v0','2v','3r-o'],
      ['3l-g','2p','2c-o','3c','3c','3d','3v','2v','2c','3c']],
    more:[['cellar',-13],['cellar',2.4],['hole',-9.4,.6]]},
  {at:BACK,pipes:[[-10.2,0],[-.62,0],[10.05,0]],vents:[-9.7,10.6],rows:[
      ['3v','2v','2v','3v','3w1','2w0','3w1','2w0','2w0','2w0'],
      ['3d','2d','2w','3r1','3v','3v','3w1','2w','2w0','2w'],
      ['3c','2v','2c','3c','3v','3c','3v','2c','2c','3c']],
    more:[['cellar',-3],['hole',-1.6,.6],['cellar',9]]}]
};
const HOUSE5={
  front:{at:FRONT,plinth:.22,stairs:[E5,{...E5,airing:[3]}],pipes:[[-10.55,0,-1.35],[-.2,2],[10.1,0]],vents:[-12.35,-4.05,4.05,12.5],rows:[
      ['3v','2w0','2v','3w1','3l','2c','2w0','3w1'],
      ['3d','2l-o','2v','3l','3w','2w0','2w0','3w'],
      ['3p','2p','2c','3r','3c','2c','2l','3l']],
    more:[['lamp',-16.7,.45],['lamp',16.75,.4],['cable',-16.8,-9.9,3.32],['riser',-9.95,1.5,3.36,-9.3],['riser',-10.1,1.5,2.9,-10.1,0xb43a30],['cabinet',-10.35,.72,1.45],['box',-9.72,.36,.8,1.4,.22,0xc9c6b6],['box',-10.25,.2,1.75,1.95,.02,0xc03a34],
      ['pins',-9.55,7.4,8.4],['gas',9.55,1.9],['box',-12.62,.42,4.75,5.05,.3,0x3f4a42],['hole',-6,.62],['hole',2,.6],['hole',14,.6],['box',-3.45,.08,1.4,1.75,.12,0x4a3a32]]},
  back:{at:BACK,pipes:[[-10.05,0],[.62,0],[10.1,4]],vents:[-10.6,9.7],rows:[
      ['3w1','2r','2v','3v','3v-g','3v','3w1','2w','2v0','3w'],
      ['3v','2c','2l','3b','3d','3v','3w1','2w0','3v','3d-o'],
      ['3v','2v','2v','3v','3c','3v','3w1','2v','2w0','3w1']],
    more:[['dish',13,3.5,.42,.35],['flowers',15.05,7.45,1.1,[0xb8323a,0xc8483a,0xa82f3c]],['cellar',6],['cellar',12.6],['hole',8.6,.6]]}
};

function build1(k){
  const s=S1,{gableS,gableN,fw,fe}=stepped(k,s,HOUSE1),D=gableS.L;
  gable(gableS,s,1.98,['3r','3c','3v-k']);attic(gableS,D/2);gableS.number(.36,2.85,'1',.3);hole(gableS,8.6,2.3);
  gable(gableN,s,0,null,{plinth:.55});attic(gableN,D/2);cellar(gableN,D/2+1.75,1.3);gableN.number(D-.62,2.3,'1',.3);hole(gableN,D-2.4,1.2);
  aerials(k,fw[1],[[3,1.6,.3],[12.4,2.2,1],[24,1.9,2.2]],5.6);aerials(k,fe[1],[[8.5,2.4,.4],[17,2,1.3],[29.5,2.3,.2]],5.4);
  // One dish stands on the roof over the south-east flat.
  const p=fe[0].world(3.2,-.6);k.stack({at:p,l:.05,w:.05,y:9.9,Y:10.75,skin:0x6c7071});dish(k.wall(p,fe[0].world(4.2,-.6),-.3),0,10.75,.36,-1);
}
function build3(k){
  const s=S3,{gableS,gableN,fw,fe}=stepped(k,s,HOUSE3),D=gableS.L;
  gable(gableS,s,1.98,['3w','3c','3c']);attic(gableS,D/2);gableS.number(.42,2.85,'3',.36);dish(gableS,.72,5.95,.5,-.5);cellar(gableS,5.6,1.1);
  extras(gableS,[['lamp',D-.2,.9,8.75,.05],['lamp',.2,-.8,8.9,.05]]);
  // The north end is rendered, with a white border along both corners.
  gable(gableN,{...s,brick:RENDER},0,null,{plinth:.35});attic(gableN,D/2);
  for(const [a,z] of [[-.005,.16],[D-.16,D+.005]])gableN.panel(a,z,.35,TOP,skin('plaster',0xece9df),.012);
  fw[0].panel(-.012,.13,.35,9.6,skin('plaster',0xece9df),.012);fe[1].panel(fe[1].L-.13,fe[1].L+.012,.35,9.6,skin('plaster',0xece9df),.012);
  aerials(k,fe[0],[[3.6,2.6,.4],[7.4,2.8,1.2],[21,1.9,.2],[30.4,2,.8]],5.6);aerials(k,fe[1],[[6,2.2,.3],[14.5,2.7,1],[23,2.4,.2],[28,1.8,2]],5.4);
}
function build5(k){
  const s=S5,n=k.edge(3),b=k.edge(1),d=-.2,V=VERGE;
  const ne=n.world(V,d),nw=n.world(n.L-V,d),sw=b.world(V,d),se=b.world(b.L-V,d);
  const f=k.wall(ne,nw),g=k.wall(sw,se),H=f.L,unit=H/33.94;
  side(f,s,H/2,unit,HOUSE5.front);side(g,s,H/2,unit,HOUSE5.back);
  const west=dress(k.wall(nw,sw),s),east=dress(k.wall(se,ne),s),D=west.L;
  gable(west,s,1.98,['3v-g','3l','3c']);attic(west,D/2,true);west.number(D-.36,2.6,'5A',.26);
  gable(east,s,D-2.02,['3w','3w1','3c'],{plinth:.22});attic(east,D/2-.1,true);east.number(D-.3,2.15,'5A',.3);
  east.box(D-.62,D-.6,2.6,9.6,.01,.03,0x34322f);east.box(D-.5,D-.2,.9,1.3,.01,.16,0xd8d8d2,true);hole(east,D-3.3,2.7);
  roofs(k,[ne,nw,sw,se],s);
  for(const v of STAIRS)for(const o of [-1.35,1.35])chimney(k,f,H/2+(v+o)*unit,1.35,3.9,s);
  for(const v of [-10,10])chimney(k,g,H/2+v*unit,2.4,6.1,s,12.8);
  aerials(k,g,[[8.4,2,.3],[12.8,1.9,1.4],[17.3,2.6,.2],[19.8,3,.7],[24,1.6,2],[30.6,2.1,.4]],5.4);
}

/** Per house: its id in town.buildings, the doors as [x,z,out x,out z] and what builds it. */
export const houses=[
  {id:627441583,build:build1,doors:[[-303.26,-935.35,-0.999,-0.036],[-303.87,-918.63,-0.999,-0.036],[-305.27,-901.84,-0.999,-0.036],[-305.88,-885.12,-0.999,-0.036]]},
  {id:627441582,build:build3,doors:[[-270.70,-901.55,-0.999,-0.048],[-271.52,-884.78,-0.999,-0.048],[-273.13,-867.94,-0.999,-0.048],[-273.95,-851.16,-0.999,-0.048]]},
  {id:627441576,build:build5,doors:[[-315.17,-863.85,0.028,-1.0],[-331.81,-864.33,0.028,-1.0]]}
];
