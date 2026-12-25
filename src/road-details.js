import * as T from 'three';
import {closest} from './town.js';
import {roadHeight} from './height.js';
import {roadMeshes,roadQuad} from './road-quad.js';
import {crossings} from './road-markings.js';
import {byPond} from './road-wear.js';
import {island} from './roundabout.js';
import {lotAt} from './places.js';
import {cornerAt} from './corners.js';

// Illustrative ironwork only on built-up, kerbed streets. Keep the centre
// line clear and stop before crossings, bridge decks and side streets.
export function drainSites(town){
  const sites=[];
  for(const road of town.roads){
    if(road.dirt||road.bridge||road.one||road.circle||!road.name.endsWith(' iela'))continue;
    if(road.real<6&&road.name!=='Galvenā iela')continue;
    let seed=Math.imul(road.i,2599);
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    let at=14+rand()*22,side=rand()<.5?1:-1,n=Math.floor(rand()*3);
    for(let i=1;i<road.p.length;i++){
      const [a,b]=road.p[i-1],[u,v]=road.p[i],len=Math.hypot(u-a,v-b);
      if(!len)continue;
      const dx=(u-a)/len,dz=(v-b)/len;
      for(;at<len;at+=29+17*rand(),n++,side=-side){
        const grate=n%3!==0;
        const offset=side*(grate?road.w/2-.315:-road.w*(.14+.16*rand()));
        if(at<1||len-at<1)continue;
        const X=a+at*dx,Z=b+at*dz,x=X-dz*offset,z=Z+dx*offset;
        if(byPond(road,z)||grate&&road.name==='Galvenā iela'&&x>=-125&&x<=55&&z>Z)continue;
        if((x-island.x)**2+(z-island.z)**2<45**2||lotAt(x,z,1))continue;
        if(crossings.some(([u,v])=>(x-u)**2+(z-v)**2<6**2))continue;
        const q=closest(X,Z,false,r=>r!==road);
        if(q.s&&q.d<q.s.r.w/2+4||cornerAt(x,z,.5))continue;
        if(!town.buildings.some(h=>(h.address||h.name||h.shop)&&(x-h.x)**2+(z-h.z)**2<53**2))continue;
        sites.push({x,z,dx,dz,road,grate});
      }
      at-=len;
    }
  }
  return sites;
}

