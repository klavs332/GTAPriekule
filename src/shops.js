// The Aizputes / Galvenā corner. The street elevations were drawn from the
// local newspaper's 2024 photos. Hidden elevations are estimates. No image
// files are needed for lettering, window displays or surface finishes.
import * as T from 'three';
import {H} from './height.js';
import {townFinish} from './facade-light.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as K from './surfaces.js';
import {ultra} from './device.js';
import dormers from '../data/corridor_dormers.json';
import roofs from '../data/roof_fit.json';

const pi=Math.PI, both=[-1,1];
const iron=0x32353a,wood=0x392c2b,glass=0x668192,white=0xfaf8ef;
const sill=0x938e85,black=0x232327,metal=0xa9adaf;
const size=512;

function finishes(){
  const maps=[];
  let state=6004;
  const rng=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  function surface(w=size,h=size){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    const ctx=c.getContext('2d');
    const map=new T.CanvasTexture(c);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    maps.push(new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide}));
    return ctx;
  }
  // Stucco, buff brick, split timber, fibre cement, street pavers.
  for(let k=0;k<5;k++){
    const c=surface();
    c.fillStyle=['#f5f4f3','#b7afa3','#5b5146','#aeadab','#9c9791'][k];
    c.fillRect(0,0,size,size);
    if(k===4){
      // Grey pairs of rectangular pavers, two metres to a repeat.
      c.fillStyle='#938e87';c.fillRect(0,0,size,size);
      for(let j=0;j<10;j++)for(let i=0;i<10;i++)for(let n=0;n<2;n++){
        const w=(i+j)%2?25.6:51.2,h=76.8-w,v=Math.floor(179+rng()*24);
        const x=i*51.2+(w<51?n*w:0),y=j*51.2+(h<51?n*h:0);
        c.fillStyle='rgb('+v+','+(v-2)+','+(v-6)+')';c.fillRect(x,y,w-1,h-1);
        c.fillStyle='#fffcf545';c.fillRect(x,y,w-1,1);
      }
    }else if(k===1){
      for(let j=0;j<32;j++)for(let i=-1;i<8;i++){
        const x=i*64+(j%2)*32,y=16*j;
        const v=Math.floor(219+rng()*36);
        c.fillStyle='rgb('+v+','+(v-4)+','+(v-9)+')';
        c.fillRect(x,y,62,14);
        c.fillStyle='#fffcf596';c.fillRect(x,y,62,1);
        c.fillStyle='#3021143a';c.fillRect(x,y+13,62,1);
      }
    }else if(k===2){
      for(let i=0;i<16;i++){
        const x=i*32;
        c.fillStyle='rgba(255,255,255,'+(.58+.33*rng())+')';
        c.fillRect(x,0,29,512);
        c.fillStyle='#6541128c';c.fillRect(x,0,4,512);
        for(let j=0;j<170;j++){
          c.fillStyle=rng()>.3?'#1f110823':'#ffffff41';
          c.fillRect(x+29*rng(),512*rng(),.5+rng(),13+100*rng());
        }
      }
    }else if(k===3){
      for(let i=0;i<16;i++){
        const g=c.createLinearGradient(32*i,0,32*(i+1),0);
        ['#a7a5a3','#e8e8e7','#f2f0f0','#c3c4c6','#a7a5a3'].forEach((col,j)=>g.addColorStop(j*.25,col));
        c.fillStyle=g;c.fillRect(32*i,0,32,512);
      }
      for(let y=0;y<512;y+=128){
        c.fillStyle='#3322153e';c.fillRect(0,y,512,3);
        c.fillStyle='#ffffff3d';c.fillRect(0,y+3,512,2);
      }
    }
    for(let i=0;i<260;i++){
      const x=rng()*size,y=rng()*size,r=12+rng()*57;
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,rng()>.64?'#fff5de24':k===0?'#38291008':'#38291016');
      g.addColorStop(1,'#71644000');
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    }
    for(let i=0;i<19500;i++){
      c.fillStyle=rng()<.5?'#16211b25':'#fffee151';
      c.fillRect(rng()*size,rng()*size,2*rng(),2*rng());
    }
  }

  // One atlas holds the small signs and the painted food displays.
  const ctx=surface(1024,2048);
  maps[5].alphaTest=.45;
  maps[5].polygonOffset=true;
  maps[5].polygonOffsetFactor=-1;
  maps[5].polygonOffsetUnits=-1;
  const labels=new Map();
  function art(name,bg,fg,draw){
    if(labels.has(name))return labels.get(name);
    const n=labels.size,x=n%2*512,y=Math.floor(n/2)*128;
    if(y>=2048)throw Error('Shop atlas full');
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);
    ctx.beginPath();ctx.rect(2,2,508,124);ctx.clip();
    function text(t,x,y,size,weight='600',font='Arial',width=480){
      ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font=weight+' '+size+'px '+font;
      ctx.fillText(t,x,y,width);
    }
    if(draw)draw(ctx,text);
    else text(name,256,69,105);
    ctx.restore();
    const region=[(x+3)/1024,1-(y+125)/2048,506/1024,122/2048];
    labels.set(name,region);
    return region;
  }
  ['.010','.012','.014','.020','.010'].forEach((depth,k)=>townFinish(maps[k],{key:'shop'+k,depth,grime:k?'0.':'.22'}));
  maps.push(townFinish(new T.MeshLambertMaterial({vertexColors:true,map:maps[0].map,side:T.DoubleSide}),{key:'shop-glass',glass:'1.'}));
  return {maps,art,rng};
}

