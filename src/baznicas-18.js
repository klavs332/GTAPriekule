// The porch faces the drive to the tyre shop. Red brick returns round the
// corners in alternating courses and frames the openings in the pale wall.
const clay=0xb45437,iron=0x25252a;
const landing=.85,tread=.31,run=landing+3*tread;

// The street corner is exposed. Keep the surveyed porch size, line its
// other end up with the garden wall and take the path to the new door.
export function fitPorch18(b,porch){
  const dx=b.p[1][0]-porch.p[2][0],dz=b.p[1][1]-porch.p[2][1];
  const p=porch.p.map(([x,z])=>[x+dx,z+dz]),t=1-porch.t;
  const [[x,z],[u,v]]=p,L=Math.hypot(u-x,v-z),tx=(u-x)/L,tz=(v-z)/L;
  const at=(s,d)=>[(x+u)/2+s*tx-d*tz,(z+v)/2+s*tz+d*tx];
  // The collision outline includes the stone steps in front of the porch.
  const outline=[p[0],at(-.92,0),at(-1,run),at(1,run),at(.92,0),...p.slice(1)];
  b.projections=[{...porch,p,t,kind:'porch',outline}];
  b.entry={wall:porch.edge,t,source:'porch'};
  b.approach.p=[at(0,0),at(0,run+.92),b.approach.p.at(-1)];
}

function brick({facade,ground:g},e,x,y,w,h){
  const p=(u,v)=>e.pt(u,v,.018,u/1.67,(g-v)/1.67);
  facade.face([p(x,y),p(x+w,y),p(x+w,y+h),p(x,y+h)],3,clay);
}
function corner(parts,e,right,h){
  const n=Math.round(h/.25);
  for(let i=0;i<n;i++){
    const w=i%2?.26:.14;
    brick(parts,e,right?e.length-w:0,parts.ground+i*h/n,w,h/n);
  }
}

export function gable18(parts,e){
  const {ground:g,top,facade,near,trim}=parts,{box,panel,length:L}=e;
  const x=L/2,y=top-.4;
  corner(parts,e,false,top-g);
  brick(parts,e,.26,top-.62,.98,.09);
  panel(facade,x,y,.048,1.68,1.26,23);
  box(near,x,y-.06,0,1.84,.06,.16,trim,true);
  for(const s of [-1,1]){
    brick(parts,e,x+s*.94-.1,y-.04,.2,1.34);
    const v=x+s*2.39;
    brick(parts,e,v-.36,y+.07,.72,.4);
    panel(facade,v,y+.07,.031,.41,.4,0,0x272428);
    for(let i=1;i<5;i++)box(near,v,y+.07+i*.074,.032,.41,.018,.036,iron);
  }
}

// Curved sheet, front lip and two triangular brackets.
function canopy({facade,near,ground:g},{pt,box},x){
  const y=g+2.31;
  const arch=(i,d,drop=0)=>{
    const t=i/5-1;
    return pt(x+.85*t,y+.29*(1-t*t)-drop,d);
  };
  for(let i=0;i<10;i++){
    facade.face([arch(i,1.1),arch(i+1,1.1),arch(i+1,0),arch(i,0)],0,0x383c44);
    facade.face([arch(i,1.1,.055),arch(i+1,1.1,.055),arch(i+1,1.1),arch(i,1.1)],0,iron);
  }
  for(const a of [x-.81,x+.81]){
    box(facade,a,y-.052,0,.063,.056,1.1,iron,true);
    box(near,a,y-.51,.015,.057,.48,.058,iron,true);
    near.face([pt(a,y-.51,.06),pt(a,y-.06,.82),pt(a,y-.04,.75),pt(a,y-.45,.06)],0,iron);
  }
}

function steps({near,facade,ground:g,baseStone},{box,pt},x){
  // The ground at the foot of the stairs is 60 cm below the sill.
  for(let i=0;i<4;i++){
    const d=i?landing+(i-1)*tread:0,depth=i?tread:landing,w=1.84+.06*i;
    box(facade,x,g-.85,d,w,.79-i*.15,depth,baseStone);
    box(near,x,g-.06-i*.15,d,w+.04,.06,depth+.025,0x837d74,true);
  }
  // Only the left side has a handrail.
  const a=x-.85;
  box(near,a,g+.84,0,.055,.055,landing,iron,true);
  for(const d of [.12,landing-.02,run-.02]){
    const h=d>landing?.45:0;
    box(near,a,g-h-.1,d,.055,.99,.055,iron,true);
  }
  for(const h of [.31,.58,.84]){
    const w=h===.84?.055:.025;
    near.face([pt(a,g+h,landing),pt(a,g+h-.45,run),pt(a,g+h+w-.45,run),pt(a,g+h+w,landing)],0,iron);
    near.face([pt(a-w/2,g+h+w,landing),pt(a+w/2,g+h+w,landing),
      pt(a+w/2,g+h+w-.45,run),pt(a-w/2,g+h+w-.45,run)],0,iron);
  }
}

export function porch18(parts,e,side,roof){
  const {b,ground:g,facade,near,trim}=parts,{pt,box,panel,length:L}=e,x=L/2;
  if(side){
    corner(parts,e,side===3,roof-g);
    return;
  }
  for(const s of [-1,1]){
    corner(parts,e,s>0,roof-g-.14);
    const u=x+s*1.52;
    // One uninterrupted pane in each white frame. Use the glass between
    // the jamb and centre post of the two-light window on both atlases.
    box(facade,u,g+.74,.008,1.12,1.42,.048,trim);
    const pane=(a,y,v)=>pt(u+a*.5,g+y,.062,a<0?.12:.40,v);
    facade.face([pane(-1,.8,.89),pane(1,.8,.89),pane(1,2.1,.11),pane(-1,2.1,.11)],s<0?13:23,0xffffff);
    for(const k of [-1,1])brick(parts,e,u+k*.66-.1,g+.71,.2,1.47);
    box(near,u,g+.69,.022,1.26,.056,.16,0x765040,true);
    brick(parts,e,x+s*.67-.12,g,.24,2.21);
  }
  const [u,,v]=pt(x,0);
  b.doorPoint=[u,v];
  panel(facade,x,g,.05,1.1,2.17,8,0x443336);
  box(near,x,g+1.1,.051,.028,.84,.022,0x362a28);
  box(near,x,g+2.25,.04,.16,.09,.12,0xe6dcc4,true);
  box(facade,x,roof-.045,.135,L+.34,.06,.09,0x47474a,true);
  canopy(parts,e,x);
  steps(parts,e,x);
}
