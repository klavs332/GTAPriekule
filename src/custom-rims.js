import * as T from 'three';
import {spokes} from './rim-styles.js';
import {finish} from './car-finish.js';

const tau=2*Math.PI,silver='#d9e0ea',dark='#191c23';
// One indexed mesh per wheel, axle along X, zero at the polished outer edge.
export function customRim(s){
 const pos=[],rgb=[],idx=[],paint=new T.Color(),r=1-s.lip,d=-s.depth;
 const mesh=s.id==='siets'||s.id==='lace',blade=s.id==='turbina',wide=s.id==='muskulis',six=s.id==='stars';
 const hub=d+.017;
 function point(x,y,z,color,light=1){
  pos.push(x,y,z);paint.set(color).multiplyScalar(light);rgb.push(paint.r,paint.g,paint.b);
  return pos.length/3-1;
 }
 function join(a,b,c,e){idx.push(a,b,c,a,c,e)}
 // Split the normals at each machined edge, share them around the circumference.
 function ring(x1,r1,x2,r2,color,n=96,y=0,z=0,light=1){
  const first=pos.length/3;
  for(let i=0;i<n;i++){
   const a=tau*i/n,c=Math.cos(a),q=Math.sin(a);
   point(x1,y+r1*c,z+r1*q,color,light);
   point(x2,y+r2*c,z+r2*q,color,light);
   const j=first+2*i,k=first+2*((i+1)%n);
   if(r2)idx.push(j,j+1,k+1);
   if(r1)idx.push(j,k+1,k);
  }
 }
 function profile(path,n=96,y=0,z=0){
  for(let i=1;i<path.length;i++){
   const [x,r]=path[i-1],[u,v,col,l]=path[i];
   ring(x,r,u,v,col,n,y,z,l);
  }
 }
 // Recessed two-piece rotor, hat, wear track and swept rows of drillings.
 profile([[-.47,0],[-.47,.98,'#101117'],[-.02,.98,dark]]);
 profile([[-.42,.235],[-.42,.335,'#4e5056'],[-.444,.36,dark],[-.444,.376,'#5e6267'],
  [-.444,.686,'#999da1'],[-.445,.70,'#646870'],[-.449,.707,silver]]);
 for(let i=0;i<18;i++)for(let j=0;j<3;j++){
  const radius=.434+j*.099,a=tau*i/18+j*.053;
  ring(-.441,0,-.441,.012,dark,7,radius*Math.cos(a),radius*Math.sin(a));
 }
 // A rolled bead, a recessed channel and a turned step down to the bolt flange.
 const lip=s.polished||mesh||wide||blade?silver:s.color;
 profile([[-.03,1],[-.009,.993,'#717782'],[0,.978,silver],[0,.961,lip],[-.006,.953,silver],
  [-.022,.949,dark],[-.031,.941,lip],[-.035,.935,lip,.52],[d+.052,r+.024,lip],
  [d+.044,r+.02,lip,.45],[d+.04,r+.019,silver],[d+.04,r-.026,lip],
  [d+.032,r-.035,lip,.56],[d,r-.04,s.color,.45],[-.46,r-.04,'#35373b']]);
 if(s.bolts)for(let i=0;i<s.bolts;i++){
  const a=tau*i/s.bolts,y=(r-.003)*Math.cos(a),z=(r-.003)*Math.sin(a);
  profile([[d+.042,0],[d+.042,.019,dark],[d+.05,.014,'#767a82'],[d+.053,.012,silver],[d+.053,0,'#a4a8ae']],6,y,z);
 }
 spokes(s,(a,start,left,end,right,w1,w2)=>{
  const fork=s.fork&&start>.4;
  // Sections follow the actual radius so both arms meet the Y at the same depth.
  const steps=blade?10:mesh||s.branch?2:4;
  for(let j=0;j<=steps;j++){
   const t=j/steps,y=start+(end-start)*t,z=blade?0:left+(right-left)*t;
   const angle=blade?a+s.sweep*t*t:a+(s.twist||0)*t,c=Math.cos(angle),q=Math.sin(angle);
   const f=T.MathUtils.clamp((Math.hypot(y,z)-.2)/(r-.2),0,1);
   const w=(w1+(w2-w1)*t)*.5*(wide?1:(1+(mesh?.16:.36)*f**7+(fork?0:.22)*(1-f)**6));
   // A flat machined face, rolled shoulders and dark inner walls.
   const section=[[-1,-.078,.19],[-1,-.018,.3],[-.94,-.006,.6],[-.81,0,1.3],
    [-.69,0,1],[.69,0,1],[.81,0,1.3],[.94,-.006,.6],[1,-.018,.3],[1,-.078,.19]];
   const n=section.length;
   for(const [u,v,l] of section){
    const shift=z+u*w;
    // Clip the swept blade to the circular seat behind the lip.
    const radial=blade?Math.sqrt(Math.min(y,r-.015)**2-shift**2):Math.min(y,Math.sqrt((r-.015)**2-shift**2));
    const bright=(s.fork||s.edge)&&Math.abs(u)===.81||s.diamond&&Math.abs(u)===.69||blade&&u<-.68&&u>-.95||wide&&Math.abs(u)===.81;
    const color=bright?silver:s.color;
    const k=point(d+.011+v,radial*c-shift*q,radial*q+shift*c,color,l*(.85+.15*Math.sin(Math.PI*f)));
    if(j&&u!==-1)join(k-n-1,k-1,k,k-n);
    if(j&&u===1)join(k-n,k-2*n+1,k-n+1,k);
   }
  }
 });
 // Annular braces and flat aero covers sit just above the spoke edges.
 if(s.band){
  const [lo,hi]=s.band;
  profile([[d-.055,lo],[d+.01,lo,s.color,.45],[d+.019,lo+.009,s.color,1.3],
   [d+.019,hi-.009,s.color],[d+.01,hi,s.color,.76],[d-.055,hi,s.color,.34]]);
 }
 if(s.cover)profile([[d-.03,s.cover],[d+.009,s.cover,s.color,.45],
  [d+.016,s.cover-.016,s.color,1.3],[d+.016,.212,s.color]]);
 // Domed centre, recessed lug seats, hex heads and a stepped enamel cap.
 profile([[-.43,.22],[hub-.033,.234,s.color,.42],[hub-.008,.224,s.color,.76],
  [hub,.202,s.color],[hub+.006,.11,s.color],[hub+.006,0,s.color,.52]],48);
 for(let i=0;i<5;i++){
  const a=tau*(i+.5)/5,y=.161*Math.cos(a),z=.161*Math.sin(a);
  profile([[hub+.007,.047],[hub+.012,.039,s.color,.45],[hub+.012,0,dark]],16,y,z);
  profile([[hub+.012,.028],[hub+.027,.028,'#727680'],[hub+.032,.022,silver],[hub+.032,0,'#989ca3']],6,y,z);
 }
 profile([[hub+.008,0],[hub+.008,.108,dark],[hub+.019,.099,silver],[hub+.019,.091,silver],
  [hub+.024,.086,dark],[hub+.03,0,'#30333a']],36);
 ring(hub+.031,.058,hub+.031,.064,six?silver:lip,32);
 for(let j=-1;j<=1;j++){
  const p=pos.length/3;
  for(const [y,z] of [[-.027,-.02],[-.027,-.01],[.027,.02],[.027,.01]])point(hub+.032,y,z+j*.016,silver);
  join(p,p+1,p+2,p+3);
 }
 const valve=Math.PI/s.count;
 profile([[d+.04,.016],[d+.09,.012,dark],[d+.094,0,'#717682']],8,r*Math.cos(valve),r*Math.sin(valve));
 const g=new T.BufferGeometry();
 g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
 return new T.Mesh(g,finish(new T.MeshStandardMaterial({vertexColors:true,metalness:.23,roughness:.32,side:T.DoubleSide}),'rim'));
}