// Coordinates in each drawing start at the viewer's left corner of the
// storefront. +x runs along the wall, +z projects out into the street.
function building({maps,art,rng},origin,angle,ground){
  const batches=maps.map(()=>({p:[],uv:[],rgb:[],idx:[]}));
  const cos=Math.cos(angle),sin=Math.sin(angle);
  function level(x,z){
    return H(origin[0]+x*cos+z*sin,origin[1]-x*sin+z*cos)-ground;
  }
  let frame=new T.Matrix4();
  // On computers everything but the lettering wears the surfaces of surfaces.js and shares one material.
  const rich=[],skins=[K.PLASTER,K.SILICATE,K.PLANKS,K.WAVES,K.PAVERS];
  let view=K.SHOP;
  function dressed(g,x,y,z,color,slot,rx,rz){
    const w=g.parameters?.width,h=g.parameters?.height,small=Math.min(w??9,h??9,g.parameters?.depth??9)<.2;
    if(slot===6&&w&&h){
      // A pane instead of the block of glass, at its front.
      const pane=new T.PlaneGeometry(w,h).translate(0,0,(g.parameters.depth??0)/2);
      g=K.glaze(pane,w,h,0xf0efe9,y>3.6?K.HOME:view,K.sashes(1,3),rng());
      g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,0,rz)).setPosition(x,y,z));
    }else{
      g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,0,rz)).setPosition(x,y,z));
      K.dress(g,color,small&&!slot?K.PAINT:skins[slot]??K.PAINT);
      const c=g.attributes.color,p=g.attributes.position;
      if(slot!==4)for(let i=0;i<c.count;i++){const m=Math.min(1,.58+Math.max(0,p.getY(i))*.65);c.setXYZ(i,c.getX(i)*m,c.getY(i)*m,c.getZ(i)*m)}
    }
    rich.push(g.applyMatrix4(frame));
  }
  function local(x,z,a,fn){
    const old=frame;
    frame=frame.clone().multiply(new T.Matrix4().makeRotationY(a).setPosition(x,0,z));
    fn();frame=old;
  }
  function put(g,x,y,z,color,mat=0,rx=0,rz=0){
    const slot=Array.isArray(mat)?5:color===glass?6:mat, batch=batches[slot];
    if(K.rich&&slot!==5)return dressed(g,x,y,z,color,slot,rx,rz);
    const {position:p,normal:n,uv}=g.attributes,base=batch.p.length/3;
    const tint=new T.Color(color);
    const v=new T.Vector3(),m=frame.clone().multiply(
      new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,0,rz)).setPosition(x,y,z));
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);
      const a=v.x,b=v.y,d=v.z;
      if(slot===5)batch.uv.push(mat[0]+mat[2]*uv.getX(i),mat[1]+mat[3]*uv.getY(i));
      else{
        const scale=[3.5,2.4,2.2,2.7,2,1,3.5][slot];
        const u=Math.abs(n.getX(i))>.85?d+z:a+x;
        const t=Math.abs(n.getY(i))>.85?d+z:b+y;
        batch.uv.push(u/scale,t/scale*(slot===3?.6:1));
      }
      v.applyMatrix4(m);
      batch.p.push(v.x,v.y,v.z);
      const shade=color===glass?Math.min(1.48,Math.max(.18,.79+b*.84+a*.21)):
        slot===5?1:slot===4?.91:Math.min(1.02,.58+Math.max(0,v.y)*.65);
      batch.rgb.push(tint.r*shade,tint.g*shade,tint.b*shade);
    }
    if(g.index)for(const j of g.index.array)batch.idx.push(j+base);
    else for(let j=0;j<p.count;j++)batch.idx.push(j+base);
  }
  const box=(x,y,z,w,h,d,c,k=0,rx=0,rz=0)=>put(new T.BoxGeometry(w,h,d),x,y,z,c,k,rx,rz);
  const tube=(x,y,z,r,h,c,top=r,rx=0,rz=0)=>put(new T.CylinderGeometry(top,r,h,12),x,y,z,c,0,rx,rz);
  const ball=(x,y,z,r,c,h=r)=>put(new T.IcosahedronGeometry(r,0).scale(1,h/r,1),x,y,z,c);
  function label(x,y,z,w,h,name,bg='#fff',fg='#212025',draw){
    put(new T.PlaneGeometry(w,h),x,y,z,0xffffff,art(name,bg,fg,draw));
  }
  function window(x,y,z,w,h,panes=2,frameColor=wood){
    const mid=y+h/2;
    box(x,mid,z+.02,w+.15,h+.12,.105,0x443c35);
    box(x,mid,z+.075,w+.075,h+.056,.084,frameColor);
    box(x,mid,z+.126,w-.08,h-.09,.04,glass);
    for(let i=1;i<panes;i++)box(x+w*(i/panes-.5),mid,z+.15,.085,h,.082,frameColor);
    box(x,y-.07,z+.13,w+.22,.068,.36,frameColor);
  }
  function wall(x,z,w,d,h,c,k=0){
    box(x,(h-.8)/2,z,w,h+.8,d,c,k);
    box(x,-.335,z,w+.055,1.07,d+.055,sill);
  }
  function gable(x,z,w,d,h,rise,c,k,roof,roofMat=3,notch=null){
    const slope=Math.atan2(rise,d/2),span=Math.hypot(d/2,rise);
    for(const s of both){
      // Interrupt the street eave and gutter under a transverse gable.
      // The concealed roof continues inside the attic up to the valley.
      const gap=s===1&&notch;
      const segments=gap?[[-w/2-.25,gap[0]],[gap[1],w/2+.25]]:[[-w/2-.25,w/2+.25]];
      for(const [a,b] of segments){
        const mid=x+(a+b)/2;
        box(mid,h+rise/2,z+s*d/4,b-a,.177,span+.46,roof,roofMat,s*slope);
        box(mid,h-.16,z+s*(d/2+.126),b-a,.158,.15,iron);
      }
      if(gap){
        const cut=.56;
        box(x+(gap[0]+gap[1])/2,h+rise/2+cut*Math.sin(slope)/2,
          z+d/4-cut*Math.cos(slope)/2,gap[1]-gap[0],.177,span+.46-cut,roof,roofMat,slope);
      }
      local(x+s*w/2,z,s*pi/2,()=>{
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute([-d/2,0,0,d/2,0,0,0,rise,0],3));
        g.computeVertexNormals();
        put(g,0,h,0,c,k);
        for(const t of both)box(t*d/4,h+rise/2,.235,span+.47,.22,.11,iron,0,0,-t*slope);
      });
    }
    box(x,h+rise+.09,z,w+.56,.15,.3,iron);
  }
  function pipe(x,z,h){
    tube(x,h/2-.22,z,.066,h+.18,iron);
    tube(x,h-.25,z,.069,.28,iron,.13);
    for(let y=.45;y<h;y+=1.75)tube(x,y,z,.077,.055,black);
  }
  // Paving conforms to the terrain grid at street level.
  function pave(x,z,w,d,edge){
    const g=new T.PlaneGeometry(w,d,Math.ceil(w/1.65),Math.ceil(d/1.65)).rotateX(-pi/2);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=x+p.getX(i);
      if(edge)p.setZ(i,(p.getZ(i)/d+.5)*edge(u)-d*.5);
      p.setY(i,level(u,z+p.getZ(i))+.084);
    }
    put(g,x,0,z,0xd7d5d3,4);
  }
  function finish(){
    const g=new T.BufferGeometry(),indices=[];
    let base=0;
    batches.forEach(({p,idx},i)=>{
      if(!p.length)return;
      g.addGroup(indices.length,idx.length,i);
      for(const j of idx)indices.push(j+base);
      base+=p.length/3;
    });
    for(const [key,name,n] of [['p','position',3],['uv','uv',2],['rgb','color',3]])
      g.setAttribute(name,new T.Float32BufferAttribute(batches.flatMap(b=>b[key]),n));
    g.setIndex(indices);if(indices.length){g.computeVertexNormals();g.computeBoundingSphere()}
    let mesh=new T.Mesh(g,maps);
    if(K.rich){const print=mesh;mesh=new T.Mesh(mergeGeometries(rich),K.surfaces());for(const r of rich)r.dispose();if(indices.length){print.receiveShadow=true;mesh.add(print)}}
    mesh.position.set(origin[0],ground,origin[1]);
    mesh.rotation.y=angle;
    mesh.receiveShadow=true;
    return mesh;
  }
  /** A paper or sticker from surfaces.js. Lamps are boxes that glow after dark. */
  const note=(i,x,y,z,w,h=w)=>rich.push(K.paper(new T.PlaneGeometry(w,h),i).translate(x,y,z).applyMatrix4(frame));
  const lamp=(x,y,z,w,h,d,c=0xfff2dc)=>rich.push(K.dress(new T.BoxGeometry(w,h,d).translate(x,y,z),c,K.PAINT,{inside:1}).applyMatrix4(frame));
  /** A bar from one point to another. */
  function rod(a,b,r,c){
    const p=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(p),l=d.length();
    rich.push(K.dress(new T.CylinderGeometry(r,r,l,8).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),c).applyMatrix4(frame));
  }
  /** A wall board with papers, a bin with an ashtray, and a stand with bicycles for the shop fronts. */
  function board(x,y,z,list){
    box(x,y,z,.98,.74,.05,0x6d5a46,2);box(x,y,z+.028,.88,.64,.01,0xd9cfb8);
    list.forEach((k,i)=>note(k,x-.29+i%3*.29,y+.15-(i/3|0)*.3,z+.036,.25,.26));
  }
  function bin(x,z,c=0x4d5558){
    const y=level(x,z);tube(x,y+.42,z,.17,.72,c,.19);tube(x,y+.8,z,.2,.05,black,.2);tube(x,y+.05,z,.05,.1,iron);tube(x,y+.835,z,.15,.02,0xb9b2a4);
  }
  /** Hoops across the pavement; `bikes` of them hold a bicycle. */
  function stand(x,z,n=4,bikes=2){
    for(let i=0;i<n;i++){
      const u=x+i*.62,y=level(u,z);
      for(const e of [-.34,.34])rod([u,y,z+e],[u,y+.78,z+e],.019,metal);rod([u,y+.78,z-.34],[u,y+.78,z+.34],.019,metal);
      if(i>=bikes)continue;
      const c=[0x8c2f34,0x2d4f70,0x3f4a3c][i%3],w=u+.13,hub=[-.53,.53].map(e=>[w,y+.345,z+e]);
      for(const [a,b,d] of hub){
        rich.push(K.dress(new T.TorusGeometry(.33,.018,6,26).rotateY(pi/2).translate(a,b,d),black).applyMatrix4(frame));
        for(let k=0;k<7;k++){const t=k*pi/7;rod([a,b+Math.sin(t)*.32,d+Math.cos(t)*.32],[a,b-Math.sin(t)*.32,d-Math.cos(t)*.32],.0025,metal)}
      }
      const seat=[w,y+.86,z-.20],crank=[w,y+.32,z-.06],head=[w,y+.80,z+.36];
      for(const [a,b] of [[hub[0],crank],[crank,seat],[hub[0],[w,y+.72,z-.17]],[crank,head],[[w,y+.74,z-.17],head],[head,hub[1]]])rod(a,b,.015,c);
      box(w,y+.89,z-.22,.13,.05,.25,black);rod(head,[w,y+.99,z+.33],.013,metal);rod([w-.26,y+1.0,z+.28],[w+.26,y+1.0,z+.28],.012,black);
      tube(w,y+.32,z-.06,.09,.012,iron,.09,0,pi/2);
    }
  }
  /** What is behind the panes from here on. */
  const behind=kind=>{view=kind};
  return {local,put,box,tube,ball,wall,gable,window,label,pipe,pave,finish,level,rng,art,behind,note,lamp,rod,board,bin,stand};
}

