import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Individual channel letters on the steel rooftop rack facing Rožu laukums.
// Curve points are in units of one letter height, from the baseline up.
export function roofSign(scene,box){
 const parts=[],red=new T.MeshBasicMaterial({color:0xd3132a});
 const sides=new T.MeshLambertMaterial({color:0x777e89});
 function add(shape){
  const g=new T.ExtrudeGeometry(shape,{depth:.15,bevelEnabled:false,curveSegments:12});
  parts.push(g);
 }
 function stroke(points,width=.147){
  // Offset a smooth centreline on each side so the cut ends stay square.
  const path=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,0)));
  const left=[],right=[];
  for(let i=0;i<=36;i++){
   const p=path.getPoint(i/36),t=path.getTangent(i/36);
   left.push(new T.Vector2(p.x-t.y*width/2,p.y+t.x*width/2));
   right.push(new T.Vector2(p.x+t.y*width/2,p.y-t.x*width/2));
  }
  add(new T.Shape(left.concat(right.reverse())));
 }
 const bar=(x,y,w,h)=>add(new T.Shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([a,b])=>new T.Vector2(a,b))));
 bar(0,0,.135,1);
 stroke([[.59,.948],[.38,.73],[.31,.5],[.38,.28],[.6,.047]]);
 bar(.83,.55,.137,.45);
 stroke([[.91,.236],[1.14,.085],[1.46,.1],[1.65,.32],[1.7,.58],[1.7,1]]);
 bar(1.95,0,.14,.56);
 stroke([[1.95,.927],[2.43,.927],[2.57,.82],[2.57,.69],[2.44,.5],[2.52,.3],[2.74,.043]]);
 stroke([[2.89,.927],[3.38,.927],[3.51,.85],[3.51,.72],[3.05,.29],[3.05,.142],[3.17,.073],[3.68,.073]]);
 for(const x of [3.83,5.99])for(const y of [0,.429,.858])bar(x,y,.78,.142);
 bar(4.79,0,.14,.56);
 stroke([[4.85,1],[4.92,.8],[5.12,.686],[5.3,.704],[5.6,.844],[5.74,.78],[5.77,.57],[5.77,0]]);
 // The round emblem has a solid crescent and curved ribs separated by air.
 const cx=8.05,cy=.77,r=1.16;
 const rim=t=>new T.Vector2(cx+r*Math.cos(t),cy+r*Math.sin(t));
 const crescent=new T.Shape();
 crescent.absarc(cx,cy,r,1.63,4.32,false);
 crescent.bezierCurveTo(cx-.43,cy+.06,cx-.18,cy+.62,rim(1.63).x,rim(1.63).y);
 add(crescent);
 for(let i=0;i<8;i++){
  const a=rim(1.48-i*.178),b=rim(4.49+i*.222),q=new T.CubicBezierCurve(a,
   new T.Vector2(cx+.08+i*.033,cy+.49),new T.Vector2(cx-.34+i*.16,cy+.46-i*.15),b);
  stroke(q.getPoints(12).map(v=>v.toArray()),.065+i*.006);
 }
 const core=new T.Shape();
 core.absarc(cx,cy,r,-.25,.25,false);
 core.quadraticCurveTo(cx+.78,cy,rim(-.25).x,rim(-.25).y);add(core);
 // Merge the faces and sides separately to keep the sign at two draw calls.
 for(const k of [0,1]){
  const pieces=parts.map(g=>{
   const {start,count}=g.groups[k],piece=new T.BufferGeometry();
   for(const name of ['position','normal'])piece.setAttribute(name,new T.BufferAttribute(g.attributes[name].array.slice(start*3,(start+count)*3),3));
   return piece;
  });
  const sign=new T.Mesh(mergeGeometries(pieces),k?sides:red);
  sign.position.set(-23.56,14.31,-11.89);sign.rotation.y=-Math.PI/2;sign.scale.setScalar(1.28);
  scene.add(sign);
 }
 for(const z of [-11.6,-9,-6,-3,-1.4])box(-23.46,14.75,z,.06,1.5,.055,0x44464b);
 for(const y of [14.4,14.97,15.52])box(-23.48,y,-6.14,.05,.041,11.38,0x40464a);
}
