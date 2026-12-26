import * as T from 'three';
import {textile} from './clothes.js';
import {wardrobe} from './wardrobe.js';

const V=(...x)=>new T.Vector3(...x),tau=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const ridge=x=>Math.exp(-x*x)*(1-2*x*x);

// The shoulders and elbows have already been posed. Cut the fabric around
// those joints in the actor's local space, with measurements in mm.
export function sleeves(index,actor,style=wardrobe[index]){
 const root=new T.Group();root.name='Piedurknes';root.scale.setScalar(.001);
 const {polo,track,quilt,vest:plaid,dress,contrast}=wardrobe[style.top];
 const map=textile(plaid?'plaid':polo?'pique':'cotton');
 const fabric=new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,roughness:quilt?.49:track?.56:.8});
 root.userData.recolor=({topColor})=>fabric.color.setHex(plaid?0xffffff:topColor);
 root.userData.recolor(style);
 const inverse=actor.group.matrixWorld.clone().invert();
 const pos=name=>actor.bones[name].getWorldPosition(V()).applyMatrix4(inverse).multiplyScalar(1000);
 const batch=()=>({p:[],uv:[],rgb:[],tri:[]}),cloth=batch(),stripes=batch();
 // Each row runs around an arm, ending at the longitudinal seam.
 function panel(n,m,point,{p,uv,rgb,tri}=cloth){
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const k=p.length/3,[v,u,t,shade]=point(i/n,j/m);
   p.push(v.x,v.y,v.z);uv.push(u,t);rgb.push(shade,shade,shade);
   if(i&&j)tri.push(k-n-2,k-n-1,k-1,k-1,k-n-1,k);
  }
 }
 for(const sign of [-1,1]){
  const side=sign>0?'Left':'Right',shoulder=pos(side+'Arm'),elbow=pos(side+'ForeArm'),hand=pos(side+'Hand');
  const palm=pos((sign>0?'Right':'Left')+'HandMiddle1');
  const upper=elbow.clone().sub(shoulder),lower=hand.clone().sub(elbow),bend=upper.length(),wrist=bend+lower.length(),end=polo?191:wrist-9;
  upper.normalize();lower.normalize();
  const axis=s=>upper.clone().lerp(lower,smooth(bend-71,bend+71,s)).normalize();
  // The axis of the biceps sits behind the rig's centre line. Follow it
  // through the short sleeves instead of adding slack around the whole arm.
  const bias=V(sign*.005,0,-.012).applyMatrix4(actor.bones[side+'Arm'].matrixWorld)
   .applyMatrix4(inverse).multiplyScalar(1000).sub(shoulder);
  const origin=s=>shoulder.clone().addScaledVector(upper,s)
   .lerp(elbow.clone().addScaledVector(lower,s-bend),smooth(bend-74,bend+74,s))
   .addScaledVector(bias,smooth(0,116,s)*(1-smooth(159,bend,s)));
  const outward=V(sign,0,0).addScaledVector(upper,-sign*upper.x).normalize();
  function frame(s){
   const dir=axis(s),out=outward.clone().applyQuaternion(new T.Quaternion().setFromUnitVectors(upper,dir));
   const front=V().crossVectors(dir,out).multiplyScalar(sign);
   return {out,front,dir,center:origin(s)};
  }
  // The actual skin starts inside the polo, 12–16 cm below the shoulder.
  // Gauge the radius after skinning. Vertices of the hand and the other
  // arm must not influence the radius when a wrist rests on the chest.
  const skin=actor.group.getObjectByName('gatis skin'),bounds=new Float32Array(29);
  if(skin){
   const {skinIndex,skinWeight}=skin.geometry.attributes;
   const bones=skin.skeleton.bones,point=V();
   for(let i=0;i<skinIndex.count;i++){
    let weight=0;
    for(let k=0;k<4;k++){
     const bone=bones[skinIndex.getComponent(i,k)];
     if(bone===actor.bones[side+'Arm']||bone===actor.bones[side+'ForeArm'])weight+=skinWeight.getComponent(i,k);
    }
    if(weight<.42)continue;
    skin.getVertexPosition(i,point).multiplyScalar(1000);
    const s=clamp(point.clone().sub(shoulder).dot(upper)/bend)*bend;
    const t=Math.max(0,point.clone().sub(elbow).dot(lower));
    const a=point.distanceTo(origin(s)),b=point.distanceTo(origin(bend+t));
    const k=Math.round((a<b?s:bend+t)/20);
    if(k<bounds.length)bounds[k]=Math.max(bounds[k],Math.min(a,b));
   }
  }
  function fit(s){
   let r=0;
   for(let k=5;k<bounds.length;k++)r=Math.max(r,bounds[k]+5-.0036*(20*k-s)**2);
   return r;
  }
  const seam=polo?end-21:end-(dress||plaid?56:42),phase=sign*.71+index*1.41;
  const dome=quilt?91:82;
  function ring(s){
   const {center,out,front}=frame(s);
   const shoulderTop=clamp(-s/dome);
   center.x-=sign*(24*shoulderTop*shoulderTop);
   center.z+=7*shoulderTop;
   const puff=quilt?12:0;
   let r=82+2*Math.cos(s*.021)-10*smooth(50,232,s)-10*smooth(210,350,s)-12*smooth(333,end,s);
   if(polo)r=79-12*smooth(10,end,s);
   const cuff=smooth(seam-9,seam+3,s);
   r=mix(r+puff,polo?68:dress||plaid?46:44,cuff);
   const cap=Math.sqrt(Math.max(0,1-shoulderTop*shoulderTop));
   r*=cap;
   const minimum=fit(s)*cap;
   r=Math.max(r,minimum);
   return (a,offset=0)=>{
    const x=Math.cos(a),z=Math.sin(a);
    const sideFold=2.1*Math.sin(5*a+.018*s+phase)+.9*Math.sin(9*a-.031*s);
    const h=s+12*z+8*Math.sin(a*2+phase+s*.007);
    const pleat=5.1*ridge((h-121)/13)+3.6*ridge((h-150-10*x)/9)+4*ridge((h-178)/9)
     +5.8*ridge((h-bend+23)/14)+6.4*ridge((h-bend-17)/12)+4.8*ridge((h-bend-48)/15)
     +3.8*ridge((h-412)/13)+5.7*ridge((h-seam+18)/11);
    const quilting=quilt?6*(1-Math.cos(tau*(s+7*z+4*Math.sin(a*2))/91)):0;
    const pattern=mix(sideFold+pleat+quilting,.55*Math.sin(a*8),cuff);
    const hem=1.5*ridge((s-seam)/2.8)+1.2*ridge((end-s-3)/2.5);
    const rad=Math.max(r+cap*(pattern+hem),minimum)+offset;
    const v=center.clone().addScaledVector(out,x*rad).addScaledVector(front,z*rad*(1.08-.08*smooth(30,232,s)));
    // On folded arms the top hand compresses the padding of the opposite
    // sleeve. Leave room for the fingers and keep the fabric above the skin.
    if(!polo&&s<bend&&rad>67&&palm.y>elbow.y+48){
     const press=smooth(136,52,palm.distanceTo(v));
     v.lerp(center,press*Math.max(0,1-(Math.max(minimum,67)+offset)/rad));
    }
    v.y-=(10+10*x*cap)*smooth(-6,68,v.y-shoulder.y);
    const shadow=(.99-.33*smooth(-.2,-1,x)*(1-smooth(20,250,s)))*(1-.16*Math.exp(-((s-seam)**2)/10));
    return [v,a*r/103,-s/103,shadow*(.97+.026*pattern)];
   };
  }
  const rows=[];
  for(let i=0;i<=10;i++)rows.push(-dome*Math.cos(i*Math.PI/20));
  for(let i=1,n=Math.ceil(seam/6);i<n;i++)rows.push(seam*i/n);
  rows.push(seam,seam+2,seam+4,(seam+end)/2,end-4,end-2,end);
  const cuts=rows.map(ring),m=rows.length-1;
  panel(42,m,(u,v)=>cuts[Math.round(v*m)]((u-.5)*tau));
  // Turn the fabric inward at the hem so there is no gap around the arm.
  panel(42,3,(u,v)=>{
   const a=(u-.5)*tau,p=cuts[m](a,-(polo?40:23)*v);
   p[0].addScaledVector(axis(end),-3*v);p[3]*=1-.76*v;return p;
  });
  if(contrast)panel(42,1,(u,v)=>cuts[m-3+v]((u-.5)*tau,.8),stripes);
  if(track)for(let stripe=-1;stripe<=1;stripe++){
   const count=rows.findIndex(s=>s===seam)-2;
   panel(3,count,(u,v)=>{
    const i=Math.round(v*count)+2,s=rows[i],r=84-31*smooth(70,490,s);
    const shoulderAngle=sign>0?.49:.12;
    const cap=Math.sqrt(Math.max(.19,1-clamp(-s/dome)**2));
    const angle=mix(shoulderAngle,.19,smooth(-48,294,s))+(stripe*14+8.7*(u-.5))/(r*cap);
    return cuts[i](angle,1.52);
   },stripes);
  }
  if(polo&&index===0&&sign===1)watch(root,frame(wrist-40));
 }
 function add({p,uv,rgb,tri},material){
  const geo=new T.BufferGeometry();
  for(const [name,values,n] of [['position',p,3],['uv',uv,2],['color',rgb,3]])geo.setAttribute(name,new T.Float32BufferAttribute(values,n));
  geo.setIndex(tri);geo.computeVertexNormals();
  root.add(new T.Mesh(geo,material));
 }
 add(cloth,fabric);
 if(track||contrast){
  const accent=fabric.clone();accent.color.setHex(0xeeeae0);
  add(stripes,accent);
 }
 return root;
}