// 16 Aizputes iela. The steep timber gable faces Galvenā iela. A narrow
// brick lean-to continues the roof on the yard side of the main building.
function florist(k,b){
  const {box,wall,gable,local,window,pipe,label,pave,tube,ball,rng,level}=k;
  const h=b.measure?.eaves??3.2,top=b.measure?.height??6.5;
  const e=8.24,L=b.l;
  wall(L/2,-e/2,L,e,h,0xf6f5eb);
  gable(L/2,-e/2,L,e,h,top-h,0x735f4b,2,0x7e8184);
  wall(L/2,-10.25,L,4.01,h-.68,0xd7b897,1);
  box(L/2,h-.31,-10.27,L+.45,.15,4.59,0x5c6268,3,-.17);
  pipe(.19,.126,h);
  pipe(11.57,.14,h);
  pipe(20.12,.14,h);
  // Brackets under the old dark gutter and two small pavement lights.
  box(10.24,h-.21,.021,20.38,.255,.063,0x645b51);
  for(let i=0;i<20;i++)box(.48+1.013*i,h-.259,.1,.036,.079,.26,0x37332f);
  for(const x of [3.84,5.63]){
    box(x,h-.324,.112,.059,.119,.243,iron);
    box(x,h-.41,.174,.262,.166,.142,0xcac6b9,0,.54);
    box(x,h-.456,.221,.214,.127,.053,white,0,.54);
  }
  // The paths meet at the lockers around the rounded end of the grass.
  pave(12.45,7,25.24,14,x=>4.35+9.21*Math.min(1,Math.max(0,(x-10)/9.3))**1.8);
  const cover=level(19.2,9.43)+.096;
  tube(19.2,cover,9.43,.395,.026,0x645f56);
  tube(19.2,cover+.014,9.43,.347,.012,0x938776);
  for(let i=-4;i<=4;i++)box(19.2+.07*i,cover+.023,9.43,.018,.009,Math.sqrt(.42-.0196*i*i),0x6a6158);
  local(0,0,-pi/2,()=>{
    window(-2.51,1.04,0,1.42,1.46);
    for(let i=0;i<2;i++){
      const x=-2.51+(i-.5)*.695;
      label(x,1.77,.16,.56,1.22,'tour'+i,'#e4e6dc','#333',(c)=>{
        for(let j=0;j<3;j++){
          c.fillStyle=j%2?'#8aa5bb':'#afc9df';c.fillRect(22,j*42+3,468,40);
          c.fillStyle=['#556428','#3d6438','#566337'][(i+j)%3];
          c.beginPath();c.moveTo(22,j*42+26);
          for(let x=22;x<495;x+=25)c.lineTo(x,j*42+16+9*rng());
          c.lineTo(489,j*42+40);c.lineTo(22,j*42+40);c.fill();
        }
      });
    }
    box(-4.14,h+.61,.049,2.28,1.14,.095,iron);
    label(-4.14,h+.61,.103,2.24,1.1,'guesthouse','#39473e','#f3eee1',(c,text)=>{
      text('VIESU NAMS',203,26,38);text('Ganību 22',204,55,22);
      text('Naktsmītnes',138,82,16);text('Autostāvvieta',138,103,16);
      c.strokeStyle='#e2e4df';c.lineWidth=5;c.beginPath();
      c.moveTo(311,115);c.lineTo(446,50);c.lineTo(396,27);
      c.moveTo(349,81);c.lineTo(464,107);c.moveTo(384,54);c.lineTo(402,108);c.stroke();
    });
    label(-.49,h-.47,.045,.58,.164,'Galvenā iela');
    // Brick infill in the old arched opening.
    box(-10.22,1.71,.039,1.49,1.06,.08,0xb39076,1);
    for(const s of both)box(-10.22+s*.793,1.71,.084,.144,1.12,.098,0x995641,1);
    for(let i=-5;i<=5;i++)
      box(-10.22+i*.147,2.4-.006*i*i,.09,.144,.158,.092,0x9e5947,1,0,-.074*i);
  });
  label(.71,h-.48,.033,.69,.156,'Aizputes iela');
  label(.71,h-.76,.031,.31,.199,'16');
  for(const x of [2.83,6.61,12.88,17.21]) {
    window(x,1.01,0,1.29,1.34);
    for(const s of both){
      const drawBlind=x!==2.83||s===1;
      if(drawBlind)label(x+s*.321,1.77,.154,.534,1.061,'blind','#bebeb4',null,c=>{
        c.fillStyle='#d9dacf';
        for(let i=0;i<128;i+=4)c.fillRect(0,i,512,1);
      });
    }
  }
  const door=10.05;
  if(ultra){
    const {note,lamp,stand,bin,rod}=k;
    note(K.HOURS2,11.32,1.62,.012,.27);note(K.PUSH,door+.42,1.36,.292,.12);note(K.CAMERA,8.62,2.1,.012,.2);
    // Lamps over the signs, a pipe with the cable, a tap for the flowers.
    for(const x of [12.4,13.75]){rod([x,2.98,.02],[x,3.06,.34],.012,iron);box(x,3.03,.36,.17,.06,.12,iron);lamp(x,2.995,.36,.14,.016,.09)}
    lamp(door,2.9,.7,.34,.05,.16);box(19.09,2.31,.02,1.95,.6,.05,0x7c1b1e);lamp(19.09,2.62,.13,1.8,.03,.05);box(19.09,2.645,.13,1.86,.03,.09,iron);
    note(K.HOURS,18.02,1.55,.012,.24);note(K.SALE,20.02,1.6,.012,.3);
    rod([11.82,.2,.05],[11.82,.72,.05],.016,metal);rod([11.82,.7,.04],[11.82,.7,.17],.018,0xb9a24a);
    stand(6.0,3.2,4,2);bin(8.9,.5);
  }
  box(door,.014,.49,2.02,.459,1.31,0xb0a99b);
  box(door,1.36,.066,1.61,2.39,.133,0x8c7c70);
  box(door,1.365,.135,1.446,2.319,.072,0x201c1c);
  box(door,1.367,.179,1.358,2.213,.085,0x3e2926);
  for(const s of both){
    box(door+s*.277,1.732,.234,.365,1.184,.062,black);
    box(door+s*.277,1.732,.27,.29,1.116,.028,glass);
  }
  box(door-.51,1.179,.313,.216,.041,.087,metal);
  tube(door-.513,1.051,.282,.043,.039,metal,.043,pi/2);
  box(door,1.013,.286,1.24,.037,.039,0x231815);
  box(door,.255,.34,1.72,.035,.68,0x4a4240);
  // Barrel awning with slender painted steel ribs and tinted panels.
  for(let i=-7;i<7;i++){
    const a=(i+.5)*.12, x=door+Math.sin(a)*1.916,y=1.88+1.23*Math.cos(a);
    const width=Math.hypot(1.916*Math.cos(a),1.23*Math.sin(a))*.123;
    const tilt=-Math.atan2(1.23*Math.sin(a),1.916*Math.cos(a));
    box(x,y,.764,width,.042,1.57,0x818582,0,0,tilt);
    for(const z of [.075,.82,1.566])box(x,y,z,width,.087,.058,iron,0,0,tilt);
  }
  for(const s of both){
    const x=door+1.397*s;
    box(x,2.68,.78,.059,.067,1.61,iron);
    box(x,2.52,.62,.045,.06,1.37,iron,0,-.26);
  }
  label(door-1.071,1.51,.049,.65,.56,'Frizētava','#f2f1e8','#151c23',(c,text)=>{
    text('✂',256,48,97,'400','"Segoe UI Symbol"');
    text('FRIZĒTAVA',256,103,30);
  });
  const ink='#242528';
  box(13.069,2.703,.078,2.42,.578,.117,white);
  label(13.069,2.703,.145,2.402,.552,'LAKSTU','#fff',ink,(_,text)=>text('LAKSTU',256,69,117,'400'));
  box(14.029,1.502,.052,.551,1.817,.087,white);
  for(const [i,t] of [...'BODE'].entries()){
    label(14.029,2.18-.449*i,.105,.538,.449,'shop'+t,'#fff',ink,(c,text)=>{
      c.scale(4,1);text(t,64,69,116,'400');
    });
  }
  label(19.09,2.31,.048,1.87,.528,'Kebabs','#b2292c','#ffd583',(_,text)=>text('Kebabs',256,68,95,'bold','Georgia'));
  // Potted flowers on rough wooden pallets.
  for(let i=0;i<3;i++){
    const x=12.206+1.232*i;
    for(const j of [-1,0,1])box(x+j*.486,.13,.718,.131,.29,.88,0x8e7257,2);
    for(let j=0;j<5;j++)box(x,.294,.335+j*.198,1.209,.067,.157,0xc3ac91,2);
    for(let j=0;j<4;j++){
      const px=x-.442+j*.296,pz=.457+rng()*.52;
      const r=.103+rng()*.053,c=[0x944c39,0xd6ac60,0x93bd32,0xc77657,0x5c5b62][(j+2*i)%5];
      tube(px,.472,pz,r*.63,.307,c,r);
      tube(px,.59,pz,r*1.12,.056,c);
      tube(px,.634,pz,r*.925,.028,0x473326);
      for(let f=0;f<6;f++){
        const tx=px+rng()*.26-.13,tz=pz+rng()*.26-.13,ty=.71+rng()*.28;
        ball(tx,ty,tz,.074+rng()*.029,f%2?0x467339:0x33572a,.182);
        if(j%2)ball(tx,ty+.143,tz,.069,[0xff7796,0xdf234f,white][i]);
      }
      if(i===1||j===3){
        // Taller flowering stems and the small white cards above the pots.
        tube(px-.054,.934,pz,.013,.686,0x567138,.009,0,.146);
        for(let l=0;l<4;l++){
          ball(px-.06+(l%2?-.11:.04),.947+l*.075,pz,.064,0x42603a,.119);
          ball(px-.11+Math.cos(l*1.6)*.091,1.288,pz+Math.sin(l*1.6)*.084,.078,
            j%2?0xe87097:0xe9e5e3,.07);
        }
        box(px,.7,pz+r,.086,.102,.017,white,0,-.16);
      }
    }
  }
  local(8.81,3.32,-.37,()=>{
    const y=level(8.81,3.32);
    for(const s of both)box(0,y+.61,s*.208,.773,1.184,.049,iron,0,-s*.34);
    label(0,y+.702,.43,.729,.77,'sandwich board','#fdfbf4','#293037',(_,text)=>{
      text('LAKSTU',256,32,49);text('BODE',256,87,54);
    });
  });
  // Low covered service counter and the blue parcel lockers.
  wall(22.728,.55,4.69,1.28,2.5,0xc99c74,1);
  box(22.728,2.55,1.32,4.95,.136,3.22,iron,0,.123);
  for(const x of [20.39,25.08])box(x,1.04,2.81,.113,2.752,.113,wood);
  box(22.74,1.14,1.54,3.4,2.08,.646,0x1f5aad);
  for(let i=0;i<9;i++)for(let j=0;j<5;j++)
    box(21.272+i*.366,.463+j*.339,1.88,.346,.323,.063,0x296bd7);
  box(22.62,1.25,1.921,.26,.4,.045,0x242b38);
  box(22.62,1.27,1.945,.212,.133,.009,0x98b7d9);
  box(22.62,1.128,1.946,.141,.032,.011,0xdbc05c);
  label(22.68,2.039,1.923,1.11,.221,'PAKOMĀTS','#174687','#fff');
  for(const i of [3.06,6.61,10.33,15.38,19.51])
    local(i,-12.256,pi,()=>window(0,1.03,0,1.32,1.249));

  // White bicycle planters on the grass between the florist and the crossing.
  for(const [x,z] of [[4.31,9.21],[10.61,9.18]])local(x,z,.14,()=>{
    const y=level(x,z);
    for(const s of both){
      const u=s*.564;
      k.put(new T.TorusGeometry(.36,.028,5,26),u,y+.354,0,white);
      for(let j=0;j<7;j++)box(u,y+.354,0,.717,.014,.014,white,0,0,j*pi/7);
      box(u/2,y+.372,0,.59,.041,.046,white);
      box(u*.55,y+.615,0,.765,.038,.045,white,0,0,s*.735);
      box(u*.92,y+.637,0,.042,.65,.057,white,0,0,s*.179);
      tube(u,y+.779,0,.248,.244,white,.37);
      ball(u,y+.985,0,.423,0x446636,.259);
      for(let j=0;j<38;j++){
        const a=j*2.39,r=.451*Math.sqrt((j+.2)/38);
        const height=.985+.226*Math.cos(r*3.47);
        ball(u+r*Math.sin(a),y+height,r*Math.cos(a),.069+rng()*.041,
          [0xc03577,0xc62271,0xf655ac,0x8c2161][j%4]);
      }
    }
    box(0,y+.808,0,1,.053,.054,white);
  });
}

