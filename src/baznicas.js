// Street-side details only. Anchor the runs at the actual driveway openings,
// with the leaves folded back where a mapped access must stay driveable.
import {roadHeight} from './height.js';

export const gardenRuns=[
  [659613553,[[-133.38,-338.94],[-134.71,-338.87]]],
  [659613553,[[-136.18,-338.79],[-145.93,-338.27]]],
  [659613553,[[-145.93,-338.27],[-176.2,-337.85]]],
  [659613534,[[-113.8,-353.74],[-94.5,-354.6]]],
  [659613522,[[-49.45,-349.24],[-58.95,-346.83]]],
  [659613521,[[8.1,-378.75],[12.94,-379.87]]],
  [659613531,[[30.21,-384.4],[36.62,-387.71]]],
  [659613551,[[17.8,-367.15],[34.36,-371.66],[43.27,-374.1]]],
  [659613552,[[48.6,-375.5],[60.69,-378.83]]],
  [659613540,[[101.88,-390.04],[126.65,-396.98]]],
  [659613538,[[178.31,-411.91],[187.1,-414.4]]]
];
// Red and grey blocks in front of the house at the bend.
export const paverYard=[[-95.86,-348],[-89.25,-348.78],[-83.7,-342.74],
  [-76.36,-344.32],[-73.77,-335.86],[-82.45,-333.65],[-84.4,-335.96],[-92,-339.49]];
export const loadingYard=[[207.8,-456.8],[215.84,-467.11],[249.31,-439.41],[260.28,-418.97],
  [255.2,-412.6],[233.29,-415.21],[223.93,-420.4],[213.41,-423.81],[206,-428.16],
  [194,-432.4],[197,-444.48],[208,-444.77]];

export const frontBeds=[
  // Baznīcas 18, the shrub under the left window and the low bed round the corner.
  [73.38,-370.44,1.52,.62],[73.52,-371.49,.79,.53],[74.1,-372.21,.68,.56],
  [-63,-342.65,1.3,1.16],[-64.25,-342.31,1.62,1.17],[-65.05,-341.52,1.24,.88],
  [-67.15,-341.13,.91,.72],[-68.23,-341.72,.63,.54],[-69.05,-341.97,1.36,.71],
  [-73.54,-340.33,.81,.64],[-74.25,-340.72,1.28,.88],[-75.26,-340.75,1.09,.61],
  [-76.27,-341.21,.66,.54],[-77.19,-341.63,1.04,.56],
  // The bed ends short of the shop entrance and the loading apron.
  [212.82,-414.12,.85,1.05],[211.92,-413.59,1.1,.89],
  [211.47,-414.72,.69,.76],[210.44,-413.83,.47,.68]
];

// Keep the roadside shrubs below the window sills and clear the aprons.
// The large canopy and back-garden vegetation are separate survey layers.
export function gardenShrub([x,z,h,r]){
  if(x< -180||x>186||z< -435||z> -320)return [x,z,h,r];
  const north=z+371.1+.275*x;
  if(x> -87&&x< -56&&north> -9.5&&north<0)h=Math.min(1.23,h);
  if(x> -37&&x< -7&&north<0&&north> -11)h=Math.min(h,.98);
  if(x> -90&&x< -62&&north>0&&north<15)h=Math.min(.57,h);
  if(x>62&&x<145&&north>0&&north<12)h=Math.min(h,x>128?.53:1.04);
  return [x,z,h,r];
}

