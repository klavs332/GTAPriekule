// Liepājas iela 7A: an L of insulated plaster, red brick and painted gables. The long wing has three
// stairwells to the north and loggias to the south; the short wing at its west end closes the yard.
import {skin} from './block-kit.js';

// Plan in metres along the house: s to the east, t to the south, from the inner corner on the garden side.
const O=[-385.77,-771.79],C=.9968,S=.0802;
const at=(s,t)=>[O[0]+C*s-S*t,O[1]+S*s+C*t];
const EAST=50.5,NORTH=-5.25,SOUTH=5.75,YARD=.5,END=-18.2,WEST=-15.1,FIN=-2.5;
const SECTION=16.1,STAIRS=[8.25,24.35,40.4],FLOOR=[1.1,3.85,6.6],SILL=[1.98,4.72,7.46],EAVE=9.5;
const DEEP=1.05; // how far the stairwells stand out of the north wall

const plaster=skin('plaster',0xe9dab6),cream=skin('plaster',0xeed7a3),pale=skin('plaster',0xe9e1c8),yellow=skin('plaster',0xe6cf98);
const brick=skin('redbrick',0xcc7757),dado=skin('concrete',0x9b968a),slab=skin('concrete',0xbab4a5);
const red=skin('plaster',0xb76053),grey=skin('plaster',0xc3c8cb),raw=skin('plaster',0xadafae),roof=skin('slate',0x8d9090);
const METAL=0x85898a,DARK=0x4b4a46,ZINC=0x9aa3a8,WHITE=0xeeeeea;

/** Boards on posts: the open railings most of the balconies still have. `back` is a sheet behind them. */
function rails(f,{x,y,w,d=0,n=4,board=.13,h=1.02,color=0x6b6358,post=color,back,posts=Math.max(3,Math.round(w/1.25)+1)}){
  const l=x-w/2,q=x+w/2,gap=(h-.08-board)/(n-1);
  for(let i=0;i<posts;i++){const u=l+.03+(w-.06)*i/(posts-1);f.box(u-.03,u+.03,y-.14,y+h,d-.02,d+.035,post)}
  for(let i=0;i<n;i++)f.box(l,q,y+.08+i*gap,y+.08+i*gap+board,d+.035,d+.075,color);
  if(back!==undefined)f.panel(l,q,y+.03,y+h-.06,back,d-.03);
}
/** What closes a balcony: finish and colour of the front, then how it is glazed. */
const FRONTS={
  steel:{skin:skin('plaster',0x93a2ae),rail:0x7b858b,seams:2.05},
  blue:{skin:skin('plaster',0x8296a4),rail:0x6e7d86,seams:2.05},
  sheet:{skin:skin('plaster',0xb4b9b7),rail:0x6d5148,seams:1.5},
  ice:{skin:skin('plaster',0xbccace),rail:0xa9b7bb},
  cement:{skin:skin('corrugated',0xb9b7ad),rail:0x7c7a72},
  weathered:{skin:skin('corrugated',0xb7ad9a),rail:0x837d70},
  ochre:{skin:skin('corrugated',0xd0ac72),rail:0x8b8f90},
  timber:{skin:skin('boards',0xad7c4c),rail:0x4c4640},
  greywood:{skin:skin('boards',0x8d877b),rail:0x57584f},
  crimson:{skin:skin('sheet',0xa4423d),rail:0xc9c4bb},
  mauve:{skin:skin('worn',0x97929a),rail:0x6d3f38},
  planks:{skin:skin('planks',0x5b463e),rail:0x4c3a34}
};
const RAILS={
  brown:{color:0x55453d},maroon:{color:0x60403a},grey:{color:0x7d776d,back:skin('corrugated',0x99968c)},
  open:{color:0x7f786c},blue:{color:0x74848c},white:{color:0xb3afa3,back:skin('corrugated',0xcfcec4)},
  black:{color:0x4c4640,back:skin('boards',0x5d574e)},old:{color:0xa39c8e,n:4,board:.12}
};
const GLAZING={
  wood:{bars:7,frame:0xb88a4c,glass:['plants','dark','drapes','dark']},
  brown:{bars:6,frame:0x7a4a3b,glass:['dark','drapes','blind','dark']},
  part:{bars:6,frame:0x7a4638,glass:['dark','voile','room']},
  pvc:{bars:7,frame:0xf2f3f1,glass:'bright',thick:.06}
};
/** Windows on the back wall of a loggia as [share of the bay, width, kind]. `door` reaches the floor. */
const BACKS={
  wide:[[.25,1.75,'wide'],[.7,1.45,'door']],
  narrow:[[.27,1.05,'door']],
  pair:[[.26,1.45,'wide'],[.63,1.35,'door']],
  yard:[[.24,.8,'door'],[.72,1.75,'wide']]
};
const FLOWERS={pink:[0xc92f62,0xd9447a,0xb82250],red:[0xc23a3a,0xd8574a,0xb83048],violet:[0x5c3b9c,0x7450b4,0x6a42a6],mixed:[0xd98a3a,0xc23a3a,0xe6d9d0]};