// 14A Aizputes iela. The former post office opposite the pedestrian crossing.
function corner(k,b){
  const {box,wall,gable,local,window,pipe,label,pave,tube}=k;
  const fit=roofs[b.i],dormer=dormers[b.i]?.find(d=>d.kind==='gable');
  const h=fit?.eaves??b.measure?.eaves??8.2,top=fit?.ridge??b.measure?.height??10.8;
  const c=0xf2e5cf;
  wall(10.61,-7.23,14.44,14.46,h,c,1);
  wall(1.69,-3.97,3.407,7.92,h-.016,c,1);
  // The scanned dormer faces Aizputes iela. Project its centre onto
  // the west wall, measured from the corner by the entrance.
  const u=dormer?((dormer.x-b.p[0][0])*(b.p[1][0]-b.p[0][0])+
    (dormer.z-b.p[0][1])*(b.p[1][1]-b.p[0][1]))/14.47:0;
  const half=dormer?dormer.w/2:0;
  const notch=dormer?[u-7.23-half,u-7.23+half]:null;
  local(8.915,-7.23,pi/2,()=>gable(0,0,14.52,17.83,h,top-h,c,1,0x45535b,3,notch));
  if(dormer){
    const rise=half*dormer.pitch,ledge=dormer.top-rise;
    const depth=dormer.depth,mid=17.83-depth/2;
    box(mid,(ledge+h)/2-.08,-u,depth,ledge-h+.16,dormer.w,c,1);
    gable(mid,-u,depth,dormer.w,ledge,rise,c,1,0x45535b);
    const join=8.915-depth;
    if(join>0)box(8.915+join/2,dormer.top-.046,-u,join+.02,.32,.217,iron);
    // The opening is inferred. Its proportions follow the north attic.
    local(17.83,-u,pi/2,()=>{
      window(0,h+.34,0,1.92,1.54);
      box(0,h+.278,.161,2.18,.065,.37,metal);
      for(const s of both){
        box(s*.487,h+1.106,.151,.814,1.363,.022,0x98a39e);
        for(let i=0;i<6;i++)box(s*(.19+i*.122),h+1.105,.166,.032,1.35,.012,0x878e8a);
      }
    });
  }
  // The cut-out on the rear corner has its own short roof return.
  box(1.66,h-.044,-11.22,3.55,.18,6.67,0x586165,3);
  box(.13,h/2,-4,.23,h,8.25,c,1);
  // The brick stack is toward the Galvenā end of the east roof slope.
  box(5.17,10.01,-1.69,.82,2.22,.72,0x937765,1);
  box(5.17,11.06,-1.69,.94,.13,.85,0x726760);
  box(5.17,11.14,-1.69,.73,.04,.62,iron);
  pave(15.56,1.62,16.54,3.24);
  pave(20.84,-7.29,6.1,14.58);
  for(const x of [3.8,7.07,10.61])window(x,1.45,0,2.17,2.35);
  window(3.21,4.73,0,1.36,1.95,1);
  window(6.89,4.73,0,2.26,1.95);
  window(8.92,8.18,0,2.38,1.82);
  // Pale pleated curtains visible in the upper windows facing Galvenā.
  for(const [x,y,w] of [[6.89,4.73,2.26],[8.92,8.18,2.38]]){
    for(let i=0;i<24;i++){
      const t=(i+.5)/24-.5;
      if(Math.abs(t)<.054)continue;
      const h=y>8?1.648:1.757;
      box(x+t*(w-.139),y+.081+h/2,.153,(w-.139)/24+.002,h,.012,i%2?0xa9aea9:0x9ca5a6);
    }
  }
  box(10.65,5.63,.036,2.37,2.15,.077,0xccbfa7,1);
  box(10.06,6.19,.33,1.16,.782,.57,0xe7e3d8);
  tube(9.86,6.2,.631,.285,.062,iron,.285,pi/2);
  for(let i=0;i<7;i++)box(9.86,5.99+i*.07,.67,.486,.023,.04,metal);
  for(const x of [9.64,10.48]){
    box(x,5.754,.356,.061,.071,.71,metal);
    box(x,5.545,.28,.05,.056,.654,metal,0,-.655);
  }
  tube(10.576,5.189,.093,.027,1.38,0xcac3b0);
  box(9.13,4.48,.085,17.16,.074,.09,0x8a7563);
  box(15.47,2,.128,1.413,2.871,.262,wood);
  box(15.47,2.62,.266,1.112,1.233,.053,glass);
  box(15.47,1.217,.264,1.097,.989,.068,0x563732,2);
  box(15.96,1.735,.347,.216,.042,.092,metal);
  // The postal branch closed in 2025. The tenant is listed at
  // alko-lats.ltweb.lv/kontakti. The small door decal is an estimate.
  label(15.47,2.291,.301,.782,.225,'ALKO LATS','#76252c','#f8f6e8',
    (_,text)=>text('ALKO LATS',256,68,85));
  box(15.47,.656,.686,1.56,.024,.809,0x46433c);
  if(ultra){
    const {note,lamp,bin,rod}=k;
    note(K.HOURS,14.42,1.92,.012,.3);note(K.NOSMOKING,14.42,1.56,.012,.2);note(K.PULL,15.86,1.98,.302,.13);note(K.CAMERA,16.5,1.92,.012,.22);
    box(15.47,3.545,1.0,.62,.06,.2,0xb9bdbc);lamp(15.47,3.508,1.0,.56,.02,.15);
    // A lit sign over the steps, on a tray of sheet metal.
    box(15.47,4.36,.16,2.5,.5,.2,0x5c1c22);label(15.47,4.36,.268,2.4,.42,'ALKO LATS','#76252c','#f8f6e8');lamp(15.47,4.095,.2,2.4,.018,.03);
    for(const s of both){const x=15.47+s*1.55;rod([x,.66,.5],[x,1.55,.5],.02,iron);rod([x,.66,2.4],[x,1.55,2.4],.02,iron);rod([x,1.55,.4],[x,1.55,2.45],.022,metal);rod([x,1.1,.5],[x,1.1,2.4],.012,metal)}
    bin(13.45,.45,0x6b2a30);
    // Gas pipe with its yellow paint, meter boxes, vents.
    rod([1.2,.5,.09],[1.2,3.5,.09],.022,0xd3ad2c);rod([1.2,3.5,.09],[8.2,3.5,.09],.022,0xd3ad2c);box(5.5,1.25,.09,.46,.6,.18,0xc9ccc7);note(K.VOLTS,5.5,1.34,.186,.16);
  }
  for(let i=0;i<4;i++){
    box(15.42,.164-.136*i,1.34+.316*i,4.88,.97,2.536,sill);
    box(15.42,.619-.136*i,2.59+.316*i,4.892,.059,.095,0xc4bfb5);
  }
  // Shallow, dark green hip over the steps turns around the street corner.
  box(15.23,3.982,.866,5.34,.173,2.538,0x36554d,3,.294);
  box(15.23,3.646,1.022,5.34,.148,2.21,0x534c42);
  box(18.47,3.995,-.821,1.824,.158,5.88,0x36554d,3,0,-.418);
  box(18.47,3.646,-.819,1.842,.148,5.856,0x534c42);
  box(15.976,3.659,2.111,6.839,.144,.097,0x354039);
  box(19.356,3.659,-.845,.087,.144,5.926,0x354039);
  for(const x of [13.721,16.757])box(x,3.553,1.008,.525,.057,.186,white);
  for(const x of [13,17.42])box(x,3.391,.651,.093,.092,1.667,iron,0,-.425);
  label(16.811,2.48,.04,.662,.453,'14A');
  for(const x of [11.77,12.73]){
    box(x,.624,.614,.728,1.117,.79,0x384e3c);
    box(x,1.216,.633,.776,.117,.86,0x25372f);
    box(x,1.225,1.093,.393,.056,.073,iron);
    for(const s of both)tube(x+s*.311,.128,.26,.115,.083,black,.115,0,pi/2);
  }
  for(const s of both)local(s===1?17.83:0,0,s*pi/2,()=>{
    const step=s===1?4:2;
    for(let i=0;i<step;i++)for(const y of [1.46,4.82])
      window((1.98+i*3.48)*s,y,0,1.764,1.893);
    pipe(.313*s,.134,h);
    pipe((s===1?14.12:7.69)*s,.134,h);
  });
  local(10.61,-14.472,pi,()=>{
    for(const x of [-4.6,-1.7,1.7,4.6])for(const y of [1.46,4.82])window(x,y,0,1.843,1.892);
  });
}

