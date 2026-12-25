import * as T from 'three';

// The front carrier is ahead of the axle, the smaller rear carrier
// behind it. Sweep a bevelled casting over the rotor, leaving the edge
// of the pad visible between its two fingers. Dimensions in millimetres.
export function golfCaliper(side,front,low){
 const R=front?144:116,scale=front?1:.82;
 const pos=[],rgb=[],index=[];
 const paint=new T.Color(0xbe2221);
 const sections=low?[[0,38,-28,11,.3],[.29,51,-42,24,1],[.57,44,-26,14,.62]]:
  [[0,39,-32,7,.12],[.07,39,-32,8,.17],[.12,49,-37,21,.75],
   [.24,52,-43,25,1],[.48,50,-40,24,.71],[.59,42,-25,12,.28]];
 const rows=[...sections.slice(1).reverse().map(([a,...p])=>[-a,...p]),...sections];
 for(const [j,[angle,x,inner,outer,tint]] of rows.entries()){
  const a=.16+angle,u=Math.sin(a),v=(front?-1:1)*Math.cos(a);
  // X=35 is the outboard face of the rotor. Only the bridge wraps around it.
  const path=low?[[11,4,.26],[36,4,.3],[36,inner,.48],[x,inner+8,.56],[x,outer,1],[11,outer,.51]]:
   [[11,4,.21],[36,4,.25],[36,inner,.17],[x-2,inner+3,.3],[x,inner+9,.69],
    [x,outer-9,1.15],[x-3,outer-2,.67],[x-7,outer,.33],[11,outer-2,.24]];
  const n=path.length,start=pos.length/3;
  for(const [i,[d,r,shade]] of path.entries()){
   const radius=(R+r*scale)*.001;
   pos.push(side*d*.001,radius*u,radius*v);
   rgb.push(paint.r*tint*shade,paint.g*tint*shade,paint.b*tint*shade);
   if(j){
    const p=start+i,q=start+(i+1)%n;
    index.push(p-n,q-n,p,p,q-n,q);
   }
  }
  if(j===0||j===rows.length-1){
   const face=T.ShapeUtils.triangulateShape(path.map(([x,r])=>new T.Vector2(x,r)),[]);
   for(const [a,b,c] of face)index.push(start+a,start+(j?b:c),start+(j?c:b));
  }
 }
 // Keep the outside faces wound consistently across both mirror axes.
 if(side===(front?-1:1))index.reverse();
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geometry.setIndex(index);geometry.computeVertexNormals();
 return geometry;
}
