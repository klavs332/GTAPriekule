import * as T from 'three';
import {registerFences} from './town.js';
import {kit,instances} from './instances.js';
import {claim} from './clear.js';

// Māte Dzimtene. Approximate stone sections from the Priekule memorial photos
// at https://militaryheritagetourism.info/en/military/sites/view/167
function mother(){
 const k=kit(),stone=0xb3a99b,light=0xc5bbab,dark=0x938a80;
 // Horizontal octagonal sections [height, half width, half depth, x, z].
 function carve(color,...levels){
  const vertices=[],ring=([y,w,d,x=0,z=0])=>[[-.6,1],[.6,1],[1,.48],[1,-.55],[.55,-1],[-.55,-1],[-1,-.55],[-1,.48]].map(([u,v])=>[x+u*w,y,z+v*d]);
  let last;
  for(const level of levels){
   const next=ring(level);
   if(last)for(let i=0;i<8;i++){
    const j=(i+1)%8;
    vertices.push(...last[i],...last[j],...next[j],...last[i],...next[j],...next[i]);
   }
   last=next;
  }
  for(let i=1;i<7;i++)vertices.push(...last[0],...last[i],...last[i+1]);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.computeVertexNormals();
  k.add(g,color,undefined,undefined,.73);
 }
 k.box(10,.76,7,0x787675,[0,-.17,0]).box(8.7,.24,5.8,0xaba8a1,[0,.33,0])
  .box(6.6,.42,4.6,0x777470,[0,.66,0]);
 carve(stone,[.87,2.7,1.98],[2,2.6,1.9],[6.3,1.94,1.38],[8.9,2,1.2],[9.65,1.55,1],[10,.9,.8]);
 // Mantle, long folds and sleeves drawn together at the chest.
 for(const s of [-1,1]){
  carve(light,[.87,.56,.52,s*2.15,1],[3,.49,.5,s*1.98,.96],[7,.34,.4,s*1.63,.8],[9.4,.22,.28,s*1.38,.57]);
  carve(stone,[.88,.46,.32,s*.76,1.75],[4,.34,.31,s*.6,1.51],[7.6,.18,.22,s*.45,1.23]);
  carve(stone,[6.1,.24,.34,s*1.85,.82],[6.58,.66,.72,s*1.85,.96],[8.7,.59,.65,s*1.87,.45],[9.45,.38,.4,s*1.55,.29]);
  carve(light,[6.4,.42,.42,s*1.83,1.17],[7,.74,.51,s*1.51,1.33],[8.35,.4,.36,s*.66,1.43]);
  carve(stone,[8,.32,.28,s*.62,1.45],[8.6,.29,.26,s*.36,1.49],[8.97,.14,.12,s*.2,1.46]);
 }
 // Headscarf behind the bowed face.
 carve(stone,[9.2,1.48,1.04],[10.35,1.17,1.1],[11.52,1,1.06,0,.2],[11.94,.62,.74,0,.27],[12,.33,.46,0,.3]);
 carve(dark,[9.35,.52,.45,0,.83],[10.7,.93,.58,0,.86],[11.52,.79,.53,0,.73]);
 carve(light,[9.62,.31,.39,0,1.1],[10.14,.65,.56,0,1.08],[10.78,.74,.57,0,1],[11.36,.62,.52,0,.87]);
 for(const s of [-1,1]){
  carve(light,[9.08,.17,.22,s*1.24,.94],[10.45,.22,.4,s*.92,1],[11.49,.21,.4,s*.71,.92],[11.9,.26,.28,s*.33,.72]);
  k.box(.48,.085,.1,dark,[s*.36,10.5,1.61],[0,s*.16,s*.12]);
  k.box(.58,.14,.19,light,[s*.35,10.68,1.58],[0,s*.17,s*.13]);
 }
 carve(stone,[10.16,.16,.13,0,1.68],[10.29,.17,.18,0,1.71],[10.77,.08,.08,0,1.6]);
 k.box(.42,.055,.07,dark,[0,9.99,1.62]);
 return k.done();
}

export function braluKapi(scene){
 const yaw=.45,c=Math.cos(yaw),s=Math.sin(yaw);
 const at=(u,v)=>[645.1+c*u+s*v,914.7-s*u+c*v];
 const statue=instances(scene,{name:'Māte Dzimtene',near:mother(),reach:350,shadow:110});
 const plaque=instances(scene,{name:'Piemiņas plāksnes',near:kit()
  .box(2.48,.55,1.6,0x88847e,[0,.025,0]).box(2.35,.18,1.43,0x554340,[0,.39,0],[.15,0,0]).done(),reach:145,shadow:55});
 function place(model,u,v,w,d){
  const [x,z]=at(u,v);
  model.put({x,z,yaw});
  claim(...at(u-w+d,v),d,...at(u+w-d,v));
  registerFences([[at(u-w,v-d),at(u+w,v-d),at(u+w,v+d),at(u-w,v+d),at(u-w,v-d)]]);
 }
 place(statue,0,0,5,3.5);
 for(const side of [-1,1])for(let i=0;i<9;i++)place(plaque,side*(7+i*2.75),5,1.24,.8);
 return (x,z)=>{statue.update(x,z);plaque.update(x,z)};
}
