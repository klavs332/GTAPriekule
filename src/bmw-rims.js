import * as T from 'three';

const tau=2*Math.PI;

// Millimetres in a right wheel's own frame. X points out of the car,
// r is measured from the axle and s runs tangentially across a spoke.
export function wheelMesh(){
 const xyz=[],uv=[],triangles=[],ao=[],seams=[];
 function point(a,x,r,s=0,shade=0,u=0,v=0){
  const c=Math.cos(a),t=Math.sin(a);
  xyz.push(x*.001,(r*c-s*t)*.001,(r*t+s*c)*.001);
  uv.push(u,v);ao.push(shade);
  return ao.length-1;
 }
 function join(a,b,closed=true){
  for(let i=0;i<a.length-(closed?0:1);i++){
   const j=(i+1)%a.length;
   triangles.push(a[i],b[i],b[j],a[i],b[j],a[j]);
  }
 }
 function sweep(n,section,repeat=0){
  let last;
  for(const [x,r,shade,v] of section){
   const row=Array.from({length:n+(repeat?1:0)},(_,i)=>point(i*tau/n,x,r,0,shade,i*repeat/n,v));
   if(last)join(last,row,!repeat);
   if(repeat)seams.push([row[0],row[n]]);
   last=row;
  }
 }
 function geometry(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  if(seams.length)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('cavity',new T.Uint8BufferAttribute(ao,1,true));
  g.setIndex(triangles);g.computeVertexNormals();
  // UV wrap duplicates one meridian. Keep it invisible on the sidewall.
  const norm=g.attributes.normal,v=new T.Vector3(),w=new T.Vector3();
  for(const [i,j] of seams){
   v.fromBufferAttribute(norm,i).add(w.fromBufferAttribute(norm,j)).normalize();
   norm.setXYZ(i,v.x,v.y,v.z);norm.setXYZ(j,v.x,v.y,v.z);
  }
  return g;
 }
 return {point,join,sweep,geometry};
}

// A dished centre with five actual counterbores. The outer loop of each
// sector shares its radial boundaries with its two neighbours.
function hub(alloy,hardware,lod){
 const n=lod?4:6,pcd=62.5;
 const {point,join}=alloy;
 for(let k=0;k<5;k++){
  const a=Math.PI/2+k*tau/5;
  const outer=[],angles=[];
  function boundary(r,t){
   const cone=83.5+(r-58)**2*(r<58?.0018:.011);
   outer.push(point(a+t,cone,r,0,r===82?11:4));
   angles.push(Math.atan2(r*Math.sin(t),r*Math.cos(t)-pcd));
  }
  for(const r of [82,34]){
   for(let j=0;j<=n;j++){
    const t=(r===82?1:-1)*(.2*Math.PI)*(2*j/n-1);
    boundary(r,t);
   }
   if(!lod)for(const d of [12,24,36])boundary(r===82?r-d:r+d,r===82?Math.PI/5:-Math.PI/5);
  }
  let prev;
  const profile=lod?[[62,12,216],[80,14,100],[84,18,24]]:
   [[59,12.3,247],[75,12.3,179],[80,13,103],[82.6,15,36],[83.7,18,8]];
  for(const [x,r,shade] of profile){
   const row=angles.map(t=>{
    const dr=r*Math.cos(t),rise=Math.max(0,4.5+dr)**2*.008;
    return point(a,x+rise*T.MathUtils.smoothstep(x,79,84),pcd+dr,r*Math.sin(t),shade);
   });
   if(prev)join(prev,row);prev=row;
  }
  join(prev,outer);
  // Recessed hex bolt head with a bevel, washer and a deep, shaded seat.
  let cap;
  for(const [x,r,shade] of lod?[[73,0,70],[73,10,90],[61,14,213]]:
    [[74,0,59],[74,8.2,68],[72.7,9.7,8],[66,9.7,104],[65.4,12.2,58],[59,13.3,213]]){
   const row=Array.from({length:6},(_,i)=>{
    const t=i*tau/6+k*.32;
    return hardware.point(a,x,pcd+r*Math.cos(t),r*Math.sin(t),shade);
   });
   if(cap)hardware.join(cap,row);cap=row;
  }
 }
 const count=n*5;
 alloy.sweep(count,[[55,76,219],[84,82,89],[89.84,82,22]]);
 alloy.sweep(count,[[83,33.7,145],[86,35,32],[86,36.3,4],[84.5,37,30]]);
}

