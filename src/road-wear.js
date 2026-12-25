import {runwayPoint} from './airfield.js';

export const kerbed=r=>!r.dirt&&(r.edge?r.edge==='kerb':r.real>=6||r.one&&r.k==='primary'||r.name==='Galvenā iela');
const pondStart=-680,pondEnd=-382;
export const byPond=(road,z)=>road.name==='Aizputes iela'&&z>=pondStart&&z<=pondEnd;

/** Is [x,z] on the side of the road that has the gravel shoulder instead of a kerb? */
export const shouldered=(r,x,z,[u,v])=>byPond(r,z)?x>u:r.name==='Galvenā iela'&&x>=-125&&x<=55&&z>v;

// The pond side of Aizputes and the south side of Galvenā have worn
// gravel shoulders. Cut each affected run in map coordinates, keeping the
// opposite gutter. The location and shape of individual repairs are inferred.
function oldSurface(r,pt,len,a,b,marks,seams,random){
  const pond=r.name==='Aizputes iela',main=r.name==='Galvenā iela';
  if(!(pond||main)||r.bridge||r.one||r.dirt)return false;
  const axis=pond?1:0,start=pt(0,0)[axis],step=pond?b:a;
  if(Math.abs(step)<.5)return false;
  const side=Math.sign(pond?-b:a),edge=r.w/2-.18;
  function interval(lo,hi){
    const u=(lo-start)/step,v=(hi-start)/step;
    return [Math.max(0,Math.min(u,v)),Math.min(len,Math.max(u,v))];
  }
  const [begin,end]=pond?interval(pondStart,pondEnd):interval(-125,55);
  if(end>begin){
    const gravel=[],sand=[],n=Math.ceil((end-begin)/.39);
    for(let j=0;j<=n;j++){
      const d=begin+(end-begin)*j/n,t=start+step*d;
      const w=(pond?.74:.53)+.14*Math.sin(t*.51)+.06*Math.cos(t*1.41)+.25*(random()-.5);
      gravel.push(pt(d,side*(edge+w)));
      sand.push(pt(d,side*(edge+w*(.45+.4*random()))));
    }
    for(const p of [gravel,sand]){
      p.push(pt(end,side*(edge-.1)),pt(begin,side*(edge-.1)));
      marks.push({p,color:p===sand?'#e1beb4':'#c6a59f',edge:true,shoulder:true});
    }
  }
  if(pond){
    const [lo,hi]=interval(pondStart,-475);
    // Both ends of the seal follow the same world-space curve through
    // the bends. The fine, almost black joint sits just west of the axis.
    let prev;
    for(let i=0,n=Math.ceil((hi-lo)/1.44);n>0&&i<=n;i++){
      const d=lo+(hi-lo)*i/n,t=start+step*d;
      const s=-.21+.048*Math.sin(t*.34)+.017*Math.sin(t*1.91);
      const w=(.052+.012*Math.sin(t*.47)+.009*Math.cos(t*1.91))*(t< -575?1:.56);
      const pair=[pt(d,side*(s-w)),pt(d,side*(s+w))];
      if(prev)seams.push({p:[...prev,pair[1],pair[0]],tar:true});
      prev=pair;
    }
  }
  const [lo,hi]=pond?interval(-857,pondEnd):interval(-180,55);
  if(hi<=lo)return false;
  // Pale, long cuts, often with a shorter splice at one end. The
  // surface by the pond is smoother than the older centre and depot.
  for(let d=lo+random()*3;d<hi-1.6;d+=3+random()*6){
    const t=start+step*d;
    if(pond&&t< -578&&t> -705)continue;
    const w=.43+random()*.83,l=Math.min(hi-d,2.7+random()*7);
    const s=side*(random()<(pond?.72:.5)?1:-1)*(.52*w+.24+random()*(edge-1.09*w-.48));
    const at=(u,v)=>pt(d+u*l,s+v*w);
    const p=[at(.02,-.48),at(0,.52),at(.37,.49),at(.99,.52),at(1,-.46),at(.67,-.51)];
    marks.push({p,color:random()<.4?'#ccc5b927':'#504f541c',seam:true});
    if(random()<.54)marks.push({p:[at(.06,-.48),at(.07,.5),at(.24,.5),at(.24,-.49)],color:'#38383c23',seam:true});
  }
  return true;
}

