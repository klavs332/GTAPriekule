// Liepājas iela 11A and 11B, the two houses past the bend of the street. Sizes were read off street views.
// 11B: three storeys of red brick with loggias to the field and pebble-dash panels to the yard.
// 11A: two storeys of worn plaster between piers of white silicate brick.
import {skin} from './block-kit.js';

const WHITE=0xf0f0ec,OLD=0xd9d8d0,ZINC=0x767d80,DARK=0x2c2a28;

// ---- small parts that the kit does not have ----

/** Old wooden window: small lights along the top, larger panes under them. */
function oldWindow(f,o){
  const {x,y,w,h,d=0,lights=2,panes:n=1,frame=OLD,reveal=.12}=o,m=y+h*.72;
  f.window({glass:'lace',...o,frame,reveal,bars:Array.from({length:n-1},(_,i)=>(i+1)/n),vents:[]});
  const D=d-reveal+.004;
  f.panel(x-w/2+.05,x+w/2-.05,m-.03,m+.03,frame,D);
  for(let i=1;i<lights;i++){const u=x-w/2+w*i/lights;f.panel(u-.025,u+.025,m,y+h-.05,frame,D)}
}
/** Front of steel bars in square frames, each with the bowed cross that all the loggias of 11B share. */
function ironwork(f,a,b,y,Y,d,col,sheet){
  const n=3,w=(b-a)/n,t=.022;
  if(sheet!==undefined)f.panel(a,b,y+.03,Y,sheet,d-.04);
  for(let i=0;i<n;i++){
    const l=a+i*w+.02,r=a+(i+1)*w-.02,m=(l+r)/2,q=(y+Y)/2;
    f.panel(l,r,y+.05,y+.085,col,d);f.panel(l,r,Y-.035,Y,col,d);
    for(const u of [l,l+w*.16,r-w*.16,r])f.panel(u-t/2,u+t/2,y+.05,Y,col,d+.003);
    const L=l+w*.2,R=r-w*.2,line=(u,v,U,V)=>f.quad([[u-t,v,d+.008],[u+t,v,d+.008],[U+t,V,d+.008],[U-t,V,d+.008]],col);
    line(L,y+.09,m-.07,q);line(m-.07,q,L,Y-.04);line(R,y+.09,m+.07,q);line(m+.07,q,R,Y-.04);
    f.panel(m-.08,m+.08,q-.05,q+.05,col,d+.012);
  }
}
/** Triangular attic light with its frame. The right angle is at u=a, the point at u=b. */
function attic(f,a,b,y,Y,d,frame){
  const s=Math.sign(b-a),tri=(e,D,col)=>{
    const p=[[a+s*e,y+e,D],[b-s*e*2.4,y+e,D],[a+s*e,Y-e*2,D]];if(s<0)p.reverse();f.quad([...p,p[2]],col);
  };
  tri(0,d,frame);tri(.07,d+.012,0x4b5a62);
  const m=a+(b-a)*.42;f.panel(m-.02,m+.02,y+.05,y+(Y-y)*.56,frame,d+.02);
}
/** Black steel sign like a capital I that marks the first staircase. */
function mark(f,x,y,h=.46,d=0){
  f.box(x-.03,x+.03,y,y+h,d,d+.04,DARK);for(const v of [y,y+h-.05])f.box(x-.15,x+.15,v,v+.05,d,d+.05,DARK);
}
/** Walls that run from the front of f at depth D back to d: [facing left, facing right]. */
const cheeks=(k,f,a,b,d,D)=>[k.wall(f.world(a,d),f.world(a,D)),k.wall(f.world(b,D),f.world(b,d))];
/** Corbelled brick courses under the eaves, with the small square vents below them. */
function cornice(f,a,b,y,brick,d=0,step=.075){
  for(let i=0;i<3;i++)f.box(a,b,y+.3+i*.19,y+.43+i*.19,d,d+step*(i+1),{...brick,dim:.94-.05*i},true);
  for(let u=a+.85;u<b-.3;u+=1.35)f.panel(u-.07,u+.07,y+.09,y+.2,0x33211c,d+.006);
}
/** Creeper as many small overlapping leaves of wall, so that its outline is ragged. */
function creeper(k,f,x,y,w,h,d,n){
  const s=[skin('leaves',0xccd2b2),skin('leaves',0xa9b492),skin('leaves',0xe2e6c6)];
  for(let i=0;i<n;i++){
    const r=k.random,e=.16+r()*.26,g=.16+r()*.28,u=x+(r()-.5)*(w-e),v=y+r()*(h-g)*(1-.35*(2*(u-x)/w)**2),D=d+.05+r()*.2,t=(r()-.5)*.24;
    f.quad([[u-e/2,v+t,D],[u+e/2,v-t,D+.07],[u+e/2+t*.6,v+g,D+.02],[u-e/2+t*.6,v+g+t*.5,D-.04]],s[i%3],.8+r()*.25);
  }
}

/** Patch where paint or plaster has come off: ragged scraps of another colour, flat on the wall. */
function flake(k,f,x,y,w,h,s,d=.006){
  const r=k.random,n=8+Math.round(w*h*17);
  for(let i=0;i<n;i++){
    const e=.06+r()*Math.min(.34,w*.45),g=.04+r()*Math.min(.19,h*.45),u=x+(r()-.5)*(w-e),v=y+(r()-.5)*(h-g)-g/2,j=()=>(r()-.5)*.09,D=d+i*.0004;
    f.quad([[u-e/2+j(),v+j(),D],[u+e/2+j(),v+j(),D],[u+e/2+j(),v+g+j(),D],[u-e/2+j(),v+g+j(),D]],s);
  }
}
/** Aerial of thin rods; the boom points along u. */
function aerial(f,u,d,y,h){
  const c=0x5b6062;f.box(u-.02,u+.02,y,y+h,d-.02,d+.02,c,true);f.box(u-.7,u+.5,y+h-.32,y+h-.3,d-.01,d+.01,c,true);
  for(let i=0;i<6;i++)f.box(u-.66+i*.22,u-.645+i*.22,y+h-.315,y+h-.3,d-.42+i*.03,d+.42-i*.03,c,true);
}

// ---- 11B ----

const BRICK=skin('redbrick',0xe08a70),BRICK2=skin('redbrick',0xd07b64),PEBBLE=skin('pebble',0xf2e8d6),
  BASE=skin('plaster',0xb8ab95),SLAB=skin('concrete',0xe8e2ce),SLATE=skin('slate',0xb4b2aa),SEAM=0x6b614f;
const LEFT=.4,RIGHT=32.72,BAYS=[[6.85,10.5],[22.62,26.27]],MID=16.56;

/**
 * The loggias to the field, seen from outside: from u to U, the staircase bay on side s (1 is right). Three flats each,
 * from the ground up: rail and iron colours, sheet behind the iron, glazing, plants.
 */
