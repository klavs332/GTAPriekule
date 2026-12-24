export const kerbed=r=>!r.dirt&&(r.w>=6||r.one&&r.k==='primary'||r.name==='Galvenā iela');
const pondStart=-680,pondEnd=-382;
export const byPond=(road,z)=>road.name==='Aizputes iela'&&z>=pondStart&&z<=pondEnd;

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

// Lay out dry-road wear once, in metres. A tile on either side of a seam
// paints the same part of a repair, including the wandering edge of the tar.
export function roadWear(roads){
  const marks=[],seams=[];
  for(const r of roads){
    if(r.w<3.4||r.circle||r.k==='raceway')continue;
    const local=r.k==='residential'||r.k==='living_street';
    const traffic=r.w>=4.8||r.dirt;
    const repair=r.name&&!r.bridge&&!r.dirt&&r.w>=5&&r.name!=='Galvenā iela';
    let seed=r.i;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=1;i<r.p.length;i++){
      const [x,z]=r.p[i-1],[u,v]=r.p[i],len=Math.hypot(u-x,v-z);
      if(len<.2)continue;
      const a=(u-x)/len,b=(v-z)/len,pt=(d,s)=>[x+a*d-b*s,z+b*d+a*s];
      // Raised strips of dust and exposed soil beside unkerbed streets.
      if(!kerbed(r)&&(local||r.dirt))for(const side of [-1,1]){
        const edge=r.w/2,p=[];
        for(let j=0,n=Math.ceil(len/.85);j<=n;j++){
          const d=j*len/n,e=.14*Math.sin(d*.79)+.095*Math.cos(d*.37)+.19*random();
          p.push(pt(d,side*(edge+.20+e)));
        }
        // The inner edge is hidden under the road.
        p.push(pt(len,side*(edge-.1)),pt(0,side*(edge-.1)));
        marks.push({p,color:'#8b7e6dcc',edge:true});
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