/** A trough of flowers that hangs over the railing. */
function bloom(k,f,x,y,w,d,cols){f.flowers(x,y+.03,w,d-.02,cols)}
/**
 * A column of three loggias a..b on the wall f. `rows` from the ground up: {front | rails, glazed, back, wall, flowers, frame}.
 * The parapets stand at the edge of the slabs; under the lowest slab the cellar wall lies in the shade.
 */
function loggias(k,f,a,b,rows,{back='wide',depth=1.25,sides=brick,d=0,wall=cream}={}){
  const x=(a+b)/2,w=b-a;
  f.wall({a,b,y:.9,Y:9.52,d,skin:slab,holes:FLOOR.map((y,i)=>{
    const o=rows[i],set=BACKS[o.back??back];
    return {kind:'loggia',x,y,w,h:i<2?2.52:2.62,depth,sides,ceiling:0xfff8e8,back:{skin:o.wall??wall,holes:set.map(([p,v,kind],j)=>({
      x:a+w*p,w:v,y:kind==='door'?y+.12:y+.9,h:kind==='door'?2.1:1.32,bars:kind==='door'?[.42]:v>1.6?[.3]:[.5],
      frame:(o.frames??[])[j]??WHITE,glass:(o.panes??[])[j]??k.pick(['dark','dark','voile','drapes','lace','bright']),reveal:.06,sill:false}))}};
  })});
  f.box(a,b,.86,1.08,d-depth,d-.02,slab,true);
  f.panel(a,b,-1.2,.9,skin('concrete',0x7d786e),d-depth+.05);
  for(let u=a+1.4;u<b-.5;u+=2.9)f.vent(u,.3,.5,.26,0x24282a,d-depth+.05);
  FLOOR.forEach((y,i)=>{
    const o=rows[i],hang=y-.13;
    if(o.rails){
      const spec=RAILS[o.rails];rails(f,{x,y,w:w-.04,d,...spec});
      // Iron brackets that carry the slab edge.
      if(o.rust)for(let u=a+.5;u<b;u+=1.05)f.panel(u-.07,u+.07,y-.17,y-.03,0x6a4a3c,d+.01);
    }else{
      const spec=FRONTS[o.front];
      f.parapet({x,y:hang,w:w-.02,h:1.13,skin:spec.skin,d:d+.05,thick:.06});
      if(spec.rail)f.box(a,b,y+1.03,y+1.075,d-.03,d+.08,spec.rail,true);
      if(spec.seams)for(let u=a+spec.seams;u<b-.4;u+=spec.seams)f.panel(u-.012,u+.012,hang+.02,y+.98,0x6d7376,d+.056);
      if(o.front==='steel')peel(k,f,[x,y+.45,w*.42,.4,26],d+.05,0x8a7568);
      if(o.rust)for(let u=a+.4;u<b;u+=.78)f.panel(u-.06,u+.06,y-.25,y-.135,0x6a4a3c,d+.012);
    }
    const g=GLAZING[o.glazed];
    if(g){const q=o.span??[0,1];f.glazing({x:a+w*(q[0]+q[1])/2,w:w*(q[1]-q[0])-.02,y:y+1.06,h:(i<2?2.52:2.62)-1.08,d:d-.04,...g})}
    for(const [p,kind,v=.8] of o.flowers??[])bloom(k,f,a+w*p,y+1.12,v,d+.07,FLOWERS[kind]);
    for(const [p,v] of o.dish??[])f.dish(a+w*p,y+v,d+.05,.42);
  });
}

/** Two sashes in a strip: the low windows of the stairs. */
const stairPane=(x,y,open)=>({x,y,w:1.62,h:.52,bars:[.5],frame:0xa8a297,glass:open?['dark','stair']:'stair',reveal:.1,sill:0x7b766c,thick:.06});

/** Green store-room door, a brick post and the dark red house door. x is the middle, y the sill, d the plane of the doors. */
function doors(f,x,y,d,h=2.2){
  f.door({x:x-.86,y,w:1.12,h,look:'planks',color:0x3f7a53,frame:0x37694a,reveal:0,d});
  f.box(x-.3,x+.06,y-.6,y+h,d-.05,d+.12,brick);
  f.door({x:x+.74,y,w:1.36,h,look:'panel',color:[0x5c2329],frame:0x4b2023,reveal:0,d});
  f.panel(x+.84,x+1.02,y+1.15,y+1.75,0x8f9a98,d-.01);f.panel(x+.02,x+.3,y+h-.17,y+h-.05,0xe6e4dc,d+.02);
}