const LOGGIAS=[
  {u:1.05,U:6.72,s:1,flats:[
    {rail:0xdcdad2,iron:0xb9b6ab,door:'dark'},
    {rail:0x8d3f35,iron:0x7c4a3f,door:'voile'},
    {rail:0x63554c,iron:0x6e6153,posts:[2.95,4.95],door:'voile',plant:true}]},
  {u:10.68,U:16.35,s:-1,flats:[
    {rail:0x4a2a24,iron:0x55402f,glazed:{bars:8,rows:[.36],frame:0x512e28,glass:['room','bright','dark','bright','bright','dark','bright','dark']}},
    {rail:0x7a6a55,iron:0x8a8270,sheet:0x756f5e,glazed:{bars:7,rows:[.4],frame:0x8f5a33,glass:['drapes','voile','dark','voile','voile','bright','voile']}},
    {rail:0x86837b,iron:0xaeaa9e,sheet:0x8a867b,glazed:{bars:7,rows:[.62],frame:0x4e4f51,glass:['dark','bright','room','room','dark','bright','dark']}}]},
  {u:16.77,U:22.44,s:1,flats:[
    {rail:0xe4e6e6,iron:0xb9c4c8,flowers:[[17.6,1.12],[21.3,1.1]],door:'dark'},
    {rail:0xa9a89f,iron:0x99988c,sheet:0x8f8d80,glazed:{bars:10,rows:[.38],frame:0xb9bdbb,glass:['voile','bright','voile','voile','dark','voile','bright','voile','dark','voile']}},
    {rail:0xe2e2dd,iron:0xd0cfc8,flowers:[[20.3,1.1],[21.9,1.1]],wide:'drapes',door:'voile'}]},
  {u:26.4,U:32.07,s:-1,flats:[
    {rail:0xcfcdc4,iron:0x5b4b3f,door:'voile'},
    {rail:0x9ba0a0,iron:0x8d9190,sheet:0x5f6260,glazed:{bars:8,rows:[.36],frame:0x9fabb3,glass:['bright','voile','bright','dark','bright','room','bright','dark']}},
    {rail:0xe8e8e4,iron:0xb4b1a6,flowers:[[27.2,.5],[28.2,.5]],door:'voile'}]}
];
const FLOORS=[1.3,4.1,6.95];

function fieldSide(k,f){
  const holes=[],b=.3;
  for(const {u,U,s,flats} of LOGGIAS){
    const x=(u+U)/2,w=U-u,at=v=>s>0?u+v:U-v;
    FLOORS.forEach((y,i)=>{
      const o=flats[i],back=[];
      if(!o.glazed){
        back.push({x:at(1.2),y:y+.72,w:2.15,h:1.48,bars:o.wide?[.62]:[.25,.5,.75],frame:WHITE,glass:o.wide??(i===1?'voile':['dark','voile','dark','voile']),reveal:.06},
          {x:at(3.85),y:y+.04,w:.72,h:2.16,bars:[],vents:[[0,.62]],frame:WHITE,glass:o.door==='dark'?'room':'dark',reveal:.05,sill:false},
          {x:at(4.65),y:y+.72,w:.86,h:1.48,bars:[],frame:WHITE,glass:o.door,reveal:.05});
      }
      holes.push({kind:'loggia',x,w,y,h:[2.55,2.6,2.65][i],depth:1.2,back:{skin:PEBBLE,holes:back},sides:BRICK,ceiling:0xb9b2a0,floor:0x857f72});
    });
    // Open space under the lowest slab, down to the plinth.
    holes.push({kind:'loggia',x,w,y:-1.2,h:2.28,depth:.95,back:{skin:BASE},sides:BASE,ceiling:0x6f695d,floor:0x5d584d});
  }
  f.wall({a:LEFT,b:RIGHT,y:-1.2,Y:10.86,skin:BRICK,holes});
  f.panel(LEFT,1.05,-1.2,1.1,BASE,.012);f.panel(32.07,RIGHT,-1.2,1.1,BASE,.012);f.panel(16.35,16.77,-1.2,1.1,BASE,.012);
  f.box(16.36,16.76,1.1,10.6,0,.12,BRICK2);
  cornice(f,LEFT,BAYS[0][0],9.86,BRICK2,0,.06);cornice(f,BAYS[0][1],16.35,9.86,BRICK2,0,.06);
  cornice(f,16.77,BAYS[1][0],9.86,BRICK2,0,.06);cornice(f,BAYS[1][1],RIGHT,9.86,BRICK2,0,.06);

  for(const {u,U,s,flats} of LOGGIAS){
    const cut=s>0?U-2.32:u+2.32,[ba,bb]=s>0?[u,cut]:[cut,U],[ia,ib]=s>0?[cut,U]:[u,cut];
    f.box(u,U,9.6,9.84,0,.035,SLAB,true);
    FLOORS.forEach((y,i)=>{
      const o=flats[i],top=y+1.03;
      // Front edge of the slab: plain above, ribbed below, with rust from the drain holes.
      f.box(u,U,y-.24,y,-.02,.05,SLAB,true);f.panel(u,U,y-.24,y-.13,skin('corrugated',0xd6cfba),.056);
      f.box(ba,bb,y,y+.8,-.14,0,BRICK);
      // The brick front is notched under its rail.
      for(const [a,b] of [[0,.2],[.92,1.22],[1.95,2.25],[2.98,3.35]])f.box(ba+a,Math.min(bb,ba+b),y+.8,y+.99,-.14,0,BRICK);
      for(const v of [.95,2.35])f.panel(ba+v-.07,ba+v+.07,y+.02,y+.07,0x38241e,.006);
      ironwork(f,ia,ib,y,y+.99,-.03,o.iron,o.sheet);
      f.box(u,U,top,top+.055,-.12,.015,o.rail,true);
      if(o.glazed)f.glazing({x:(u+U)/2,y:top+.05,w:U-u,h:1.52-.05*(i===0?1:0),d:-.05,...o.glazed});
      for(const p of o.posts||[])f.box(p-.04,p+.04,top,y+2.65,-.1,-.02,0x5f5a54);
      if(o.posts)f.box(u,U,y+2.5,y+2.56,-.1,-.03,0x5f5a54,true);
      for(const [x,h] of o.flowers||[])f.flowers(x,y+h+.05,.75,0,i===0?[0x7a4a9a,0xc23a5a,0xd86a9a]:[0xd8607f,0xe08aa4,0xc23a3a]);
      if(o.plant)creeper(k,f,5.6,y+1.2,.8,.9,-.75,10);
    });
  }
  // Doors and pits of the cellar.
  for(const [a,z] of [[4.2,5.65],[13.9,15.35]])f.box(a,z,-1.2,.32,-.7,-.05,SLAB);
  f.panel(29.1,30.0,-.5,.62,0x4b2f28,-.93);f.panel(30.6,31.4,-.3,.35,0x1f1d1b,-.93);f.panel(27.2,27.45,.35,.6,DARK,-.93);
  f.panel(12,12.2,.4,.62,DARK,-.93);

  [[6.72,10.68],[22.44,26.4]].forEach(([l,r],i)=>{
    const m=(l+r)/2,x=m+.55,glass=[['lace','voile','voile'],['dark','bright','voile']][i];
    const wins=[2.08,4.95,7.75].map((y,j)=>({x,y,w:1.12,h:1.44,bars:i&&j===1?[.66]:[],frame:WHITE,glass:glass[j],reveal:.1,sill:0xd9d7d0}));
    f.wall({a:l,b:r,y:1.1,Y:10.86,skin:BRICK,d:b,holes:wins});f.panel(l,r,-1.2,1.1,BASE,b);
    for(const w of cheeks(k,f,l,r,-.1,b)){w.panel(0,w.L,1.1,10.86,BRICK,0,.9);w.panel(0,w.L,-1.2,1.1,BASE,0,.9)}
    for(const w of wins){
      f.box(x-.8,x+.8,w.y+1.53,w.y+1.7,b,b+.03,0xc9c2ae,true);
      f.box(x-.66,x+.66,w.y-.14,w.y-.04,b,b+.06,skin('redbrick',0xa05a48),true);
    }
    for(const u of [m-.75,m+.62])f.panel(u-.07,u+.07,10.02,10.15,0x33211c,b+.006);
    // Its own small roof, with the attic light in the right half of the gable.
    k.gable([f.world(r,b),f.world(r,-3.1),f.world(l,-3.1),f.world(l,b)],{eave:10.86,ridge:12.36,over:.3,end:.28,t:.1,skin:SLATE,edge:0x5b4b43,soffit:0x54463e,gables:BRICK});
    attic(f,m+.06,m+1.2,11.15,12.08,b+.02,0x8a9294);
    f.pipe(l-.12,.35,10.45,0x6e7679);f.pipe(r+.12,.35,10.45,0x6e7679);
  });

  f.dish(6.2,3.05,.02,.42);f.dish(23.1,4.72,b,.5);f.dish(31.2,4.62,0,.4);
  // The creeper of the ground floor flat: two columns, a bush between them and a garland under the slab.
  creeper(k,f,17.0,-.5,.9,4.9,0,170);creeper(k,f,18.7,-.5,2.5,2.6,.1,230);creeper(k,f,18.6,3.75,2.6,.6,.02,44);
  creeper(k,f,22.55,-.5,.95,5.7,.2,200);creeper(k,f,23.1,3.5,1,1.2,b,40);
  creeper(k,f,9.4,-.6,1,1.4,b+.1,16);creeper(k,f,25.4,-.6,1.3,.8,b+.1,14);
}

