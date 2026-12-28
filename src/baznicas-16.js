// Baznīcas iela 16: the plastered cottage with its glazed porch, and the timber-gabled garage at the end of
// the drive. Measured from the street views of 2011, 2021, 2023 and 2024, the aerial picture and the roof
// planes of the laser scan. The outline on the map is a rough box: the cottage is 8.6 m deep, not 6.9,
// and the garage 14.5 m long, not 9.9. Walls that no picture shows are plain guesses.
import * as T3 from 'three';
import {H} from './height.js';
import {festive} from './season.js';

export const HOUSE16=659613552,GARAGE16=659613559;
// Along the street towards the east, and away from the street.
const T=[.9605,-.2783],N=[.2783,.9605];
const at=([x,z],s,d)=>[x+T[0]*s+N[0]*d,z+T[1]*s+N[1]*d];
// The cottage from its street corner by the drive, the porch in front of its west gable.
const CORNER=[52.19,-369.81],WIDE=8.04,DEEP=8.6,PORCH={w:2.7,from:2,to:5.9};
const RIDGE=6,PITCH=.7138;
// The garage from below the point of its street gable. The west slope runs on over a lean-to.
const APEX=[51.3,-357.5],EAST=2.15,WEST=4.05,LONG=14.5,TOP=5.24,FALL=.8342;

export const outline16={
  [HOUSE16]:[[0,0],[0,PORCH.from],[-PORCH.w,PORCH.from],[-PORCH.w,PORCH.to],[0,PORCH.to],[0,DEEP],[WIDE,DEEP],[WIDE,0]].map(p=>at(CORNER,...p)),
  [GARAGE16]:[[EAST,0],[-WEST,0],[-WEST,LONG],[EAST,LONG]].map(p=>at(APEX,...p))
};

const PLASTER=0xe4e0d6,BARE=0xc3b299,STONE=0x9c968b,SLATE=0x97938b,FASCIA=0x39463f,ZINC=0x7b8180,WHITE=0xf3f4f0,IRON=0x33302e;
const PLANK=0xa3978a,OLD=0x8d7a6a,LIME=0xd3c6b5,DARK=0x1d1b19;

/** A wall between two heights. `y1` and `y2` are its top at the left and at the right end. */
function wall(batch,e,a,b,y,y1,y2,slot,col,{d=0,unit=4,foot=1}={}){
  const p=(s,v,k)=>e.pt(s,v,d,s/unit,(y-v)/unit,k);
  batch.face([p(a,y,foot),p(b,y,foot),p(b,y2,1),p(a,y1,1)],slot,col);
}
function footing(batch,e,y,low){
  e.box(batch,e.length/2,low-.6,-.1,e.length+.1,y-low+.6,.16,STONE);
}
/** Corrugated sheets on a flat patch. Every corner is [metres across the waves, metres down the slope, x, y, z]. */
function sheets(batch,corners,col=SLATE,lift=0){
  batch.face(corners.map(([u,v,x,y,z])=>[x,y+lift,z,u/3.3,v/4]),16,col);
}
/** A plastered wall with real holes for its windows. `holes` run from left to right and are {x,y,w,h}, x in the middle. */
function pierced(batch,e,g,top,col,holes,foot=.76,d=0){
  const k=v=>foot+(1-foot)*(v-g)/(top-g),p=(s,v)=>e.pt(s,v,d,s/4,(g-v)/4,k(v));
  const part=(a,b,y,Y)=>{if(b-a>.001&&Y-y>.001)batch.face([p(a,y),p(b,y),p(b,Y),p(a,Y)],1,col)};
  let from=0;
  for(const {x,y,w,h} of holes){
    part(from,x-w/2,g,top);part(x-w/2,x+w/2,g,y);part(x-w/2,x+w/2,y+h,top);from=x+w/2;
  }
  part(from,e.length,g,top);
}
/**
 * A white plastic window set back into its hole. `kind` is what is behind the pane: 'room' is the dark glass of the
 * other houses, 'blind' the striped roller blind, 'open' nothing at all, so that one looks through the porch.
 */