// Unit frame along a section. Each bay has its own pivot and can be knocked
// down independently, including the fittings, latch and its adjoining pier.
export function baznicas({box,beam,obstacle,reserve,vec}){
  const ground=roadHeight();
  const iron=0x342e2c,black=0x2d3031,brass=0xb69b62;
  function bay([x,z],[u,v],height,draw,radius=.065){
    const L=Math.hypot(u-x,v-z),dx=(u-x)/L,dz=(v-z)/L,yaw=Math.atan2(-dz,dx);
    const y=ground(x,z),rise=(ground(u,v)-y)/L;
    const at=(s,h=0,t=0)=>vec(x+s*dx-t*dz,y+h+rise*s,z+s*dz+t*dx);
    function part(s,h,w,b,d,color,t=0){
      const p=at(s,h,t);
      box(p.x,p.y,p.z,w,b,d,color,yaw);
    }
    function bar(a,h,b,k,w,d,col,t=0){
      beam(at(a,h,t),at(b,k,t),w,d,col);
    }
    reserve(x,z,.62);
    obstacle({kind:'fence',x,z,x2:u,z2:v,radius,height},at(L/2),()=>draw({L,part,bar}));
  }

  // No. 8. Pairs of hinged iron gates with an arched top rail, a smaller
  // wicket and stepped courses of light split-faced masonry under the bars.
  const west=[-89.03,-341.26],east=[-59.1,-347.71];
  const along=t=>west.map((a,i)=>a+(east[i]-a)*t/30);
  function pier(part,x){
    part(x,.76,.405,1.77,.405,0x948472);
    for(let n=0;n<9;n++)part(x,.089+n*.18,.435,.169,.435,n%3?0xcdbaa3:0xc2ac95);
    part(x,1.635,.52,.085,.52,0x948475);
    part(x,1.69,.418,.04,.418,0xbaa995);
  }
  const spans=[0,5.2,7.44,8.93,11.86,14.85,17.92,20.94,23.96,26.98,30];
  for(let i=1;i<spans.length;i++){
    const a=spans[i-1],b=spans[i],drive=i===1,wicket=i===3;
    bay(along(a),along(b),1.71,({L,part,bar})=>{
      pier(part,0);
      if(b===30)pier(part,L);
      if(!drive&&!wicket){
        part(L/2,.095,L,.47,.29,0x998575);
        for(let n=0;n<2;n++){
          const count=Math.ceil(L/.47),w=L/count;
          for(let k=0;k<count;k++)part((k+.5)*w,.077+n*.16,w-.014,.149,.31,
            (k+n)%3?0xc6b29a:0xb8a38e);
        }
        part(L/2,.337,L,.062,.36,0xb7a897);
      }
      const low=drive||wicket?.095:.396,pairs=drive?2:1;
      for(let wing=0;wing<pairs;wing++){
        const start=wing?L/2+.022:.232,end=drive&&!wing?L/2-.022:L-.232;
        const top=t=>1.35+(drive?.17:.12)*Math.sin(t*Math.PI);
        for(const h of [low,low+.137,1.207])bar(start,h,end,h,.037,.039,iron);
        for(let j=0;j<8;j++){
          const u=start+(end-start)*j/8,v=start+(end-start)*(j+1)/8;
          bar(u,top(u/L),v,top(v/L),.041,.039,iron);
        }
        const count=Math.round((end-start)/.124);
        for(let j=0;j<=count;j++){
          const t=start+(end-start)*j/count,h=top(t/L),w=j&&j<count?.021:.045;
          part(t,(h+low+.09)/2,w,h-low+.09,w,iron);
          part(t,h+.069,.042,.054,.042,black);
        }
        const m=(start+end)*.5;
        for(const dir of [-1,1]){
          bar(m,.91,m+.15*dir,.752,.027,.02,iron,-.03);
          bar(m,.59,m+.15*dir,.752,.027,.02,iron,-.03);
        }
        part(m,.75,.054,.056,.046,brass,-.052);
        if(drive||wicket)part(wing?start+.1:end-.1,.94,.18,.039,.08,iron,-.04);
      }
    },.15);
  }

  // Tubular steel and welded mesh on the two different driveways.
  function openPair(a,b,colour,style){
    const brace=style==='diagonal',mesh=style==='mesh';
    for(const [x,z] of [a,b]){
      const p=[x+(a[1]-b[1])*.45+.09,z+(b[0]-a[0])*.45];
      bay([x,z],p,1.25,({part,bar,L})=>{
        const w=mesh?.084:brace?.112:.22;
        part(0,.565,w,1.36,w,brace||mesh?colour:0xb4a690);
        part(0,1.274,w+.043,.057,w+.043,brace||mesh?colour:0xa59a8a);
        for(const h of [.145,1.122])bar(0,h,L,h,.047,.048,colour);
        part(L,.63,.055,1.02,.054,colour);
        if(mesh){
          bar(0,.623,L,.623,.035,.038,colour);
          part(L/2,.63,.039,.97,.039,colour);
          for(let j=1;j<24;j++)part(L*j/24,.63,.009,.97,.009,black);
          for(let j=1;j<8;j++)part(L/2,.148+j*.121,L,.008,.008,black);
        }else if(brace)for(const s of [-1,1])bar(L/2,1.125,L/2+L*.49*s,.15,.037,.034,colour);
        else for(const s of [.05,L-.05])bar(s,.38,s+(s<L/2?.23:-.23),.15,.025,.025,colour);
        part(L-.09,.88,.18,.043,.094,black);
      });
    }
  }
  openPair([-86.6,-356.3],[-92.21,-355.23],0x293740,'mesh');
  openPair([-42.29,-351.05],[-36.83,-352.43],0x23483b,'diagonal');
  openPair([42.08,-390.02],[36.62,-387.71],0x2d4d38,'mesh');
  openPair([12.87,-365.78],[17.8,-367.15],0x635548,'plain');

  function timber(a,b,tint,top,post,shaped=false,first=false){
    bay(a,b,top+.12,({L,part,bar})=>{
      const w=shaped?.19:.115,base=shaped?.225:.083;
      for(const s of first?[0,L]:[L]){
        part(s,top*.47,w,top+.21,w,post);
        part(s,top+.078,w+.039,.05,w+.039,0x64615a);
      }
      if(shaped)bar(0,.044,L,.044,.34,.15,0xaba498);
      for(const h of [base+.18,top-.24])bar(.02,h,L-.02,h,.065,.07,0x49382e,.048);
      const n=Math.max(2,Math.round((L-w)/(shaped?.113:.135))),pitch=(L-w)/n;
      for(let j=0;j<n;j++){
        const s=(j+.5)/n,k=shaped?.227*Math.sin(Math.PI*s):0;
        const colour=j%5===1?tint-0x080604:j%3===0?tint+0x080501:tint;
        part(w*.5+s*(L-w),(base+top+k)/2,pitch-(shaped?.012:.026),top+k-base,.045,colour);
      }
      if(first&&!shaped)part(.25,.91,.23,.04,.063,black,-.046);
    },.089);
  }
  // No. 7. A wicket and two wooden leaves, between concrete posts
  // with folded metal caps. Leave the shared service road beside it clear.
  for(const [a,b,wicket,last] of [
    [[-6.14,-374.55],[-5.06,-374.83],true,false],
    [[-5.06,-374.83],[-3.43,-375.26],false,false],
    [[-3.43,-375.26],[-1.81,-375.68],false,true]
  ]){
    bay(a,b,1.49,({part,bar,L})=>{
      for(const x of last?[L]:[0]){
        part(x,.64,.27,1.48,.27,0xbab9af);
        for(let j=0;j<7;j++)part(x,1.391+j*.018,.354-j*.047,.021,.354-j*.047,0x73797b);
        part(x,1.539,.062,.108,.062,black);
      }
      const start=last?.018:.164,end=wicket||last?L-.164:L-.018;
      const n=wicket?6:11,pitch=(end-start)/n;
      for(const h of [.137,1.124,1.29])bar(start,h,end,h,.04,.046,black);
      for(const x of [start,end])part(x,.714,.039,1.2,.045,black);
      for(let j=0;j<n;j++){
        const x=start+(j+.5)*pitch;
        part(x,.627,pitch-.024,.955,.039,j%3?0x79503b:0x895f46);
        part(x,1.21,.016,.143,.016,black);
      }
      if(wicket)part(end-.094,.912,.167,.04,.132,black,.05);
    },.12);
  }
  // Two different timber gates stand just inside the two garden drives.
  for(const [a,b,x,z,col] of [
    [[60.69,-378.83],[66.16,-379.8],.86,2.1,0x713830],
    [[126.65,-396.98],[132.06,-398.48],.66,2.13,0xb67438]
  ]){
    for(const p of [a,b])timber(p,[p[0]+x,p[1]+z],col,1.18,black,false,true);
  }
  // No. 22 has a concrete footing and a separate crown to every panel.
  for(let i=0;i<5;i++){
    const p=t=>[132.06+3.16*t,-398.48-.879*t];
    timber(p(i),p(i+1),0x9b442b,1.4,0xb2aba1,true,i===0);
  }
  // Utility boxes are a better cue to the scale of the gardens than a
  // second set of tall poles. Keep them on the grass beside the driveway.
  for(const [x,z] of [[-89.74,-342.74],[-76.06,-345.41],[-42.86,-351.43],
      [-5.98,-374.12],[4.48,-362.69],[18.47,-367.48],[60.08,-392.61],
      [89.28,-400.71],[146.89,-403.64],[154.17,-405.08]]){
    bay([x-.238,z+.058],[x+.238,z-.058],1.07,({part})=>{
      part(.24,.16,.41,.62,.207,0x8e8d86);
      part(.24,.712,.494,.648,.226,0x889192);
      part(.24,1.053,.52,.049,.245,0x626e72);
      for(const s of [-1,1]){
        part(.24,.711,.44,.574,.017,0x9fa7a7,s*.117);
        part(.41,.718,.026,.097,.038,0x455058,s*.132);
        part(.215,.883,.097,.049,.017,0xe3c459,s*.132);
      }
    },.12);
  }
}