// Windows of the yard side by column: [middle, width] and what each floor has, from the ground up.
const YARD=[
  [2.55,1.05,[{old:3,glass:'drapes'},{bars:[.3],glass:['voile','bright']},{bars:[],glass:'lace'}]],
  [4.72,.75,[{bars:[],glass:'voile'},{bars:[],glass:'dark'},{bars:[],glass:'roller'}]],
  [12.42,.75,[{old:2,glass:'voile',frame:WHITE},{bars:[],glass:'voile'},{bars:[],glass:'voile'}]],
  [14.72,1.05,[{old:2,glass:'lace'},{bars:[],glass:'dark'},{bars:[],glass:'voile'}]],
  [18.38,1.02,[{old:3,glass:'drapes',frame:WHITE,box:true},{bars:[],glass:'dark'},{bars:[],glass:'blind'}]],
  [20.62,.75,[{bars:[],glass:'roller',box:true},{bars:[],glass:'voile'},{bars:[],glass:'bright'}]],
  [28.42,.75,[{old:2,glass:'lace'},{bars:[],glass:'voile'},{old:2,glass:'lace'}]],
  [30.68,1.05,[{old:3,glass:'lace'},{bars:[],glass:'drapes'},{old:3,glass:'lace'}]]
];

function yardSide(k,f){
  const rows=[2.38,5.18,7.9],b=.6,holes=[];
  f.panel(LEFT,RIGHT,-1.2,1.05,BASE);
  for(const [x,w] of YARD)for(const y of rows)holes.push({kind:'open',x,w,y,h:1.4});
  f.wall({a:LEFT,b:RIGHT,y:1.05,Y:9.95,skin:PEBBLE,holes});
  for(const [x,w,flats] of YARD)flats.forEach((o,i)=>{
    const spec={x,w,y:rows[i],h:1.4,wall:PEBBLE,frame:WHITE,sill:i?0xd7d8d4:0x8f9494,...o};
    if(o.old)oldWindow(f,{...spec,frame:o.frame??OLD,lights:o.old,reveal:.12});else f.window(spec);
    if(o.box)f.flowers(x+.1,rows[i]+.06,.75,.02,[0xc23a3a,0xd86a9a,0x8a5ab0]);
  });
  // Joints between the panels: a dark groove and the mortar smeared along it.
  const runs=[[.95,6.85],[10.5,16.36],[16.76,22.62],[26.27,32.17]];
  for(const [a,z] of runs){
    for(const y of [1.05,2.3,3.86,5.1,6.66,7.82,9.36]){f.panel(a,z,y-.018,y+.018,SEAM,.006)}
    for(const [y,Y] of [[2.3,3.86],[5.1,6.66],[7.82,9.36]])for(const u of [a+.42,(a+z)/2+.05,z-.42])f.panel(u-.011,u+.011,y,Y,0x8a7f6b,.005);
  }
  f.panel(20.3,22.6,9.32,9.43,0xd5d0c4,.009);f.panel(18.6,20.8,9.86,9.94,0xcfc8ba,.009); // old repairs
  for(const x of [2,4.75,11.75,14.75,18.0,21.1,28.35,31.1]){f.panel(x-.14,x+.14,.53,.84,0x6a4a3e,.006);f.panel(x-.095,x+.095,.575,.795,0x231c1a,.012)}
  f.wall({a:LEFT,b:RIGHT,y:9.95,Y:10.86,skin:BRICK2});
  for(const [a,z] of runs)cornice(f,a,z,9.95,BRICK2);
  // Brick piers at the ends and in the middle. They start a little above the ground on a block of the plinth.
  for(const [a,z,y] of [[LEFT,.95,.85],[16.36,16.76,1],[32.17,RIGHT,.85]]){
    f.box(a,z,y,a===16.36?10.75:10.86,0,.25,BRICK,true);f.box(a+.03,z-.03,-1.2,y,0,.2,BASE);
  }

  BAYS.forEach(([l,r],i)=>{
    const m=(l+r)/2,x=m+.62,Y=12.1,wins=[4.5,6.72,9.4].map((y,j)=>({x,y,w:.78,h:.95,bars:[],frame:j===0?OLD:0xc9c7bf,glass:i?'room':'stair',reveal:.12,sill:0x7d8182}));
    f.wall({a:l,b:r,y:-1.2,Y,skin:BRICK,d:b,holes:wins});
    for(const w of cheeks(k,f,l,r,-2.2,b))w.panel(0,w.L,-1.2,Y,BRICK,0,.86);
    for(const w of wins){f.box(x-.66,x+.62,w.y+1.05,w.y+1.21,b,b+.03,0xc9c2ae,true);f.box(x-.5,x+.5,w.y-.16,w.y-.05,b,b+.07,skin('redbrick',0xa05a48),true)}
    k.gable([f.world(l,b),f.world(l,-4.9),f.world(r,-4.9),f.world(r,b)],{eave:Y,ridge:13.86,over:.36,end:.32,t:.1,skin:SLATE,edge:0x4b4541,soffit:0x57483f,gables:BRICK});
    attic(f,m+.06,m+1.2,12.4,13.5,b+.02,0xa8aca8);
    // Downpipes in both corners; they swing round the eaves of the bay.
    for(const [u,s] of [[l-.12,-1],[r+.12,1]]){
      f.pipe(u,.1,10.2,0x7d868b,.02);f.box(u-.05,u+.05,10.2,10.32,.06,.5,0x7d868b,true);f.box(u-.05,u+.05,10.32,11.75,.42,.52,0x7d868b,true);
      f.box(u-.05-(s>0?.1:0),u+.05+(s<0?.1:0),11.68,11.78,.4,.54,0x7d868b,true);
    }
    porch(k,f,l-.05,r+.1,i);
  });
}

