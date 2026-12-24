import * as T from 'three';

const smooth=T.MathUtils.smoothstep;
const radius=(y,z)=>Math.hypot(y-.324,z+1.3625);
const fold=(x,z)=>x-(.4+.298*(z+1.705));

// Subdivide the arch and bonnet fold in place. Each edge has one midpoint on
// either side of a split normal. Keep the lamp and bumper cut lines fixed.
function refine(g){
 const {position,normal,cavity}=g.attributes;
 const p=[...position.array],n=[...normal.array],ao=[...cavity.array];
 let indices=g.index.array;
 for(let pass=0;pass<3;pass++){
  const edges=new Map(),out=[];
  const inside=new Uint8Array(ao.length);
  for(let i=0;i<inside.length;i++){
   const x=Math.abs(p[3*i]-.0007),y=p[3*i+1],z=p[3*i+2];
   if(x>.77&&y>.529&&z> -1.751&&z< -1.007&&radius(y,z)<.495)inside[i]=1;
   if(y>.67&&z> -1.9&&z< -.83&&Math.abs(fold(x,z))<.173)inside[i]=2;
  }
  function half(i,j){
   if(!inside[i]||inside[i]!==inside[j])return -1;
   const key=Math.min(i,j)*inside.length+Math.max(i,j);
   if(edges.has(key))return edges.get(key);
   const a=3*i,b=3*j;
   const x=(p[a]+p[b])/2,y=(p[a+1]+p[b+1])/2,z=(p[a+2]+p[b+2])/2;
   if(Math.hypot(p[a]-x,p[a+1]-y,p[a+2]-z)<(inside[i]===1?.014:.009))return -1;
   if(inside[i]===2&&Math.abs(fold(Math.abs(x-.0007),z)-.018)>.078)return -1;
   // Lift the chords in the lip onto a circular arc. The black arch
   // liner overlaps the metal, so the inner edge can move up to 2 mm.
   const r=radius(y,z),sag=(radius(p[a+1],p[a+2])+radius(p[b+1],p[b+2]))/2-r;
   const lift=inside[i]===1?Math.min(.002,sag)*smooth(Math.abs(x-.0007),.81,.875)
    *smooth(y,.55,.586)*(1-smooth(z,-1.15,-1.065))/r:0;
   const id=ao.length;
   p.push(x,y+(y-.324)*lift,z+(z+1.3625)*lift);
   for(let k=0;k<3;k++)n.push((n[a+k]+n[b+k])*.5);
   ao.push(Math.round((ao[i]+ao[j])*.5));
   edges.set(key,id);
   return id;
  }
  // Also split the neighbour when only one or two of its edges qualify.
  function split(a,b,c,ab,bc,ca){
   if(ab<0&&bc<0&&ca<0)out.push(a,b,c);
   else if(ab>=0&&bc>=0&&ca>=0)out.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);
   else if(ab<0||ca>=0)split(b,c,a,bc,ca,ab);
   else if(bc<0)out.push(a,ab,c,ab,b,c);
   else out.push(a,ab,c,ab,b,bc,ab,bc,c);
  }
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i],b=indices[i+1],c=indices[i+2];
   if(!inside[a]&&!inside[b]&&!inside[c])out.push(a,b,c);
   else split(a,b,c,half(a,b),half(b,c),half(c,a));
  }
  indices=out;
 }
 g.setIndex(indices);
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('normal',new T.BufferAttribute(new normal.array.constructor(n),3,normal.normalized));
 g.setAttribute('cavity',new T.Uint8BufferAttribute(ao,1,true));
 const dir=new T.Vector3(),normals=g.attributes.normal;
 for(let i=position.count;i<normals.count;i++){
  dir.fromBufferAttribute(normals,i).normalize();
  normals.setXYZ(i,dir.x,dir.y,dir.z);
 }
}

// The source flare consists of three flat strips with separate shading at
// each join. Sweep one tangent field over the folded lip and into the wing.
export function shapeFender(g,lod){
 if(!lod)refine(g);
 const {position:p,normal:n}=g.attributes;
 const normal=new T.Vector3(),target=new T.Vector3();
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)-.0007,y=p.getY(i),z=p.getZ(i),u=Math.abs(x);
  // The press line has a rounded shoulder, so the sky reflection rolls
  // over it rather than changing direction twice at the two split edges.
  if(y>.67&&z> -1.925&&z< -.855&&u<.72){
   const d=fold(u,z),q=Math.abs(d-.017);
   if(q<.09){
    normal.fromBufferAttribute(n,i);
    const mask=smooth(normal.y,.48,.74)*smooth(y,.67,.715)*smooth(z,-1.925,-1.825)
     *(1-smooth(z,-1.06,-.855))*(1-smooth(q,.038,.09));
    const toe=1-smooth(z,-1.87,-1.58),crown=1-smooth(z,-1.9,-1.726);
    const slope=.076+(.162+.11*toe)*Math.exp(-((q/.024)**2));
    const tilt=.127+.072*toe+.272*crown+.047*smooth(z,-1.39,-1.035)+.298*(slope-.076);
    target.set(Math.sign(x)*slope,1,-tilt).normalize();
    normal.lerp(target,.92*mask).normalize();
    n.setXYZ(i,normal.x,normal.y,normal.z);
   }
  }
  if(u<=.77||y<=.549||z<=-1.752||z>=-1.007)continue;
  const r=radius(y,z),a=Math.atan2(z+1.3625,y-.324);
  normal.fromBufferAttribute(n,i);
  const weight=smooth(u,.77,.774)*smooth(y,.549,.562)*smooth(z,-1.752,-1.728)
   *(1-smooth(z,-1.055,-1.007))*(1-smooth(r,.479,.509))*smooth(Math.abs(normal.x),.34,.5);
  if(!weight)continue;
  const rim=.372+.017*smooth(Math.abs(a),.19,.78)+.004*a;
  const d=r-rim+.2*(.883-u),shoulder=smooth(d,.019,.124);
  const turn=smooth(-z,1.54,1.79),rear=smooth(z,-1.28,-1.03);
  const tilt=T.MathUtils.lerp(.948-.18*a-.125*a*a,.77-.22*turn-.38*rear,shoulder)
    *smooth(d,-.014,.016);
  const sweep=T.MathUtils.lerp(.82*a+.10*a*a*a-.04,-.08-.83*turn+.45*rear+.45*(z+1.35),shoulder);
  target.set(Math.sign(x)*Math.cos(tilt),Math.sin(tilt)*Math.cos(sweep),Math.sin(tilt)*Math.sin(sweep));
  normal.lerp(target,weight).normalize();
  n.setXYZ(i,normal.x,normal.y,normal.z);
 }
}
