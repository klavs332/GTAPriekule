// An illustrative film set in metres. +x follows the car, the shop faces +z.
// Nothing here is loaded by the playable map.
import * as T from 'three';
import {seeded,treeShapes} from '../../src/tree-shapes.js';
import {plantAtlas,tile,ROWS,U0,V0,DU,DV} from '../../src/plant-atlas.js';
import {leafAtlas} from '../../src/tree-pictures.js';
import {parkedCar} from '../../src/parked.js';
import {bystander} from '../../src/life-models.js';
import {fine} from '../../src/fine.js';
import {kurzeme,square,rails,roadAt,roadAngle} from './map.js';
import lawn from '../../data/materials/lawn.jpg';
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
 function box(x,y,z,w,h,d,color,angle=0){
  if(!blocks.has(color))blocks.set(color,[]);
  blocks.get(color).push(new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(w,h,d)).setPosition(x,y,z));
 }
 function label(x,y,z,w,h,words,ink,paper){
  const map=picture(1024,256,c=>{
   if(paper){c.fillStyle=paper;c.fillRect(0,0,1024,256)}
   c.fillStyle=ink;c.font='bold 174px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
   c.translate(512,132);c.scale(930/c.measureText(words).width,1);c.fillText(words,0,0);
  });
  const sign=new T.Mesh(plane,new T.MeshBasicMaterial({map,transparent:!paper,alphaTest:.25}));
  sign.position.set(x,y,z);sign.scale.set(w,h,1);scene.add(sign);return sign;
 }
 function lit(color){return new T.MeshBasicMaterial({color})}
 const warm=lit(0xffe6b5),white=lit(0xfffbef);
 // Glazing with columns, light strips, shelves and the reflected skyline across the street.
 function glazing(seed){
  const r=seeded(seed);
  return new T.MeshBasicMaterial({map:picture(512,512,c=>{
   const gradient=c.createLinearGradient(0,0,0,512);
   gradient.addColorStop(0,'#1d3143');gradient.addColorStop(.3,'#a79378');gradient.addColorStop(.8,'#55585c');gradient.addColorStop(1,'#222934');
   c.fillStyle=gradient;c.fillRect(0,0,512,512);
   // A lit retail interior seen through the lower panes.
   for(let i=0;i<5;i++){
    c.fillStyle='#ffedc8';c.fillRect(0,100+i*18,512,4);
    c.fillStyle='#22252b';c.fillRect(103*i,0,9,512);
   }
   for(let i=0;i<3;i++){
    c.fillStyle='#292c37';c.fillRect(171*i+4,200,163,203);
    for(let j=0;j<4;j++){
     for(let k=0;k<12;k++){
      c.fillStyle=['#a49e85','#824637','#304057','#d4c7a8','#774039','#e5b467'][Math.floor(r()*6)];
      const h=12+r()*24;
      c.fillRect(171*i+8+13*k,242+j*47-h,10,h);
     }
     c.fillStyle='#d2c19a';c.fillRect(171*i+4,242+j*47,163,6);
    }
   }
   c.fillStyle='#19334dcc';c.fillRect(0,0,512,83);
   c.fillStyle='#152a4266';c.fillRect(0,83,512,429);
   for(let i=0;i<4;i++){
    c.fillStyle='#bdcad311';c.fillRect(i*128,0,57,512);
   }
  })});
 }
 const glass=[glazing(13),glazing(29),glazing(36)];
 // Extrude the mapped outline. The material and shop-window layout are estimates.
 function solid(points,y,h,material){
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
  const geo=new T.ExtrudeGeometry(shape,{bevelEnabled:false,depth:h}).rotateX(-Math.PI/2);
  const mesh=new T.Mesh(geo,material);mesh.position.y=y;mesh.receiveShadow=mesh.castShadow=true;
  scene.add(mesh);return mesh;
 }
 function shop(){
  const shell=new T.MeshLambertMaterial({color:0xbdb9b2});
  solid(kurzeme,.12,13.88,shell);
  const trim=0x343b40,aluminium=0xb3b4b1;
  // Each panel reflects the actual square and tree line, captured once before filming.
  const mirror=new T.WebGLCubeRenderTarget(512,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter});
  const eye=new T.CubeCamera(.15,270,mirror);
  eye.position.set(-11,6,1.15);
  scene.add(eye);
  const panes=new T.Group();scene.add(panes);
  const reflect=new T.MeshBasicMaterial({envMap:mirror.texture,combine:T.MixOperation,reflectivity:.43,color:0x203545});
  const shopfront=reflect.clone();shopfront.transparent=true;shopfront.opacity=.49;
  function pane(x,y,z,w,h,side=false){
   const face=new T.Mesh(plane,y<4?shopfront:reflect);face.position.set(x,y,z);face.scale.set(w,h,1);
   if(side)face.rotation.y=-Math.PI/2;
   panes.add(face);
  }
  for(const [x0,z,width,count] of [[-23.3,0,46.6,16],[23.4,-1.4,11.9,4]]){
   const bay=width/count,middle=x0+width/2;
   for(let i=0;i<count;i++){
    const x=x0+(i+.5)*bay;
    box(x,2.24,z+.08,bay-.065,3.96,.14,glass[i%3]);
    pane(x,2.24,z+.155,bay-.065,3.96);
    box(x-bay/2,2.34,z+.23,.115,4.24,.27,trim);
    box(x,2.3,z+.17,.045,4,.09,trim);
    for(const y of [6.24,10.36]){
     pane(x,y,z+.23,bay-.068,2.88);
     box(x-bay/2,y,z+.29,.11,3.1,.2,trim);
     box(x,y,z+.28,.048,3,.14,metal);
     box(x,y+.76,z+.29,bay,.05,.17,metal);
    }
    for(const y of [4.42,8.31,12.82]){
     box(x,y,z+.27,bay-.03,y===4.42?.6:y===8.31?1.18:1.88,.44,aluminium);
     box(x,y-.27,z+.51,bay-.025,.024,.03,metal);
    }
   }
   for(const y of [.24,3.35,4.07,7.75,11.83,13.91])box(middle,y,z+.26,width,.14,.62,trim);
  }
  // Side wall facing Rožu laukums.
  for(let i=0;i<12;i++){
   const x=i<4?-23.3:i<8?-26.8:-25.55,z=-1.52-3.04*i;
   box(x-.13,2.24,z,.28,4,3.02,glass[(i+1)%3]);
   for(const y of [6.24,10.36])pane(x-.24,y,z,3,2.85,true);
   box(x-.34,7.8,z-1.5,.34,12,.09,metal);
   for(const y of [4.3,8.3,12.87])box(x-.22,y,z,.58,y===12.87?1.84:.98,3.02,aluminium);
  }
  // Red letters above a strip of shadow at the roofline.
  label(-10.7,12.84,.58,16.4,2.42,'KURZEME','#ce1825');
  const endSign=label(-27.21,12.85,-19,12,2.12,'KURZEME','#ce1825');
  endSign.rotation.y=-Math.PI/2;
  for(const x of [-21.55,-18.95,-16.35]){
   box(x,1.85,.30,2.54,3.36,.18,0x243239);
   for(const k of [-1,1]){
    box(x+k*.62,1.78,.41,1.13,3,.065,glass[2]);
    box(x+k*.62,1.38,.47,1.1,.065,.065,white);
   }
  }
  box(-18.85,3.72,1.41,9.25,.25,2.94,trim);
  box(-18.85,3.58,2.83,9,.055,.05,warm);
  for(const x of [-23,-14.7])box(x,1.85,2.6,.15,3.62,.15,metal);
  label(-18.8,3.73,2.95,3.65,.43,'KURZEME','#ffffff','#b52028');
  for(const [x,z,name,ink,paper] of [[-11,0,'NARVESEN','#ffffff','#0c4e7e'],[-5,0,'EUROAPTIEKA','#ffffff','#238360'],[6,0,'MAXIMA X','#ffffff','#154177'],[18,0,'ecco','#ffffff','#121315'],[29,-1.4,'POLARIS','#ffffff','#36383a']]){
   label(x,3.78,z+.47,4.1,.76,name,ink,paper);
  }
  for(const x of [-5,3,12,27]){
   box(x,14.4,-13,4,1.32,3,metal);
   for(let i=0;i<7;i++)box(x,14.1+i*.12,-11.48,3.8,.05,.05,dark);
  }
  return renderer=>{
   panes.visible=false;eye.update(renderer,scene);panes.visible=true;
  };
 }
 function houses(){
  let x=90;
  for(let i=0;i<11;i++){
   const w=12+Math.floor(random()*4)*3,h=11+Math.floor(random()*3)*3.2;
   const mid=x+w/2,z=6+Math.max(0,mid-113)*.42-random()*2.2;
   const wall=[0xbba887,0x957366,0xd6c6b3,0x82948b,0xceb398][i%5];
   box(mid,h/2,z-9,w,h,18,wall);
   box(mid,h+1.25,z-9,w,2.5,16,0x454954);
   for(let j=0;j<6;j++)for(let y=5.9;y<h-1;y+=3.18){
    box(mid-w/2,y,z-1.6-2.85*j,.09,2.21,1.3,random()<.14?warm:dark);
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
 const capture=shop();
 // Approximate blocks beyond the bend.
 houses();
 const paving=fine(pavers,{colour:true});paving.repeat.set(78,55);
 const pavement=new T.Mesh(new T.PlaneGeometry(460,330).rotateX(-Math.PI/2),new T.MeshLambertMaterial({map:paving,color:0xc2bdb2}));
 pavement.position.y=-.015;pavement.receiveShadow=true;scene.add(pavement);
 const turf=fine(lawn,{colour:true});turf.repeat.set(.072,.072);
 solid(square,.016,.051,new T.MeshLambertMaterial({map:turf,color:0x90ba68}));
 solid([[-46,30],[24,24.5],[36,26],[59,40],[43,73],[-59,142]],.016,.055,new T.MeshLambertMaterial({map:turf,color:0x81a950}));
 // The path around the roses is a 20 m loop across, centred on the OSM footway.
 const cx=-76.65,cz=-23.15;
 function disc(r,y,h,material){
  const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,72),new T.MeshLambertMaterial({color:material}));
  mesh.position.set(cx,y,cz);mesh.receiveShadow=true;scene.add(mesh);
 }
 disc(12.1,.08,.04,0xcac1ae);disc(8.35,.24,.34,0xd7d1bd);disc(8.04,.4,.06,0x38421e);
 function line(a,b,y,w,h,mat){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  box((a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.hypot(dx,dz)+.015,h,w,mat,-Math.atan2(dz,dx));
 }
 for(const [a,b] of [[[-75.6,-13.2],[-74.5,1.5]],[[-67.9,-18.4],[-42.3,-.5]],[[-85.4,-28.4],[-115,-50]],[[-70.8,-31.3],[-47.5,-76.3]],[[-38,-1],[-38,-90]]])line(a,b,.085,3.45,.03,0xbcb5a9);
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8,x=cx+12.6*Math.cos(a),z=cz+12.6*Math.sin(a);
  if(i%4===0)continue;
  for(let j=0;j<4;j++)box(x,.5+j*.11,z,2.48,.08,.48-j*.11,0x724b34,Math.PI/2-a);
  box(x,.24,z,1.79,.39,.33,metal,Math.PI/2-a);
 }
 const roses=new T.MeshBasicMaterial({map:plantAtlas(),side:T.DoubleSide,alphaTest:.38});
 const beds=[];
 for(let j=0;j<1900;j++){
  const h=.33+random()*.29,r=7.94*Math.sqrt(random()),a=2*Math.PI*random();
  beds.push(new T.Matrix4().makeRotationY(random()*Math.PI).scale(new T.Vector3(.68,h,1))
   .setPosition(cx+r*Math.cos(a),.40+h/2,cz+r*Math.sin(a)));
 }
 for(const [i,id] of [tile.begonija,tile.peonija].entries()){
  const geometry=plane.clone(),uv=geometry.attributes.uv;
  for(let k=0;k<uv.count;k++)uv.setXY(k,U0+(id%8)/8+DU*uv.getX(k),V0-Math.floor(id/8)/ROWS+DV*uv.getY(k));
  const plants=new T.InstancedMesh(geometry,roses,beds.length/2);
  for(let k=0;k<plants.count;k++)plants.setMatrixAt(k,beds[2*k+i]);
  scene.add(plants);
 }
 // Separate right-of-way, metre gauge. The two track centres follow the mapped bend.
 for(const path of rails){
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i];
   line(a,b,.012,2.52,.045,0x646566);
   line(a,b,5.9,.029,.029,dark);
   for(const side of [-.5,.5]){
    const p=[a[0],a[1]+side],q=[b[0],b[1]+side];
    line(p,q,.038,.12,.02,0x232527);line(p,q,.051,.056,.012,0xb7bdcb);
   }
  }
 }
 for(const x of [-139,-114,-90,-44,36,64,96,129]){
  const z=roadAt(x)+13.8;
  box(x,4.2,z,.17,8.4,.17,dark);
  box(x,6.03,z-3.8,.07,.07,7.6,metal);
  box(x,8.2,z-3.5,.12,.1,7,metal);
  box(x,8.16,z-7,.44,.17,1.3,metal);
  box(x,8.05,z-7,.42,.065,1.22,white);
 }
 // Lane markings, kerbs, zebra crossings and the paved strip around the rails.
 for(let x=-138;x<172;x+=2){
  const next=roadAt(x+2),z=roadAt(x);
  for(const s of [-1,1])line([x,z+s*4.68],[x+2,next+s*4.68],.06,.17,.13,stone);
  if(x%6===0&&Math.abs(x+30)>3&&Math.abs(x-61)>3)line([x,z],[x+2,next],.025,.105,.009,0xd3d2c8);
 }
 for(const x of [-29,61]){
  const a=roadAngle(x),z=roadAt(x);
  for(let i=-4;i<=4;i++)box(x-Math.sin(a)*i,.035,z+Math.cos(a)*i,3.8,.012,.51,0xd4d3c7,-a);
  box(x-3,1.69,z-5.3,.085,3.4,.085,metal);
  label(x-3,3.11,z-5.2,2.35,.49,'Lielā iela','#ffffff','#133a65');
 }
 // LMT clock on the edge of the square.
 box(-51.8,2.17,-2.7,.24,4.34,.24,dark);
 const clock=picture(256,256,c=>{
  c.fillStyle='#242727';c.fillRect(0,0,256,256);c.translate(128,128);
  c.fillStyle='#f9f9e8';c.beginPath();c.arc(0,0,119,0,Math.PI*2);c.fill();
  c.fillStyle='#181818';for(let i=0;i<12;i++){c.fillRect(-3,-111,6,16);c.rotate(Math.PI/6)}
  c.rotate(2.1);c.fillRect(-3,-91,6,95);c.rotate(2.3);c.fillRect(-5,-66,10,69);
 });
 const dial=new T.Mesh(new T.BoxGeometry(1.37,1.37,1.37),new T.MeshBasicMaterial({map:clock}));
 dial.position.set(-51.8,4.41,-2.7);scene.add(dial);
 label(-51.8,3.34,-2.49,.96,.58,'LMT','#ffffff','#b51a28');
 // The columned university beyond the park in the square photograph.
 box(-111.4,8,81,75,16,16,0xbaae96);
 box(-111.4,16,80.8,76,.6,17.6,stone);
 for(let x=-144;x<=-78;x+=3.6){
  for(const y of [2.4,6.4,10.4,14])box(x,y,72.93,1.64,2.6,.38,dark);
  if(x>-137&&x<-85)box(x+1.78,8.44,72,.72,14.4,1.5,stone);
 }
 for(let x=-150;x<65;x+=18){
  const z=x<-37?-67:-56;
  box(x,7,z,18,14,15,stone);
  box(x,14,z,18.3,.52,15.4,dark);
  for(let j=-2;j<=2;j++)for(const y of [2.5,6.8,11])box(x+j*3.1,y,z+7.61,1.46,2.25,.25,dark);
 }
 // Distant skyline behind the bend.
 for(let i=0;i<14;i++){
  const x=59+i*14,z=i<10?-21+2*i:12+(i-10)*24;
  const h=12+i%4*2;
  box(x,h/2,z,14,h,16,i%2?0xa39482:0xb8ab96);
  box(x,h+.5,z,14,1,16,dark);
  for(let j=0;j<4;j++)for(let y=3;y<h-1;y+=3){
   box(x+3.1*j-4.65,y,z+8,1.44,2,.19,dark);
   box(x-7,y,z+3.1*j-4.65,.19,2,1.44,dark);
  }
 }
 for(const x of [49,54,60,67,92,99,105]){
  const other=parkedCar(x*4);
  other.position.set(x,.04,x<75?1:10);other.rotation.y=x<75?.18:-1.6;scene.add(other);
 }
 for(const [x,z] of [[-71,-9],[-52,-4],[-33,1],[-28,2],[-20,3.45],[-19.1,3.5],[-10,1.88],[15,2],[16,2.4],[32,.8],[50,5]]){
  const person=bystander({kind:'coat',seed:Math.round(random()*1000),tall:.94+random()*.1});
  person.mesh.position.set(x,.025,z);person.mesh.rotation.y=x%2?1.32:-1.25;
  person.pose(x,.28,0);scene.add(person.mesh);
 }
 // Separate instanced batches for each surface.
 for(const [color,matrices] of blocks){
  const material=color.isMaterial?color:new T.MeshLambertMaterial({color});
  const group=new T.InstancedMesh(unit,material,matrices.length);
  matrices.forEach((m,i)=>group.setMatrixAt(i,m));
  group.castShadow=group.receiveShadow=true;scene.add(group);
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
 for(let i=0;i<14;i++){
  const a=i*Math.PI/7;
  treeAt(cx+14*Math.cos(a),cz+14*Math.sin(a),3.7);
 }
 for(let i=0;i<21;i++)treeAt(-65+random()*108,29+random()*29,8+random()*6);
 for(let x=-126;x<70;x+=12)treeAt(x,-42+random()*3,9);
 for(let x=70;x<200;x+=13)treeAt(x,roadAt(x)+19+random()*5,10);
 for(const x of [46,67,84,110])treeAt(x,roadAt(x)-8,6);
 return capture;
}
