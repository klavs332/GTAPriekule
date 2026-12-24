export const kerbed=r=>!r.dirt&&(r.w>=6||r.one&&r.k==='primary'||r.name==='Galvenā iela');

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
      if(!repair)continue;
      // Occasional narrow sealed cracks or a darker rectangular inlay.
      for(let d=3+random()*11;d<len-3;d+=8+random()*(local?16:31)){
        const s=(random()-.5)*(r.w-2.1),w=.26+.5*random(),l=Math.min(len-d-.3,1+random()*4.1);
        if(random()<.5){
          const p=[pt(d,s-w),pt(d+.12,s+w),pt(d+l-.21,s+w+.06),pt(d+l,s-w+.07)];
          marks.push({p,color:random()<.84?'#29282745':'#bcb6a939',seam:true});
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
    if(!!m.edge!==edge||!high&&!m.tracks)continue;
    path(m.p);
    if(m.tracks){
      stroke(m.dirt?'#dab58732':'#27272b13',m.width);
      if(high)stroke(m.dirt?'#ebc6a124':'#2523230f',m.width*.48);
    }else{
      c.closePath();c.fillStyle=m.color;c.fill();
      if(m.seam)stroke('#28272970',.042);
    }
  }
}