/** A stairwell of the north wall: brick piers, filling with four low windows, porch roof that runs past one side. */
function stairwell(f,c,{fill,flip,open=[]}){
  const p=DEEP,W=1.92,I=1.5,top=8.5;
  for(const e of [-1,1]){
    const [a,z]=e<0?[c-W,c-I]:[c+I,c+W];
    f.box(a,z,2.2,top,-.1,p,brick);
    // Below the porch roof the piers are thicker and stand on concrete feet.
    f.box(a-.09,z+.09,.3,2.24,-.1,p+.12,brick);f.box(a-.11,z+.11,-1.2,.3,-.1,p+.15,dado);
  }
  const wins=[[1,3.42],[-1,4.72],[1,6.02],[-1,7.3]];
  f.wall({a:c-I,b:c+I,y:2.2,Y:top,d:p-.12,skin:fill,holes:wins.map(([e,y],i)=>stairPane(c+e*.66,y,open.includes(i)))});
  f.panel(c-I,c+I,2.4,2.78,skin('worn',0x8d897c),p-.108); // damp above the porch roof
  doors(f,c,.02,p-.18);f.panel(c-I,c+I,2.2,2.32,brick,p-.17);
  // Roof of the stairwell, sagging a little to the front.
  f.box(c-W-.16,c+W+.16,top,top+.1,-.1,p+.24,0x8d8371,true);f.box(c-W-.2,c+W+.2,top+.1,top+.15,-.1,p+.29,DARK);
  const [l,r]=flip?[c-2.75,c+W+.05]:[c-W-.05,c+2.75];
  f.box(l,r,2.26,2.38,p-.16,p+1.15,skin('plaster',0xa9b1b2),true);f.box(l-.03,r+.03,2.38,2.42,p-.16,p+1.18,0x6f7472);
  f.quad([[c-I,2.42,p+.35],[c+I,2.42,p+.35],[c+I,2.62,p-.11],[c-I,2.62,p-.11]],skin('felt',0x6b6a62));
  f.steps({x:c+(flip?-.1:.1),w:4.5,y:.02,depth:1.75,d:p-.2,n:1,run:.32});
  const u=c+(flip?-1.72:1.72);f.lamp(u,top+.16,p);f.box(u-.02,u+.02,7.55,8.25,p,p+.1,0xd8d9d6);f.box(u-.14,u+.14,8.2,8.24,p,p+.1,0xd8d9d6);f.box(u-.14,u+.14,7.55,7.59,p,p+.1,0xd8d9d6);
}

/** A flake with six uneven corners, longer than high; `slant` tilts it. */
function flake(k,f,x,y,w,h,d,tint,slant=0){
  const r=k.random,q=[],turn=r();
  for(let i=0;i<6;i++){const a=(i+turn+(r()-.5)*.6)*Math.PI/3,e=.62+r()*.38,u=Math.cos(a)*w/2*e;q.push([x+u,y+Math.sin(a)*h/2*e+u*slant,d])}
  const dim=.88+r()*.12;
  f.quad([q[0],q[1],q[2],q[3]],tint,dim);f.quad([q[0],q[3],q[4],q[5]],tint,dim);
}
/**
 * Paint that came off in ragged islands [x,y,half width,half height,n]: big scraps in the middle that run into each other,
 * crumbs round them, now and then a thin split along a crack. `clear` lists windows as [x,y,w,h] that stay free.
 */
function peel(k,f,[x,y,w,h,n],d,tint=0xc9bfb6,clear=[]){
  const r=k.random;let u=x,v=y;
  for(let i=0;i<n;i++){
    const t=i/n,crack=r()<.16,a=crack?.22+r()*.3:.05+(1-t)*(.08+r()*r()*.26),b=crack?.02+r()*.025:a*(.35+r()*.75);
    if(!clear.some(([X,Y,W,H])=>Math.abs(u-X)<(W+a)/2+.07&&v+b>Y-.1&&v-b<Y+H+.05))flake(k,f,u,v,a,b,d+.008+i*.0003,tint,(r()-.5)*(crack?.5:.9));
    u=x+(u-x)*.5+(r()-.5)*w*1.9;v=y+(v-y)*.5+(r()-.5)*h*1.9;
  }
}

/** Dark runs of rain water down a wall, drawn out to a point at both ends. */
function streaks(k,f,a,b,y,Y,d,n,tint){
  const r=k.random;
  for(let i=0;i<n;i++){
    const u=a+(b-a)*r(),h=Math.min(Y-y,.5+r()*r()*3),v=y+(Y-y-h)*r(),w=.012+r()*.03,m=v+h*(.6+r()*.3),D=d+.01+i%5*.002;
    f.quad([[u,v,D],[u+w,m,D],[u+w*.2,v+h,D],[u-w,m,D]],tint,.95+r()*.07);
  }
}

/** Blind gable wall: 1.05 m wide strips at both ends lie back a little, the top follows the roof and has a metal cap. */
function gable(f,{skin:s,top,mid,foot=.75,plinth=dado,in:e=.13,ends=[1.05,1.05],y=foot}){
  const L=f.L,m=L/2,Y=u=>top+(mid-top)*(1-Math.abs(u-m)/m);
  const run=(a,b,d)=>{
    f.quad([[a,y,d],[b,y,d],[b,Y(b),d],[a,Y(a),d]],s);
    f.quad([[a,Y(a),d+.05],[b,Y(b),d+.05],[b,Y(b),-.45],[a,Y(a),-.45]],METAL,1,'flat');
    f.quad([[a,Y(a)-.07,d+.05],[b,Y(b)-.07,d+.05],[b,Y(b),d+.05],[a,Y(a),d+.05]],METAL,.9);
    f.quad([[b,EAVE-.3,-.42],[a,EAVE-.3,-.42],[a,Y(a),-.42],[b,Y(b),-.42]],s,.8);
    f.panel(a,b,-1.2,y,plinth,d-.04);f.quad([[a,y,d-.04],[b,y,d-.04],[b,y,d],[a,y,d]],s,.5,'flat');
  };
  const [a,b]=ends;run(0,a,-e);run(a,m,0);run(m,L-b,0);run(L-b,L,-e);
  for(const [u,v,q] of [[a,1,0],[L-b,-1,0]])f.quad([[u,-1.2,v>0?-e-.04:0],[u,-1.2,v>0?0:-e-.04],[u,Y(u),v>0?0:-e],[u,Y(u),v>0?-e:0]],s,.8,'d');
}