// Each pair starts in the casting at the boss, rises past the caliper,
// splits into two narrow rounded ribs and curls back into the barrel.
function spokes(alloy,rear,lod){
 // radius, outer surface, half width, offset from the pair centre
 const roots=[[74,84,11.8,11],[85,92,12.8,12.2],[96,98,11.2,13.2],
  [117,104,10,14],[148,105,9.1,14.9],[181,101,9.2,15.5],
  [203,93,10.4,16],[215,83,11,16.4],[222,78,14.1,16.7]];
 const stations=lod?[roots[0],roots[2],roots[4],roots[6],roots[8]]:roots;
 // Cross-section of a cast rib, including the small highlight on each edge.
 const section=lod?[[-1,-3,40],[0,0,0],[1,-3,40],[.87,-21,150],[-.87,-21,150]]:
  [[-1,-5,44],[-.94,-2,7],[-.70,-.47,1],[0,0,0],[.70,-.47,1],
   [.94,-2,7],[1,-5,44],[.89,-23,160],[-.89,-23,160]];
 for(let i=0;i<10;i++)for(const side of [-1,1]){
  const a=Math.PI/2+i*tau/10;
  let previous;
  for(const [r,x,w,offset] of stations){
   const at=x+(rear?2:0),shade=(r<80?30:r>211?27:0);
   const row=section.map(([s,depth,ao])=>alloy.point(a,at+depth,r,w*s+side*offset,ao+shade));
   if(previous)alloy.join(previous,row);
   previous=row;
  }
 }
}

// The stems lean inwards, protected between the outer shoulder and a spoke.
function valve(hardware,rear){
 const a=Math.PI/2+Math.PI/10;
 let prev;
 for(const [d,r,shade] of [[0,6,122],[3,6,45],[4,4,91],[13,3,44],[14,4,31],[21,4,21],[22,3.3,9],[22,0,45]]){
  const row=Array.from({length:8},(_,i)=>{
   const u=i*tau/8,h=r*Math.cos(u);
   return hardware.point(a,(rear?92:87)+d*.74+h*.67,221-d*.67+h*.74,r*Math.sin(u),shade);
  });
  if(prev)hardware.join(prev,row);prev=row;
 }
}

// Black seal round the cap, and the small enamel insert between the cap and a bolt.
const insert={key:'m-wheel',code:`{
  float r=length(carPoint.yz),day=nightState[0].w;
  float seal=1.-smoothstep(.0003,.0013,abs(r-.0369));
  outgoingLight=mix(outgoingLight,vec3(.022)*day,.86*seal);
  vec2 p=vec2(-carPoint.y,carPoint.z-.043)*1000.;
  float aa=max(.12,fwidth(p.y)),tile=1.-smoothstep(-aa,aa,max(abs(p.x)-8.,abs(p.y)-3.85));
  float u=p.x-.33*p.y;
  if(tile>0.){
   vec3 label=vec3(.009);
   if(u> -7.&&u<-.5)label=u< -4.8?vec3(.08,.44,.74):u< -2.6?vec3(.035,.081,.39):vec3(.72,.02,.036);
   float letter=min(abs(abs(u-3.2)-3.),abs(p.y-1.6*abs(u-3.2)+1.4));
   label=mix(label,vec3(.94),step(-.18,u)*(1.-smoothstep(.55,1.1,letter)));
   outgoingLight=mix(outgoingLight,label*day,tile);
  }
 }`};
export function bmwRims(rear,lod){
 const alloy=wheelMesh(),hardware=wheelMesh();
 const lip=rear?118:112,back=-lip,neck=rear?77:75;
 const barrel=lod?[[back,224,225],[-55,207,220],[neck,214,119],[lip-3,223,13],[lip,240,20],[lip-8,241,65]]:
  [[back,232,214],[back+6,216,190],[-59,208,225],[47,206,173],[neck-7,211,148],
   [neck,216,81],[lip-7,222,21],[lip-2.5,223,4],[lip,226,0],[lip,238,3],[lip-1,240,8],[lip-8,241,76]];
 alloy.sweep(lod?40:80,barrel);
 hub(alloy,hardware,lod);
 spokes(alloy,rear,lod);
 if(!lod)valve(hardware,rear);
 const wheel=alloy.geometry(),{position,normal}=wheel.attributes;
 // Match the tangent on either side of the radial seams of the casting.
 const dir=new T.Vector3(),blend=new T.Vector3();
 for(let i=0;i<position.count;i++){
  const y=position.getY(i),z=position.getZ(i),x=position.getX(i),r=Math.hypot(y,z);
  if(x<.080||r<.036||r>.101)continue;
  const slope=Math.max(-.055,(r-.058)*21);
  const w=T.MathUtils.smoothstep(x,.080,.083)*(1-T.MathUtils.smoothstep(r,.082,.101));
  dir.set(1,-slope*y/r,-slope*z/r).normalize();
  blend.fromBufferAttribute(normal,i).lerp(dir,.94*w).normalize();
  normal.setXYZ(i,blend.x,blend.y,blend.z);
 }
 wheel.userData.cast=insert;
 return {wheel,hardware:hardware.geometry()};
}
