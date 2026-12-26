import {BufferGeometry,Float32BufferAttribute,Vector3,Group,Mesh,MeshStandardMaterial,Color,DoubleSide} from 'three';

// Scalp radii in mm measured on the resting head. Each row moves ten
// degrees upwards, each column ten degrees from the forehead to the nape.
// The narrow area around each ear is interpolated across the ear itself.
const radii=[
 [120,120,120,117,112,103,95,89,85,81,81,85,89,94,97,101,104,107,108],
 [120,120,120,117,112,103,95,89,85,81,82,85,88,88,91,93,96,100,103],
 [120,116,117,117,112,105,96,90,84,81,83,85,87,86,88,90,93,96,100],
 [118,103,105,105,103,98,91,86,83,82,84,86,86,86,89,90,91,95,98],
 [110,107,110,109,103,95,88,84,82,83,85,87,87,88,90,92,94,96,98],
 [115,117,117,112,105,95,88,85,85,85,86,88,88,91,93,95,97,98,99],
 [115,116,115,112,104,96,89,87,85,86,88,92,91,94,97,99,100,100,104],
 [117,118,117,113,107,100,93,91,90,91,92,96,96,98,100,102,104,104,105],
 [117,116,115,114,110,104,99,96,95,95,97,100,102,102,103,106,106,106,106],
 [115,114,113,112,109,106,103,101,100,99,100,102,104,106,107,107,106,105,106],
 [109,109,108,107,106,104,103,102,101,101,102,104,104,104,105,105,105,105,106],
 [105,104,104,104,103,102,102,101,101,101,101,102,103,103,103,102,102,102,103],
 [102,102,101,101,101,101,101,101,101,101,101,101,101,101,101,102,102,102,102],
 [101,101,101,101,101,101,101,101,101,101,101,101,101,101,101,101,101,101,101],
];
const styles=[
 // height of hairline above eye level, length at the sides, lift on top,
 // direction of the part, centre of the part, strand colour
 {line:63,side:2.5,top:11,comb:1,part:-.54,tone:0x604735},
 {line:66,side:1.6,top:17,comb:1,part:-.66,tone:0x957353},
 {line:54,side:10,top:19,comb:0,part:.07,tone:0x39271e},
 {line:59,side:15,top:17,comb:0,part:-.06,tone:0x937253},
 {line:61,side:5,top:16,comb:-1,part:.55,tone:0x302320},
 {line:66,side:2.6,top:10,comb:-1,part:.57,tone:0x85674d},
];
const pi=Math.PI,half=pi/2,turn=pi*2,mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>Math.max(0,Math.min(1,t));
function smooth(a,b,t){t=clamp((t-a)/(b-a));return t*t*(3-2*t)}
const unit=(a,e)=>new Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));
function scalp(d,lift){
 const u=Math.abs(Math.atan2(d.x,d.z))*18/pi,v=Math.max(0,Math.asin(Math.min(1,d.y))*18/pi+4);
 const i=Math.min(17,u|0),j=Math.min(12,v|0);
 const radius=r=>mix(r[i],r[i+1],u-i);
 return d.clone().multiplyScalar(mix(radius(radii[j]),radius(radii[j+1]),v-j)+lift);
}
function surface(){
 const pos=[],nrm=[],tex=[],rgb=[],indices=[];
 return {
  vertex(p,n,u,v,c,k,a){
   pos.push(.001*p.x,.001*p.y,.001*p.z);
   nrm.push(n.x,n.y,n.z);tex.push(u,v);rgb.push(c.r*k,c.g*k,c.b*k,a);
  },
  join(width=2){
   const i=pos.length/3-2;
   indices.push(i-width,i-width+1,i,i-width+1,i+1,i);
  },
  build(){
   const g=new BufferGeometry();
   for(const [name,values,n] of [['position',pos,3],['normal',nrm,3],['uv',tex,2],['color',rgb,4]])g.setAttribute(name,new Float32BufferAttribute(values,n));
   return g.setIndex(indices);
  }
 };
}

