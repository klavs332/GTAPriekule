import * as T from 'three';

// Brake dimensions are in millimetres. X is the axle, positive outboard.
// The disc and the fixed hardware each share a single indexed mesh.
function surface(){
 const positions=[],indices=[],shade=[],normals=[];
 function point(x,y,z,ao,n){
  positions.push(x*.001,y*.001,z*.001);normals.push(n);shade.push(ao);
  return shade.length-1;
 }
 function quad(a,b,c,d){indices.push(a,b,d,b,c,d)}
 function finish(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('cavity',new T.Uint8BufferAttribute(shade,1,true));
  g.setIndex(indices);g.computeVertexNormals();
  normals.forEach((n,i)=>{if(n)g.attributes.normal.setXYZ(i,...n)});
  return g;
 }
 return {point,quad,indices,finish};
}

function disc(rear,lod){
 const {point,quad,indices,finish}=surface();
 const R=rear?160:162.5,back=rear?5:2,hat=rear?96:86;
 // Both wheel mounting pads in this model sit at X=55. Allow the rear
 // parking-brake drum a larger radius, keeping the friction faces at 27.
 const profile=lod?[
  [54.8,39,0,155],[54.8,hat-4,15,68],[30,hat,74,118],[27,hat+8,0,55],
  [27,R-3,0,22],[27.7,R,37,48],[back,R,100,128],[back,hat,180,158]
 ]:[
  [54.8,rear?37.5:39.5,0,155],[54.8,hat-5,8,62],[51,hat,72,48],
  [31,hat+2,83,151],[27,hat+8,0,39],[27,R-3,0,16],[27.7,R-1,4,36],
  [26.7,R,85,61],[19.5,R,90,81],[14,R-3,90,206],[back+7.5,R,90,81],
  [back,R,110,110],[back,hat,180,170]
 ];
 // Separate axial and radial normals keep the swept annulus planar.
 const count=lod?26:40;
 let ring;
 for(const [x,r,deg,ao] of profile){
  const a=deg*Math.PI/180,nx=Math.cos(a),nr=Math.sin(a);
  const row=Array.from({length:count},(_,i)=>{
   const t=i*Math.PI*2/count,c=Math.cos(t),s=Math.sin(t);
   return point(x,r*c,r*s,ao,[nx,nr*c,nr*s]);
  });
  if(ring)for(let i=0;i<count;i++){
   const j=(i+1)%count;
   quad(ring[i],row[i],row[j],ring[j]);
  }
  ring=row;
 }
 // Countersunk retaining screw between the wheel bolts, with a hex socket.
 if(!lod){
  const head=(r,ao)=>Array.from({length:6},(_,i)=>{
   const a=i*Math.PI/3;
   return point(54.98,r*Math.cos(a),r*Math.sin(a)-60,ao,[1,0,0]);
  });
  const inner=head(2.9,178),outer=head(6.6,20),centre=point(54.96,0,-60,255);
  for(let i=0;i<6;i++){
   const j=(i+1)%6;quad(inner[i],outer[i],outer[j],inner[j]);
   indices.push(centre,inner[i],inner[j]);
  }
 }
 return finish();
}

function caliper(rear,lod){
 const {point,quad,indices,finish}=surface();
 const R=rear?160:162.5,back=rear?5:2;
 // The smaller rear carrier clears the wider integral brake drum.
 const Y=y=>y*(rear?.82:1),Z=z=>rear?180+(z-182)*.84:z;
 function cast(outline,x0,x1,ao,bevel=0){
  const path=outline.map(([y,z])=>new T.Vector2(Y(y),Z(z)));
  if(T.ShapeUtils.isClockWise(path))path.reverse();
  const faces=T.ShapeUtils.triangulateShape(path,[]);
  const row=(x,inset,shade)=>path.map((p,i)=>{
   const at=k=>path[(i+k+path.length)%path.length];
   const tangent=new T.Vector2().subVectors(at(1),at(-1)).normalize();
   return point(x,p.x-inset*tangent.y,p.y+inset*tangent.x,shade);
  });
  const inner=row(x0,0,Math.min(255,ao+65)),outer=row(x1,bevel,ao);
  const shoulder=bevel?row(x1-bevel,0,ao+16):outer;
  for(let i=0;i<path.length;i++){
   const j=(i+1)%path.length;
   quad(inner[i],inner[j],shoulder[j],shoulder[i]);
   if(bevel)quad(shoulder[i],shoulder[j],outer[j],outer[i]);
  }
  for(const [a,b,c] of faces)indices.push(outer[a],outer[b],outer[c],inner[c],inner[b],inner[a]);
 }
 // Draw the two halves of each symmetric casting from its upper edge
 // to its lower return. The fingers leave the pad backing visible.
 const pair=half=>[...half,...half.map(([y,z])=>[-y,z]).reverse()];
 const pad=pair([[29,156],[60,145],[76,133],[76,112],[55,98],[22,99]]);
 cast(pad,27.4,39,188);
 if(!lod)cast(pad,back-14,back-.4,200);
 cast(pair(lod?[[48,103],[74,115],[80,143],[93,123],[85,89],[48,92]]:
  [[42,103],[68,113],[72,133],[73,144],[87,143],[95,128],[93,107],[85,90],[61,83],[25,91]]),
  29,44,82,lod?0:3);
 cast(pair(lod?[[16,158],[22,179],[60,164],[66,133],[35,110],[17,116],[11,132]]:
  [[12,158],[17,176],[26,181],[51,173],[63,164],[68,145],[64,128],
   [52,116],[33,109],[22,109],[16,114],[13,130],[9,134]]),38.5,51,30,lod?0:4);
 // Two bridges straddle the ventilation gap, outboard of the pad sweep.
 for(const sign of [-1,1]){
  const arc=(r,a)=>[sign*r*Math.sin(a),r*Math.cos(a)];
  const angles=lod?[.115,.35]:[.115,.23,.35];
  cast([...angles.map(a=>arc(167,a)),...angles.reverse().map(a=>arc(182,a))],
   -19,43,59,lod?0:2.5);
 }
 if(!lod){
  // Inboard piston housing and the casting carrying the slide pins.
  cast(pair([[52,168],[62,144],[43,127],[34,110],[14,104]]),-25,back-12,106);
  cast(Array.from({length:12},(_,i)=>{
   const a=i*Math.PI/6;return [34*Math.cos(a),132+34*Math.sin(a)];
  }),-49,-21,124);
 }
 // Formed spring strip clips over the fingers, then bends down to the
 // carrier at each end. Its bright top edge stands proud of the casting.
 const clip=pair(lod?[[88,121],[67,117],[37,127],[20,137]]:
  [[89,123],[85,123],[76,116],[64,118],[38,125],[33,129],[29,136],[23,137]]);
 let prev;
 for(const [y,z] of clip){
  const end=T.MathUtils.smoothstep(Math.abs(y),63,83),x=54.4-10*end;
  const width=Math.abs(y)<30?5.5:2.45;
  const row=[point(x,Y(y),Z(z-width),24),point(x,Y(y),Z(z+width),5)];
  if(!lod)row.push(point(x-1.6,Y(y),Z(z-width),74),point(x-1.6,Y(y),Z(z+width),58));
  if(prev){
   quad(prev[0],prev[1],row[1],row[0]);
   if(!lod){
    quad(prev[2],prev[0],row[0],row[2]);
    quad(prev[1],prev[3],row[3],row[1]);
   }
  }
  prev=row;
 }
 const g=finish();
 if(rear)g.rotateX(Math.PI);
 return g;
}