/** Brick porch with a stepped gable of its own in front and slate behind it. */
function porch(k,f,l,r,i){
  const b=.6,D=1.95,m=(l+r)/2,fl=.22,ox=r-1.42,ow=1.15,top=2.68;
  const paint=i?0xb98048:0x4a3026;
  f.wall({a:l,b:r,y:-1.2,Y:3.1,skin:BRICK,d:D,holes:[{kind:'loggia',x:ox,w:ow,y:fl,h:top-fl,depth:1.1,sides:BRICK,ceiling:0x9d968a,floor:0xa19b8f,
    back:{skin:BRICK2,holes:[{kind:'door',x:ox-.02,w:.98,y:fl,h:2.1,look:'planks',color:paint,frame:paint,reveal:.03}]}}]});
  if(i)f.panel(ox-.12,ox+.1,1.25,2.02,0x3a3a36,D-1.13);
  const [left,right]=cheeks(k,f,l,r,b,D);
  left.wall({y:-1.2,Y:3.1,skin:BRICK});
  // The side to the south-west has a tall light: a ladder of small panes at the first staircase, a pale board at the second.
  right.wall({y:-1.2,Y:3.1,skin:BRICK,holes:[i?{kind:'door',x:.78,w:.62,y:.12,h:2.4,look:'planks',color:0xd9b295,frame:0xb98a62,reveal:.05}
    :{x:.78,w:.68,y:.12,h:2.45,bars:[.5],frame:0x94683c,glass:'stair',reveal:.05,sill:false,thick:.07}]});
  if(!i)for(let y=.5;y<2.5;y+=.4)right.panel(.46,1.1,y,y+.06,0x94683c,-.045);
  // Corbels round the porch, then the gable with its raking courses.
  for(const [n,y] of [[1,2.86],[2,2.98],[3,3.1]]){
    const e=.05*n;f.box(l-e,r+e,y,y+.12,D-.5,D+e,BRICK2,true);
    for(const w of [left,right])w.box(0,w.L,y,y+.12,0,e,BRICK2,true);
  }
  const A=l-.18,B=r+.18,e0=3.78,peak=4.72,front=D+.12;
  f.box(A+.04,B-.04,3.2,e0,D-.46,front,BRICK,true);
  k.gable([f.world(A,front),f.world(A,D-.46),f.world(B,D-.46),f.world(B,front)],{eave:e0,ridge:peak,over:.12,end:.03,t:.05,skin:skin('plain',0xa9adb0),edge:0x7f8588,soffit:0x7b4a3c,gables:BRICK});
  for(const [drop,out] of [[0,.1],[.14,.05]])for(const [u,U] of [[A,m],[B,m]]){
    const y=e0-drop,Y=peak-drop,o=front+out,q=[[u,y-.13,o],[U,Y-.13,o],[U,Y,o],[u,y,o]],n=[[u,y-.13,front],[U,Y-.13,front],[U,Y-.13,o],[u,y-.13,o]];
    if(u>U){q.reverse();n.reverse()}f.quad(q,BRICK2,.95-drop);f.quad(n,BRICK2,.5);
  }
  for(const u of [A,B-.45]){f.box(u,u+.45,3.62,3.78,front,front+.1,BRICK2,true)}
  f.box(m-.055,m+.055,3.42,peak-.32,front,front+.07,BRICK2,true);
  k.gable([f.world(l,b),f.world(r,b),f.world(r,D-.46),f.world(l,D-.46)].map((_,j,q)=>q[[0,3,2,1][j]]),{eave:3.24,ridge:4.35,over:.24,end:0,t:.08,skin:SLATE,edge:0x7d7a74});
  // Landing and steps.
  f.steps({x:ox,w:1.7,y:fl,depth:.45,n:2,run:.34,d:D-.02,skin:skin('concrete',0xb3ada0)});
  if(!i)mark(f,l+1.05,1.95,.46,D);
}

/** Brick gable: the chimney sits in it, two triangular lights share a middle rib. u runs from one long side to the other. */
function gableEnd(k,f,{se,flue}){
  const L=f.L,at=v=>se?v:L-v,span=(a,b)=>se?[a,b]:[L-b,L-a]; // measured from the field side
  const [sa,sb]=span(0,1.12),[ma,mb]=span(1.12,L);
  f.panel(ma,mb,1.1,10.86,BRICK);f.panel(sa,sb,1.1,10.86,BRICK,-.1,.97);
  const e=se?sb:sa;f.quad(se?[[e,1.1,-.1],[e,1.1,0],[e,10.86,0],[e,10.86,-.1]].reverse():[[e,1.1,0],[e,1.1,-.1],[e,10.86,-.1],[e,10.86,0]].reverse(),BRICK,.7,'d');
  f.panel(sa,sb,10.8,10.86,BRICK2,0);
  f.panel(0,L,-1.2,1.12,BASE,-.105);f.box(ma,mb,-1.2,1.1,-.1,-.03,BASE);
  // Bricks reach lower at the yard corner.
  {const [a,b]=span(L-.72,L);f.panel(a,b,.85,1.1,BRICK,.004)}
  const m=at(L/2);
  f.box(m-.17,m+.17,10.62,13.55,0,.13,BRICK2,true);f.box(m-.2,m+.2,10.5,10.62,0,.1,BRICK2,true);
  attic(f,m-.24,m-1.62,12.2,13.18,.02,0xd3d2c8);attic(f,m+.24,m+1.62,12.2,13.18,.02,0xd3d2c8);
  {const [a,b]=span(2.05,3.6);f.box(a,b,11.86,11.98,0,.1,BRICK2,true)}
  const [ca,cb]=span(L-3.55,L-1.75);
  f.box(ca-.1,cb+.1,11.74,11.86,0,.16,BRICK2,true);f.box(ca-.05,cb+.05,11.86,11.98,0,.25,BRICK2,true);
  f.box(ca,cb,11.98,13.8,-.5,.34,BRICK,true);f.box(ca-.03,cb+.03,13.8,13.87,-.52,.37,0x7f6a5e,true);
  if(flue){
    const x=ca+.75,s=0xb4babd;f.box(x-.13,x+.13,.05,14.75,.38,.62,s,true);f.box(x-.16,x+.16,.02,.42,.35,.65,0x4c5052,true);
    for(let y=1.4;y<14.6;y+=1.05)f.box(x-.145,x+.145,y,y+.05,.365,.635,0x8e9497,true);
    for(const y of [4.2,9.7,12.6])f.box(x-.2,x+.2,y,y+.05,0,.4,0x6a6f71,true);
    f.box(x-.24,x+.24,14.86,14.93,.26,.74,0x42474a,true);f.box(x-.05,x+.05,14.7,14.88,.45,.55,0x42474a);
    f.number(at(L-.75),2.72,'11B',.32);
  }else{
    f.box(at(3.1)-.025,at(3.1)+.025,10.9,12.5,.1,.15,0x4a3a36,true);
    for(const y of [11.1,11.4,11.7,12,12.3])f.box(at(3.1)-.32,at(3.1)+.32,y,y+.03,.13,.16,0x4a3a36,true);
  }
}

