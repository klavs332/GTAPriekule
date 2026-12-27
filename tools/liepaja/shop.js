import * as T from 'three';
import {kurzeme} from './map.js';
import {roofSign} from './sign.js';

// Local x goes along a wall, depth is positive towards the pavement.
export function shop(scene,{box,label,solid,picture,glass}){
 const panes=new T.Group(),plane=new T.PlaneGeometry();
 scene.add(panes);
 const mirror=new T.WebGLCubeRenderTarget(512,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const eye=new T.CubeCamera(.15,270,mirror);
 eye.position.set(-29,6,6);
 scene.add(eye);
 const reflect=new T.MeshBasicMaterial({envMap:mirror.texture,combine:T.MixOperation,reflectivity:.43,color:0x203545});
 const shopfront=reflect.clone();shopfront.transparent=true;shopfront.opacity=.38;
 function wall(x0,z0,angle=0){
  const c=Math.cos(angle),s=Math.sin(angle);
  const point=(x,y,d)=>[x0+c*x+s*d,y,z0-s*x+c*d];
  function block(x,y,d,w,h,t,color){
   box(...point(x,y,d),w,h,t,color,angle);
  }
  function panel(x,y,d,w,h,material){
   const face=new T.Mesh(plane,material);
   face.position.set(...point(x,y,d));face.scale.set(w,h,1);face.rotation.y=angle;
   (material.envMap?panes:scene).add(face);
   return face;
  }
  function sign(x,y,d,w,h,words,ink,paper){
   const face=label(...point(x,y,d),w,h,words,ink,paper);
   face.rotation.y=angle;
  }
  return {block,panel,sign};
 }
 const frame=0x292d30,edge=0x726f67,trim=0xbebebb,black=0x191d21;
 const warm=new T.MeshBasicMaterial({color:0xffe6ba});
 // Grey cladding with fine joints and diagonal veins, as on the square.
 const stone=new T.MeshLambertMaterial({map:picture(1024,512,c=>{
  c.fillStyle='#908d83';c.fillRect(0,0,1024,512);
  for(let i=0;i<320;i++){
   c.strokeStyle=i%2?'#ffffff0a':'#2e29260a';c.lineWidth=1+i%4;
   c.beginPath();c.moveTo(i*43%1147-91,0);c.lineTo(i*43%1147-40+i%37,200);
   c.lineTo(i*43%1147+150-i%96,512);c.stroke();
  }
  c.fillStyle='#38373666';
  for(let i=0;i<8;i++)c.fillRect(128*i,0,1.3,512);
  for(let i=0;i<4;i++)c.fillRect(0,128*i,1024,1.4);
 })});
 solid(kurzeme,.07,13.93,new T.MeshLambertMaterial({color:0x85827b}));
 const smoky=reflect.clone();smoky.color.set(0x191d21);smoky.reflectivity=.16;
 const sky=reflect.clone();sky.color.set(0x616664);sky.reflectivity=.34;
 function curtain({block,panel},width,n){
  panel(width/2,8.48,.29,width,10.43,smoky);
  for(let i=0;i<=n;i++)block(width*i/n,8.48,.32,.052,10.42,.09,frame);
  for(let i=0;i<=7;i++)block(width/2,3.32+i*1.47,.33,width,.055,.08,frame);
  block(width/2,13.77,.25,width,.46,.45,edge);
 }
 function elevation(wall,width,n,ads=false){
  const {block,panel,sign}=wall,bay=width/n;
  for(let i=0;i<n;i++){
   const x=(i+.5)*bay,w=bay*.825;
   for(const y of [5.88,8.96,12.04]){
    panel(x,y,.115,bay,3.08,stone);
    if(ads&&i===0){
     const names=y>11?['SPORTLAND','JAHONTS']:y>8?['ecco','ZEROSPORT']:['EUROAPTIEKA','GIVEN'];
     block(x,y,.19,w,1.78,.14,frame);
     for(const j of [0,1])sign(x,y+.4-.8*j,.27,w*.78,.64,names[j],'#ffffff');
    }else{
     block(x,y,.155,w+.09,1.83,.08,frame);
     panel(x,y,.203,w,1.72,sky);
     for(let j=1;j<=3;j++)block(x+w*(j/4-.5),y,.242,.077,1.78,.086,frame);
     block(x,y-.47,.243,w,.072,.089,frame);
     block(x,y-.93,.248,w+.14,.079,.26,edge);
    }
   }
   panel(x,3.78,.117,bay,1.12,stone);
   panel(x,13.78,.117,bay,.44,stone);
  }
  for(const y of [4.91,8,11.06,13.94])block(width/2,y,.154,width,.063,.17,edge);
 }
 // Deep shop windows with display plinths, lighting and poster panels.
 const displays=[0x302a27,0x35312d,0x2a292c,0x27323a].map((color,i)=>
  new T.MeshBasicMaterial({map:picture(256,512,c=>{
   c.fillStyle='#'+color.toString(16);c.fillRect(0,0,256,512);
   for(let j=0;j<6;j++){
    c.fillStyle=j%2?'#383736':'#232427';c.fillRect(j*45,145,12,310);
    c.fillStyle='#dfc894';c.fillRect(12+j*42,126+j%2*13,18,3);
   }
   if(i===1||i===2){
    c.fillStyle=i===1?'#ac6436':'#546671';c.fillRect(32,162,183,181);
    c.fillStyle='#e7d4be';c.fillRect(54,180,132,7);c.fillRect(80,195,82,2);
    c.beginPath();c.arc(128,275,48,0,2*Math.PI);c.fill();
   }else{
    for(let j=0;j<3;j++){
     c.fillStyle=['#a39281','#83685a','#ada593'][j];
     c.fillRect(12+j*88,337-j*32,71,81+j*32);
     c.fillStyle='#dec3a2';c.fillRect(35+j*88,292-j*32,30,39);
    }
   }
   c.fillStyle='#171d21';c.fillRect(0,420,256,92);
  })})
 );
 // Recessed doors, window displays and the continuous silver canopy.
 function arcade({block,panel},width,n,doors){
  const bay=width/n;
  block(width/2,.21,.24,width,.38,.48,frame);
  for(let i=0;i<n;i++){
   const x=bay*(i+.5),door=doors.includes(i),d=door ? .18 : .48;
   const inside=door?black:i%5===1?glass[i%glass.length]:displays[(i*3+n)%4];
   block(x,1.8,d-.089,bay,2.95,.16,inside);
   panel(x,1.8,d,bay,2.96,shopfront);
   block(x-bay/2,1.73,d+.05,.084,3.23,.12,black);
   block(x,2.65,d+.045,bay,.068,.084,black);
   if(door){
    block(x,1.4,d+.048,.09,2.55,.09,black);
    for(const k of [-1,1])block(x+.14*k,1.29,d+.136,.04,.67,.06,trim);
    block(x,2.48,d+.11,bay,.16,.17,frame);
   }else block(x,.46,d+.03,bay,.12,.08,frame);
  }
  block(width/2,3.28,1.07,width,.19,2.14,frame);
  block(width/2,3.31,2.14,width,.19,.09,trim);
  for(let i=0;i<n;i++){
   block((i+.5)*bay,3.173,1.56,bay*.7,.04,.12,warm);
   block(i*bay,3.159,1.06,.052,.054,2.1,black);
  }
 }
 const side=-Math.PI/2;
 const front=wall(-23.3,-12.3,side),turn=wall(-23.3,0);
 curtain(front,12.3,8);curtain(turn,3.2,2);
 arcade(front,14.46,8,[2,3,4]);arcade(turn,3.2,2,[]);
 // Continue the canopy around the setback beside the main doors.
 box(-25.05,3.28,-10.96,3.56,.19,2.57,frame);
 box(-25.05,3.31,-9.69,3.56,.19,.09,trim);
 const west=wall(-26.8,-25.9,side),far=wall(-25.5,-38,side);
 elevation(west,13.7,3);elevation(far,12.1,2,true);
 arcade(west,13.7,8,[3,4]);arcade(far,12.1,7,[4]);
 const back=wall(-26.8,-12.2);
 arcade(back,3.5,2,[]);
 west.sign(9.3,3.75,.34,5.25,.78,'NARVESEN','#ffffff');
 west.sign(2.6,3.75,.34,4.34,.78,'CAFFEINE','#ffffff');
 const long=wall(-20.1,0),end=wall(23.4,-1.4);
 elevation(long,43.5,8);elevation(end,11.9,2);
 arcade(long,43.5,24,[14,15]);arcade(end,11.9,7,[3]);
 long.sign(26.9,3.75,.35,4.22,.81,'UPELE','#ffffff');
 for(const x of [-21.6,-14,1.5,13,22]){
  box(x,1.6,1.89,.105,3.22,.105,frame);
 }
 roofSign(scene,box);
 return renderer=>{
  panes.visible=false;eye.update(renderer,scene);panes.visible=true;
 };
}
