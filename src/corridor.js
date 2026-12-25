import {light as weak,medium} from './device.js';
import {brickWing} from './raina-brick.js';
const rich=!weak&&!medium;

// Original finish studies for the two drives. These are colour and joinery
// choices, not measurements. Independent photo notes override the palettes.
// Numbered sides refer to the un-reversed footprint, including VZD steps.
const plaster=(tint,window=10,width=1.35,wh=1.58)=>({wall:'plaster',tint,window,width,wh});
const boards=(tint,trim,window=10,width=1.18)=>({wall:'wood',tint,trim,window,width});
const brick=(tint,window=13,width=1.52)=>({wall:'brick',tint,window,width});
export const finish={
  // Raiņa / Ķieģeļu. The finish seen from the square differs from
  // the registered structural material of Raiņa 1.
  655484198:{...brick('#ac5945',13,1.42),roof:'#414853',trim:'#68534b'},
  655484196:{...plaster('#cbb7a1',13,1.18),roof:'#596065',trim:'#63564e'},
  // Baznīcas
  659613534:plaster('#e3d8ba',13,1.42), // 1
  659613553:{...plaster('#dcb287',10),door:.19,roof:'#635b53'},
  659613555:{...boards('#a58164','#75604c',12,1.13),roof:'#534c47'},
  659613541:{...boards('#c9886e','#eae5da',13,1.54),roof:'#714643'},
  659613539:brick('#dec3a0',10,1.31),
  659613517:{...plaster('#a59c8e',13,1.74),trim:'#dcdcd5',roof:'#727171'},
  '-64150060021005':{...plaster('#d2bca7',12,1.57,1.73),trim:'#533831',roof:'#813e44'},
  659613521:{...plaster('#cbbdaf',10,1.48),roof:'#686462',roofSlot:16,entrySide:10},
  659613522:{...plaster('#e4aa48',13,1.58),trim:'#f1e4d6',roof:'#a34238'},
  659613531:{...boards('#946143','#ebe5dc',11,1.12),roof:'#a54e42',roofSlot:5},
  659613554:{...plaster('#e1c7a6',14),trim:'#efece5',roof:'#53493e'},
  '-64150060184001':{...boards('#82664e','#655345'),slot:6,roof:'#616767'},
  659613551:{...plaster('#efece6',10,1.21),roof:'#686462'},
  659613557:brick('#bc7654',10,1.2),
  659613552:{...plaster('#d3cec5',13,1.24),roof:'#68615f'},
  659613556:{...boards('#edeae3','#f2f2eb',13,1.19),roof:'#aa493a'},
  659613544:{...brick('#e3dfd8',13,1.63),trim:'#eeeee9',roof:'#656466'},
  659613540:{...plaster('#f4f1eb',13,1.43),trim:'#765243',roof:'#a3433d'},
  659613547:{window:15},
  659613535:{...plaster('#e2d9ca',11,1.18,1.4),roof:'#43484d'},
  '-64150060099001':brick('#dfd5ba'),
  659613538:{...boards('#46342c','#f3f0e9',13,1.14),roof:'#5b5855'},
  659613536:{...brick('#cf8766',10,1.14),trim:'#d7daca',roof:'#9b9690'},
  659613549:{window:13},
  653822986:{window:13},
  // Aizputes, including ancillary buildings addressed to adjoining roads
  627441581:{window:13},627441580:{window:12},
  627441602:{...plaster('#e7d8b8',14),trim:'#6e4a42'},
  627441569:{...plaster('#e5d6ba',10,1.24,1.64),roof:'#747674'},
  627441568:{...boards('#79573b','#b09d78'),slot:6,roof:'#595654'},
  627441553:brick('#d09e79',10,1.23),
  627762250:{...brick('#c6aa73',13,1.45),roof:'#595659',trim:'#cfcab9'},
  663984060:plaster('#e0d9c5',13,1.72),
  663984054:brick('#c3a78a'),
  663984076:brick('#ae5439',12),
  663984061:brick('#d8b080',10),
  663984057:brick('#dacbb0',15),
  663984069:brick('#bead91',15),
  663984059:brick('#b7b3a5',15),
  659613546:{...plaster('#e7dcc8'),roof:'#905b49'},
  659613532:plaster('#d0b592',10,1.19),
  659613515:{...brick('#cb784f',14),roof:'#736867'},
  '-64150080012022':brick('#d7cdb5'),
  '-64150080012002':plaster('#e8d4bb',10,1.28),
  659613529:brick('#ded7bb',14),
  659613548:plaster('#cec6b6',13),
  659613518:{window:10,wh:1.55,width:1.25},
  663984053:{...brick('#cec8b6',15,1.74),roof:'#575955'},
  659613504:plaster('#d9c2a8',10,1.3),
  627762240:{window:10,width:1.12},
  627441529:{window:13}
};