function build11B(k){
  const yard=k.edge(0,-.9),field=k.edge(2,-.3),b=.25;
  yardSide(k,yard);fieldSide(k,field);
  // The gables stand a quarter of a metre in front of the panels.
  const N=yard.world(LEFT,b),W=yard.world(RIGHT,b),S=field.world(LEFT),E=field.world(RIGHT);
  gableEnd(k,k.wall(W,S),{se:false});gableEnd(k,k.wall(E,N),{se:true,flue:true});
  k.gable([N,W,S,E],{eave:10.86,ridge:14.38,over:-.05,end:.3,t:.12,skin:SLATE,edge:0x5e5a55,soffit:0x6b5d52,gables:BRICK});
  // The eaves run from bay to bay only, so they are laid separately along both sides.
  for(const [f,front,bays] of [[yard,b,BAYS],[field,0,[[6.72,10.68],[22.44,26.4]]]]){
    const slope=3.52/5.4,at=d=>10.86-slope*(d-front),lo=front+.36,hi=front-.06,slate={...SLATE,my:SLATE.my*.546};
    for(const [a,z] of [[LEFT-.3,bays[0][0]],[bays[0][1],bays[1][0]],[bays[1][1],RIGHT+.3]]){
      f.quad([[a,at(lo)+.12,lo],[z,at(lo)+.12,lo],[z,at(hi)+.12,hi],[a,at(hi)+.12,hi]],slate);
      f.quad([[z,at(lo),lo],[a,at(lo),lo],[a,at(hi),hi],[z,at(hi),hi]],0x6b5d52,.55);
      f.panel(a,z,at(lo),at(lo)+.12,0x5e5a55,lo);
      f.box(a+.03,z-.03,at(lo)-.03,at(lo)+.06,lo,lo+.1,0x6a7072,true);
      for(const u of [a,z])f.quad([[u,at(lo),lo],[u,at(lo)+.12,lo],[u,at(hi)+.12,hi],[u,at(hi),hi]],0x5e5a55);
    }
  }
  const dir=k.along(yard.world(0),yard.world(0,-1)),ridge=k.along(N,W);
  k.stack({at:yard.world(16.56,-5.42+b),dir:ridge,l:32.94,w:.3,y:14.44,Y:14.5,skin:0x8d8c86,cap:0x8d8c86});
  // Ventilation walls on the yard slope. The one by the middle pier stands closer to the eaves.
  for(const [u,d] of [[7.25,1.6],[9.7,1.6],[MID,.55],[23.4,1.6],[25.85,1.6]])
    k.stack({at:yard.world(u,-d-.88),dir,l:1.76,w:.42,y:10.8,Y:13.75,skin:BRICK,cap:0x8f5a4a});
  // Chimney on the ridge with its tin hat.
  const c=yard.world(3.7,-5.3);
  k.stack({at:c,dir:ridge,l:.62,w:.56,y:13.6,Y:15.35,skin:BRICK2,cap:0x7a5145});k.stack({at:c,dir:ridge,l:.4,w:.34,y:15.35,Y:15.55,skin:0x5c5f60,cap:0x9aa0a2});
}

// ---- 11A ----

const SILICATE=skin('silicate',0xe6dfcf),PIER=skin('silicate',0xdcd5c4),CREAM=skin('plaster',0xe9d9ae),
  TAN=skin('plaster',0xa89c88),PALE=skin('plaster',0xbfb8ab),TOP=skin('plaster',0xd8d5cb),PLINTH=skin('plaster',0xaaa69b),SLATE2=skin('slate',0xa5a198);
const EAVE=7.45,RIDGE=9.8,C=18.38,HALF=17.78,INSET=.6;
const shingles=tint=>({...skin('planks',tint),mx:2.3,my:2.2});