// Panes of the north wall from the ground up, columns from the east: kitchen, small room, small room, kitchen.
const NORTH_PANES=[
  [['plants','drapes'],'voile','lace','drapes', 'roller','dark','bright','voile', 'blind','blind','lace','lace'],
  ['dark','dark','voile','voile', 'roller','lace','blind','blind', 'bright','bright','blind','blind'],
  ['plants','dark','plants','blind', 'dark','bright','dark','lace', 'voile','voile','lace','lace']
];

function longWing(k){
  const n=k.wall(at(EAST,NORTH),at(YARD,NORTH)),r=k.random;
  // ---- yard side ----
  const holes=[];
  STAIRS.forEach((c,i)=>[-6.4,-3.58,3.58,6.4].forEach((o,j)=>SILL.forEach((y,v)=>{
    const wide=j===0||j===3,old=i===1&&j===1&&v===1;
    holes.push({x:c+o,y,w:wide?1.04:.72,h:1.3,bars:i===0&&j===0&&v===0?[.45]:[],reveal:.17,sill:0xc3c4c0,
      glass:NORTH_PANES[i][v*4+j],frame:old?0xb9b2a4:0xf3f3ef,thick:.06});
  })));
  const brickFrom=48.3;
  n.wall({a:.42,b:brickFrom,y:.62,Y:EAVE,skin:plaster,holes});
  n.panel(.3,n.L,-1.2,.66,dado,-.05);
  n.quad([[.42,.62,-.05],[brickFrom,.62,-.05],[brickFrom,.62,0],[.42,.62,0]],plaster,.5,'flat');
  // One flat has a green blind.
  n.panel(STAIRS[1]+3.58-.3,STAIRS[1]+3.58+.3,2.06,3.22,0x86a23f,-.176);
  // The heads of the insulation dowels show through the plaster as pale dots.
  for(let u=.9;u<brickFrom-.3;u+=.92)for(let v=1.15,i=0;v<9.3;v+=.78,i++){
    const x=u+(i%2)*.46+(r()-.5)*.1;
    if(r()<.5||holes.some(h=>Math.abs(h.x-x)<h.w/2+.12&&v>h.y-.12&&v<h.y+h.h+.1)||STAIRS.some(c=>Math.abs(c-x)<2.1)||[16.1,32.2].some(p=>Math.abs(p-x)<.3))continue;
    n.panel(x-.028,x+.028,v-.026,v+.026,0xe6dec6,.012);
  }
  // Rain has drawn dark runs down from the eaves and the sills.
  for(const h of holes)if(r()<.6)streaks(k,n,h.x-h.w*.45,h.x+h.w*.45,h.y-1.25,h.y-.05,0,3,0xcabf9c);
  for(let u=1;u<47;u+=3.2)if(!STAIRS.some(c=>u<c+2.1&&u+1.4>c-2.1))streaks(k,n,u,u+1.4,8.95,EAVE,0,4,0xcdc29f);
  n.box(0,.42,-1.2,9.95,-.3,.05,brick);n.box(-.03,.45,9.95,10.02,-.33,.09,METAL);
  for(const u of [16.1,32.2]){n.box(u-.17,u+.17,.55,EAVE,-.05,.05,brick);n.box(u-.15,u+.15,-1.2,.55,-.06,.0,dado)}
  STAIRS.forEach((c,i)=>{
    for(const e of [-1.66,1.66])n.box(c+e-.17,c+e+.17,8.5,EAVE,-.05,.045,brick);
    stairwell(n,c,{fill:i?yellow:pale,flip:i===2,open:i===0?[1,3]:i===2?[1]:[]});
  });
  for(let u=1.8;u<brickFrom;u+=2.75)if(!STAIRS.some(c=>Math.abs(c-u)<2.3))n.vent(u,.16,.26,.24,0x262a2b,-.05);
  n.panel(brickFrom,n.L,.62,EAVE,brick,.01);
  for(const u of [.5,16.2,32.32,48.42])n.pipe(u,-.15,9.45,METAL,.05);
  n.number(.92,2.62,'7A',.2);
  // ---- brick gable to the east ----
  gable(k.wall(at(EAST,SOUTH),at(EAST,NORTH)),{skin:brick,top:9.95,mid:10.4});
  // ---- garden side ----
  const s=k.wall(at(.2,SOUTH),at(EAST,SOUTH)),pitch=16.45;
  const rows=[
    [{a:.15,b:6.35,rows:[{front:'crimson',glazed:'brown'},{rails:'brown',flowers:[[.13,'pink',.75],[.43,'pink',.75],[.68,'pink',.7],[.88,'pink',.6]]},{rails:'grey',rust:1,flowers:[[.07,'red',.4],[.3,'red',.6],[.6,'mixed',.6],[.85,'red',.5]]}]},
     {a:6.6,b:9.65,back:'narrow',rows:[{front:'sheet'},{rails:'blue'},{rails:'grey',rust:1}]},
     {a:9.9,b:16.1,rows:[{front:'sheet',flowers:[[.72,'pink',1.1]]},{rails:'white',glazed:'part',span:[.42,1],dish:[[.05,1.5]]},{rails:'grey',rust:1,glazed:'pvc',span:[.1,1],dish:[[.04,1.5]]}]}],
    [{a:.35,b:6.35,rows:[{front:'ice'},{rails:'open',flowers:[[.22,'mixed',.5],[.7,'violet',1.1]]},{rails:'grey',rust:1}]},
     {a:6.6,b:9.65,back:'narrow',rows:[{front:'blue'},{rails:'maroon'},{rails:'blue'}]},
     {a:9.9,b:16.1,rows:[{front:'blue',flowers:[[.8,'red',.5]]},{rails:'brown'},{rails:'open'}]}],
    [{a:.35,b:6.35,rows:[{rails:'open'},{rails:'black'},{rails:'grey',rust:1}]},
     {a:6.6,b:9.65,back:'narrow',rows:[{front:'greywood'},{rails:'brown'},{rails:'grey'}]},
     {a:9.9,b:16.6,rows:[{front:'sheet'},{rails:'grey'},{rails:'grey',rust:1}]}]
  ];
  rows.forEach((bays,i)=>{
    const o=i*pitch;let end=o+(i?-.35:.12);
    for(const bay of bays){
      const a=o+bay.a,b=o+bay.b;
      s.box(end,a,.35,9.52,-1.3,.03,brick);s.box(Math.max(.12,end-.05),a+.05,-1.2,.35,-1.3,.05,dado); // the wall between two bays and its foot
      loggias(k,s,a,b,bay.rows,{back:bay.back});end=b;
    }
    if(i===2){s.box(end,s.L,.35,9.95,-1.3,.03,brick);s.box(end-.05,s.L,-1.2,.35,-1.3,.05,dado)}
  });
  // White bars in front of the ground floor loggia of the second section.
  const g0=pitch+.4,g1=pitch+6.3;
  for(let i=0;i<=16;i++){const u=g0+(g1-g0)*i/16;s.panel(u-.011,u+.011,2.16,3.62,0xd5d6d0,.03)}
  for(let i=0;i<6;i++)s.panel(g0,g1,2.35+i*.24,2.372+i*.24,0xd5d6d0,.034);
  for(const u of [.08,pitch+.02,2*pitch+.02])s.pipe(u,-.1,9.4,ZINC,.05);
  // ---- roof ----
  const box=[at(EAST-.35,NORTH),at(.2,NORTH),at(.2,SOUTH),at(EAST-.35,SOUTH)];
  k.gable(box,{eave:EAVE,ridge:10.12,over:.4,end:0,skin:roof,edge:0x55575a,soffit:0xcfc6ab});
  for(const [f,L] of [[n,n.L-1],[s,s.L]])f.box(.45,L,9.47,9.58,.36,.47,0x54585b,true); // gutters
  for(const u of [15.3,47.6])k.stack({at:n.world(u,-.75),dir:k.along(at(0,0),at(1,0)),l:1,w:.6,y:9.4,Y:10.18,skin:brick,cap:DARK});
  k.aerial(n.world(4.9,-1.6),9.6,1.7,.3);k.aerial(n.world(38.9,-1.4),9.6,1.5,.6);k.aerial(s.world(4.4,-2),9.6,2.2,.2);
}