// Where the damaged surface was cut back a second time, one edge has
// a step. Keep the chipped ends independent of the spacing along the road.
function patch(pt,d,s,w,l,age,seed){
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const side=rand()<.5?1:-1,reverse=rand()<.5;
  const at=(t,v)=>pt(d+l*(reverse?1-t:t),s+w*v*side);
  const p=[at(.11*rand(),-.74),at(.05*rand(),.52+rand()*.35),
    at(.09+.11*rand(),1),at(.27+.08*rand(),.92+rand()*.08)];
  if(l>1.5&&rand()<.4){
    const cut=.41+.28*rand(),lip=.32+.32*rand();
    p.push(at(cut,.97),at(cut+.02,lip),at(.91,lip+.05));
  }else p.push(at(.62,.95+.05*rand()),at(.81+.12*rand(),.52+.4*rand()));
  p.push(at(1,.17+.25*rand()),at(.91+.09*rand(),-.94),
    at(.61+.23*rand(),-.95+.18*rand()),at(.36,-1),at(.09+.1*rand(),-.9));
  const color=age<.2?'#23232a44':age<.6?'#32313536':age<.84?'#3b37342d':'#bcb6a92b';
  return {p,color,seam:true,fresh:age<.2};
}

function crackRuns(at,seams,seed){
  return (...points)=>{
    for(let i=1;i<points.length;i++){
      const [x,z]=at(...points[i-1]),[a,b]=at(...points[i]);
      const k=(.26+.061*(seed%4))/Math.hypot(a-x,b-z);
      const dx=(b-z)*k,dz=(x-a)*k;
      const p=[[x-dx,z-dz],[x+dx,z+dz],[a+dx,b+dz],[a-dx,b-dz]];
      seams.push({p,crack:[2,5,0,4,7,3][seed++%6]});
    }
  };
}

// Old station square. Measure along the kerb towards the east and then
// inwards from Raiņa iela. Keep the repairs clear of the running lane.
function stationWear(marks,seams){
  const at=(u,d)=>[452.76+.908*u-.419*d,-490.68+.419*u+.908*d];
  // The cutbacks cluster on the left as one enters the square. Further
  // in, broader, faded patches have lost their sharply defined edges.
  let seed=1170;
  for(const [u,d,w,l,age] of [
    [4.1,4.87,.39,1.56,.36],[5.29,5.55,.29,.94,.71],[7.28,6.12,.51,1.83,.56],
    [6.8,8.48,.37,1.26,.79],[1.84,7.3,.28,.8,.67],[11.3,12.7,.74,2.14,.55],
    [-3.6,18.3,.55,2.46,.75],[23.6,24.3,.76,1.79,.48],[13.46,34,.54,3.54,.81]
  ]){
    const m=patch(at,u,d,w,l,age,seed++);
    marks.push(m);
    const stain=patch(at,u-l*.43,d+.32,w*2.35,l*1.98,age,seed++);
    marks.push({p:stain.p,color:age<.6?'#73554119':'#bcaa8f27'});
  }
  // Use the unsealed crack strips, letting a few runs fork at their bends.
  const split=crackRuns(at,seams,seed);
  split([-2.7,5.6],[1.3,6.78],[4.4,5.2],[8,5.84],[10.49,8.4]);
  split([4.4,5.2],[5.1,7.94],[4.13,11.38],[5.78,15.2]);
  split([5.1,7.94],[8.93,9.97],[11.71,13],[15.2,12.6],[19.17,14.73]);
  split([11.71,13],[10.9,17.1],[12.52,20.56],[10.36,23.12]);
  split([12.52,20.56],[16.19,21.14],[20.82,19.1]);
  split([-.75,12.22],[-2.63,15.31],[-2.25,18.4],[.89,20.5],[5,19.56]);
  split([-2.25,18.4],[-5.66,20.97]);
  split([28.1,16.75],[27.43,21.59],[24.26,24.65],[24.67,28.46]);
  split([24.26,24.65],[19.52,26.37],[16.3,25.24]);
  split([-4.4,30],[.39,29.3],[4.49,31.71],[9.61,30.23]);
  split([4.49,31.71],[4.84,35.18],[3.32,38.93]);
  split([13.15,30.65],[14.5,34.2],[18.79,36.57],[21.21,40.31]);
  split([18.79,36.57],[24.24,35.82],[26.48,33.24]);
}