export function bmwBrakes(rear,lod){
 return {rotor:disc(rear,lod),caliper:caliper(rear,lod)};
}

// Use the radius in view space for the broad highlight. It tracks the
// light as the steering turns, without spinning along with the disc.
const iron=`
 {
  float x=carPoint.x,r=length(carPoint.yz),foot=fwidth(r);
  float a=dot(normalize(brakeRadius),normalize(vec3(.36,.88,.18)));
  float lobe=pow(a*a,3.);
  float coarse=sin(1100.*r+1.6*sin(280.*r));
  float fine=sin(4970.*r+2.7*sin(1180.*r));
  float scoring=.065*coarse*(1.-smoothstep(.0012,.004,foot))
               +.105*fine*(1.-smoothstep(.00035,.0016,foot));
  vec3 steel=vec3(.014)+.22*env+.54*reflectedLight.indirectDiffuse
              +.42*reflectedLight.directDiffuse+.23*reflectedLight.directSpecular;
  vec3 track=steel*vec3(1.05,1.,.93)*(.86+.95*lobe+scoring);
  // The freshly wiped surface stops short of the raised wear lip. The
  // unswept rings keep a little iron oxide and the hub is duller grey.
  float wiped=1.-smoothstep(.00006,.00064,abs(x-.027));
  float grain=fract(52.982*fract(dot(floor(carPoint.yz*590.),vec2(.06711,.00584))));
  float oxide=smoothstep(.082,.104,r)*(1.-smoothstep(.032,.046,x));
  vec3 edge=steel*mix(vec3(.63,.61,.58),vec3(.81,.52,.33)*(.75+.43*grain),oxide);
  // Cooling vanes are recessed between the two cast friction plates.
  float vents=smoothstep(.009,.0115,x)*(1.-smoothstep(.0185,.0205,x))*step(.15,r);
  float vanes=cos(44.*atan(carPoint.y,carPoint.z));
  edge*=mix(1.,.08+.92*smoothstep(.5,.75,vanes),vents);
  // Soft occlusion cast by the twenty spokes on the swept track.
  float arc=abs(fract(atan(carPoint.y,carPoint.z)*1.5915494+.5)-.5)*.6283185;
  float shade=1.-smoothstep(.007,.032,abs(arc*r-.014));
  outgoingLight=mix(edge,track,wiped)*(1.-.33*shade);
 }
`;

const casting=`
 {
  // Dark graphite pads, a satin casting and the lighter spring steel.
  float proud=smoothstep(.039,.044,carPoint.x);
  float spring=smoothstep(.0511,.0528,carPoint.x);
  float tooth=fract(52.982*fract(dot(floor(carPoint*780.),vec3(.06711,.00584,.02773))));
  float grain=(tooth-.5)*.24*(1.-smoothstep(.001,.003,length(fwidth(carPoint))));
  outgoingLight*=vec3(1.13,1.04,.94)*mix(.83,1.58,proud)*(1.+grain);
  outgoingLight*=mix(vec3(1.),vec3(1.93,2.03,2.12),spring);
 }
`;

/** Call once on each material after the common vehicle finish. */
export function finishBrake(m,role){
 const before=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+'-e46-brake-'+role;
 m.onBeforeCompile=(shader,renderer)=>{
  before.call(m,shader,renderer);
  if(role==='rotor'){
   const varying='varying vec3 brakeRadius;\n';
   shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n brakeRadius=normalMatrix*vec3(0.,position.yz);');
   shader.fragmentShader=varying+shader.fragmentShader.replace('outgoingLight=rollOff(',iron+'$&');
  }else shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',casting+'$&');
 };
 return m;
}
