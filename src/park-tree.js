// Three irregular crowns for the old trees along the approaches to the
// manor. Local units are a fraction of tree height. Forks use the same
// positions at both detail levels, including branches carrying no leaves.
export function parkCrown(kind,lod,random,stick,spray){
  const birch=kind===2,slim=kind===1;
  const girth=birch?.009:slim?.013:.0185;
  const spread=birch?.23:slim?.197:.303;
  const start=birch?.20:slim?.42:.16;
  const vec=(a,d,y,o)=>[o[0]+Math.cos(a)*d,y,o[2]+Math.sin(a)*d];
  const limbs=birch?17:slim?13:16;
  const turn=random()*6.28,lean=slim?.091:birch?-.055:.022;
  const trunk=y=>[lean*y+.009*Math.sin(y*17),y,.012*Math.sin(12*y+turn)];
  const radius=y=>girth*(1.04-y)*(y<0?1.65:y<.037?1.28:1);
  const points=[-.04,.034,.099,start,start+.11,start+.23,.68,.82,.955];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    stick(trunk(a),trunk(b),radius(a),radius(b),lod?4:8);
  }
  if(!lod)for(let i=0;i<5;i++){
    const base=vec(i*2.39,girth*(birch?1.64:2.18),-.016,trunk(0));
    stick(base,trunk(.094),girth*.69,girth*.66,4);
  }
  for(let i=0;i<limbs;i++){
    const f=i/(limbs-1),angle=turn+i*2.397+(random()-.5)*.8;
    const a=start+(.78-start)*f,y=a+(.11+random()*.16)*(1-.32*f);
    const length=spread*(.77+.42*random())*(1-.64*f*f);
    const foot=trunk(a),elbow=vec(angle+.25,length*.52,a+(y-a)*.64,foot);
    const fork=vec(angle,length,y,foot);
    const scale=1-.6*f;
    stick(foot,elbow,girth*.59*scale,girth*.358*scale,lod?3:5);
    stick(elbow,fork,girth*.372*scale,girth*.14*scale,3);
    const shade=(.53+.42*f)*(.81+.47*random());
    for(let j=0;j<4;j++){
      const bearing=angle+(j-1.6)*1.37+random()*.68;
      const size=(.132+.107*random())*(slim?.59:1)*(birch?.87:1);
      const reach=(.22+random()*.35)*size;
      const level=y+(j===0?-.029:.012)+random()*.091;
      const end=vec(bearing,reach,level,fork);
      const tip=vec(bearing+.47,reach*.43,level+(birch?-.032:.038),end);
      const gain=shade*(.77+random()*.63)*(slim?1.32:1);
      const w=size*(lod?1.34:1),h=size*(birch?1.9:1.04)*(lod?1.15:1);
      if(!lod){
        stick(fork,end,.0029*scale,.0011,3);
        stick(end,tip,.0013,.00045,3);
      }
      if((lod||slim)&&j===3)continue;
      spray(...end,w,h,bearing,.36,gain,(i+j)%3);
      if(birch)spray(tip[0],tip[1]-h*.16,tip[2],w*.9,h*.82,bearing+1.6,-.05,gain*1.14,4,true);
      else spray(...tip,w*.86,h*.94,bearing+1.6,-.32,gain*1.14,(j+2)%3);
      if(!lod){
        const tuft=vec(angle,.043,level+(j%2?.043:-.04),tip);
        spray(...tuft,w*.61,h*.57,bearing+2.6,.64,gain*1.23,(i+j+1)%3);
        if(j===1)spray(...elbow,w*1.05,h,bearing+1,-.38,shade*.72,1);
      }
    }
  }
}
