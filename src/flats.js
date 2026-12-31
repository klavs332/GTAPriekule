// Separate treatments for mapped housing estates. No photographs are
// embedded. Window spacing, apartment details and paint wear are inferred.
import * as T from 'three';
import {handOver} from './memory.js';
import {litWindow,paneNumber} from './night.js';
import {townFinish} from './facade-light.js';
import {H} from './height.js';
import {ultra} from './device.js';
import {seldom} from './seldom.js';
import {lookAt} from './picture-level.js';
import {bySize} from './by-size.js';
import {indexOf,numbers,release} from './number-list.js';
import {vertexNormals} from './quick-shapes.js';
import {onWall,sharedFace} from './shared-corners.js';
import {festive} from './season.js';
import * as K from './surfaces.js';
import {tileSheet} from './tile-sheet.js';
import {kit,blockMaterial} from './block-kit.js';
import {houses as silicate} from './block-silicate.js';
import {houses as house5} from './block-5.js';
import {houses as house5B} from './block-5b.js';
import {houses as house7} from './block-7.js';
import {houses as house7A} from './block-7a.js';
import {houses as house11} from './block-11.js';

/** The blocks on Liepājas iela, each built after the real house. The rest follow the general model below. */
export const houses=new Map([silicate,house5,house5B,house7,house7A,house11].flat().map(h=>[h.id,h]));
const {rich}=K;

// OSM way, current street number, storeys, staircases, entrance side
// relative to the OSM long axis, masonry, courtyard rail colour.
// The former Dārza 16 and both Dārza 18 wings are now on Smilšu iela.
export const blocks = new Map([
  [627441583,['1',  3,4, 1,0xe3dbca,0x697b76]],
  [627441582,['3',  3,4, 1,0xdedacc,0x637b87]],
  [627441579,['5',  3,4,-1,0xe5ded1,0x95584b]],
  [627441576,['5A', 3,2, 1,0xe9e0ca,0x798c79]],
  [627441577,['5B', 3,6,-1,0xd9d3c5,0xa36954]],
  [627441584,['7',  3,4, 1,0xe5dac4,0x826055]],
  [627441578,['7A', 3,3,-1,0xd9d7c8,0x637f7c]],
  [627441588,['11A',2,2, 1,0xd7d1be,0x707d76]],
  [627441587,['11B',3,2,-1,0xbd674d,0x677a83]],
  [654335476,['1',  5,2,-1,0xbe7860,0x667572]],
  [654335481,['1',  5,2, 1,0xba7057,0x746e64]],
  [654335486,['3',  5,3,-1,0xe0d5bf,0x75837a]],
  [654335461,['5',  3,2, 1,0xd8cebc,0x57736d]],
  [654335469,['5A', 3,2,-1,0xd9cbb6,0x667582]]
]);

for(const [id,[number]] of blocks)K.plates.push([id>650000000?'Smilšu':'Liepājas',number]);

function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

