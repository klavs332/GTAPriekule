// Prefer surveyed planes, cadastral structure and sampled roof colours.
// The decorative treatment of unobserved facades is an approximation.
import * as T from 'three';
import {litWindow,paneNumber} from './night.js';
import {H} from './height.js';
import {inside} from './town.js';
import {dormers} from './dormers.js';
import {finish,extensions,elevation} from './corridor.js';

function random(seed) {
  let state=(seed^0x5bad5eed)>>>0;
  return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
}

// Each 256px tile has a gutter for the mip chain. The first seven are
// seamless materials, the remaining ones are complete doors and windows.
function surfaces(){
  const c=document.createElement('canvas'),r=random(913);
  c.width=1024;c.height=2048;
  const g=c.getContext('2d',{alpha:false});
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const grey=v=>'rgb('+v+','+v+','+v+')';
  function gradient(y,h,...colors){
    const a=g.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));
    return a;
  }
  // Keep the frame consistent on each building but vary the room behind it.
  for(let slot=0;slot<32;slot++){
    const t=slot<20?slot:10+(slot-20)%6,room=slot<20?0:slot<26?1:2;
    g.save();
    g.translate(256*(slot%4)+8,256*(slot>>2)+8);
    rect(-8,-8,256,256,t===0?'white':'#ece9e3');
    g.beginPath();g.rect(0,0,240,240);g.clip();
    if(t===2){ // limewashed horizontal boards
      for(let y=0;y<240;y+=10){
        rect(0,y,240,10,gradient(y,10,'#b3b0ac','#e9e9e7',grey(228+Math.floor(r()*24)),'#fff'));
        for(let i=0;i<30;i++)rect(240*r(),y+10*r(),4+r()*50,.5,'#46371914');
      }
    }else if(t===3){
      rect(0,0,240,240,'#c4bcb2');
      for(let j=0;j<20;j++)for(let i=-1;i<6;i++){
        const x=i*40+(j%2)*20,y=j*12;
        rect(x,y,38.5,10.5,grey(207+Math.floor(r()*48)));
        rect(x,y,38.5,1,'#ffffff6b');rect(x,y+9.5,38.5,1,'#66564355');
      }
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
        const wood=t===7?'#714634':t===8?'#455b55':'#7e7567';
        rect(12,14,216,218,wood);
        const n=t===9?10:2;
        for(let j=0;j<2;j++)for(let i=0;i<n;i++){
          const x=18+204*i/n,y=19+j*106;
          rect(x,y,204/n-6,99,'#2c221c91');
          rect(x+2,y+2,204/n-7,97,'#ffffff7c');
          rect(x+4,y+4,204/n-10,93,t===8&&!j?'#293844':wood);
        }
        rect(183,109,23,4,'#d7c593');rect(203,109,4,13,'#c5b083');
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
        g.restore();
        for(const x of (t>=14?[84,156]:[120])){
          rect(x-6,17,14,207,'#322a267d');rect(x-5,17,10,207,frame);
        }
        if(t%2===0){rect(15,76,210,12,'#40363596');rect(15,76,210,9,frame)}
        rect(0,228,240,12,'#b2aa9e');rect(0,228,240,5,'#fffae9');
      }
    }
    if(t>0&&t<7||t>=16){
      for(let i=0;i<410;i++)rect(r()*240,r()*240,2+r()*13,4+r()*15,'#44352708');
      for(let i=0;i<8700;i++)rect(r()*240,r()*240,r()*2,1.25,r()<.5?'#362f2b26':'#ffffff41');
    }
    g.restore();
    const x=slot%4*256,y=(slot>>2)*256;
    for(let d of [0,248]){
      g.drawImage(c,x+(d?8:240),y+8,8,240,x+d,y+8,8,240);
      g.drawImage(c,x,y+(d?8:240),256,8,x,y+d,256,8);
    }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    s.vertexShader='attribute float tile; varying float cell; flat varying float pane;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\ncell=tile;pane='+paneNumber+';');
    s.fragmentShader='varying float cell; flat varying float pane;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 q = vMapUv * vec2(1.,-1.);
      vec2 stepUV = q * vec2(240./1024.,240./2048.);
      float slot = floor(cell+.5);
      vec2 origin = vec2(mod(slot,4.),7.-floor(slot/4.));
      vec2 uvTile = (origin*256.+8.+240.*fract(q))/vec2(1024.,2048.);
      diffuseColor *= textureGrad(map, uvTile, clamp(dFdx(stepUV),-.007,.007), clamp(dFdy(stepUV),-.007,.007));
      vec2 glass=abs(fract(q)-.5);
      bool window=slot>9.5&&slot<15.5&&max(glass.x,glass.y)<.415;`).replace('#include <emissivemap_fragment>',litWindow('pane','window?1.:0.'));
  };
  return mat;
}

const colors=new Map();
function layer(){
  const xyz=[],tex=[],rgb=[],tile=[],index=[];
  // Convex polygon points carry metres and UV. Winding follows outside.
  function face(p,id,color,tint=1){
    if(p.length<3)return;
    let c=colors.get(color);
    if(!c){c=new T.Color(color);colors.set(color,c)}
    let base=tile.length;
    for(const [x,y,z,u=.5,v=.5,shade=1] of p){
      xyz.push(x,y,z);tex.push(u,v);tile.push(id);
      let light=shade*255*tint;
      rgb.push(Math.round(c.r*light),Math.round(c.g*light),Math.round(c.b*light));
    }
    for(let i=2;i<p.length;i++)index.push(base+i-1,base+i,base);
  }
  return {xyz,tex,rgb,tile,index,face};
}

const white=0xffffff,cream=0xfff6df,metal=0x5d6060;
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
// Frame along an outside edge. Positive depth extends towards the viewer.
function frame(a,b){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1])||.001;
  const tx=(b[0]-a[0])/length,tz=(b[1]-a[1])/length;
  const pt=(s,y,d=0,u,v,k)=>[a[0]+s*tx-d*tz,y,a[1]+s*tz+d*tx,u,v,k];
  function panel(batch,x,y,d,w,h,id,col=white){
    batch.face([pt(x-w/2,y,d,.004,.996),pt(x+w/2,y,d,.996,.996),
      pt(x+w/2,y+h,d,.996,.004),pt(x-w/2,y+h,d,.004,.004)],id,col);
  }
  function box(batch,x,y,d,w,h,depth,col,closed=false){
    const l=x-w*.5,r=x+w*.5,e=d+depth;
    const p=pt(l,y,d),q=pt(r,y,d),s=pt(l,y,e),t=pt(r,y,e);
    const P=pt(l,y+h,d),Q=pt(r,y+h,d),S=pt(l,y+h,e),U=pt(r,y+h,e);
    batch.face([s,t,U,S],0,col);batch.face([p,s,S,P],0,col);
    batch.face([t,q,Q,U],0,col);batch.face([S,U,Q,P],0,col);
    if(closed){batch.face([q,p,P,Q],0,col);batch.face([p,q,t,s],0,col,.7)}
  }
  return {length,pt,panel,box,tx,tz};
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
  let dx=0,dz=0,d2=150**2;
  for(const [x,z,u,v,f] of roads){
    const t=Math.max(0,Math.min(1,((b.x-x)*u+(b.z-z)*v)*f));
    const X=x+u*t-b.x,Z=z+v*t-b.z,q=X*X+Z*Z;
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
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.57,depthWrite:false,side:T.DoubleSide}));
  mesh.receiveShadow=true;
  return mesh;
}

function house(b,roads,[shell,facade,near]){
  // The mapped "shed" at the school is the transparent Skola bus shelter.
  // Keep the measured footprint in the collision grid, draw it in props.
  if(b.i===1308149117){b.appliedStacks=0;return}
  let p=b.p.slice();
  // The L-shaped warehouse has a tall road-facing hall and a lower
  // courtyard range. One 41 m wide roof put its ridge over an empty yard.
  if(b.i===663984076&&!b.range&&!b.photos?.length){
    const range=(points,angle,width,eave,ridge,kind)=>{
      const x=points.reduce((s,v)=>s+v[0],0)/points.length,z=points.reduce((s,v)=>s+v[1],0)/points.length;
      const block={...b,x,z,p:points,range:kind,w:width,a:angle,
        fit:{angle,shape:'gable',pitch:(ridge-eave)*2/width,ridge,eaves:eave,offset:0,halfWidth:width/2}};
      house(block,roads,[shell,facade,near]);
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
  const cad=b.cad||{},fit=b.fit,measured=b.measure;
  const survey=b.survey||{},design=finish[b.i],ref=design?{...design,...b.visual}:b.visual||{};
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
  const flat=b.i===663984069||(fit?fit.shape==='flat':measured?measured.roof==='flat'||rise<.32:(flats&&r()<.71)||b.w>26);
  const slope=!fixed&&survey.mainEave?2*(measured.height-roofBase)/b.w:fit?fit.pitch:flat?0:measured?2*rise/Math.max(1,b.w):Math.min((shed||flats||wide?.22:.51+r()*.32),7.8/b.w);
  const roofSlot=flat||cad.roof==='bitumen'?1:roofTile?4:cad.roof==='slate'?16:5;
  const hip=survey.hip??(fit?fit.shape==='hip':simple&&!flat&&!shed&&r()<.23);
  const mono=fit?.shape==='shed';
  const ca=Math.cos(fit?.angle??b.a),sa=Math.sin(fit?.angle??b.a);
  const X=([x,z])=>(x-b.x)*ca+(z-b.z)*sa,Z=([x,z])=>(z-b.z)*ca-(x-b.x)*sa;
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
  const height=q=>top+slope*Math.max(fixed?0:-Infinity,Math.min(...planes.map(f=>f(q))));
  const outline=simple?overhang(p,edges,flat?.1:.29):p;
  // Earcut's positive winding points downward when its second coordinate
  // is world Z. Flip it so the shadow bias lifts away from the roof.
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
      shell.face(section.map(q=>[q[0],top+.145+slope*f(q),q[1],
        (i<2?X(q):Z(q))/(roofTile?3.7:4.5),-f(q)*Math.hypot(slope,1)/4]),
        roofSlot,roofTint);
    }
  }
  // Split gables at plane changes. This also keeps fascia boards flush
  // around nonrectangular footprints with sloping sides.
  function cuts(a,d){
    const t=[0,1];
    if(fixed)for(const f of planes){
      const u=f(a),v=f(d);
      if(u*v<0)t.push(u/(u-v));
    }
    for(let i=0;i<planes.length;i++)for(let j=i+1;j<planes.length;j++){
      const u=planes[i](a)-planes[j](a),v=planes[i](d)-planes[j](d);
      if(u*v<0){
        const k=u/(u-v),q=[a[0]+k*(d[0]-a[0]),a[1]+k*(d[1]-a[1])];
        if(k>.001&&k<.999&&top+slope*planes[i](q)<=height(q)+.0001)t.push(k);
      }
    }
    return t.sort((a,b)=>a-b);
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
  // The documented stairwell projects 1.3 m beyond the east elevation.
  if(b.i===627441580&&survey.outline)front=edges.findIndex((e,i)=>originalIndex(i)===3);
  const doorAt=ref.door??(access?.i===front?access.t:.5);
  const windowStyle=ref.window??(b.i===658620068?12:lodge?10:plant?13:shop?14:civic?10:prewar&&wood?12:pick(flats?[11,13,14,15]:[10,11,12,13,14]));
  const room=random(b.i^0x2defb53);
  const doorStyle=shop||civic?8:b.i===663360199?7:pick([7,7,8]);
  const balconyCol=pick([0x668483,0x9d6450,0xaba8a0,0xd7d8ce]);
  const width=ref.width??(shop?2.45:civic?1.67:plant?2.12:flats?1.69:1.16+r()*.4),wh=ref.wh??(shop?1.98:civic?1.81:flats?1.59:1.46+r()*.22);
  b.frontWall=originalIndex(front);b.doorPoint=null;b.entryMatched=access?.i===front;
  const parts={b,frame,shell,facade,near,ground,top,height,wall,wallTint,roofSlot,roofTint,trim,windowStyle,level,storey,baseStone};
  if(b.dormers)dormers(parts);
  if(b.projections)extensions(parts);
  for(let i=0;i<p.length;i++){
    const e=edges[i],{length:L,pt,panel,box}=e;
    if(L<.025)continue;
    const j=(i+1)%p.length;
    const side=originalIndex(i);
    const southEnd=factory&&(side===10||side===11);
    const unit=southEnd?1.67:brick?3.15:4;
    const base=ground-.04;
    const bottom=southEnd?Math.min(base,heights[i]+.32):base;
    const farBottom=southEnd?Math.min(base,heights[j]+.32):base;
    // Foundation and recessed shadow strip at the eaves.
    shell.face([pt(0,low-.6,0,0,1),pt(L,low-.6,0,L/3,1),pt(L,farBottom,0,L/3,0),pt(0,bottom,0,0,0)],survey.base==='brick'?3:1,baseStone);
    const breaks=cuts(p[i],p[j]);
    for(let k=1;k<breaks.length;k++){
      const a=breaks[k-1]*L,d=breaks[k]*L;
      const A=pt(a,0),D=pt(d,0);
      const y=height([A[0],A[2]]),Y=height([D[0],D[2]]);
      const vertex=(x,t,ao)=>pt(x,t,0,x/unit,(ground-t)/unit,ao);
      const tint=southEnd?0xd4c9ba:byShelter?0xe7be82:wallTint;
      const band=southEnd?base+2.505:base;
      if(southEnd){
        const foot=x=>bottom+(farBottom-bottom)*x/L;
        shell.face([vertex(a,foot(a),.73),vertex(d,foot(d),.68),vertex(d,band,.93),vertex(a,band,1)],wall,0xb6a695);
      }
      shell.face([vertex(a,band,.83),vertex(d,band,.83),vertex(d,Y-.31,1),vertex(a,y-.31,1)],wall,tint);
      shell.face([vertex(a,y-.31,1),vertex(d,Y-.31,1),vertex(d,Y+.142,.56),vertex(a,y+.142,.56)],wall,tint);
    }
    const rim=frame(outline[i],outline[j]);
    const cap=cuts(outline[i],outline[j]);
    for(let k=1;k<cap.length;k++){
      const a=cap[k-1]*rim.length,d=cap[k]*rim.length;
      const A=rim.pt(a,0),D=rim.pt(d,0);
      const y=height([A[0],A[2]]),Y=height([D[0],D[2]]);
      const extension=simple?0:.018;
      shell.face([rim.pt(a,y-.028,extension),rim.pt(d,Y-.028,extension),rim.pt(d,Y+.145,extension),rim.pt(a,y+.145,extension)],0,flat?metal:trim);
      if(simple)facade.face([rim.pt(a,y-.028),rim.pt(d,Y-.028),pt(L*cap[k],Y-.028),pt(L*cap[k-1],y-.028)],0,trim,.52);
    }
    if(pictures.has(i)){
      pictures.get(i).panel={a:p[i],d:p[j],base,top,depth:.022};
      continue;
    }
    if(L<1.6||blank(i))continue;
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
    if(design&&elevation(parts,e,originalIndex(i),i===front))continue;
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
    if(i===front&&b.address&&!shed&&pitch>2.42){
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
          panel(facade,s,threshold,.05,w,dh,shed||plant?9:doorStyle);
          if(!shed&&!plant){
            const depth=Math.max(.08,threshold-sidewalk);
            box(near,s,sidewalk-.35,0,w+.54,depth+.34,.68,baseStone);
            box(near,s,sidewalk-.35,.68,w+.62,.35+depth*.55,.27,baseStone);
            box(near,s,threshold+dh+.04,0,w+.6,.116,.84,b.i===627762234?0xffbe27:metal,true);
            if(b.i===658319950)for(let k=0;k<4;k++)box(near,s,threshold-.1-k*.105,.61+k*.3,4.52,.113,.36,baseStone);
            for(let side of [-1,1])box(near,s+side*(w*.5+.13),threshold+1.89,0,.066,.36,.25,trim);
          }
          continue;
        }
        if(garage||role==='cellar'||role==='utility'||(shed&&r()<.6))continue;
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
        if(home&&pitch>w+.44){
          const reveal=wood?trim:brick&&cad.year<1965?0xc2aa93:0xcec6b7;
          for(const side of [-1,1])box(near,s+side*(w*.5+.039),sill-.026,.006,.076,h+.11,.109,reveal);
          box(near,s,sill+h,.017,w+.216,.096,.112,reveal);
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
        }
        if(b.i===655484243){
          for(let n=-3;n<=3;n++)box(near,s+n*w*.15,sill+h+.11-.011*n*n,0,w*.136,.13,.115,0xa55739);
        }
        if(b.i===653822984&&n%3===0)panel(facade,s,sill,.054,w,h*.8,3,0x916e59);
        if(!shed){
          // Projecting sill and lintel catch directional shadows close up.
          box(near,s,sill-.067,0,w+.17,.077,.155,trim);
          if(wood){
            panel(near,s,sill+h,.056,w+.24,.124,0,cream);
            for(let side of [-1,1])panel(near,s+side*(w*.5+.046),sill,.034,.116,h,0,cream);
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
  b.appliedStacks=0;
  if(b.stacks?.length){
    for(const [x,z,rise] of b.stacks){
      if(!inside(x,z,p))continue;
      b.appliedStacks++;
      const axis=frame([x-ca*.5,z-sa*.5],[x+ca*.5,z+sa*.5]);
      const peak=height([x,z])+.145+rise;
      axis.box(shell,.5,peak-rise-.92,-.235,.61,rise+.9,.47,prewar?0x984f35:0x9d7760,true);
      axis.box(facade,.5,peak-.03,-.302,.744,.096,.604,metal,true);
    }
  }else if(warehouse){
    const axis=frame(point(4.5,-4.2),point(5.5,-4.2));
    axis.box(shell,.5,top-.28,-.19,.41,5.51,.38,0x625e51,true);
    axis.box(near,.5,top+5.23,-.24,.5,.136,.48,0x403f39,true);
  }else if((simple||home&&p.length>4)&&!shed&&!plant){
    const count=b.i===627762250||b.i===659613555?2:flats?Math.ceil(b.l/22):1;
    for(let i=0;i<count;i++){
      const u=mx+(i+.39+r()*.22-count*.5)*(hx-lx)*.83/count;
      const v=(fit?.halfWidth?fit.offset:mz)+(r()-.5)*Math.min((hz-lz)*.31,2.1);
      if(!simple&&!inside(...point(u,v),p))continue;
      const bottom=height(point(u,v))-.75,brickTint=pick([0x9b523a,0xd0b398,0x835540]);
      const axis=frame(point(u-.5,v),point(u+.5,v));
      axis.box(shell,.5,bottom,-.27,.64,1.88,.54,brickTint,true);
      axis.box(facade,.5,bottom+1.88,-.34,.78,.104,.68,metal,true);
      if(!flat&&r()<.34){
        axis.box(near,.5,bottom+1.98,-.032,.046,1.26,.046,metal,true);
        axis.box(near,.5,bottom+3.1,-.032,.89,.032,.032,metal,true);
      }
    }
  }
}

// One opaque draw per cell. Order the indices by detail so a smaller
// draw range drops close-up trim first, then the windows in heavy fog.
export function meshCell(list,roads,material){
  const parts=[layer(),layer(),layer()];
  for(const b of list)house(b,roads,parts);
  const geo=new T.BufferGeometry();
  const nv=parts.reduce((s,p)=>s+p.tile.length,0);
  function attribute(key,name,size,Type,normalized=false){
    const array=new Type(nv*size);
    let start=0;
    for(const p of parts){array.set(p[key],start);start+=p[key].length}
    geo.setAttribute(name,new T.BufferAttribute(array,size,normalized));
  }
  attribute('xyz','position',3,Float32Array);
  attribute('tex','uv',2,Float32Array);
  attribute('rgb','color',3,Uint8Array,true);
  attribute('tile','tile',1,Uint8Array);
  const ni=parts.reduce((s,p)=>s+p.index.length,0);
  const indices=nv<65536?new Uint16Array(ni):new Uint32Array(ni);
  const counts=[];
  let base=0,k=0;
  for(const p of parts){
    for(const i of p.index)indices[k++]=i+base;
    base+=p.tile.length;
    counts.push(k);
  }
  geo.setIndex(new T.BufferAttribute(indices,1));
  geo.computeVertexNormals();
  const norm=geo.attributes.normal.array,compact=new Int8Array(norm.length);
  for(let i=0;i<norm.length;i++)compact[i]=Math.round(norm[i]*127);
  geo.setAttribute('normal',new T.BufferAttribute(compact,3,true));
  geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,material);
  mesh.name='Priekule · ēkas';
  for(const b of list)if(b.screen?.length)mesh.add(safetyScreen(b.screen));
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
export function architecture(scene,town,excluded=new Set()){
  const groups=new Map(),cells=[],material=surfaces(),roads=roadVectors(town);
  for(const b of town.buildings){
    if(excluded.has(b.i)||b.p.length<3)continue;
    const key=Math.floor(b.x/134)*1000+Math.floor(b.z/134);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(b);
  }
  for(const list of groups.values()){
    const cell=meshCell(list,roads,material);
    scene.add(cell.mesh);cells.push(cell);
  }
  return function update(x,z){
    for(const {mesh,counts,center,radius} of cells){
      const d=Math.hypot(center.x-x,center.z-z)-radius;
      mesh.visible=d<425;
      if(!mesh.visible)continue;
      mesh.castShadow=d<110;
      mesh.geometry.setDrawRange(0,counts[d<90?2:d<282?1:0]);
    }
  };
}