// The scan merges a few dormers into the eaves. Resolve the visible
// roof silhouette separately, preserving the ridge and the original fit.
export function corridorFit({i,fit}){
  if(!fit?.halfWidth)return fit;
  if(i===-64150060021005)return {...fit,shape:'hip',hipRatio:1.15,halfRidge:2.45};
  if(i===659613521)return {...fit,shape:'hip',hipRatio:.94,halfRidge:4.26};
  if(i!==659613554&&i!==659613555)return fit;
  const eaves=i===659613554?4.12:4.24;
  const roof={...fit,eaves,pitch:(fit.ridge-eaves)/fit.halfWidth};
  if(i===659613554)Object.assign(roof,{shape:'hip',hipRatio:1.04,halfRidge:1.05});
  return roof;
}

// VZD projections. A porch contained by the outline already has walls.
// Exterior annexes get separately textured walls, a plinth and a lean-to
// flashing. The register does not tell us how an entrance is glazed.
export function extensions({b,frame,shell,facade,near,ground,wall,wallTint,baseStone,windowStyle,roofTint,trim}){
  for(const a of b.projections){
    const {p,depth:d,width:w,kind,embedded}=a;
    const porch=kind==='porch',steps=kind==='steps';
    // p[0..1] is the outer edge. Ensure our frame points away from the host.
    const [u,v,q]=p;
    const reverse=(v[0]-u[0])*(q[1]-v[1])-(v[1]-u[1])*(q[0]-v[0])>0;
    const poly=reverse?[v,u,p[3],p[2]]:p;
    const e=frame(poly[0],poly[1]),m=e.length/2;
    if(steps){
      for(let j=0;j<3;j++)e.box(near,m,ground-1,-d+j*d/3,w,1-.13*j,d/3+.01,baseStone,true);
      continue;
    }
    const h=ground+Math.max(2.42,(a.height||3.34)-.59);
    if(embedded){
      if(porch){
        e.box(facade,m,h-.21,.008,w+.22,.13,.34,roofTint,true);
        for(const x of [.074,w-.074])e.box(near,x,ground,.01,.14,h-ground-.21,.107,trim);
      }
      continue;
    }
    const pitch=.115;
    const y=t=>h-pitch*(t+d/2);
    const pt=(s,t)=>e.pt(s,y(t),t,s/3,-t/3);
    const r=w+.16;
    shell.face([pt(-.16,.19),pt(r,.19),pt(r,-d-.13),pt(-.16,-d-.13)],5,roofTint);
    e.box(shell,m,y(.19)-.145,.04,w+.32,.145,.16,trim,true);
    for(let i of [0,1,3]){
      const f=frame(poly[i],poly[(i+1)%4]),L=f.length;
      const start=i===3?-d:0,end=i===1?-d:0;
      const point=(s,v)=>f.pt(s,v,0,s/3.5,(ground-v)/3.5);
      f.box(shell,L/2,ground-1,-.12,L,1,.125,baseStone);
      shell.face([point(0,ground),point(L,ground),point(L,y(end)),point(0,y(start))],wall,wallTint);
      const n=porch||L<3?1:2;
      for(let j=0;j<n;j++){
        const x=(j+.5)*L/n;
        if(!i&&porch){
          f.panel(facade,x,ground,.045,1.05,2.13,8);
          f.box(near,x,ground-.66,0,1.51,.64,.48,baseStone);
          for(const k of [-1,1])f.panel(facade,x+k*.85,ground+.91,.04,.45,1.18,10);
        }else if(L>1.7){
          f.panel(facade,x,ground+.9,.042,Math.min(L/n*.65,1.28),1.21,windowStyle);
          f.box(near,x,ground+.82,0,Math.min(L/n*.65,1.28)+.15,.082,.14,trim);
        }
      }
    }
  }
}

