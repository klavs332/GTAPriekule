import * as THREE from 'three';
import { H } from './height.js';
import { addObstacle } from './impacts.js';
import {island,islandGarden,flatten} from './roundabout.js';
import {mound} from './jump.js';
import {kerbStones} from './circle-surface.js';
import { winter } from './season.js';
import { addLamp, lampHeads, reflective } from './night.js';
import { lotAt } from './places.js';
import { cornerAt } from './corners.js';
import { pavedAt } from './paving.js';
import { inside } from './town.js';
import { aizputes } from './aizputes.js';
import { baznicas } from './baznicas.js';
import { streetSite } from './street-site.js';
import { busPainter, busSigns } from './bus-stops.js';
import { centreStops } from './stops-centre.js';
import { gateStops } from './stops-gates.js';
import { gravelStops } from './stops-gravel.js';
import { airfieldProps } from './airfield-props.js';

const pi = Math.PI;
const gray = 0x879497, dark = 0x45535b, white = 0xeee9dd;
const dist2=(x,z,a,b)=>(x-a)**2+(z-b)**2;

// Each object owns contiguous spans in the coloured and printed batches.
// Snapshot only on first impact. Rebuild every frame from the rest pose so
// repeated animations and resets cannot accumulate rotation or position error.
export function makePose(pivot,spans,ax,az) {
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
    if(lotAt(x,z,margin)||cornerAt(x,z,margin))return false;
    for(const s of cells.get(key(cell(x),cell(z)))||[]){
      if(s.road===ignore)continue;
      const t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)/s.len));
      if(dist2(x,z,s.x+s.dx*t,s.z+s.dz*t)<(s.rad+margin)**2)return false;
    }
    return true;
  };
}

