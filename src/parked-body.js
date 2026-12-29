import * as T from 'three';

// Original geometry. Proportions, glass and trim references:
// https://www.volkswagen-newsroom.com/en/golf-4-19972003-19476
// https://www.volkswagen-newsroom.com/en/bora-19982005-19675
// https://www.media.stellantis.com/em-en/opel/press/25-years-ago-launch-of-the-opel-astra-g
// https://xr793.com/wp-content/uploads/2023/04/2008-Hyundai-Getz-Specsheet-AUS.pdf
// Metres, facing +Z. Half length, roof, rear and front axle, lower and upper
// ends of the rear glass, upper and lower ends of the windscreen.
const profiles=[
 [2.068,1.455,-1.34,1.17,-1.788,-1.48,.285,1.01],
 [2.163,1.427,-1.219,1.293,-1.495,-.802,.242,1.025],
 [2.178,1.51,-1.24,1.361,-1.896,-1.632,.331,1.093],
 [1.9125,1.485,-1.27,1.185,-1.642,-1.385,.328,1.095]
];
export const GETZ=3;
const pi=Math.PI,sides=[-1,1],mix=T.MathUtils.lerp,step=T.MathUtils.smoothstep;
const steps=(n,a=0,b=1)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n));
// Material number, linear colour supplied to the shared parked-car shader.
const paint=[1,0xffffff],glass=[2,0x1d2c37],steel=[3,0xb6bac0],bright=[3,0xe3e6e9];
const rubber=[0,0x191b1e],gap=[0,0x090b0e],trim=[0,0x282b30],dark=[0,0x3f454b];
const lens=[4,0x838991],red=[4,0xac0b11],clear=[4,0xb5b8b8],amber=[4,0xe28b30];
const plate=[5,0xffffff],reflector=[6,0xb1b5b4];
// Variants inside a role: a shut line drawn in the middle of a strip of paint, and a lamp
// housing or tail lens seen into the depth. Coloured bowls sit in the tail lamps.
const seam=[1.2,0xffffff],housing=[4.3,0x838991],ruby=[4.2,0xac0b11];
const redBowl=[6,0xc01016],amberBowl=[6,0xe8821c];
// Crowded towards both ends, where the panels turn over the edge.
const crowded=n=>steps(n,-1,1).map(u=>mix(u,Math.sin(u*pi/2),.75));

/**
 * `part` 'body' leaves the wheels out, 1 and -1 give just one wheel of that side, round and
 * centred on its axle, for a car that is driven (src/getz.js).
 */
