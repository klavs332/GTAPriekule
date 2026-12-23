import * as T from 'three';
import {H} from './height.js';
import {parking} from './parking.js';
import {lacquer} from './car.js';

// One vertex-coloured mesh per car. Body sections run from the rear hatch
// to the bonnet. Three different rooflines share the glass, trim and running gear.
const paints=[0x71818b,0x28364a,0x9eaaaa,0xcfcfcf,0x733b35,0x323234,0xefe9dc,0x355566,0x797267];
function vehicle(seed,material){
 const pos=[],rgb=[],tint=new T.Color(),paint=paints[seed%paints.length],type=Math.floor(seed/4)%3;
 const glass=0x152534,black=0x13181b,chrome=0xc6c6c7,red=0xb9191c;
 const h=[1.49,1.42,1.59][type],end=[-1.42,-.8,-1.59][type];
 function face(color,a,b,c,d){
   tint.setHex(color);
   for(const p of d?[a,b,c,a,c,d]:[a,b,c]){
     pos.push(...p);rgb.push(tint.r,tint.g,tint.b);
   }
 }
 function block(color,x,y,z,w,v,d){
   const q=(i,j,k)=>[x+w*i*.5,y+v*j*.5,z+d*k*.5];
   for(const s of [-1,1]){
     face(color,q(s,-1,-1),q(s,1,-1),q(s,1,1),q(s,-1,1));
     face(color,q(-1,s,-1),q(1,s,-1),q(1,s,1),q(-1,s,1));
     face(color,q(-1,-1,s),q(-1,1,s),q(1,1,s),q(1,-1,s));
   }
 }
 const rear=type===1?-1.57:-1.92;
 const body=[[-2.13,.77,.84],[-2.03,.86,.92],[rear,.895,.93],[.91,.891,.845],[1.84,.87,.755],[2.07,.788,.68],[2.13,.656,.625]];
 const section=([z,w,y])=>[[-w*.94,.18,z],[-w,.45,z],[-w*.96,y-.05,z],[-w*.79,y,z],[0,y+.016,z],[w*.79,y,z],[w*.96,y-.05,z],[w,.45,z],[w*.94,.18,z]];
 function join(a,b,color){for(let i=1;i<a.length;i++)face(color,a[i-1],a[i],b[i],b[i-1])}
 for(let i=1;i<body.length;i++)join(section(body[i-1]),section(body[i]),paint);
 for(const side of [-1,1]){
   const ring=section(side>0?body.at(-1):body[0]);
   for(let j=1;j<ring.length;j++)face(paint,ring[j-1],ring[j],[0,.18,2.13*side]);
   block(black,0,.298,2.133*side,1.37,.112,.037);
   block(0xf2f1e7,0,.47,2.16*side,.49,.108,.023);
   block(0x2353a0,.207*side,.47,2.175*side,.057,.105,.015);
   for(const s of [-1,1]){
     block(side<0?red:0xfff3d9,s*.577,side<0?.694:.556,side*2.122,.38,.123,.064);
     block(side<0?0xea5550:chrome,s*.763,side<0?.704:.569,side*2.05,.094,.1,.16);
   }
 }
 block(black,0,.57,2.134,.67,.085,.025);
 const roof=[[rear,.88,.824],[end,h-.085,.683],[end+.16,h-.019,.661],[-.16,h,.65],[.23,h-.048,.639],[1,.808,.804]];
 function arch([z,y,w]){return [-1,-.74,0,.74,1].map(t=>[w*t,y+.036*(1-t*t),z])}
 for(let j=1;j<roof.length;j++)join(arch(roof[j-1]),arch(roof[j]),j===1||j===5?glass:paint);
 for(const s of [-1,1]){
   const high=roof.map(([z,y,w])=>[s*w,y,z]);
   const low=roof.map(([z])=>[s*.858,.873-z*.027,z]);
   for(let j=1;j<high.length;j++){
     face(j===1?paint:glass,high[j-1],high[j],low[j],low[j-1]);
     const edge=p=>[p[0]+s*.008,p[1]-.047,p[2]];
     face(paint,edge(high[j-1]),edge(high[j]),high[j],high[j-1]);
   }
   for(const z of [-.47,end+.08])face(black,[s*.875,.88,z],[s*.875,.88,z+.093],[s*.682,h-.032,z+.093],[s*.682,h-.032,z]);
   face(paint,[s*.855,.82,.95],[s*.854,.825,1.035],[s*.659,h-.058,.257],[s*.665,h-.054,.19]);
   block(black,s*.899,.235,0,.029,.084,1.98);
   block(paint,s*.936,.908,.696,.21,.113,.154);
   for(const z of [-1.03,-.335])block(chrome,s*.88,.732,z,.046,.039,.174);
   if(type===2)block(black,s*.56,h+.064,-.68,.04,.055,1.77);
   for(const z of [-1.345,1.333]){
     const rim=(a,r,t)=>[s*t,.334+r*Math.cos(a),z+r*Math.sin(a)];
     for(let j=0;j<20;j++){
       const a=j*Math.PI/10,b=a+Math.PI/10;
       for(const [r,t,u,v,color] of [[.349,.865,.326,.925,black],[.326,.925,.218,.935,black],[.218,.935,.185,.939,chrome],[.185,.939,.064,.939,j%2?0x3b4143:chrome],[.064,.939,0,.944,0x848786]]){
         face(color,rim(a,r,t),rim(b,r,t),rim(b,u,v),rim(a,u,v));
       }
     }
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geo.computeVertexNormals();
 const m=new T.Mesh(geo,material);
 m.name='Novietots auto';m.receiveShadow=true;
 return m;
}
export function parked(scene){
 const mat=lacquer(0xffffff);mat.vertexColors=true;
 const items=[];
 for(const {used,seed,x,z,c,s} of parking){
   if(!used)continue;
   const obj=vehicle(seed,mat),dir=seed%2?1:-1;
   const y=H(x,z),dx=H(x+c,z+s)-H(x-c,z-s),dz=H(x-s,z+c)-H(x+s,z-c);
   obj.rotation.set(-dir*dz/2,-Math.atan2(s,c)+(dir<0?Math.PI:0),dir*dx/2,'YXZ');
   obj.position.set(x,y-.025,z);scene.add(obj);items.push(obj);
 }
 return (x,z)=>{
   for(const obj of items){
     const d=(obj.position.x-x)**2+(obj.position.z-z)**2;
     obj.visible=d<260**2;obj.castShadow=d<85**2;
   }
 };
}