// A cast grate with recessed slots, and a round, ribbed cover with two
// lifting holes. The fragmentary dark ring is bitumen around the repair.
function detailsAtlas(){
  const c=document.createElement('canvas');
  c.width=512;c.height=768;
  const g=c.getContext('2d');
  let seed=3819;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
  function disk(r,col){
    g.fillStyle=col;g.beginPath();g.arc(384,128,r,0,Math.PI*2);g.fill();
  }
  rect(13,17,230,222,'#392c2366');
  rect(21,24,214,208,'#272422');
  rect(26,28,204,198,'#827971');
  rect(29,31,198,193,'#554f49');
  rect(36,39,184,178,'#151616');
  for(let i=0;i<10;i++){
    const x=41+17*i;
    rect(x,42,10,172,'#373331');
    rect(x,45,8,169,'#776f65');
    rect(x,45,2,169,'#9b938a');
  }
  rect(36,121,184,14,'#413b36');rect(36,121,184,10,'#766e65');
  g.beginPath();
  for(let i=0;i<115;i++){
    const angle=i*Math.PI*2/115,r=109+11*rand()+3*Math.cos(angle*5);
    g.lineTo(384+r*Math.cos(angle),128+r*Math.sin(angle));
  }
  g.closePath();g.fillStyle='#48433ec4';g.fill();
  g.lineWidth=3;g.strokeStyle='#24252873';g.stroke();
  disk(98,'#292523');disk(94,'#756b5e');disk(89,'#554c45');disk(83,'#24221f');
  disk(78,'#908679');disk(75,'#524e4b');
  for(let j=1;j<=4;j++){
    const n=j*4;
    for(let i=0;i<n;i++){
      const a=(i+j*.25)*Math.PI*2/n;
      for(const k of [0,1]){
        g.beginPath();g.arc(384,129-k*2,j*16,a,a+5.25/n);
        g.lineWidth=k?6:9;g.strokeStyle=k?'#817a71':'#363331';g.stroke();
      }
    }
  }
  disk(8,'#777069');
  for(const x of [327,423]){
    rect(x,120,18,16,'#998778');rect(x+1,120,16,13,'#1e1b19');
  }
  g.globalCompositeOperation='source-atop';
  for(let i=0;i<8500;i++)rect(512*rand(),256*rand(),1+rand()*3,1+rand()*2,rand()<.5?'#120f0a47':'#ffedde34');
  // Two of the eight cracks have been sealed. A narrow, dark bead of
  // mastic follows the fissure, leaving the finer branches exposed.
  g.globalCompositeOperation='source-over';g.lineJoin=g.lineCap='round';
  for(let i=0;i<8;i++){
    const u=i*64+32,sealed=i===1||i===6,branches=[];
    let x=u;
    g.beginPath();
    for(let y=268;y<756;y+=4+rand()*12){
      x+=.19*(u-x)+(rand()-.5)*(sealed?7:12);
      x=Math.max(u-16,Math.min(u+16,x));
      if(y>322&&rand()<.07)branches.push([x,y,x>u?-1:1]);
      g.lineTo(x,y);
    }
    g.strokeStyle='#302c292f';g.lineWidth=sealed?8:4;g.stroke();
    g.strokeStyle=sealed?'#292725b5':'#26252498';g.lineWidth=sealed?4.6:1.2+rand()*1.5;g.stroke();
    g.beginPath();
    for(const [x,y,sign] of branches){
      g.moveTo(x,y);
      const step=2+rand()*4;
      for(let j=1;j<=4;j++)g.lineTo(x+sign*(j*step+rand()*3),y-j*(5+rand()*6));
    }
    g.strokeStyle='#28242180';g.lineWidth=1.1;g.stroke();
  }
  // The spare strip between the two ironwork tiles holds the continuous
  // bitumen seal. Keep its edges broken and the centre slightly irregular.
  rect(247,24,10,208,'#413e3b29');
  let drift=0;
  for(let y=24;y<232;y++){
    drift=.91*drift+.4*(rand()-.5);
    rect(249.5+drift,y,3.8+rand()*1.6,1,'#302f34ad');
  }
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

export function roadDetails(scene,town,seams){
  const mat=new T.MeshLambertMaterial({
    map:detailsAtlas(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  });
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      diffuseColor.a*=1.-smoothstep(27.,48.,length(vViewPosition));
    `);
  };
  const cells=new Map(),ground=roadHeight();
  function cell(x,z){
    const id=Math.floor(x/128)*512+Math.floor(z/128);
    if(!cells.has(id))cells.set(id,{xyz:[],uv:[],index:[]});
    return cells.get(id);
  }
  for(const {p,crack,tar} of seams){
    const [x,z]=p[0];
    if((x-island.x)**2+(z-island.z)**2<32**2)continue;
    const u=tar?246/512:crack/8,v=tar?258/512:u+.125;
    const lo=tar?17/24:0,hi=tar?23/24:2/3;
    roadQuad(ground,cell(x,z),[...p[0],u,lo],[...p[1],v,lo],[...p[2],v,hi],[...p[3],u,hi]);
  }
  for(const {x,z,dx,dz,grate} of drainSites(town)){
    const length=grate?.76:1.04,width=grate?.56:1.04;
    const pt=(s,t)=>[x+dx*length*s-dz*width*t,z+dz*length*s+dx*width*t,(grate?.25:.75)+s/2,(2.5-t)/3];
    roadQuad(ground,cell(x,z),pt(-.5,-.5),pt(.5,-.5),pt(.5,.5),pt(-.5,.5));
  }
  return roadMeshes(scene,cells,mat,'Priekule · ielu remonti, aku vāki un restes',64);
}