// Inferred repairs along paving courses, with the most wear near the
// old apron and where vehicles turn at the ends of the strip.
function airfieldWear(marks,seams){
  let seed=4102;
  for(const [d,t,w,l] of [
    [6,-7.2,.51,3.8],[8,-6.8,.34,1.3],[15,5.1,.46,1.4],[25,-.6,.68,2.1],
    [64,10.2,.6,3.1],[107,-5.2,.48,5],[150,13,.83,3],[155,44,1.12,2.7],
    [127,83,.93,2.7],[137,76,1.2,5.8],[141,77,.61,2.9],[153,86,.52,1.6],
    [166,74,.81,4.4],[217,-3.3,.52,2],[299,-8.6,.94,4.5],[345,.3,.44,2.9],
    [370,-5.1,.81,3.3],[378,2.7,.73,3.5],[381,-2.8,.57,1.7],[392,7.3,.75,3.4]
  ])marks.push(patch(runwayPoint,d,t,w,l,.22+seed%6*.12,seed++));
  const split=crackRuns(runwayPoint,seams,seed);
  for(const d of [5,13,28,65,112,159,224,269,313,365,376,383,395]){
    const t=1.6*Math.sin(d),side=d%2?1:-1;
    split([d+t,-14*side],[d,-9*side],[d-t,-6*side],[d+.66,-2*side],
      [d+.69+t,side],[d-1,4*side],[d-t,8*side]);
    if(d%3===1)split([d-1,4*side],[d-3,5*side],[d-6,5.4*side]);
  }
  split([121,88],[126,85],[130,86],[134,82],[138,80],[144,81]);
  split([134,82],[133,77],[136,74],[135,70]);
  split([151.4,32],[155,31.7],[158.5,33]);
}

