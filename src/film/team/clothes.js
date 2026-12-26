import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {wardrobe} from './wardrobe.js';

// All patterns below are cut in millimetres. +z faces the camera.
const V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI,{abs,exp,sin,cos,min,max}=Math;
const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>max(0,min(1,x)),fade=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const gauss=x=>exp(-x*x),fold=x=>gauss(x)*(1-2*x*x);
const shell=[
 // width, front depth, back depth, front height, outer height, back height
 [76,78,42,1578,1623,1627],
 [96,99,69,1559,1608,1605],
 [137,119,89,1523,1591,1585],
 [173,141,107,1476,1573,1558],
 [194,154,116,1426,1549,1517],
 [203,158,123,1375,1510,1470],
 [197,153,123,1324,1439,1400],
 [188,149,118,1260,1360,1325],
 [178,145,116,1200,1270,1244],
 [174,143,121,1144,1171,1163],
 [181,141,124,1109,1114,1113],
 [172,126,120,1084,1084,1084]
];
const bottom=shell.length-1;
function profile(t,i){
 const n=min(bottom-1,max(0,Math.floor(t))),a=shell[max(0,n-1)][i],b=shell[n][i],c=shell[n+1][i],d=shell[min(bottom,n+2)][i],q=t-n;
 return b+.5*q*((c-a)+q*(2*a-5*b+4*c-d+q*(3*(b-c)+d-a)));
}

