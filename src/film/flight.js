// The aircraft looks down -Z. The rear port door is 11 m behind the wing.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {rise,mix} from './puppet.js';

const PI=Math.PI,paint=(color,shine=26)=>new T.MeshPhongMaterial({color,shininess:shine,specular:0x343434,side:T.DoubleSide});
function add(group,geometry,material,x=0,y=0,z=0){
 const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.userData.moves=true;group.add(m);return m;
}
function lettering(){
 const c=document.createElement('canvas');c.width=1024;c.height=256;
 const g=c.getContext('2d');g.fillStyle='#061d43';g.textAlign='center';g.textBaseline='middle';
 g.font='bold 242px Arial,sans-serif';g.fillText('airBaltic',512,136,1000);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
}

export function aircraft(){
 const group=new T.Group(),white=paint(0xf1f5f8,80),lime=paint(0xb6df12,55),glass=paint(0x152739,110),steel=paint(0x97a5b1,90),black=paint(0x0d1520);
 lime.emissive.setHex(0x719000);
 // Rings along the fuselage, lifted under the tail and narrowed towards the flight deck.
 const profile=[[-18,.03,-.43],[-17.88,.41,-.40],[-17.6,.72,-.34],[-16.7,1.22,-.19],[-15.1,1.66,-.02],[-13,1.85,0],[11.7,1.85,0],[13,1.71,.12],[15.4,1.18,.44],[17,.63,.77],[18.6,.10,1.08]];
 const shell=new T.LatheGeometry(profile.map(([z,r])=>new T.Vector2(r,z)),64).rotateX(PI/2),p=shell.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+profile[i%profile.length][2]);
 shell.computeVertexNormals();add(group,shell,white);
 // Tapered, swept wings, tailplanes, fin and upturned wing tips.
 function foil(rows,material){
  const pos=[],idx=[];
  for(const [x,y,z,chord,thick] of rows){
   const n=pos.length/3;
   for(const [along,up] of [[0,0],[.25,1],[1,0],[.25,-1]])pos.push(x,y+up*thick,z+along*chord);
   if(n)for(let i=0;i<4;i++){const a=n+i,b=n+(i+1)%4;idx.push(a-4,b-4,b,a-4,b,a)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();add(group,g,material);
 }
 const fin=new T.Shape();fin.moveTo(10,1.36);fin.lineTo(15.65,7.3);fin.lineTo(17.7,7.3);fin.lineTo(17.3,1.24);fin.closePath();
 add(group,new T.ExtrudeGeometry(fin,{depth:.20,bevelEnabled:false}).rotateY(-PI/2),lime,.1);
 const windows=[],letters=lettering();
 for(const s of [-1,1]){
  foil([[s*.8,-.82,-4.8,8.5,.52],[s*6,-.54,-2.36,6.6,.35],[s*16.8,.72,3.8,1.25,.075]],white);
  foil([[s*16.8,.72,3.8,1.25,.075],[s*17.65,2.38,4.92,.58,.035]],lime);
  foil([[0,1.1,13,4.95,.28],[s*6.6,2.13,16.9,1.20,.06]],white);
  // Silver intake ring, a recessed fan with spinner, pylon and exhaust.
  const x=s*5.45,y=-1.98;
  add(group,new RoundedBoxGeometry(.48,1.45,3,2,.22),steel,x,-.92,-2.68);
  add(group,new T.CylinderGeometry(1.37,1.03,3.75,40).rotateX(-PI/2),lime,x,y,-4.06);
  add(group,new T.TorusGeometry(1.26,.12,10,40),steel,x,y,-5.95);
  add(group,new T.CircleGeometry(1.19,40),black,x,y,-5.98);
  add(group,new T.ConeGeometry(.31,.53,24).rotateX(-PI/2),steel,x,y,-6.18);
  add(group,new T.CylinderGeometry(.76,.53,.9,28).rotateX(-PI/2),black,x,y,-1.85);
  for(let i=0;i<38;i++){
   const z=-11.47+i*.578;
   windows.push(new RoundedBoxGeometry(.07,.38,.28,2,.11).translate(1.82*s,.31,z));
  }
  for(const [a,b,z,angle] of [[.63,.67,-16.18,1.10],[1.29,.70,-15.37,.43],[1.51,.67,-14.53,.20]])
   windows.push(new RoundedBoxGeometry(.11,.59,1.02,2,.07).rotateZ(-s*.5).rotateY(-s*angle).translate(s*a,b,z));
  const tail=add(group,new T.PlaneGeometry(3.41,.84),letters,s*.115,4.59,15.25);tail.rotation.y=s*PI/2;
  const name=add(group,new T.PlaneGeometry(7.7,1.59),letters,s*1.63,1.02,-7.32);name.rotation.set(0,s*PI/2,s*.55,'ZYX');
  for(const z of [-12.64,11]){
   // The open doorway has a lit sill and a dark interior behind the jumper.
   const open=z>0&&s<0;
   for(const [a,w,h,col] of [[1.82,1.22,2.22,steel],[1.84,1.12,2.12,open?black:white]])
    add(group,new RoundedBoxGeometry(.08,h,w,3,.04),col,s*a,.02,z);
   if(open)add(group,new T.BoxGeometry(.4,.065,1.15),steel,-1.89,-1.01,z);
   else windows.push(new RoundedBoxGeometry(.07,.34,.25,2,.09).translate(s*1.89,.32,z));
  }
 }
 add(group,mergeGeometries(windows),glass);
 return group;
}

// A ram-air canopy. Each cell has a convex top and a shallow belly, joined at the trailing edge.
// The risers meet the two hands and fan out to the ribs at the front and back.
export function parachute(){
 const group=new T.Group(),wing=new T.Group(),pack=new T.Group(),straps=paint(0x242c37),lime=paint(0xc0e723);
 group.add(wing,pack);
 add(pack,new RoundedBoxGeometry(.42,.60,.23,3,.072),straps,0,0,-.19);
 for(const s of [-1,1]){
  add(pack,new RoundedBoxGeometry(.054,.57,.32,2,.027),straps,.13*s,.025,.02);
  add(pack,new T.BoxGeometry(.057,.12,.02),lime,.13*s,.08,.18);
 }
 const fabric=[0x142946,0xb7dc18,0xf5f7ed,0xb7dc18,0xb7dc18,0xb7dc18,0xf5f7ed,0xb7dc18,0x142946];
 const cells=fabric.length,skin=[],colors=[],index=[],c=new T.Color();
 const rib=(u,v,h)=>[u*3.82,-1.46*u*u+h,1.45-2.9*v-.36*u*u];
 for(let i=0;i<cells;i++){
  const u=(i+.5)*2/cells-1,start=skin.length/3;
  c.setHex(fabric[i]);
  for(const top of [1,-1]){
   for(let j=0;j<=10;j++)for(let k=0;k<=6;k++){
    const v=j/10,f=k/6,n=skin.length/3,billow=Math.sin(f*PI)*.13;
    skin.push(...rib(u+(2*f-1)/cells,v,(1-v)**.65*((top===1?.36+.26*Math.sin(v*PI):0)+top*billow)));
    const seam=(k===0||k===6) ? .79 : 1;
    colors.push(c.r*seam,c.g*seam,c.b*seam);
    if(k&&j)index.push(n-8,n-7,n,n-8,n,n-1);
   }
  }
  // The ribs connect the two skins. Leave the leading edge open to the air.
  const layer=(skin.length/3-start)/2;
  for(const k of i?[6]:[0,6])for(let j=0;j<10;j++){
   const a=start+7*j+k;index.push(a,a+7,a+layer+7,a,a+layer+7,a+layer);
  }
 }
 const cloth=new T.BufferGeometry();cloth.setAttribute('position',new T.Float32BufferAttribute(skin,3));cloth.setAttribute('color',new T.Float32BufferAttribute(colors,3));cloth.setIndex(index);cloth.computeVertexNormals();
 const sail=paint(0xffffff,9);sail.vertexColors=true;add(wing,cloth,sail);
 const lines=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array((cells+1)*2*6),3);
 lines.setAttribute('position',points);
 const cords=new T.LineSegments(lines,new T.LineBasicMaterial({color:0x263345,transparent:true,opacity:.76}));
 cords.frustumCulled=false;group.add(cords);
 // Without air in it the cloth sags, folds and creeps together: what a place of it moves by, `thin` is how flat the wing is pressed.
 const folds=(x,z,k,thin)=>[.16*k*Math.sin(z*2.3+x*1.1),k*(.17+.11*Math.sin(x*2.9+z*1.3)+.07*Math.sin(x*6.1-z*3.7)-.35*(1-k)*Math.cos(x*.8))/thin,k*(.26*Math.sin(x*1.6+.8)+.10*Math.sin(x*4.3))];
 let limp=0;
 const end=new T.Vector3(),rest=new T.Vector3(),worn=new T.Quaternion(),lying=new T.Quaternion().setFromEuler(new T.Euler(-1.35,.5,.12,'YXZ'));
 return {group,show(rig,t,open,down,chest){
  // Down on the ground he lets go of the lines and slips out of the harness; the wing loses its air, tips over to his right, away from the shop, and lies down in the street.
  const drop=rise(down,.05,2.0),aside=rise(down,0,2.1),fall=rise(down,.42,.92),loose=rise(down,.16,.46);
  worn.copy(chest);pack.position.copy(rig.joint('Spine2'));if(fall>0){pack.position.lerp(rest.set(-1.05,.11,-.50),fall);pack.position.y+=.16*Math.sin(PI*fall);worn.slerp(lying,fall)}pack.quaternion.copy(worn);
  wing.visible=cords.visible=open>0;
  if(!wing.visible)return;
  const tip=Math.sin(PI*Math.min(1,drop*1.05));
  wing.position.set(.19*Math.sin(t*3)*(1-aside)-4.3*aside,mix(1.46,6.3,open)-6.12*drop+.35*tip,-.26-1.9*aside);
  wing.rotation.set(-.1*(1-drop)+.42*tip,.04*Math.sin(t*2)*(1-drop)+.35*aside,.12*Math.sin(2.6*t)*(1-aside)+.62*tip);
  wing.scale.set(.04+.96*rise(open,.18,1)-.30*drop,open*(1-.926*drop)*(1-.45*tip),open*(1-.35*drop));
  wing.updateMatrix();
  const thin=Math.max(.05,wing.scale.y);
  if(limp!==drop){
   limp=drop;const p=cloth.attributes.position;
   for(let i=0;i<p.count;i++){const x=skin[3*i],y=skin[3*i+1],z=skin[3*i+2],[a,b,c]=folds(x,z,drop,thin);p.setXYZ(i,x+a,y+b,z+c)}
   p.needsUpdate=true;cloth.computeVertexNormals();
  }
  const left=rig.grip('Left'),right=rig.grip('Right');let n=0;
  if(loose>0)[left,right].forEach((p,i)=>p.lerp(rest.set(i?-.13:.13,.26,-.10).applyQuaternion(pack.quaternion).add(pack.position),loose));
  for(let i=0;i<=cells;i++)for(const back of [.12,.76]){
   const u=2*i/cells-1,a=u<0?right:left;
   end.set(...rib(u,back,0));if(drop){const [a,b,c]=folds(end.x,end.z,drop,thin);end.x+=a;end.y+=b;end.z+=c}end.applyMatrix4(wing.matrix);
   points.setXYZ(n++,a.x,a.y,a.z);points.setXYZ(n++,end.x,end.y,end.z);
  }
  points.needsUpdate=true;
 }};
}
