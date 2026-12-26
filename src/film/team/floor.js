import * as T from 'three';

// Three soft contact shadows on the garage floor. The two small ones turn
// with the feet, so neither shoe can slide clear of its own shadow.
export function shadow(feet){
 const group=new T.Group();
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'#000');g.addColorStop(.38,'#000c');g.addColorStop(1,'#0000');
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
 const map=new T.CanvasTexture(c),geometry=new T.PlaneGeometry(1,1);
 function oval(x,z,w,d,yaw,opacity){
  const m=new T.Mesh(geometry,new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}));
  m.position.set(x,0,z);m.rotation.set(-Math.PI/2,yaw,0,'YXZ');
  m.scale.set(w,d,1);group.add(m);
 }
 oval(.08,.02,1.46,.95,-.35,.67);
 for(const {x,z,yaw} of feet)oval(x+.06*Math.sin(yaw),z+.06,.23,.54,yaw,1);
 return group;
}