function poster(label,x,y,h,i,rng){
  const tones=['#cd6e38','#edc555','#bb7473','#edb030','#bb242b','#659424','#e77826','#f9e3b4'];
  label(x,y,.104,1.176,h-.149,'produce'+i,'#faf5d8','#fff',(c,txt)=>{
    // Simplified still life of produce, drawn in the window's aspect ratio.
    c.scale(6.9,1);
    c.fillStyle=['#a69252','#966451','#d7c579','#56882f'][i%4];
    c.fillRect(0,0,76,108);
    for(let j=0;j<26;j++){
      const x=rng()*76,y=rng()*86,r=6+rng()*12;
      const g=c.createRadialGradient(x-.32*r,y-.32*r,0,x,y,r);
      g.addColorStop(0,'#fff3c2');g.addColorStop(.28,tones[i]);
      g.addColorStop(.74,tones[i]);g.addColorStop(1,i%3?'#462316':'#39441c');
      c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,pi*2);c.fill();
      c.fillStyle=j%2?'#80a32b':'#315922';
      c.beginPath();c.ellipse(x,y-.8*r,.55*r,.195*r,-.68,0,pi*2);c.fill();
    }
    c.fillStyle='#bc142a';c.fillRect(0,98,76,30);
    c.beginPath();c.arc(37,103,23,0,pi*2);c.fill();
    txt('Viss, kas',37,94,8,'600','Arial',35);
    txt('garšo',37,104,10,'600','Arial',33);
    txt('top!',37,117,11,'italic bold','Georgia');
  });
}