/** The painted end of the long wing, the maroon balconies behind it and the concrete fin that closes them. */
function link(k){
  const w=k.wall(at(.2,1.1),at(.2,SOUTH)),L=w.L;
  w.panel(0,L,.75,9.62,red);w.panel(0,L,-1.2,.75,dado,-.04);w.box(L-1.05,L,.75,9.7,-.02,.13,red);w.box(L-1.05,L,-1.2,.75,-.04,.09,dado);
  w.box(0,L+.02,9.62,9.72,-.35,.2,0x54585b,true);w.pipe(2.5,-.1,9.55,ZINC,0);
  w.box(3.05,3.2,1.9,2.2,0,.08,WHITE);
  const back=k.wall(at(FIN+.25,1.1),at(.2,1.1)),W=back.L,front=1.35;
  back.wall({y:-1.2,Y:9.5,skin:cream,holes:FLOOR.map((y,i)=>({x:W*.42,y:y+.12,w:1.55,h:2.1,bars:[.58],glass:i?['drapes','voile']:['voile','dark'],reveal:.08,sill:false}))});
  FLOOR.forEach((y,i)=>{
    back.box(0,W-.02,y-.2,y,0,front,slab,true);
    if(i)rails(back,{x:W/2,y,w:W-.04,d:front,...RAILS.maroon,n:4});
    else back.parapet({x:W/2,y:y-.13,w:W-.04,h:1.13,skin:FRONTS.crimson.skin,d:front+.05,thick:.06});
    if(i)for(const [p,v] of [[.25,'red'],[.72,'mixed']])bloom(k,back,W*p,y+1.12,.6,front+.08,FLOWERS[v]);
  });
  back.box(0,W,9.4,9.56,-.3,front+.35,0x8b7f70,true);back.box(0,W+.1,9.56,9.62,-.3,front+.42,0x54585b);
  // Fin: a wall end of bare concrete whose top runs up out of the roof.
  const f=k.wall(at(FIN,-3.4),at(FIN,1.95)),e=k.wall(at(FIN+.25,1.95),at(FIN+.25,-3.4)),top=u=>9.7+Math.min(1,u/4.1)*1.15;
  for(const [a,b] of [[0,3.4],[3.4,4.1],[4.1,f.L]]){
    const y=a<3.4?9.3:-1.2;
    f.quad([[a,y,0],[b,y,0],[b,top(b),0],[a,top(a),0]],raw,a>4?.92:1);
    e.quad([[e.L-b,y,0],[e.L-a,y,0],[e.L-a,top(a),0],[e.L-b,top(b),0]],raw,.86);
    f.quad([[a,top(a),.03],[b,top(b),.03],[b,top(b),-.28],[a,top(a),-.28]],METAL,1,'flat');
  }
  streaks(k,f,3.5,5.3,-.4,10.2,0,60,0x96948f);f.panel(4.62,4.65,-1,10.6,0x8a8882,.02);
  k.wall(at(FIN,1.95),at(FIN+.25,1.95)).panel(0,.25,-1.2,top(9),raw,0);
}