// Custom front elevations. Offsets are architectural design choices as
// fractions of the surveyed wall, measured from the street viewer's left.
export function elevation(parts,e,side,front){
  const {b,facade,near,shell,ground:g,top,level,storey,trim,baseStone,windowStyle,wallTint}=parts;
  const {length:L,pt,panel,box}=e,mid=L/2,id=b.i,style=finish[id];
  const zinc=0x5d5a56,ivory=0xe6e1d6;
  function light(x,y,w=style.width||1.31,h=style.wh||1.56,slot=windowStyle,casement=trim){
    box(facade,x,y-.044,.009,w+.165,h+.162,.058,casement);
    const room=Math.abs(Math.round(x*37+y*41+b.i%181))%10;
    const glass=slot>=10&&slot<=15?slot+(room===1||room===4?16:room<6?10:0):slot;
    panel(facade,x,y,.078,w,h,glass,[0xffffff,0xeee9db,0xd4dce1][Math.floor(x*6)%3]);
    if(rich){ // the sashes and the depth of the opening are in the finish
      box(near,x,y-.052,.012,w+.225,.032,.165,casement,true);
      box(near,x,y+h+.076,.012,w+.205,.040,.098,casement);
      return;
    }
    box(near,x,y-.077,.012,w+.246,.084,.185,casement);
    box(near,x,y+h+.064,.02,w+.225,.077,.118,casement);
    if(slot===10||slot===12||slot===14){
      box(near,x,y+h*.663,.078,w-.098,.041,.027,casement);
    }
  }
  function entry(x,w=1.21,awning=1.03,colour=zinc){
    const dh=Math.min(2.26,top-g-.16);
    const [u,,v]=pt(x,0);
    b.doorPoint=[u,v];b.frontWall=side;
    box(facade,x,g-.04,.015,w+.26,dh+.12,.059,trim);
    panel(facade,x,g,.081,w,dh,8);
    if(w>1.45)box(near,x,g,.08,.063,dh,.058,ivory);
    for(let i=0;i<3;i++)box(near,x,g-1,.38*i,w+.57+.11*i,1-i*.146,.39,baseStone,true);
    if(awning>0){
      box(facade,x,g+dh+.095,0,w+.72,.13,awning,colour,true);
      for(let n of [-1,1])box(near,x+n*(w/2+.18),g+dh-.28,0,.065,.37,awning*.35,colour,true);
    }
  }
  function railing(x,y,w,d,col){
    box(facade,x,y-.12,0,w,.14,d,baseStone,true);
    box(facade,x,y+.86,d-.08,w,.072,.089,col,true);
    for(let i=0;i<=Math.ceil(w/.15);i++)box(near,x-w/2+w*i/Math.ceil(w/.15),y,d-.06,.032,.88,.04,col,true);
    for(const n of [-1,1])box(near,x+n*(w/2-.06),y+.86,0,.07,.07,d,col,true);
  }
  function pipe(x){
    box(facade,x,g-.06,.067,.088,top-g+.05,.113,zinc);
    box(near,x,g,.052,.11,.14,.212,zinc,true);
  }
  function loading(x,w,h,col){
    box(facade,x,g-.08,0,w+.22,h+.16,.06,0x52473d);
    panel(facade,x,g,.073,w,h,6,col);
    for(const j of [-1,1]){
      box(near,x+j*.044,g,.074,.056,h,.068,0x483a31);
      for(const k of [.17,.83])box(near,x+j*w*.403,g+h*k,.09,w*.18,.067,.08,0x45413c);
    }
    box(facade,x,g+h+.07,.018,w+.46,.17,.169,baseStone);
  }
  function number(){
    if(!b.address)return;
    const [x,y,z]=pt(.59,g+1.85,.114);
    b.plaque=[x,y,z,Math.atan2(-e.tz,e.tx),b.address.split(' ').at(-1)];
  }
  function sign(text,x,y,w,h,depth){
    const [u,,v]=pt(x,y,depth);
    b.shopPlate=[u,y,v,Math.atan2(-e.tz,e.tx),text,w,h];
  }
  function dish(x,y){
    box(near,x,y-.22,.02,.061,.46,.21,0x605e5a,true);
    for(let i=0;i<20;i++){
      const rim=n=>pt(x+.242*Math.cos(n*Math.PI/10),y+.324*Math.sin(n*Math.PI/10),.28+.134*Math.cos(n*Math.PI/10));
      near.face([pt(x,y,.213),rim(i),rim(i+1)],0,0xd3cfc6);
    }
    box(near,x,y-.09,.21,.023,.024,.193,0x53504c,true);
    box(near,x,y-.107,.398,.056,.059,.053,0x8c867d,true);
  }
  // The first three seconds of the owner's 25 Dec clip show the gable
  // at left, three upper lights facing the square and a darker end bay.
  if(id===655484198&&(side===1||side===2)){
    const yard=side===2,brickRed=0x8c4336;
    for(const [y,h,d] of [[storey-.17,.13,.084],[top-g-.32,.12,.13],[top-g-.15,.16,.17]]){
      box(facade,mid,g+y,0,L+.08,h,d,brickRed);
    }
    if(!yard){
      const peak=parts.height([pt(mid,0)[0],pt(mid,0)[2]]);
      facade.face([pt(.55,top+.08,.024,0,1),pt(L-.55,top+.08,.024,L/3,1),
        pt(mid,peak-.23,.024,L/6,0)],3,0xb5805f);
      box(facade,mid,top+.04,.02,L+.07,.11,.14,0x694139);
    }
    for(const u of yard?[.122,.327,.53]:[.16,.393,.608,.84]){
      light(L*u,g+storey+.53,1.39,1.52,13,ivory);
      if(yard&&u===.53)entry(L*u,1.43,0);
      else if(!yard&&u===.393)panel(facade,L*u,g,.051,1.38,2.18,7);
      else light(L*u,g+.52,1.39,1.41,13,ivory);
    }
    if(yard){
      // Narrow plaster repairs and the pale panel under the first window.
      for(const x of [.122,.327,.53]){
        box(facade,L*x,g-.025,.002,1.89,2.11,.023,0xd4b79c);
      }
      box(facade,L*.142,g+2.02,.087,2.82,1.02,.052,0xe3ded3);
      // Only the colour blocks of the faded sign are legible.
      box(facade,L*.142,g+2.1,.14,2.64,.073,.014,0x5b797b);
      box(facade,L*.095,g+2.31,.14,.46,.49,.014,0x668483);
      for(const y of [2.4,2.61])box(facade,L*.168,g+y,.14,1.45,.065,.014,0x718082);
      const bay=(u,y)=>pt(L*u,y,.033,L*u/3.15,(g-y)/3.15);
      facade.face([bay(.71,g),bay(.998,g),bay(.998,top-.13),bay(.71,top-.13)],3,brickRed);
      for(const u of [.773,.919])light(L*u,g+storey+.24,1.46,1.89,12,0x684035);
      panel(facade,L*.858,g,.061,1.78,1.85,9,0x674137);
      pipe(L*.718);
      number();
    }
    pipe(.22);
    return true;
  }
  if(id===655484196){
    if(side===1)brickWing(parts,e);
    if(side<=2)return true;
  }
  if(id===659613555&&side===0){ // No. 4, timber transoms and paired doors
    for(const u of [.071,.204,.343,.63,.762,.901]){
      const x=u*L;
      light(x,g+.67,1.17,1.86,12,0x6f5849);
      box(near,x,g+2.598,.019,1.45,.095,.154,0x715b4b);
      box(near,x,g+.569,.017,1.37,.092,.139,0x604e40);
    }
    const x=L*.486;
    entry(x,1.54,0);
    for(const s of [-1,1]){
      const centre=x+.38*s;
      panel(facade,centre,g+.03,.119,.751,2.18,7,0x805939);
      for(let j=0;j<3;j++)box(near,centre,g+.14+.681*j,.125,.577,.526,.026,0xc0a37a);
      box(near,x+s*.108,g+1.12,.154,.094,.035,.068,0xc0ad81);
    }
    box(facade,x,g+2.26,.089,1.51,.273,.075,0x3e3730);
    box(near,x,g,.128,.045,2.19,.043,zinc);
    const y=g+2.93;
    for(const [a,d] of [[.013,.337],[.637,.987]]){
      const h=top-y-.14;
      if(h>0)panel(facade,L*(a+d)*.5,y,.022,L*(d-a),h,6,0x9f805f);
    }
    for(const y of [g+.12,g+2.88,top-.24])box(near,mid,y,.047,L,.097,.083,0x664a37);
    number();return true;
  }
  if(id===659613541&&side===1){
    for(const x of [.27,.74])light(x*L,g+.59,1.36,1.29,13,ivory);
    dish(.527*L,g+1.66);
    box(near,mid,g+.45,.043,L,.071,.061,0x885b4b);
    number();return true;
  }
  if(id===-64150060021005&&side===7){ // No. 8, tiled porch on two pairs of piers
    const x=.375*L;
    entry(x,1.08,0);
    panel(facade,x,g,.111,1.08,2.26,7,0x4c3027);
    box(facade,x,g+2.661,0,4.52,.146,1.94,0x715048,true);
    box(facade,x,g+2.807,0,4.39,top-g-2.65,1.8,wallTint,true);
    for(const s of [-1,1]){
      for(const d of [1.24,1.66])box(facade,x+1.38*s,g-.31,d,.216,3.05,.216,0xeee7d9,true);
      box(near,x+s*1.38,g-.41,1.16,.34,.33,.84,baseStone,true);
      light(x+s*.123*L,g+.99,.506,1.04,12,0x49332b);
    }
    for(const u of [.132,.618])light(u*L,g+.81,1.63,1.43,12,0x47352c);
    const bay=L*.834;
    box(facade,bay,g-.12,.01,3.73,2.61,.065,0x412d29);
    for(let j=0;j<12;j++)box(facade,bay,g-.087+j*.205,.078,3.47,.192,.037,0x563832);
    box(near,bay,g+.83,.12,.34,.036,.041,0xc3b7aa);
    number();return true;
  }
  if(id===659613517&&side===9){
    light(.79*L,g+.73,1.11,1.59,10);
    panel(facade,.287*L,g+.73,.035,1.23,1.59,1,0x807970);
    return true;
  }
  if(id===659613517&&side===7){
    const x=.228*L;
    entry(x,1,0);
    for(let j=0;j<6;j++)box(near,x-.42+.168*j,g,.103,.023,2.16,.031,0x393330);
    light(.71*L,g+.677,1.64,1.74,15);
    railing(mid,g+2.71,L+.06,1.09,0x403833);
    dish(L*.044,g+3.99);
    panel(facade,x,g+2.72,.099,.939,1.82,9,0xcca77d);
    light(.706*L,g+3.18,1.16,1.36,13);
    number();return true;
  }
  if(id===659613521&&side===10){
    // The short return at the west end faces the bend. Three narrow
    // upper lights sit together above the porch, below the clipped roof.
    entry(mid,1.04,.8);
    box(facade,mid,top-.315,.008,2.14,1.41,.039,0xa39a89);
    for(let i=-1;i<=1;i++)light(mid+.624*i,top-.212,.49,1.16,11,ivory);
    pipe(L-.094);
    return true;
  }
  if(id===659613521&&(side===7||side===8)){
    const east=side===7;
    for(let j=0;j<10;j++){
      const w=j%2?.247:.408,h=(top-g)/10;
      box(near,east?w/2:L-w/2,g+j*h,.015,w,h-.014,.052,0xab9b82);
    }
    if(east){
      light(L*.601,g+.82,1.21,1.64,10,ivory);
      light(L*.473,top+.085,1.53,1.16,13,ivory);
    }else{
      for(const u of [.168,.447,.801])light(u*L,g+.81,1.16,1.58,10,ivory);
      pipe(.193);number();
    }
    return true;
  }
  // Single-storey street elevations, counted from the road. Keep the
  // cadastral side entrances. The public wall need not contain a door.
  if(side===3&&[659613522,659613554,659613551,659613552,659613544,659613535,659613538].includes(id)){
    if(id===659613522){
      for(const x of [.22,.72])light(x*L,g+.77,1.39,1.53,13,ivory);
    }else if(id===659613554){
      for(const x of [.302,.693])light(x*L,g+.866,1.54,1.85,14,ivory);
    }else if(id===659613551){
      for(const u of [.256,.727]){
        const x=u*L;
        light(x,g+.78,1.13,1.57,10,ivory);
        box(near,x,g+.665,.08,1.29,.156,.26,0x824c37,true);
        box(near,x,g+.814,.095,1.25,.126,.22,0x536636,true);
      }
    }else if(id===659613552){
      for(const x of [.54,.91])light(x*L,g+.78,1.05,1.49,11,ivory);
    }else if(id===659613544){
      for(const [u,w] of [[.51,.99],[.815,1.43]]){
        const x=L*u;
        light(x,g+.765,w,1.38,13,ivory);
        for(const s of [-1,1])box(facade,x+s*(w/2+.116),g+.728,.019,.182,1.469,.048,0xad5940);
      }
      for(const s of [-1,1])for(let j=0;j<16;j++){
        const w=j%2?.28:.168,h=(top-g)/16;
        box(facade,s<0?w*.5:L-w*.5,g+j*h,.021,w,h-.008,.045,0xb46047);
      }
    }else if(id===659613535){
      light(L*.576,g+.86,1.13,1.4,11,ivory);
    }else{
      for(const x of [.137,.487,.825])light(x*L,g+.75,1.08,1.27,13,0xf6f0e5);
    }
    number();return true;
  }
  if(id===659613553&&side===3){
    entry(L*.19,1.04,0);
    panel(facade,L*.19,g,.105,1.04,2.25,7,0x56352a);
    box(near,L*.304,g+1.91,.013,.055,.51,.061,0x392f2a);
    box(near,L*.304,g+2.25,.04,.16,.105,.214,0x463c37,true);
    light(.397*L,g+.74,.7,1.61,11,ivory);
    light(.716*L,g+.74,1.86,1.61,13,ivory);
    box(near,mid,g+.13,0,L,.097,.085,0xa99a83);
    number();return true;
  }
  if(id===659613531&&side===6){
    for(const u of [.44,.697])light(L*u,g+.73,1.13,1.49,11,ivory);
    pipe(L*.112);number();return true;
  }
  if(id===659613540&&side===0){
    entry(L*.213,1.04,.89,0x843d35);
    for(const u of [.526,.81])light(L*u,g+.75,1.24,1.63,13,0x614d44);
    number();return true;
  }
  if(id===659613547&&side===1){
    // The yard side is rendered over the old brick. A continuous row
    // of high windows stops at the full-height loading doors.
    const h=top-g;
    for(const [u,w,col] of [[.102,3.8,0x6f5848],[.277,3.61,0x899190],[.388,4.11,0x7d3439],[.605,3.91,0x71564a]]){
      loading(L*u,w,h-(u===.388?.19:.37),col);
    }
    for(const [u,w] of [[.196,3.58],[.466,2.67],[.525,2.56],[.716,5.34],[.847,5.41],[.947,3.94]]){
      box(facade,L*u,top-.62,.023,w+.1,.524,.033,ivory);
      panel(facade,L*u,top-.574,.061,w,.43,0,0x39413e);
      for(let j=1;j<4;j++)box(near,L*u+w*(j/4-.5),top-.58,.061,.043,.46,.046,zinc);
    }
    for(const u of [.043,.234,.438,.554,.789,.902,.98])pipe(L*u);
    const x=L*.844;
    box(facade,x,g-.36,0,3.88,2.58,1.69,0xb7b5af,true);
    box(facade,x,g+2.217,-.04,4.19,.166,2.07,zinc,true);
    panel(facade,x+.43,g-.185,1.693,1.19,2.21,7,0x553832);
    box(near,x+.43,g-.6,1.674,1.51,.424,.513,baseStone,true);
    box(facade,L*.718,g+1.04,.04,3.33,.81,.065,0x5b733c);
    sign('KVANTA',L*.718,g+1.445,3.28,.776,.112);
    const [u,,v]=pt(x+.43,g,1.7);
    b.doorPoint=[u,v];b.frontWall=side;
    return true;
  }
  if(id===659613549){
    box(facade,mid,g-.39,.003,L,.662,.046,0x8e8646);
  }
  if(id===659613549&&side===7){
    const x=L*.41;
    box(facade,x,g-.08,.018,1.32,2.21,.046,0x6a6541);
    panel(facade,x,g,.078,1.11,2.08,7,0x50342b);
    for(const u of [.53,.814])light(L*u,g+.72,u===.53?.91:1.53,1.26,13,0x89854b);
    box(facade,x+.38,g+2.29,.033,3.29,.633,.124,0x566e36);
    sign('KVANTA',x+.38,g+2.61,3.22,.598,.17);
    return true;
  }
  if(id===659613549&&side===2){
    entry(mid,1.21,.85,0x4c603b);
    return true;
  }
  if(id===627762250&&side===3){ // main (east) elevation of Aizputes 17
    const x=L*.54;
    for(const f of [0,1])for(const u of [.125,.378,.679,.801,.912]){
      if(!f&&u===.378)continue;
      light(u*L,g+storey*f+.68,1.45,1.89,f?13:15,0xd0bea0);
    }
    box(facade,mid,g+storey-.09,.02,L,.225,.083,0xc0ad90);
    for(let j=.24;j<L;j+=.405)box(near,j,g+storey-.05,.105,.15,.13,.067,0x806950);
    const y=g+storey;
    panel(facade,x,y,.069,1.22,2.13,7);
    railing(x,y,3.2,1.25,0x534539);
    for(let j=0;j<5;j++)box(facade,x,y+.06+j*.136,1.25,3.19,.13,.046,0x69443a,true);
    box(facade,x,y+.74,1.25,3.19,.157,.046,ivory,true);
    box(facade,x,y+2.36,0,3.58,.12,1.46,0x5f5043,true);
    // Branching ivy, with a dark continuous underlayer and irregular leaves.
    let seed=303;
    function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    for(const [root,lean,h,w] of [[.28,.028,6.65,.63],[.32,.081,3.54,.8],[.44,.05,3.23,.95],
        [.48,.17,2.57,.54],[.28,-.058,2.35,.49],[.46,-.08,1.6,.57],[.60,.05,1.91,.54]]){
      for(let y=-.35;y<h;y+=.17){
        const t=y/h,center=L*(root+t*lean)+.21*Math.sin(y*2.6+root*13);
        const radius=w*Math.min(1,(1-t)*5+.2)*(.89+random()*.36);
        const z=.23+random()*.066;
        facade.face([pt(center-radius,g+y-.19,z),pt(center+radius,g+y-.19,z+.03),
          pt(center+radius*.93,g+y+.24,z+.02),pt(center-radius*.93,g+y+.27,z)],0,0x273b1c);
        for(let k=0;k<15;k++){
          const a=random()*6.28,r=.051+random()*.107,u=center+(random()-.5)*radius*2.41;
          const v=g+y+(random()-.5)*.43,d=.311+random()*.102;
          const leaf=(s,t)=>pt(u+r*(s*Math.cos(a)-t*Math.sin(a)),v+r*(s*Math.sin(a)+t*Math.cos(a)),d+.03*t);
          near.face([leaf(-.68,.17),leaf(0,-1.14),leaf(.77,.15),leaf(.5,.71),leaf(-.42,.66)],0,
            [0x335027,0x415e29,0x273e22,0x506632,0x304c23][k%5]);
        }
      }
    }
    pipe(.35);pipe(L-.35);number();return true;
  }
  if(id===663984053&&side===3){
    for(let j=0;j<level;j++){
      const y=g+j*storey+.73;
      for(let k of [-1,1]){
        light(mid+k*L*.282,y,2.09,1.49,15,0xbfb8ab);
        light(mid+k*L*.107,y,1.53,1.49,13,0xbfb8ab);
        light(mid+k*L*.046,y,.67,1.49,11,0xbfb8ab);
      }
    }
    for(const x of [L*.338,L*.662])pipe(x);
    number();return true;
  }
  if(id===659613529&&side===0){
    const x=L*.5;
    for(let j=0;j<6;j++)light(L*(.147+j*.141),g+storey+.68,2.72,1.89,10,0xada99d);
    box(facade,x,g-.035,.008,L*.783,2.62,.035,0xab6950);
    for(const s of [-1,1])for(let n=0;n<3;n++)light(x+s*(3.52+n*2.35),g+.61,2.26,1.8,s<0?13:15);
    entry(x,2,1.54,0x887567);
    for(let j of [-1,1])box(near,x+j*1.27,g-.17,1.36,.063,2.54,.065,zinc,true);
    box(facade,x,g+storey-.03,0,L,.099,.085,zinc);
    number();return true;
  }
  if(id===659613515&&side===0){ // brick return with segmental head
    for(let u of [.205,.5,.795])light(u*L,g+.86,1.65,1.93,14,ivory);
    const y=top-.21;
    for(let j=-17;j<=17;j++){
      const v=j/17,h=.53+.74*(1-v*v)**2;
      box(facade,mid+v*2.36,y,-.55,.147,h,.945,0xbc6542,true);
      box(near,mid+v*2.36,y+h,-.56,.155,.105,1.01,0x88442d,true);
    }
    panel(near,mid,y+.37,.402,.97,.45,13);
    for(const s of [-1,1])pipe(mid+s*2.53);
    number();return true;
  }
  if(id===627441602&&side===8){
    entry(mid,1.7,1.4,0x664238);
    for(let s of [-1,1])for(let u of [.187,.356])light(mid+s*L*u,g+.51,2.01,1.86,14);
    box(facade,mid,g+2.57,.05,4.44,.43,.16,0x784938);
    sign('GAISMA 2',mid,g+2.784,4.36,.41,.224);
    box(facade,mid,g+.089,0,L,.112,.075,0x876954);
    number();return true;
  }
  if(id===627441568&&side===3){
    loading(L*.467,4.74,2.51,0x675241);
    for(const x of [.18*L,.73*L,.88*L])light(x,g+1.42,1.58,.84,13,0x998267);
    panel(facade,mid,top+.65,.07,1.2,.89,6,0x4c392b);
    number();return true;
  }
  if(id===663984069&&side===1){
    panel(facade,mid,g,.013,L,6.53,3,0xb7bfb3);
    for(let y of [.91,4.05])for(let u of [.259,.713])light(u*L,g+y,2.1,1.52,15,0x869485);
    box(facade,mid,g+3.12,.024,L,.1,.104,0x7d867a);
    box(facade,mid,g+6.49,.04,L,.18,.17,zinc);
    for(let x of [.28,mid,L-.23])pipe(x);
    return true;
  }
  if(id===663984059&&L>10){
    for(let i=0,n=Math.floor(L/4.5);i<n;i++)loading(L*(i+.5)/n,3.21,Math.min(2.48,top-g-.25),0x6b8073);
    return true;
  }
  if((id===-64150060099001||id===-64150080012022)&&L>4){
    if(front)loading(mid,2.1,2.48,0x565e5b);
    for(let x of [.27*L,.73*L]){
      box(facade,x,top-1.7,.015,1.04,.82,.078,0x313535);
      for(let j=0;j<7;j++)box(near,x,top-1.64+.106*j,.086,1,.045,.072,0x85897e);
    }
    box(facade,mid,top-2.27,.022,L,.18,.16,0x85857c);
    number();return true;
  }
  if(id===663984076&&b.range==='hall'&&side===1){
    // Recessed brick end wall and narrow arched ventilator.
    box(facade,mid,g+1.92,.025,L-.98,2.22,.054,0xab704e);
    for(const h of [1.71,4.28])if(g+h<top+.18){
      box(facade,mid,g+h,0,L-.43,.174,.134,0x783c28);
      for(let x=.42;x<L-.38;x+=.3)box(near,x,g+h+.11,.12,.145,.143,.08,0x95513b);
    }
    light(mid,top+.33,.91,1.19,12,0x833e28);
    number();return true;
  }
  if(id===663984076&&b.range!=='hall'&&L>12){
    panel(facade,mid,g,.016,L,top-g,1,0xdbc48f);
    const n=Math.floor(L/6.1);
    for(let j=0;j<n;j++){
      const x=(j+.5)*L/n;
      loading(x-1.11,1.86,2.3,0x733133);
      light(x+1.19,g+1.28,1.26,.92,12);
    }
    return true;
  }
  if(id===659613546&&side===1){
    entry(L*.156,1.04,.66,0x784938);
    for(const u of [.412,.65,.862])light(L*u,g+.59,1.93,1.37,13,0x734939);
    for(const u of [.4,.64,.86])box(near,L*u,g+.12,.04,1.34,.32,.5,0x795442,true);
    return true;
  }
  if(id===627762240&&side===0){
    for(const s of [-1,1]){
      light(mid+s*L*.204,g+.86,1.19,1.77,10);
      light(mid+s*L*.112,top+.67,1.11,1.34,13);
      light(mid+s*L*.31,top+.48,.44,.55,13);
    }
    light(mid,top+3.09,.38,.45,13);return true;
  }
  const row=rows[id];
  if(row&&!front&&side===row[0]){
    for(const u of row.slice(1))light(L*u,g+(style.wh>1.55?.79:.8));
    number();return true;
  }
  return false;
}
const rows={
  659613539:[3,.127,.322,.647,.839],
  659613557:[1,.217,.46,.819]
};