function fitted({facade,near},e,panes,{x,y,w,h},{deep=.13,kind='room',bars=[],sill=ZINC}={}){
  const l=x-w/2,r=x+w/2,Y=y+h,F=.075;
  const reveal=(q,k)=>facade.face(q.map(([s,v,d])=>e.pt(s,v,d,d*2,v/4,k)),1,0xd9d4c9);
  reveal([[l,y,0],[l,y,-deep],[l,Y,-deep],[l,Y,0]],.74);reveal([[r,y,-deep],[r,y,0],[r,Y,0],[r,Y,-deep]],.86);
  reveal([[l,Y,-deep],[r,Y,-deep],[r,Y,0],[l,Y,0]],.55);
  const at=-deep-.02,D=.055;
  e.box(facade,x,y,at,w,F,D,WHITE,true);e.box(facade,x,Y-F,at,w,F,D,WHITE,true);
  for(const k of [l+F/2,r-F/2])e.box(facade,k,y+F,at,F,h-2*F,D,WHITE,true);
  for(const k of bars)e.box(facade,x+k,y+F,at,.075,h-2*F,D,WHITE,true);
  // The rubber seal draws a thin dark line round the glass.
  const edge=[l+F,...bars.flatMap(k=>[x+k-.0375,x+k+.0375]),r-F],lo=y+F,hi=Y-F,glass=at+.025;
  for(let i=0;i<edge.length;i+=2){
    const a=edge[i],b=edge[i+1],m=(a+b)/2;
    for(const [k,v,W,V] of [[m,lo,b-a,.012],[m,hi-.012,b-a,.012],[a+.006,lo,.012,hi-lo],[b-.006,lo,.012,hi-lo]])e.box(near,k,v,glass+.004,W,V,.004,0x3c403f);
    if(kind==='room')facade.face([e.pt(a,lo,glass,.12,.89),e.pt(b,lo,glass,.4,.89),e.pt(b,hi,glass,.4,.11),e.pt(a,hi,glass,.12,.11)],13,0xc9cfd2);
    else panes.push([[a,lo],[b,lo],[b,hi],[a,hi]].map(([k,v])=>e.pt(k,v,glass).slice(0,3)));
    if(kind==='blind'){
      e.panel(facade,m,lo,at-.02,b-a,hi-lo,0,0xdde2d6);
      const step=.096;
      for(let v=lo+.02;v<hi-.03;v+=step)e.panel(facade,m,v,at-.014,b-a-.03,Math.min(step*.6,hi-v),0,0xaab7a5);
    }
  }
  if(sill===null)return;
  // Folded sheet metal, sloping away from the frame.
  const S=(k,v,d)=>e.pt(k,v,d);
  facade.face([S(l-.04,y-.045,.075),S(r+.04,y-.045,.075),S(r+.04,y+.012,-deep),S(l-.04,y+.012,-deep)],0,sill);
  near.face([S(l-.04,y-.08,.075),S(r+.04,y-.08,.075),S(r+.04,y-.045,.075),S(l-.04,y-.045,.075)],0,0xc4cbcd);
  near.face([S(l-.04,y-.08,.075),S(r+.04,y-.08,.075),S(r+.04,y-.08,0),S(l-.04,y-.08,0)],0,0x4c5152);
}
let glazing;
/** Clear glass: a little sky in the upper part, nearly nothing below. */
export function clearPanes(list){
  const xyz=[],rgba=[],index=[];
  for(const q of list){
    const n=xyz.length/3;
    for(const [i,p] of q.entries()){xyz.push(...p);rgba.push(.66,.74,.78,i<2?.1:.3)}
    index.push(n,n+1,n+2,n,n+2,n+3);
  }
  const geo=new T3.BufferGeometry();
  geo.setAttribute('position',new T3.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T3.Float32BufferAttribute(rgba,4));
  geo.setIndex(index);geo.computeVertexNormals();
  glazing||=new T3.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T3.DoubleSide,forceSinglePass:true});
  const mesh=new T3.Mesh(geo,glazing);
  mesh.name='Baznīcas 16 · stikli';mesh.matrixAutoUpdate=false;
  return mesh;
}

