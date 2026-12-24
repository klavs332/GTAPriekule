import * as T from 'three';
import {H} from './height.js';
import {addObstacle} from './impacts.js';
import {registerFences} from './town.js';

// Flagpoles and the memorial boulder between the school car park and the
// stadium. Placed from the LĢIA orthophoto and the owner's own photographs.
const FROM=[-500,39.6],TO=[-493,33.8],STONE=[-493.6,43.2];
const cloths=['lv','eu','red','red','ua',null];

function flags(){
 const c=document.createElement('canvas');c.width=512;c.height=64;
 const g=c.getContext('2d'),fill=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 fill('#8c2433',0,0,128,64);fill('#f2efe9',0,25.6,128,12.8);
 fill('#1d3f94',128,0,128,64);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;g.fillStyle='#f6cf2f';g.beginPath();g.arc(192+20*Math.sin(a),32-20*Math.cos(a),2.9,0,7);g.fill()}
 fill('#c3283a',256,0,128,64);fill('#f0ede6',256,40,128,9);
 fill('#2a6fc0',384,0,128,32);fill('#f3cd2e',384,32,128,32);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
export function schoolyard(scene){
 const group=new T.Group();group.name='Skolas laukums';
 const steel=new T.MeshLambertMaterial({color:0xd9dcdc}),cloth=new T.MeshLambertMaterial({map:flags(),side:T.DoubleSide});
 cloth.defines={NO_SNOW:1};
 const shaft=new T.CylinderGeometry(.035,.062,8.4,8).translate(0,4.15,0),slots={lv:0,eu:1,red:2,ua:3};
 cloths.forEach((name,i)=>{
  const f=i/(cloths.length-1),x=FROM[0]+(TO[0]-FROM[0])*f,z=FROM[1]+(TO[1]-FROM[1])*f,y=H(x,z);
  const pole=new T.Group();pole.position.set(x,y,z);
  const mast=new T.Mesh(shaft,steel);mast.castShadow=true;pole.add(mast);
  if(name){
   // A flag blown out by a light wind, with soft folds along its length.
   const g=new T.PlaneGeometry(1.7,.9,14,3),p=g.attributes.position,uv=g.attributes.uv;
   for(let k=0;k<p.count;k++){
    const u=uv.getX(k),v=uv.getY(k);
    p.setXYZ(k,.05+u*1.45,7.75+(v-.5)*.9-.34*u*u,.16*u*Math.sin(u*8.5+i*1.7+v*.8));
    uv.setX(k,(slots[name]+.01+u*.98)/4);
   }
   g.computeVertexNormals();
   const flag=new T.Mesh(g,cloth);flag.rotation.y=-1.15;flag.castShadow=true;pole.add(flag);
  }
  group.add(pole);
  const axis=new T.Vector3();
  addObstacle({kind:'lamp',x,z,radius:.08,height:8.4,pose(angle,dx,dz,shift,lift){
   pole.quaternion.setFromAxisAngle(axis.set(dz,0,-dx).lengthSq()?axis.normalize():axis.set(1,0,0),angle);
   pole.position.set(x+dx*shift,y+lift,z+dz*shift);
  }});
 });
 // A split field boulder, about two and a half metres long.
 const rock=new T.IcosahedronGeometry(1,3),p=rock.attributes.position,v=new T.Vector3(),colors=[],tint=new T.Color();
 for(let k=0;k<p.count;k++){
  v.fromBufferAttribute(p,k);
  const n=Math.sin(v.x*3.1+v.y*2.3)*.09+Math.sin(v.z*5.2-v.x*2.7)*.055+Math.cos(v.y*6.1+v.z*3)*.04;
  const s=1+n;p.setXYZ(k,v.x*s*1.32,Math.max(-.35,v.y*s*.88+.12*v.x),Math.min(.72,v.z*s*.92));
  tint.setHex(0x77736d).multiplyScalar(.78+.32*(v.y*.5+.5)+n*1.6);colors.push(tint.r,tint.g,tint.b);
 }
 rock.setAttribute('color',new T.Float32BufferAttribute(colors,3));rock.computeVertexNormals();
 const boulder=new T.Mesh(rock,new T.MeshLambertMaterial({vertexColors:true}));
 boulder.position.set(STONE[0],H(...STONE)+.42,STONE[1]);boulder.rotation.y=.7;
 boulder.castShadow=boulder.receiveShadow=true;group.add(boulder);
 registerFences([Array.from({length:9},(_,i)=>[STONE[0]+1.1*Math.cos(i*Math.PI/4),STONE[1]+.9*Math.sin(i*Math.PI/4)])]);
 scene.add(group);
 return (x,z)=>{group.visible=(x+496)**2+(z-39)**2<420**2};
}
