// Prefer surveyed planes, cadastral structure and sampled roof colours.
// The decorative treatment of unobserved facades is an approximation.
import * as T from 'three';
import {handOver} from './memory.js';
import {litWindow,paneNumber} from './night.js';
import {townFinish} from './facade-light.js';
import {H} from './height.js';
import {inside} from './town.js';
import {addressDetails} from './facade-details.js';
import {dormers} from './dormers.js';
import {finish,extensions,elevation,corridorFit} from './corridor.js';
import {house16,garage16,clearPanes,HOUSE16,GARAGE16} from './baznicas-16.js';
import {houseStyle} from './neighbourhoods.js';
import {houseSkins} from './house-skins.js';
import {tileSheet} from './tile-sheet.js';
import {houseFinish} from './house-finish.js';
import {trims} from './house-trims.js';
import {light,medium,ultra} from './device.js';
import {seldom} from './seldom.js';
import {lookAt} from './picture-level.js';
import {festive} from './season.js';
import {corners as shared,onWall} from './shared-corners.js';

/** Computers get surfaces and windows worked out in the shader, with finer joinery. Phones keep the atlas. */
const rich=!light&&!medium;

function random(seed) {
  let state=(seed^0x5bad5eed)>>>0;
  return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
}

// Each 256px tile has a gutter for the mip chain. The first seven are
// seamless materials, the remaining ones are complete doors and windows.
function surfaces(){
  const skins=houseSkins();
  if(skins)return houseFinish(skins);
  const {sheet,c,g,put}=tileSheet(1024,2048,256),r=random(913);
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const grey=v=>'rgb('+v+','+v+','+v+')';
  function gradient(y,h,...colors){
    const a=g.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));
    return a;
  }
  // Soft, seamless patches of lime and dirt below the fine surface grain.
  // Repeat the first sample along each edge before scaling up the noise.
  const stains=document.createElement('canvas'),wash=random(2507);
  function weather(cols,rows,opacity){
    stains.width=cols+1;stains.height=rows+1;
    const ctx=stains.getContext('2d');
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      ctx.fillStyle=wash()<.5?'#695a48':'#fff9ed';
      ctx.globalAlpha=wash()*opacity;
      ctx.fillRect(i,j,1,1);
    }
    ctx.globalAlpha=1;
    ctx.drawImage(stains,0,0,1,rows,cols,0,1,rows);
    ctx.drawImage(stains,0,0,cols+1,1,0,rows,cols+1,1);
    g.drawImage(stains,.5,.5,cols,rows,0,0,240,240);
  }
  // Keep the frame consistent on each building but vary the room behind it.
  for(let slot=0;slot<32;slot++){
    const t=slot<20?slot:10+(slot-20)%6,room=slot<20?0:slot<26?1:2;
    g.save();
    g.translate(8,8);
    rect(-8,-8,256,256,t===0?'white':'#ece9e3');
    g.beginPath();g.rect(0,0,240,240);g.clip();
    if(t===1){ // lime render
      rect(0,0,240,240,'#f8f6f1');
      weather(5,5,.17);weather(19,15,.12);weather(60,40,.09);
    }else if(t===2){ // limewashed horizontal boards
      for(let y=0;y<240;y+=10){
        rect(0,y,240,10,gradient(y,10,'#b3b0ac','#e9e9e7',grey(228+Math.floor(r()*24)),'#fff'));
        for(let i=0;i<30;i++)rect(240*r(),y+10*r(),4+r()*50,.5,'#46371914');
        for(let x=14;x<240;x+=48){
          rect(x,y+7,1,1,'#51453980');rect(x,y+8,1,1,'#fcfbee9c');
        }
      }
      weather(17,4,.17);
    }else if(t===3){
      rect(0,0,240,240,'#bbb6ac');
      for(let j=0;j<20;j++)for(let i=-1;i<6;i++){
        const x=i*40+(j%2)*20,y=j*12;
        const k=199+Math.floor(r()*57),warm=wash()*17;
        rect(x,y,38.5,10.5,'rgb('+k+','+(k-warm*.53)+','+(k-warm)+')');
        rect(x,y,38.5,1,'#ffffff6b');rect(x,y+9.5,38.5,1,'#66564377');
        rect(x+wash()*31,y,2+wash()*4,1.3,'#b5aea482');
      }
      weather(6,5,.22);
    }else if(t===4 || t===5){ // roof pantiles / folded metal strips
      const step=t===4?15:30;
      for(let x=0;x<240;x+=step){
        let a=g.createLinearGradient(x,0,x+step,0);
        const cols=t===4?['#8d827b','#fff','#ede6e1','#d0ceca','#a9a39d']:['#858080','#fff','#e4e3e3','#e7e5df','#e8e3df','#dbdad7','#deddda'];
        cols.forEach((v,i)=>a.addColorStop(i/(cols.length-1),v));rect(x,0,step,240,a);
        if(t===4)for(let y=0;y<240;y+=24){
          rect(x,y,step,24,'rgba(79,45,22,'+r()*.23+')');
          rect(x,y,step,4,gradient(y,4,'#32170888','#46271300'));
          rect(x,y+22,step,2,'#fff2dc4f');
        }
      }
    }else if(t===6){
      for(let x=0;x<240;x+=12){
        rect(x,0,12,240,grey(184+Math.floor(r()*65)));rect(x,0,1.3,240,'#40352a9c');
        for(let i=0;i<65;i++)rect(x+r()*12,r()*240,.7,10+r()*42,'#51372219');
      }
    }else if(t===16){
      // Corrugated sheet roofs have broad overlaps and much finer folds
      // than standing-seam metal. Fade the join at the bottom of each sheet.
      for(let x=0;x<240;x++){
        const k=Math.round(218+28*Math.cos(x*Math.PI/6)+r()*7);
        rect(x,0,1,240,grey(k));
      }
      for(let y=0;y<240;y+=120)for(let x=0;x<240;x+=80){
        rect(x,y,80,120,'rgba(49,44,33,'+r()*.12+')');
        rect(x,y,80,2,'#4439337b');rect(x+1,y+2,79,1,'#eeeada99');
        for(let i=0;i<580;i++)rect(x+r()*80,y+r()*120,1+r()*3,1+r()*3,'#211d1015');
      }
    }else if(t===17||t===18){
      const step=t===17?120:48;
      rect(0,0,240,240,'#817f77');
      for(let y=0;y<240;y+=step)for(let x=0;x<240;x+=step){
        const v=221+Math.floor(r()*27);
        rect(x+1,y+1,step-1.6,step-1.6,grey(v));
        rect(x+1,y+2,step-2,9,gradient(y+2,9,'#231d140f','#fffbeb00'));
        for(let i=0;i<8;i++)rect(x+step*r(),y+2,1.3,step*r()*.67,'#342c1c0d');
      }
    }else if(t===19){
      for(let y=0;y<240;y+=16){
        rect(0,y,240,16,gradient(y,16,'#a8a69e','#d1d1cb','#fff','#fbfbf6'));
        rect(0,y+1,240,1,'#43352855');
      }
    }else if(t>=7){
      rect(0,0,240,240,'#61544a');
      rect(5,6,230,230,'#e7e2d5');
      rect(10,12,220,221,'#84796e');
      if(t<10){
        // Colour the doors per house. Recess the panels inside a bevel.
        rect(12,14,216,218,'#f3efe9');
        const n=t===9?12:2;
        for(let j=0;j<2;j++)for(let i=0;i<n;i++){
          const x=24+194*i/n,y=24+j*114,w=194/n-7,h=j?78:106;
          if(t===9)rect(x-9,15,1.8,215,'#29232196');
          else{
            rect(x,y,w,h,'#52483f');
            rect(x+2,y+2,w-2,h-2,'#fffcf6');
            rect(x+5,y+5,w-10,h-10,t===8&&!j?
              gradient(y,h,'#35424c','#83959d','#4b5c53','#202b2c'):
              gradient(y,h,'#a9a39d','#efece8','#f4f4f2','#c9c4bf'));
          }
        }
        weather(80,4,.14);
        rect(12,13,216,21,gradient(13,21,'#2b221aa6','#2b221a00'));
        rect(13,215,214,11,'#645f54aa');rect(14,215,212,1.5,'#f2ede4');
        rect(207,106,11,30,'#413b36');rect(209,107,8,27,'#cfc9bd');
        rect(183,115,31,5,'#33291d');rect(183,112,31,4,'#fff9e4');
        rect(211,124,3,7,'#3b342e');
      }else{
        const frame=t===12?'#82604a':'#f8f6e8';
        rect(11,12,218,219,frame);
        g.save();g.beginPath();g.rect(20,20,200,201);g.clip();
        rect(20,20,200,201,gradient(20,200,'#3d5263','#7c959f','#65777a','#34403c','#232e2e'));
        const cloud=g.createRadialGradient(114,95,10,106,82,109);
        cloud.addColorStop(0,'#e1e9e84c');cloud.addColorStop(1,'#fffae000');
        rect(20,20,200,200,cloud);
        for(let i=0;i<12;i++){
          const x=240*r(),y=110+82*r(),a=24+33*r();
          rect(x,y,2,220-y,'#1a1e2261');
          for(let j=0;j<110;j++){
            const theta=r()*6.283,rad=a*Math.sqrt(r());
            g.fillStyle=j%4?'#1427283a':'#53625042';g.beginPath();
            g.arc(x+rad*Math.cos(theta),y+rad*Math.sin(theta)*.78,1+r()*8,0,Math.PI*2);g.fill();
          }
        }
        if(room===1){
          rect(20,20,200,201,'#1224346b');
          rect(20,205,200,16,'#c7beb459');
        }
        if(room===0&&t%3!==0){
          for(let y=21;y<220;y++){
            let w=(t===14?57:32)+10*Math.sin(y*.03);
            rect(20,y,w,1,'#ede3d482');rect(220-w,y,w,1,'#ede3d488');
          }
          for(let i=0;i<6;i++)for(let x of [23+i*5,215-i*5]) rect(x,20,2,200,'#fffbed29');
        }
        if(room===2||!room&&(t===11||t===15)){
          const extent=room===2?65+108*r():t===11?71:145;
          for(let y=20;y<extent;y+=5){
            rect(20,y,200,5,'#6e706d9c');rect(20,y,200,3.8,'#ccc8bca7');
          }
        }
        rect(19,20,202,200,gradient(20,200,'#14101899','#2738502a','#0000'));
        rect(20,20,200,14,gradient(20,14,'#110f13a8','#16262a00'));
        for(const x of [20,218])rect(x,20,2,201,'#1c1c2099');
        rect(20,218,200,2,'#dadfd999');
        g.restore();
        for(const x of (t>=14?[84,156]:[120])){
          rect(x-8,17,18,207,'#16171496');rect(x-6,17,12,207,frame);
          rect(x-5,18,1,205,'#ffffff86');rect(x+4,18,2,205,'#42382c48');
        }
        if(t%2===0){rect(15,76,210,12,'#40363596');rect(15,76,210,9,frame)}
        rect(11,12,218,19,gradient(12,19,'#181410a6','#14110c00'));
        rect(11,12,4,214,'#211d193d');rect(226,12,3,214,'#211d1963');
        rect(17,24,2,191,'#372e262d');rect(221,24,2,191,'#372e262d');
        rect(0,228,240,12,'#b2aa9e');rect(0,228,240,5,'#fffae9');
      }
    }
    if(t>0&&t<7||t>=16){
      for(let i=0;i<410;i++)rect(r()*240,r()*240,2+r()*13,4+r()*15,'#44352708');
      for(let i=0;i<8700;i++)rect(r()*240,r()*240,r()*2,1.25,r()<.5?'#362f2b26':'#ffffff41');
    }
    g.restore();
    for(let d of [0,248]){
      g.drawImage(c,d?8:240,8,8,240,d,8,8,240);
      g.drawImage(c,0,d?8:240,256,8,0,d,256,8);
    }
    put(slot%4*256,(slot>>2)*256);
  }
  const map=handOver(new T.CanvasTexture(sheet));map.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    s.vertexShader='attribute float tile; varying float cell; flat varying float pane;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\ncell=tile;pane='+paneNumber+';');
    s.fragmentShader='varying float cell; flat varying float pane;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 q = vMapUv * vec2(1.,-1.);
      vec2 stepUV = q * vec2(240./1024.,240./2048.);
      float slot = floor(cell+.5);
      vec2 origin = vec2(mod(slot,4.),7.-floor(slot/4.));
      vec2 uvTile = (origin*256.+8.+240.*fract(q))/vec2(1024.,2048.);
      diffuseColor *= ${lookAt('map','uvTile','clamp(dFdx(stepUV),-.007,.007)','clamp(dFdy(stepUV),-.007,.007)')};
      vec2 glass=abs(fract(q)-.5);
      float sash=slot>25.5?slot-16.:slot>19.5?slot-10.:slot;
      bool window=sash>9.5&&sash<15.5&&max(glass.x,glass.y)<.415
        &&abs(glass.x-(sash>13.5?.15:0.))>.024
        &&(mod(sash,2.)>0.5||abs(fract(q.y)-.333)>.02);`).replace('#include <emissivemap_fragment>',litWindow('pane','window?(slot>25.5?.36:1.):0.'));
  };
  // Folded and corrugated sheet shine a little. Doors keep their painted panels.
  return townFinish(mat,{key:'houses',uv:'q',
    tap:p=>`textureGrad(map,(origin*256.+8.+240.*fract(${p}))/vec2(1024.,2048.),clamp(gx*vec2(240./1024.,240./2048.),-.007,.007),clamp(gy*vec2(240./1024.,240./2048.),-.007,.007))`,
    depth:'slot<.5||slot>9.5&&slot<15.5||slot>19.5?0.:slot<1.5?.004:slot<3.5?.014:slot<4.5?.030:slot<5.5?.022:slot<10.?.012:slot<16.5?.026:.012',
    glass:'(window?1.:0.)*(slot>25.5?.75:1.)',tilt:'pane',metal:'slot>4.5&&slot<5.5||slot>15.5&&slot<16.5?1.:0.',grime:'slot<3.5||slot>18.5&&slot<19.5?.24:0.'});
}

const colors=new Map();
// Vertices go straight into typed arrays that double when they are full: there are over a million of them.
function layer(used=true){
  let room=2048,n=0,m=0;
  const out={xyz:new Float32Array(room*3),tex:new Float32Array(room*2),rgb:new Uint8Array(room*3),tile:new Uint8Array(room),
    about:rich?new Uint8Array(room*4):null,normal:new Int8Array(room*3),index:new Uint32Array(room*2)};
  // The house being built: height of the ground floor, the eaves, its number and the depth of its reveals.
  const site={foot:0,top:0,seed:0,reveal:9,stain:0};
  const byte=v=>v>0?v<255?Math.round(v):255:0;
  function grow(key,need){
    let size=out[key].length;if(need<=size)return;
    while(size<need)size*=2;
    const old=out[key];out[key]=new old.constructor(size);out[key].set(old);
  }
  // Convex polygon points carry metres and UV. Winding follows outside.
  function face(p,id,color,tint=1){
    const k=p.length;
    if(k<3||!used)return;
    let c=colors.get(color);
    if(!c){c=new T.Color(color);colors.set(color,c)}
    if(n+k>room){
      while(n+k>room)room*=2;
      grow('xyz',room*3);grow('tex',room*2);grow('rgb',room*3);grow('tile',room);grow('normal',room*3);if(rich)grow('about',room*4);
    }
    grow('index',m+(k-2)*3);
    // An opening knows its size, everything else how high above the ground and below the eaves it is.
    const opening=id>6&&id<16||id>19;
    let w=0,h=0;
    if(rich&&opening){
      w=byte(Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1],p[1][2]-p[0][2])*40);
      h=byte(Math.hypot(p[2][0]-p[1][0],p[2][1]-p[1][1],p[2][2]-p[1][2])*40);
    }
    let X=0,Y=0,Z=0;
    for(let i=2;i<k;i++){
      const a=p[i-1],b=p[i],o=p[0],ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=o[0]-a[0],by=o[1]-a[1],bz=o[2]-a[2];
      X+=ay*bz-az*by;Y+=az*bx-ax*bz;Z+=ax*by-ay*bx;
    }
    const long=127/(Math.sqrt(X*X+Y*Y+Z*Z)||1);
    X=Math.round(X*long);Y=Math.round(Y*long);Z=Math.round(Z*long);
    const {xyz,tex,rgb,tile,about,normal,index}=out,base=n;
    for(let i=0;i<k;i++,n++){
      // A corner may be shorter than six numbers. Asking for one it does not have would leave garbage each time.
      const q=p[i],l=q.length,shade=(l>5?q[5]:1)*255*tint;
      xyz[n*3]=q[0];xyz[n*3+1]=q[1];xyz[n*3+2]=q[2];
      tex[n*2]=l>3?q[3]:.5;tex[n*2+1]=l>4?q[4]:.5;tile[n]=id;
      normal[n*3]=X;normal[n*3+1]=Y;normal[n*3+2]=Z;
      rgb[n*3]=Math.round(c.r*shade);rgb[n*3+1]=Math.round(c.g*shade);rgb[n*3+2]=Math.round(c.b*shade);
      if(rich){
        const o=n*4;
        if(opening){about[o]=w;about[o+1]=h;about[o+2]=site.seed;about[o+3]=site.reveal}
        else {about[o]=byte((q[1]-site.foot)*10+5.5);about[o+1]=byte((site.top-q[1])*10);about[o+2]=site.seed;about[o+3]=site.stain}
      }
    }
    for(let i=2;i<k;i++){index[m++]=base+i-1;index[m++]=base+i;index[m++]=base}
  }
  /** The used part of one of the arrays. */
  const part=(key,size)=>out[key].subarray(0,size*n);
  /** Starts anew in the same room: every number of a corner is written, so nothing old shows through. */
  const empty=()=>{n=m=0};
  return {part,face,site,empty,get count(){return n},get indices(){return out.index.subarray(0,m)}};
}

const white=0xffffff,cream=0xfff6df,metal=0x5d6060;
const doorPaint=[0x865640,0x526862,0x897f71];
const colour=(hex,fallback)=>hex?parseInt(hex.slice(1),16):fallback;
// Access points and photos use the source footprint order. A refined
// cadastre outline may split that wall into two or several shorter planes.
export function wallMatch(b,entry,p,edges,minLength=1.6){
  if(!entry)return null;
  const original=b.original||b.p;
  const a=original[entry.wall],d=original[(entry.wall+1)%original.length];
  if(!a||!d)return null;
  const vx=d[0]-a[0],vz=d[1]-a[1],L=Math.hypot(vx,vz);
  const winding=original.reduce((s,[x,z],i)=>{
    const [u,v]=original[(i+1)%original.length];return s+x*v-z*u;
  },0)>0?-1:1;
  const t=entry.t??.5,x=a[0]+t*vx,z=a[1]+t*vz;
  let best=null,score=Infinity;
  for(let i=0;i<edges.length;i++){
    const {tx,tz,length}=edges[i];
    if(length<minLength||winding*(tx*vx+tz*vz)<L*.71)continue;
    const dx=x-p[i][0],dz=z-p[i][1],s=T.MathUtils.clamp(tx*dx+tz*dz,0,length);
    const q=Math.hypot(dx-s*tx,dz-s*tz);
    if(q>4.65)continue;
    const rank=q+Math.max(0,.92-Math.min(s,length-s))*1.85;
    if(rank<score){score=rank;best={i,t:s/length}}
  }
  return best;
}
// face() copies its corners at once, so most of them are written into shared ones: eight for a box with its six sides,
// and a ring of twelve for the faces that are drawn point by point.
const ring=shared(12),[p0,p1,p2,p3,p4,p5,p6,p7]=shared(8),flatSide=[p0,p1,p2,p3];
const FRONT=[p2,p3,p7,p6],LEFT=[p0,p2,p6,p4],RIGHT=[p3,p1,p5,p7],LID=[p6,p7,p5,p4],BACK=[p1,p0,p4,p5],UNDER=[p0,p1,p3,p2];
let turn=0;
// Frame along an outside edge. Positive depth extends towards the viewer.
function frame(a,b){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1])||.001;
  const tx=(b[0]-a[0])/length,tz=(b[1]-a[1])/length;
  const pt=(s,y,d=0,u=.5,v=.5,k=1)=>[a[0]+s*tx-d*tz,y,a[1]+s*tz+d*tx,u,v,k];
  const ax=a[0],az=a[1];
  /** The same as pt for a face that is drawn at once: only the last twelve hold. */
  const spot=(s,y,d=0,u=.5,v=.5,k=1)=>onWall(ring[turn=(turn+1)%12],ax,az,tx,tz,s,y,d,u,v,k);
  function panel(batch,x,y,d,w,h,id,col=doorPaint[id-7]??white){
    const l=x-w/2,r=x+w/2;
    onWall(p0,ax,az,tx,tz,l,y,d,.004,.996);onWall(p1,ax,az,tx,tz,r,y,d,.996,.996);
    onWall(p2,ax,az,tx,tz,r,y+h,d,.996,.004);onWall(p3,ax,az,tx,tz,l,y+h,d,.004,.004);
    batch.face(flatSide,id,col);
  }
  function box(batch,x,y,d,w,h,depth,col,closed=false,id=0){
    const l=x-w*.5,r=x+w*.5,e=d+depth,Y=y+h;
    onWall(p0,ax,az,tx,tz,l,y,d);onWall(p1,ax,az,tx,tz,r,y,d);onWall(p2,ax,az,tx,tz,l,y,e);onWall(p3,ax,az,tx,tz,r,y,e);
    onWall(p4,ax,az,tx,tz,l,Y,d);onWall(p5,ax,az,tx,tz,r,Y,d);onWall(p6,ax,az,tx,tz,l,Y,e);onWall(p7,ax,az,tx,tz,r,Y,e);
    batch.face(FRONT,id,col);batch.face(LEFT,id,col);
    batch.face(RIGHT,id,col);batch.face(LID,0,col);
    if(closed){batch.face(BACK,id,col);batch.face(UNDER,0,col,.7)}
  }
  return {length,pt,spot,panel,box,tx,tz};
}

// Clip a convex patch along the ridge so both roof planes terminate
// exactly on the same line, even on stepped or L-shaped houses.
function clip(poly,distance){
  const result=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],k=distance(a),m=distance(b);
    if(k>=0)result.push(a);
    if(k*m<0){
      const f=k/(k-m);
      result.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])]);
    }
  }
  return result;
}

// Offset convex eave corners along their bisectors. Limit projection at
// sharp angles and keep the original outline on complex multi-wing roofs.
function overhang(poly,edges,d){
  return poly.map(([x,z],i)=>{
    const a=edges[(i+edges.length-1)%edges.length],b=edges[i];
    const k=d/Math.max(.7,1+a.tx*b.tx+a.tz*b.tz);
    return [x-(a.tz+b.tz)*k,z+(a.tx+b.tx)*k];
  });
}
function streetSide(b,roads){
  const bx=b.x,bz=b.z;
  let dx=0,dz=0,d2=150**2;
  for(let i=0;i<roads.length;i++){
    const r=roads[i],x=r[0],z=r[1],u=r[2],v=r[3];
    const t=Math.max(0,Math.min(1,((bx-x)*u+(bz-z)*v)*r[4]));
    const X=x+u*t-bx,Z=z+v*t-bz,q=X*X+Z*Z;
    if(q<d2){dx=X;dz=Z;d2=q}
  }
  return [dx,dz];
}

// The two Aizputes 7A spans have curved sheet roofs. Loft the arch between
// the actual end walls so the slightly skewed plans still close at the ends.
function archedStore(b,edges,shell,facade,near){
  const east=b.i===663984066,front=edges[1],rear=edges[3];
  const y=Math.max(...b.p.map(p=>H(...p))),h=b.measure.height;
  const sheet=colour(b.visual.roof,0xa6b5ba),steps=28;
  function arch(e,i,back=false){
    const a=(back?steps-i:i)*Math.PI/steps;
    return e.pt(e.length*(1-Math.cos(a))*.5,y-.1+(h+.1)*Math.sin(a),0,
      back?b.l/3:0,-i*.285);
  }
  for(let i=0;i<steps;i++){
    const a=arch(front,i),d=arch(front,i+1),c=arch(rear,i+1,true),v=arch(rear,i,true);
    shell.face([a,d,c,v],16,sheet);
    for(const [e,p,q] of [[front,a,d],[rear,c,v]]){
      const end=pt=>[...pt.slice(0,3),(pt[0]-b.x)/3,(y-pt[1])/3];
      shell.face([end(e.pt(e.length*.5,y-.1)),end(q),end(p)],6,sheet);
    }
  }
  for(const e of edges)e.box(shell,e.length*.5,y-1,-.15,e.length,1.08,.16,0x645f56);
  const mid=front.length*.5;
  if(east){
    front.panel(facade,mid,y,.035,13.4,3.54,3,0x9d503f);
    front.box(facade,mid,y+4.18,.02,8.52,1.51,.1,0x493533);
    for(let i=-4;i<=4;i++)front.panel(facade,mid+i*.925,y+4.26,.14,.86,1.34,0,0x40505a);
  }
  for(const s of east?[mid-4.32,mid,mid+4.32]:[mid]){
    const w=east?3.12:4.34,dh=east?3.12:4.52;
    front.box(facade,s,y,.056,w+.16,dh+.09,.07,0x453e37);
    for(const side of [-1,1]){
      front.panel(facade,s+side*w*.25,y+.02,.14,w*.49,dh,0,east?0x9d9a8f:0x73553e);
      for(const f of [.18,.86])front.box(near,s+w*side*.424,y+dh*f,.15,.45,.07,.042,0x3f3933);
    }
    front.box(near,s,y+dh+.09,.04,w+.33,.18,.18,0xb6b0a5);
  }
  const pos=front.pt(mid+(east?4.32:0),y);
  b.frontWall=1;b.entryMatched=b.entry?.wall===1;b.doorPoint=[pos[0],pos[2]];b.appliedStacks=0;
}

// The small ochre outbuilding beside Slimnīca has a plaster arch around
// a pair of tall timber doors. Use the actual front edge of the survey.
function archedDoor({length:L,pt,panel,box},ground,facade,near,b){
  const x=L/2,y=ground-.31,head=y+2.42;
  const stone=0xefe7d2;
  panel(facade,x,y,.048,2.38,2.48,0,0x362b26);
  for(const s of [-1,1]){
    box(facade,x+s*1.29,y,.079,.32,2.47,.18,stone);
    box(near,x+s*1.29,head-.17,.13,.43,.18,.22,0xe4ddca);
    box(near,x+s*1.29,y-.07,.095,.417,.33,.23,0xa9a397);
    panel(facade,x+s*.563,y+.045,.074,1.103,2.3,2,s===1?0x854431:0x743b2c);
    for(let i=1;i<7;i++)box(near,x+s*(.025+i*.154),y+.06,.087,.013,2.27,.014,0x603329);
    box(near,x+s*.15,y+.98,.106,.1,.049,.048,0xc0ad7b);
  }
  const arc=(a,r,d)=>pt(x+Math.cos(a)*r,head+Math.sin(a)*r*.85,d,0,0,.98);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/16,d=(i+1)*Math.PI/16;
    facade.face([pt(x,head,.075),arc(a,1.15,.075),arc(d,1.15,.075)],0,0xc6bfae);
    for(const [inner,outer,z,tint] of [[1.13,1.42,.155,stone],[1.42,1.5,.18,0xc3bba7]]){
      facade.face([arc(a,inner,z),arc(a,outer,z),arc(d,outer,z),arc(d,inner,z)],0,tint);
    }
  }
  box(near,x,head+1.09,.17,.22,.33,.09,stone);
  // Two small painted flower beds flank the doors. Keep the paint on
  // the plaster plane, behind the projecting stonework.
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const base=x+s*(1.73+.37*i),top=y+[1.14,1.66,1.25,1.86][s>0?i:3-i];
      const petal=(u,v,a,l,w,z,col)=>{
        const c=Math.cos(a),r=Math.sin(a);
        const p=(d,t)=>pt(u+c*d-r*t,v+r*d+c*t,z);
        near.face([p(0,0),p(.5*l,-w),p(l,0),p(.5*l,w)],0,col);
      };
      panel(near,base,y,.018,.048,top-y,0,0x405e4e);
      for(const k of [-1,1])petal(base,top-.58,k>0?.69:2.41,.4,.103,.024,0x467566);
      const fill=[0xe6a43d,0x5987a8,0xb64c39,0xd78b56][i];
      for(let j=0;j<7;j++)petal(base,top,j*.898,.26,.092,.03,fill);
      panel(near,base,top-.057,.041,.117,.114,0,0xffdb8a);
    }
  }
  const door=pt(x,y);
  b.doorPoint=[door[0],door[2]];b.frontWall=4;
}

// The south elevation turns slightly at the last bay by the bus stop.
// Several lower panes are missing, leaving shards in the frame.
function factoryEnd({length:L,pt,panel,box},top,facade,near,index){
  const y=top-4.47,h=2.74,w=3.12;
  for(const [x,bay] of index===11?[[1.83,2]]:[[L-8.28,0],[L-3.23,1]]){
    box(facade,x,y+h,.018,w+.41,.16,.135,0x443c35,true);
    box(facade,x,y-.085,.012,w+.19,.085,.16,0x62584d);
    panel(facade,x,y,.03,w,h,0,0x272623);
    const pane=w/6;
    for(let k=0;k<6;k++){
      const left=x-w/2+k*pane;
      const broken=bay===2&&(k===1||k>3)||bay===0&&k===4;
      const col=[0x697273,0x777e81,0x5c6466,0x636b70][(bay+k)%4];
      const point=(s,t,shade)=>pt(left+.025+s*(pane-.05),y+t,.055,0,0,shade);
      facade.face([point(0,.84,.97),point(1,.84,1),point(1,h-.12,.53),point(0,h-.12,.56)],0,col);
      if(broken){
        facade.face([point(0,.78),point(.74,.78),point(0,.44)],0,col);
      }else panel(facade,left+pane*.5,y+.046,.055,pane-.048,.734,0,col);
      if(k)box(near,left,y,.055,.038,h,.037,0x847f73);
      if((bay===2&&k===1)||(bay===0&&k===2)||(bay===1&&k===1)){
        const hole=(u,v)=>pt(left+pane*u,y+v,.07);
        const t=bay===1?1.18:2.12;
        facade.face([hole(.07,t-.61),hole(.63,t-.44),hole(.86,t-.07),hole(.65,t+.22),hole(.07,t+.28)],0,0x1d1b19);
      }
    }
    box(near,x,y+.775,.052,w,.06,.05,0x77736a);
  }
}

function factoryWall(e,ground,top,facade,near,b,index){
  const {length:L,pt,panel,box}=e;
  const street=e.tz<-.91&&L>14,end=index===0||index===14;
  if(!street&&!end)return false;
  // The outer end crosses the short return where the north wall steps.
  const span=end?Math.min(L,8.52):L,pitch=end?span:L/Math.round(L/5.28);
  const base=ground-.04;
  if(street){
    const col=0x9ca99b;
    b.screen.push({e,base,top});
    for(let n=0;n<Math.round(L/pitch);n++){
      const x=(n+.5)*pitch;
      const shade=[.74,.93,.82,.96,.78][n%5],s=x-pitch*.5,t=x+pitch*.5;
      facade.face([pt(s,base+.14,.042,0,6,.61),pt(t,base+.08,.042,3.2,6,.86),
          pt(t,top+.035,.042,3.2,0,.94),pt(s,top+.035,.042,0,0,.87)],3,col,shade);
      box(near,s+.035,base,.04,.087,top-base,.105,0x254e48);
      // The net is doubled over a rail below the ground floor windows.
      const foot=(x,k)=>{const [u,,v]=pt(x,0);return pt(x,H(u,v)+.24,.21,0,0,k)};
      facade.face([foot(s,.66),foot(t,.82),pt(t,base+1.58,.21),pt(s,base+1.58,.21)],0,0x28605c,shade);
      box(near,x,base+1.58,.32,pitch,.052,.054,0x7d8c78);
    }
  }else if(L>span){
    panel(facade,(L+span)*.5,base,.026,L-span,3.02,6,0x863e34);
  }
  for(let x=pitch*.5;x<span;x+=pitch){
    for(let j=0;j<2;j++){
      const y=ground+.91+j*(top-ground)*.5,w=street?pitch*.68:Math.min(4.32,pitch*.78),h=(top-ground)*.286;
      box(facade,x,y+h,.079,w+.72,.27,.11,street?0x70766c:0xc2b39e);
      panel(facade,x,y,.078,w,h,0,street?0x274946:0x2d2726);
      for(let k=0;k<4;k++){
        const px=x+(k-1.5)*w*.25;
        panel(facade,px,y+.05,.084,w*.25-.07,h-.12,0,street?[(0x2d393b),0x445556,0x263839,0x5d686b][(j+k+Math.floor(x))%4]:k%3?0x4a5053:0x242326);
      }
      box(near,x,y+h*.47,.09,w,.058,.043,street?0x52847e:0x8c867c);
      box(near,x,y-.085,.086,w+.17,.082,.14,street?0x315e58:0x63554c);
    }
  }
  if(index===b.entry?.wall){
    const x=L*b.entry.t,q=pt(x,0);
    b.doorPoint=[q[0],q[2]];b.frontWall=index;b.entryMatched=true;
    panel(facade,x,base,.25,3.52,3.65,9,0x649c96);
  }
  if(end)panel(facade,span*.5,base,.29,span,2.88,6,0x923f33);
  return true;
}

// A loose translucent safety screen in front of the old brickwork.
function safetyScreen(walls){
  const vertices=[],colors=[],index=[],rand=random(71952);
  for(const {e,top} of walls){
    const n=Math.ceil(e.length/.34),rows=13,first=vertices.length/3;
    for(let i=0;i<=n;i++){
      const s=e.length*i/n,fold=Math.sin(s*3.47)+.4*Math.cos(s*9.3);
      const [x,,z]=e.pt(s,0),bottom=H(x,z)+.36+rand()*.1+.12*Math.sin(s*1.21);
      const sag=.23*Math.sin(s*Math.PI/5.3)**2;
      for(let j=0;j<=rows;j++){
        const t=j/rows,h=bottom+(top-bottom-sag)*t;
        const bulge=.34+.067*fold+.17*Math.sin(t*Math.PI)*Math.cos(s*1.28+t*3);
        vertices.push(...e.pt(s,h,Math.max(.29,bulge)).slice(0,3));
        const shade=.79+fold*.22+rand()*.082;
        colors.push(.008*shade,(.145+.11*(1-t))*shade,(.115+.136*(1-t))*shade);
        if(i&&j){
          const a=first+i*(rows+1)+j,b=a-rows-1;
          index.push(b-1,a-1,a,b-1,a,b);
        }
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(index);geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.57,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}));
  mesh.receiveShadow=true;
  return mesh;
}

// Distinctive walls facing the road. Side indices follow the mapped
// outline before reversal, offsets inside each wall run left to right.
function streetElevation({b,ground:g,top,facade,near,trim,windowStyle},{pt,panel,box,tx,tz,length:L},side){
  const mid=L/2;
  function light(x,y,w,h,tile=windowStyle,paint=trim){
    panel(facade,x,y,.041,w,h,tile);
    box(near,x,y-.061,.006,w+.16,.067,.153,paint);
  }
  if(b.i===655766639&&side>=6&&side<=11){
    // Aizputes 33. A band of dark brick continues round the projecting
    // three-window bay and the small covered entrance on the north end.
    const belt=g+2.36;
    panel(facade,mid,belt,.012,L,.15,0,0x704739);
    for(let x=.09;x<L;x+=.29)panel(near,x,belt+.04,.02,.146,.069,0,0xb57554);
    if(side===6){
      const x=L*.588,q=pt(x,0);
      b.doorPoint=[q[0],q[2]];
      panel(facade,x,g-.08,.06,1.14,2.1,7,0x653f33);
      box(facade,x,g-.46,.01,1.6,.37,.87,0x8e8071);
      for(const s of [-1,1]){
        box(facade,x+s*.73,g-.07,.9,.09,2.29,.09,0x51332a,true);
        const eave=x+1.12*s;
        facade.face([pt(x,g+2.52),pt(eave,g+2.03),pt(eave,g+2.03,1.24),pt(x,g+2.52,1.24)],0,0x473d35);
      }
      facade.face([pt(x-1.12,g+2.03,1.22),pt(x+1.12,g+2.03,1.22),pt(x,g+2.52,1.22)],0,0x52372b);
      light(mid,top+.73,.68,1.02,12);
      light(mid,g+2.91,1.02,1.45,11);
      for(const f of [.74,.85])light(L*f,g+2.82,.48,.51,13);
    }else if(L>3){
      for(const f of side===9?[.17,.5,.83]:[.5]){
        for(const y of [.42,2.84])light(L*f,g+y,1.06,1.47,13);
      }
      if(side===9){
        const ridge=top+1.61;
        facade.face([pt(0,top,.025,0,1),pt(L,top,.025,L/1.67,1),pt(mid,ridge,.025,mid/1.67,0)],3,0xbd6449);
        for(const x of [0,L])facade.face([pt(mid,ridge+.05,.22),pt(x,top+.046,.22),
          pt(x,top+.046,-3.6),pt(mid,ridge+.05,-3.6)],0,0x56514e);
        light(mid,top+.19,.76,.67,13);
      }
    }
    return true;
  }
  if(b.i===943350656&&side===9){
    // Bērzu 15. The entrance faces the yard, clear of the street gable.
    for(const f of [.19,.5,.81])light(L*f,g+.68,1.19,1.42,13,0xe7e6dc);
    light(mid,top+.32,1.09,1.2,13,0xf2eee7);
    for(const y of [g+.43,top-.24])box(near,mid,y,.008,L,.056,.046,0x5c5952);
    return true;
  }
  if(b.i===655484189&&side===4){
    // Galvenā 32. The ridge sits slightly north of the gable midpoint.
    const ridge=4.57;
    for(const x of [1.73,ridge,7.37])light(x,g+.79,1.08,1.39);
    light(ridge,top+.32,1.18,1.33,10);
    box(facade,mid,top-.08,.012,L-.15,.118,.074,trim);
    box(facade,ridge,top+1.91,.013,5.15,.095,.081,trim);
    for(const x of [ridge-1.86,ridge+1.86])box(near,x,top,.016,.094,1.94,.075,trim);
    for(const [x,y] of [[ridge-2.59,.78],[ridge+2.59,.78],[ridge,2.9]]){
      for(const [r,d,col] of [[.45,.045,trim],[.34,.056,0xd1bb93],[.265,.066,0x35404a]]){
        facade.face([pt(x,top+y-r,d),pt(x+r,top+y,d),pt(x,top+y+r,d),pt(x-r,top+y,d)],0,col);
      }
    }
    return true;
  }
  if(b.i===655484189&&side===5){
    // Both openings on the street are boarded. The notice case stands
    // just outside the east corner, with its own little sheet-metal roof.
    panel(facade,mid,g-.47,.012,L,.97,6,0x894637);
    box(near,mid,g+.48,.016,L,.049,.081,trim);
    for(const f of [.33,.67]){
      box(facade,L*f,g+.51,.018,1.26,1.66,.074,trim);
      panel(facade,L*f,g+.58,.096,1.09,1.45,1,0x968a7e);
    }
    for(const x of [.28,2.11])box(near,x,g-.56,.61,.087,2.23,.09,0x694431,true);
    box(facade,1.19,g+.46,.58,1.92,1.21,.084,0x764832,true);
    box(facade,1.19,g+1.67,.43,2.12,.086,.51,0x706d6b,true);
    for(const [x,y,w,h,col] of [[.62,.65,.31,.39,0xd7d1b5],[.98,1.11,.4,.31,0xb4b8bc],
      [1.32,.56,.26,.4,0xb97756],[1.68,.7,.25,.36,0xe6e1d3],[1.51,1.18,.25,.26,0xd0d5d5]])
      panel(near,x,g+y,.673,w,h,0,col);
    box(near,L-.48,g-.5,.04,.108,1.39,.12,0x797a77);
    box(near,L-.48,g+.72,.04,.4,.87,.256,0xc0baab,true);
    const [x,y,z]=pt(L-.71,g+2.01,.04);
    b.plaque=[x,y,z,Math.atan2(-tz,tx),'32'];
    return true;
  }
  if(b.i===655484217&&side===1){
    // Orange double garage immediately east of Galvenā 44.
    for(const x of [L*.246,L*.754]){
      panel(facade,x,g-.12,.04,3.05,2.18,9,0x833325);
      box(near,x,g-.12,.062,.047,2.18,.04,0x472925);
    }
    for(let n=-2;n<=2;n++)panel(facade,mid+n*.81,top+1.55-.56*Math.abs(n),.04,.18,.18,0,0x634936);
    const q=pt(L*.246,0);b.doorPoint=[q[0],q[2]];
    return true;
  }
  if(b.i===662458285&&(side===0||side===1)){
    // Galvenā 11. Narrow openings, a single attic light, oxblood plinth.
    box(facade,mid,g-.51,.003,L,.53,.041,0x8e473a);
    for(const f of [.23,.76]){
      box(near,f*L,g+.64,.004,1.06,1.52,.032,0x704132);
      light(f*L,g+.69,.96,1.4,12);
    }
    if(side===0)light(mid,top+.63,1.01,1.36,13);
    return true;
  }
  if(b.i===658319912&&side===0){
    panel(facade,mid,g+1.32,.014,L,top-g-1.34,1,0xe2dbd2);
    return true;
  }
  if(b.i===658319912&&side===1){
    // Rīta 7A, the small shop on the corner of Galvenā iela.
    const x=L*.178,q=pt(x,0);
    b.doorPoint=[q[0],q[2]];
    box(facade,x,g-.44,.01,1.78,.41,.83,0x988b81);
    panel(facade,x,g-.03,.048,1.17,2.17,8,0x69423a);
    box(facade,x,g+2.21,.012,1.88,.153,.96,0x493739,true);
    for(const f of [.381,.619,.846])light(f*L,g+.61,1.39,1.64,10,0xdfcbbb);
    panel(facade,mid,top+.62,.035,1.11,1.13,13,0x9c8176);
    box(facade,mid,top+.075,.012,L*.82,.42,.13,0xf0ebe2);
    for(const [y,col] of [[.113,0x477f83],[.312,0x627d41]])
      panel(facade,mid,top+y,.15,L*.81,.095,0,col);
    return true;
  }
  if(b.i===627762236||b.i===627762237||b.i===659613506){
    // Dzirnavu 4. The red brick ends have no windows. Pale render fills
    // the long walls between the full-height brick piers.
    if(side%2===(b.i===627762237?1:0))return true;
    const spans=L>20?4:2;
    for(let n=0;n<spans;n++)panel(facade,(n+.5)*L/spans,g,.012,L/spans-.84,top-g-.16,1,0xeae3d9);
  }
  if(b.i===653641221&&side===3){
    // Ceriņu 2, three low windows beneath green rainwater goods.
    for(const x of [.16,.49,.811])light(L*x,g+.74,1.52,1.1,13,0xe5e2d9);
    box(facade,mid,top-.09,.255,L,.099,.11,0x365a40);
    box(facade,L-.18,g-.22,.06,.085,top-g+.18,.121,0x365a40);
    return true;
  }
  if(b.i===653641234&&side===1){
    // Ceriņu 6. The entrance stands a flight of stairs above the drive.
    const x=L*.69,q=pt(x,0);
    b.doorPoint=[q[0],q[2]];
    panel(facade,mid,g-.53,.012,L,1.17,3,0xba593b);
    for(const f of [.24,.7]){
      box(facade,L*f,g+3.26,.018,2.08,1.42,.02,0xae5a40);
      light(L*f,g+3.32,1.78,1.27,13);
    }
    panel(facade,x,g+.79,.053,1.29,2.11,7,0x502e24);
    box(near,x,g+2.94,.014,1.95,.11,.21,0x53463d);
    for(let n=0;n<7;n++){
      const d=.32*n;
      box(near,x,g-.59,d,1.43,1.38-.184*n,.329,0xa18e7c);
      for(const s of [-1,1])box(near,x+s*.8,g-.59,d,.17,1.99-.184*n,.32,0x80776a);
    }
    return true;
  }
  if(b.i===653641234&&side===9){
    panel(facade,mid,g-.58,.018,L,top-g+.58,1,0xb7b2a7);
    panel(facade,mid,g-.44,.043,3.36,2.14,0,0x2d2623);
    panel(facade,mid,g+.96,.052,3.36,.74,19,0xe8e5d9);
    for(const f of [.273,.731])light(L*f,g+2.51,1.3,1.3,13);
    return true;
  }
  return false;
}

function house(b,roads,[shell,facade,near,tiny]){
  // The mapped "shed" at the school is the transparent Skola bus shelter.
  // Keep the measured footprint in the collision grid, draw it in props.
  if(b.i===1308149117){b.appliedStacks=0;return}
  const y0=H(b.x,b.z);
  for(const {site} of [shell,facade,near,tiny])Object.assign(site,{foot:y0,top:y0+4,seed:Math.abs(b.i*31+7)%251+2,reveal:9});
  if(b.i===HOUSE16)return house16(b,[shell,facade,near,tiny],frame);
  if(b.i===GARAGE16)return garage16(b,[shell,facade,near,tiny],frame);
  let p=b.p.slice();
  // The L-shaped warehouse has a tall road-facing hall and a lower
  // courtyard range. One 41 m wide roof put its ridge over an empty yard.
  if(b.i===663984076&&!b.range&&!b.photos?.length){
    const range=(points,angle,width,eave,ridge,kind)=>{
      const x=points.reduce((s,v)=>s+v[0],0)/points.length,z=points.reduce((s,v)=>s+v[1],0)/points.length;
      const block={...b,x,z,p:points,range:kind,w:width,a:angle,
        fit:{angle,shape:'gable',pitch:(ridge-eave)*2/width,ridge,eaves:eave,offset:0,halfWidth:width/2}};
      house(block,roads,[shell,facade,near,tiny]);
      if(kind==='hall')b.plaque=block.plaque;
    };
    range([p[0],p[1],p[2],p[8]],1.599,8.24,3.54,5.63,'yard');
    range([p[2],[-223.0,-459.08],p[6],p[7]],-.119,6.32,3.54,5.34,'link');
    range([[-223.0,-459.08],p[3],p[4],p[5]],-.119,10.22,5.64,8.90,'hall');
    b.appliedStacks=0;
    return;
  }
  // The main section of Aizputes 17 spans only the eastern rectangle.
  // Keep the entire footprint for collisions. The rear wing has its own roof.
  const stepped=b.i===627762250&&b.dormers?.some(d=>d.wing);
  if(stepped)p=[[-219.40,-692.99],...p.slice(2)];
  const area=p.reduce((s,[x,z],i)=>{
    const [u,v]=p[(i+1)%p.length];return s+x*v-u*z;
  },0)/2;
  if(area>0)p.reverse();
  const edges=p.map((a,i)=>frame(a,p[(i+1)%p.length]));
  if((b.i===663984064||b.i===663984066)&&!b.photos?.length)return archedStore(b,edges,shell,facade,near);
  const factory=b.i===663984071,warehouse=b.i===659613547,greenShop=b.i===659613549;
  if(factory)b.screen=[];
  const r=random(b.i),pick=list=>list[Math.floor(r()*list.length)];
  const simple=p.length===4 && Math.abs(area)>.89*b.l*b.w;
  const cad=b.cad||{},fit=corridorFit(b),measured=b.measure;
  const survey=b.survey||{},design=finish[b.i];
  // Street observations refine the palette. Preserve documented facade
  // layouts, individually fitted windows and existing photo references.
  const ref={...design,...houseStyle(b),...b.visual};
  const byShelter=b.i===-64150080012003&&!b.photos?.length;
  const role=b.i===660320505?'barn':b.i===653822980||b.i===653822986?'workshop':survey.role;
  const originalIndex=i=>area>0?(p.length-2-i+p.length)%p.length:i;
  const blank=i=>survey.party?.includes(originalIndex(i));
  const baseStone=greenShop?0x68653a:({stone:0x81796a,wood:0x736057,brick:0x97644c,concrete:0x9b978f})[survey.base]||0x9f968a;
  const plant=role==='workshop',garage=role==='garage',greenhouse=role==='greenhouse',shop=role==='shop',civic=role==='public';
  const dwelling=['1110','1121','1122','1130'].includes(cad.use);
  const corridor=b.address?.startsWith('Baznīcas iela ')||
    b.address?.startsWith('Aizputes iela ')&&b.z>-859;
  const home=corridor&&(dwelling||role==='house')&&!b.visual;
  const shed=!dwelling&&(survey.role?['garage','outbuilding','barn','greenhouse','cellar','utility'].includes(role):
    cad.use==='1274'||cad.use==='1242'||(!cad.use&&(b.shed||Math.abs(area)<56)));
  const rise=factory||measured?.roof==='flat'?0:measured?.eaves!=null?
    Math.min(measured.height-measured.eaves,b.w*.51):Math.min(b.w*.235,(measured?.height||0)*.35);
  const fixed=!!fit?.halfWidth;
  const roofBase=b.i===663984069?7.3:fixed?fit.eaves:survey.mainEave??fit?.eaves??(measured?measured.height-rise:null);
  const wallHeight=roofBase?Math.max(shed?2.04:2.53,roofBase-(shed?.29:.575)):null;
  // A registered second floor can be in the attic. Don't squeeze a full
  // row of windows into the eaves when the wall is only one storey high.
  const reported=ref.floors||cad.floors||(measured?Math.max(1,Math.min(7,Math.round(wallHeight/3.05))):b.n);
  const level=shed?1:Math.max(1,Math.min(reported,wallHeight?Math.floor(wallHeight/2.39):reported));
  const attic=reported>level&&!shed;
  const flats=!shed&&!civic&&!plant&&!shop&&(level>=3||role==='flats'&&level>1),wide=b.w>19||b.l>72;
  // Parka namiņš: the registry describes the load-bearing timber, while
  // the public tourism photo shows pale brick facing and a side driveway.
  const lodge=b.i===659223427;
  const cladding=ref.wall||(!['paint',undefined].includes(survey.finish)?survey.finish:null)||cad.wall;
  const wood=!lodge&&(cladding?cladding==='wood':shed||(!flats&&!wide&&(cad.year?cad.year<1945:r()<.32)));
  const brick=lodge||(cladding?cladding==='brick':!wood&&r()<(flats?.65:.21));
  const panelWall=cladding==='concrete'||cladding==='panel';
  const prewar=cad.year&&cad.year<1945,modern=cad.year&&cad.year>=1995;
  const wall=byShelter?1:ref.slot??(panelWall?17:cladding==='metal'?6:wood?(shed?6:modern?19:2):brick?3:cladding==='masonry'&&shed?18:1);
  const wallTint=factory?0xae654b:colour(ref.tint,lodge?0xfaf8ea:pick(panelWall?[0xd1cdc0,0xcbc6b8,0xd4cbbc]:cladding==='metal'?[0x909a9b,0xbbbdb3,0x899183]:
    shed&&wood?[0xa2957d,0x844935,0x776659,0x7d7a70]:
    wood?[0xe7be77,0x9ca78c,0xbb966e,0xe5daac,0xb38a70,0x91aaab,0xc0ad8e]:
    brick?(prewar?[0xb26b51,0xd59068,0xecd6aa,0xd6ac87]:[0xe9dabb,0xe4ceb0,0xffefd8,0xe7e1d5,0xf5eddc,0xdccaaa]):
    [0xefe9d8,0xf8e5bb,0xdbcab7,0xfff3d9,0xeaba94,0xead6a4,0xe9e9de,0xc4d2c2]));
  const tileCandidate=!wide&&!shed&&!flats&&r()<.42;
  const roofTile=cad.roof?cad.roof==='tile':b.roofColor?b.roofColor[0]>b.roofColor[1]+16:tileCandidate;
  let roofTint=pick(roofTile?[0xc46b4b,0x9f4d36,0xbb5134,0x77554b]:
    [0x737676,0x96948d,0x6a6f75,0x57616b,0x9a4939,0x8e918c,0x48615e]);
  if(b.roofColor){
    // The airborne camera records a slight blue cast and muted contrast.
    const rgb=b.roofColor.map((v,i)=>Math.round(Math.max(46,Math.min(201,(v-[0,4,10][i])*1.15))));
    roofTint=(rgb[0]<<16)|(rgb[1]<<8)|rgb[2];
  }
  if(lodge)roofTint=0x836c6c;
  roofTint=colour(ref.roof,roofTint);
  const trim=colour(ref.trim,wood?cream:pick([cream,0xe7dfd1,0xdecdbb,0xaca294]));
  const storey=measured?wallHeight/level:flats?2.91:2.86+r()*.35;
  const heights=p.map(([x,z])=>H(x,z)),high=Math.max(...heights),low=Math.min(...heights);
  const ground=high-Math.min(.56,(high-low)*.44)+(shed?.15:.43);
  const top=ground+(wallHeight??(shed?(wide?4.7:2.58):level*storey));
  for(const {site} of [shell,facade,near,tiny])Object.assign(site,{foot:ground-.4,top,reveal:wood?4:shed?6:11});
  const flat=b.i===663984069||(fit?fit.shape==='flat':measured?measured.roof==='flat'||rise<.32:(flats&&r()<.71)||b.w>26);
  const slope=!fixed&&survey.mainEave?2*(measured.height-roofBase)/b.w:fit?fit.pitch:flat?0:measured?2*rise/Math.max(1,b.w):Math.min((shed||flats||wide?.22:.51+r()*.32),7.8/b.w);
  // Where the register is silent, a grey roof from before 1992 is of asbestos cement, as nearly all of the known ones are.
  const greyRoof=Math.max(...[16,8,0].map(s=>roofTint>>s&255))-Math.min(...[16,8,0].map(s=>roofTint>>s&255))<34;
  const roofSlot=ref.roofSlot??(flat||cad.roof==='bitumen'?1:roofTile?4:cad.roof==='slate'||!cad.roof&&cad.year<1992&&greyRoof?16:5);
  const hip=survey.hip??(fit?fit.shape==='hip':simple&&!flat&&!shed&&r()<.23&&!ref.gable);
  const mono=fit?.shape==='shed';
  const axis=fit?.angle??ref.gableAxis??b.a;
  const ca=Math.cos(axis),sa=Math.sin(axis),bx=b.x,bz=b.z;
  const X=q=>(q[0]-bx)*ca+(q[1]-bz)*sa,Z=q=>(q[1]-bz)*ca-(q[0]-bx)*sa;
  const lx=Math.min(...p.map(X)),hx=Math.max(...p.map(X)),lz=Math.min(...p.map(Z)),hz=Math.max(...p.map(Z));
  const mx=(lx+hx)*.5,mz=(lz+hz)*.5;
  const point=(x,z)=>[b.x+ca*x-sa*z,b.z+sa*x+ca*z];
  const shift=fit&&!mono?T.MathUtils.clamp((fit.offset??mz)-mz,-.36,.36):0;
  const planes=fixed?[q=>fit.halfWidth+Z(q)-fit.offset,q=>fit.halfWidth-Z(q)+fit.offset]:
    flat?[()=>0]:mono?[q=>Z(q)-lz]:[q=>Z(q)-lz-shift,q=>hz+shift-Z(q)];
  if(hip){
    const ratio=fit?.hipRatio||1.25,half=fit?.halfRidge,center=fit?.endOffset??mx;
    if(half!=null){
      const shoulder=(hz-lz)*.5+half*ratio;
      planes.push(q=>shoulder+(X(q)-center)*ratio,q=>shoulder-(X(q)-center)*ratio);
    }else planes.push(q=>(X(q)-lx)*ratio,q=>(hx-X(q))*ratio);
  }
  const height=q=>{
    let least=Infinity;
    for(let i=0;i<planes.length;i++)least=Math.min(least,planes[i](q));
    return top+slope*Math.max(fixed?0:-Infinity,least);
  };
  const under=[0,0],over=(e,s)=>{const q=e.spot(s,0);under[0]=q[0];under[1]=q[2];return height(under)};
  const outline=simple?overhang(p,edges,flat?.1:.29):p;
  // Earcut's positive winding points downward when its second coordinate
  // is world Z. Flip it so the shadow bias lifts away from the roof.
  const ridges=[];
  const sections=simple?[outline]:T.ShapeUtils.triangulateShape(outline.map(([x,z])=>new T.Vector2(x,z)),[]).map(t=>t.reverse().map(i=>outline[i]));
  for(let i=0;i<planes.length;i++){
    const f=planes[i];
    for(let section of sections){
      for(const other of planes)if(f!==other)section=clip(section,q=>other(q)-f(q));
      if(fixed&&section.length>=3){
        // A projecting bay can run past a measured drip line. Don't
        // extrapolate the slope down across the windows or into the soil.
        const apron=clip(section,q=>-f(q));
        if(apron.length>=3)shell.face(apron.map(q=>[q[0],top+.145,q[1],X(q)/4,Z(q)/4]),5,roofTint);
        section=clip(section,f);
      }
      if(section.length<3)continue;
      // Where this plane meets the next one there is a ridge.
      if(rich&&!flat)for(let j=i+1;j<planes.length;j++)section.forEach((q,k)=>{
        const u=section[(k+1)%section.length],g=planes[j];
        if(Math.abs(f(q)-g(q))<.004&&Math.abs(f(u)-g(u))<.004&&Math.hypot(u[0]-q[0],u[1]-q[1])>.3)ridges.push([q,u]);
      });
      shell.face(section.map(q=>[q[0],top+.145+slope*f(q),q[1],
        (i<2?X(q):Z(q))/(roofTile?3.7:4.5),-f(q)*Math.hypot(slope,1)/4]),
        roofSlot,roofTint);
    }
  }
  // Split gables at plane changes. This also keeps fascia boards flush
  // around nonrectangular footprints with sloping sides.
  function cuts(a,d){
    const t=[0,1];
    if(fixed)for(let i=0;i<planes.length;i++){
      const f=planes[i],u=f(a),v=f(d);
      if(u*v<0)t.push(u/(u-v));
    }
    for(let i=0;i<planes.length;i++)for(let j=i+1;j<planes.length;j++){
      const u=planes[i](a)-planes[j](a),v=planes[i](d)-planes[j](d);
      if(u*v<0){
        const k=u/(u-v),q=[a[0]+k*(d[0]-a[0]),a[1]+k*(d[1]-a[1])];
        if(k>.001&&k<.999&&top+slope*planes[i](q)<=height(q)+.0001)t.push(k);
      }
    }
    return t.length>2?t.sort((a,b)=>a-b):t;
  }
  const [rx,rz]=streetSide(b,roads);
  let front=0,score=-Infinity;
  let access=wallMatch(b,b.entry,p,edges,1.96);
  if(!access&&b.approach?.kind==='path'){
    const [x,z]=b.approach.p[0];
    let best=.8;
    edges.forEach(({tx,tz,length},i)=>{
      if(length<2.1||blank(i))return;
      const dx=x-p[i][0],dz=z-p[i][1],d=dz*tx-dx*tz,t=(dx*tx+dz*tz)/length;
      if(d>=0&&d<best&&t>.08&&t<.92){access={i,t};best=d}
    });
  }
  const pictures=new Map();
  for(const item of b.photos||[]){
    const side=wallMatch(b,item,p,edges,.5);
    if(side)pictures.set(side.i,item);
  }
  edges.forEach(({length,tx,tz},i)=>{
    const rank=(rz*tx-rx*tz)/Math.max(1,Math.hypot(rx,rz))+.55*length/b.l-(length<3?10:0)-(blank(i)?20:0)
      -(ref.bays&&length/ref.bays<1.78?6:0)
      +(garage&&Math.abs(tx*ca+tz*sa)<.4&&length>2.65?.85:0);
    if(rank>score){score=rank;front=i}
  });
  if(access&&!blank(access.i)&&(!ref.bays||edges[access.i].length/ref.bays>1.78))front=access.i;
  if(!access&&ref.entrySide!=null){
    const side=edges.findIndex((e,i)=>originalIndex(i)===ref.entrySide);
    if(side>=0)front=side;
  }
  // The documented stairwell projects 1.3 m beyond the east elevation.
  if(b.i===627441580&&survey.outline)front=edges.findIndex((e,i)=>originalIndex(i)===3);
  const doorAt=ref.door??(access?.i===front?access.t:.5);
  const windowStyle=ref.window??(b.i===658620068?12:lodge?10:plant?13:shop?14:civic?10:prewar&&wood?12:pick(flats?[11,13,14,15]:[10,11,12,13,14]));
  const room=random(b.i^0x2defb53);
  const doorStyle=ref.doorStyle??(shop||civic?8:b.i===663360199?7:pick([7,7,8]));
  const sash=colour(ref.sash,wood?trim:brick&&cad.year<1965?0xc2aa93:0xcec6b7);
  const balconyCol=pick([0x668483,0x9d6450,0xaba8a0,0xd7d8ce]);
  const width=ref.width??(shop?2.45:civic?1.67:plant?2.12:flats?1.69:1.16+r()*.4),wh=ref.wh??(shop?1.98:civic?1.81:flats?1.59:1.46+r()*.22);
  b.frontWall=originalIndex(front);b.doorPoint=null;b.entryMatched=access?.i===front;
  const extras=rich?trims({b,shell,facade,near,tiny,ridges,height,frame,ground,top,storey,slope,flat,simple,shed,dwelling,flats,wood,brick,home,
    wallTint,roofTint,roofSlot,baseStone,trim,sash,prewar,garage,plant,edges,p,outline,inside,axis:[ca,sa],random}):null;
  extras?.roof();
  const parts={b,fit,frame,shell,facade,near,ground,top,height,wall,wallTint,roofSlot,roofTint,trim,windowStyle,level,storey,baseStone};
  if(b.dormers)dormers(parts);
  if(b.projections)extensions(parts);
  for(let i=0;i<p.length;i++){
    const e=edges[i],{length:L,pt,spot,panel,box}=e;
    if(L<.025)continue;
    const j=(i+1)%p.length;
    const side=originalIndex(i);
    const southEnd=factory&&(side===10||side===11);
    // Six stretchers and twenty courses per tile, including mortar.
    const yardSide=warehouse&&side===1,material=yardSide?1:wall;
    const unit=southEnd||material===3?1.67:4;
    const base=ground-.04;
    const bottom=southEnd?Math.min(base,heights[i]+.32):base;
    const farBottom=southEnd?Math.min(base,heights[j]+.32):base;
    // Foundation and recessed shadow strip at the eaves.
    const footing=survey.base==='brick'?3:1,span=L/(footing===3?1.67:3);
    shell.face([spot(0,low-.6,0,0,1,.28),spot(L,low-.6,0,span,1,.28),
      spot(L,farBottom,0,span,0,.91),spot(0,bottom,0,0,0,.91)],footing,baseStone);
    const breaks=cuts(p[i],p[j]);
    for(let k=1;k<breaks.length;k++){
      const a=breaks[k-1]*L,d=breaks[k]*L;
      const y=over(e,a),Y=over(e,d);
      const vertex=(x,t,ao)=>spot(x,t,0,x/unit,(ground-t)/unit,ao);
      const tint=yardSide?0xd4cabc:southEnd?0xd4c9ba:byShelter?0xe7be82:wallTint;
      const band=southEnd?base+2.505:base;
      if(southEnd){
        const foot=x=>bottom+(farBottom-bottom)*x/L;
        shell.face([vertex(a,foot(a),.73),vertex(d,foot(d),.68),vertex(d,band,.93),vertex(a,band,1)],wall,0xb6a695);
      }
      shell.face([vertex(a,band,.74),vertex(d,band,.74),vertex(d,Y-.31,1),vertex(a,y-.31,1)],material,tint);
      shell.face([vertex(a,y-.31,1),vertex(d,Y-.31,1),vertex(d,Y+.142,.39),vertex(a,y+.142,.39)],material,tint);
    }
    const rim=frame(outline[i],outline[j]);
    const cap=cuts(outline[i],outline[j]);
    for(let k=1;k<cap.length;k++){
      const a=cap[k-1]*rim.length,d=cap[k]*rim.length;
      const y=over(rim,a),Y=over(rim,d);
      const extension=simple?0:.018;
      shell.face([rim.spot(a,y-.028,extension),rim.spot(d,Y-.028,extension),rim.spot(d,Y+.145,extension),rim.spot(a,y+.145,extension)],0,flat?metal:trim);
      if(simple)facade.face([rim.spot(a,y-.028),rim.spot(d,Y-.028),spot(L*cap[k],Y-.028),spot(L*cap[k-1],y-.028)],0,trim,.52);
    }
    if(pictures.has(i)){
      pictures.get(i).panel={a:p[i],d:p[j],base,top,depth:.022};
      continue;
    }
    if(L<1.6||blank(i))continue;
    extras?.wall(i,e,i===front);
    if(stepped&&originalIndex(i)===0)continue;
    if(home&&L>4){
      // Sheet-metal flashings, external downpipes and painted corner
      // boards follow each wall, including the recessed timber porches.
      const gutter=prewar?0x65594f:0x797977;
      if(Math.abs(e.tx*ca+e.tz*sa)>.83){
        const out=simple?.278:.063;
        box(facade,L/2,top-.12,out,L+.04,.139,.127,gutter);
        for(const pos of L>16?[.31,L-.31]:[L-.31]){
          box(near,pos,base+.06,.049,.097,top-base-.41,.118,gutter);
          box(near,pos,top-.4,.044,.116,.13,out+.08,gutter,true);
          box(near,pos,base+.04,.044,.134,.123,.35,gutter,true);
          for(let y=base+.54;y<top-.52;y+=1.72)box(near,pos,y,.022,.119,.052,.17,0x444846);
        }
      }
      if(wood)for(const pos of [.082,L-.082])box(near,pos,base,.005,.158,top-base,.063,trim);
      box(near,L*.5,base-.093,.012,L,.093,.092,baseStone);
    }
    if(byShelter){
      if(side===4)archedDoor(e,ground,facade,near,b);
      continue;
    }
    if(southEnd){
      factoryEnd(e,top,facade,near,side);
      if(side===11)continue;
    }else if(factory&&factoryWall(e,ground,top,facade,near,b,side))continue;
    if(b.i===663984069&&side===1){ // the street wall of the north building of Aizputes iela 7
      // The net hangs over the whole wall and once more below a lath between the storeys.
      b.screen=[{e,base,top},{e,base,top:base+3.2}];
      box(near,L*.5,base+3.2,.36,L,.07,.05,0xa98a5f);
    }
    if(addressDetails(parts,e,side,i===front))continue;
    if(design&&elevation(parts,e,side,i===front))continue;
    if(ref.streetFront&&streetElevation(parts,e,side))continue;
    if(warehouse){
      if(L>20){
        const n=Math.round(L/5.92),pitch=L/n;
        for(let k=0;k<n;k++){
          const x=(k+.5)*pitch;
          box(near,k*pitch+.17,base,0,.38,top-base,.18,0x935b43);
          if(k===3||k===6){
            panel(facade,x,base,.052,3.48,top-base-.15,9,0x915c4e);
            if(i===front&&!b.doorPoint){const q=pt(x,0);b.doorPoint=[q[0],q[2]]}
          }else{
            panel(facade,x,ground+1.12,.032,2.13,1.22,18,0x927966);
            box(near,x,ground+2.34,0,2.39,.14,.095,0x815b47);
          }
        }
      }
      continue;
    }
    if(greenShop&&L>10){
      const n=Math.abs(e.tz)>.7?3:2;
      for(let k=0;k<n;k++){
        const x=L*(k+.5)/n,w=k===0?2.12:1.75;
        box(facade,x,ground+.61,0,w+.3,1.57,.055,0x828344);
        panel(facade,x,ground+.74,.06,w,1.32,13,0x70665a);
        box(near,x,ground+.65,0,w+.19,.085,.19,0xe5ddd0);
      }
      continue;
    }
    if(greenhouse){
      for(let j=0,n=Math.ceil(L/1.26);j<n;j++){
        const x=L*(j+.5)/n;
        panel(facade,x,base+.24,.055,L/n-.045,top-base-.31,0,0x829c99);
        box(near,x-L/n/2,base+.24,.061,.041,top-base-.31,.034,0x505e54);
      }
      box(facade,L/2,top-.24,.04,L,.086,.084,0xd3cdbf);
      continue;
    }
    if(b.i===653641205&&level>1)panel(facade,L/2,ground+storey,.015,L,top-ground-storey,2,0x755341);
    if(b.i===659613503)box(facade,L/2,top-.49,0,L,.51,.1,0x345f54);
    if(b.i===658620068&&L>4)panel(facade,L*.25,ground,.014,L*.5,top-ground,1,0x999856);
    if(b.i===658620068&&originalIndex(i)===2){
      // A low polygonal canopy around the chamfered west bay.
      const y=ground+storey+.08;
      const corners=[pt(-1.32,y,-1.28),pt(-.16,y,.35),pt(L+.16,y,.35),pt(L+1.32,y,-1.28)];
      const apex=pt(L/2,y+1.04,-.96);
      for(const mid of [.045,L-.045])box(near,mid,base,.01,.095,y-base,.09,trim);
      for(let j=1;j<corners.length;j++){
        const a=corners[j-1],d=corners[j];
        facade.face([a,d,apex],0,0x4f5653);
        facade.face([a,d,[d[0],y-.15,d[2]],[a[0],y-.15,a[2]]],0,0x373c3d);
      }
    }
    if(b.i===-64150040112001&&i===front)panel(facade,L*.5,ground,.015,Math.min(L,3.8),top-ground,2,0x974836);
    if(b.i===1272836722)for(const x of [.22,L-.22])panel(facade,x,ground,.018,.4,top-ground,0,0xffedcc);
    if(L>3 && simple){
      const pipe=wood?trim:metal;
      box(near,.16,base-.17,0,.074,top-base+.13,.088,pipe);
      if(wood)panel(facade,L-.072,base,.018,.14,top-base,0,trim);
    }
    const crossed=b.dormers?.some(d=>d.cross);
    const gable=!crossed&&!flat&&!hip&&!mono&&simple&&Math.abs(e.tx*ca+e.tz*sa)<.32;
    if(!crossed&&!simple&&!flat&&!mono&&!hip&&attic&&L>3.32&&Math.abs(e.tx*ca+e.tz*sa)<.41){
      for(const mid of (L>7.5?[L*.38,L*.62]:[L*.5])){
        const clearance=Math.min(...[-.55,.55].map(off=>{
          const q=pt(mid+off,0);return height([q[0],q[2]])-top;
        }));
        if(clearance<1.38)continue;
        panel(facade,mid,top+.14,.042,1.04,Math.min(1.34,clearance-.31),windowStyle);
        box(near,mid,top+.085,.01,1.18,.08,.15,trim);
      }
    }else if(gable&&slope*(hz-lz)>3.7&&L>4.5){
      const att=Math.min(1.38,slope*(hz-lz)*.19);
      for(const x of (attic&&L>7.5&&slope*(hz-lz)>5.9?[L*.38,L*.62]:[L*.5])){
        panel(facade,x,top+.15,.048,1.04,att,windowStyle);
        box(near,x,top+.095,.01,1.2,.08,.15,trim);
      }
    }
    const actualBays=i===front&&ref.bays&&L/ref.bays>1.7?ref.bays:null;
    const count=actualBays||(lodge?2:Math.max(1,Math.round(L/(garage?3.5:shed?4.2:plant?5.7:civic?2.99:flats?3.17:3.47)))),pitch=L/count;
    // Reserve a small number plaque near the corner, clear of the downpipe.
    // The sign atlas is built after the walls, so it can share their frames.
    if(i===front&&b.address&&!shed&&pitch>2.42&&b.i!==655484189){
      const [x,y,z]=pt(.49,ground+1.62,.038);
      b.plaque=[x,y,z,Math.atan2(-e.tz,e.tx),b.address.split(' ').at(-1)];
    }
    const bays=flats&&L>25?Math.ceil(count/6):1;
    const doorWall=lodge?i===(front+2)%4:i===front;
    const desired=doorWall?T.MathUtils.clamp(doorAt,.01,.99):.5;
    const accessBay=Math.floor(desired*count);
    const main=doorWall&&b.i!==659223427;
    if(b.i===658319950&&L>12)for(let k=0;k<=count;k+=2){
      box(facade,Math.max(.18,Math.min(L-.18,pitch*k)),base,0,.33,top-base,.091,cream);
    }
    // Cases where the actual photograph shows attic lights over the entry.
    if(main&&!flat&&L>8&&[627762240,659791984,660320507].includes(b.i)){
      const multiple=b.i===627762240;
      const positions=multiple?[L*.18,L*.5,L*.82]:[L*.5];
      for(const mid of positions){
        const w=multiple?1.49:4.15,ht=multiple?1.4:1.75;
        const inset=multiple?1.58:.72, q=pt(mid,0,-inset);
        const deck=height([q[0],q[2]])+.145;
        box(facade,mid,deck-.28,-inset-2.27,w,ht+.28,2.27,wallTint,true);
        box(facade,mid,deck+ht,-inset-2.32,w+.36,.16,2.53,roofTint,true);
        for(const n of multiple?[0]:[-1,0,1])panel(facade,mid+n*1.24,deck+.17,.035-inset,1.04,ht-.35,windowStyle);
      }
    }
    for(let n=0;n<count;n++){
      if(southEnd&&(n+.5)*pitch>L-14.5)continue;
      const centre=Math.floor((Math.floor(n*bays/count)+.5)*count/bays);
      const door=doorWall&&(garage||(b.i===627762240?n===2||n===6:bays>1?
       (Math.floor(n*bays/count)===Math.floor(accessBay*bays/count)&&b.entryMatched?n===accessBay:centre===n):n===accessBay));
      const s=door&&n===accessBay&&!garage?T.MathUtils.clamp(L*desired,(n+.26)*pitch,(n+.74)*pitch):(n+.5)*pitch;
      const balcony=(b.i===663360201&&door)||(b.i===627441581&&n%4===1)||
        (!b.visual&&!design&&flats&&L>b.w*1.35&&(n%5===1||n%5===2));
      if(b.i===627762234)panel(facade,s,ground,.019,pitch-.025,top-ground,0,[0xf0964a,0xffc549,0xfff0cc][n%3]);
      if(door&&b.i===627762235)panel(facade,s,base,.024,pitch*.78,top-base,1,0x964638);
      if(b.i===627441529&&L>14){
        panel(facade,s,ground+1.14,.033,pitch-.08,top-ground-2.31,13,0x98b1c2);
        box(near,s,ground+3.46,.06,pitch,.098,.1,metal);
        continue;
      }
      for(let f=0;f<level;f++){
        const floor=ground+storey*f;
        if(door&&f===0){
          const w=Math.min(pitch*.82,plant?3.55:garage?3.12:shed?1.61:civic?2.03:shop||flats?1.58:1.12);
          const pos=pt(s,0),sidewalk=H(pos[0],pos[2]);
          if(b.gate&&!b.path){
            const [x,,z]=pt(s,0,.68),last=b.gate[2];
            // Avoid drawing a diagonal path through a side wall.
            if((last[1]-z)*e.tx-(last[0]-x)*e.tz>0)b.path=[...b.gate,[x,z]];
          }
          const threshold=Math.max(sidewalk+.025,floor-.13);
          const dh=Math.min(Math.max(1.42,top-threshold-.12),plant?3.52:garage?2.46:shed?2.04:2.21);
          if(!b.doorPoint||n===accessBay)b.doorPoint=[pos[0],pos[2]];
          const leaf=shed||plant?9:doorStyle;
          panel(facade,s,threshold,.05,w,dh,leaf,colour(ref.doorTint,doorPaint[leaf-7]));
          if(!shed&&!plant){
            const depth=Math.max(.08,threshold-sidewalk);
            box(near,s,sidewalk-.35,0,w+.54,depth+.34,.68,baseStone);
            box(near,s,sidewalk-.35,.68,w+.62,.35+depth*.55,.27,baseStone);
            box(near,s,threshold+dh+.04,0,w+.6,.116,.84,b.i===627762234?0xffbe27:metal,true);
            if(b.i===658319950)for(let k=0;k<4;k++)box(near,s,threshold-.1-k*.105,.61+k*.3,4.52,.113,.36,baseStone);
            for(let side of [-1,1])box(near,s+side*(w*.5+.13),threshold+1.89,0,.066,.36,.25,trim);
            extras?.door(e,s,threshold,w,dh,n===accessBay);
          }
          continue;
        }
        if(garage||role==='cellar'||role==='utility'||(shed&&r()<.6))continue;
        if(door&&f>0&&b.i===627762237){
          // Opposite landings light the stairs through alternating low windows.
          for(const k of [-1,1])panel(facade,s+k*.45,floor+.29+k*storey*.25,.05,1.56,.53,13);
          continue;
        }
        if(door&&f>0&&b.i===627441580){
          panel(facade,s,floor-.31,.06,1.45,1.96,12);
          box(near,s,floor-.41,0,1.57,.087,.174,trim);
          continue;
        }
        if(door&&f>0&&(b.i===627762235||b.i===663360199)){
          const high=b.i===663360199;
          panel(facade,s,floor+.29,.064,Math.min(pitch*.68,1.8),high?storey-.37:.74,high?13:14);
          continue;
        }
        const glass=!ref.window&&flats&&r()<.48?pick([11,13,14,15]):windowStyle;
        const h=lodge?(gable?.72:1.55):shed?.51:Math.min(wh,storey-.98),w=lodge?(gable?.52:1.12):Math.min(pitch*.73,shed?1.08:width);
        const sill=floor+(lodge&&gable?1.35:shed?Math.min(1.57,top-ground-.72):shop?.56:plant?Math.min(1.64,storey-h-.17):.79);
        const shade=pick([0xf0f0eb,0xe3e6ee,0xffffff,0xfff3dc,0xf9fcff]);
        const light=room();
        panel(facade,s,sill,.045,w,h,glass+(light<.38?0:light<.81?10:16),shade);
        if(rich&&!shed)extras.window(e,s,sill,w,h,{material,tint:yardSide?0xd4cabc:wallTint,pitch,band:!!ref.sash,base,flowers:home&&!f&&!flats&&w>1&&Math.abs(b.i+17*n+31*i)%5===0});
        else if(home&&pitch>w+.44){
          for(const side of [-1,1])box(near,s+side*(w*.5+.039),sill-.026,.006,.076,h+.11,.109,sash);
          box(near,s,sill+h,.017,w+.216,.096,.112,sash);
          // A few window boxes on the older low houses. Keep these out
          // of the survey statistics and off photo-matched elevations.
          if(!f&&!flats&&w>1&&Math.abs(b.i+17*n+31*i)%5===0){
            box(near,s,sill-.067,.12,w*.76,.16,.212,0x8e5140,true);
            for(let j=-3;j<=3;j++){
              const x=s+j*w*.097;
              box(near,x,sill+.081,.148,.14,.12+.033*Math.sin(j),.13,0x4c692f);
              box(near,x,sill+.164+.044*Math.cos(j*2),.213,.064,.071,.084,j%3?0xba3541:0xee989c);
            }
          }
        }else if(!wood&&!shed&&pitch>w+.24&&(ref.sash||i===front&&dwelling)){
          // Sloped reveals catch the light on the outside edge, with the
          // frame a few centimetres behind. Three quads in the near mesh.
          const edge=(side,head,out)=>spot(s+side*(w*.5+out*.067),
            sill+head*(h+out*.072),.044+out*.057,0,0,out?1:.52);
          for(const side of [-1,1])near.face([edge(side,0,0),edge(side,0,1),
            edge(side,1,1),edge(side,1,0)],0,sash);
          near.face([edge(-1,1,0),edge(-1,1,1),edge(1,1,1),edge(1,1,0)],0,sash,.85);
        }
        if(b.i===655484243){
          for(let n=-3;n<=3;n++)box(near,s+n*w*.15,sill+h+.11-.011*n*n,0,w*.136,.13,.115,0xa55739);
        }
        if(b.i===653822984&&n%3===0)panel(facade,s,sill,.054,w,h*.8,3,0x916e59);
        if(!shed&&!rich){
          // Projecting sill and lintel catch directional shadows close up.
          box(near,s,sill-.067,0,w+.17,.077,.155,trim);
          if(wood){
            panel(near,s,sill+h,.056,w+.24,.124,0,sash);
            for(let side of [-1,1])panel(near,s+side*(w*.5+.046),sill,.034,.116,h,0,sash);
          }
        }
        if(balcony&&f>0){
          box(facade,s,floor-.09,0,pitch-.11,.14,1.03,baseStone,true);
          box(facade,s,floor+.09,.95,pitch-.18,.78,.061,balconyCol,true);
          box(near,s,floor+1,.95,pitch-.12,.06,.076,metal);
          for(let side of [-1,1])box(near,s+side*(pitch*.5-.093),floor+.038,0,.032,.97,1.01,metal);
        }
      }
    }
  }
  // One stove per house. Keep the actual top of its modelled flue, including
  // roof pitch and the local ground height, for the winter smoke.
  const stove=(x,z,y)=>{
    if(festive&&!b.stove&&(dwelling||role==='house')&&!flats&&!shed)b.stove={x,y,z};
  };
  b.appliedStacks=0;
  if(b.stacks?.length){
    for(const [x,z,rise] of b.stacks){
      if(!inside(x,z,p))continue;
      b.appliedStacks++;
      const axis=frame([x-ca*.5,z-sa*.5],[x+ca*.5,z+sa*.5]);
      const peak=height([x,z])+.145+rise;
      stove(x,z,peak+.05);
      axis.box(shell,.5,peak-rise-.92,-.235,.61,rise+.9,.47,prewar?0x984f35:0x9d7760,true,rich?3:0);
      if(rich)extras.stack(axis,peak-.03,.61,.47,prewar?0x984f35:0x9d7760);
      else axis.box(facade,.5,peak-.03,-.302,.744,.096,.604,metal,true);
    }
  }else if(b.i===-64150060021005){
    // Two capped flues flanking the porch and a wider stack by the garage.
    for(const [u,v,w,rise] of [[4.83,-2.16,.47,1.71],[-.46,-2.16,.47,1.71],[-3.97,-.72,1.06,.87]]){
      const axis=frame(point(u-.5,v),point(u+.5,v)),y=height(point(u,v));
      stove(...point(u,v),y+rise+.25);
      axis.box(shell,.5,y-.93,-.24,w,rise+.93,.48,0xb96c4b,true,rich?3:0);
      axis.box(facade,.5,y+rise,-.31,w+.13,.116,.62,0x563832,true);
      if(w<.5)axis.box(near,.5,y+rise+.112,-.22,.37,.14,.44,0x383335,true);
    }
  }else if(warehouse){
    const axis=frame(point(4.5,-4.2),point(5.5,-4.2));
    axis.box(shell,.5,top-.28,-.19,.41,5.51,.38,0x625e51,true,rich?3:0);
    axis.box(near,.5,top+5.23,-.24,.5,.136,.48,0x403f39,true);
  }else if((simple||home&&p.length>4)&&!shed&&!plant){
    const count=b.i===627762250||b.i===659613555?2:flats?Math.ceil(b.l/22):1;
    for(let i=0;i<count;i++){
      const u=mx+(i+.39+r()*.22-count*.5)*(hx-lx)*.83/count;
      const v=(fit?.halfWidth?fit.offset:mz)+(r()-.5)*Math.min((hz-lz)*.31,2.1);
      if(!simple&&!inside(...point(u,v),p))continue;
      const bottom=height(point(u,v))-.75,brickTint=pick([0x9b523a,0xd0b398,0x835540]);
      const axis=frame(point(u-.5,v),point(u+.5,v));
      stove(...point(u,v),bottom+1.98);
      axis.box(shell,.5,bottom,-.27,.64,1.88,.54,brickTint,true,rich?3:0);
      if(rich)extras.stack(axis,bottom+1.88,.64,.54,brickTint);
      else axis.box(facade,.5,bottom+1.88,-.34,.78,.104,.68,metal,true);
      if(!flat&&r()<.34){
        axis.box(near,.5,bottom+1.98,-.032,.046,1.26,.046,metal,true);
        axis.box(near,.5,bottom+3.1,-.032,.89,.032,.032,metal,true);
      }
    }
  }
}

// The smallest things are only made for strong computers.
const layers=compact=>[layer(),layer(),layer(!compact),layer(ultra&&!compact)];
// One opaque draw per cell. Order the indices by detail so a smaller
// draw range drops close-up trim first, then the windows in heavy fog.
export function meshCell(list,roads,material,compact=false,parts=layers(compact)){
  for(const p of parts)p.empty();
  for(const b of list)house(b,roads,parts);
  const geo=new T.BufferGeometry();
  const nv=parts.reduce((s,p)=>s+p.count,0);
  function attribute(key,name,size,Type,normalized=false){
    const array=new Type(nv*size);
    let start=0;
    for(const p of parts){const a=p.part(key,size);array.set(a,start);start+=a.length}
    geo.setAttribute(name,new T.BufferAttribute(array,size,normalized));
  }
  attribute('xyz','position',3,Float32Array);
  if(!compact)attribute('tex','uv',2,Float32Array);
  attribute('rgb','color',3,Uint8Array,true);
  attribute('normal','normal',3,Int8Array,true);
  if(compact){
    // No material atlas shader. Paint window glass directly in the vertex colours.
    const rgb=geo.attributes.color.array;
    let i=0;
    for(const part of parts){
      const tile=part.part('tile',1);
      for(let k=0;k<tile.length;k++,i+=3){
        const slot=tile[k];
        if(slot>=10&&slot<=14||slot>=20){rgb[i]=25;rgb[i+1]=39;rgb[i+2]=48}
      }
    }
  }else{
    attribute('tile','tile',1,Uint8Array);
    if(rich)attribute('about','about',4,Uint8Array);
  }
  const ni=parts.reduce((s,p)=>s+p.indices.length,0);
  const indices=nv<65536?new Uint16Array(ni):new Uint32Array(ni);
  const counts=[];
  let base=0,k=0;
  for(const p of parts){
    const from=p.indices;
    for(let i=0;i<from.length;i++)indices[k++]=from[i]+base;
    base+=p.count;
    counts.push(k);
  }
  geo.setIndex(new T.BufferAttribute(indices,1));
  // hazeEnd also needs the box. Keep it and use its centre for the same sphere
  // as Three.js, without scanning these packed positions for a second box.
  geo.computeBoundingBox();
  const sphere=geo.boundingSphere=new T.Sphere(),xyz=geo.attributes.position.array;
  const {x,y,z}=geo.boundingBox.getCenter(sphere.center);
  let far=0;
  for(let i=0;i<xyz.length;i+=3){
    const dx=xyz[i]-x,dy=xyz[i+1]-y,dz=xyz[i+2]-z;
    far=Math.max(far,dx*dx+dy*dy+dz*dz);
  }
  sphere.radius=Math.sqrt(far);
  const mesh=new T.Mesh(geo,material);
  mesh.name='Priekule · ēkas';
  for(const b of list)if(b.screen?.length)mesh.add(safetyScreen(b.screen));
  for(const b of list)if(b.panes?.length)mesh.add(clearPanes(b.panes));
  mesh.receiveShadow=true;
  mesh.matrixAutoUpdate=false;
  return {mesh,counts,...geo.boundingSphere};
}

export function roadVectors(town){
  const roads=[];
  for(const {p,w} of town.roads||[])if(w>=3){
    for(let i=1;i<p.length;i++){
      const [x,z]=p[i-1],u=p[i][0]-x,v=p[i][1]-z;
      roads.push([x,z,u,v,1/Math.max(.001,u*u+v*v)]);
    }
  }
  return roads;
}
const block=134,margin=250;
// Each group of buildings lies in one row. Index the road segments once in their original order,
// including both sides of each row so a house at the edge can still find the next street.
export function roadRows(roads){
  const rows=new Map();
  for(const road of roads){
    const z=road[1],end=z+road[3],last=Math.floor((Math.max(z,end)+margin)/block);
    for(let i=Math.floor((Math.min(z,end)-margin)/block);i<=last;i++){
      if(!rows.has(i))rows.set(i,[]);
      rows.get(i).push(road);
    }
  }
  return list=>roadsNear(list,rows.get(Math.floor(list[0].z/block))||[]);
}
/** Only the roads that streetSide() can find from these buildings, in the same order. The whole network for each house took a phone half a second. */
function roadsNear(list,roads){
  let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;
  for(const {x,z} of list){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}
  // Parts of a building have a middle of their own, so there is some room to spare.
  const R=margin,near=[];
  for(let i=0;i<roads.length;i++){
    const r=roads[i],x=r[0],z=r[1],X=x+r[2],Z=z+r[3];
    if(Math.min(x,X)<c+R&&Math.max(x,X)>a-R&&Math.min(z,Z)<d+R&&Math.max(z,Z)>b-R)near.push(r);
  }
  return near;
}
// The fallback sees 135 m. Build small groups before they enter view and keep a margin
// when turning back. Collision footprints in town.js stay in place across the whole map.
export function nearbyBuildings(scene){
  const cells=[],point=new T.Vector2(Infinity,Infinity);
  function add(list,make){
    const box=new T.Box2();
    for(const {box:[x,z,X,Z]} of list){
      box.expandByPoint(new T.Vector2(x,z));box.expandByPoint(new T.Vector2(X,Z));
    }
    cells.push({box,make,mesh:null});
  }
  function update(x,z){
    if((x-point.x)**2+(z-point.y)**2<12**2)return;
    point.set(x,z);
    for(const cell of cells){
      const d=cell.box.distanceToPoint(point);
      if(!cell.mesh&&d<180){
        cell.mesh=cell.make();
        scene.add(cell.mesh);
      }else if(cell.mesh&&d>224){
        scene.remove(cell.mesh);
        // Materials can be shared by other blocks, but the geometry belongs to this one.
        cell.mesh.traverse(o=>o.geometry?.dispose());
        cell.mesh=null;
      }
    }
  }
  return {add,update};
}
export function architecture(scene,town,excluded=new Set(),nearby=null){
  const groups=new Map(),cells=[],near=roadRows(roadVectors(town));
  for(const b of town.buildings){
    if(excluded.has(b.i)||b.p.length<3)continue;
    const key=Math.floor(b.x/block)*1000+Math.floor(b.z/block);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(b);
  }
  if(nearby){
    const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    for(const list of groups.values())nearby.add(list,()=>{
      // The builder annotates its working copy with doors, chimneys and panes.
      const {mesh}=meshCell(list.map(b=>({...b})),near(list),material,true);
      mesh.userData.source='src/buildings.js';
      return mesh;
    });
    return nearby.update;
  }
  // All cells are put together in the same room, instead of a new one that grows for each.
  const material=surfaces(),parts=layers(false);
  for(const list of groups.values()){
    const cell=meshCell(list,near(list),material,false,parts);
    scene.add(cell.mesh);cells.push(cell);
  }
  return seldom((x,z)=>{
    for(let i=0;i<cells.length;i++){
      const {mesh,counts,center,radius}=cells[i],dx=center.x-x,dz=center.z-z,d=Math.sqrt(dx*dx+dz*dz)-radius;
      mesh.visible=d<425;
      if(!mesh.visible)continue;
      mesh.castShadow=d<110;
      mesh.geometry.setDrawRange(0,counts[d<(ultra?70:0)?3:d<(ultra?190:90)?2:d<(ultra?340:282)?1:0]);
    }
  });
}