// 1 Galvenā iela. Use the four windows to the left of the relocated entry
// visible in the September gallery, and the curved pharmacy corner on OSM.
function grocery(k,b){
  const {wall,box,tube,window,local,label,pave,pipe,rng,put,art}=k;
  const h=b.measure?.height??4.1,L=b.l,c=0xffefcb;
  wall(L/2,-6.806,L,13.61,h,c);
  box(L/2,h-.065,-6.806,L+.29,.204,13.98,0x454749);
  box(L/2,h+.039,-6.806,L-.03,.073,13.48,0x777e81);
  box(.13,h+.131,-6.806,.276,.47,13.83,c);
  box(.13,h+.379,-6.806,.344,.068,13.89,0x594d42);
  for(const x of [.719,16.198,26.98,32.21])pipe(x,.114,h);
  pave(16.36,1.452,33,3.28);
  for(const s of both)for(let i=0;i<4;i++){
    const x=11.56+s*(3.91+i*2.073);
    const bottom=s<0?1.023:.81, height=s<0?2.031:2.746;
    box(x,bottom+height/2,.016,1.327,height,.115,wood);
    box(x,bottom-.042,.117,1.366,.089,.294,wood);
    poster(label,x,bottom+height/2,height,(s===1?4:0)+i,rng);
  }
  if(ultra){
    const {note,lamp,board,bin,rod,stand,level}=k;
    note(K.HOURS,9.42,1.62,.012,.36);note(K.CAMERA,9.42,2.05,.012,.24);note(K.PULL,12.0,1.7,.268,.13);note(K.PULL,11.1,1.7,.268,.13);
    board(13.95,1.62,.03,[K.WANTED,K.CONCERT,K.POTATOES,K.VACANCY,K.STAIRNOTE,K.BREAD]);bin(9.15,.42);bin(13.35,.42);
    for(const x of [10.5,12.6]){box(x,h-.345,1.7,.62,.05,.24,0xb9bdbc);lamp(x,h-.375,1.7,.56,.016,.18)}
    // Briquettes and firewood in nets on pallets under the wall, as every shop has them in autumn.
    for(const [x,c] of [[4.55,0xb08a5a],[5.55,0xc9b48c]]){
      const y=level(x,.72);for(let i=0;i<3;i++)box(x+(i-1)*.36,y+.06,.72,.1,.11,.8,0x8b7252,2);box(x,y+.125,.72,.92,.025,.84,0x9c8362,2);
      for(let r=0;r<4;r++)for(let q=0;q<3;q++)box(x+(q-1)*.3,y+.24+r*.2,.72+(r%2?.02:-.01),.285,.185,.78,c,2);
    }
    // Floodlights at the eave.
    for(const x of [4.5,18.8,24.6]){box(x,h-.24,.24,.24,.05,.16,iron,0,.4);lamp(x,h-.272,.255,.2,.012,.12)}
    stand(.9,1.7,3,2);
  }
  const canopy=(x,z,w,h,d)=>{
    const y=h-.257;
    box(x,y,z+d/2,w,.124,d,0x393832);
    for(const s of both){
      tube(x+s*(w/2-.165),y/2,z+d-.165,.073,y,0x4c4946);
      box(x+s*(w/2-.165),y-.23,z+d-.444,.074,.083,.674,iron,0,.67);
      box(x+s*w/4,h,z+d/2,Math.hypot(w/2,.645)+.23,.127,d+.164,0x433f3f,3,0,-s*Math.atan2(.645,w/2));
      box(x+s*w/4,h-.037,z+d+.072,Math.hypot(w/2,.645)+.24,.146,.094,
        0x312c29,0,0,-s*Math.atan2(.645,w/2));
    }
    box(x,y-.092,z+d*.52,w*.48,.065,.137,white);
  };
  canopy(11.56,0,4.86,3.286,2.269);
  box(11.56,1.489,.083,2.874,2.918,.128,iron);
  for(const s of both){
    box(11.56+s*.674,1.55,.188,1.272,2.68,.145,glass);
    box(11.56+s*.674,1.481,.27,1.281,.248,.041,0xc82736);
    box(11.56+s*.674,.276,.26,1.281,.115,.049,metal);
    box(11.56+s*1.401,1.49,.195,.112,2.888,.172,0x302728);
    box(11.56+s*.678,2.235,.291,1.261,.055,.041,0x483a35);
  }
  box(11.56,1.458,.279,.069,2.762,.111,wood);
  box(11.56,2.935,.256,2.912,.165,.197,iron);
  box(11.56,2.857,.383,.37,.107,.114,black);
  box(11.56,.101,.766,2.821,.041,1.143,0x464746);
  for(const x of [10.33,12.79]){
    box(x,1.494,.321,.071,.11,.028,white);
    box(x,1.494,.337,.034,.052,.016,0xbc2426);
  }
  label(11.56,3.416,2.424,3.112,1.474,'storefront','rgba(0,0,0,0)','#fff',(c,txt)=>{
    c.scale(1.92,1);
    c.lineWidth=7;c.fillStyle='#bf1530';c.strokeStyle='#fff';
    for(const [x,y,r] of [[74,61,51],[132,62,47],[181,55,37]]){
      c.beginPath();c.arc(x,y,r,0,2*pi);c.stroke();c.fill();
    }
    c.fillRect(64,27,118,63);
    txt('top!',135,58,107,'italic bold','Georgia',206);
  });
  // Nested carts have open wire sides and red grips.
  for(const x of [2.78,7.24]){
    for(let j=0;j<3;j++){
      const z=2.27+j*.384;
      box(x,.567,z,.602,.037,.493,metal);
      for(const row of [.648,.735,.825]){
        box(x,row,z+.254,.617,.022,.022,metal);
        for(const s of both)box(x+s*.296,row,z,.022,.022,.522,metal);
      }
      for(let i=-4;i<=4;i++)box(x+i*.068,.701,z+.25,.014,.254,.014,iron);
      for(const s of both){
        box(x+s*.276,.568,z+.184,.039,.791,.039,iron,0,.163);
        box(x+s*.276,.387,z-.163,.034,.415,.034,iron,0,-.34);
        box(x+s*.276,.264,z,.039,.048,.563,metal);
        for(const offset of [-.21,.21])tube(x+s*.28,.193,z+offset,.089,.059,iron,.089,0,pi/2);
      }
      box(x,.964,z+.23,.676,.063,.071,0xbc2426);
    }
  }
  // Parcel-locker banks beside the supermarket.
  for(const [x,width,col,name] of [[25.37,4.95,0xff7926,'omniva'],[28.59,1.157,0xf1f1ef,'Venipak'],[30.938,3.021,0xb7bdc1,'dpd']]){
    box(x,1.08,.676,width,2.154,.756,0x685e56);
    if(name==='omniva'){
      box(x,2.438,.758,width-.21,.085,1.236,iron);
      for(const s of both)box(x+s*1.942,2.27,.854,.053,.281,.058,iron);
    }else box(x,2.207,.748,width+.072,.093,.97,col);
    const num=Math.round(width/.467);
    for(let j=0;j<num;j++)for(let row=0;row<5;row++)
      box(x+((j+.5)/num-.5)*width,.352+row*.337,1.085,width/num-.026,.316,.072,col);
    box(x,1.986,1.081,width-.015,.326,.091,col);
    if(name==='omniva')label(x+.876,1.981,1.142,1.221,.238,name,'#f97828','#fff');
    if(name==='Venipak') {
      put(new T.PlaneGeometry(1.686,.336),x+.37,1.107,1.165,white,art(name,'#f4f4f4','#372757'),0,pi/2);
    }
    if(name==='dpd'){
      for(const s of both)box(x-.631+s*.277,1.537,1.146,.494,.802,.06,0xbd2843,0,0,s*.199);
      label(x-.894,.33,1.146,.691,.235,name,'#ccccca','#333333');
    }
    box(x,.987,1.162,.395,.633,.112,iron);
    box(x,1.097,1.242,.293,.277,.051,0x7ab5d0);
    box(x,.838,1.23,.145,.05,.058,black);
    box(x+.132,.841,1.235,.048,.046,.032,0x9bd59c);
  }
  // Rounded pharmacy, with its sign following the bend in the façade.
  const centre=L-4.264;
  put(new T.CylinderGeometry(4.264,4.264,h+.8,46),centre,(h-.8)/2,0,c);
  put(new T.CylinderGeometry(4.37,4.37,.15,46),centre,h-.022,0,iron);
  local(centre,0,-.727,()=>{
    box(0,1.315,4.265,1.639,2.671,.16,wood);
    for(const s of both)box(.383*s,1.387,4.372,.69,2.32,.055,glass);
    canopy(0,4.115,2.724,2.931,1.336);
  });
  for(const a of [-.202,.184])local(centre,0,a,()=>{
    box(0,2.542,4.246,.994,1.193,.114,wood);
    box(0,2.542,4.319,.849,1.044,.049,0xbec5be);
  });
  const band=new T.PlaneGeometry(6.212,.589,32);
  const p=band.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=p.getX(i)/4.314-.245;
    p.setXYZ(i,4.314*Math.sin(a),p.getY(i),4.314*Math.cos(a));
  }
  put(band,centre,3.601,0,white,art('MĒNESS APTIEKA','#254884','#fff',(_,text)=>{
    text('MĒNESS APTIEKA',256,71,95,'italic 600','Arial',418);
  }));
  for(const x of [16.824,17.562]){
    box(x,h+.862,-7.173,.645,1.938,.793,0x826d59,1);
    box(x,h+1.846,-7.173,.719,.097,.87,0x695a4c);
  }
  for(const s of both)local(s===1?L:0,-6.81,s*pi/2,()=>{
    window(-3.601,1.226,0,1.127,1.297,1);
    pipe(5.899,.139,h);
    box(2.718,1.257,.068,1.474,2.624,.173,0x716a60);
    box(2.718,1.257,.153,1.281,2.511,.129,0x615d53);
  });
  local(L/2,-13.612,pi,()=>{
    for(const x of [-17,-13,-10,-2,3,7,10])window(x,1.883,0,1.743,1.126);
    box(15,1.724,.031,4.38,3.469,.187,0x88857d);
    for(let i=0;i<11;i++)box(15,.257+i*.281,.143,4.27,.263,.071,0xaaa79c);
  });
  for(const [x,z] of [[11,-9],[19,-6],[27,-7]]){
    box(x,h+.21,z,1.063,.62,.948,metal);
    box(x,h+.585,z,1.287,.167,1.172,iron);
  }
}

