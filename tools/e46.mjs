// Adapt Ricy's E46 to the facelift sedan. Metres in the game's coordinate
// system. Apply one continuous displacement to the bonnet, seals, clear
// lenses and adjacent wings so panel joins agree on both levels of detail.
import * as T from 'three';
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
function nose(x,y,z){
 const u=Math.abs(x-.001);
 const falloff=(1-smooth(-1.73,-1.55,z))*smooth(.47,.54,y)*(1-smooth(.68,.84,y));
 const grate=(1-smooth(.268,.398,u))*smooth(0,.26,u);
 const wing=smooth(.617,.69,u);
 const corner=.064*smooth(.685,.79,u)*(.55+.45*smooth(.558,.607,y));
 const lower=wing*(1-smooth(.57,.646,y));
 const lift=corner-.015*lower+.003*wing-.013*(1-smooth(.26,.35,u))*(1-smooth(.53,.69,y));
 return new T.Vector3(x+Math.sign(x)*.028*grate*falloff,y+falloff*lift,z);
}
export function facelift(g){
 const {position,normal}=g.attributes,e=.0001,n=new T.Vector3();
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
  if(z> -1.55||y<.47||y>.84)continue;
  const p=nose(x,y,z);
  // Inverse transpose of the local deformation keeps split shading normals.
  const frame=new T.Matrix4().makeBasis(nose(x+e,y,z).sub(p).divideScalar(e),
   nose(x,y+e,z).sub(p).divideScalar(e),nose(x,y,z+e).sub(p).divideScalar(e));
  n.fromBufferAttribute(normal,i).applyNormalMatrix(new T.Matrix3().getNormalMatrix(frame));
  position.setXYZ(i,p.x,p.y,p.z);normal.setXYZ(i,n.x,n.y,n.z);
 }
}

// A moulded shell with a black rubber surround, inset glass and tapered arm.
// Sweep sections from the rear face to the apex of the painted cap.
export function mirrors(){
 const result=[],steps=32;
 for(const side of [-1,1]){
  const add=(role,sections,arm=false)=>{
   const xyz=[],idx=[];
   for(const [k,[depth,radius]] of sections.entries())for(let j=0;j<steps;j++){
    const a=2*Math.PI*j/steps;
    const round=t=>Math.sign(t)*Math.pow(Math.abs(t),.84);
    const u=round(Math.cos(a))*radius,v=round(Math.sin(a))*radius;
    const dx=u*.108;
    if(arm)xyz.push(side*(.70+depth),.937+.018*v*radius+depth*.135,-.454+.052*u);
    else xyz.push(side*(.893+dx),.968+v*(.058-.006*u)+.007*u,-.375+dx*.32-depth);
    if(k){
     const x=k*steps+j,y=k*steps+(j+1)%steps;
     idx.push(x-steps,x,y,y,y-steps,x-steps);
    }
   }
   if((side<0)!==arm)idx.reverse();
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(xyz.length/3*2),2));
   g.setIndex(idx);g.computeVertexNormals();result.push({role,g});
  };
  add('mirror',[[.006,0],[.008,.55],[.012,.92]]);
  add('black',[[.012,.90],[.002,.90],[0,.935],[.004,.992],[.014,1]]);
  add('paint',[[.014,1],[.03,1],[.055,.955],[.08,.82],[.096,.64],[.106,.38],[.111,0]]);
  add('black',[[0,1.35],[.04,1.18],[.095,.84],[.16,.52]],true);
 }
 return result;
}
