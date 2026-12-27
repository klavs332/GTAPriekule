import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {H} from './height.js';
import {addObstacle} from './impacts.js';
import {registerFences} from './town.js';
import {flagMesh} from './karogi.js';
import {light} from './device.js';
import {stadiumPoint,trackAngle} from './stadium.js';

// Flagpoles and the memorial boulder between the school car park and the
// stadium. Placed from the LĢIA orthophoto and the owner's own photographs.
const FROM=[-500,39.6],TO=[-493,33.8],STONE=[-493.6,43.2];
const cloths=['lv','eu','red','red','ua',null];

// The hall side has two blocks of seats with a stair between them.
function stands(group){
 const parts=[],tint=new T.Color();
 function box(u,v,y,w,h,d,color,tilt=0){
  const [x,z]=stadiumPoint(u,v);
  const g=new T.BoxGeometry(w,h,d).rotateX(tilt).rotateY(-trackAngle).translate(x,y,z);
  tint.setHex(color);
  const colors=[];
  for(let i=0;i<g.attributes.position.count;i++)colors.push(tint.r,tint.g,tint.b);
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));parts.push(g);
 }
 const base=H(...stadiumPoint(42,32));
 for(let row=0;row<4;row++){
  const v=30.25+row*.86,y=base+.25+row*.39;
  box(42,v,(y+base-1)/2,24,y-base+1,.86,0x93908a);
  for(const u of [30.64,42,53.36])box(u,v-.22,y-.1,1.26,.2,.43,0xb7b5af);
  for(const u of [36.3,47.7]){
   box(u,v,y+.13,9.85,.26,.4,0x56595c);
   for(let i=0;i<18;i++){
    const x=u+(i-8.5)*.54;
    box(x,v-.05,y+.32,.49,.12,.43,0xe6b07d);
    if(!light)box(x,v+.15,y+.53,.49,.4,.09,0xefbc8a,.14);
   }
  }
 }
 const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true}));
 mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
 registerFences([[[30,29.8],[54,29.8],[54,33.3],[30,33.3],[30,29.8]].map(p=>stadiumPoint(...p))],true);
}

export function schoolyard(scene){
 const group=new T.Group();group.name='Skolas laukums';
 stands(group);
 const steel=new T.MeshLambertMaterial({color:0xd9dcdc});
 // The mast stands in a flanged foot. It has a round cap, a halyard and a cleat for it.
 const shaft=mergeGeometries([new T.CylinderGeometry(.035,.062,8.4,light?8:14).translate(0,4.15,0),
  new T.CylinderGeometry(.13,.15,.05,12).translate(0,.03,0),new T.CylinderGeometry(.075,.085,.24,12).translate(0,.14,0),
  new T.SphereGeometry(.06,10,7).translate(0,8.40,0),new T.CylinderGeometry(.006,.006,7.1,4).translate(.062,4.75,0),
  new T.BoxGeometry(.035,.17,.03).translate(.068,1.22,0)]);
 cloths.forEach((name,i)=>{
  const f=i/(cloths.length-1),x=FROM[0]+(TO[0]-FROM[0])*f,z=FROM[1]+(TO[1]-FROM[1])*f,y=H(x,z);
  const pole=new T.Group();pole.position.set(x,y,z);
  const mast=new T.Mesh(shaft,steel);mast.castShadow=true;pole.add(mast);
  if(name){
   // The five flags catch the same light wind, none of them quite alike.
   const flag=flagMesh({kind:name,w:1.7,h:.85,wind:.50+.16*Math.sin(i*2.3),seed:i+1});
   flag.position.set(.055,8.2,0);flag.rotation.y=-1.15+.10*Math.sin(i*1.9);pole.add(flag);
  }
  group.add(pole);
  const axis=new T.Vector3();
  addObstacle({kind:'lamp',x,z,radius:.08,height:8.4,pose(angle,dx,dz,shift,lift){
   pole.quaternion.setFromAxisAngle(axis.set(dz,0,-dx).lengthSq()?axis.normalize():axis.set(1,0,0),angle);
   pole.position.set(x+dx*shift,y+lift,z+dz*shift);
  }});
 });
 // A split field boulder, about two and a half metres long.
 const rock=mergeVertices(new T.IcosahedronGeometry(1,light?6:14).deleteAttribute('uv').deleteAttribute('normal')),p=rock.attributes.position,v=new T.Vector3(),colors=[],tint=new T.Color(),lichen=new T.Color(0x8f9173);
 for(let k=0;k<p.count;k++){
  v.fromBufferAttribute(p,k);
  const n=Math.sin(v.x*3.1+v.y*2.3)*.09+Math.sin(v.z*5.2-v.x*2.7)*.055+Math.cos(v.y*6.1+v.z*3)*.04;
  // Broad dents, a split and a rough skin.
  const rough=.022*Math.sin(v.x*23+Math.sin(v.y*19)*1.7)*Math.sin(v.z*21+v.y*9)+.012*Math.sin(v.y*47+v.x*31)*Math.sin(v.z*43-v.x*11);
  const split=-.05*Math.exp(-(((v.x-.23*v.y+.12*Math.sin(v.y*4)-.15)/.035)**2));
  const s=1+n+rough+split;p.setXYZ(k,v.x*s*1.32,Math.max(-.35,v.y*s*.88+.12*v.x),Math.min(.72,v.z*s*.92));
  tint.setHex(0x77736d).multiplyScalar(.78+.32*(v.y*.5+.5)+n*1.6+rough*5+split*4);
  // Lichen on the upper side.
  if(v.y>.1&&Math.sin(v.x*9.1+2*Math.sin(v.z*5.3))*Math.sin(v.z*8.3+v.y*3)>.55)tint.lerp(lichen,.45);
  colors.push(tint.r,tint.g,tint.b);
 }
 rock.setAttribute('color',new T.Float32BufferAttribute(colors,3));rock.computeVertexNormals();
 const boulder=new T.Mesh(rock,new T.MeshLambertMaterial({vertexColors:true}));
 boulder.position.set(STONE[0],H(...STONE)+.42,STONE[1]);boulder.rotation.y=.7;
 boulder.castShadow=boulder.receiveShadow=true;group.add(boulder);
 registerFences([Array.from({length:9},(_,i)=>[STONE[0]+1.1*Math.cos(i*Math.PI/4),STONE[1]+.9*Math.sin(i*Math.PI/4)])]);
 scene.add(group);
 return (x,z)=>{group.visible=(x+496)**2+(z-39)**2<420**2};
}