// Tie the private drive, the pavement at the wicket and the actual garage
// door together. The building outlines and the public road are unchanged.
export function paintBaznicas(c,path,stroke,forecourt,high,winter){
  // The trace to the older wooden house is mostly grass.
  path([[-135.52,-335.49],[-135.46,-338.88],[-133.3,-341.07]]);
  stroke(winter?'#c9ced3':'#ab9b88',.88);
  path([[-103.7,-338.65],[-103.73,-340.09],[-103.43,-342.55]]);
  stroke(winter?'#c9ced3':'#92845e69',1.14);
  forecourt(paverYard,winter?'#c9ced3':'#ab9d93');
  if(high&&!winter){
    c.save();path(paverYard);c.closePath();c.clip();
    c.translate(-87,-342);c.rotate(-.208);c.lineCap='butt';
    for(let i=-43;i<57;i++){
      const y=i*.187;
      c.beginPath();c.moveTo(-14,y);c.lineTo(15,y);
      for(let j=-33;j<=36;j++){
        const x=(j+(i&1)*.5)*.381;
        c.moveTo(x,y);c.lineTo(x,y+.187);
      }
      stroke('#473a3559',.029);
    }
    c.restore();
  }
  path([[-4.37,-371.8],[-4.01,-375.66],[-4.8,-382.9]]);
  stroke(winter?'#c3cad0':'#a2907d',3.76);
  // Open, patchy forecourt between the warehouse and the green shop.
  forecourt(loadingYard,winter?'#c9ced3':'#97908a');
}