export function parkedBody(type,far,part=''){
 const [L,H,rear,frontAxle,back,top,nose,base]=profiles[type],saloon=type===1,wagon=type===2;
 const getz=type===GETZ;
 const pos=[],colour=[],surface=[],index=[],exact=[],rims=[],tint=new T.Color();
 // Weld the seam on a closed ring and collapse its centre to a fan. Leave
 // adjacent patches separate so trim and shut lines keep their sharp edges.
 // `normal` gives the true direction of the surface at a point instead of the average of its
 // triangles, `soft` rounds the shading over to the neighbouring soft patches.
 function grid(mat,u,v,point,normal,soft){
  const cols=u.length,ids=[],start=index.length;
  tint.setHex(mat[1]);
  for(let j=0;j<v.length;j++)for(let i=0;i<cols;i++){
   const [x,y,z]=point(u[i],v[j]),row=j*cols,first=ids[row],above=ids[row+i-cols];
   let k=pos.length/3;
   if(i&&Math.abs(pos[3*first]-x)+Math.abs(pos[3*first+1]-y)+Math.abs(pos[3*first+2]-z)<1e-8)k=first;
   else if(j&&Math.abs(pos[3*above]-x)+Math.abs(pos[3*above+1]-y)+Math.abs(pos[3*above+2]-z)<1e-8)k=above;
   else{
    pos.push(x,y,z);colour.push(tint.r,tint.g,tint.b);if(normal)exact[k]=normal(x,y,z);
    if(mat[0]===6)surface.push(6,v[j]*Math.cos(u[i]),v[j]*Math.sin(u[i]));
    else surface.push(mat[0],i/(cols-1),j/(v.length-1));
   }
   ids.push(k);
   if(i&&j){
    const h=row+i,a=ids[h-cols-1],b=ids[h-cols],c=ids[h-1];
    if(a!==b&&b!==k)index.push(a,b,k);
    if(k!==c&&c!==a)index.push(a,k,c);
   }
  }
  if(soft||normal){
   // Both sides of a panel are drawn. Wind it so that the front is outside.
   let out=0;
   const n=new T.Vector3(),[a,b,c]=[0,1,2].map(()=>new T.Vector3());
   for(let i=start;i<index.length;i+=21){ // a sample will do
    a.fromArray(pos,3*index[i]);b.fromArray(pos,3*index[i+1]).sub(a);c.fromArray(pos,3*index[i+2]).sub(a);
    out+=n.crossVectors(b,c).dot(normal?b.fromArray(exact[index[i]]):a.setY(a.y-.6));
   }
   if(out<0)for(let i=start;i<index.length;i+=3)[index[i],index[i+1]]=[index[i+1],index[i]];
  }
  if(soft){
   const last=ids.length-cols,edges=[];
   for(let i=1;i<cols;i++)edges.push(ids[i-1],ids[i],ids[last+i-1],ids[last+i]);
   for(let k=cols;k<ids.length;k+=cols)edges.push(ids[k-cols],ids[k],ids[k-1],ids[k+cols-1]);
   rims.push(edges);
  }
 }
 const strip=(mat,U,fn,normal,soft)=>grid(mat,U,[0,1],fn,normal,soft);
 /** Neighbouring soft patches meet with different points on a common edge. Average their normals there. */
 function soften(n){
  const at=(list,k)=>[list[3*k],list[3*k+1],list[3*k+2]],result=new Map();
  // The room each edge takes and the room of all edges of a patch, a little wider than the reach below: most are nowhere near.
  const AIR=.008,rooms=rims.map(edges=>{
   const box=new Float64Array(edges.length*3),all=[1e9,1e9,1e9,-1e9,-1e9,-1e9];
   for(let e=0;e<edges.length;e+=2)for(let c=0;c<3;c++){
    const a=pos[3*edges[e]+c],b=pos[3*edges[e+1]+c],low=Math.min(a,b)-AIR,high=Math.max(a,b)+AIR;
    box[e*3+c]=low;box[e*3+c+3]=high;all[c]=Math.min(all[c],low);all[c+3]=Math.max(all[c+3],high);
   }
   return {box,all};
  });
  for(const mine of rims)for(const i of new Set(mine)){
   const [x,y,z]=at(pos,i),own=at(n,i),sum=[...own];
   for(let r=0;r<rims.length;r++){
    const other=rims[r],{box,all}=rooms[r];
    if(other===mine||z<all[2]||z>all[5]||x<all[0]||x>all[3]||y<all[1]||y>all[4])continue;
    let best=5e-5,near=null;
    for(let e=0,o=0;e<other.length;e+=2,o+=6){
     if(z<box[o+2]||z>box[o+5]||x<box[o]||x>box[o+3]||y<box[o+1]||y>box[o+4])continue;
     const a=other[e],b=other[e+1],az=pos[3*a+2],bz=pos[3*b+2],ax=pos[3*a],ay=pos[3*a+1],u=pos[3*b]-ax,v=pos[3*b+1]-ay,w=bz-az;
     const t=T.MathUtils.clamp(((x-ax)*u+(y-ay)*v+(z-az)*w)/(u*u+v*v+w*w||1),0,1);
     const d=(ax+u*t-x)**2+(ay+v*t-y)**2+(az+w*t-z)**2;
     if(d<best){best=d;near=[a,b,t]}
    }
    if(!near)continue;
    const theirs=own.map((_,c)=>mix(n[3*near[0]+c],n[3*near[1]+c],near[2]));
    if(theirs[0]*own[0]+theirs[1]*own[1]+theirs[2]*own[2]>-.1)theirs.forEach((v,c)=>sum[c]+=v);
   }
   const l=Math.hypot(...sum)||1;result.set(i,sum.map(c=>c/l));
  }
  for(const [i,v] of result)n.set(v,3*i);
 }
 const sections=crowded(far?8:16);
 const belt=z=>getz?.889-.047*z-.064*step(z,base,L-.22):
   .874-.026*z-.091*step(z,base,L-.22)-.029*step(-z,1.51,L);
 const width=z=>.856-.014*step(Math.abs(z),1.39,L);
 const skin=(y,z)=>width(z)-.039*step(-y,-.485,-.152)-.076*step(y,belt(z)-.174,belt(z)+.017)
   +.009*step(Math.abs(z),.79,1.13)+.009*Math.sin((y-.34)*pi/.47);
 const shoulder=z=>skin(belt(z),z);
 const slope=(f,a,b,h=.0015)=>[(f(a+h,b)-f(a-h,b))/(2*h),(f(a,b+h)-f(a,b-h))/(2*h)];
 const flank=(x,y,z)=>{const [u,v]=slope(skin,y,z);return [Math.sign(x),-u,-v]};
 const edge=L-.267;
 // Leave genuine openings in the sill. The lip follows the wheel centre,
 // with the inside folded back to a shadowed liner behind the tyre.
 const stations=[[-edge,.158]],arcs=[],doorPosts=[-.5,.064,.56];
 for(const z of [rear,frontAxle]){
  const arc=[[z-.369,.158],...steps(far?9:20,-pi/2,pi/2).map(a=>[z+.35*Math.sin(a),.31+.35*Math.cos(a)]),[z+.369,.158]];
  arcs.push(arc);stations.push(...arc);
  if(z===rear)for(const post of doorPosts)stations.push([post,.158]);
 }
 stations.push([edge,.158]);stations.sort((a,b)=>a[0]-b[0]);
 // At the corners the rows of the flank run into those of the bumpers without a crack.
 const tiers=top=>far?[.158,.33,.453,.573,top]:[.158,.24,.33,.453,.515,.573,.647,mix(.647,top,.6),mix(.647,top,.9),top];
 // Elsewhere the upper rows run level under the windows, whether there is an arch below or not.
 const low=[0,.18,.38,.58,.8],high=[.145,.105,.067,.032,0];
 for(const s of sides){
  grid(paint,stations,far?[0,1,3,4]:[0,1,2,3,4,5,6,7,8,9],([z,h],row)=>{
   const top=belt(z),y=Math.abs(z)===edge?tiers(top)[row]:far?mix(h,top,[0,.42,.6,.8,1][row]):row<5?mix(h,top-high[0],low[row]):top-high[row-5];return [s*skin(y,z),y,z];
  },flank,true);
  for(const arc of arcs){
   strip(gap,arc,([z,y],k)=>[s*(skin(y,z)-k*.32),y,z]);
   strip(gap,arc,([z,y],k)=>[s*.555,k?y:.146,z]);
   if(!far)grid(paint,arc,[0,.006,.02,.034],([z,y],v)=>{
    const a=Math.atan2(z-arc[Math.floor(arc.length/2)][0],Math.max(0,y-.31));
    const Y=y+v*Math.cos(a),Z=z+v*Math.sin(a);
    return [s*(skin(Y,Z)+.001+.006*Math.sin(v/.034*pi)),Y,Z];
   });
  }
  grid(trim,[rear+.369,frontAxle-.369],[0,.37,1],(z,t)=>{
   const y=.146+.051*t;
   return [s*(skin(y,z)+.003+.008*Math.sin(pi*t)),y,z];
  });
 }
 strip(gap,[-edge,edge],(z,t)=>[mix(-.795,.795,t),.157,z]);
 // Crown of the bonnet and rear deck.
 const deck=(z,q)=>[shoulder(z)*q,belt(z)+.048*(1-q*q)+.006*(1-q**8),z];
 const lid=(x,y,z)=>{const [u,v]=slope((x,z)=>deck(z,x/shoulder(z))[1],x,z);return [-u,1,-v]};
 for(const [a,b] of [[-edge,back],[base,edge]]){
  const zs=[a,...stations.map(([z])=>z).filter(z=>z>a&&z<b),b];
  grid(paint,sections,zs,(q,z)=>deck(z,q),lid,true);
  if(!far&&a===base)for(const s of sides){
   strip(seam,zs,(z,t)=>deck(z,s*(.861+.02*t)).map((v,i)=>i===1?v+.003:v),lid);
  }
 }
 // The outer corners of the glass, A pillars and roof share one section.
 const aft=t=>mix(back,top,t),fore=t=>mix(base,nose,t);
 const peak=z=>H-.082+.044*Math.sin(pi*T.MathUtils.clamp((z-top)/(nose-top),0,1));
 function side(s,z,t,offset=0){
  const x=mix(shoulder(z),wagon?.655:.636,t)+.034*Math.sin(pi*t);
  return [s*(x+offset),mix(belt(z),peak(z),t),z];
 }
 function pane(s,q,t,out=0){
  const z=s>0?fore(t):aft(t),[w,y]=side(1,z,t);
  return [q*w,y+.048*(1-q*q)+.006*(1-q**8)*(1-t)+out*.46,z+s*(out+.07*(1-q*q)*Math.sin(t*pi))];
 }
 const rail=(z,q)=>[q*(wagon?.655:.636),peak(z)+.048*(1-q*q),z];
 grid(paint,sections,steps(far?3:9,top,nose),(q,z)=>rail(z,q),null,true);
 for(const s of sides){
  // Windscreen and tailgate seals.
  const height=steps(far?2:8);
  // The glass ends under its frame. An edge shared with the paint would shine through as a broken line.
  // Distinct glass roles keep the Getz crack patterns attached to each pane.
  grid(getz&&s<0?[2.1,glass[1]]:glass,sections,height,(q,t)=>pane(s,.96*q,.02+.96*t,-.002));
  for(const edgeOfGlass of [0,1]){
   const sign=edgeOfGlass? -1:1;
   strip(gap,sections,(q,k)=>pane(s,.94*q,edgeOfGlass+sign*k*.041,.003));
   grid(paint,height,far?[0,1]:[0,.45,1],(t,k)=>pane(s,sign*(1-.07*k),t,.006*k),null,true);
  }
  if(!far&&(s>0||!saloon)){
   for(const w of s>0?[-1,1]:[0]){
    strip(rubber,steps(7),(q,k)=>pane(s,.87*q+(w<0?-.92:w>0?.02:-.48),.064+.059*q+.013*k,.014));
   }
  }
  if(!far&&s<0)strip(red,steps(8,-.226,.226),(q,k)=>pane(s,q,.89+k*.027,.006));
  // Rear pillars and dark B post. Glass is inset under painted roof gutters.
  const bay=(start,end,mat,low=0,high=1,out=0,soft=false)=>{
   const width=end(.5)-start(.5);
   grid(mat,steps(width<.28?1:far?3:8),steps(high-low<.09?1:far?3:8,low,high),
    (u,t)=>side(s,mix(start(t),end(t),u),t,out*(soft?(high-t)/(high-low):1)),null,soft);
  };
  const b=t=>-.356+.085*t,c=t=>-1.174+.071*t;
  const rearWindow=t=>aft(t)+[.224,.134,.116,.255][type]+.105*t**5+.05*step(-t,-.17,0);
  const frontWindow=t=>fore(t)-.069-.076*t**6;
  bay(aft,rearWindow,paint,0,1,0,true);
  bay(rearWindow,frontWindow,getz?[s<0?2.2:2.3,glass[1]]:glass,.01,.96);
  bay(frontWindow,fore,paint,0,1,0,true);
  bay(rearWindow,frontWindow,rubber,0,.055,.003);
  bay(rearWindow,frontWindow,paint,.917,1,.005,true);
  for(const post of wagon?[b,c]:[b])bay(t=>post(t)-.053,t=>post(t)+.048,trim,.04,.925,.009);
  if(getz){
   // Fixed corner light behind the rear door and a short lip above the hatch.
   bay(t=>-1.071+.098*t,t=>-1.045+.098*t,rubber,.05,.92,.008);
   grid(paint,sections,[0,.5,1],(q,t)=>[q*.639,peak(top)+.054*(1-q*q)-.022*t*t,top+.015-.105*t]);
  }
  if(!far){
   bay(rearWindow,frontWindow,saloon?steel:trim,.024,.044,.006);
   bay(rearWindow,frontWindow,rubber,.892,.919,.008);
   for(const post of [rearWindow,frontWindow])bay(t=>post(t)-.009,t=>post(t)+.009,gap,.045,.902,.012);
  }
  if(wagon)for(const z of [top+.11,top+.87,nose-.095]){
   strip(rubber,[z-.042,z+.042],(Z,k)=>[s*.547,peak(Z)+.003+.069*k,Z]);
  }
  if(wagon)grid(trim,steps(far?3:8,top+.047,nose-.057),steps(5,0,2*pi),
   (z,a)=>[s*.547+.022*Math.sin(a),peak(z)+.063+.021*Math.cos(a),z]);
  doors(s,b(0));
 }
 function doors(s,pillar){
  const outer=(z,y,d)=>[s*(skin(y,z)+d),y,z];
  // The Getz door mouldings have to fold with the dented panels in the ditch.
  const molding=[rear+.372,...(getz?doorPosts:[]),frontAxle-.374];
  if(!far){
   for(const z of [rear+.255,pillar,frontAxle-.452]){
    const bottom=z<-.8?.614:.194;
    strip(seam,steps(10,bottom,belt(z)),(y,k)=>outer(z-.006+.017*k+.026*Math.sin((y-.194)*pi/.69),y,.005),flank);
   }
   for(const z of [rear+.453,pillar+.157]){
    grid(paint,steps(6,-1,1),[0,.25,.7,1],(x,t)=>{
     const Z=z+.084*x;
     return outer(Z,belt(Z)-.13+t*.032,.004+.027*Math.sin(t*pi)*Math.sqrt(1-x*x));
    });
    strip(trim,[z-.076,z+.076],(Z,k)=>outer(Z,belt(Z)-.136+.008*k,.009));
   }
   strip(amber,steps(3),(u,k)=>outer(frontAxle-.382+.062*u,.634+.023*k,.008));
  }
  grid(saloon?paint:trim,molding,[0,.36,1],(z,t)=>outer(z,.409-.019*z+t*.059,.004+.012*Math.sin(pi*t)));
  // Mirror stalk, painted cap and recessed silvered back.
  const mz=base-.282,my=belt(mz)+.094;
  const post=steps(far?4:8,0,2*pi);
  grid(rubber,post,[.741,.814,.873],(a,x)=>[s*x,my+.012+.026*Math.cos(a),mz+.013+.031*Math.sin(a)]);
  const loop=steps(far?7:14,0,2*pi);
  grid(paint,loop,far?[0,.07,.63,1]:[0,.07,.5,.85,1],(a,v)=>{
   const r=Math.sqrt(1-v*v);
   return [s*(.907+.112*r*Math.cos(a)),my+.029+.061*r*Math.sin(a),mz-.05+.109*v-.03*r*Math.cos(a)];
  });
  for(const [mat,r] of [[trim,1],[steel,.84]])strip(mat,loop,(a,k)=>
   [s*(.907+.112*r*k*Math.cos(a)),my+.029+.061*r*k*Math.sin(a),mz-(mat===trim?.051:.053)-.03*r*k*Math.cos(a)]);
 }
 // A curved valance for each end. All of the lenses and inlays follow its
 // profile, including the returns around the rear corners of the estate.
 function ends(s){
  const front=s>0,limit=s*edge,height=belt(limit);
  const reach=(q,y)=>{
   const recess=.039*step(y,.452,.571)+.036*step(y,.647,height)+.064*step(-y,-.32,-.156);
   return s*(edge+(.267-recess)*(1-.34*q*q-.66*q**8));
  };
  const at=(x,y,d=0)=>[x,y,reach(x/skin(y,limit),y)+s*d];
  const qs=crowded(far?10:30);
  const face=(x,y)=>{const [u,v]=slope((x,y)=>at(x,y)[2],x,y);return [-s*u,-s*v,s]};
  /** A shut line across the end at height y, or upright at x. */
  const across=(w,y)=>strip(seam,qs,(q,k)=>at(q*w/2,y+(k-.5)*.017,.003),face);
  const upright=(x,a,b)=>strip(seam,steps(8,a,b),(y,k)=>at(x+(k-.5)*.017,y,.003),face);
  if(getz)strip(trim,qs,(q,t)=>[q*skin(.158,limit),.158,mix(limit,reach(q,.158),t)]);
  grid(paint,qs,tiers(height),(q,y)=>
    [skin(y,limit)*q,y,reach(q,y)],face,true);
  grid(paint,qs,far?[0,.83,1]:[0,.52,.78,.92,1],(q,t)=>{
   const [x,y,z]=deck(limit,q);
   return [x,mix(y,height,t**4),mix(z,reach(q,height),t)];
  },null,true);
  // Rounded trapezoids, with a separate width at each end. A small crown
  // on the reflectors lets the edge of a lens pick up the sky.
  function panel(mat,x,y,w,h,depth,taper=0,slope=0,corner=.012,crown=0){
   const columns=far?4:Math.max(3,Math.ceil(w/.064));
   const rows=h<.018?[0,1]:far||h<.06?[0,.5,1]:corner<.03?[0,.155,.5,.845,1]:[0,.038,.146,.32,.68,.854,.962,1];
   grid(mat,steps(columns,-1,1),rows,(a,t)=>{
    const inset=Math.min(corner,w*.42)*(1-Math.sqrt(Math.max(0,1-(2*t-1)**2)));
    const X=x+a*(w*.5-inset+taper*(t-.5));
    return at(X,y+h*(t-.5)+slope*a,depth+crown*(1-a*a)*4*t*(1-t));
   });
  }
  function disk(mat,x,y,r,d,inner=0){
   const count=far?8:22;
   strip(mat,steps(count,0,2*pi),(a,k)=>at(x+Math.cos(a)*(k?r:inner),y+Math.sin(a)*(k?r:inner),d+k*.003));
  }
  // Body-colour bumper shelf and rubber rub strip.
  const band=saloon?paint:trim;
  const bandWidth=t=>.004+.007*Math.sin(pi*t);
  grid(band,qs,[0,.5,1],(q,t)=>{
   const y=.434+.054*t,d=bandWidth(t);
   return [q*(skin(y,limit)+d),y,reach(q,y)+s*d*(1-q**8)];
  });
  if(!far){
   panel(saloon?steel:rubber,0,.45,1.651,.011,.017,0,0,.005);
   panel(trim,0,.192,1.58,.052,.012,0,0,.014);
   across(1.66,.517);
   for(const wing of sides){
    const Z=front?Math.max(frontAxle+.355,edge-.235):Math.min(rear-.355,-edge+.235);
    grid(band,[limit,Z],[0,.5,1],(z,t)=>{
     const y=.434+.054*t;
     return [wing*(skin(y,z)+bandWidth(t)),y,z];
    });
   }
  }
  if(getz){
   // Facelift Getz: oval H, swept headlamps and tall split tail lamps.
   const y=front?.636:.839;
   strip(bright,steps(far?10:22,0,2*pi),(a,k)=>at((.063+.009*k)*Math.cos(a),y+(.03+.008*k)*Math.sin(a),.039));
   if(!far){
    for(const sign of sides)strip(bright,[0,1],(t,k)=>at(s*(sign*.029+.024*t-.017+.011*k),y-.03+.06*t,.04));
    strip(bright,[0,1],(t,k)=>at(s*(.054*t-.027),y+.015*t-.013+.011*k,.042));
   }
   if(front){
    panel(gap,0,.634,.618,.134,.014,.078,0,.028);
    panel(gap,0,.287,.752,.13,.013,-.064,0,.039);
    if(!far)for(const h of [.26,.295,.33,.609,.661])panel(dark,0,h,h>.5?.54:.64,.01,.023);
    for(const sign of sides){
     const x=sign*.552;
     panel(gap,x,.627,.459,.18,.011,.055,sign*.038,.074);
     panel(housing,x,.627,.449,.17,.016,.055,sign*.038,.07,.009);
     if(far)panel(amber,x+sign*.17,.656,.064,.083,.037,0,sign*.014,.022);
     else{
      for(const [d,r] of [[-.107,.066],[.037,.066],[.157,.041]]){
       disk(bright,x+d*sign,.627+.13*d,r+.005,.026);
       disk(d>.1?amberBowl:reflector,x+d*sign,.627+.13*d,r,.028);
      }
      panel(trim,sign*.565,.296,.22,.115,.013,.028,.016*sign,.034);
      disk(reflector,sign*.58,.296,.045,.026);
     }
    }
   }else{
    panel(trim,0,.752,.33,.033,.02,0,0,.009);
    for(const sign of sides){
     const x=.678*sign;
     panel(gap,x,.758,.249,.358,.013,-.046,.029*sign,.049);
     panel(ruby,x,.758,.24,.349,.019,-.046,.029*sign,.047,.008);
     panel(clear,x,.783,.215,.076,.033,-.006,.018*sign,.009);
     if(!far){
      disk(amberBowl,x+sign*.052,.79,.034,.037);disk(reflector,x-sign*.047,.776,.034,.037);
      disk(redBowl,x-sign*.004,.872,.044,.032);disk(redBowl,x+sign*.006,.673,.056,.032);
      upright(.542*sign,.537,.93);
      panel(red,sign*.643,.292,.16,.039,.018,0,0,.013);
     }
    }
    if(!far){
     across(1.08,.533);
     // Raised GETZ lettering on the right of the tailgate, viewed from -Z.
     for(const [i,rows] of ['74757','74747','72222','71247'].entries()){
      for(let j=0;j<5;j++)for(let k=0;k<3;k++)if(rows[j]&(4>>k))
       panel(bright,-.323-.036*i-.009*k,.72-.009*j,.01,.01,.023,0,0,.001);
     }
    }
   }
  }else if(front){
   const w=[.552,.677,.603][type],splay=wagon?.087:saloon?.026:-.024;
   panel(wagon?steel:gap,0,.625,w+.02,.174,.011,splay);
   panel(gap,0,.625,w-.005,.151,.018,splay);
   if(!far){
    const bars=saloon?4:wagon?2:3;
    for(let i=0;i<bars;i++){
     const t=i/(bars-1),y=.674-.097*t,width=w-.011+splay*(.62-t*1.24);
     panel(wagon||saloon?dark:paint,0,y,width,.016,.024,0,0,.003);
     panel(wagon&&i===0?bright:saloon?steel:dark,0,y+.004,width,.005,.028,0,0,.002);
    }
   }
   disk(bright,0,.628,wagon?.046:.059,.031);
   if(!far){
    disk(gap,0,.628,wagon?.038:.05,.036);
    if(wagon)panel(bright,0,.628,.118,.013,.043,0,.013,.003);
    else for(const sign of sides)for(const dy of [-.013,.013])
     strip(bright,[0,1],(u,t)=>at(sign*.033*u,.597+dy+.047*u+.009*t,.044));
   }
   const intake=[.758,.685,.9][type];
   panel(gap,0,.284,intake,.111,.011,wagon?.048:-.051,0,.021);
   if(!far)for(const y of [.265,.297])panel(trim,0,y,intake-.044,.009,.017,0,0,.004);
   for(const sign of sides){
    const fog=(wagon?.615:.572)*sign;
    panel(rubber,fog,.29,wagon?.207:saloon?.353:.31,.109,.013,.012,.008*sign,.02);
    if(!far){
     for(const y of [.266,.292,.317])panel(dark,fog,y,wagon?.184:.268,.008,.022,0,.008*sign,.003);
     disk(steel,fog+.033*sign,.29,.04,.027);
     disk(reflector,fog+.033*sign,.29,.035,.03);
    }
    const inner=w*.5+.018,outer=wagon?.789:.779,x=sign*(inner+outer)*.5;
    const yc=wagon?.625:.626,span=outer-inner,h=saloon?.151:wagon?.145:.16;
    const slope=sign*(wagon?.03:saloon?.005:.012),taper=wagon?.057:saloon?.004:.018;
    const corners=saloon?.022:.046;
    panel(gap,x,yc,span+.016,h+.015,.014,taper,slope,corners);
    panel(far?lens:housing,x,yc,span,h,.019,taper,slope,corners,.006);
    if(far)continue;
    panel(steel,x,yc-h*.347,span-.071,.014,.025,taper*.09,slope*.9,.005);
    for(const high of [false,true]){
     const X=x+sign*(high?-.106:.049),Y=yc+slope*(X-x)/(span*.5),r=high?.051:.064;
     disk(bright,X,Y,r+.003,.031);
     disk(reflector,X,Y,r-.002,.034);
    }
    const indicator=x+sign*(span/2-.048);
    panel(clear,indicator,yc+slope*sign*.78,.054,.104,.032,.006,0,.015);
    panel(amber,indicator,yc+slope*sign*.78,.039,.037,.037,.003,0,.013);
   }
  }else{
   const h=wagon?.299:saloon?.174:.219,center=wagon?.712:.707;
   for(const sign of sides){
    const x=(wagon?.704:.643)*sign,w=wagon?.206:saloon?.383:.343;
    const slope=sign*(wagon?.005:saloon?.028:.012);
    panel(gap,x,center,w+.019,h+.016,.014,-.014,slope,.021);
    panel(ruby,x,center,w,h,.018,-.015,slope,.021,.009);
    panel(clear,x,center+h*.098,w-.018,h*.193,.033,0,slope,.004);
    if(!far){
     panel(amber,x+sign*w*.286,center+h*.098+slope*.58,w*.26,h*.175,.037,0,slope*.27,.005);
     // Round chambers behind the red glass, one above the other on the estate.
     for(const [u,v,r] of wagon?[[0,.33,.043],[0,-.12,.043],[0,-.36,.031]]:saloon?[[.27,-.25,.037],[0,-.25,.037],[-.27,-.25,.037]]:[[.23,-.24,.05],[-.2,-.24,.05]])
      disk(redBowl,x+sign*u*w,center+h*v+slope*2*u,r,.031);
     upright(sign*(x*sign-w*.5-.03),.55,.89);
    }
   }
   disk(steel,0,.804,.048,.016);
   disk(trim,0,.804,.036,.02);
   panel(trim,0,.712,.367,.037,.023,0,0,.012);
   if(!far){
    panel(steel,0,.725,.356,.008,.026);
    disk(steel,0,.804,.025,.025,.016);
    for(const sign of sides)for(let i=0;i<(sign<0?5:3);i++)
     panel(steel,sign*(.309+.019*i),.611,.013,.018,.017,0,.002,.001);
    across(1.12,.538);
    disk(steel,-.562,.194,.039,.039);
    disk(gap,-.562,.194,.03,.044);
   }
  }
  // The number plate itself stays planar. The bevel follows the bumper.
  const y=front?.434:.617;
  panel(trim,0,y,.563,.143,.025,0,0,.008);
  strip(plate,[-1,1],(q,t)=>[s*.26*q,y+(t-.5)*.11,reach(0,y)+s*.031]);
 }
 ends(1);ends(-1);
 function wheel(s,z){
  const loop=steps(far?12:28,0,2*pi);
  const rim=(a,r,x)=>[s*x,part?.307+r*Math.cos(a):Math.max(0,.307+r*Math.cos(a)),z+r*Math.sin(a)];
  const tire=far?[[.206,.842],[.302,.827],[.308,.649]]:[
   [.206,.833],[.222,.847],[.256,.85],[.288,.841],[.305,.82],[.312,.79],[.312,.675],[.303,.65],[.219,.642]
  ];
  grid(rubber,loop,tire,(a,[r,x])=>rim(a,r,x));
  strip(gap,loop,(a,k)=>rim(a,.21*k,.785));
  const count=[7,5,6,8][type];
  if(far){
   strip(steel,loop,(a,k)=>rim(a,.178+k*.029,.84+k*.003));
   for(let i=0;i<count;i++){
    const a=2*pi*i/count;
    strip(steel,[0,1],(t,k)=>rim(a+(k?1:-1)*mix(.365,.105,t),mix(.047,.188,t),.844));
   }
  }else{
   // Brake disc in the shade, the barrel, a rounded lip and spokes with flanks of their own.
   strip([3,0x4a4d50],loop,(a,k)=>rim(a,.062+.07*k,.791));
   grid([3,0x8d9195],loop,[[.186,.79],[.192,.835],[.199,.848],[.209,.846]],(a,[r,x])=>rim(a,r,x));
   const wide=[.105,.165,.13,.092][type];
   for(let i=0;i<count;i++){
    const a=2*pi*i/count;
    grid(steel,[-1,-.72,.72,1],[0,.2,.75,1],(c,t)=>{
     const r=mix(.042,.194,t),w=mix(wide*.32,wide*.24,t)+.012*(2*t-1)**4;
     return rim(a+c*w/r*.62,r,(Math.abs(c)<1?.848:.815)-.009*Math.sin(pi*t));
    });
   }
  }
  strip(steel,loop,(a,k)=>rim(a,k*.066,.856-k*.006));
  if(!far){
   strip(trim,loop,(a,k)=>rim(a,k*.025,.86));
   const bolts=getz?4:5;
   for(let i=0;i<bolts;i++){
    const a=2*pi*i/bolts;
    strip(trim,steps(6,0,2*pi),(b,k)=>[s*.857,.307+.045*Math.cos(a)+.008*k*Math.cos(b),z+.045*Math.sin(a)+.008*k*Math.sin(b)]);
   }
  }
 }
 if(!part)for(const s of sides)for(const z of [rear,frontAxle])wheel(s,z);
 // The overturned hatch shows its floor pan. Keep the exhaust, fuel tank,
 // stamped ribs and suspension in the same indexed mesh as the body.
 if(getz){
  const pan=[0,0x444442],metal=[0,0x87827a],rust=[0,0x785542];
  function tray(mat,x,z,w,l,y){
   const rim=[[-.8,-1],[.8,-1],[1,-.8],[1,.8],[.8,1],[-.8,1],[-1,.8],[-1,-.8],[-.8,-1]];
   grid(mat,rim,[[1,.173],[.93,y+.008],[.87,y],[0,y]],([u,v],[f,h])=>[x+u*w*f/2,h,z+v*l*f/2]);
  }
  function pipe(mat,a,b,r){
   const axis=new T.Vector3().subVectors(b,a).normalize();
   const u=new T.Vector3(0,1,0).cross(axis).normalize().multiplyScalar(r);
   const v=new T.Vector3().crossVectors(axis,u);
   strip(mat,steps(far?5:9,0,2*pi),(angle,t)=>(t?b:a).clone()
     .addScaledVector(u,Math.cos(angle)).addScaledVector(v,Math.sin(angle)).toArray());
  }
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  tray(pan,0,.03,1.26,3.38,.146);
  tray(trim,.15,-.757,.94,.62,.107);
  tray(trim,0,1.38,1.19,.76,.109);
  tray(metal,-.32,-1.49,.304,.487,.089);
  for(const z of [rear,frontAxle])pipe(trim,V(-.73,.207,z),V(.73,.207,z),.091);
  const line=[[.08,.12,1.34],[.08,.09,.75],[-.102,.105,.39],[-.102,.105,-.34],
    [-.415,.093,-.57],[-.415,.082,-1.09],[-.314,.11,-1.31],[-.314,.117,-1.88]];
  for(let i=1;i<line.length;i++)pipe(rust,V(...line[i-1]),V(...line[i]),.026);
  if(!far){
   tray(metal,-.102,.13,.142,.47,.074);
   tray(dark,.216,1.181,.43,.365,.086);
   for(const s of sides){
    tray(dark,s*.586,.028,.091,1.964,.121);
    for(let i=0;i<4;i++)tray(trim,.32*s,-.223+i*.254,.353,.054,.131);
    for(const z of [rear,frontAxle]){
     pipe(dark,V(s*.585,.13,z*.62),V(s*.749,.221,z),.034);
     pipe(steel,V(s*.51,.155,z),V(s*.797,.19,z),.027);
    }
   }
   strip(gap,steps(10,0,2*pi),(a,k)=>[-.314+.021*k*Math.sin(a),.117+.021*k*Math.cos(a),-1.881]);
  }
 }
 if(Number(part)){for(const list of [pos,colour,surface,index])list.length=0;wheel(part,0)}
 const geometry=new T.BufferGeometry();
 geometry.setIndex(index);
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colour,3));
 geometry.setAttribute('surface',new T.Float32BufferAttribute(surface,3));
 geometry.computeVertexNormals();
 const normals=geometry.attributes.normal.array;
 exact.forEach((n,i)=>{if(3*i<normals.length&&!Number(part)){const l=Math.hypot(...n);normals.set(n.map(v=>v/l),3*i)}});
 if(!Number(part))soften(normals);
 if(getz)geometry.scale(.962,1,1);
 if(Number(part))geometry.translate(0,-.307,0);
 return geometry;
}