function watch(root,{center,out,front,dir}){
 const frame=new T.Group(),z=out.clone().lerp(front,.46).normalize();
 frame.position.copy(center);frame.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(dir,z),dir,z));
 root.add(frame);
 const metal=new T.MeshStandardMaterial({color:0xc2c9ca,metalness:.69,roughness:.27});
 function piece(g,m,x=0,y=0,z=0){
  const part=new T.Mesh(g,m);part.position.set(x,y,z);frame.add(part);return part;
 }
 const band=piece(new T.CylinderGeometry(37.8,38.8,22,44,1,true),new T.MeshStandardMaterial({color:0x221f1f,side:T.DoubleSide,roughness:.55}));
 band.scale.x=1.03;
 piece(new T.CylinderGeometry(23,22,9,48),metal,0,0,40).rotation.x=Math.PI/2;
 piece(new T.TorusGeometry(21.3,1.7,8,46),metal,0,0,44.7);
 const c=document.createElement('canvas');c.width=c.height=160;
 const ctx=c.getContext('2d');ctx.fillStyle='#19242c';ctx.fillRect(0,0,160,160);ctx.translate(80,80);
 ctx.fillStyle='#e7e6d9';
 for(let i=0;i<12;i++){ctx.fillRect(-2,-74,4,i%3?11:16);ctx.rotate(tau/12)}
 ctx.rotate(-.8);ctx.fillRect(-3,-39,6,43);
 ctx.rotate(1.75);ctx.fillRect(-2,-64,4,70);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 piece(new T.CircleGeometry(20.3,48),new T.MeshStandardMaterial({map,roughness:.22}),0,0,45);
}