function streetSide(k,f){
  const P=1.1,W=[],loggias=[];
  // Middle and width of the plastered parts, with their windows; the two halves mirror each other.
  for(const s of [-1,1]){
    const a=C+s*3.85,z=C+s*10.4,[l,r]=s<0?[z,a]:[a,z];
    const look=s<0?[['voile','dark'],['bright','dark']]:[['room','drapes'],['dark','room']];
    W.push(...[2.4,5.15].flatMap((y,i)=>[
      {x:C+s*8.85,w:2.0,y,h:1.33,bars:[.33,.67],frame:WHITE,glass:s<0?'drapes':look[i],reveal:.09,sill:0xa5a59c},
      {x:C+s*5.5,w:1.32,y,h:1.33,bars:s<0?[.66]:[.5],frame:WHITE,glass:look[i],reveal:.09,sill:0xa5a59c}]));
    f.wall({a:l,b:r,y:P,Y:EAVE,skin:CREAM,holes:W.splice(0)});
    f.wall({a:l,b:r,y:-1.2,Y:P,skin:PLINTH,holes:[{x:C+s*5.5,w:1.25,y:.42,h:.62,bars:[.5],frame:WHITE,glass:'room',reveal:.08,sill:0x8f8d85}]});
    // Grey where the paint has gone, mostly under the windows and by the joints.
    for(const y of [2.28,3.88,5.03,6.62]){f.panel(l,r,y-.02,y+.02,0x968c74,.006)}
    for(let i=0;i<13;i++){
      const o=[-8.85,-5.5,-7.2,-4.4,-9.9,-5.6,-8.6,-6.5,-9,-5.2,-7.2,-7.4,-4.3][i],y=[1.95,1.85,1.45,1.3,1.4,4.35,4.5,4.1,4,4.7,3,5.8,2.9][i];
      flake(k,f,C-s*o,y,[2,1.2,1.5,.8,.7][i%5],[.5,.6,.35,.3,.5][i%5],skin('plaster',i%3?0xd0c39e:0xbdb394));
    }
  }
  for(const s of [-1,1])for(const [a,z] of [[3.2,3.85],[10.4,11.05]]){
    const [l,r]=s<0?[C-z,C-a]:[C+a,C+z];f.box(l,r,P,EAVE-.1,0,.12,PIER);f.box(l+.02,r-.02,-1.2,P,0,.1,PLINTH);
  }
  for(const s of [-1,1]){const [l,r]=s<0?[C-HALF,C-17.35]:[C+17.35,C+HALF];f.wall({a:l,b:r,y:P,Y:EAVE,skin:PIER});f.panel(l,r,-1.2,P,PLINTH)}

  const board=(tint)=>skin('planks',tint),F1=1.25,F2=3.95;
  // [from, to, floor, parapet, glazing or false, windows behind an open one]
  const ends=[C-17.35,C-11.05],mid=[C-3.2,C-.04,C+.04,C+3.2],far=[C+11.05,C+14.0,C+14.06,C+17.35];
  loggias.push(
    {a:ends[0],b:ends[1],y:F1,front:{h:1.3,skin:skin('corrugated',0x4d5c4a)},groups:2,bars:4,rows:[.5],frame:0xe6e6e0,glass:['bright','dark','voile','dark']},
    {a:ends[0],b:ends[1],y:F2,front:{h:1.15,skin:board(0x6d675d)},groups:2,bars:3,rows:[.27,.72],frame:0xeceae4,glass:['bright','dark','bright'],strip:0xd9d7ce},
    {a:mid[0],b:mid[1],y:F1,front:{h:1.3,skin:shingles(0xc6bdab)},groups:1,bars:3,rows:[],frame:0xf4f4f0,glass:['bright','dark','plants']},
    {a:mid[0],b:mid[1],y:F2,front:{h:1.15,skin:shingles(0xbe6048)},open:[{x:1.75,w:2.1,y:.95,h:1.35,bars:[.32],glass:'dark'}]},
    {a:mid[2],b:mid[3],y:F1,front:{h:1.3,skin:skin('plain',0x98cdc0)},groups:1,bars:6,rows:[],frame:0xe2e4dc,glass:['drapes','dark','lace','voile','dark','lace'],shutter:true},
    {a:mid[2],b:mid[3],y:F2,front:{h:1.15,skin:skin('boards',0x958a7b)},timber:true},
    {a:far[0],b:far[1],y:F1,front:{h:1.3,skin:skin('plain',0xa3a69f)},groups:1,bars:5,rows:[],frame:0xd8d9d2,glass:['bright','dark','voile','dark','bright']},
    {a:far[2],b:far[3],y:F1,front:{h:1.3,skin:board(0x5b3a2f)},groups:1,bars:3,rows:[],frame:0xf4f4f0,glass:['dark','bright','dark']},
    {a:far[0],b:far[3],y:F2,slats:true,open:[{x:1.6,w:1.9,y:.95,h:1.35,bars:[.5],glass:'dark'},{x:4.4,w:1.6,y:.1,h:2.2,bars:[.45],glass:['room','dark'],sill:false}]});
  for(const [a,b] of [[ends[0],ends[1]],[mid[0],mid[3]],[far[0],far[3]]]){
    const x=(a+b)/2,w=b-a;
    f.loggia({x,w,y:-1.2,h:2.3,depth:1.15,back:{skin:PLINTH,holes:b===far[3]?[]:[{x:b===mid[3]?C-1.6:x+.2,w:1.3,y:.4,h:.62,bars:[.5],frame:OLD,glass:'room',reveal:.05}]},sides:PLINTH,ceiling:0x77736a,floor:0x5f5b52});
    if(b===far[3])f.box(a+1.2,a+2.6,-1.2,.85,-1.1,-.95,SILICATE);
    f.box(a,b,3.72,F2,-.3,.03,skin('concrete',0xa7a194),true);f.box(a,b,P-.04,F1,-.3,.04,skin('concrete',0xa7a194),true);
    f.box(a,b,6.95,EAVE,-1.2,.02,skin('concrete',0xa39a82),true);
  }
  f.box(C-.04,C+.04,F1,6.95,-1.2,-.01,0x8c8473);f.box(far[1],far[2],F1,3.72,-1.2,-.01,0x8c8473);
  for(const o of loggias){
    const x=(o.a+o.b)/2,w=o.b-o.a,h=(o.y===F1?3.72:6.95)-o.y,top=o.front?.h??1.1;
    f.loggia({x,y:o.y,w,h,depth:1.2,sides:PIER,ceiling:0xa59f8f,floor:0x7f786a,
      back:{skin:skin('plaster',0xc2b189),holes:(o.open||[]).map(q=>({frame:WHITE,reveal:.05,...q,x:o.a+q.x,y:o.y+q.y}))}});
    if(o.front)f.parapet({x,y:o.y,w,thick:.06,out:.01,...o.front});
    if(o.groups){
      const e=w/o.groups,s=o.strip?.12:0;
      for(let i=0;i<o.groups;i++)f.glazing({x:o.a+e*(i+.5),w:e-.03,y:o.y+top+s,h:h-top-s-(o.shutter?.32:.1),d:-.02,bars:o.bars,rows:o.rows,frame:o.frame,glass:o.glass,thick:.05});
      if(s)f.box(o.a,o.b,o.y+top,o.y+top+s,-.06,.02,o.strip,true);
      f.panel(o.a,o.b,o.y+h-.1,o.y+h,o.frame,-.015);
    }
    if(o.shutter)f.box(o.a-.03,o.b+.03,o.y+h-.32,o.y+h,-.05,.13,{...skin('planks',0xd3e0d2),my:1},true);
    if(o.timber){ // four old casements with uneven panes under a strip of boards
      const y=o.y+top+.12,H=1.27,e=(w-.2)/4,wood=0x6a6154;
      f.panel(o.a,o.b,o.y+top,o.y+h,skin('boards',0x8d6a50),-.03);f.box(o.a,o.b,o.y+top,o.y+top+.1,-.05,.03,wood,true);f.box(o.a,o.b,y+H,y+H+.1,-.05,.03,wood,true);
      for(let i=0;i<4;i++){
        const l=o.a+.1+e*i,u=l+e/2;f.window({x:u,y,w:e-.12,h:H,d:0,bars:[.5],reveal:0,sill:false,frame:i===2?0x7b756b:0xdedbd0,glass:['dark','bright','room','dark'][i],thick:.05});
        for(const [q,v] of [[-1,.3],[-1,.72],[1,.45],[1,.62]])f.panel(q<0?u-e/2+.08:u,q<0?u:u+e/2-.08,y+H*v,y+H*v+.045,i===2?0x7b756b:0xdedbd0,.006);
      }
      for(const u of [o.a+.04,o.b-.04])f.box(u-.05,u+.05,o.y+top,o.y+h,-.04,.035,wood);
    }
    if(o.slats){
      for(let i=0;i<7;i++)f.box(o.a,o.b,o.y+.12+i*.145,o.y+.22+i*.145,-.05,-.02,skin('planks',i%3?0x6a6157:0x7a6d5f),true);
      f.box(o.a,o.b,o.y+1.3,o.y+1.36,-.06,0,0x8a8173,true);for(const u of [o.a+.05,(o.a+o.b)/2,o.b-.05])f.box(u-.04,u+.04,o.y,o.y+1.36,-.1,-.05,0x5f574c,true);
    }
  }
  for(const u of [C-2.1,C-1.05].map(v=>v+3.2))f.panel(u-.01,u+.01,F1,F1+1.3,0x5f8d84,.016);
  f.box(ends[0]+3.1,ends[0]+3.16,F1,F1+1.3,0,.03,0x2f4436);

  // Rust-brown pole of the common aerial by the middle wall, and the pipes.
  f.box(C-.25,C-.19,1.6,11.6,.1,.16,0x5c3a31,true);for(const y of [10.4,10.8,11.2])f.box(C-.6,C+.16,y,y+.03,.115,.145,0x5a5e5f,true);
  f.box(C-.25,C+.2,1.58,1.66,.09,.17,0x4a2f29,true);
  f.pipe(C+10.27,.1,7.2,ZINC);f.pipe(C-10.27,.1,7.2,ZINC);
  mark(f,C+3.52,1.72,.5,.12);
  // "11A" on a white board at the corner, the street name under it.
  f.number(C-HALF+.21,3.1,'11A',.4,.01);f.panel(C-HALF+.02,C-HALF+.4,2.86,3.02,0xe2e2dc,.02);
  f.box(C-HALF,C+HALF,EAVE-.02,EAVE+.08,0,.16,skin('planks',0x4f4a45),true);
}