// Posts by the road stand behind the owner's paving, not in it. Where it is wider than
// a verge they go to the other side of the road. Null when neither side has room.
function behindPaving(x,z,dx,dz,side,offset){
  for(const s of [side,-side])for(let d=offset;d<offset+5;d+=.25){
    const X=x+dz*s*d,Z=z-dx*s*d;
    if(!pavedAt(X,Z,.45))return {X,Z,side:s};
  }
  return null;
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
    ctx.fillStyle=paper;ctx.fillRect(0,0,200,248);
    ctx.fillStyle='#153e95';ctx.fillRect(3,3,194,245);
    ctx.fillStyle=paper;ctx.fillRect(18,18,164,169);
    ctx.fillStyle=ink;ctx.fillRect(32,77,136,68);
    ctx.fillStyle=paper;
    for(let j=0;j<5;j++)ctx.fillRect(38+j*25,84,20,29);
    circle(59,145,13,ink);circle(143,145,13,ink);
  });
  busPainter(region,ctx,paper);
  region('parking',1454,168,76,80,()=>{
    ctx.fillStyle=blue;ctx.fillRect(0,0,76,80);
    ctx.strokeStyle=paper;ctx.lineWidth=2;ctx.strokeRect(3,3,70,74);
    ctx.fillStyle=paper;ctx.font='bold 66px Arial,sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('P',38,38);
  });
  region('chevrons',1024,0,506,160,()=>{
    ctx.fillStyle='#dededb';ctx.fillRect(0,0,506,160);
    for(let j=0;j<3;j++){
      const x=j*169;
      line('#af2630',0,[[x+5,0],[x+82,0],[x+159,80],[x+82,160],[x+5,160],[x+82,80]],true);
    }
  });
  // The unprinted side faces into the junction on the approach signs.
  // The blank strip below the arrows fits all three galvanized backs.
  for(const [i,name] of ['yield','round','chevrons'].entries()){
    const w=i===2?246:80;
    region(name+'Back',1024+i*88,168,w,80,()=>{
      if(i===0)line('#82878b',0,[[0,2],[80,2],[40,76]],true);
      else if(i===1)circle(40,40,39,'#80868a');
      else{ctx.fillStyle='#737c80';ctx.fillRect(0,0,w,80)}
      ctx.globalCompositeOperation='source-atop';
      for(const f of [.28,.72]){
        ctx.fillStyle='#545f65';ctx.fillRect(w*.08,79*f,w*.84,6);
        ctx.fillStyle='#9ea6a7';ctx.fillRect(w*.08,79*f,w*.84,2);
      }
    });
  }
  function street(name){
    // Leave room under the twelfth row for bus and house-number plates.
    if(!uv.has(name)&&slot<60) {
      region(name,409*(slot%5),256+Math.floor(slot/5)*102,404,98,()=>{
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
// uses one draw per populated material (solid, printed, shelter glass).
export function props(scene,town) {
  const free = clearance(town);
  const atlas=signPainter();
  const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const signs=new THREE.MeshBasicMaterial({map:atlas.texture,side:THREE.DoubleSide,alphaTest:.5});
  const glass=new THREE.MeshBasicMaterial({color:0x93afba,side:THREE.DoubleSide,
    transparent:true,opacity:.18,depthWrite:false,forceSinglePass:true});
  reflective(signs);lampHeads.length=0;
  const cells=new Map(),visible=[];
  const unit=new THREE.Vector3(0,1,0), vec=(x,y,z)=>new THREE.Vector3(x,y,z);
  const pos=new THREE.Vector3(),rot=new THREE.Quaternion(),scale=new THREE.Vector3();
  const color=new THREE.Color(),point=new THREE.Vector3(),matrix=new THREE.Matrix4();
  const cube=new THREE.BoxGeometry(),pole=new THREE.CylinderGeometry(.76,1,1,7);
  const cellsz=248;
  let activeCell=null;
  function batch(x,z){
    if(activeCell)return activeCell;
    const i=Math.floor(x/cellsz),j=Math.floor(z/cellsz),idx=i*512+j;
    if(!cells.has(idx))cells.set(idx,{x:(i+.5)*cellsz,z:(j+.5)*cellsz,p:[],c:[],q:[],u:[],g:[],objects:[]});
    return cells.get(idx);
  }
  const indoors=(x,z)=>town.buildings.some(b=>dist2(b.x,b.z,x,z)<b.l*b.l&&inside(x,z,b.p));
  function obstacle(spec,pivot,draw,ax,az){
    // Nothing is left standing on the owner's paving.
    const {x,z,x2=x,z2=z}=spec;
    if([0,.5,1].some(t=>pavedAt(x+(x2-x)*t,z+(z2-z)*t,.15)))return;
    if((spec.kind==='lamp'||spec.kind==='sign')&&indoors(x,z))return;
    // Keep an overhanging lamp head or a two-post board in its base's cell
    // even if some of its geometry would belong to a neighbouring batch.
    const cell=batch(pivot.x,pivot.z);
    const p=cell.p.length,q=cell.q.length,g=cell.g.length;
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
    cell.objects.push({spec,pivot,ax,az,p,q,g,pCount:cell.p.length-p,qCount:cell.q.length-q,gCount:cell.g.length-g});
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
  function pane(x,y,z,w,h,yaw){
    const {g}=batch(x,z),dx=Math.cos(yaw)*w/2,dz=-Math.sin(yaw)*w/2;
    for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]]){
      g.push(x+a*dx,y+b*h/2,z+a*dz);
    }
  }
  function sign(x,y,z,w,h,yaw,name) {
    const uv=atlas.street(name);
    if (!uv) return;
    const cell=batch(x,z);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    for(const side of [-1,1]){
      const reverse=name==='chevrons'?side<0:(name==='yield'||name==='round')&&side>0;
      const [u0,v0,u1,v1]=reverse?atlas.street(name+'Back'):uv;
      for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]]){
        // Clear the square post's diagonal even at oblique headings.
        cell.q.push(x+side*(c*w*a/2+s*.052),y+b*h/2,z+side*(-s*w*a/2+c*.052));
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
    const y=H(x,z)+mound(x,z);
    box(x,y+h/2-.025,z,.065,h+.05,.065,gray);
    box(x,y+.084,z,.127,.22,.127,dark);
    return y;
  }
  function signpost(x,z,h,height,draw,stopCode){
    obstacle({kind:'sign',x,z,radius:.064,height,stopCode},vec(x,H(x,z),z),()=>{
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
    const atGate=!bridge&&points.some(([x,z])=>Math.hypot(x-island.x,z-island.z)<19);
    const rail=atGate||bridge||kind==='railing';
    const h=bridge?1.12:rail?.99:kind==='panels'?1.91:.87, tint=atGate?0x818b8c:rail?0xa2a9ae:0x736658;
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
        for(const dh of bridge?[.31,.71,1.08]:atGate?[.415,.943]:rail?[.22,.93]:[.34,.73]){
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
    // The white posts and dark pickets on Ūdens iela replace this one
    // stretch of the mapped perimeter in survey-yards.js.
    if(i===2){
      rails(fence.slice(0,2),0,false,'fence');
      rails(fence.slice(2),0,false,'fence');
      return;
    }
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
  const site=streetSite({box,obstacle,reserve,vec,pane});
  // Parking at the small forecourt behind the Slimnīca boarding point.
  signpost(-218.24,-306.03,2.52,2.63,y=>{
    sign(-218.24,y+2.32,-306.03,.47,.51,.84,'parking');
  });
  const stop=busSigns({box,signpost,sign,reserve});
  baznicas({box,beam,obstacle,reserve,vec});
  aizputes({site,box,beam,obstacle,vec,stop});
  centreStops({site,stop,beam});
  gateStops({site,stop,beam});
  gravelStops({site,stop,beam});
  airfieldProps({batch,vec,obstacle});
  // Both crossings at Galvenā / Aizputes. The backing boards stand
  // beyond the paved apron so a falling post takes both faces with it.
  for(const [x,z,yaw,bright] of [
    [-193.86,-843.48,-.04,true],[-179.55,-846.86,-.04,true],
    [-171,-862.77,1.49,false],[-176.2,-849.31,1.49,false]
  ]){
    if(!free(x,z,1)||!reserve(x,z))continue;
    signpost(x,z,2.83,2.96,y=>{
      box(x,y+2.52,z,bright?.92:.82,bright?.92:.82,.079,bright?0xe8c631:0x384c65,yaw);
      sign(x,y+2.52,z,.777,.777,yaw,'crossing');
    });
  }
  // The straight kerbs are part of the walks in sidewalks.js. Fill the
  // missing turn on the forecourt, lowering it at the two crossings.
  const turn=town.corners.find(c=>c.node[0]===-184.18&&c.node[1]===-857.48&&c.c[1]>-857.48);
  if(turn){
    const edge=turn.arc(turn.R-.08);
    const lip=([x,z])=>{
      const low=Math.abs(x+174)<1.86||Math.abs(z+845.04)<1.86;
      return vec(x,H(x,z)+(low?-.057:.027),z);
    };
    for(let i=1;i<edge.length;i++)beam(lip(edge[i-1]),lip(edge[i]),.148,.161,i%3?0x989893:0x888884);
  }
  // Bench and notice column on the lawn opposite the old post office.
  {
    const x=-191.28,z=-821.74,y=H(x,z);
    if(free(x,z,.58)&&reserve(x,z))obstacle({kind:'sign',x,z:z-1,x2:x,z2:z+1,radius:.26,height:.95},vec(x,y,z),()=>{
      for(const s of [-1,1]){
        box(x,y+.194,z+s*.91,.59,.46,.184,0xcac9be);
        box(x-.23,y+.61,z+s*.91,.076,.57,.072,0x414f46);
      }
      for(let j=0;j<4;j++)box(x-.18+.126*j,y+.467,z,.111,.063,2.04,0x615044);
      for(let j=0;j<3;j++)box(x-.18,y+.578+.125*j,z,.052,.109,2.04,0x67554a);
    });
    const u=-191.54,v=-825.12,h=H(u,v);
    if(free(u,v,.6)&&reserve(u,v))obstacle({kind:'sign',x:u,z:v,radius:.46,height:2.33},vec(u,h,v),()=>{
      const drum=new THREE.CylinderGeometry(1,1,1,20);
      for(const [r,a,b,c] of [[.47,0,.49,0x3e5544],[.452,.49,2.21,0x523c37],[.54,2.21,2.32,0x35463c]]){
        pos.set(u,h+(a+b)*.5,v);rot.identity();scale.set(r,b-a,r);add(drum,c);
      }
      for(let j=0;j<21;j++){
        const a=j*2.39;
        box(u+.45*Math.sin(a),h+.74+j%5*.298,v+.45*Math.cos(a),
          .16+.037*(j%3),.2+.034*(j%4),.012,[0xd3cbb6,0x605764,0xf5eddb,0xb5c6cf,0xdbb378][j%5],a);
      }
    });
  }
  function banner(x,y,z,angle){
    const cs=Math.cos(angle),sn=Math.sin(angle);
    for(const y0 of [3.38,5.48])box(x+.57*cs,y+y0,z-.57*sn,1.23,.035,.038,0x758087,angle);
    for(let i=0;i<5;i++){
      const d=.598+(i-2)*.201;
      box(x+d*cs,y+4.43,z-d*sn,.201,2.073,.028,i===2?0xf9f7ed:0x9e2f40,angle);
    }
  }
  // The straight-road spacing skips the short links around the island.
  // Use the slim curved heads seen on the footways at this junction. The
  // lantern, pole and vertical banner are one breakable object.
  for(const [x,z,dx,dz,flag] of [
    [-277.58,72.63,-.61,.79,true],[-288.86,96.92,-.73,-.68,true],
    [-307.72,88.41,.81,-.58,false],[-310.81,58.56,.5,.866,true],
    [-296.8,53.42,-.95,.31,false]
  ]){
    if(!free(x,z,.35)||!reserve(x,z,2))continue;
    const y=H(x,z),h=8.36,yaw=Math.atan2(dx,dz);
    const at=(d,t)=>vec(x+d*dx,y+t,z+d*dz),end=at(1.69,h);
    const steel=0x758087;
    obstacle({kind:'lamp',x,z,radius:.1,height:h+.06,head:[end.x,end.y-.067,end.z]},vec(x,y,z),()=>{
      beam(at(0,-.074),at(0,h-.68),.076,.076,steel,true);
      beam(at(0,-.065),at(0,.39),.104,.104,0x596268,true);
      for(let j=0;j<7;j++){
        const corner=t=>at(.68*(1-Math.cos(t*pi/14)),h-.68+.68*Math.sin(t*pi/14));
        beam(corner(j),corner(j+1),.043,.043,steel,true);
      }
      beam(at(.68,h),at(1.7,h),.043,.043,steel,true);
      box(end.x,end.y,end.z,.26,.115,.61,dark,yaw);
      box(end.x,end.y-.064,end.z,.212,.04,.55,white,yaw);
      if(flag)banner(x,y,z,yaw+.91);
    },end.x-x,end.z-z);
  }
  // The incoming carriageway flares out here, leaving the automatic pair
  // inside the clearance area. The post stands against the outside railing.
  if(free(-282.67,70.78,.26)&&reserve(-282.67,70.78,1.7)){
    signpost(-282.67,70.78,2.58,3.345,y=>{
      sign(-282.67,y+2.91,70.78,.94,.87,-2.14,'yield');
      sign(-282.67,y+2.07,70.78,.74,.74,-2.14,'round');
    });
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
  // Keep the new braced support and the spans clear of generated lamps.
  const poles=[[36.55,-637.64,-1.34,.4],[59.35,-670.51,0,0]];
  for(const [x,z] of poles)reserve(x,z);
  const posted=new Map();
  for (const road of town.roads) {
    if(!road.name.endsWith(' iela')||road.bridge||road.circle||road.w<3.8)continue;
    let list=posted.get(road.name);
    if (!list) posted.set(road.name,list=[]);
    walk(road.p,9,154,(x,z,dx,dz)=>{
      if(Math.hypot(x-island.x,z-island.z)<38)return;
      if(list.some(([a,b])=>dist2(a,b,x,z)<215*215))return;
      for(const side of [1,-1]){
        const spot=behindPaving(x,z,dx,dz,side,road.w*.5+1.57);
        if(!spot)return;
        const {X,Z}=spot;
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
      if(road.name==='Baznīcas iela'&&x>-117)return;
      const X=x+dz*side*(road.w*.5+1.55),Z=z-dx*side*(road.w*.5+1.55);
      if(!free(X,Z,.9)||!reserve(X,Z,9)||town.buildings.some(b=>dist2(b.x,b.z,X,Z)<(b.l*.5+1)**2)){return}
      const y=H(X,Z),h=8.7,yaw=Math.atan2(dx,dz),node={x:X,z:Z,y:y+h-.18,dx,dz,down:false,spans:[]};
      const endX=X-dz*side*1.25,endZ=Z+dx*side*1.25;
      obstacle({kind:'lamp',x:X,z:Z,radius:.13,height:h,node,head:[endX,y+6.6,endZ]},vec(X,y,Z),()=>{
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
  for(const [x,z,dx,dz] of poles){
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
    if(wired.test(road.name)&&road.name!=='Baznīcas iela')continue;
    const major=road.k==='primary'||road.k==='secondary';
    if ((!major && road.k!=='residential')||road.circle||road.dirt||road.bridge||!road.name.endsWith(' iela'))continue;
    let side=road.i%2?1:-1;
    walk(road.p,17,major?37:62,(x,z,dx,dz)=>{
      if(road.name==='Baznīcas iela'&&(x< -117||x>230))return;
      side=road.name==='Baznīcas iela'||road.one?1:-side;
      const spot=behindPaving(x,z,dx,dz,side,road.w*.5+1.27);
      if(!spot)return;
      const {X,Z}=spot;side=spot.side;
      if(road.name==='Aizputes iela'&&Z> -849&&Z< -824&&X>x)return;
      if(!free(X,Z,.79)||!reserve(X,Z,10))return;
      const y=H(X,Z),h=major?7.4:5.7,yaw=Math.atan2(dx,dz);
      const endX=X-dz*side*1.53,endZ=Z+dx*side*1.53;
      obstacle({kind:'lamp',x:X,z:Z,radius:.113,height:h+.082,head:[endX,y+h-.13,endZ]},vec(X,y,Z),()=>{
        beam(vec(X,y-.09,Z),vec(X,y+h-.62,Z),.086,.086,gray,true);
        beam(vec(X,y+h-.69,Z),vec(endX,y+h,endZ),.043,.043,gray,true);
        box(X,y+.292,Z,.226,.66,.226,dark,yaw);
        box(endX,y+h,endZ,.884,.164,.337,dark,yaw);
        box(endX,y+h-.083,endZ,.791,.077,.288,white,yaw);
        if(road.name==='Aizputes iela'&&Z> -824&&Z< -265&&X>x)banner(X,y,Z,.14);
      },endX-X,endZ-Z);
    });
  }

  const {x:cx,z:cz}=island;
  const garden=batch(cx,cz);
  kerbStones(garden);
  garden.foliage=islandGarden(garden,box);
  for(const [x,z] of crossingSites){
    const yaw=Math.atan2(x-cx,z-cz),dx=Math.sin(yaw),dz=Math.cos(yaw);
    const X=cx+dx*4.86,Z=cz+dz*4.86;
    const a=X-dz*.555,b=Z+dx*.555,u=X+dz*.555,v=Z-dx*.555;
    const y=H(X,Z)+mound(X,Z);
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
        if(cell.foliage)geo.attributes.normal.array.set(cell.foliage.normals,cell.foliage.offset);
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
      let finish=print?signs:material;
      if(!print&&cell.covering){
        const uv=new Float32Array(positions.length/3*2);
        uv.set(cell.covering.uv);
        geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
        finish=material.clone();finish.map=cell.covering.map;
      }
      if(!print&&cell.foliage){
        const lift=new Float32Array(positions.length/3);lift.set(cell.foliage.lifts,cell.foliage.offset/3);
        geo.setAttribute('lift',new THREE.BufferAttribute(lift,1));finish=flatten(finish.clone());
      }
      const mesh=new THREE.Mesh(geo,finish);
      mesh.castShadow=mesh.receiveShadow=!print;
      group.add(mesh);
    }
    // Glass has its own depth policy. Keep it in the shelter's spatial
    // group and the same impact pose as its frame so it cannot float.
    let panes;
    if(cell.g.length){
      const geo=new THREE.BufferGeometry();
      panes=new THREE.Float32BufferAttribute(cell.g,3).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position',panes);
      geo.computeBoundingSphere();geo.boundingSphere.radius+=5;
      group.add(new THREE.Mesh(geo,glass));
    }
    for(const {spec,pivot,ax,az,p,q,g,pCount,qCount,gCount} of cell.objects){
      const spans=[
        {attr:solid.position,start:p,count:pCount},
        {attr:solid.normal,start:p,count:pCount,normal:true}
      ];
      if(qCount)spans.push({attr:printed.position,start:q,count:qCount});
      if(gCount)spans.push({attr:panes,start:g,count:gCount});
      const pose=makePose(pivot,spans,ax,az),{node,head,...rest}=spec;
      const o=addObstacle({...rest,pose:node?(...a)=>{pose(...a);wires.cut(node,a[0]>0)}:pose});
      if(head)addLamp(...head,o);
    }
    scene.add(group);
    visible.push([group,cell.x,cell.z]);
  }
  cells.clear();
  return (x,z)=>{
    for(const [group,a,b] of visible)group.visible=dist2(x,z,a,b)<620**2;
  };
}
