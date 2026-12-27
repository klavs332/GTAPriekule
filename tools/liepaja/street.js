// An illustrative film set in metres. +x follows the car, the shop faces +z.
// Nothing here is loaded by the playable map.
import * as T from 'three';
import {seeded,treeShapes} from '../../src/tree-shapes.js';
import {plantAtlas,tile,ROWS,U0,V0,DU,DV} from '../../src/plant-atlas.js';
import {leafAtlas} from '../../src/tree-pictures.js';
import {parkedCar} from '../../src/parked.js';
import {bystander} from '../../src/life-models.js';
import {fine} from '../../src/fine.js';
import pavers from '../../data/materials/concrete_pavers.jpg';

function picture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 paint(c.getContext('2d'));
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return map;
}

export function street(scene){
 const random=seeded(245),dark=0x293444,stone=0xbcb7aa,metal=0x677078;
 const blocks=new Map(),unit=new T.BoxGeometry(),plane=new T.PlaneGeometry();
 function box(x,y,z,w,h,d,color){
  if(!blocks.has(color))blocks.set(color,[]);
  blocks.get(color).push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
 }
 function label(x,y,z,w,h,words,ink,paper){
  const map=picture(1024,256,c=>{
   if(paper){c.fillStyle=paper;c.fillRect(0,0,1024,256)}
   c.fillStyle=ink;c.font='bold 174px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
   c.translate(512,132);c.scale(930/c.measureText(words).width,1);c.fillText(words,0,0);
  });
  const sign=new T.Mesh(plane,new T.MeshBasicMaterial({map,transparent:!paper,alphaTest:.25}));
  sign.position.set(x,y,z);sign.scale.set(w,h,1);scene.add(sign);
 }
 function lit(color){return new T.MeshBasicMaterial({color})}
 const warm=lit(0xffe6b5),white=lit(0xfffbef),red=lit(0xff3744);
 // Glazing with columns, light strips, shelves and the reflected skyline across the street.
 function glazing(seed,upper=false){
  const r=seeded(seed);
  return new T.MeshBasicMaterial({map:picture(512,512,c=>{
   const gradient=c.createLinearGradient(0,0,0,512);
   gradient.addColorStop(0,'#527692');gradient.addColorStop(.4,'#a09085');gradient.addColorStop(.67,'#273b50');gradient.addColorStop(1,'#0c182b');
   c.fillStyle=gradient;c.fillRect(0,0,512,512);
   for(let i=0;i<14;i++){
    const y=(upper?270:115)+r()*105;c.fillStyle='#19273ccc';c.fillRect(40*i,y,42,512);
    for(let j=0;j<5;j++){c.fillStyle=r()<.2?'#facd8133':'#0d162644';c.fillRect(40*i+6,y+10+j*35,18,24)}
   }
   for(let i=0;i<4;i++){
    c.fillStyle='#0a1a2a77';c.fillRect(i*128,0,8,512);
    c.fillStyle='#fff0cc';c.fillRect(i*128+17,95+r()*10,88,4);
    c.fillStyle='#fed49d99';c.fillRect(i*128+30,135,61,3);
    if(upper)continue;
    for(let j=0;j<14;j++){
     c.fillStyle=['#d1a26d77','#bb6c5a77','#192638bb','#ddd1b277'][Math.floor(r()*4)];
     c.fillRect(i*128+12+r()*89,270+r()*89,18,52);
    }
    c.fillStyle='#f0c18377';c.fillRect(i*128+7,410,110,4);
   }
  })});
 }
 const glass=[glazing(13),glazing(29),glazing(36)];
 const upper=[glazing(10,true),glazing(72,true),glazing(59,true)];
 function shop(){
  box(0,8,-33,64,15.8,28,0x817876);
  box(0,10.5,-18.7,64.5,11.3,1.3,stone);
  for(let i=-8;i<8;i++){
   const x=i*4+2;
   box(x,2.4,-18.97,3.98,4.35,.15,glass[(i+9)%3]);
   box(x-2,2.43,-18.65,.27,4.67,.68,0x878482);
   for(const y of [6.9,10.65,14.4]){
    box(x,y,-17.98,3.965,2.52,.23,upper[(i+8)%3]);
    box(x,y-1.42,-17.8,3.99,.28,.46,dark);
    box(x,y-1.91,-17.74,3.965,.74,.58,0xd7d3c7);
    for(let j=-2;j<2;j++)box(x+j,y,-17.8,.075,2.64,.2,metal);
   }
   box(x-2,10.43,-17.55,.29,11.5,.75,0xe4ddca);
   box(x,4.28,-17.59,3.97,.2,2.88,dark);
   box(x,4.15,-16.36,3.61,.045,.07,warm);
  }
  box(0,16.09,-17.71,64.8,.77,1.26,stone);
  box(0,16.54,-17.67,65,.14,1.4,dark);
  // Projecting centre above the main doors.
  box(0,10.35,-17,21,12.42,1.14,dark);
  for(let i=-5;i<=5;i++){
   box(i*1.89,10.45,-16.33,1.835,11.9,.2,upper[(i+6)%3]);
   box(i*1.89-.94,10.47,-16.14,.085,12.16,.22,metal);
  }
  for(const y of [6.48,8.43,10.38,12.33,14.28,16.23])box(0,y,-16.14,21,.11,.21,dark);
  box(0,12.4,-15.99,21.14,3.85,.45,0x222d3a);
  box(0,10.47,-15.71,21.14,.065,.09,red);
  label(0,12.43,-15.7,20.2,3.68,'K U R Z E M E','#ff534b');
  box(0,4.5,-15.93,23,.5,6.52,metal);
  box(0,4.57,-12.58,23,.29,.21,dark);
  box(0,4.32,-12.49,22.94,.075,.09,white);
  for(const side of [-1,1]){
   box(side*9.6,2.16,-13.5,.39,4.32,.39,stone);
   box(side*4,2.16,-16,7.99,4.29,.21,glass[1]);
   for(let i=0;i<=6;i++)box(side*i*1.3,2.2,-15.81,.092,4.4,.16,metal);
   box(side*4,3.4,-15.78,8,.13,.2,dark);
   box(side*4,1.3,-15.78,8,.064,.11,warm);
  }
  label(0,3.84,-15.75,6,.79,'I E E J A','#fff6da','#293647');
  const stores=['OPTIKA','GRĀMATAS','KAFEJNĪCA','APAVI','ROTAS','APTIEKA'];
  stores.forEach((s,i)=>{
   const x=[-28,-20,-13,13,20,28][i];
   label(x,3.53,-18.21,5.25,.84,s,'#fff5e3',['#952f3b','#233340','#14635c'][i%3]);
  });
  label(-23,12.04,-17.04,13,2.45,'KURZEME','#fffcf3','#b61026');
  label(23,12.04,-17.04,13,2.45,'L I E P Ā J A','#fffcf3','#284b64');
 }
 function houses(side){
  let x=40;
  for(let i=0;i<11;i++){
   const w=12+Math.floor(random()*4)*3,h=11+Math.floor(random()*3)*3.2;
   const mid=side*(x+w/2),z=-10-random()*2.2;
   const wall=[0xbba887,0x957366,0xd6c6b3,0x82948b,0xceb398][i%5];
   box(mid,h/2,z-9,w,h,18,wall);
   box(mid,h+1.25,z-9,w,2.5,16,0x454954);
   for(let j=0;j<6;j++)for(let y=5.9;y<h-1;y+=3.18){
    box(mid-side*w/2,y,z-1.6-2.85*j,.09,2.21,1.3,random()<.14?warm:dark);
   }
   box(mid+4,h+3,z-6,1,3,1,wall);
   for(const y of [4,h-.5,h])box(mid,y,z,w+.15,.23,.58,stone);
   for(let j=0;j<w/3;j++){
    const a=mid-w/2+1.5+j*3;
    box(a,2.1,z,2.47,3.36,.1,glass[j%3]);
    for(let y=5.9;y<h-1;y+=3.18){
     box(a,y,z,1.62,2.49,.18,stone);
     box(a,y,z+.12,1.38,2.21,.12,random()<.18?warm:dark);
     box(a,y,z+.2,.068,2.31,.1,stone);
     box(a,y+.46,z+.21,1.51,.07,.1,stone);
     box(a,y-1.18,z+.23,1.92,.17,.4,stone);
    }
   }
   x+=w+.1;
  }
 }
 shop();houses(-1);houses(1);
 const paving=fine(pavers,{colour:true});paving.repeat.set(90,6);
 const pavement=new T.Mesh(new T.PlaneGeometry(384,25).rotateX(-Math.PI/2),new T.MeshLambertMaterial({map:paving,color:0x9ca5b5}));
 pavement.position.set(0,.14,-18.5);pavement.receiveShadow=true;scene.add(pavement);
 const square=pavement.clone();square.position.z=18.5;scene.add(square);
 for(let i=-5;i<=8;i++){
  const x=i*21,top=11+random()*11;
  box(x,top/2,36,21,top,12,i%2?stone:0x9a705b);
  for(let j=-3;j<=3;j++)for(let y=2;y<top-1;y+=3.4){
   box(x+j*2.7,y,29.9,1.6,2.2,.3,random()<.22?warm:dark);
  }
  box(x,top,36,21.2,.62,12.5,dark);
 }
 for(const x of [-36,36,148]){
  box(x,6,-60,40,12,16,0xa68777);
  for(let i=-5;i<=5;i++)for(let y=2;y<12;y+=3.4)box(x+i*3,y,-51.8,1.7,2.3,.4,dark);
 }
 box(194,9,0,10,18,64,0xa68a77);
 for(let j=-9;j<=9;j++)for(let y=2;y<17;y+=3.6)box(188.8,y,j*3,.5,2.5,1.8,dark);
 // Planted borders along the edge of the square.
 const roses=new T.MeshBasicMaterial({map:plantAtlas(),side:T.DoubleSide,alphaTest:.38});
 const beds=[];
 for(let x=-66;x<=66;x+=12){
  box(x,.34,9,8,.4,1.7,0x74757a);
  box(x,.54,9,7.77,.11,1.53,0x273b23);
  for(let j=0;j<128;j++){
   const h=.29+random()*.25;
   beds.push(new T.Matrix4().makeRotationY(random()*Math.PI).scale(new T.Vector3(.58,h,1))
    .setPosition(x-3.78+random()*7.56,.54+h/2,8.29+random()*1.42));
  }
 }
 for(const [i,id] of [tile.begonija,tile.peonija].entries()){
  const geometry=plane.clone(),uv=geometry.attributes.uv;
  for(let k=0;k<uv.count;k++)uv.setXY(k,U0+(id%8)/8+DU*uv.getX(k),V0-Math.floor(id/8)/ROWS+DV*uv.getY(k));
  const plants=new T.InstancedMesh(geometry,roses,beds.length/2);
  for(let k=0;k<plants.count;k++)plants.setMatrixAt(k,beds[2*k+i]);
  scene.add(plants);
 }
 for(const side of [-1,1]){
  box(0,.04,side*6.05,380,.21,.21,stone);
  for(let i=-130;i<175;i+=27){
   const x=i-2;
   if(side>0&&x>-62&&x<50)continue;
   box(x,4.1,side*6.45,.12,8.2,.12,dark);
   box(x,7.95,side*5.49,.11,.11,2.05,dark);
   box(x,7.83,side*4.32,.31,.16,1.17,metal);
   box(x,7.71,side*4.32,.29,.09,1.12,white);
  }
  for(const z of [1.32,2.32]){
   box(0,.006,z*side,370,.01,.115,dark);
   box(0,.014,z*side,370,.009,.057,0xb7bdcb);
  }
  box(0,5.9,side*1.82,380,.027,.027,dark);
 }
 for(const x of [-36,36])for(let i=-5;i<=5;i++)box(x,.013,i,3.9,.01,.49,0xccccbf);
 for(let x=-132;x<165;x+=27){
  box(x,6,7.77,.026,.026,28.5,dark);
  box(x,3,22,.12,6.2,.12,dark);
 }
 for(let x=-135;x<170;x+=6)if(Math.abs(Math.abs(x)-36)>3)box(x,.013,0,2.9,.015,.11,0xd0cec1);
 for(const x of [-39,33]){
  box(x,1.57,-6.49,.075,3.14,.075,metal);
  label(x,2.89,-6.4,2.64,.59,'Lielā iela','#ffffff','#133a65');
 }
 for(const x of [-87,-79,-58,54,62,87,105]){
  const other=parkedCar(Math.abs(x)*4);
  other.position.set(x,.02,-4.67);other.rotation.y=Math.PI/2;scene.add(other);
 }
 for(const [x,z] of [[-13,-11],[-12,-11.2],[3,-13.5],[21,-8.7],[22,-8.8],[-43,-7.7],[48,-7.7]]){
  const person=bystander({kind:'coat',seed:Math.round(random()*1000),tall:.94+random()*.1});
  person.mesh.position.set(x,.14,z);person.mesh.rotation.y=x%2?1.32:-1.25;
  person.pose(x,.28,0);scene.add(person.mesh);
 }
 // Separate instanced batches for each surface.
 for(const [color,matrices] of blocks){
  const material=color.isMaterial?color:new T.MeshLambertMaterial({color});
  const group=new T.InstancedMesh(unit,material,matrices.length);
  matrices.forEach((m,i)=>group.setMatrixAt(i,m));
  group.receiveShadow=true;scene.add(group);
 }
 const leaves=new T.ShaderMaterial({
  uniforms:{atlas:{value:leafAtlas()}},side:T.DoubleSide,
  vertexShader:`attribute vec4 look,glow;varying vec4 tint;varying vec2 at;
   void main(){
    at=uv;tint=look.x>1.5?vec4(look.yzw*.43,1.):vec4(vec3(.14,.22,.063)*(.42+look.y)*(.63+glow.w),0.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform sampler2D atlas;varying vec2 at;varying vec4 tint;
   void main(){
    vec4 leaf=texture2D(atlas,at);
    if(tint.w<.5&&leaf.a<.32)discard;
    gl_FragColor=linearToOutputTexel(vec4(tint.rgb*mix(.32+leaf.r*1.5,1.,tint.w),1.));
   }`
 });
 function treeAt(x,z,h){
  const tree=new T.Mesh(treeShapes(12)[1],leaves);
  tree.position.set(x,.14,z);tree.scale.setScalar(h+random()*1.7);tree.rotation.y=x;scene.add(tree);
 }
 for(const x of [-92,-72,-54,-43,-29,-17,16,29,44,69,76,96,125])treeAt(x,-8.5,5.9);
 for(let x=-90;x<165;x+=10)treeAt(x,23+random()*2,9);
 for(const x of [-46,-34,29,36,44])treeAt(x,-32,12);
}
