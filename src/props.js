import * as THREE from 'three';
import { H } from './height.js';
import { addObstacle } from './impacts.js';
import { winter } from './season.js';

const pi = Math.PI;
const gray = 0x879497, dark = 0x45535b, white = 0xeee9dd;
const dist2=(x,z,a,b)=>(x-a)**2+(z-b)**2;

// Each object owns contiguous spans in the coloured and printed batches.
// Snapshot only on first impact. Rebuild every frame from the rest pose so
// repeated animations and resets cannot accumulate rotation or position error.
function makePose(pivot,spans,ax,az) {
  let rest;
  return function pose(angle,dx,dz,shift,lift) {
    const reset=!angle&&!shift&&!lift;
    if(!rest){
      if(reset)return;
      rest=spans.map(({attr,start,count})=>attr.array.slice(start,start+count));
    }
    if(!reset){
      fallRotation.setFromAxisAngle(fallAxis.set(dz,0,-dx),angle);
      // The base and shaft follow the supplied direction exactly. Let a
      // struck panel roll about that shaft as its leading corner approaches
      // the ground, so the far half of the board won't disappear underground.
      const t=Math.min(1,angle/1.26);
      const roll=Math.atan2(ax*dx+az*dz,ax*dz-az*dx);
      const nearest=roll-Math.round(roll/pi)*pi;
      fallRotation.multiply(twist.setFromAxisAngle(up,nearest*t*t*(3-2*t)));
      translation.set(pivot.x+dx*shift,pivot.y+lift,pivot.z+dz*shift);
    }
    let contact=0;
    for(let i=0;i<spans.length;i++){
      const {attr,start,count,normal}=spans[i],source=rest[i];
      if(reset)attr.array.set(source,start);
      else for(let j=0;j<count;j+=3){
        vertex.fromArray(source,j);
        if(!normal)vertex.sub(pivot);
        vertex.applyQuaternion(fallRotation);
        if(!normal){
          vertex.add(translation);
          // A lamp head or a panel corner can reach a higher patch of
          // ground than the shaft. Keep the whole assembly rigid on contact.
          contact=Math.max(contact,H(vertex.x,vertex.z)+.007-vertex.y);
        }
        vertex.toArray(attr.array,start+j);
      }
      attr.addUpdateRange(start,count);
      attr.needsUpdate=true;
    }
    if(contact>0){
      // Fade out the small initial embedment of the pole as it uproots.
      const rise=contact*Math.min(1,angle*2);
      for(const {attr,start,count,normal} of spans)if(!normal)
        for(let i=start+1;i<start+count;i+=3)attr.array[i]+=rise;
    }
    if(reset)rest=null;
  };
}
const fallRotation=new THREE.Quaternion(),fallAxis=new THREE.Vector3();
const twist=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
const vertex=new THREE.Vector3(),translation=new THREE.Vector3();

// Keep objects off the entire road network, including roads that intersect the
// segment currently being decorated. Work in a small neighbourhood per check.
function clearance(town) {
  const cells=new Map(),cell=x=>Math.floor(x/32),key=(i,j)=>512*i+j;
  for (const r of town.roads) {
    if(r.w<2)continue;
    for(let i=1;i<r.p.length;i++){
      const [x,z]=r.p[i-1],[u,v]=r.p[i],dx=u-x,dz=v-z;
      const record={x,z,dx,dz,rad:r.w/2,len:dx*dx+dz*dz||1,road:r};
      for(let j=cell(Math.min(x,u)-8);j<=cell(Math.max(x,u)+8);j++){
        for(let l=cell(Math.min(z,v)-8);l<=cell(Math.max(z,v)+8);l++){
          const k=key(j,l);
          if(!cells.has(k))cells.set(k,[]);
          cells.get(k).push(record);
        }
      }
    }
  }
  return (x,z,margin=.5,ignore=null)=>{
    for(const s of cells.get(key(cell(x),cell(z)))||[]){
      if(s.road===ignore)continue;
      const t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)/s.len));
      if(dist2(x,z,s.x+s.dx*t,s.z+s.dz*t)<(s.rad+margin)**2)return false;
    }
    return true;
  };
}