function yardSide11A(k,f){
  const P=1.05,bands=[[P,2.36,PALE],[2.36,3.88,TAN],[3.88,5.2,PALE],[5.2,6.68,TAN],[6.68,EAVE,TOP]];
  // Columns of windows from the middle outwards. Those near the stairs are narrow.
  const cols=[-14.7,-11.35,-5.3,-1.95,1.95,5.3,11.35,14.7],wide=[1,0,0,1,1,0,0,1],D=.28;
  const glass=[['bright','dark'],['voile','dark'],['room','bright'],['drapes','voile'],['drapes','dark'],['voile','voile'],['drapes','plants'],['lace','drapes']];
  const holes=[2.5,5.32].flatMap((y,i)=>cols.map((o,j)=>({x:C+o,w:wide[j]?2.02:1.3,y,h:1.27,frame:WHITE,glass:glass[j][i],reveal:.1,sill:0xb9b8b0,
    bars:wide[j]?(j===7?[.3,.65]:[.3,.64]):[j===2||j===5?.36:.34]})));
  const stairs=[C-8.35,C+8.35],cut=stairs.map(x=>({kind:'open',x:x+.02,w:3.1}));
  for(const [y,Y,s] of bands)f.wall({a:C-HALF,b:C+HALF,y,Y,skin:s,holes:[...holes.filter(h=>h.y>y&&h.y<Y),...cut.map(h=>({...h,y,h:Y-y}))]});
  f.wall({a:C-HALF,b:C+HALF,y:-1.2,Y:P,skin:PLINTH,holes:[...cut.map(h=>({...h,y:-1.2,h:P+1.2})),...[-5.1,5.1].map(o=>({x:C+o,w:1.05,y:.35,h:.6,bars:[.45],frame:WHITE,glass:'room',reveal:.1}))]});
  for(const [,Y] of bands.slice(0,4))f.panel(C-HALF,C-9.9,Y-.018,Y+.018,0x857a68,.006),f.panel(C-6.8,C+6.8,Y-.018,Y+.018,0x857a68,.006),f.panel(C+9.9,C+HALF,Y-.018,Y+.018,0x857a68,.006);
  // Plaster that has been patched, or has come off round the windows.
  const LIGHT=skin('plaster',0xbdb5a6),ROSE=skin('plaster',0xbcae9f),MOSS=skin('plaster',0xaaa698);
  f.panel(C+4.45,C+4.62,2.36,3.88,LIGHT,.005);f.panel(C+5.98,C+6.2,2.36,3.88,LIGHT,.005);f.panel(C+4.45,C+6.2,3.79,3.88,LIGHT,.0055);
  for(const [x,y,w,h,c] of [[13.1,3.1,1,1.3,LIGHT],[12.8,5.9,.9,1.2,LIGHT],[14.6,2.4,2.4,.25,LIGHT],[11.4,2.42,1.6,.2,LIGHT],[14,4.6,3,.8,ROSE],[11.6,4.4,1.8,.7,MOSS],
    [13.5,1.6,3,.7,ROSE],[4.6,4.5,2.2,.8,ROSE],[1.8,4.5,1.6,.9,ROSE],[2.6,1.7,3,.8,ROSE],[-2.4,4.4,2.4,.8,MOSS],[-5,4.7,1.8,.5,ROSE],[-3,1.7,2.6,.7,ROSE],
    [-13.4,4.5,2.6,.8,MOSS],[-14.4,1.7,2.4,.7,MOSS],[-13,3.2,.8,1,LIGHT],[-3.7,3.2,.7,1.1,LIGHT],[3.7,5.9,.7,1,LIGHT],[3.7,3,.8,.9,ROSE],[10.4,6.9,.9,.3,MOSS],[2.5,7,2,.3,PALE]])
    flake(k,f,C+x,y,w,h,c);
  // Brick piers: ends and middle.
  for(const [a,z] of [[-HALF,-17.1],[-.32,.32],[17.1,HALF]])f.box(C+a,C+z,-1.2,EAVE,0,.16,PIER);

  stairs.forEach((x,i)=>{
    // A wide pier, the narrow recess with the stair windows, a slimmer pier.
    const a=x-1.55,l=x-.72,r=x+1,z=x+1.6;
    f.box(a,l,-1.2,EAVE-.05,-.3,D,PIER);f.box(r,z,-1.2,EAVE-.05,-.3,D,PIER);
    f.box(l,r,6.72,EAVE-.05,-.3,D-.06,skin('plaster',0xb8a684),true);
    const wins=[3.2,4.13,5.05,5.98].map(y=>({x:x+.17,w:1.16,y,h:.46,bars:[.55],frame:WHITE,glass:i?'room':'dark',reveal:.07,sill:0xc9c8c0}));
    f.wall({a:l,b:r,y:2.6,Y:6.72,skin:skin('plaster',0xc8b998),d:-.02,holes:wins});
    f.panel(l,x-.45,2.6,6.72,PIER,-.012);f.panel(x+.79,r,2.6,6.72,PIER,-.012);
    f.wall({a:l,b:r,y:-1.2,Y:2.6,skin:skin('plain',i?0x4b553c:0x6b5d4d),d:-.12,holes:[{kind:'door',x:x+.15,w:1.2,y:.12,h:2.1,leaves:i?2:1,look:'planks',color:i?0x39452f:0x4a3a2f,frame:0x343b2c,reveal:.25}]});
    f.canopy({x:x+.05,y:2.52,w:3.5,depth:1.35,t:.13,skin:skin('plain',0x6d8087),top:0x5c6a70});
    f.steps({x:x+.15,w:2,y:.12,depth:.5,n:2});
    f.vent(x-1.1,2.2,.22,.18,0x3c6472,D);
  });
  const S=stairs;
  f.dish(S[1]-1.15,6.15,D,.42);f.dish(S[1]-1.15,5.1,D,.42);f.dish(S[1]+.95,4.72,D,.48);f.dish(S[1]+1.35,6.5,D,.92);
  f.dish(S[0]-1.1,4.35,D,.44);f.dish(S[0]-.1,4.45,D,.44);
  creeper(k,f,S[0]-.3,5.6,3.4,1.95,D,46);
  f.pipe(C+.47,.1,7.2,0x74503f);f.box(C+.42,C+.52,4.2,7.2,.045,.146,ZINC,true);f.pipe(C+16.95,.1,7.2,ZINC);f.pipe(C-17,.1,7.2,ZINC);
  streetlamp(f,C+HALF-.25,5.6,.16);
  f.box(C-HALF,C+HALF,EAVE-.02,EAVE+.08,0,.2,skin('planks',0x57514b),true);
}
/** Old street lamp on a bent bracket at the corner of the house. */
function streetlamp(f,u,y,d){
  const c=0x5b4a44;f.box(u-.03,u+.03,y-.5,y+1,d+.02,d+.08,c,true);
  f.quad([[u-.03,y+1,d+.04],[u+.03,y+1,d+.04],[u+.03,y+1.45,d+.95],[u-.03,y+1.45,d+.95]],c);f.quad([[u-.03,y+.94,d+.08],[u-.03,y+1.39,d+.97],[u+.03,y+1.39,d+.97],[u+.03,y+.94,d+.08]],c);
  f.box(u-.13,u+.13,y+1.38,y+1.54,d+.85,d+1.5,0x6e7374,true);
}