/** An uneven patch where the plaster has come off, `w` by `h` metres round its middle. */
function bare(batch,e,x,y,w,h,col,seed){
  const p=[];
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7,r=.84+.16*Math.sin(i*2.4+seed)*Math.cos(i*1.3+seed*3);
    p.push(e.pt(x+w/2*r*Math.cos(a),y+h/2*r*Math.sin(a),.013+seed*.003,.5+Math.cos(a)/2,.5));
  }
  batch.face(p,1,col);
}

export function house16(b,[shell,facade,near,tiny],frame){
  const p=b.p,ground=p.map(q=>H(...q)),low=Math.min(...ground),g=Math.max(...ground)+.12,yard=H(b.x,b.z);
  const ridge=yard+RIDGE,eave=ridge-PITCH*DEEP/2;
  for(const {site} of [shell,facade,near,tiny])Object.assign(site,{foot:g-.3,top:eave,reveal:9,stain:0});
  const P=(s,d)=>at(CORNER,s,d),side=(a,c)=>frame(P(...a),P(...c));
  const street=side([WIDE,0],[0,0]),east=side([WIDE,DEEP],[WIDE,0]),back=side([0,DEEP],[WIDE,DEEP]),west=side([0,0],[0,DEEP]);
  const {from,to,w:PW}=PORCH,mid=DEEP/2;
  // The window to the street and the one round the corner are the same size. The windows to the garden are guesses.
  const high=1.42,sillAt=eave-.3-high,hole=x=>({x,y:sillAt,w:.95,h:high}),panes=b.panes=[];
  const wx=4.33,windows=new Map([[street,[hole(wx)]],[east,[hole(2.3),hole(DEEP-2.58)]],[back,[hole(2.1),hole(5.9)]],
    [west,[{x:1.05,y:eave-1.12,w:.24,h:.76}]]]);
  // Plaster. It is grey and stained along the foot.
  for(const e of [street,back,east,west]){
    footing(shell,e,g,low);
    pierced(shell,e,g,eave,PLASTER,windows.get(e));
    if(e!==west)for(const o of windows.get(e))fitted({facade,near},e,panes,o,{kind:e===street?'blind':'room'});
  }
  // Bare render where the plaster has come off, to the right of the window and in the corner.
  bare(near,street,6.65,g+.62,2.3,1.05,0xd2c7b7,1);bare(near,street,6.45,g+.52,1.1,.6,BARE,4);
  bare(near,street,7.45,g+.3,.8,.5,BARE,2);bare(near,street,1.3,g+.22,2.3,.4,0xcfc5b6,7);
  // Grey upright boards on the gable to No. 18, red ones over the porch.
  for(const [e,col] of [[east,0x8b8d8b],[west,0x7b2d29]]){
    const f=(s,v)=>e.pt(s,v,.03,s/2.2,(eave-v)/4);
    shell.face([f(0,eave),f(DEEP,eave),f(mid,ridge-.04)],6,col);
    e.box(facade,mid,eave-.05,.005,DEEP,.07,.06,e===east?0x6d706c:0x5a2522,true);
  }
  for(const y of [.95,.62])west.box(near,mid-.35,ridge-y,.04,.09,.13,.12,0xe6e6e0,true);

  // The roof: 38 cm over the gutters and 22 cm over the gables.
  const E=.38,G=.22,run=Math.hypot(1,PITCH);
  const roof=(s,d)=>{const [x,z]=P(s,d),f=mid-Math.abs(d-mid);return [s,(mid-f)*run,x,ridge+.12-PITCH*(mid-f),z]};
  for(const [d,f] of [[-E,0],[DEEP+E,1]]){
    const q=[roof(-G,d),roof(WIDE+G,d),roof(WIDE+G,mid),roof(-G,mid)];
    sheets(shell,f?q.reverse():q);
    // Overlaps of the four rows of sheets.
    for(let k=1;k<4;k++){
      const D=d+(mid-d)*k/4,a=roof(-G,D),c=roof(WIDE+G,D),o=roof(-G,D+(f?.05:-.05)),v=roof(WIDE+G,D+(f?.05:-.05));
      near.face([o,v,c,a].map(([,,x,y,z])=>[x,y+.016,z]),0,0x4c4843);
    }
  }
  // Moss and soot run down from the chimney.
  const CH=[5.42,mid-.3];
  for(let i=0;i<29;i++){
    const s=CH[0]+(i-14)*.1,far=.8+1.9*Math.abs(Math.sin(i*2.3)),w=.05+.03*Math.sin(i*5);
    const top=mid-.32-Math.abs(i-14)*.06,end=Math.max(-E+.05,top-far);
    sheets(near,[roof(s-w,end),roof(s+w,end),roof(s+w,top),roof(s-w,top)],[0x76695a,0x6d6355,0x827767][i%3],.014);
  }
  // New sheet metal on the ridge, from the drive to just past the chimney. The rest has old clay caps.
  for(const [a,c,col] of [[-G,CH[0]+.75,0xaab4b7],[CH[0]+.75,WIDE+G,0x67615b]])for(const k of [-1,1]){
    const q=[roof(a,mid+k*.17),roof(c,mid+k*.17),roof(c,mid),roof(a,mid)].map(([,,x,y,z])=>[x,y+.035,z]);
    facade.face(k>0?q.reverse():q,0,col);
  }
  // Soffit, fascia and barge boards.
  for(const [d,k] of [[-E,1],[DEEP+E,-1]]){
    const a=roof(-G,d),c=roof(WIDE+G,d),[x,z]=P(-G,d+k*E),[u,v]=P(WIDE+G,d+k*E),y=a[3];
    shell.face([[a[2],y,a[4]],[c[2],y,c[4]],[c[2],y-.15,c[4]],[a[2],y-.15,a[4]]],0,FASCIA);
    facade.face([[a[2],y-.15,a[4]],[c[2],y-.15,c[4]],[u,y-.1,v],[x,y-.1,z]],0,FASCIA,.55);
  }
  for(const [s,col] of [[-G,0x4b4541],[WIDE+G,0x4d6a5c]])for(const d of [-E,DEEP+E]){
    const a=roof(s,d),c=roof(s,mid),q=[a,c].map(([,,x,y,z])=>[x,y,z]);
    shell.face([q[0],q[1],[q[1][0],q[1][1]-.16,q[1][2]],[q[0][0],q[0][1]-.16,q[0][2]]],0,col);
    const inner=[a,c].map((_,i)=>{const [x,z]=P(s<0?0:WIDE,i?mid:d);return [x,q[i][1]-.03,z]});
    facade.face([q[0],q[1],inner[1],inner[0]].map(([x,y,z])=>[x,y-.03,z]),0,col,.5);
  }
  // Gutters. The street one empties by the corner of the porch.
  const gy=roof(0,-E)[3]-.15;
  for(const e of [street,back]){
    e.box(facade,WIDE/2,gy,E,WIDE+.44,.1,.11,ZINC,true);
    for(let s=.5;s<WIDE;s+=1.17)e.box(near,s,gy-.015,E-.01,.03,.13,.14,0x4f5452,true);
  }
  const pipe=WIDE-.12;
  street.box(near,pipe,gy-.12,.06,.1,.13,E,ZINC,true);
  street.box(facade,pipe,g+.1,.05,.1,gy-g-.12,.1,0x596062,true);
  street.box(near,pipe,g+.02,.05,.1,.1,.3,0x596062,true);
  for(const y of [.7,1.75])street.box(near,pipe,g+y,.01,.15,.04,.16,0x3f4443,true);

  // Smoother render round the openings that the street sees, from when the new windows went in.
  for(const [e,{x,y,w,h}] of [[street,hole(wx)],[east,hole(DEEP-2.58)]]){
    for(const k of [-1,1])e.panel(near,x+k*(w/2+.045),y-.05,.006,.09,h+.13,1,0xcbc5b9);
    e.panel(near,x,y+h,.006,w,.08,1,0xcbc5b9);
  }
  // House number: a white plate with black figures, and the bare square under it.
  const px=7.3,py=g+2.02,ink=(s,y,w,h)=>street.panel(near,px+s,py+y,.034,w,h,0,0x1c1c1c);
  street.box(facade,px,py,.004,.4,.25,.024,0xeeefeb,true);
  ink(-.075,.05,.026,.15);ink(-.093,.168,.03,.022);ink(-.075,.05,.066,.02); // 1
  for(const q of [[.055,.05,.026,.15],[.1,.18,.09,.022],[.1,.05,.09,.022],[.1,.118,.09,.02],[.138,.05,.024,.085]])ink(...q); // 6
  street.panel(near,px+.03,py-.22,.012,.24,.2,1,BARE);
  street.box(near,5.95,eave-.16,.01,.13,.1,.12,IRON,true);

  // The porch in front of the west gable.
  const front=side([0,from],[-PW,from]),drive=side([-PW,from],[-PW,to]),yardSide=side([-PW,to],[0,to]);
  const pe=eave-.06,half=(to-from)/2;
  for(const e of [front,drive,yardSide]){
    footing(shell,e,g,low);
  }
  // One looks in from the street and out again at the lawn behind.
  const ph=1.5,py0=pe-.1-ph,view={x:1.21,y:py0,w:1.82,h:ph},side1={x:1.05,y:py0,w:1.1,h:ph},garden={x:PW/2,y:py0,w:2,h:ph};
  for(const [e,o,bars] of [[front,view,[0]],[drive,side1,[]],[yardSide,garden,[0]]]){
    pierced(shell,e,g,pe,0xd3cdc1,[o],.7);
    pierced(facade,e,g,pe,0x77705f,[o],.7,-.04); // the painted boards inside
    fitted({facade,near},e,panes,o,{deep:.05,kind:'open',bars,sill:null});
    e.box(near,o.x,o.y-.085,-.02,o.w+.2,.085,.12,STONE,true);
  }
  const flat=(y,k,col)=>facade.face([[0,from],[-PW,from],[-PW,to],[0,to]].map(q=>{const [x,z]=P(...q);return [x,y,z,.5,.5,k]}),0,col);
  flat(g+.02,.6,0x6f5d4b);flat(pe-.02,.6,0x8d8778);
  // The way into the house, its white door ajar, and an old cupboard with a pot under the garden window.
  west.panel(facade,(from+to)/2,g,.012,to-from-.1,pe-g-.02,0,0x625c4f);
  west.panel(facade,3.75,g+.02,.02,.92,2.05,0,DARK);
  const leaf=frame(P(-.03,3.29),P(-.62,3.93));leaf.panel(facade,.44,g+.03,0,.86,2.02,7,0xeceae2);
  const chest=frame(P(-1.25,to-.62),P(-2.35,to-.62));
  chest.box(facade,.55,g+.02,-.45,1.1,.88,.45,0x5a4d40,true);
  for(const k of [.29,.81])chest.panel(near,k,g+.12,.006,.46,.68,0,0x6b5c4c);
  chest.box(near,.62,g+.9,-.3,.24,.19,.22,0x3a3431,true);
  // An iron bracket hangs on the pier beside the window.
  front.box(near,2.36,g+1.42,.02,.34,.045,.05,0x4a3228,true);
  front.box(near,2.36,g+1.02,.02,.05,.43,.05,0x4a3228,true);
  { // the slit in the recess: frosted glass, deep in the wall
    const {x,y,w,h}=windows.get(west)[0];
    west.panel(facade,x,y,-.11,w,h,0,0x8f9896);
    for(const k of [-1,1])facade.face([[y,0],[y,-.11],[y+h,-.11],[y+h,0]].map(([v,d])=>west.pt(x+k*w/2,v,d,d,v/4,.75)),1,0xcfc7b8);
    for(const v of [y,y+h])facade.face([[-1,0],[1,0],[1,-.11],[-1,-.11]].map(([k,d])=>west.pt(x+k*w/2,v,d,k,d,v===y?1:.55)),1,0xcfc7b8);
    west.box(near,x,y,-.11,.02,h,.012,0xdfe0da);
  }
  west.box(near,from-.1,g+.1,.03,.08,pe-g-.2,.09,0x596062,true);
  const door=2.75;
  drive.box(facade,door,g-.02,.01,1.06,2.12,.05,0xcfcabd);
  drive.panel(facade,door,g,.065,.92,2.04,8,0x8a7a69);
  drive.box(near,door,Math.min(low,g)-.4,0,1.35,g-low+.34,.7,STONE,true);
  // Half a pyramid of the same sheets, with its point against the red boards.
  const o=.33,tip=[0,from+half],peak=pe+.72,q=(s,d,y)=>{const [x,z]=P(s,d);return [x,y,z]};
  const point=q(...tip,peak),f0=q(0,from-o,pe+.08),f1=q(-PW-o,from-o,pe+.08),r1=q(-PW-o,to+o,pe+.08),r0=q(0,to+o,pe+.08);
  const cone=(a,c,along)=>{
    const L=Math.hypot(c[0]-a[0],c[2]-a[2]),k=along*L,run=Math.hypot(point[1]-a[1],half+o);
    sheets(shell,[[0,run,...a],[L,run,...c],[k,0,...point]],0xa09a8f);
  };
  cone(f1,f0,1);cone(r1,f1,.5);cone(r0,r1,0);
  for(const [a,c] of [[f0,f1],[f1,r1],[r1,r0]]){
    facade.face([a,c,[c[0],c[1]-.11,c[2]],[a[0],a[1]-.11,a[2]]],0,FASCIA);
    const inset=([x,y,z])=>{const [u,v]=P(-PW/2,from+half);return [x+(u-x)*.2,y-.08,z+(v-z)*.2]};
    facade.face([a,c,inset(c),inset(a)].map(([x,y,z],i)=>[x,i<2?y-.1:y,z]),0,FASCIA,.5);
  }
  front.box(near,PW/2+.1,pe-.05,o,PW+.4,.09,.1,ZINC,true);
  for(const c of [f1,r1]){ // hip caps
    const dx=point[0]-c[0],dz=point[2]-c[2],l=Math.hypot(dx,dz),n=[-dz/l*.09,dx/l*.09];
    near.face([[c[0]+n[0],c[1]+.02,c[2]+n[1]],[c[0]-n[0],c[1]+.02,c[2]-n[1]],[point[0]-n[0],point[1]+.02,point[2]-n[1]],[point[0]+n[0],point[1]+.02,point[2]+n[1]]],0,0x8b7a6b);
  }

  // Red brick chimney, just on the street side of the ridge, with a wider head of old brick.
  const axis=frame(P(CH[0]+.5,CH[1]),P(CH[0]-.5,CH[1])),cy=ridge+1.2;
  const bricks=(w,y,h,col)=>{
    for(let i=0;i<4;i++){
      const f=frame(...[[-1,-1],[1,-1],[1,1],[-1,1]].slice(i).concat([[-1,-1],[1,-1]]).slice(0,2).map(([a,c])=>{const [x,,z]=axis.pt(.5+a*w/2,0,-c*w/2);return [x,z]}));
      for(const s of [1])shell.face([f.pt(0,y,0,0,h/1.67),f.pt(w,y,0,w/1.67,h/1.67),f.pt(w,y+h,0,w/1.67,0),f.pt(0,y+h,0,0,0)],3,col);
    }
  };
  bricks(.64,ridge-.9,cy-ridge+.9,0xb5785e);
  axis.box(shell,.5,cy-.26,-.38,.76,.09,.76,0x9a6550,true,3);
  axis.box(shell,.5,cy-.1,-.4,.8,.1,.8,0x85594a,true,3);
  axis.box(near,.5,cy,-.2,.4,.02,.4,0x1f1b19,true);
  const [sx,sz]=P(...CH);
  if(festive)b.stove={x:sx,y:cy+.05,z:sz};

  const [dx,,dz]=drive.pt(door,0);
  Object.assign(b,{doorPoint:[dx,dz],frontWall:2,entryMatched:false,appliedStacks:0,plaque:null});
}