// Use the original strand atlas and fibre lighting, while keeping all of the
// new hair rigidly attached to the skull. Positive adjustments raise the hairline.
export function hair(index,actor,hairlineMm=0){
 const style=styles[index],{side,top,part,comb}=style;
 const col=new Color(style.tone),full=index===2||index===3;
 let seed=12713+index*1009;
 const rand=()=>(seed=seed*16807%2147483647)/2147483647;
 const jitter=(k=1)=>k*(rand()+rand()-1);
 const hairRoot=new Group();
 hairRoot.name='Frizūra';
 hairRoot.position.set(-.00096,.10532,.0279);
 actor.bones.Head.add(hairRoot);
 const cap=surface(),locks=surface();
 function line(angle){
  const a=Math.abs(angle),h=(style.line+hairlineMm-6)/115;
  const front=h+.077*smooth(.28,.65,a)+.013*Math.sin(angle*7)+.008*Math.sin(angle*18);
  let edge=mix(front,.215,smooth(.59,.9,a));
  edge=mix(edge,full?-.22:-.13,smooth(.93,1.23,a));
  edge=mix(edge,.14,smooth(1.21,1.53,a));
  return mix(edge,-.59,smooth(1.7,2.4,a));
 }
 function volume(a,e){
  const crown=smooth(.33,.99,e+.2*Math.cos(a));
  const split=Math.exp(-((Math.sin(a)-Math.sin(part))**2)/.013)*smooth(.28,.6,Math.cos(a))*(1-smooth(1,1.49,e));
  return mix(side,top,crown)*(1-.55*split);
 }
 // Short undercoat with a softly graduated hairline, following the skull.
 function fade(a,e){
  const edge=e-line(a),short=1-smooth(5,9,side);
  const clip=short*smooth(.59,1.3,Math.abs(a))*(1-smooth(.06,.68,e));
  return smooth(-.018,.135,edge)*(1-clip*(index===1?.94:.73));
 }
 const width=81;
 for(let j=0;j<=18;j++)for(let i=0;i<width;i++){
  const a=turn*i/(width-1)-pi,e=mix(line(a),half,Math.pow(j/18,1.32)),d=unit(a,e);
  const height=volume(a,e),blend=smooth(0,full?.065:.105,e-line(a));
  const p=scalp(d,1.4+blend*height*.42);
  cap.vertex(p,d,0,0,col,(.29+.17*rand())*mix(1,.72,smooth(.1,.8,e)),fade(a,e)*.94);
  if(i&&j)cap.join(width);
 }
 // Each lock is a tapered ribbon of individual strands. A slight twist lets
 // the ends break the silhouette without the scalp showing between them.
 function ribbon(points,w,soft,brightness=1,fringe=false){
  const n=points.length-1,tilt=jitter(.78),flip=rand()<.5;
  const cell=soft?5+Math.floor(rand()*3):Math.floor(rand()*5);
  const c=col.clone().multiply(new Color(1+jitter(.042),1+jitter(.05),1+jitter(.12)));
  const tone=brightness*(.72+rand()*.78);
  let prev;
  for(let i=0;i<=n;i++){
   const t=i/n,p=points[i],normal=p.clone().normalize(),dir=points[Math.min(n,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize();
   const span=new Vector3().crossVectors(dir,normal).normalize().applyAxisAngle(dir,tilt*(.65+t*.5));
   if(prev&&span.dot(prev)<0)span.negate();
   prev=span;
   for(const sign of [-1,1]){
    const v=p.clone().addScaledVector(span,sign*w*(.5-.17*t));
    const N=normal.clone().addScaledVector(span,sign*.31).normalize();
    const u=cell/16+((sign===1)!==flip ? .0615 : .001);
    // Thin the ends and the short hairs at the temples. The longer
    // bangs can hang freely in front of the forehead.
    const a=Math.atan2(v.x,v.z),e=Math.asin(v.y/v.length());
    const alpha=fringe ? smooth(0,.29,t) : fade(a,e)*smooth(0,.25,t);
    locks.vertex(v,N,u,.503+t*.494,c,tone*(.78+.29*smooth(0,.66,t)),(soft?.66:.97)*alpha);
   }
   if(i)locks.join();
  }
 }
 // The crown is combed across the forehead, the sides towards the neck.
 for(let i=0;i<1540;i++){
  const a=rand()*turn-pi,edge=line(a),e=Math.asin(mix(Math.sin(edge),1,rand())),d=unit(a,e);
  const crown=smooth(.32,.94,e+.22*Math.cos(a)),height=volume(a,e);
  const sweep=d.x<Math.sin(part)*(.67+.33*d.z)?-1:1;
  const wave=index===2?.33:.11,wind=wave*Math.sin(13*d.x+9*d.z);
  const f=new Vector3(mix(-.11*Math.cos(a),sweep,crown)+jitter(.17),mix(-1,.54,crown)+wind,-.37+jitter(.18)+wind);
  f.addScaledVector(d,-f.dot(d)).normalize();
  const length=(.083+height*.021+crown*.072)*(.82+.53*rand()),thin=rand()<.15;
  const phase=rand()*turn,steps=height<5?2:height<12?4:6;
  const points=[],bend=new Vector3().crossVectors(d,f).normalize();
  const loft=(.73+.39*rand())*(thin?1.13:1);
  for(let k=0;k<=steps;k++){
   const t=k/steps,arc=length*t;
   const dir=d.clone().multiplyScalar(Math.cos(arc)).addScaledVector(f,Math.sin(arc))
    .addScaledVector(bend,wave*arc*.53*Math.sin(phase+t*5)).normalize();
   const room=volume(Math.atan2(dir.x,dir.z),Math.asin(dir.y));
   const rise=(.15+.84*Math.sin(2.28*t))*room*loft;
   points.push(scalp(dir,rise+.45));
  }
  ribbon(points,(thin?.44:1)*mix(7,14,clamp(height/15)),thin);
 }
 // Directed front locks. Points are azimuth, elevation and distance from
 // scalp in millimetres. All offsets are deterministic per person.
 function lock(A,B,C,D,w,thin,light){
  const points=[];
  const steps=full||index===4?13:7;
  for(let i=0;i<=steps;i++){
   const t=i/steps,s=1-t,at=k=>A[k]*s*s*s+3*B[k]*s*s*t+3*C[k]*s*t*t+D[k]*t*t*t;
   points.push(scalp(unit(at(0),at(1)),at(2)));
  }
  ribbon(points,w,thin,light,true);
 }
 for(let i=0;i<136;i++){
  const thin=rand()<.23,light=thin?1.18:1,width=(thin?4:10)+jitter(2.7);
  const h=top*(.84+rand()*.37),offset=hairlineMm/115;
  if(index===2){
   const k=i%19,a=(k-9)*.088+jitter(.035),sign=a<part?-1:1;
   const end=.092+.112*Math.sin(k*2.9)+jitter(.065)+offset;
   const curl=.27*Math.sin(k*4.2)+jitter(.09);
   lock([a,.89+jitter(.18),5],[a+.24*sign-curl,.75+offset,1.83*h],
    [a-.23*sign+curl,.35+offset,h*1.52],[a+.13*sign-curl+jitter(.08),end,9+jitter(5)],width,thin,light);
  }else if(index===3){
   const sign=i%2?1:-1,r=rand(),a=part+jitter(.10);
   lock([a,.48+.72*r+offset+jitter(.064),-.7],[a+sign*(.42+.4*r),.61+.56*r+offset+jitter(.08),1.82*h],
    [sign*(.85+.61*r),.30+offset+jitter(.12),1.48*h],[sign*(1.07+.55*r+jitter(.08)),-.24+.32*r+jitter(.12),6+jitter(3)],width,thin,light);
  }else if(index===4){
   const u=rand(),a=part-.26*u+jitter(.08);
   lock([a,.51+.6*u+offset,-.5],[a-.54,.74+.38*u+offset,h*1.7],
    [-.59-.31*u,.39+.36*u+offset,h*1.39],[-.58-.74*u+jitter(.08),.079+.27*u+offset+jitter(.064),8+jitter(4)],width,thin,light);
  }else{
   const a=mix(-.63,.65,rand()),d=comb*(.32+rand()*.22),e=line(a)+rand()*.22;
   lock([a,e,-1],[a+.16*d,e+.095,h*.78],[a+d*.63,e+.265,h*1.35],[a+d,e+.39,top*.67],width,thin,light);
  }
 }
 function add(geometry,material,name,order){
  const mesh=new Mesh(geometry,material);
  mesh.name=name;mesh.receiveShadow=true;mesh.renderOrder=order;hairRoot.add(mesh);
 }
 const fuzz=new MeshStandardMaterial({roughness:.89,envMapIntensity:.22,vertexColors:true,transparent:true,side:DoubleSide,depthWrite:false});
 fuzz.forceSinglePass=true;fuzz.defines={NO_SNOW:1};
 add(cap.build(),fuzz,'Matu saknes',-1);
 const g=locks.build();
 add(g,actor.fibres[0],'Šķipsnas',0);
 add(g,actor.fibres[1],'Matu gali',1);
 return hairRoot;
}