export const sites=new Map([
  [627441594,['Aizputes iela 16',0,1,florist]],
  [627441603,['Aizputes iela 14A',5,0,corner]],
  [627441601,['Galvenā iela 1',1,2,grocery]],
]);

// ---- the shops whose walls belong to corridor.js ----
// Only what hangs and stands around their doors, on strong computers. x runs along the wall from the middle of
// the door, z out of the wall the door is in; `out` is how far that wall stands in front of the main one.
const doors=new Map([
  [659613547,(k)=>{ // Kvanta, the porch at the long store
    const {note,lamp,bin,rod,box,stand,board}=k,main=-1.7;
    note(K.HOURS,.98,1.55,.012,.32);note(K.PUSH,.36,1.35,.03,.13);note(K.CAMERA,.98,1.98,.012,.2);note(K.SALE,-1.05,1.6,.012,.42);note(K.BREAD,-1.62,1.6,.012,.42);
    box(0,2.42,.1,.6,.07,.2,0xb9bdbc);lamp(0,2.38,.1,.54,.016,.14);box(0,.02,.34,1.0,.02,.6,0x37332e);
    board(2.45,1.55,main+.03,[K.WANTED,K.CONCERT,K.POTATOES,K.STAIRNOTE,K.VACANCY]);bin(1.85,.35);
    // Lamps over the sign on the long wall.
    for(const x of [-7.6,-6.4,-5.2]){rod([x,2.75,main+.02],[x,2.92,main+.45],.013,iron);box(x,2.87,main+.5,.2,.07,.14,iron);lamp(x,2.832,main+.5,.17,.016,.11)}
    stand(-5.6,main+1.0,4,2);bin(-3.1,main+.35);
    cooler(k,-4.1,2.05,main);cooler(k,3.6,2.0,main);
  }],
  [659613549,(k)=>{ // Kvanta, the green house
    const {note,lamp,bin,rod,box,board}=k;
    note(K.HOURS,-.92,1.6,.012,.3);note(K.PUSH,.33,1.35,.10,.13);note(K.CAMERA,-.92,2.0,.012,.2);board(-2.05,1.55,.03,[K.WANTED,K.CONCERT,K.POTATOES,K.VACANCY,K.SALE]);
    for(const x of [-.75,.4,1.55]){rod([x,3.05,.02],[x,3.2,.5],.013,iron);box(x,3.15,.54,.2,.07,.14,iron);lamp(x,3.112,.54,.17,.016,.11)}
    box(0,.02,.5,.95,.02,.6,0x37332e);bin(-1.25,.4);cooler(k,-3.4,2.35,0);
  }],
  [627441602,(k)=>{ // Gaisma 2
    const {note,lamp,bin,rod,box}=k;
    note(K.HOURS,1.14,1.72,.012,.27);note(K.CAMERA,1.14,2.08,.012,.18);note(K.BREAD,-1.14,1.72,.012,.27);note(K.PULL,.2,1.4,.10,.13);note(K.PULL,-.2,1.4,.10,.13);
    for(const x of [-1.6,0,1.6]){rod([x,3.12,.05],[x,3.28,.5],.013,iron);box(x,3.23,.54,.2,.07,.14,iron);lamp(x,3.192,.54,.17,.016,.11)}
    bin(1.35,.42,0x6d4b3c);
  }]
]);
/** The outside part of an air conditioner, with its pipe. */
function cooler({box,tube,rod},x,y,z){
  box(x,y,z+.2,.8,.56,.28,0xe3e4df);tube(x-.12,y,z+.345,.21,.012,0x24282a,.21,pi/2);
  for(let i=0;i<4;i++){const a=i*pi/4;rod([x-.12+Math.cos(a)*.2,y+Math.sin(a)*.2,z+.356],[x-.12-Math.cos(a)*.2,y-Math.sin(a)*.2,z+.356],.005,metal)}
  for(const s of both)box(x+s*.28,y-.31,z+.17,.04,.05,.34,iron);rod([x+.36,y-.1,z+.03],[x+.36,y+.7,z+.03],.02,0xdad8cf);
}
function shopDoors(scene,town){
  const made=[];
  for(const b of town.buildings){
    const draw=doors.get(b.i),at=b.doorPoint;if(!draw||!at)continue;
    let best=null;
    b.p.forEach((q,i)=>{
      const o=b.p.at(i-1),dx=q[0]-o[0],dz=q[1]-o[1],l=Math.hypot(dx,dz)||1,t=Math.min(1,Math.max(0,((at[0]-o[0])*dx+(at[1]-o[1])*dz)/l/l)),d=Math.hypot(at[0]-o[0]-dx*t,at[1]-o[1]-dz*t);
      if(l>4&&(!best||d<best.d))best={d,nx:dz/l,nz:-dx/l,x:o[0],z:o[1]};
    });
    const c=b.p.reduce((s,p)=>[s[0]+p[0]/b.p.length,s[1]+p[1]/b.p.length],[0,0]);
    if((c[0]-best.x)*best.nx+(c[1]-best.z)*best.nz>0){best.nx*=-1;best.nz*=-1}
    const kit=building({maps:[],art:()=>[0,0,1,1],rng:Math.random},at,Math.atan2(best.nx,best.nz),H(...at)+(b.i===659613547?.35:0));
    draw(kit);const mesh=kit.finish();mesh.name='Veikala durvis '+b.i;scene.add(mesh);made.push(mesh);
  }
  return made;
}

export function shops(scene,town,excluded){
  const items=[],palette=finishes();
  for(const b of town.buildings){
    if(!sites.has(b.i)||excluded.has(b.i))continue;
    const [name,start,end,model]=sites.get(b.i);
    const a=b.p[start],d=b.p[end];
    const angle=Math.atan2(a[1]-d[1],d[0]-a[0]);
    const ground=H((a[0]+d[0])/2,(a[1]+d[1])/2);
    const kit=building(palette,a,angle,ground);
    model(kit,b);
    const mesh=kit.finish();
    mesh.name=name;items.push(mesh);scene.add(mesh);excluded.add(b.i);
  }
  let complete=!ultra;
  return function update(x,z){
    if(!complete){complete=true;items.push(...shopDoors(scene,town))} // by now the walls stand
    for(const m of items){
      const dist=Math.hypot(x-m.position.x,z-m.position.z);
      m.visible=dist<449;
      m.castShadow=dist<137;
    }
  };
}