// Caliper stays with the steering pivot while rotor and barrel spin inside it.
export function caliper(){
 const pos=[],rgb=[],paint=new T.Color();
 function casting(x,y,z,w,h,depth,color){
  const shape=new T.Shape(),b=Math.min(.042,w*.24,h*.24);
  shape.moveTo(-w/2+b,-h/2);shape.lineTo(w/2-b,-h/2);shape.lineTo(w/2,-h/2+b);
  shape.lineTo(w/2,h/2-b);shape.lineTo(w/2-b,h/2);shape.lineTo(-w/2+b,h/2);
  shape.lineTo(-w/2,h/2-b);shape.lineTo(-w/2,-h/2+b);shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth,bevelSegments:1,bevelThickness:b*.28,bevelSize:b*.28});
  g.rotateY(Math.PI/2).translate(x,y,z);
  paint.set(color);
  const a=g.attributes.position;
  for(let i=0;i<a.count;i++){pos.push(a.getX(i),a.getY(i),a.getZ(i));rgb.push(paint.r,paint.g,paint.b)}
  g.dispose();
 }
 casting(-.435,0,.572,.224,.52,.057,'#8e1013');
 for(const sign of [-1,1]){
  casting(-.425,.155*sign,.579,.195,.133,.079,'#d82217');
  casting(-.416,.227*sign,.527,.051,.041,.067,'#47454a');
 }
 casting(-.392,0,.611,.154,.34,.058,'#e22419');
 for(let i=-1;i<=1;i++)casting(-.322,i*.04,.612,.077,.014,.006,'#ebdfce');
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
 return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.29}));
}