function shortWing(k){
  // ---- garden side ----
  const s=k.wall(at(WEST,0),at(FIN,0)),L=s.L;
  s.box(0,.28,-1.2,9.95,-.3,.02,red);
  s.panel(.2,.29,.2,9.5,skin('peeling',0xd0b8ae),.03);
  loggias(k,s,.28,6.35,[{front:'timber',glazed:'wood'},{front:'cement',rust:1,frames:[0x6e4636],flowers:[[.1,'mixed',.5],[.33,'red',.6],[.52,'mixed',.7],[.72,'red',.5]]},{front:'steel',rust:1,wall:skin('plaster',0xb9b7b1)}],{back:'pair'});
  s.box(6.35,6.62,.35,9.52,-1.3,.03,brick);s.box(6.3,6.67,-1.2,.35,-1.3,.05,dado);
  loggias(k,s,6.62,L-.02,[{front:'greywood'},{front:'planks',rust:1},{front:'steel',rust:1}],{back:'pair'});
  s.quad([[L-.035,1.1,0],[L-.035,1.1,-1.24],[L-.035,9.2,-1.24],[L-.035,9.2,0]],skin('worn',0xdcd9cc),.95,'d'); // white end wall by the fin
  s.panel(L-.7,L,-1.2,.9,dado,-.9);s.quad([[L-.03,-1.2,0],[L-.03,-1.2,-1.3],[L-.03,1.1,-1.3],[L-.03,1.1,0]],raw,.9,'d');
  s.pipe(.4,-.1,9.4,ZINC,.04);s.pipe(L-.12,-.1,9.4,ZINC,.04);s.box(.3,L,9.47,9.58,.34,.45,0x54585b,true);
  s.box(L-1.2,L-.5,8,8.03,.05,.09,DARK);s.box(L-.53,L-.5,8,8.25,.05,.09,DARK);
  // ---- west: loggias, a grey bay, the red gable. d=0 is the red wall. ----
  const w=k.wall(at(WEST,END),at(WEST,0)),B=5.95,G=9.25,back=-.95,bay=-.12;
  const old={rails:'old',rust:1};
  loggias(k,w,.3,B,[{front:'cement'},{front:'ochre'},old],{back:'pair',d:back});
  w.box(0,.3,.5,9.9,back-1.3,back+.03,brick);w.box(-.02,.34,-1.2,.5,back-1.3,back+.06,dado);
  w.box(.3,B,9.47,9.57,back+.36,back+.47,0x54585b,true);w.pipe(.12,-.2,9.42,ZINC,back+.03);
  // Aluminium panes that slide in front of the middle loggia.
  w.glazing({x:(.3+B)/2,w:B-.32,y:4.92,h:1.42,d:back-.02,bars:6,frame:0xb9bdbc,glass:['voile','dark','bright','bright','dark'],thick:.028});
  w.box(.3,B,5.27,5.3,back,back+.05,0x8d8f8d);
  // Scraps of cladding left behind the boards of the upper railing.
  for(const [p,v] of [[.06,.8],[.42,1.1],[.8,1.3]])w.panel(.3+(B-.3)*p,.3+(B-.3)*p+v,6.75,7.5,skin('boards',p>.5?0xc6a968:0xa79a7c),back+.02);
  w.box(B,B+.36,-1.2,EAVE,back-1.3,bay+.02,brick);
  const pane=(x,y,v)=>({x,y:y-.02,w:.74,h:1.26,bars:[],reveal:.16,sill:0xb4b8b8,frame:0xf1f1ed,...v});
  w.wall({a:B+.36,b:G,y:.55,Y:EAVE,d:bay,skin:grey,holes:SILL.map((y,i)=>pane(B+1.75,y,{glass:['drapes','lace','bright'][i]}))});
  for(const [a,b] of [[B+.5,B+1.3],[B+2.2,G-.05]])streaks(k,w,a,b,.6,9.4,bay,34,0xb8bcbf);
  for(const y of SILL)streaks(k,w,B+1.4,B+2.1,y-1.1,y-.06,bay,9,0xacb0b2);
  w.panel(B+.36,G,-1.2,.57,dado,bay-.05);
  w.pipe(B+.42,-.2,9.35,ZINC,bay+.02);
  w.box(B-.15,G,EAVE,EAVE+.1,back-1,bay+.4,0xb0a892,true);w.box(B-.2,G,EAVE+.1,EAVE+.18,back-1,bay+.48,0x4c4f52,true);
  const R=w.L-1.05,top=10.02;
  w.wall({a:G,b:R,y:.62,Y:top,skin:red,holes:SILL.map((y,i)=>pane(G+1.42,y,{glass:['dark','plants','bright'][i],sill:0x8f9799}))});
  w.box(R,w.L,.62,top+.12,-.3,.13,red);
  w.panel(G,w.L,-1.2,.64,dado,-.05);w.quad([[G,.62,-.05],[w.L,.62,-.05],[w.L,.62,0],[G,.62,0]],red,.5,'flat');
  w.quad([[G,.62,-.3],[G,.62,0],[G,top,0],[G,top,-.3]],red,.8,'d');
  w.box(G,R,top,top+.05,-.4,.05,METAL,true);w.box(R-.02,w.L+.04,top+.12,top+.17,-.4,.18,METAL,true);
  w.panel(G,w.L,9.3,top+.1,red,-.35,.8);
  const glass=SILL.map(y=>[G+1.42,y,.74,1.26]);
  for(let i=0,r=k.random;i<46;i++){const u=G+2.2+r()*(R-G-2.4),q=.03+r()*r()*.13;flake(k,w,u,1+r()*8.5,q*(1+r()*1.4),q*.7,.011,0xc9bfb6,(r()-.5)*.8)}
  // Islands as they sit on the real gable: down the northern edge, high in the middle, along the foot.
  for(const p of [[G+.42,8.3,.24,.55,42],[G+.4,7.35,.2,.4,30],[G+.5,6.5,.32,.17,24],[G+2.35,8.75,.3,.14,9],[G+2.5,6.2,.35,.3,10],
    [G+4.7,8.45,.45,.2,24],[G+4.75,7.7,.26,.5,36],[G+5.5,9.2,.25,.4,9],[G+5.3,5.6,.5,.35,14],[G+6.6,4.6,.7,.5,28],[G+7.3,3.1,.4,.4,14],[G+3.3,3.4,.4,.5,9],
    [G+.5,.92,.25,.16,10],[G+2.3,.95,.32,.2,16],[G+4.1,.86,.75,.13,32],[G+6.1,.9,.9,.17,40],[G+6,2.1,.5,.2,12]])peel(k,w,p,0,undefined,glass);
  // ---- brick gable to the north ----
  const n=k.wall(at(YARD-.75,END),at(WEST-back,END));
  gable(n,{skin:brick,top:9.95,mid:10.35,foot:.55});
  n.box(1.4,n.L-1.6,-1.2,.62,-.02,.07,skin('concrete',0xa9a59a));n.number(.5,2.45,'7A',.22,-.13);
  // ---- yard side: tower, stairwell, balconies. d=0 is the front of the tower, F of the balconies. ----
  const e=k.wall(at(YARD,NORTH),at(YARD,END)),T=3.25,P=6.05,Q=6.4,F=-.75,face=-1.2,D=face-.02;
  const seen=y=>({x:1.72,y:y-.03,w:.86,h:1.22,bars:[],reveal:.13,sill:0x8d8a80,frame:0xeeeeea,lintel:{h:.17,skin:skin('concrete',0xb7b2a6),over:.3}});
  e.wall({a:0,b:T,y:.95,Y:8.9,skin:brick,holes:[{...seen(SILL[0]),glass:'voile'},{...seen(SILL[1]),glass:['room'],frame:0xa9a395},{...seen(SILL[2]),glass:'dark'}]});
  e.panel(0,T,-1.2,.95,skin('concrete',0xb3afa5),0);
  e.wall({a:0,b:T,y:8.9,Y:10.5,skin:skin('worn',0xb3afa4),holes:[]});
  const side=k.wall(e.world(T,0),e.world(T,-3.2));
  side.panel(0,3.2,.95,10.5,brick,0);side.panel(0,3.2,-1.2,.95,dado,0);
  for(const g of [k.wall(e.world(0,-3.2),e.world(0,0)),k.wall(e.world(T,-3.2),e.world(0,-3.2))])g.panel(0,g.L,9.3,10.5,brick,0);
  e.box(-.04,T+.05,10.5,10.57,-3.25,.05,METAL,true);
  // Stairwell between tower and balconies, a low roof half way up its last storey.
  e.wall({a:T,b:P,y:2.35,Y:8.3,d:face,skin:yellow,holes:[[1,3.35],[-1,4.68],[1,6.0],[-1,7.3]].map(([q,y],i)=>stairPane((T+P)/2+q*.55,y,i%2))});
  e.panel(T,P,2.42,2.62,skin('worn',0x9b9482),face+.012);
  doors(e,(T+P)/2-.02,.08,face-.03);
  e.box(T-.02,P,8.3,8.4,face-1,face+.85,0xc6bfae,true);e.box(T-.3,P+.05,8.4,8.47,face-1,face+.95,0x565a5b,true);
  e.panel(T,P,8.4,9.6,skin('plaster',0xcfc3a0),face-.75);
  e.box(T-.65,P+.02,2.3,2.42,face-.1,face+1.65,skin('plaster',0xa9b1b2),true);e.box(T-.68,P+.02,2.42,2.46,face-.1,face+1.68,0x6f7472);
  e.steps({x:(T+P)/2,w:P-T,y:.06,depth:1.75,d:D,n:1,run:.35});
  const North=e.L-.35;
  loggias(k,e,Q,North,[{front:'timber'},{front:'weathered',panes:['voile']},{front:'mauve'}],{back:'yard',wall:yellow,d:F});
  e.glazing({x:Q+2.05,w:2.75,y:7.72,h:1.45,d:F-.03,bars:4,frame:0xe2e4de,glass:['voile','dark','voile'],thick:.07});
  e.glazing({x:Q+4.55,w:1.85,y:7.72,h:1.45,d:F-.03,bars:3,frame:0xe2e4de,glass:['bright','voile'],thick:.07});
  for(const [a,b] of [[Q,Q+.67],[Q+5.48,North]])e.panel(a,b,7.7,9.2,skin('planks',0x45372f),F-.05);
  e.box(P,Q,.4,9.75,F-1.6,F+.04,brick);e.box(P-.03,Q+.03,-1.2,.4,F-1.6,F+.06,dado);
  e.box(P,Q,9.75,10.12,F-.5,F+.04,brick);e.box(P-.04,Q+.04,10.12,10.18,F-.54,F+.08,DARK);
  e.box(North,e.L-.02,.4,9.95,F-1.6,F+.02,brick);e.box(North-.03,e.L-.02,-1.2,.4,F-1.6,F+.05,dado);
  e.pipe(Q-.12,-.1,8.3,ZINC,F+.05);e.pipe(North+.08,-.1,9.4,ZINC,F+.03);
  e.box(Q-.1,North+.2,9.47,9.58,F+.34,F+.45,0x54585b,true);
  // Red shed in the corner: doors to the north, a rose over the end by the downpipe.
  const X=2.15,Z=NORTH-2.75,shed=k.wall(at(X,NORTH),at(X,Z)),gate=k.wall(at(X,Z),at(YARD,Z)),H=2;
  shed.panel(0,shed.L,-1,H-.1,skin('sheet',0x93323a),0);
  gate.panel(0,gate.L,-1,H,0x3b2a27,0);gate.door({x:gate.L/2,y:.02,w:1.5,h:1.8,leaves:2,color:0x55403a,frame:0x33231f,reveal:0,d:.03});
  shed.quad([[0,H-.12,.1],[shed.L+.1,H-.12,.1],[shed.L+.1,H+.22,YARD-X],[0,H+.22,YARD-X]],skin('sheet',0x93434a),1,'d');
  for(let i=0,r=k.random;i<40;i++){
    const u=.1+Math.pow(r(),1.4)*2.5,v=.5+Math.pow(r(),.6)*(3-u*.55),q=.06+r()*.09,z=v>1.9?-r()*1:.02+r()*.14;
    shed.box(u-q,u+q,v,v+q*1.6,z,z+.14,i%3===0?0xa83342:skin('leaves',0xd5dbc6),v>1.9);
  }
  // ---- roof: the red gable carries a flat part, the brick gable a low ridge. ----
  const step=-8.48,mid=NORTH-6.2,V=YARD-.75;
  k.slab([at(WEST+.3,.42),at(YARD-.1,.42),at(YARD-.1,step),at(WEST+.3,step)],{y:EAVE,t:.12,skin:roof,edge:0x55575a,rise:[0,0,.4,.4]});
  k.slab([at(WEST+.3,step),at(YARD-1.7,step),at(YARD-1.7,mid),at(WEST+.3,mid)],{y:EAVE,t:.14,skin:roof,edge:0x77756e});
  const seam=k.wall(at(YARD,step),at(WEST+.3,step));seam.panel(0,seam.L,EAVE-.2,EAVE+.42,brick);
  k.gable([at(WEST-back,mid),at(WEST-back,END+.35),at(V,END+.35),at(V,mid)],{eave:EAVE,ridge:10.02,over:.4,end:0,skin:roof,edge:0x55575a,soffit:0xcfc6ab,gables:brick});
  k.stack({at:at(-1.9,-9.3),dir:k.along(at(0,0),at(1,0)),l:1.1,w:.5,y:9.6,Y:10.45,skin:brick,cap:DARK});
}

export const houses=[{
  id:627441578,
  doors:STAIRS.map(c=>[EAST-c-.74,NORTH-DEEP]).map(([s,t])=>[...at(s,t),S,-C]).concat([[...at(YARD-1.2,NORTH-4.65-.74),C,S]]),
  build(k){longWing(k);link(k);shortWing(k)}
}];