// A single texture atlas contains all of the street and traffic signs.
function signPainter(){
  const canvas=document.createElement('canvas');
  canvas.width=2048; canvas.height=2048;
  const ctx=canvas.getContext('2d');
  const uv=new Map(), blue='#145eaa',paper='#fafaf4', red='#d52f34', ink='#101720';
  let slot=0;
  function region(name,x,y,w,h,paint){
    ctx.save();ctx.translate(x,y);
    paint();
    ctx.restore();
    uv.set(name,[(x+1)/2048,1-(y+h-1)/2048,(x+w-1)/2048,1-(y+1)/2048]);
  }
  function line(color,width,points,fill=false){
    ctx.beginPath();
    for(const p of points) ctx.lineTo(...p);
    if(fill){ctx.fillStyle=color;ctx.fill()}
    else {ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
  }
  function circle(x,y,r,color) {
    ctx.beginPath();ctx.arc(x,y,r,0,2*pi);ctx.fillStyle=color;ctx.fill();
  }
  region('crossing',0,0,248,248,()=>{
    ctx.fillStyle=blue;ctx.fillRect(0,0,248,248);
    line(paper,0,[[124,19],[235,216],[13,216]],true);
    for (let i=0;i<5;i++)line(ink,0,[[35+39*i,208],[45+34*i,194],[62+34*i,194],[56+39*i,208]],true);
    circle(129,89,13,ink);
    ctx.lineJoin='round';ctx.lineCap='round';
    line(ink,16,[[124,111],[114,143],[139,157],[145,184]]);
    line(ink,13,[[116,140],[101,165],[84,181]]);
    line(ink,11,[[84,136],[105,128],[123,110],[149,124],[151,141]]);
  });
  region('yield',256,0,248,248,()=>{
    line(red,0,[[1,8],[247,8],[124,233]],true);
    line(paper,0,[[40,32],[208,32],[124,186]],true);
  });
  region('round',512,0,248,248,()=>{
    circle(124,124,122,paper);circle(124,124,115,blue);
    ctx.translate(124,124);
    for(let j=0;j<3;j++){
      ctx.rotate(2*pi/3);
      ctx.beginPath();ctx.arc(0,0,73,-.84,-2.16,true);
      ctx.strokeStyle=paper;ctx.lineWidth=19;ctx.stroke();
      line(paper,0,[[-34,-85],[-71,-42],[-21,-42]],true);
    }
  });
  region('bus',768,0,200,248,()=>{
    ctx.fillStyle=blue;ctx.fillRect(0,0,200,248);
    ctx.fillStyle=paper;ctx.fillRect(18,18,164,169);
    ctx.fillStyle=ink;ctx.fillRect(32,77,136,68);
    ctx.fillStyle=paper;
    for(let j=0;j<5;j++)ctx.fillRect(38+j*25,84,20,29);
    circle(59,145,13,ink);circle(143,145,13,ink);
  });
  region('chevrons',1024,0,506,160,()=>{
    ctx.fillStyle=paper;ctx.fillRect(0,0,506,160);
    for(let j=0;j<3;j++){
      const x=j*169;
      line(red,0,[[x+5,0],[x+82,0],[x+159,80],[x+82,160],[x+5,160],[x+82,80]],true);
    }
  });
  function street(name){
    // Five columns and twelve rows leave the house-number strip untouched.
    if(!uv.has(name)&&slot<60) {
      region(name,409*(slot%5),256+Math.floor(slot/5)*106,404,98,()=>{
        ctx.scale(404/506,98/122);
        ctx.fillStyle='#135387';ctx.fillRect(0,0,506,122);
        ctx.lineWidth=4;ctx.strokeStyle=paper;ctx.strokeRect(8,8,490,106);
        ctx.fillStyle=paper;ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.font='600 64px "Segoe UI",sans-serif';ctx.fillText(name,253,57,465);
      });
      slot++;
    }
    return uv.get(name);
  }
  // Independent shop names with original plain lettering.
  for(const [j,key] of ['KVANTA','GAISMA 2'].entries()){
    region(key,1540,8+94*j,495,86,()=>{
      ctx.fillStyle=j?'#693631':'#365531';ctx.fillRect(0,0,495,86);
      ctx.fillStyle=paper;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='bold 64px Georgia';ctx.fillText(key,248,44,462);
    });
  }
  let numbers=0;
  function number(text){
    const key='#'+text;
    if(!uv.has(key)&&numbers<128){
      region(key,128*(numbers%16),1536+64*Math.floor(numbers/16),124,60,()=>{
        ctx.fillStyle='#153e59';ctx.fillRect(0,0,124,60);
        ctx.lineWidth=2;ctx.strokeStyle=paper;ctx.strokeRect(4,4,116,52);
        ctx.fillStyle=paper;ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.font='bold 46px "Segoe UI",sans-serif';ctx.fillText(text,62,27,105);
      });
      numbers++;
    }
    return uv.get(key);
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  return {street,number,texture,shop:name=>uv.get(name)};
}

// Merge repeated primitives directly into spatial batches. Each visible batch
// costs at most one draw call for scenery and one for the road markings.
export function props(scene,town) {
  const free = clearance(town);
  const atlas=signPainter();
  const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const signs=new THREE.MeshBasicMaterial({map:atlas.texture,side:THREE.DoubleSide,alphaTest:.5});
  const cells=new Map(),visible=[];
  const unit=new THREE.Vector3(0,1,0), vec=(x,y,z)=>new THREE.Vector3(x,y,z);
  const pos=new THREE.Vector3(),rot=new THREE.Quaternion(),scale=new THREE.Vector3();
  const color=new THREE.Color(),point=new THREE.Vector3(),matrix=new THREE.Matrix4();
  const cube=new THREE.BoxGeometry(),pole=new THREE.CylinderGeometry(.76,1,1,7);
  const leaf=new THREE.IcosahedronGeometry(1,0), pebble=new THREE.IcosahedronGeometry(1,1);
  const cellsz=248;
  let activeCell=null;
  function batch(x,z){
    if(activeCell)return activeCell;
    const i=Math.floor(x/cellsz),j=Math.floor(z/cellsz),idx=i*512+j;
    if(!cells.has(idx))cells.set(idx,{x:(i+.5)*cellsz,z:(j+.5)*cellsz,p:[],c:[],q:[],u:[],objects:[]});
    return cells.get(idx);
  }
  function obstacle(spec,pivot,draw,ax,az){
    // Keep an overhanging lamp head or a two-post board in its base's cell
    // even if some of its geometry would belong to a neighbouring batch.
    const cell=batch(pivot.x,pivot.z);
    const p=cell.p.length,q=cell.q.length;
    activeCell=cell;
    draw();
    activeCell=null;
    // Find the natural long edge of a segment, signboard or light fitting.
    if(cell.q.length>q){
      ax=cell.q[q+3]-cell.q[q];
      az=cell.q[q+5]-cell.q[q+2];
    }else if(spec.x2!=null){
      ax=spec.x2-spec.x;az=spec.z2-spec.z;
    }
    cell.objects.push({spec,pivot,ax,az,p,q,pCount:cell.p.length-p,qCount:cell.q.length-q});
  }
  function add(shape,tint){
    const cell=batch(pos.x,pos.z);
    matrix.compose(pos,rot,scale); color.setHex(tint);
    const vertices=shape.attributes.position;
    for(let i=0;i<(shape.index?.count??vertices.count);i++){
      point.fromBufferAttribute(vertices,shape.index?shape.index.getX(i):i).applyMatrix4(matrix);
      cell.p.push(point.x,point.y,point.z);
      cell.c.push(color.r,color.g,color.b);
    }
  }
  function box(x,y,z,w,h,d,tint,yaw=0) {
    pos.set(x,y,z);rot.setFromAxisAngle(unit,yaw);scale.set(w,h,d);add(cube,tint);
  }
  function beam(a,b,w,d,tint,round=false) {
    point.subVectors(b,a);
    const len=point.length();
    if (len<.001)return;
    pos.lerpVectors(a,b,.5);rot.setFromUnitVectors(unit,point.normalize());scale.set(w,len,d);
    add(round?pole:cube,tint);
  }
  function bush(x,y,z,r,h,tint,smooth=false) {
    pos.set(x,y,z);rot.setFromAxisAngle(unit,Math.sin(x+z)*3);scale.set(r,h,r);add(smooth?pebble:leaf,tint);
  }
  function sign(x,y,z,w,h,yaw,name) {
    const uv=atlas.street(name);
    if (!uv) return;
    const cell=batch(x,z);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const [u0,v0,u1,v1]=uv;
    for(const side of [-1,1]){
      for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]]){
        cell.q.push(x+side*(c*w*a/2+s*.045),y+b*h/2,z+side*(-s*w*a/2+c*.045));
        cell.u.push(a<0?u0:u1,b<0?v0:v1);
      }
    }
  }
  const occupied=[];
  function reserve(x,z,dist=2){
    if (occupied.some(([a,b])=>dist2(x,z,a,b)<dist*dist))return false;
    occupied.push([x,z]);return true;
  }
  function post(x,z,h){
    const y=H(x,z);
    box(x,y+h/2-.025,z,.065,h+.05,.065,gray);
    box(x,y+.084,z,.127,.22,.127,dark);
    return y;
  }
  function signpost(x,z,h,height,draw){
    obstacle({kind:'sign',x,z,radius:.064,height},vec(x,H(x,z),z),()=>{
      draw(post(x,z,h));
    });
  }

  // Sample a road by distance, keeping a continuous interval through curves.
  function walk(points,start,interval,callback) {
    let d=start;
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1],[u,v]=points[i],len=Math.hypot(u-a,v-b);
      if(len<.01)continue;
      const dx=(u-a)/len,dz=(v-b)/len;
      for(;d<len;d+=interval)callback(a+d*dx,b+d*dz,dx,dz);
      d-=len;
    }
  }
  const railPosts=new Set(),sections=new Set();
  function rails(points,offset,bridge,kind){
    const rail=bridge||kind==='railing';
    const h=bridge?1.12:rail?.99:kind==='panels'?1.91:.87, tint=rail?0xa2a9ae:0x736658;
    const key=p=>Math.round(p.x*10)+','+Math.round(p.z*10);
    function upright(p,id){
      if(railPosts.has(id))return;
      railPosts.add(id);
      box(p.x,p.y+h/2-.02,p.z,rail?.065:.098,h+.09,rail?.065:.098,tint);
    }
    function section(a,b){
      const left=key(a),right=key(b);
      const id=left<right?left+'/'+right:right+'/'+left;
      if(left===right||sections.has(id))return;
      sections.add(id);
      const pivot=a.clone().lerp(b,.5);
      obstacle({kind:rail?'rail':'fence',x:a.x,z:a.z,x2:b.x,z2:b.z,
          radius:rail?.097:.054,height:h},pivot,()=>{
        if(kind==='panels'){
          const yaw=Math.atan2(a.z-b.z,b.x-a.x),width=a.distanceTo(b);
          box(pivot.x,pivot.y+.86,pivot.z,width+.015,1.97,.103,0x292d36,yaw);
          box(pivot.x,pivot.y+1.86,pivot.z,width+.03,.053,.141,0x535356,yaw);
          box(a.x,a.y+.92,a.z,.099,2.045,.159,0x72787d,yaw);
          return;
        }
        if(kind==='wall'){
          const angle=Math.atan2(a.z-b.z,b.x-a.x);
          box(pivot.x,pivot.y+.36,pivot.z,a.distanceTo(b),1.04,.26,0x928d82,angle);
          box(pivot.x,pivot.y+.89,pivot.z,a.distanceTo(b),.087,.34,0xbfb8ab,angle);
          return;
        }
        // A shared upright belongs to the first panel only. A second copy
        // at a polyline joint would stay upright after the first one fell.
        upright(a,left);
        upright(b,right);
        for(const dh of bridge?[.31,.71,1.08]:rail?[.22,.93]:[.34,.73]){
          const thickness=rail&&!bridge?.052:.075;
          beam(vec(b.x,b.y+dh,b.z),vec(a.x,a.y+dh,a.z),thickness,thickness,tint);
        }
        if(bridge)beam(vec(b.x,b.y+.076,b.z),vec(a.x,a.y+.076,a.z),.194,.194,0xc0bcb2);
      });
    }
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1],[u,v]=points[i],len=Math.hypot(u-a,v-b);
      if (len<.03)continue;
      const dx=(u-a)/len,dz=(v-b)/len,steps=Math.ceil(len/(bridge?2.45:2.95));
      let prev=null;
      for(let j=0;j<=steps;j++){
        const x=a+(u-a)*j/steps+dz*offset,z=b+(v-b)*j/steps-dx*offset;
        if(!free(x,z,bridge?.08:.35)){prev=null;continue}
        const p=vec(x,H(x,z),z);
        if(prev&&free((x+prev.x)/2,(z+prev.z)/2,.08))section(prev,p);
        prev=p;
      }
    }
  }
  town.fences.forEach((fence,i)=>{
    if(!town.lowPlants?.mapped[i])rails(fence,0,false,town.lowPlants?.barriers[i]);
  });
  for(const road of town.roads)if(road.bridge){
    // Both parallel footways belong to the same Aizputes bridge deck.
    // Only the two outside edges carry a physical rail.
    const [x,z]=road.p[0];
    if(road.k==='footway'&&x>-270&&x<-230&&z>-140&&z<-80)continue;
    if(road.name==='Aizputes iela'){
      for(const side of [-1,1])rails(road.p,side*6.21,true);
      continue;
    }
    for(const side of [-1,1])rails(road.p,side*(road.w/2+.24),true);
  }

  // Crossings are fitted to the four arms of the town centre roundabout.
  const crossingSites=[
    [-298.9,104,-.015,-1,4.52],[-265,86.5,-.925,-.379,4.5],
    [-319,67.1,.999,.05,4.26],[-294.05,41,-.195,.981,6.88]
  ];
  for(const [x,z,dx,dz,off] of crossingSites){
    const yaw=Math.atan2(dx,dz);
    for(const s of [-1,1]){
      const X=x+s*(dz*off+dx*2.15),Z=z+s*(-dx*off+dz*2.15);
      if(!free(X,Z,.25)||!reserve(X,Z))continue;
      signpost(X,Z,2.77,2.925,y=>sign(X,y+2.53,Z,.79,.79,yaw,'crossing'));
    }
    const d=Math.hypot(x+298.6,z-73)-18;
    const X=x+dx*d-dz*off,Z=z+dz*d+dx*off;
    if(free(X,Z,.45)&&reserve(X,Z,2.3)){
      signpost(X,Z,2.58,3.345,y=>{
        sign(X,y+2.91,Z,.94,.87,yaw,'yield');
        sign(X,y+2.07,Z,.74,.74,yaw,'round');
      });
    }
  }
  // Both striped crossings at Galvenā / Aizputes. The yellow border is
  // visible on the Aizputes approach. The sign should fall with its post.
  for(const [X,Z,yaw,border] of [[-168.96,-852.18,1.49,false],[-164.34,-859.62,1.49,false],
      [-179.98,-842.99,-.04,true],[-189.13,-847.22,-.04,true]]){
    reserve(X,Z);
    signpost(X,Z,2.83,2.96,y=>{
      box(X,y+2.52,Z,border?.92:.82,border?.92:.82,.079,border?0xe8c631:0x384c65,yaw);
      sign(X,y+2.52,Z,.777,.777,yaw,'crossing');
    });
  }
  // The concrete lip curves around the corner, dropping at both crossings.
  const kerb=[[-180.31,-810],[-180.96,-842.92],[-180.85,-847.26],[-180.75,-849.6],
    [-180.33,-850.73],[-179.64,-851.68],[-178.26,-852.52],[-176.92,-852.68],
    [-168.91,-853.04],[-164.76,-852.84],[-147,-851.36]];
  for(let i=1;i<kerb.length;i++){
    const [x,z]=kerb[i-1],[X,Z]=kerb[i],n=Math.ceil(Math.hypot(X-x,Z-z)/1.2);
    const pt=t=>{
      const u=x+t*(X-x),v=z+t*(Z-z),low=i===2||i===9;
      return vec(u,H(u,v)+(low?-.057:.027),v);
    };
    for(let j=0;j<n;j++)
      beam(pt(j/n+.007/n),pt((j+1)/n),.148,.161,j%3?0x989893:0x888884);
  }
  for(const [x,z] of town.stops){
    if (!free(x,z,.1)||!reserve(x,z))continue;
    signpost(x,z,2.68,2.754,y=>sign(x,y+2.4,z,.586,.708,x<-350?1.95:0,'bus'));
  }

  for(const b of town.buildings)if(b.plaque){
    const [x,y,z,yaw,text]=b.plaque;
    const [u0,v0,u1,v1]=atlas.number(text),cell=batch(x,z);
    for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]]){
      cell.q.push(x+a*.216*Math.cos(yaw),y+b*.105,z-a*.216*Math.sin(yaw));
      cell.u.push(a<0?u0:u1,b<0?v0:v1);
    }
  }
  for(const b of town.buildings)if(b.shopPlate){
    const [x,y,z,yaw,text,w,h]=b.shopPlate;
    const [u0,v0,u1,v1]=atlas.shop(text),cell=batch(x,z);
    for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]]){
      cell.q.push(x+u*w*.5*Math.cos(yaw),y+v*h*.5,z-u*w*.5*Math.sin(yaw));
      cell.u.push(u<0?u0:u1,v<0?v0:v1);
    }
  }
  const posted=new Map();
  for (const road of town.roads) {
    if(!road.name.endsWith(' iela')||road.bridge||road.circle||road.w<3.8)continue;
    let list=posted.get(road.name);
    if (!list) posted.set(road.name,list=[]);
    walk(road.p,9,154,(x,z,dx,dz)=>{
      if(list.some(([a,b])=>dist2(a,b,x,z)<215*215))return;
      for(const side of [1,-1]){
        const d=side*(road.w*.5+1.57),X=x+dz*d,Z=z-dx*d;
        if(!free(X,Z,1.16)||!reserve(X,Z,4))continue;
        if(!atlas.street(road.name))return;
        signpost(X,Z,2.43,2.54,y=>sign(X,y+2.32,Z,1.82,.44,Math.atan2(dx,dz),road.name));
        list.push([X,Z]);break;
      }
    });
  }
  // Older streets carry their lamps and overhead wires on tall weathered poles.
  const wired=/^(Baznīcas|Liepājas|Smilšu|Brīvības) iela$/,wires={cut(){}},wire=[];
  for (const road of town.roads) {
    if(!wired.test(road.name)||road.circle||road.dirt||road.bridge||road.w<3.8)continue;
    const side=/^[BS]/.test(road.name)?1:-1;
    let last=null;
    walk(road.p,11,39,(x,z,dx,dz)=>{
      const X=x+dz*side*(road.w*.5+1.55),Z=z-dx*side*(road.w*.5+1.55);
      if(!free(X,Z,.9)||!reserve(X,Z,9)||town.buildings.some(b=>dist2(b.x,b.z,X,Z)<(b.l*.5+1)**2)){return}
      const y=H(X,Z),h=8.7,yaw=Math.atan2(dx,dz),node={x:X,z:Z,y:y+h-.18,dx,dz,down:false,spans:[]};
      const endX=X-dz*side*1.25,endZ=Z+dx*side*1.25;
      obstacle({kind:'lamp',x:X,z:Z,radius:.13,height:h,node},vec(X,y,Z),()=>{
        beam(vec(X,y-.12,Z),vec(X,y+h,Z),.135,.135,0x8f897d,true);
        box(X,y+h-.24,Z,1.36,.1,.1,0x7d7568,yaw);
        for(const o of [-.6,0,.6])box(X+dz*o,y+h-(o?.13:-.06),Z-dx*o,.055,.14,.055,0x3f4a4c,yaw);
        beam(vec(X,y+6.3,Z),vec(endX,y+6.72,endZ),.035,.035,gray,true);
        box(endX,y+6.7,endZ,.62,.13,.26,dark,yaw);
        box(endX,y+6.625,endZ,.5,.05,.2,white,yaw);
      },endX-X,endZ-Z);
      if(last&&dist2(last.x,last.z,X,Z)<85**2)for(const o of [-.6,0,.6]){
        const a=[last.x+last.dz*o,last.y,last.z-last.dx*o],b=[X+dz*o,node.y,Z-dx*o],start=wire.length,sag=.012*Math.hypot(b[0]-a[0],b[2]-a[2]);
        const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*sag*t*(1-t),a[2]+(b[2]-a[2])*t];
        for(let k=0;k<8;k++)wire.push(...at(k/8),...at((k+1)/8));
        const span={start,count:wire.length-start,ends:[last,node]};
        last.spans.push(span);node.spans.push(span);
      }
      last=node;
    });
  }
  // Braced utility pole and the single sagging cable across the yard.
  const support=[];
  // Trunk beside the brace, pollarded right down to short old limbs.
  const stump=vec(36.98,H(36.98,-637.67),-637.67);
  obstacle({kind:'tree',x:stump.x,z:stump.z,radius:.26,height:2.55},stump,()=>{
    const end=stump.clone().add(vec(.19,1.76,.04));
    beam(stump,end,.271,.271,0x413734,true);
    for(let i=0;i<6;i++)beam(end,end.clone().add(vec(.29*Math.cos(i),.48+.067*i,.33*Math.sin(i))),.115,.115,0x493930,true);
  });
  for(const [x,z,dx,dz] of [[36.55,-637.64,-1.34,.4],[59.35,-670.51,0,0]]){
    const y=H(x,z),node={x:x+dx,z:z+dz,y:y+7.86,down:false,spans:[]};
    support.push(node);
    obstacle({kind:'lamp',x,z,radius:.125,height:7.96,node},vec(x,y,z),()=>{
      const top=vec(node.x,node.y+.2,node.z);
      beam(vec(x,y-.11,z),top,.132,.132,0x493834,true);
      if(dx)beam(vec(x-3.72,y-.18,z+.92),top,.12,.12,0x403734,true);
      box(node.x,node.y,node.z,.24,.14,.23,0x212b34);
    },1,0);
  }
  {
    const [a,b]=support,start=wire.length;
    const pt=t=>[a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t-3.12*t*(1-t),a.z+(b.z-a.z)*t];
    for(let k=0;k<12;k++)wire.push(...pt(k/12),...pt((k+1)/12));
    const span={start,count:wire.length-start,ends:support};
    for(const node of support)node.spans.push(span);
  }
  if(wire.length){
    const geo=new THREE.BufferGeometry(),attr=new THREE.Float32BufferAttribute(wire,3);
    geo.setAttribute('position',attr);geo.computeBoundingSphere();
    scene.add(new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:winter?0x59636b:0x2c3133})));
    // A felled pole takes its wires down until the street is restored.
    wires.cut=(node,down)=>{
      if(node.down===down)return;
      node.down=down;
      for(const {start,count,ends} of node.spans){
        const gone=ends.some(e=>e.down);
        for(let i=0;i<count;i++)attr.array[start+i]=wire[gone?start+i%3:start+i];
      }
      attr.needsUpdate=true;
    };
  }
  for (const road of town.roads) {
    if(wired.test(road.name))continue;
    const major=road.k==='primary'||road.k==='secondary';
    if ((!major && road.k!=='residential')||road.circle||road.dirt||road.bridge||!road.name.endsWith(' iela'))continue;
    let side=road.i%2?1:-1;
    walk(road.p,17,major?37:62,(x,z,dx,dz)=>{
      side=road.one?1:-side;
      const X=x+dz*side*(road.w*.5+1.27), Z=z-dx*side*(road.w*.5+1.27);
      if(!free(X,Z,.79)||!reserve(X,Z,10))return;
      const y=H(X,Z),h=major?7.4:5.7,yaw=Math.atan2(dx,dz);
      const endX=X-dz*side*1.53,endZ=Z+dx*side*1.53;
      obstacle({kind:'lamp',x:X,z:Z,radius:.113,height:h+.082},vec(X,y,Z),()=>{
        beam(vec(X,y-.09,Z),vec(X,y+h-.62,Z),.086,.086,gray,true);
        beam(vec(X,y+h-.69,Z),vec(endX,y+h,endZ),.043,.043,gray,true);
        box(X,y+.292,Z,.226,.66,.226,dark,yaw);
        box(endX,y+h,endZ,.884,.164,.337,dark,yaw);
        box(endX,y+h-.083,endZ,.791,.077,.288,white,yaw);
      },endX-X,endZ-Z);
    });
  }

  // Low concentric beds keep the junction sight lines open. The hedge is
  // broken up with ribbons of late summer crimson, ivory and amber flowers.
  const cx=-298.6,cz=73;
  for(let i=0;i<80;i++) {
    const a=2*pi*i/80,dx=Math.sin(a),dz=Math.cos(a);
    const x=cx+dx*5.77,z=cz+dz*5.77;
    box(x,H(x,z)+.064,z,.457,.209,.198,0xbcb9ae,a);
    bush(cx+dx*5.3,H(cx+dx*5.3,cz+dz*5.3)+.09,cz+dz*5.3,.377,.294,i%3===0?0x5d8436:0x487136);
  }
  for(let j=0;j<9;j++){
    const n=39+j*9;
    for (let i=0;i<n;i++) {
      const a=2*pi*(i+.33*(j%3))/n,r=2+j*.326+.064*Math.sin(23*a+j);
      const x=cx+r*Math.sin(a),z=cz+r*Math.cos(a);
      // Low yellow-green cushions with a red ring at the edge (May 2024).
      const tint=winter?0x6d5f4d:j>=7?(i%5?0xc4283a:0x5f7f38):[0x9aa945,0x8a9f41,0xa9b14c][(i+j)%3];
      bush(x,H(x,z)+.144,z,.246,.15+.046*Math.cos(21*a+j),tint);
    }
  }
  for(let i=0;i<15;i++){
    const a=2*pi*i/15,x=cx+1.31*Math.sin(a),z=cz+1.31*Math.cos(a);
    bush(x,H(x,z)+.18,z,.6,.34+.06*Math.cos(a*6),winter?0x6d5f4d:i%2===0?0x8fa03f:0xa3ad48,true);
  }
  bush(cx,H(cx,cz)+.2,cz,.95,.42,winter?0x6d5f4d:0x98a644,true);
  for(const [x,z] of crossingSites){
    const yaw=Math.atan2(x-cx,z-cz),dx=Math.sin(yaw),dz=Math.cos(yaw);
    const X=cx+dx*4.86,Z=cz+dz*4.86;
    const a=X-dz*.555,b=Z+dx*.555,u=X+dz*.555,v=Z-dx*.555;
    const y=H(X,Z);
    obstacle({kind:'sign',x:a,z:b,x2:u,z2:v,radius:.064,height:1.203},vec(X,y,Z),()=>{
      post(a,b,.86);post(u,v,.86);
      sign(X,y+.92,Z,1.82,.565,yaw,'chevrons');
    });
  }

  for(const cell of cells.values()) {
    const group=new THREE.Group();
    let solid,printed;
    for(const print of [false,true]){
      const positions=print?cell.q:cell.p;
      if(!positions.length)continue;
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      if(print){
        geo.setAttribute('uv',new THREE.Float32BufferAttribute(cell.u,2));
        printed=geo.attributes;
      }else{
        geo.setAttribute('color',new THREE.Float32BufferAttribute(cell.c,3));geo.computeVertexNormals();
        solid=geo.attributes;
      }
      if(cell.objects.length){
        geo.attributes.position.setUsage(THREE.DynamicDrawUsage);
        geo.attributes.normal?.setUsage(THREE.DynamicDrawUsage);
        // Keep the sphere conservative throughout the fall; never rescan a
        // whole town block just to update the bounds of one streetlight.
        geo.computeBoundingSphere();
        geo.boundingSphere.radius+=15;
      }
      const mesh=new THREE.Mesh(geo,print?signs:material);
      mesh.castShadow=mesh.receiveShadow=!print;
      group.add(mesh);
    }
    for(const {spec,pivot,ax,az,p,q,pCount,qCount} of cell.objects){
      const spans=[
        {attr:solid.position,start:p,count:pCount},
        {attr:solid.normal,start:p,count:pCount,normal:true}
      ];
      if(qCount)spans.push({attr:printed.position,start:q,count:qCount});
      const pose=makePose(pivot,spans,ax,az),{node,...rest}=spec;
      addObstacle({...rest,pose:node?(...a)=>{pose(...a);wires.cut(node,a[0]>0)}:pose});
    }
    scene.add(group);
    visible.push([group,cell.x,cell.z]);
  }
  cells.clear();
  return (x,z)=>{
    for(const [group,a,b] of visible)group.visible=dist2(x,z,a,b)<620**2;
  };
}