function gable11A(k,f,stained){
  const L=f.L;
  f.panel(0,L,1,EAVE+.06,SILICATE);f.box(0,L,-1.2,1,-.05,.02,PLINTH);
  f.panel(0,L,2.42,2.45,0x55504a,.012); // cable and the open joint it hides
  f.panel(0,L,6.55,6.575,0x9b9486,.008);
  for(const [u,y] of [[.62,6.7],[.68,5.9],[.71,1.95]].map(([a,b])=>[a*L,b]))f.panel(u-.04,u+.04,y,y+.17,0x3b3733,.01);
  if(!stained)return;
  // Where water ran down under the chimney.
  for(const [u,w,y,h,c] of [[3.5,2.6,6.2,.7,0xd6cdb9],[3.45,1.7,5.7,1.5,0xc9bea7],[3.4,1.1,5.1,2.4,0xb8ab92],[3.4,.75,4.9,1.8,0xa3957c],[3.4,.6,3.3,1.1,0xc9bea7]])flake(k,f,u,y,w,h,skin('silicate',c),.004+u*.001);
  f.panel(1.75,2.05,3.2,3.42,0x8b8f8e,.02);f.panel(7.2,9.3,.25,.62,skin('plaster',0xb8b4a8),.03);
  f.box(L-.72,L-.68,1.2,5.6,.01,.05,0x3d3936,true);streetlamp(f,L-.7,5.75,0);
}

function build11A(k){
  const street=k.edge(3,-INSET),yard=k.edge(1,-INSET);
  streetSide(k,street);yardSide11A(k,yard);
  const A=yard.world(C-HALF),B=yard.world(C+HALF),E=street.world(C-HALF),N=street.world(C+HALF);
  gable11A(k,k.wall(B,E),true);gable11A(k,k.wall(N,A),false);
  k.gable([A,B,E,N],{eave:EAVE+.06,ridge:RIDGE,over:.42,end:.34,t:.11,skin:SLATE2,edge:0x5d6466,soffit:0x5a544c,gables:SILICATE});
  // Barge boards of the gables: green, with bright tin on top.
  for(const [P,Q] of [[B,E],[N,A]]){
    const g=k.wall(P,Q,.36),m=g.L/2,s=(RIDGE-EAVE-.06)/m,o=.42,y0=EAVE+.06-s*o;
    for(const [u,U] of [[-o,m],[g.L+o,m]])for(const [e,h,c] of [[-.12,.2,0x2c5344],[.08,.07,0xb9c4c2]]){
      const q=[[u,y0+e,0],[U,RIDGE+e,0],[U,RIDGE+e+h,0],[u,y0+e+h,0]];if(u>U)q.reverse();g.quad(q,c);
    }
  }
  const dir=k.along(A,B),roof=d=>EAVE+(RIDGE-EAVE)*Math.min(d,14.4-d)/7.2;
  k.stack({at:yard.world(C,-7.2),dir,l:35.7,w:.26,y:RIDGE+.06,Y:RIDGE+.14,skin:0x7f7c75,cap:0x7f7c75});
  // Chimneys of silicate brick with rusty steel flues beside them: [frame, u, depth, length, flues as [offset, top, colour]].
  const RUST=0x59362c,brick=skin('silicate',0xb9ab92);
  for(const [f,o,d,l,flues] of [[yard,-15.4,2.9,1.5,[[-1.1,11.3,RUST]]],[yard,0,2.9,4.0,[[-.75,11.75,RUST],[-.2,11.75,0x4b3530]]],[yard,15.3,2.9,1.8,[[.15,11.6,0x4d3a35]]],
    [street,-3.9,5.6,1.5,[[.35,11.7,0x69402f]]],[street,4.7,5.6,1.7,[[-1.1,11.8,0x4a4442]]]]){
    const at=(v,e=0)=>f.world(C+o+v,-d+e),y=roof(d)-.4;
    k.stack({at:at(0),dir,l,w:.62,y,Y:9.95,skin:brick,cap:0xa89b86});
    for(const [v,Y,c] of flues){k.stack({at:at(v,.42),dir,l:.46,w:.46,y,Y:c===0x4d3a35?Y-.75:Y,skin:skin('plain',c),cap:0x3c3a39});if(c===0x4d3a35)k.stack({at:at(v,.42),dir,l:.47,w:.47,y:Y-.75,Y,skin:0xa9acab,cap:0x3c3a39});k.stack({at:at(v,.42),dir,l:.62,w:.62,y:Y+.12,Y:Y+.18,skin:0x3c3a39,cap:0x4a4848})}
  }
  for(const [o,d,h] of [[-9,4.5,2.4],[6.5,5,2.8],[13,4.2,2.2]])aerial(street,C+o,-d,roof(d),h);
  // Gutters.
  for(const [f,c] of [[street,0x596164],[yard,0x858d90]])f.box(C-HALF-.3,C+HALF+.3,7.33,7.44,.42,.53,c,true);
}

export const houses=[
  {id:627441588,doors:[[-472.72,-1116.99,-.71,.7],[-460.99,-1105.1,-.71,.7]],build:build11A},
  {id:627441587,doors:[[-453.02,-1084.74,-.69,-.72],[-464.37,-1073.8,-.69,-.72]],build:build11B}
];
