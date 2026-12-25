import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {H} from './height.js';
import {addObstacle} from './impacts.js';
import {registerFences} from './town.js';
import {flagMesh} from './karogi.js';
import {light} from './device.js';

// Flagpoles and the memorial boulder between the school car park and the
// stadium. Placed from the LĢIA orthophoto and the owner's own photographs.
const FROM=[-500,39.6],TO=[-493,33.8],STONE=[-493.6,43.2];
const cloths=['lv','eu','red','red','ua',null];

export function schoolyard(scene){
 const group=new T.Group();group.name='Skolas laukums';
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