export function garage16(b,[shell,facade,near,tiny],frame){
  const P=(s,d)=>at(APEX,s,d),side=(a,c)=>frame(P(...a),P(...c));
  const ground=b.p.map(q=>H(...q)),low=Math.min(...ground),g=H(...P(-.3,-.4)),ridge=g+TOP;
  const roofAt=s=>ridge-FALL*Math.abs(s);
  for(const {site} of [shell,facade,near,tiny])Object.assign(site,{foot:g-.2,top:roofAt(EAST),reveal:4,stain:0});
  // Left to right as seen from the street, and as seen from the garden. `s` counts from the east wall.
  const front=side([EAST,0],[-WEST,0]),rear=side([-WEST,LONG],[EAST,LONG]),east=side([EAST,LONG],[EAST,0]),west=side([-WEST,0],[-WEST,LONG]);
  const x=s=>EAST-s; // metres east of the point -> along the front
  const FLOOR=2.3;
  // Lime-washed masonry below, boards above.
  for(const [e,flip] of [[front,0],[rear,1]]){
    const X=s=>flip?WEST+s:x(s),[a,c]=flip?[-EAST,EAST]:[EAST,-EAST];
    wall(shell,e,X(a),X(c),low-.5,g+FLOOR,g+FLOOR,1,LIME);
    const f=(s,v)=>e.pt(X(s),v,.03,X(s)/4,-v/4),t=g+FLOOR-.03; // boards lie flat
    shell.face([f(a,t),f(c,t),f(c,roofAt(c)),f(0,ridge),f(a,roofAt(a))],2,PLANK);
    // The lean-to has upright boards.
    const u=(s,v)=>e.pt(X(s),v,.015,X(s)/2.2,-v/4),y0=flip?low-.4:g+1.38,[k,l]=flip?[-WEST,-EAST]:[-EAST,-WEST];
    shell.face([u(k,y0),u(l,y0),u(l,roofAt(l)),u(k,roofAt(k))],6,OLD);
  }
  wall(shell,east,0,LONG,low-.5,roofAt(EAST),roofAt(EAST),1,LIME);
  wall(shell,west,0,LONG,low-.5,roofAt(WEST),roofAt(WEST),6,OLD,{unit:2.6});
  // The open bay of the lean-to: dark inside, a few boards on the left, a post on the right.
  front.panel(shell,x(-(EAST+WEST)/2),low-.4,-.03,WEST-EAST,g+1.42-low+.4,0,DARK);
  for(let i=0;i<4;i++)front.box(facade,x(-EAST-.1-i*.17),low-.3,.01,.155,g+1.4-low+.3-.04*(i%2),.03,[OLD,0x6d5e52,0x837364,0x74655a][i],false,6);
  front.box(facade,x(-WEST+.07),low-.4,.01,.13,g+1.45-low+.4,.13,0x5f5248,true,6);
  front.box(near,x(-(EAST+WEST)/2),g+1.36,.02,WEST-EAST,.09,.05,0x66574b,true);
  // Where the plaster has fallen off there is reddish clay and brick.
  bare(near,front,x(-1.6),g+.75,1.0,1.4,0xc4b09e,3);bare(near,front,x(-1.7),g+1.75,.6,.5,0xcab8a6,5);
  bare(near,front,x(1.9),g+.6,.42,1,0xc7b4a2,1);
  for(let i=0;i<6;i++)bare(near,east,1.4+i*2.2,g+.5+.3*(i%3),1.6+.5*Math.sin(i*3),.8+.3*Math.cos(i*5),i%2?0xc3ae9b:0xcab9a7,i*2);

  // The double doors, wide enough for a car, each on two long strap hinges.
  const dw=2.6,dm=x(.3),dh=FLOOR-.08,y=g+.02;
  front.box(facade,dm,y-.05,.004,dw+.2,dh+.13,.035,0x5b4b3f);
  for(const k of [-1,1]){
    const m=dm+k*dw/4,p=(s,v)=>front.pt(m+s,y+v,.065,(m+s)/2.2+.13*k,-v/3);
    const w=dw/4-.015;
    facade.face([p(-w,0),p(w,0),p(w,dh),p(-w,dh)],6,k<0?0x8f7d6b:0x9a8876);
    // Darker, weather-beaten squares in the middle of both leaves.
    const r=(s,v)=>front.pt(m+s,y+v,.071,(m+s)/2.2,-v/3);
    near.face([r(-.42,.85),r(.42,.85),r(.42,1.75),r(-.42,1.75)],6,0x6f5e50);
    for(const v of [.32,dh-.34])front.box(near,m+k*.18,y+v,.066,.86,.055,.02,IRON);
  }
  front.box(near,dm,y,.064,.022,dh,.012,DARK);
  front.box(near,dm+.1,y+1.02,.07,.32,.05,.04,IRON,true); // the hasp
  front.box(facade,x(0),g+FLOOR-.05,.03,EAST*2,.11,.05,0x6b5a4c,true);
  // The hay hatch above, with the dark gap over it, and two insulators.
  const hx=x(.28),hy=g+FLOOR+.08,p=(s,v)=>front.pt(hx+s,hy+v,.06,(hx+s)/2.2,-v/3);
  facade.face([p(-.55,0),p(.55,0),p(.55,1.55),p(-.55,1.55)],6,0xb3a798);
  front.box(near,hx,hy+1.55,.035,1.14,.07,.03,DARK);
  for(const v of [.3,1.28])front.box(near,hx+.2,hy+v,.061,.72,.05,.022,0x6a594b);
  front.box(near,hx-.02,hy,.061,.018,1.55,.008,0x4a3f37);
  for(const v of [1.68,2])front.box(near,hx-.6,hy+v,.03,.08,.12,.1,0xe4e3dc,true);
  // The garden side: a small window and a plank door.
  east.panel(facade,LONG*.32,g+1.1,.04,.9,.7,13);east.panel(facade,LONG*.62,g,.045,1,1.95,9,0x6d5f53);
  rear.panel(facade,WEST-.2,g+FLOOR+.5,.045,.8,.8,12);

  // The roof of old sheets. The point and the west slope are straight, only the eaves sag a little.
  const o=.28,G=.24,run=Math.hypot(1,FALL);
  const slope=(s,d)=>{const [X,Z]=P(s,d);return [d,Math.abs(s)*run,X,roofAt(s)+.12,Z]};
  for(const [s,k] of [[EAST+o,1],[-WEST-o,0]]){
    const q=[slope(s,-G),slope(s,LONG+G),slope(0,LONG+G),slope(0,-G)];
    sheets(shell,k?q.reverse():q,0x8d8880);
    const rows=k?2:4;
    for(let i=1;i<rows;i++){
      const S=s*i/rows,D=S+Math.sign(s)*.05;
      near.face([slope(S,-G),slope(S,LONG+G),slope(D,LONG+G),slope(D,-G)].map(([,,X,Y,Z])=>[X,Y+.016,Z]),0,0x4d4944);
    }
    for(const d of [-G,LONG+G]){ // barge boards with what is left of the red paint
      const [a,c]=[slope(s,d),slope(0,d)].map(([,,X,Y,Z])=>[X,Y,Z]),drop=(v,h)=>[v[0],v[1]-h,v[2]];
      shell.face([a,c,drop(c,.17),drop(a,.17)],0,0x74493d);
      const [X,Z]=P(s,d<0?0:LONG),[U,V]=P(0,d<0?0:LONG);
      facade.face([drop(a,.04),drop(c,.04),[U,c[1]-.04,V],[X,a[1]-.04,Z]],0,0x584037,.6);
    }
    const a=slope(s,-G),c=slope(s,LONG+G);
    shell.face([a,c].map(([,,X,Y,Z])=>[X,Y,Z]).concat([c,a].map(([,,X,Y,Z])=>[X,Y-.1,Z])),0,0x4f453d);
    const cap=[slope(0,-G),slope(0,LONG+G),slope(Math.sign(s)*.16,LONG+G),slope(Math.sign(s)*.16,-G)].map(([,,X,Y,Z])=>[X,Y+.03,Z]);
    facade.face(cap,0,0x625d57);
  }
  const [dx,,dz]=front.pt(dm,0);
  Object.assign(b,{doorPoint:[dx,dz],frontWall:0,entryMatched:true,appliedStacks:0});
}
