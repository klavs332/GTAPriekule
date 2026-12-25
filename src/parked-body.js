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

/**
 * `part` 'body' leaves the wheels out, 1 and -1 give just one wheel of that side, round and
 * centred on its axle, for a car that is driven (src/getz.js).
 */
export function parkedBody(type,far,part=''){
 const [L,H,rear,frontAxle,back,top,nose,base]=profiles[type],saloon=type===1,wagon=type===2;
 const getz=type===GETZ;
 const pos=[],colour=[],surface=[],index=[],tint=new T.Color();
 // Weld the seam on a closed ring and collapse its centre to a fan. Leave
 // adjacent patches separate so trim and shut lines keep their sharp edges.
 function grid(mat,u,v,point){
  const cols=u.length,ids=[];
  tint.setHex(mat[1]);
  for(let j=0;j<v.length;j++)for(let i=0;i<cols;i++){
   const [x,y,z]=point(u[i],v[j]),row=j*cols,first=ids[row],above=ids[row+i-cols];
   let k=pos.length/3;
   if(i&&Math.abs(pos[3*first]-x)+Math.abs(pos[3*first+1]-y)+Math.abs(pos[3*first+2]-z)<1e-8)k=first;
   else if(j&&Math.abs(pos[3*above]-x)+Math.abs(pos[3*above+1]-y)+Math.abs(pos[3*above+2]-z)<1e-8)k=above;
   else{
    pos.push(x,y,z);colour.push(tint.r,tint.g,tint.b);
    if(mat===reflector)surface.push(6,v[j]*Math.cos(u[i]),v[j]*Math.sin(u[i]));
    else surface.push(mat[0],i/(cols-1),j/(v.length-1));
   }
   ids.push(k);
   if(i&&j){
    const h=row+i,a=ids[h-cols-1],b=ids[h-cols],c=ids[h-1];
    if(a!==b&&b!==k)index.push(a,b,k);
    if(k!==c&&c!==a)index.push(a,k,c);
   }
  }
 }
 const strip=(mat,U,fn)=>grid(mat,U,[0,1],fn);
 const sections=steps(far?8:18,-1,1);
 const belt=z=>getz?.889-.047*z-.064*step(z,base,L-.22):
   .874-.026*z-.091*step(z,base,L-.22)-.029*step(-z,1.51,L);
 const width=z=>.856-.014*step(Math.abs(z),1.39,L);
 const skin=(y,z)=>width(z)-.039*step(-y,-.485,-.152)-.076*step(y,belt(z)-.174,belt(z)+.017)
   +.009*step(Math.abs(z),.79,1.13)+.009*Math.sin((y-.34)*pi/.47);
 const shoulder=z=>skin(belt(z),z);
 const edge=L-.267;
 // Leave genuine openings in the sill. The lip follows the wheel centre,
 // with the inside folded back to a shadowed liner behind the tyre.
 const stations=[[-edge,.158]],arcs=[];
 for(const z of [rear,frontAxle]){
  const arc=[[z-.369,.158],...steps(far?9:20,-pi/2,pi/2).map(a=>[z+.35*Math.sin(a),.31+.35*Math.cos(a)]),[z+.369,.158]];
  arcs.push(arc);stations.push(...arc);
  if(z===rear)stations.push([-.5,.158],[.064,.158],[.56,.158]);
 }
 stations.push([edge,.158]);stations.sort((a,b)=>a[0]-b[0]);
 for(const s of sides){
  grid(paint,stations,far?[0,.42,.8,1]:[0,.085,.275,.48,.7,.81,.905,.967,1],([z,h],t)=>{
   const y=mix(h,belt(z),t);return [s*skin(y,z),y,z];
  });
  for(const arc of arcs){
   strip(gap,arc,([z,y],k)=>[s*(skin(y,z)-k*.29),y,z]);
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
 for(const [a,b] of [[-edge,back],[base,edge]]){
  const zs=[a,...stations.map(([z])=>z).filter(z=>z>a&&z<b),b];
  grid(paint,sections,zs,(q,z)=>deck(z,q));
  if(!far&&a===base)for(const s of sides){
   strip(gap,zs,(z,t)=>deck(z,s*(.868+.006*t)).map((v,i)=>i===1?v+.0015:v));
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
 grid(paint,sections,steps(far?3:9,top,nose),(q,z)=>rail(z,q));
 for(const s of sides){
  // Windscreen and tailgate seals.
  const height=far?[0,.5,1]:[0,.05,.22,.53,.78,.95,1];
  grid(glass,sections,height,(q,t)=>pane(s,q,t));
  for(const edgeOfGlass of [0,1]){
   const sign=edgeOfGlass? -1:1;
   strip(gap,sections,(q,k)=>pane(s,q,edgeOfGlass+sign*k*.041,.003));
   strip(paint,height,(t,k)=>pane(s,sign*(1-.07*k),t,.005));
  }
  if(!far&&(s>0||!saloon)){
   for(const w of s>0?[-1,1]:[0]){
    strip(rubber,steps(7),(q,k)=>pane(s,.87*q+(w<0?-.92:w>0?.02:-.48),.064+.059*q+.013*k,.014));
   }
  }
  if(!far&&s<0)strip(red,steps(8,-.226,.226),(q,k)=>pane(s,q,.89+k*.027,.006));
  // Rear pillars and dark B post. Glass is inset under painted roof gutters.
  const bay=(start,end,mat,low=0,high=1,out=0)=>{
   const width=end(.5)-start(.5);
   grid(mat,steps(width<.28?1:far?3:8),steps(high-low<.09?1:far?3:8,low,high),
    (u,t)=>side(s,mix(start(t),end(t),u),t,out));
  };
  const b=t=>-.356+.085*t,c=t=>-1.174+.071*t;
  const rearWindow=t=>aft(t)+[.224,.134,.116,.255][type]+.105*t**5+.05*step(-t,-.17,0);
  const frontWindow=t=>fore(t)-.069-.076*t**6;
  bay(aft,rearWindow,paint);
  bay(rearWindow,frontWindow,glass);
  bay(frontWindow,fore,paint);
  bay(rearWindow,frontWindow,rubber,0,.055,.003);
  bay(rearWindow,frontWindow,paint,.917,1,.005);
  for(const post of wagon?[b,c]:[b])bay(t=>post(t)-.053,t=>post(t)+.048,trim,.04,.925,.009);
  if(getz){
   // Fixed corner light behind the rear door and a short lip above the hatch.
   bay(t=>-1.071+.098*t,t=>-1.045+.098*t,rubber,.05,.92,.008);
   grid(paint,sections,[0,.5,1],(q,t)=>[q*.639,peak(top)+.054*(1-q*q)-.022*t*t,top+.015-.105*t]);
   if(!far)strip(trim,steps(8),(t,k)=>side(s,-1.052+.098*t+.006*k,t,.012));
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
  const molding=[rear+.372,frontAxle-.374];
  if(!far){
   for(const z of [rear+.255,pillar,frontAxle-.452]){
    const bottom=z<-.8?.614:.194;
    strip(gap,steps(10,bottom,belt(z)),(y,k)=>outer(z+.005*k+.026*Math.sin((y-.194)*pi/.69),y,.004));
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
  grid(paint,loop,[0,.07,.63,1],(a,v)=>{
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
  const qs=steps(far?10:30,-1,1);
  if(getz)strip(trim,qs,(q,t)=>[q*skin(.158,limit),.158,mix(limit,reach(q,.158),t)]);
  grid(paint,qs,far?[.158,.33,.453,.573,height]:[.158,.23,.33,.41,.453,.515,.573,.647,mix(.647,height,.64),height],(q,y)=>
    [skin(y,limit)*q,y,reach(q,y)]);
  grid(paint,qs,far?[0,.83,1]:[0,.52,.78,.92,1],(q,t)=>{
   const [x,y,z]=deck(limit,q);
   return [x,mix(y,height,t**4),mix(z,reach(q,height),t)];
  });
  // Rounded trapezoids, with a separate width at each end. A small crown
  // on the reflectors lets the edge of a lens pick up the sky.
  function panel(mat,x,y,w,h,depth,taper=0,slope=0,corner=.012,crown=0){
   const columns=far?4:Math.max(3,Math.ceil(w/.057));
   const rows=h<.018?[0,1]:far||h<.06?[0,.5,1]:[0,.155,.5,.845,1];
   grid(mat,steps(columns,-1,1),rows,(a,t)=>{
    const inset=Math.min(corner,w*.42)*(1-Math.sqrt(Math.max(0,1-(2*t-1)**2)));
    const X=x+a*(w*.5-inset+taper*(t-.5));
    return at(X,y+h*(t-.5)+slope*a,depth+crown*(1-a*a)*4*t*(1-t));
   });
  }
  function disk(mat,x,y,r,d,inner=0){
   const count=far?8:18;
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
   panel(gap,0,.517,1.64,.006,.009,0,0,.001);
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
     panel(gap,x,.627,.465,.186,.013,.055,sign*.038,.074);
     panel(lens,x,.627,.451,.172,.019,.055,sign*.038,.07,.009);
     panel(amber,x+sign*.17,.656,.064,.083,.037,0,sign*.014,.022);
     if(!far){
      for(const d of [-.099,.059]){
       disk(steel,x+d*sign,.626+.15*d,.066,.032);
       disk(reflector,x+d*sign,.626+.15*d,.058,.035);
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
     panel(red,x,.758,.236,.34,.02,-.046,.029*sign,.045,.008);
     panel(clear,x,.783,.215,.076,.033,-.006,.018*sign,.009);
     if(!far){
      panel(amber,x+sign*.06,.793,.082,.062,.039,-.004,.008*sign,.007);
      for(const h of [.622,.679,.845])panel([4,0x851315],x,h,h>.8?.19:.206,.008,.035,0,.018*sign,.003);
      panel(gap,.54*sign,.742,.007,.409,.022,0,0,.001);
      panel(red,sign*.643,.292,.16,.039,.018,0,0,.013);
     }
    }
    if(!far){
     panel(gap,0,.536,1.09,.009,.021);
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
    panel(far?lens:dark,x,yc,span,h,.019,taper,slope,corners,.006);
    if(far)continue;
    panel(steel,x,yc-h*.347,span-.071,.014,.025,taper*.09,slope*.9,.005);
    for(const high of [false,true]){
     const X=x+sign*(high?-.106:.049),Y=yc+slope*(X-x)/(span*.5),r=high?.051:.064;
     disk(gap,X,Y,r+.005,.029);
     disk(steel,X,Y,r,.034);
     disk(reflector,X,Y,r-.005,.036);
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
    panel(red,x,center,w,h,.018,-.015,slope,.021,.009);
    panel(clear,x,center+h*.098,w-.018,h*.193,.033,0,slope,.004);
    if(!far){
     panel(amber,x+sign*w*.286,center+h*.098+slope*.58,w*.26,h*.175,.037,0,slope*.27,.005);
     for(const offset of [-.333,-.202,.33])panel([4,0x781018],x,center+h*offset,w-.027,.007,.034,0,slope,.003);
     panel(gap,sign*(x*sign-w*.5-.027),.724,.006,.351,.015);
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
    panel(gap,0,.538,1.12,.007,.012,0,0,.002);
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
  const loop=steps(far?12:26,0,2*pi);
  const rim=(a,r,x)=>[s*x,part?.307+r*Math.cos(a):Math.max(0,.307+r*Math.cos(a)),z+r*Math.sin(a)];
  const tire=far?[[.206,.842],[.302,.827],[.308,.649]]:[
   [.2,.836],[.232,.842],[.282,.842],[.304,.82],[.312,.79],[.312,.675],[.303,.65],[.219,.642]
  ];
  grid(rubber,loop,tire,(a,[r,x])=>rim(a,r,x));
  strip(gap,loop,(a,k)=>rim(a,.21*k,.795));
  strip(steel,loop,(a,k)=>rim(a,.178+k*.029,.84+k*.003));
  if(!far){
   strip(trim,loop,(a,k)=>rim(a,.213+k*.008,.843));
   strip(dark,loop,(a,k)=>rim(a,.143*k,.803));
   strip(steel,loop,(a,k)=>rim(a,.203+k*.004,.846));
  }
  const count=[7,5,6,8][type];
  for(let i=0;i<count;i++){
   const a=2*pi*i/count;
   strip(steel,far?[0,1]:[0,.1,.79,1],(t,k)=>
    rim(a+(k?1:-1)*mix(.365,.105,t),mix(.047,.188,t),.844+.009*Math.sin(pi*t)));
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
 if(getz)geometry.scale(.962,1,1);
 if(Number(part))geometry.translate(0,-.307,0);
 geometry.computeVertexNormals();
 return geometry;
}