// Lay out dry-road wear once, in metres. A tile on either side of a seam
// paints the same part of a repair, including the wandering edge of the tar.
export function roadWear(roads){
  const marks=[],seams=[];
  for(const r of roads){
    if((r.w<3.4&&!r.track)||r.paving||r.circle||r.k==='raceway')continue;
    if(r.i===170649899)airfieldWear(marks,seams);
    if(r.i===683805937)stationWear(marks,seams);
    const local=r.k==='residential'||r.k==='living_street';
    const traffic=r.w>=4.8||r.dirt;
    const repair=r.name&&!r.bridge&&!r.dirt&&r.w>=5&&r.name!=='Galvenā iela';
    let seed=r.i;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=1;i<r.p.length;i++){
      const [x,z]=r.p[i-1],[u,v]=r.p[i],len=Math.hypot(u-x,v-z);
      if(len<.2)continue;
      const a=(u-x)/len,b=(v-z)/len,pt=(d,s)=>[x+a*d-b*s,z+b*d+a*s];
      // On garden and field tracks leave the underlying grass visible
      // between the ruts. Paint both strips before adjoining paved roads.
      if(r.track){
        const n=Math.ceil(len/.86),half=r.name==='Kanālu iela'?.55:.34;
        for(const side of [-1,1]){
          const left=[],right=[];
          for(let j=0;j<=n;j++){
            const d=j*len/n,s=side*.755+.117*Math.sin(d*.49)*Math.sin(Math.PI*j/n);
            const w=half+.054*Math.sin(d*.7)+(random()-.5)*.19;
            left.push(pt(d,s-w));right.push(pt(d,s+w));
          }
          marks.push({p:left.concat(right.reverse()),color:r.shade||'#b9946e',edge:true,shoulder:true});
        }
        continue;
      }
      // Narrow longitudinal seals visible at the Miera and Peldu
      // entrances and alongside the gardens on Raiņa. Avoid the square.
      if(!r.dirt&&(r.i===754049632&&x> -300||r.i===627441534||r.i===683805937&&x>540)){
        let prev;
        const n=Math.ceil(len/2.35);
        for(let j=0;j<=n;j++){
          const d=len*j/n,t=x+a*d;
          if(r.i===683805937&&(t<538||t>786))continue;
          const s=.044*Math.sin(t*.52)+.014*Math.cos(t*1.1),w=.061+.011*Math.sin(t*1.46);
          const pair=[pt(d,s-w),pt(d,s+w)];
          if(prev)seams.push({p:[...prev,pair[1],pair[0]],tar:true});
          prev=pair;
        }
      }
      // Raised strips of dust and exposed soil beside unkerbed streets.
      if(!kerbed(r)&&(local||r.dirt||r.edge==='sand'))for(const side of [-1,1]){
        const edge=r.w/2,p=[],thin=[];
        for(let j=0,n=Math.ceil(len/.85);j<=n;j++){
          const d=j*len/n,e=.14*Math.sin(d*.79)+.095*Math.cos(d*.37)+.19*random();
          // Here cars pulled over and wore a strip, there the grass has closed in.
          const worn=Math.max(0,Math.sin(d*.113+r.i%7+side)*.62+Math.sin(d*.291+side*2)*.38);
          const width=r.edge==='grass'?.10+e*.4+worn*.34:r.edge==='sand'?.38+e+worn*.3:.18+e+worn*.45;
          p.push(pt(d,side*(edge+width)));
          thin.push(pt(d,side*(edge+width+.22+.3*random()+worn*.35)));
        }
        // The inner edge is hidden under the road. Outside the bare strip the
        // colour lies between earth and lawn, and the shader breaks it into tufts.
        const inner=[pt(len,side*(edge-.1)),pt(0,side*(edge-.1))];
        marks.push({p:thin.concat(inner),color:r.edge==='sand'?'#a58a6460':'#8b7e6d70',edge:true},
          {p:p.concat(inner),color:r.edge==='sand'?'#bc9a79':'#8b7e6dcc',edge:true});
      }
      // A pair of wheel paths for each lane. Packed gravel is lighter,
      // whereas on asphalt the rubber leaves a darker band.
      if(traffic&&len>2)for(const lane of r.one||r.w<5?[0]:[-r.w/4,r.w/4]){
        for(const offset of [-.76,.76]){
          const p=[];
          for(let j=0,n=Math.ceil(len/4);j<=n;j++){
            const t=j/n,d=t*len;
            const drift=Math.sin(Math.PI*t)*(.096*Math.sin(.28*d+lane)+.09*(random()-.5));
            p.push(pt(d,lane+offset+drift));
          }
          marks.push({p,tracks:true,dirt:r.dirt,width:.82+random()*.32});
        }
      }
      if(oldSurface(r,pt,len,a,b,marks,seams,random)||!repair)continue;
      // Move larger inlays into the wheel path on marked roads, clear
      // of the painted line. Fine surface cracks can still cross it.
      for(let d=3+random()*11;d<len-3;d+=8+random()*(local?16:31)){
        const s=(random()-.5)*(r.w-2.1),w=.26+.5*random(),l=Math.min(len-d-.3,1+random()*4.1);
        if(random()<.5){
          const age=random(),offset=kerbed(r)&&Math.abs(s)<w+.25?(s<0?-1:1)*(w+.28+age*.65):s;
          marks.push(patch(pt,d,offset,w,l,age,seed));
        }else{
          const end=s+(random()-.5)*.8;
          const p=[pt(d,s-.32),pt(d,s+.32),pt(d+l,end+.32),pt(d+l,end-.32)];
          seams.push({p,crack:Math.floor(random()*8)});
        }
      }
    }
  }
  return {marks,seams};
}

export function paintWear(c,marks,path,stroke,edge,high){
  for(const m of marks){
    if(!!m.edge!==edge||!high&&!m.tracks&&!m.shoulder)continue;
    path(m.p);
    if(m.tracks){
      stroke(m.dirt?'#dab58732':'#27272b13',m.width);
      if(high)stroke(m.dirt?'#ebc6a124':'#2523230f',m.width*.48);
    }else{
      c.closePath();c.fillStyle=m.color;c.fill();
      if(m.seam)stroke(m.fresh?'#23212498':'#37313358',m.fresh?.062:.04);
    }
  }
}