// A repeat is about a hand's breadth. The warp, weft and the tartan are
// filtered together, so threads disappear smoothly with distance.
export function textile(type){
 const size=256,c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');
 let seed=9767;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 g.fillStyle=type==='plaid'?'#373e44':'#e7e7e7';g.fillRect(0,0,size,size);
 if(type==='plaid')for(let dir=0;dir<2;dir++){
  for(let base=0;base<256;base+=128){
   for(const [x,w,color] of [[4,37,'#18212abe'],[46,23,'#a8a39870'],[79,24,'#1c212396'],[12,3,'#828b9470'],[48,4,'#e6dfc9c7'],[63,2,'#ede5cbc9'],[92,2,'#8e7862b8'],[115,4,'#9b9b9575']]){
    g.fillStyle=color;g.fillRect(base+x,0,w,256);
   }
  }
  g.transform(0,1,1,0,0,0);
 }
 const pixels=g.getImageData(0,0,size,size),p=pixels.data;
 for(let y=0,k=0;y<size;y++)for(let x=0;x<size;x++,k+=4){
  const weave=type==='pique'?((x&2)===(y&2)?.075:-.075):type==='rib'?(x%4-1.5)*.064:((x+2*y)%4-1.5)*.033;
  const dye=1+weave+(rnd()-.5)*.133+.021*sin(PI*y/8)*sin(PI*x/16);
  for(let i=k;i<k+3;i++)p[i]*=dye;
 }
 g.putImageData(pixels,0,0);
 const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

export function clothes(index,style=wardrobe[index]){
 const group=new T.Group();group.name='Apģērbs';group.scale.setScalar(.001);
 const maps=new Map(),parts=new Map(),add=(geo,mat)=>{
  const m=new T.Mesh(geo,mat);
  if(!parts.has(mat))parts.set(mat,[]);
  parts.get(mat).push(m);return m;
 };
 function fabric(color,type='cotton',roughness=.81){
  if(type&&!maps.has(type))maps.set(type,textile(type));
  const map=maps.get(type)||null;
  return new T.MeshStandardMaterial({color,map,roughness,vertexColors:true,side:T.DoubleSide});
 }
 function solid(color,roughness=.72,metalness=0){return new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})}
 // A patch follows two families of curves. Its UVs measure distances along
 // each row, so cloth near the collar does not stretch to shoulder width.
 function sheet(material,n,m,point,shade=()=>1,repeat=114){
  const verts=[],colors=[],st=[],tri=[],prev=[],ys=new Float32Array(n+1);
  for(let j=0;j<=m;j++){
   const row=[],xs=[0],v=j/m;
   for(let i=0;i<=n;i++){
    const u=i/n,k=j*(n+1)+i,P=point(u,v),d=shade(u,v,P);
    row.push(P);verts.push(...P);colors.push(d,d,d);
    if(i)xs.push(xs[i-1]+P.distanceTo(row[i-1]));
    if(i&&j)tri.push(k-n-2,k-1,k-n-1,k-n-1,k-1,k);
    if(j)ys[i]+=P.distanceTo(prev[i]);prev[i]=P;
   }
   for(let i=0;i<=n;i++){
    const {x,y,z}=row[i];
    if(vest&&material===shirt)st.push((x-Math.sign(x)*z*.65)/103,(y+.36*z)/103);
    else st.push((xs[i]-xs[n]/2)/repeat,-ys[i]/repeat);
   }
  }
  const geo=new T.BufferGeometry();
  for(const [name,arr,width] of [['position',verts,3],['color',colors,3],['uv',st,2]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,width));
  geo.setIndex(tri);geo.computeVertexNormals();add(geo,material);
 }
 function cord(mat,curve,r=.65,n=34){
  const path=new T.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>curve(i/n)));
  add(new T.TubeGeometry(path,n,r,6,false),mat);
 }
 const {polo,track,quilt,vest,dress,contrast,opening,tucked}=wardrobe[style.top];
 const shirt=fabric(0xffffff,vest?'plaid':polo?'pique':'cotton',track?.56:.79);
 const coat=vest||quilt?fabric(0xffffff,'cotton',vest?.62:.49):shirt;
 const stitch=solid(0xffffff),piping=solid(0xffffff);
 const accent=(track||contrast)&&fabric(0xeeeae0,'cotton');
 const width=[1.035,.944,1.00,1.014,1.049,.926][index],phase=1.28*index+.63;
 const jacket=!tucked;
 const collar=fabric(0xffffff,polo||track?'rib':'cotton',jacket?.58:.81);
 group.userData.recolor=({topColor})=>{
  // The checked shirt under the vest keeps its own woven colours.
  const c=coat.color.setHex(topColor);
  if(!vest)shirt.color.copy(c);
  collar.color.copy(c).multiplyScalar(jacket?.78:1);
  stitch.color.copy(c).multiplyScalar(.77).addScalar(.035);
  piping.color.copy(c).multiplyScalar(.42);
 };
 group.userData.recolor(style);
 const spread=.48;
 const start=angle=>.15+(opening-.15)*clamp(1-abs(angle)/spread);
 function cut(a,t){
  const f=cos(a),s=sin(a),hem=fade(8.7,bottom,t);
  const ease=jacket?fade(7.5,10.8,t)*(track?17:8):0;
  const rx=profile(t,0)*mix(1,width,fade(.5,3.8,t)*(1-hem))+ease,rz=profile(t,f>0?1:2)+ease;
  let y=mix(profile(t,4),profile(t,f>0?3:5),f*f);
  const x=s*rx;
  // The sleeve joins the chest in a recessed fold. The shorter creases
  // spring from the armpit and from the two ends of the clavicle.
  const X=abs(x),side=x<0?-1:1,tilt=phase+side*.83;
  y+=(s*2.7*sin(phase)*fade(.3,3,t)+1.4*sin(8*a+phase)*fade(.9,3,t))*(1-hem);
  if(jacket)y-=hem*(41+4*sin(3*a+phase)+1.6*cos(9*a));
  const elbow=fade(114,178,X),creaseY=y+8*sin(tilt);
  let drape=-7.2*gauss((X-159-.113*(y-1390))/16)*gauss((y-1392)/72);
  drape+=elbow*(5.2*fold((creaseY-1416+.59*(X-180))/10)+3.6*fold((creaseY-1450+.85*(X-182))/8));
  drape+=3.8*fold((creaseY-1492+.38*(X-128))/9)*gauss((X-144)/57);
  drape+=3.4*fold((creaseY-1466-.58*(X-112))/8)*gauss((X-135)/68);
  drape+=2.1*fold((X-30-.68*(1514-creaseY))/9)*gauss((y-1482)/45);
  drape+=2.4*fold((creaseY-1380-.22*x)/13)*gauss((X-65)/92);
  drape+=1.3*sin(13*a+.013*y+phase)+.67*sin(31*a-.014*y+tilt);
  // Tension at the armpits and waist draws folds across the flanks.
  const sideFold=gauss((X-125)/71),low=gauss((y-1155)/77),back=fade(0,-.8,f);
  drape+=sideFold*(4.4*fold((creaseY-1303-.59*(X-101))/14)-3.7*fold((creaseY-1280-.44*X)/11));
  drape+=gauss((y-1250)/126)*(2.1*sin(17*a+sin(.019*y)+phase)+1.3*sin(24*a-.008*y));
  drape+=low*((jacket?1.8:3.3)*sin(20*a+.022*y+phase)+2.4*sin(31*a-.012*y+cos(6*a)));
  drape+=sideFold*(5.6*fold((creaseY-1173+.24*X+7*sin(6*a))/12)+3.6*fold((creaseY-1122-.14*X)/9));
  drape+=back*gauss((y-1365)/121)*(4*gauss((X-81)/48)-4.5*gauss(X/21));
  drape*=fade(.6,2.8,t)*(1-fade(10.03,bottom,t));
  const z=rz*f*(1+.20*s*s*fade(1,4,t)*(1-hem))+f*drape;
  return V(x+s*drape*.61,y,z);
 }
 function surface(a,t,lift=0){
  const p=cut(a,t),slope=fade(4.5,1.4,t);
  return p.addScaledVector(V(sin(a),slope*(.44+.85*abs(sin(a))),cos(a)).normalize(),lift);
 }
 function shade(a,t,p){
  const front=fade(.0,.82,cos(a)),pit=gauss((abs(p.x)-171)/27)*gauss((p.y-1400)/106);
  const under=gauss((abs(a)-.61)/.6)*gauss((t-1.6)/1.07);
  const edge=tucked?fade(.37,.48,abs(a))*gauss((t-1.51-1.15*exp(-2.2*(abs(a)-.46)))/.22):0;
  const shadeAtWaist=1-.23*fade(10.35,bottom,t)-.15*gauss((p.y-1129-10*sin(a*7+phase))/9);
  return (1-.36*pit-.32*front*under-.27*edge)*(.65+.35*fade(0,2,t))*shadeAtWaist;
 }
 const angle=u=>(2*u-1)*PI,depth=(a,v)=>mix(start(a),bottom,v);
 sheet(shirt,144,99,(u,v)=>{const a=angle(u);return surface(a,depth(a,v))},
  (u,v,p)=>shade(angle(u),depth(angle(u),v),p));
 // Fill the open V. The first row slips under the neck of the existing model.
 const inner=contrast?accent:quilt?fabric(0x16171b,'rib'):fabric(0xe4ded3,'rib');
 sheet(inner,50,24,(u,v)=>{
  const a=(u*2-1)*1.12,p=surface(a,mix(-.24,start(a)+.21,v),-2);
  p.z-=1.4*gauss(p.x/10)*gauss((p.y-1523)/12);return p;
 },(u,v,p)=>{
  if(contrast||quilt)return .43+.4*fade(0,.78,v)-.24*fade(.8,1,v);
  const base=.43+.19*fade(1561,1509,p.y);
  return base*(1-.45*fade(.72,.98,v)-.12*gauss(p.x/9)*gauss((p.y-1524)/16));
 });
 if(!jacket)sheet(shirt,118,3,(u,v)=>{
  const p=cut(angle(u),bottom);p.y-=22*v;p.x*=1-.09*v;p.z*=1-.09*v;return p;
 },()=>.64);
 const sideAngle=(s,v)=>s*(PI/2-.60*fade(.01,.54,v)*(1-fade(.65,1,v)));
 // The topstitch goes from the breast over the shoulder and down the back.
 for(const s of [-1,1]){
  const arm=(v,off,lift)=>surface(sideAngle(s,v)+off,2.77+3.99*v,lift);
  cord(piping,v=>arm(v,0,.7),.97);cord(stitch,v=>arm(v,s*.02,.85),.44);
  cord(stitch,v=>surface(s*(1.59-.21*v),.55+2.22*v,.67),.65);
  cord(piping,v=>surface(s*PI/2,6.76+(bottom-6.76)*v,.35),.68);
 }
 if(track){
  for(const s of [-1,1])for(let i=-1;i<=1;i++){
   const stripe=(u,v)=>{
    const t=.36+3.66*v,a=1.28+.048*sin(v*4+phase);
    return surface(s*(a+(i*14+(u-.5)*8.7)/max(78,profile(t,0)*.81)),t,1.28);
   };
   sheet(accent,3,70,stripe,(_,v)=>.75+.23*fade(0,.25,v));
  }
 }
 if(tucked){
  const trim=contrast?solid(0xeeeae0):stitch;
  for(const s of [-1,1]){
   // A narrow standing band rolls into each leaf. Tips are cut longer at
   // the front, then the collar narrows again at the back of the neck.
   const wing=(u,v,lift=0)=>{
    const a=mix(.206,PI,u),front=exp(-5*u),h=1.42+1.1*front+.10*sin(phase+s);
    const t0=start(a),t=mix(t0,h,v),slant=.26*front+.09*sin(PI*u);
    const at=a+slant*v+.008*s*sin(PI*v);
    const q=surface(s*at,t,lift+5+6*sin(PI*v)+front*(3+1.6*s));
    q.y+=(1-v)*(polo?16:21)*(1-.26*front)+3*sin(PI*v)*cos(a);
    return q;
   };
   sheet(collar,54,18,wing,(u,v)=>.84+.16*fade(0,.45,v)+.06*sin(PI*v));
   sheet(collar,44,5,(u,v)=>surface(s*mix(.206,PI,u),start(mix(.206,PI,u)),1).lerp(wing(u,0),v),(_,v)=>.47+.31*v);
   cord(trim,u=>wing(u,1,.42),contrast?1.7:.73,58);cord(stitch,u=>wing(u,.91,.44),.37,58);
   cord(trim,v=>wing(0,v,.32),contrast?1.7:.86,22);
   const slit=(u,v)=>{
    const a=s*spread*(1-v);
    return surface(a+s*(u-.14)*.09,start(a),3+sin(PI*u)*1.5);
   };
   sheet(collar,5,26,slit,u=>.62+.31*sin(PI*u));cord(stitch,v=>slit(.76,v),.52);
  }
  const tab=(u,v)=>{const t=opening+v*(dress?bottom-opening:2.55);return surface((u-.5)*31/profile(t,0),t,2.6+1.3*sin(PI*u))};
  sheet(shirt,6,88,tab,u=>.84+.16*sin(PI*u));
  cord(stitch,v=>tab(.08,v),.52,86);cord(stitch,v=>tab(.92,v),.52,86);
  const ivory=solid(contrast?0x4f5665:0xeee8da,.23,.05),hole=solid(contrast?0x242836:0x886f56);
  for(const v of (dress?[.07,.26,.45,.63,.79,.946]:[.22,.72])){
   const center=tab(.5,v),axis=tab(.5,v-.01).sub(tab(.5,v+.01)).normalize();
   const normal=V(1,0,0).cross(axis).normalize(),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),normal);
   center.addScaledVector(normal,1.5);
   const btn=add(new T.CylinderGeometry(5.3,5.1,2.1,22),ivory);btn.position.copy(center);btn.quaternion.copy(q);
   const rim=add(new T.TorusGeometry(4.6,.57,6,24),ivory);rim.position.copy(center).addScaledVector(normal,1);rim.quaternion.setFromUnitVectors(V(0,0,1),normal);
   for(const x of [-1,1])for(const y of [-1,1])add(new T.SphereGeometry(.73,7,5),hole).position.copy(center).addScaledVector(normal,1).addScaledVector(axis,y*1.38).add(V(x*1.22,0,0));
  }
  if(dress){
   // The yoke takes the pull at the back. A small thread motif is sewn on the chest.
   for(const s of [-1,1])cord(stitch,u=>surface(s*(PI-1.08*u),3.51+.16*u,.46),.68);
   const navy=solid(0x243040),motif=(x,y)=>surface(.58+x,4.52+y,1.3);
   for(const s of [-1,1])for(let i=0;i<3;i++)
    cord(navy,u=>motif(s*u*(.072-.011*i),.071+.018*i-u*.139+.054*sin(PI*u)),1.05,9);
  }
 }
 if(jacket){
  const leather=solid(0x14161b,.46),metal=solid(0x838991,.25,.58),zip=solid(0x494b51,.4,.44);
  const edge=t=>PI/2-.77*fade(1.50,3.88,t)*(1-fade(4.5,6.65,t));
  const volume=(a,t)=>{
   if(track)return 0;
   const p=cut(a,t),phase=(p.y+8*cos(3*a)+2*sin(7*a)-35)*(2*PI/(vest?94:71));
   return 11+(1-fade(9.7,bottom,t))*((vest?3.4:5.4)*(1-cos(phase))-.68*sin(2*phase)+1.3*sin(15*a-.01*p.y));
  };
  if(vest||quilt){
   for(const side of [-1,1]){
    const panel=(u,v,lift=0)=>{
     const raw=bottom*v,a=side*u*(vest?edge(raw):PI),t=depth(a,v);
     return surface(a,t,volume(a,t)+lift);
    };
    sheet(coat,72,108,panel,(u,v,p)=>(.83+.17*fade(0,.16,v))*(1-.18*gauss(u*43))*(1-.13*gauss((abs(p.x)-174)/24)));
    if(quilt)for(const y of [1526,1455,1384,1313,1242,1171]){
     const quiltSeam=(u,shift)=>{
      const a=side*mix(.096,PI,u),target=y-8*cos(3*a)-2*sin(7*a)+shift;
      let lo=0,hi=bottom;
      for(let j=0;j<12;j++){const t=(lo+hi)*.5;if(cut(a,t).y>target)lo=t;else hi=t}
      return surface(a,lo,volume(a,lo)+.62);
     };
     cord(piping,u=>quiltSeam(u,0),1.04,70);cord(stitch,u=>quiltSeam(u,1.9),.43,70);
    }
    if(vest){
     const opening=v=>mix(1.36,6.74,v)/bottom;
     sheet(coat,4,56,(u,v)=>panel(1,opening(v),-u*volume(edge(bottom*opening(v)),bottom*opening(v))),()=>.62);
     cord(piping,v=>panel(1,opening(v),.3),3.1,64);cord(stitch,v=>panel(.985,opening(v),.63),.65,60);
     const back=(u,v)=>{const a=side*mix(PI-edge(v*bottom),PI,u),t=depth(a,v);return surface(a,t,volume(a,t))};
     sheet(coat,42,108,back);
     sheet(coat,4,50,(u,v)=>{const q=opening(v),a=side*(PI-edge(q*bottom));return back(0,q).lerp(surface(a,depth(a,q),-1),u)},()=>.61);
     cord(piping,v=>back(0,opening(v)),2.9,48);
    }
   }
  }
  // Elastic hem with a folded return on the inside, above the trouser belt.
  const band=(u,v)=>{
   const a=angle(u),t=bottom-(track?1.06:.58)*(1-v);
   return surface(a,t,volume(a,t)+2+1.6*sin(v*PI));
  };
  sheet(collar,128,12,band,(_,v)=>.70+.3*sin(PI*v));
  sheet(collar,128,4,(u,v)=>{const p=band(u,1);p.x*=1-.19*v;p.z*=1-.21*v;p.y+=v*6;return p},()=>.48);
  cord(stitch,u=>band(u,.11),.82,128);cord(piping,u=>band(u,1),1.85,128);
  for(const s of [-1,1]){
   const pocket=(u,v,lift=0)=>{
    const t=mix(7.84,10.06,v),a=s*(.645+.39*v+(u-.5)*.11);
    return surface(a,t,volume(a,t)+lift+2+2.6*sin(PI*u));
   };
   sheet(collar,6,46,pocket,u=>.52+.47*fade(.14,.55,u));
   cord(leather,v=>pocket(.08,v,1),1.6,48);cord(stitch,v=>pocket(.8,v,.6),.61,48);
   add(new T.SphereGeometry(3.2,9,7),metal).position.copy(pocket(.09,.03,2));
   const stand=(u,v,lift=0)=>{
    const a=mix(.07,PI,u),t=start(a);
    const p=surface(s*a,t,volume(a,t)+4+lift+4*sin(PI*v));
    p.y+=v*(track?31:quilt?43:36)*(1-.47*exp(-12*u))-(1-v)*9;
    p.x+=s*v*(14*exp(-7*u)+3.8*sin(a*3));
    p.z+=v*(6*cos(a)-4);
    return p;
   };
   sheet(collar,56,15,stand,(u,v)=>.69+.27*v);
   sheet(collar,56,8,(u,v)=>stand(u,v,-7),(_,v)=>.32+.24*v);
   if(track)sheet(collar,56,7,(u,v)=>{
    const a=mix(.07,PI,u);return surface(s*a,start(a)+v*.69,8*(1-v)+1.2);
   },(_,v)=>.68+.21*v);
   cord(stitch,u=>stand(u,1,-3.3),3.7,62);cord(piping,v=>stand(0,v,-3.3),3.6);
  }
  const zipper=(u,v,offset=0)=>{
   const t=mix(opening,bottom,v),a=(u-.5)*24/profile(t,0);
   return surface(a,t,volume(a,t)+3+offset+3.1*fade(9.9,10.45,t));
  };
  sheet(collar,6,76,zipper,()=>.62);cord(leather,v=>zipper(.5,v,1.3),4.2,76);
  for(const s of [-1,1])cord(zip,v=>zipper(.5+s*.085,v,3.9),1.35,76);
  const pull=zipper(.5,.015,9);
  const slider=add(new T.SphereGeometry(1,16,12),metal);slider.position.copy(pull);slider.scale.set(6,7,3.8);
  const eyelet=add(new T.TorusGeometry(3.6,1.4,6,16),zip);eyelet.position.copy(pull).add(V(0,-1.7,3));eyelet.rotation.y=1.19;
  // The slider and its slotted pull are separate pieces of hardware.
  const outline=new T.Shape();
  outline.moveTo(-3,0);outline.lineTo(3,0);outline.lineTo(4,-18);outline.quadraticCurveTo(4,-23,0,-23);
  outline.quadraticCurveTo(-4,-23,-4,-18);outline.lineTo(-3,0);
  const slot=new T.Path();slot.moveTo(-1.75,-6);slot.lineTo(-1.75,-18);slot.lineTo(1.75,-18);slot.lineTo(1.75,-6);outline.holes.push(slot);
  const tab=add(new T.ExtrudeGeometry(outline,{depth:1.55,bevelSize:.28,bevelThickness:.35,bevelSegments:2}),solid(0x57595c,.34,.47));
  tab.position.copy(pull).add(V(0,-2,5));tab.rotation.set(-.63,0,-.16);
 }
 // Buttons, piping and stitching move with the chest. Draw them in batches.
 for(const [mat,list] of parts){
  const mesh=list.length===1?list[0]:new T.Mesh(mergeGeometries(list.map(m=>{
   m.updateMatrix();return m.geometry.applyMatrix4(m.matrix);
  })),mat);
  mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
 }
 return group;
}