let made;
/** The material of all blocks of flats: one canvas with sixteen finishes, see centre-kit.js for their numbers. */
export const flatFinish=()=>made??=rich?K.surfaces():finishes();
// Original procedural materials. The canvas is shared by all the estates.
function finishes(){
  const {sheet,c,g,put}=tileSheet(1024,1024,256),r=random(1994);
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  function grad(y,h,...colors){
    const fill=g.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>fill.addColorStop(i/(colors.length-1),v));
    return fill;
  }
  for(let id=0;id<16;id++){
    g.save();g.translate(8,8);rect(-8,-8,256,256,'white');
    g.beginPath();g.rect(0,0,240,240);g.clip();
    if(id===1){
      rect(0,0,240,240,'#aba8a1');
      for(let j=0;j<24;j++)for(let i=-1;i<8;i++){
        const x=i*30+(j%2)*15,y=j*10;
        const c=209+r()*43;
        rect(x,y,28.9,8.9,'rgb('+c+','+(c-r()*7)+','+(c-r()*12)+')');
        rect(x,y,29,1,'#ffffff6f');rect(x,y+8,29,1,'#574c4339');
      }
    }else if(id===2||id===15){
      rect(0,0,240,240,'#e7e5df');
      for(let i=0;i<800;i++){
        const x=r()*240,y=r()*240,w=1+r()*12,h=1+r()*17;
        rect(x,y,w,h,grad(y,h,'#4e493308','#4a413201'));
      }
      if(id===15){
        for(let i=0;i<75;i++){
          const h=12+180*r();
          rect(240*r(),0,1+r()*7,h,grad(0,h,'#65553927','#61533300'));
        }
        rect(0,0,240,240,grad(0,240,'#7665494a','#a4a4a214','#6b655f08','#514b3c58'));
      }
    }else if(id===3){
      for(let x=0;x<240;x+=12){
        const a=g.createLinearGradient(x,0,x+12,0);
        for(const [k,col] of [[0,'#a8a8a6'],[.47,'#ffffff'],[1,'#a8a8a6']])a.addColorStop(k,col);
        rect(x,0,12,240,a);
      }
      for(let y=0;y<240;y+=120)rect(0,y,240,5,grad(y,5,'#34291944','#34291900'));
    }else if(id>=4&&id<=10){
      // Changing sash divisions, voile, blinds and reflected tree lines.
      const frame=id===9?'#8f7155':id===10?'#716d64':'#f9f8ef';
      rect(0,0,240,240,'#504c43');rect(3,3,234,234,frame);
      rect(11,12,218,216,grad(12,216,'#192831','#59768c','#8499a3','#394442','#233242'));
      for(let i=0;i<160;i++){
        const x=12+r()*211,y=134+22*Math.sin(x*.087)+35*r();
        rect(x,y,5,227-y,'#16292055');
      }
      if(id===6||id===8||id===10){
        const end=id===6?79:id===8?176:214;
        for(let y=12;y<end;y+=5){
          rect(11,y,218,5,'#8a857a');rect(11,y,218,3.8,'#dcd7ca');
        }
      }else if(id!==5){
        for(let y=13;y<228;y++){
          const w=(id===7?62:29)+10*Math.sin(y*.025);
          rect(12,y,w,1,'#edecdc98');rect(228-w,y,w,1,'#edecdc92');
        }
        for(let i=0;i<4;i++)for(let x of [13+i*5,224-i*5])rect(x,14,2,211,'#fff6dd55');
        for(let i=0;i<55;i++){
          const x=168+r()*43,y=198+r()*20;
          rect(x,y,4,222-y,'#415332b6');
        }
        rect(174,217,27,10,'#934b33');
      }
      for(const x of (id===5||id===8||id===9?[75,164]:[id===7?93:122])){
        rect(x-7,7,14,224,'#322c269b');rect(x-5,7,10,224,frame);
      }
      if(id===9||id===10||id===4){
        rect(8,69,224,11,'#3b342998');rect(8,69,224,8,frame);
      }
      rect(0,0,240,240,grad(0,240,'#0e111966','#23242006','#0000'));
      rect(5,232,230,4,'#aea794');
    }else if(id===11){
      rect(0,0,240,240,'#e2dfd8');
      for(let x=0;x<240;x+=12){rect(x,0,2,240,'#969288');rect(x+2,0,2,240,'#fff')}
      rect(0,0,240,240,grad(0,240,'#44332e64','#9b938409','#44383048'));
    }else if(id===12||id===13){
      const col=id===12?'#415556':'#7b5541';
      rect(0,0,240,240,'#302d29');rect(4,4,232,234,col);
      for(const [x,w] of [[12,141],[162,66]]){
        rect(x,10,w,135,'#20272b');
        rect(x+4,13,w-8,128,grad(13,128,'#21313e','#566573','#1a2628'));
        rect(x,150,w,79,'#15161688');rect(x+4,153,w-8,73,col);
      }
      if(id===12)for(let y=32;y<145;y+=20)rect(12,y,216,3,col);
      rect(132,111,8,34,'#c7c3b4');rect(130,113,6,30,'#a29b90');
    }else if(id===14){
      let n=0;
      for(const [id,[number]] of blocks){
        const x=(n%4)*60,y=(n>>2)*60;
        rect(x,y,60,60,'#193f61');rect(x+3,y+3,54,54,'#eaece6');rect(x+5,y+5,50,50,'#193f61');
        g.fillStyle='white';g.textAlign='center';g.font='bold 11px Arial';
        g.fillText(id>650000000?'Smilšu':'Liepājas',x+30,y+17,46);
        g.font='bold 33px Arial';g.fillText(number,x+30,y+48,46);
        n++;
      }
    }
    if(id===1||id===2||id===3||id===15||id===11){
      for(let i=0;i<13500;i++)rect(r()*240,r()*240,1+r(),1.1,r()<.5?'#3e2d2429':'#ffffff53');
    }
    g.restore();
    for(let d of [0,248]){
      g.drawImage(c,d?8:240,8,8,240,d,8,8,240);
      g.drawImage(c,0,d?8:240,256,8,0,d,256,8);
    }
    put((id&3)*256,(id>>2)*256);
  }
  const map=handOver(new T.CanvasTexture(sheet));map.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=s=>{
    s.vertexShader='attribute float tile; varying float surface; flat varying float pane;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nsurface=tile;pane='+paneNumber+';');
    s.fragmentShader='varying float surface; flat varying float pane;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 uv0=vMapUv*vec2(1.,-1.);
      vec2 ratio=uv0*(240./1024.);
      float slot=floor(surface+.5);
      vec2 origin=vec2(mod(slot,4.),3.-floor(slot/4.));
      vec2 coord=origin*.25+(8.+240.*fract(uv0))/1024.;
      diffuseColor*=${lookAt('map','coord','clamp(dFdx(ratio),-.007,.007)','clamp(dFdy(ratio),-.007,.007)')};
      vec2 glass=abs(fract(uv0)-.5);
      bool window=slot>3.5&&slot<10.5&&max(glass.x,glass.y)<.45;`).replace('#include <emissivemap_fragment>',litWindow('pane','window?1.:0.'));
  };
  return townFinish(material,{key:'flats',uv:'uv0',
    tap:p=>`textureGrad(map,origin*.25+(8.+240.*fract(${p}))/1024.,clamp(gx*(240./1024.),-.007,.007),clamp(gy*(240./1024.),-.007,.007))`,
    depth:'slot<.5||slot>3.5&&slot<10.5||slot>11.5&&slot<14.5?0.:slot<1.5?.014:slot<2.5?.010:slot<3.5?.022:.010',
    glass:'window?1.:0.',tilt:'pane',metal:'slot>2.5&&slot<3.5?1.:0.',grime:'slot<2.5||slot>14.5?.24:0.'});
}

const chalk=0xefe9dc,cement=0xb2aba1,iron=0x505456,black=0x343b3c;
const colours=new Map();
// On computers the same faces are dressed with the surfaces of surfaces.js, laid on in metres. The numbers
// of the old picture are translated: [surface, repeats a metre].
const skins=[[K.PAINT],[K.SILICATE],[K.PANEL],[K.WAVES],...Array(7).fill([K.PAINT]),[K.SHEET,2.4],[K.PLANKS],[K.PLANKS],[K.PLATES],[K.CONCRETE]].map(([s,k=1])=>[s,k*K.perMetre(s)]);
function richGeometry(){
  const pos=[],surf=[],rgb=[],cell=[],index=[],color=new T.Color();
  /** `id` is a number of the old picture, a surface as {s,scale,glow}, or the four numbers of a pane. */
  function face(p,col,id=0,gain=1){
    const k=pos.length/3,[a,b,c]=p,pane=Array.isArray(id)?id:null;
    let c0=colours.get(col);if(!c0){c0=new T.Color(col);colours.set(col,c0)}
    const nx=Math.abs((b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1])),ny=Math.abs((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])),nz=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));
    const [s,scale]=pane?[0,1]:typeof id==='object'?[id.s,(id.scale||1)*K.perMetre(id.s)]:skins[id],glow=typeof id==='object'&&!pane?Math.round(255*(id.glow||0)):0;
    for(const [x,y,z,u=.5,v=.5,ao=1] of p){
      pos.push(x,y,z);
      if(pane)surf.push(u*pane[1]/40,(1-v)*pane[2]/40);
      else if(s===K.PLATES||s===K.PRINTS)surf.push(u,1-v);
      else if(ny>nx&&ny>nz)surf.push(x*scale,z*scale);
      else surf.push((nx>nz?z:x)*scale,y*scale);
      cell.push(...(pane||[s,0,0,glow]));
      const m=255*gain*ao;rgb.push(Math.min(255,c0.r*m),Math.min(255,c0.g*m),Math.min(255,c0.b*m));
    }
    index.push(k+1,k+2,k);if(p.length===4)index.push(k+2,k+3,k);
  }
  function finish(){
    const geo=new T.BufferGeometry();geo.setIndex(index);
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Uint8BufferAttribute(rgb,3,true));
    geo.setAttribute('surf',new T.Float32BufferAttribute(surf,2));
    geo.setAttribute('cell',new T.Uint8BufferAttribute(cell,4));
    geo.computeVertexNormals();return geo;
  }
  return {face,finish};
}
function geometry(){
  if(rich)return richGeometry();
  const pos=numbers(),uv=numbers(),rgb=numbers(Uint8Array),tile=numbers(Uint8Array),index=numbers(Uint32Array);
  function face(p,col,id=0,gain=1){
    const k=tile.length;
    let c=colours.get(col);
    if(!c){c=new T.Color(col);colours.set(col,c)}
    for(let i=0;i<p.length;i++){
      const q=p[i];
      pos.three(q[0],q[1],q[2]);uv.two(q[3]??.5,q[4]??.5);tile.one(id);
      const m=255*gain*(q[5]??1);
      rgb.three(Math.round(c.r*m),Math.round(c.g*m),Math.round(c.b*m));
    }
    index.three(k+1,k+2,k);
    if(p.length===4)index.three(k+2,k+3,k);
  }
  function finish(){
    const geo=new T.BufferGeometry();
    geo.setIndex(indexOf(index));
    geo.setAttribute('position',pos.attribute(3));
    geo.setAttribute('color',rgb.attribute(3,true));
    geo.setAttribute('uv',uv.attribute(2));
    geo.setAttribute('tile',tile.attribute(1));
    vertexNormals(geo);
    return geo;
  }
  return {face,finish};
}
/**
 * The faces of the blocks that are built one by one, see centre-kit.js. They name their surfaces by the numbers of
 * the old picture. On computers a window among them becomes a pane with a room behind it, and a door gets boards and glass.
 */
export function blockGeometry(){
  const g=geometry();if(!rich)return g;
  const n=new T.Vector3(),s=new T.Vector3(),t=new T.Vector3(),mixed=new T.Color(),own=new T.Color();
  const tinted=(col,by)=>mixed.set(col).multiply(own.set(by)).getHex();
  function glass(p,col,kind,split){
    const [a,b,c]=p;n.crossVectors(s.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]),t.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]));
    const l=Math.hypot(n.x,n.z)||1,along=p.map(q=>(q[0]*n.z-q[2]*n.x)/l),from=Math.min(...along),low=Math.min(...p.map(q=>q[1]));
    const w=Math.max(...along)-from,h=Math.max(...p.map(q=>q[1]))-low;if(w<.02||h<.02)return;
    const dice=Math.sin(a[0]*12.99+a[1]*4.1+a[2]*78.23)*43758.5;
    g.face(p.map((q,i)=>[q[0],q[1],q[2],(along[i]-from)/w,1-(q[1]-low)/h,1]),col,K.paneCell(w,h,kind,K.sashes(...split(w)),dice-Math.floor(dice)));
  }
  function face(p,col,id=0,gain=1){
    if(id===2)return g.face(p,col,{s:K.PLASTER},gain);
    if(id>=4&&id<=10)return glass(p,tinted(col,id===9?0x8f7155:id===10?0x716d64:0xf4f5f3),id===10?K.DARK:K.HOME,w=>[w<.8?1:id===5||id===8||id===9&&w>1.5?3:2,id===4||id===9?1:0]);
    if((id===12||id===13)&&p.length===4){
      const [a,b,c,d]=p,at=(u,v)=>[0,1,2].map(i=>(a[i]*(1-u)+b[i]*u)*(1-v)+(d[i]*(1-u)+c[i]*u)*v),part=(u,v,U,V)=>[at(u,v),at(U,v),at(U,V),at(u,V)];
      const leaf=tinted(col,id===12?0x5d7577:0x9a6e58);
      for(const q of [[0,0,1,.42],[0,.94,1,1],[0,.42,.09,.94],[.60,.42,1,.94]])g.face(part(...q),leaf,13,gain);
      return glass(part(.09,.42,.60,.94),leaf,K.STAIRS,()=>[1,0]);
    }
    g.face(p,col,id,gain);
  }
  return {face,finish:g.finish};
}

// Wall-local coordinates: x runs from left to right, z projects outward.
function side(face,x,z,dx,dz){
  const p=(u,y,v=0,s=.5,t=.5,k=1)=>[x+dx*u-dz*v,y,z+dz*u+dx*v,s,t,k],four=sharedFace(4);
  function panel(a,b,y,h,d,col,id=0,gain=1,s=.003,t=.003,w=.994,v=.994){
    onWall(four[0],x,z,dx,dz,a,y,d,s,t+v);onWall(four[1],x,z,dx,dz,b,y,d,s+w,t+v);
    onWall(four[2],x,z,dx,dz,b,y+h,d,s+w,t);onWall(four[3],x,z,dx,dz,a,y+h,d,s,t);
    face(four,col,id,gain);
  }
  /** The side of a box from (a,v) to (b,V), or its top or bottom when it lies at one height. */
  function flank(a,v,b,V,y,Y,col,id,gain){
    onWall(four[0],x,z,dx,dz,a,y,v);onWall(four[1],x,z,dx,dz,b,y,V);onWall(four[2],x,z,dx,dz,b,Y,V);onWall(four[3],x,z,dx,dz,a,Y,v);
    face(four,col,id,gain);
  }
  function lid(a,b,v,V,y,col,id,gain){
    onWall(four[0],x,z,dx,dz,a,y,v);onWall(four[1],x,z,dx,dz,b,y,v);onWall(four[2],x,z,dx,dz,b,y,V);onWall(four[3],x,z,dx,dz,a,y,V);
    face(four,col,id,gain);
  }
  function box(u,y,v,w,h,d,col,id=0,all=false){
    const a=u-w/2,b=u+w/2,V=v+d,Y=y+h;
    panel(a,b,y,h,V,col,id);
    const edge=rich?id:0;
    flank(a,v,a,V,y,Y,col,edge,.81);
    flank(b,V,b,v,y,Y,col,edge,.81);
    lid(a,b,V,v,Y,col,edge,1);
    if(all){
      flank(b,v,a,v,y,Y,col,0,1);
      lid(a,b,v,V,y,col,0,.56);
    }
  }
  /** A round bar from one point to another, u to the right, y up and v out of the wall. */
  function rod(u0,y0,v0,u1,y1,v1,r,col,id=0,n=5){
    const d=new T.Vector3(u1-u0,y1-y0,v1-v0).normalize(),a=new T.Vector3(Math.abs(d.y)>.9?1:0,Math.abs(d.y)>.9?0:1,0).cross(d).normalize(),b=d.clone().cross(a);
    const at=(i,u,y,v)=>{const q=i/n*2*Math.PI,s=Math.sin(q)*r,c=Math.cos(q)*r;return p(u+a.x*c+b.x*s,y+a.y*c+b.y*s,v+a.z*c+b.z*s)};
    for(let i=0;i<n;i++)face([at(i,u0,y0,v0),at(i+1,u0,y0,v0),at(i+1,u1,y1,v1),at(i,u1,y1,v1)],col,id);
  }
  /** A round plate that looks out of the wall. */
  function disc(u,y,v,r,col,id=0,n=12){
    for(let i=0;i<n;i++){const q=i/n*2*Math.PI,w=(i+1)/n*2*Math.PI;face([p(u,y,v),p(u+Math.cos(q)*r,y+Math.sin(q)*r,v),p(u+Math.cos(w)*r,y+Math.sin(w)*r,v)],col,id)}
  }
  return {p,panel,box,rod,disc};
}

function model(b,spec,material,plaque){
  const [number,levels,stairs,entry,tint,rail]=spec;
  // Red walls carry their own brick pattern on computers and need less colour under it.
  const wall=rich&&(tint>>16)>1.5*(tint&255)?new T.Color(tint).lerp(new T.Color(0x84746c),.72).getHex():tint;
  const concrete=b.cad?.wall==='panel'||(!b.cad?.wall&&(number==='11B'||number==='7A'));
  const high=levels===5;
  const r=random(b.i),choose=a=>a[Math.floor(r()*a.length)];
  const {face,finish}=geometry();
  const height=b.fit?.ridge??b.measure?.height??(levels*2.9+1.6);
  const pitch=Math.max(0,height-(b.fit?.eaves??b.measure?.eaves??height));
  const metal=b.roofColor?(b.roofColor[0]<<16)+(b.roofColor[1]<<8)+b.roofColor[2]:0x777e81;
  const ca=Math.cos(b.a),sa=Math.sin(b.a);
  const terrain=([u,,v])=>H(b.x+u*ca-v*sa,b.z+u*sa+v*ca);
  const heights=b.p.map(([x,z])=>H(x,z)),hi=Math.max(...heights),lo=Math.min(...heights);
  const grade=Math.max(hi-.72,H(b.x,b.z));
  const top=grade+height-pitch-.18;
  const floor=grade+Math.max(.43,Math.min(1.13,top-grade-levels*2.87-.42));
  const step=(top-floor-.32)/levels;
  const base=lo-.8;
  const masonry=concrete?2:wall!==tint?{s:K.CLAY}:1,band=high?0xb7b0a5:0xb89c7e;

  function front(f,L,n,isEntry,end=false){
    const {p,box,panel,rod,disc}=f;
    const left=-L/2,right=L/2;
    const garrison=high&&number==='1';
    const entrySide=garrison&&isEntry&&!end;
    const finishTone=entrySide?0xd4cfc3:wall;
    function brick(a,b,y,Y,shade=1,col=finishTone){
      if(b-a<.0005||Y-y<.0005)return;
      const m=concrete?3.15:2.13;
      panel(a,b,y,Y-y,0,col,entrySide&&col===finishTone?2:masonry,shade,a/m,(top-Y)/m,(b-a)/m,(Y-y)/m);
    }
    panel(left,right,base,floor-base,0,cement,15,.8,0,0,L/3,.99);
    box(0,floor-.085,0,L,.085,.064,cement);
    for(let i=0;i<Math.floor(L/6.2);i++){
      const u=left+3.1+i*6.2;
      if(terrain(p(u,0))>floor-.42)continue;
      panel(u-.36,u+.36,floor-.43,.26,.02,black);
      for(const h of [.22,.29,.36])panel(u-.36,u+.36,floor-h,.019,.04,iron);
    }
    /** Rain runs off both ends of a sill or a slab and leaves a dark mark on the wall under it. */
    function drips(l,t,from,to,strength=.24){
      if(!ultra)return;
      const dark=1-strength*(.5+r()),m=from-(from-to)*(.45+.5*r());
      for(const [u,s] of [[l,1],[t,-1]]){
        const w=.10+.16*r();
        // The same wall once more, a little in front: only the shade differs, and it fades out at the edges.
        for(const e of [-1,1])face([p(u+Math.min(0,e*w),m,.004,0,0,1),p(u+Math.max(0,e*w),m,.004,0,0,1),p(u+Math.max(0,e*w),from-.03,.004,0,0,e>0?1:dark),p(u+Math.min(0,e*w),from-.03,.004,0,0,e<0?1:dark)],finishTone,entrySide?2:masonry);
      }
    }
    // Break the brick courses at each opening to give the glazing depth,
    // keeping the brick bond continuous across adjoining strips of wall.
    /** Glass with a room behind it. New plastic windows are white, the old wooden ones have a vent and worn paint. */
    function pane(l,t,y,h,d,id,gain=1,kind){
      const w=t-l,old=id===4||id===10||id===9,stairs=id===9&&kind===undefined;
      const count=w>2.6?4:w>1.9?3:w>1.05?2:1;
      const tone=old?choose([0xd9d2c0,0xc9bda6,0x8b6a4c,0xb9b4a6,0x7d5b3e]):choose([0xf4f5f3,0xf4f5f3,0xeceff0,0xf4f5f3,0x6b4a33]);
      panel(l,t,y,h,d,tone,K.paneCell(w,h,kind??(stairs?K.STAIRS:K.HOME),K.sashes(count,stairs?2:old?1:0),r()),Math.max(.8,gain),0,0,1,1);
    }
    function opening(a,b,y,Y,x,w,sill,h,id,gain=1,clad=finishTone){
      const l=x-w/2,t=x+w/2,H=sill+h,d=-.164;
      brick(a,l,y,Y,gain,clad);brick(t,b,y,Y,gain,clad);
      brick(l,t,y,sill,gain,clad);brick(l,t,H,Y,gain,clad);
      if(rich&&sill-y>.4)drips(l,t,sill,y);
      face([p(l,sill),p(l,sill,d),p(l,H,d),p(l,H)],clad,0,.57);
      face([p(t,sill,d),p(t,sill),p(t,H),p(t,H,d)],clad,0,.61);
      face([p(l,H,d),p(t,H,d),p(t,H),p(l,H)],clad,0,.42);
      face([p(l,sill),p(t,sill),p(t,sill,d),p(l,sill,d)],cement);
      if(rich)pane(l,t,sill,h,d,id,gain);
      else panel(l,t,sill,h,d,choose([0xf9f8ef,0xe5edee,0xffffff,0xeee7d9]),id,gain);
      box(x,sill-.052,0,w+.123,rich?.022:.05,.09,rich?0x8d9294:cement);
      panel(l-.072,t+.072,H,.085,.012,cement,2,.92);
      if(gain>.75&&r()<.064){
        const tx=x+.14;
        box(tx,sill-.083,0,.77,.028,.25,iron,0,true);
        box(tx,sill-.05,.024,.715,.139,.2,0x9a5940);
        for(let i=0;i<13;i++)box(tx+(r()-.5)*.69,sill+.081,.042+r()*.13,
          .056,.037+.101*r(),.05,choose([0x47542a,0x327338,0x849749,0xb02c29,0xf3cdc7]));
      }
    }
    function entrance(u,w){
      const g=terrain(p(u,0,.9));
      const y=Math.min(floor-.045,g+.22);
      const doorTop=Math.min(floor+1.95,y+2.32);
      const d=Math.min(w*.79,1.64);
      if(rich)frontDoor(u,y,d,doorTop-y);else panel(u-d*.5,u+d*.5,y,doorTop-y,.105,0xffffff,high?13:12);
      for(const s of [-1,1]){
        box(u+s*(d/2+.116),y,.04,.235,doorTop-y+.1,.44,band,2);
        box(u+s*(d/2+.116),y-.09,.02,.262,.245,.47,cement);
      }
      box(u,doorTop,0,d+.88,.18,1.36,cement,15,true);
      box(u,doorTop+.18,.02,d+.94,.046,1.39,iron,0,true);
      box(u,doorTop-.12,.6,.35,.095,.15,chalk,0,true);
      const gap=Math.max(.15,y-g);
      const count=Math.max(1,Math.min(6,Math.round(gap/.148)));
      for(let j=0;j<count;j++){
        const h=y-j*gap/count,run=.83+j*.26;
        const foot=terrain(p(u,0,run))-.28;
        box(u,foot,.02,d+.69,h-foot,run,cement,15);
      }
      panel(u+d/2+.36,u+d/2+.92,y+1.47,.56,.05,0xffffff,14,1,
        plaque%4*.25+.002,Math.floor(plaque/4)*.25+.002,.246,.246);
      if(rich)return porch(u,y,d,doorTop,gap,g);
      box(u-.59,y+.88,.106,.12,.29,.043,black);
      panel(u-.64,u-.55,y+1.04,.071,.15,cement);
    }
    /** The leaf with a small window, glass beside and above it, a handle and a lock with buttons. */
    function frontDoor(u,y,d,h){
      const left=u-d/2,leaf=Math.min(d,1.02),tall=Math.min(h-.06,2.06),steel=r()<.62,tone=steel?choose([0x4d5a57,0x5b4a3c,0x6d7376,0x3f4d5e]):choose([0x7a5236,0x8a6243,0x5f4632]);
      box(u,y,-.02,d,h,.05,0x2c2b29);
      const x=left+leaf/2;box(x,y+.03,.03,leaf-.05,tall,.06,tone,steel?0:12);
      if(steel)for(const e of [.18,1.12])box(x,y+e,.09,leaf-.28,.7,.012,tone);
      panel(x-.13,x+.15,y+1.36,.42,.105,tone,K.paneCell(.28,.42,K.STAIRS,0,r()),.8,0,0,1,1);
      rod(x+leaf/2-.13,y+.86,.15,x+leaf/2-.13,y+1.24,.15,.013,0xc6c9c8);
      for(const e of [.88,1.22])rod(x+leaf/2-.13,y+e,.08,x+leaf/2-.13,y+e,.15,.009,0xc6c9c8,0,4);
      box(x,y+tall-.04,.09,.3,.05,.05,0x8d9294);
      if(d-leaf>.25)panel(left+leaf+.02,u+d/2-.02,y+.32,tall-.32,.04,tone,K.paneCell(d-leaf-.04,tall-.32,K.STAIRS,0,r()),.9,0,0,1,1);
      if(h-tall>.22)panel(left+.03,u+d/2-.03,y+tall+.06,h-tall-.1,.04,tone,K.paneCell(d-.06,h-tall-.1,K.STAIRS,1,r()),.9,0,0,1,1);
    }
    /** What hangs and stands by the door: lamp, bells, papers, a mat, a rail beside the steps. */
    function porch(u,y,d,over,gap,ground){
      const post=u+d/2+.116;
      box(post,y+1.28,.48,.13,.21,.03,0x6f7678);for(let i=0;i<9;i++)box(post-.032+i%3*.032,y+1.32+(i/3|0)*.045,.51,.018,.026,.006,0xd8dbda);
      box(u-d/2-.116,y+1.42,.48,.2,.28,.012,0xf4f2ea);panel(u-d/2-.212,u-d/2-.02,y+1.43,.26,.494,0xffffff,{s:K.PRINTS},1,(K.STAIRNOTE%4+.02)/4,((K.STAIRNOTE>>2)+.02)/4,.24,.24);
      box(u,y+.004,.62,d*.62,.018,.42,0x3c3832,2);
      // The lamp under the canopy burns at night.
      box(u,over-.07,.42,.24,.07,.18,0x8b8f8e);box(u,over-.12,.44,.2,.05,.14,0xfff1d2,{s:K.PAINT,glow:1},true);
      // Damp and moss on the edge of the slab, felt on its top.
      box(u,over+.19,.03,d+.9,.03,1.35,0x4b4a48,{s:K.FELT});
      if(!ultra)return;
      for(const s of [-1,1]){const x=u+s*(d/2+.2);rod(x,over-.62,.02,x,over-.02,1.05,.022,iron);}
      if(gap>.3)for(const s of [-1,1]){
        const x=u+s*(d/2+.3),z=.9+Math.min(6,Math.round(gap/.148))*.26;
        rod(x,y,.62,x,y+.92,.62,.02,iron);rod(x,ground-.05,z,x,ground+.92,z,.02,iron);rod(x,y+.92,.5,x,ground+.92,z+.12,.022,iron);rod(x,y+.5,.62,x,ground+.5,z,.012,iron);
      }
      // A board with papers on the wall beside the door.
      if(r()<.8){
        const x=u-d/2-.82;box(x,y+1.02,.01,.86,.66,.05,0x6d5a46,12);panel(x-.39,x+.39,y+1.06,.58,.062,0xd9cfb8);
        for(const [i,k] of [K.WANTED,K.CONCERT,K.POTATOES,K.HOURS2].entries()){if(r()<.22)continue;const a=x-.36+i%2*.38,b=y+1.08+(i>>1)*.29;panel(a,a+.3,b,.25,.068,0xffffff,{s:K.PRINTS},1,(k%4+.02)/4,((k>>2)+.02)/4,.24,.24)}
      }
    }
    /** The outside part of an air conditioner on its bracket. */
    function cooler(x,y){
      box(x,y,.12,.78,.54,.27,0xe4e4df,0,true);disc(x-.13,y+.27,.392,.21,0x2b2e30);
      for(let i=0;i<4;i++)rod(x-.33,y+.12+i*.1,.4,x+.07,y+.12+i*.1,.4,.006,0xc9ccca,0,4);
      for(const s of [-.26,.26])box(x+s,y-.05,.0,.04,.05,.42,iron);
      rod(x+.36,y+.1,.02,x+.36,y+.95,.02,.018,0xdcd9cf);
    }
    function balcony(u,y,w,solid){
      const full=concrete||high;
      const depth=full?1.32:1.04;
      const tone=r()<.66?rail:choose([0xacb0ae,0xa5aaa0,0x887661,0x918575]);
      box(u,y-.108,0,w,.137,depth,cement,15,true);
      for(const s of [-1,1]){
        const x=u+s*(w/2-.07);
        box(x,y,.012,.121,full?step-.06:1.01,depth-.08,full?wall:tone,full?masonry:11,true);
      }
      if(rich)return balconyFront(u,y,w,depth,tone,solid);
      box(u,y+.08,depth-.115,w-.16,.816,.073,tone,11,true);
      box(u,y+.97,depth-.12,w-.1,.042,.083,iron,0,true);
      for(let j=0;j<=4;j++)box(u+(j/4-.5)*(w-.25),y+.035,depth-.044,.027,.94,.033,iron);
      if(solid){
        panel(u-w/2+.107,u+w/2-.107,y+1.013,step-1.144,depth-.093,0xd3d9d4,choose([5,8,9]));
        box(u,y+1.01,depth-.14,.052,step-1.114,.078,chalk);
      }else if(r()<.34){
        const x=u+.42;
        box(x,y+.827,depth-.025,.79,.146,.19,0x905440,0,true);
        for(let i=0;i<11;i++)box(x+(r()-.5)*.81,y+.965,depth+.025,.081,.05+.1*r(),.085,
          choose([0x47542a,0x74843a,0xab3430,0xe4a743]));
      }
    }
    /** Every tenant has dressed the railing in another way: sheet, boards, bars or glass up to the ceiling. */
    function balconyFront(u,y,w,depth,tone,closed){
      const front=depth-.115,kind=r(),bars=kind<.2&&!closed,boards=kind>.88,l=u-w/2+.08,t=u+w/2-.08;
      if(bars){
        for(let i=0,n=Math.round((w-.16)/.125);i<=n;i++){const x=l+(t-l)*i/n;rod(x,y+.05,front+.03,x,y+.96,front+.03,.009,tone,0,4)}
        rod(l,y+.12,front+.03,t,y+.12,front+.03,.013,tone,0,4);
      }else box(u,y+.08,front,w-.16,.816,.05,boards?choose([0x8a6a48,0x74583c,0x9d8563]):tone,boards?12:kind>.72?0:11,true);
      box(u,y+.955,front-.012,w-.1,.05,.09,bars?tone:choose([0x5c5f60,0x6f5136,0x5c5f60]),0,true);
      if(!bars)for(let j=0;j<=4;j++)box(u+(j/4-.5)*(w-.25),y+.035,front+.05,.027,.94,.02,iron);
      // Rust and rain on the edge of the slab.
      if(ultra)for(let i=0;i<4;i++){const x=l+(t-l)*r(),k=.05+r()*.12;face([p(x-k,y-.106,depth+.004,0,0,.62),p(x+k,y-.106,depth+.004,0,0,.62),p(x+k,y+.028,depth+.004),p(x-k,y+.028,depth+.004)],0xa59a8b,15)}
      if(full()||w>3)drips(u-w/2+.05,u+w/2-.05,y-.12,y-1.5,.2);
      if(closed){
        const h=step-1.144,tone=choose([0xf2f3f1,0xf2f3f1,0x7b5637,0xb9bcbb]),n=choose([3,4,4]);
        panel(l,t,y+1.013,h,front+.03,tone,K.paneCell(t-l,h,K.LOGGIA,K.sashes(n,choose([0,0,2])),r()),1,0,0,1,1);
        for(const s of [-1,1]){const x=u+s*(w/2-.0),q=[p(x,y+1.013,.02,s>0?1:0,1),p(x,y+1.013,front,s>0?0:1,1),p(x,y+1.013+h,front,s>0?0:1,0),p(x,y+1.013+h,.02,s>0?1:0,0)];if(!full())face(q,tone,K.paneCell(front,h,K.LOGGIA,K.sashes(2),r()))}
        if(!full())box(u,y+1.01+h,0,w,.05,depth,0x6b6f70,0,true);
        return;
      }
      if(!ultra)return;
      const life=r();
      if(life<(festive?.08:.30)){ // washing on two lines
        for(const z of [front-.18,front-.44])rod(l,y+1.62,z,t,y+1.62,z,.004,0xd9d6cc,0,3);
        for(let x=l+.12;x<t-.35;){
          const long=.35+r()*.5,wide=.26+r()*.34,z=r()<.6?front-.18:front-.44,col=choose([0xf0efe9,0xdfe5ea,0x8c3440,0x3f5a78,0xcfc6a8,0x55606a,0xa9b9a4,0xe6cfd2]);
          face([p(x,y+1.62-long,z+.02),p(x+wide,y+1.62-long*(.94+.08*r()),z-.015),p(x+wide,y+1.622,z),p(x,y+1.622,z)],col,{s:K.PLASTER});
          x+=wide+.04+r()*.16;
        }
      }else if(life<.52){ // a flower box
        const x=u+(r()-.5)*(w-1.2);box(x,y+.80,front+.055,.86,.16,.17,choose([0x8b5a3c,0x5d6b52,0xd9d4c6]),0,true);
        for(let i=0;i<(festive?9:26);i++){const a=x+(r()-.5)*.84,b=y+.95+r()*.2-(r()<.3?.2:0),c=front+.07+r()*.19,s=.035+r()*.05,m=r()*3;
          face([p(a-s*Math.cos(m),b-s,c-s*Math.sin(m)),p(a+s*Math.cos(m),b-s*.6,c+s*Math.sin(m)),p(a+s*.5,b+s,c)],festive?0x5b4d38:i%3?choose([0x3e5b2a,0x527236,0x33502a]):choose([0xc23444,0xe08aa0,0xe8d9d2,0xd98a2f]))}
      }else if(life<.62)dish(t-.3,y+1.05,front);
      else if(life<.8){ // boxes and a cupboard that did not fit indoors
        box(l+.42,y+.03,.12,.6,1.25+r()*.4,.42,choose([0x7d6146,0xcfcabd,0x5f6b70]),12);box(l+1.0,y+.03,.2,.4,.62,.36,0xa08a66);
      }
    }
    function full(){return concrete||high}
    function dish(x,y,out=0){
      if(rich){ // a real one: a shallow bowl on an arm, turned to the south
        rod(x,y-.1,out+.02,x,y-.1,out+.34,.018,iron);rod(x,y-.24,out+.33,x,y+.06,out+.33,.02,iron);
        const n=ultra?18:12,ring=(a,q,z)=>p(x+q*Math.cos(a),y+q*Math.sin(a)*1.06,out+z-.32*q*Math.sin(a));
        for(let i=0;i<n;i++){const a=i/n*2*Math.PI,b=(i+1)/n*2*Math.PI;
          face([ring(a,.2,.40),ring(b,.2,.40),ring(b,.38,.49),ring(a,.38,.49)],0xd9d9d4);face([ring(a,0,.375),ring(a,.2,.40),ring(b,.2,.40)],0xd0d0cb)}
        rod(x,y-.36,out+.56,x,y-.07,out+.87,.011,0x8d9294,0,4);box(x,y-.10,out+.83,.07,.09,.12,0xc9c9c4,0,true);
        return;
      }
      box(x,y-.13,.023,.058,.176,.413,iron,0,true);
      const disk=(angle,depth)=>p(x+.274*Math.cos(angle),
        y+.225*Math.sin(angle),depth-.135*Math.sin(angle));
      for(let j=0;j<16;j++){
        const a=j*Math.PI/8,b=(j+1)*Math.PI/8;
        face([p(x,y,.397),disk(a,.468),disk(b,.468)],chalk);
        face([disk(a,.468),disk(b,.468),disk(b,.445),disk(a,.445)],cement);
      }
      box(x,y-.226,.531,.017,.024,.25,iron,0,true);
      box(x,y-.215,.746,.055,.064,.071,black,0,true);
    }
    const towerWidth=L/n;
    for(let j=0;j<n;j++){
      const from=left+towerWidth*j;
      let columns;
      if(end)columns=high?['wall','room','wall','wall']:['wall','room','room','wall'];
      else if(isEntry)columns=towerWidth>19?
        ['room','room','room','door','room','room','room']:['room','room','door','room','room'];
      else columns=towerWidth>19?
        ['room','deck','room','room','room','deck','room']:
        towerWidth<15?['room','deck','deck','room']:['room','deck','room','room','deck','room'];
      const bay=towerWidth/columns.length;
      for(let i=0;i<columns.length;i++){
        const t=columns[i],a=from+i*bay,b=a+bay,u=(a+b)/2;
        if(t==='wall'){
          brick(a,b,floor,top-.32);
          continue;
        }
        if(t==='door'){
          const shade=entrySide?wall:concrete?0x9a8d7f:high?0xe2d6c6:rich?0xa08478:0xb68068;
          brick(a,b,floor,floor+step,.94,shade);
          entrance(u,bay);
          for(let k=1;k<levels;k++){
            const y=floor+k*step;
            opening(a,b,y,y+step,u,Math.min(1.48,bay*.7),y+.12,step*.68,9,.95,shade);
          }
          for(const s of [-1,1])box(u+s*(bay/2-.05),floor,0,.115,top-floor,.079,cement);
          continue;
        }
        for(let k=0;k<levels;k++){
          const y=floor+k*step;
          const balconyBay=t==='deck'&&(high||concrete||k>0);
          const w=entrySide?Math.min(bay*.77,2.38):Math.min(bay*.72,balconyBay?2.16:(i+j)%3===1?1.93:1.43);
          const sash=choose(w>1.82?[5,5,8,9]:[4,4,6,7,9,10]);
          const h=balconyBay?step*.753:Math.min(1.57,step*.56);
          const sill=y+(balconyBay?.105:step*.283);
          const shade=(.89+r()*.11)*(balconyBay?.68:1);
          opening(a,b,y,y+step,u,w,sill,h,sash,shade);
          if(ultra&&!balconyBay&&!entrySide&&r()<.05)cooler(u,sill-.74);
          if(balconyBay){
            balcony(u,y,bay-.044,r()<(high?.43:.23));
            if(k===levels-1&&(high||concrete))box(u,y+step-.116,0,bay,.123,1.39,cement,15,true);
          }
          if(concrete||entrySide){
            panel(a,b,y+.008,.032,.011,0x81796e);
            panel(a,a+.032,y,step,.013,0x8e887e);
            if(entrySide){
              panel(a+.08,u-w/2-.014,sill,h,.017,choose([0xd4c79e,0xeee7d0,0xbfb5a4,0xc0ad8e]),2);
              panel(a,b,sill-.067,.062,.025,0x989183);
              if(i===0||i===columns.length-1)box(i===0?a+.23:b-.23,y,.01,.46,step,.14,wall,1);
            }
          }
        }
      }
      if(!end){
        const x=from+.18;
        const foot=terrain(p(x,0));
        box(x,foot+.18,.025,.089,top-foot-.18,.099,iron,0,true);
        for(let y=foot+.61;y<top;y+=2.68)box(x,y,0,.122,.043,.144,cement);
        if(r()<.59) dish(x+.26,floor+step*(levels-1)+.26);
      }else if(high){
        // Vertical brick accent at the exposed end of the former garrison.
        box(left+.135,floor,0,.25,top-floor,.083,wall,1);
        box(right-.135,floor,0,.25,top-floor,.083,wall,1);
      }
    }
    panel(left,right,top-.32,.32,0,wall,15,.89,0,0,L/3,.98);
    box(0,top-.109,0,L+.084,.107,.116,cement);
    if(end&&pitch>.05){
      face([p(left,top,0,0,0),p(right,top,0,L/2.13,0),p(0,top+pitch,0,L/4.26,-pitch/2.13)],wall,masonry,.84);
      if(pitch>1.05){
        panel(-.46,.46,top+.23,.53,.019,black);
        for(let i=0;i<6;i++)box(0,top+.23+i*.092,.02,.88,.04,.047,iron);
      }
    }
  }
  function wing(cx,cz,L,W,n){
    const back=side(face,cx,cz,1,0);
    for(const s of [-1,1]){
      front(side(face,cx,cz+s*W/2,s,0),L,n,s===entry);
      front(side(face,cx+s*L/2,cz,0,-s),W,1,false,true);
    }
    const w=W/2+.24,l=L/2+.18;
    const {p,box}=back;
    const ridge=top+pitch+.18;
    const y=top+.18;
    if(pitch>.05){
      for(const s of [-1,1]){
        face([p(-s*l,y,s*w,0,w/3),p(s*l,y,s*w,L/3,w/3),
          p(s*l,ridge,0,L/3,0),p(-s*l,ridge,0,0,0)],metal,3);
        face([p(-l,y-.2,s*w),p(l,y-.2,s*w),p(l,y,s*w),p(-l,y,s*w)],iron);
        for(const e of [-l,l]){
          face([p(e,y-.184,s*w),p(e,y,s*w),p(e,ridge,0),p(e,ridge-.184,0)],metal);
        }
      }
      box(0,ridge-.048,-.119,L+.51,.106,.238,metal,0,true);
      if(rich)for(const s of [-1,1]){ // half round gutters under the eaves
        const at=(i,x)=>{const a=Math.PI*(i/6);return p(x,y-.07-Math.sin(a)*.085,s*(w+.07+Math.cos(a)*.085))};
        for(let i=0;i<6;i++)face([at(i,-l),at(i,l),at(i+1,l),at(i+1,-l)],0x8d9395);
      }
    }else{
      box(0,top,-w,L+.36,.18,w*2,metal,2,true);
    }
    for(let j=0;j<n;j++){
      const u=(j+.5)*L/n-L/2;
      for(const s of [-1,1]){
        const x=u+s*L/n*.243,v=s*W*.098;
        box(x,ridge-.97,v-.44,1.34,1.63,.88,wall,1,true);
        box(x,ridge+.66,v-.455,1.36,.174,.91,black,0,true);
        box(x,ridge+.834,v-.526,1.51,.114,1.052,iron,0,true);
      }
      if(rich){
        const {rod}=back;
        // Pipes of the drains, a hatch, and an aerial for everybody.
        for(let i=0;i<(ultra?3:1);i++){const x=u+(i-1)*1.7+(r()-.5),v=(i%2?1:-1)*W*.21,y=top+pitch*(1-Math.abs(v)/(W/2))+.1;rod(x,y-.2,v,x,y+.62,v,.06,0x6f7273,0,8);rod(x,y+.62,v,x,y+.7,v,.09,0x4c4f50,0,8)}
        if(ultra){
          box(u+2.4,top+pitch*.62+.1,W*.13,.92,.42,.86,0x767b7d,3,true);
          rod(u-.8,ridge-.1,.1,u-.8,ridge+2.5,.1,.024,0x8b9091);
          for(const [h,l,n] of [[2.35,1.25,7],[1.6,.9,4]]){rod(u-.8-l/2,ridge+h,.1,u-.8+l/2,ridge+h,.1,.012,0x9ea3a4,0,4);for(let k=0;k<n;k++){const x=u-.8+(k/(n-1)-.5)*l,q=.18+.3*k/n;rod(x,ridge+h,.1-q,x,ridge+h,.1+q,.007,0x9ea3a4,0,3)}}
          for(const s of [-1,1])rod(u-.8,ridge+2.2,.1,u-.8+s*1.8,ridge-.05-pitch*.0,.1,.004,0x55595a,0,3);
        }
      }else if(r()<.48){
        box(u,ridge-.12,0,.045,2.1,.045,iron,0,true);
        for(let j=0;j<3;j++)box(u,ridge+1.37+.24*j,-.015,.82+j*.22,.032,.046,iron,0,true);
      }
    }
  }
  // Offsets on the two dog-legged blocks follow the eight mapped corners.
  if(b.i===627441577){
    wing(-24.7,1.45,57.56,12.58,3);
    wing(26.85,-1.55,50.9,13.13,3);
  }else if(b.i===627441578){
    wing(-21.39,-6.2,15.95,18.55,1);
    wing(11.29,3.3,50.54,11.12,3);
  }else wing(0,0,b.l,b.w,stairs);
  const mesh=new T.Mesh(finish(),material);
  mesh.name=(b.i>650000000?'Smilšu iela ':'Liepājas iela ')+number;
  mesh.position.set(b.x,0,b.z);
  mesh.rotation.y=-b.a;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  mesh.receiveShadow=true;
  return mesh;
}

/** [metres from the house, from there on what is thinner than so many metres is left out]. It is about a pixel wide there; ultra has finer pixels. */
const LEVELS=[[ultra?300:150,.15],[ultra?120:60,.06]];
export function flats(scene,town,excluded=new Set()){
  const material=flatFinish(),own=blockMaterial(),set=[];
  const data=new Map(town.buildings.map(b=>[b.i,b]));
  let slot=-1;
  for(const [id,spec] of blocks){
    slot++;
    const b=data.get(id);
    if(excluded.has(id)||!b)continue;
    let mesh;
    if(houses.has(id)){const k=kit(b);houses.get(id).build(k);mesh=k.mesh(own,'Liepājas iela '+spec[0])}
    else mesh=model(b,spec,material,slot);
    set.push({mesh,b,counts:bySize(mesh.geometry,LEVELS.map(l=>l[1]))});scene.add(mesh);excluded.add(id);
  }
  release();
  return seldom((x,z)=>{
    for(const {mesh,b,counts} of set){
      const distance=Math.hypot(x-b.x,z-b.z)-.56*b.l;
      mesh.visible=distance<435;
      mesh.castShadow=distance<114;
      const level=LEVELS.findIndex(([from])=>distance>=from);
      mesh.geometry.setDrawRange(0,counts[level<0?LEVELS.length:level]);
    }
  });
}
