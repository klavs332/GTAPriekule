import * as THREE from 'three';
import {handOver} from './memory.js';
import { H } from './height.js';
import { addObstacle } from './impacts.js';
import {island,islandGarden,flatten} from './roundabout.js';
import {mound} from './jump.js';
import { level, ultra, part, touch } from './device.js';
const fine=part('teksturas');
import { signArt } from './sign-art.js';
import {purmsatiSigns} from './purmsati-signs.js';
import {highwaySigns} from './vainode-signs.js';
import {bunkaSigns} from './bunka.js';
import {knivereSigns} from './north-signs.js';
import { BOARD, CONCRETE, LOG, PAINT, PLAIN, ZINC, clearPane, grained, grainOf, surfaceOf, weathered } from './street-surface.js';
import { cutWire, hangWire, wireList, wireMesh } from './wires.js';
import { netMaterial, standing } from './fence-parts.js';
import { addLamp, lampHeads, reflective } from './night.js';
import { lotAt } from './places.js';
import { cornerAt, near as grid } from './corners.js';
import { pavedAt } from './paving.js';
import { inside } from './town.js';
import { aizputes } from './aizputes.js';
import { drawSlabs, lampAcross, wireFence } from './aizputes-7.js';
import { baznicas } from './baznicas.js';
import {flagRow,flutter} from './karogi.js';
import { streetSite } from './street-site.js';
import { busPainter, busSigns } from './bus-stops.js';
import { centreStops } from './stops-centre.js';
import { gateStops } from './stops-gates.js';
import { gravelStops } from './stops-gravel.js';
import { airfieldProps } from './airfield-props.js';

const pi = Math.PI, phone = level!=='full';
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
const settle=new THREE.Quaternion(),slant=new THREE.Euler();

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
function signPainter(buildings){
  const canvas=document.createElement('canvas'),K=fine.ultra?2:fine.poor?.5:touch&&!fine.own?.75:1;
  canvas.width=canvas.height=2048*K;
  const ctx=canvas.getContext('2d');ctx.scale(K,K);
  const uv=new Map(),paper='#fafaf4';
  let slot=0;
  function region(name,x,y,w,h,paint){
    ctx.save();ctx.translate(x,y);
    paint();
    ctx.restore();
    uv.set(name,[(x+1)/2048,1-(y+h-1)/2048,(x+w-1)/2048,1-(y+1)/2048]);
  }
  signArt(region,ctx);
  busPainter(region,ctx,paper);
  function street(name){
    // Leave room under the twelfth row for bus and house-number plates.
    if(!uv.has(name)&&slot<60) {
      region(name,409*(slot%5),256+Math.floor(slot/5)*102,404,98,()=>{
        ctx.scale(404/506,98/122);
        ctx.fillStyle='#154b83';ctx.fillRect(0,0,506,122);
        ctx.lineWidth=3.4;ctx.strokeStyle=paper;ctx.beginPath();ctx.roundRect(7,7,492,108,9);ctx.stroke();
        ctx.fillStyle=paper;ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.font='600 66px "Segoe UI","Open Sans",Arial,sans-serif';ctx.fillText(name,253,62,455);
      });
      slot++;
    }
    return uv.get(name);
  }
  region('KVANTA',1540,8,495,86,()=>{
    ctx.fillStyle='#365531';ctx.fillRect(0,0,495,86);
    ctx.fillStyle=paper;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 64px Georgia';ctx.fillText('KVANTA',248,44,462);
  });
  // Fit every distinct plate into the last 512 pixels, including named farms.
  // Preserve the usual 128 × 64 cells while the whole map fits in eight rows.
  const labels=new Set();
  for(const b of buildings)if(b.plaque)labels.add(String(b.plaque[4]));
  const rows=Math.max(8,Math.ceil(Math.sqrt(labels.size/2))),cols=2*rows;
  const w=Math.floor(2048/cols),h=Math.floor(512/rows);
  let numbers=0;
  function number(text){
    const key='#'+text;
    if(!uv.has(key)){
      region(key,w*(numbers%cols),1536+h*Math.floor(numbers/cols),w-4,h-4,()=>{
        ctx.scale((w-4)/124,(h-4)/60);
        ctx.fillStyle='#153e59';ctx.fillRect(0,0,124,60);
        ctx.lineWidth=2;ctx.strokeStyle=paper;ctx.strokeRect(4,4,116,52);
        ctx.fillStyle=paper;ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.font='bold 46px "Segoe UI",sans-serif';ctx.fillText(text,62,27,105);
      });
      numbers++;
    }
    return uv.get(key);
  }
  const texture=handOver(new THREE.CanvasTexture(canvas));
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=fine.ultra?16:4;
  return {street,number,texture,shop:name=>uv.get(name)};
}

// Merge repeated primitives directly into spatial batches. Each visible batch
// uses one draw per populated material (solid, printed, shelter glass).
export function props(scene,town,compact=false) {
  const free = clearance(town);
  const atlas=signPainter(town.buildings);
  const material=weathered(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
  // On computers the signs stand in the same sun and shade as everything else.
  const shaded=level==='full';
  const signs=new THREE[shaded?'MeshLambertMaterial':'MeshBasicMaterial']({map:atlas.texture,side:THREE.DoubleSide});
  const glass=clearPane(new THREE[shaded?'MeshLambertMaterial':'MeshBasicMaterial']({color:0x93afba,side:THREE.DoubleSide,
    transparent:true,opacity:.18,depthWrite:false,forceSinglePass:true}));
  reflective(signs);lampHeads.length=0;
  const cells=new Map(),visible=[];
  const unit=new THREE.Vector3(0,1,0), vec=(x,y,z)=>new THREE.Vector3(x,y,z);
  const pos=new THREE.Vector3(),rot=new THREE.Quaternion(),scale=new THREE.Vector3();
  const color=new THREE.Color(),point=new THREE.Vector3(),matrix=new THREE.Matrix4();
  const cube=new THREE.BoxGeometry(),sides=compact?4:ultra?14:phone?6:8,pole=new THREE.CylinderGeometry(.76,1,1,compact?4:ultra?14:7,1,compact);
  const pipe=new THREE.CylinderGeometry(1,1,1,sides,1,compact),thin=new THREE.CylinderGeometry(1,1,1,phone?4:ultra?8:5,1,compact);
  let stuff=null; // what the next parts are made of, or null to go by their colour
  const cellsz=248;
  let activeCell=null;
  function batch(x,z){
    if(activeCell)return activeCell;
    const i=Math.floor(x/cellsz),j=Math.floor(z/cellsz),idx=i*512+j;
    if(!cells.has(idx))cells.set(idx,{x:(i+.5)*cellsz,z:(j+.5)*cellsz,p:[],c:[],n:[],s:[],q:[],qn:[],u:[],g:[],gn:[],w:[],wn:[],wu:[],objects:[]});
    return cells.get(idx);
  }
  // Asked for every post, so the houses lie in a grid by the circle that is tried first.
  const houses=grid(64);for(const b of town.buildings)houses.add([b.x-b.l,b.z-b.l],[b.x+b.l,b.z+b.l],1,b);
  const indoors=(x,z)=>houses.at(x,z).some(b=>dist2(b.x,b.z,x,z)<b.l*b.l&&inside(x,z,b.p));
  let across=null;
  function obstacle(spec,pivot,draw,ax,az,lean=0){
    // Nothing is left standing on the owner's paving.
    const {x,z,x2=x,z2=z}=spec;
    if([0,.5,1].some(t=>pavedAt(x+(x2-x)*t,z+(z2-z)*t,.15)))return;
    if((spec.kind==='lamp'||spec.kind==='sign')&&indoors(x,z))return;
    // Keep an overhanging lamp head or a two-post board in its base's cell
    // even if some of its geometry would belong to a neighbouring batch.
    const cell=batch(pivot.x,pivot.z);
    const p=cell.p.length,q=cell.q.length,g=cell.g.length,w=cell.w.length;
    activeCell=cell;across=null;
    draw();
    activeCell=null;stuff=null;
    if(lean){
      // Hardly a post in a town still stands quite straight.
      settle.setFromEuler(slant.set(lean*Math.sin(pivot.x*7.3+pivot.z),0,lean*Math.cos(pivot.z*5.1-pivot.x)));
      for(const [list,from,normal] of [[cell.p,p],[cell.n,p,true],[cell.q,q],[cell.qn,q,true],[cell.g,g],[cell.gn,g,true]])for(let i=from;i<list.length;i+=3){
        vertex.fromArray(list,i);if(!normal)vertex.sub(pivot);vertex.applyQuaternion(settle);if(!normal)vertex.add(pivot);vertex.toArray(list,i);
      }
    }
    // Find the natural long edge of a segment, signboard or light fitting.
    if(across)[ax,az]=across;
    else if(spec.x2!=null){
      ax=spec.x2-spec.x;az=spec.z2-spec.z;
    }
    cell.objects.push({spec,pivot,ax,az,p,q,g,w,pCount:cell.p.length-p,qCount:cell.q.length-q,gCount:cell.g.length-g,wCount:cell.w.length-w});
  }
  /** What was put into the batch without its own normals and grain gets zeros there. */
  function level0(cell){while(cell.n.length<cell.p.length)cell.n.push(0);if(grained)while(cell.s.length<cell.p.length)cell.s.push(0)}
  function add(shape,tint,round=false,kind=stuff){
    const cell=batch(pos.x,pos.z);level0(cell);
    matrix.compose(pos,rot,scale); color.setHex(tint);
    kind??=surfaceOf(tint);
    const vertices=shape.attributes.position,normals=shape.attributes.normal,grain=grained?grainOf(shape,round&&kind===BOARD?LOG:kind,scale.toArray()):null;
    for(let i=0;i<(shape.index?.count??vertices.count);i++){
      const k=shape.index?shape.index.getX(i):i;
      point.fromBufferAttribute(vertices,k).applyMatrix4(matrix);
      cell.p.push(point.x,point.y,point.z);
      cell.c.push(color.r,color.g,color.b);
      if(round){point.fromBufferAttribute(normals,k).divide(scale).normalize().applyQuaternion(rot);cell.n.push(point.x,point.y,point.z)}else cell.n.push(0,0,0);
      if(grain)cell.s.push(grain[k*3],grain[k*3+1],grain[k*3+2]);
    }
  }
  function box(x,y,z,w,h,d,tint,yaw=0,kind) {
    pos.set(x,y,z);rot.setFromAxisAngle(unit,yaw);scale.set(w,h,d);add(cube,tint,false,kind);
  }
  function beam(a,b,w,d,tint,round=false,kind) {
    point.subVectors(b,a);
    const len=point.length();
    if (len<.001)return;
    pos.lerpVectors(a,b,.5);rot.setFromUnitVectors(unit,point.normalize());scale.set(w,len,d);
    add(round===true?pole:round||cube,tint,!!round,kind);
  }
  /** A round tube of the same thickness all the way. */
  const tube=(a,b,r,tint,kind)=>beam(a,b,r,r,tint,r<.02?thin:pipe,kind);
  /** A skin over rings with the same number of corners each, smooth along and around. */
  function loft(rings,tint,kind=stuff??surfaceOf(tint),close=true){
    const cell=batch(rings[0][0].x,rings[0][0].z);level0(cell);color.setHex(tint);
    const n=rings[0].length,a=new THREE.Vector3(),b=new THREE.Vector3(),normal=[];
    const at=(j,i)=>rings[Math.min(rings.length-1,Math.max(0,j))][(i+n)%n];
    for(let j=0;j<rings.length;j++)for(let i=0;i<n;i++)normal.push(a.subVectors(at(j,i+1),at(j,i-1)).cross(b.subVectors(at(j+1,i),at(j-1,i))).normalize().clone());
    const corner=(j,i,m)=>{i=(i+n)%n;const p=rings[j][i],q=m||normal[j*n+i];cell.p.push(p.x,p.y,p.z);cell.c.push(color.r,color.g,color.b);cell.n.push(q.x,q.y,q.z);if(grained)cell.s.push(i/n*.6,j*.3,kind)};
    for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++)for(const [v,u] of [[j-1,i],[j-1,i+1],[j,i+1],[j-1,i],[j,i+1],[j,i]])corner(v,u);
    if(close)for(const j of [0,rings.length-1]){a.subVectors(at(j,1),at(j,0)).cross(b.subVectors(at(j,2),at(j,0))).normalize();for(let i=2;i<n;i++)for(const u of [0,i-1,i])corner(j,u,a)}
  }
  function pane(x,y,z,w,h,yaw){
    const {g,gn}=batch(x,z),dx=Math.cos(yaw)*w/2,dz=-Math.sin(yaw)*w/2;
    for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]]){
      g.push(x+a*dx,y+b*h/2,z+a*dz);if(shaded)gn.push(Math.sin(yaw),0,Math.cos(yaw));
    }
  }
  /** Prints an outline [[-1..1,-1..1],...] of a sign `off` metres in front of (1) or behind (-1) its middle. */
  function print(x,y,z,w,h,yaw,name,side,off,outline){
    const uv=atlas.street(name);if(!uv)return;
    const cell=batch(x,z),c=Math.cos(yaw),s=Math.sin(yaw),[u0,v0,u1,v1]=uv;
    across=[side*c*w,-side*s*w];
    for(let i=2;i<outline.length;i++)for(const [a,b] of [outline[0],outline[i-1],outline[i]]){
      cell.q.push(x+side*(c*w*a/2+s*off),y+b*h/2,z+side*(-s*w*a/2+c*off));
      cell.u.push(u0+(u1-u0)*(a+1)/2,v0+(v1-v0)*(b+1)/2);
      if(shaded)cell.qn.push(side*s,0,side*c);
    }
  }
  /** Sheet metal with a folded edge, two rails and the clamps that hold it to the post. */
  function plate(x,y,z,w,h,yaw,side,outline,posts=[0]){
    const c=Math.cos(yaw),s=Math.sin(yaw),at=([a,b],off)=>vec(x+side*(c*w*a/2+s*off),y+b*h/2,z+side*(-s*w*a/2+c*off));
    const cell=batch(x,z),metal=0x969da0,back=outline.map(p=>at(p,.0465)),fold=outline.map(p=>at([p[0]*.985,p[1]*.985],.037)),rim=outline.map(p=>at(p,.0525));
    level0(cell);color.setHex(metal);
    const put=(list,uvs)=>{for(const [i,p] of list.entries()){cell.p.push(p.x,p.y,p.z);cell.c.push(color.r,color.g,color.b);cell.n.push(0,0,0);if(grained)cell.s.push(uvs[i][0]*w*.9+x,uvs[i][1]*h*.9+z,ZINC)}};
    const n=outline.length;
    for(let i=2;i<n;i++)put(side>0?[back[0],back[i],back[i-1]]:[back[0],back[i],back[i-1]],[outline[0],outline[i],outline[i-1]]);
    for(let i=0;i<n;i++){const j=(i+1)%n,u=[outline[i],outline[j],outline[j],outline[i],outline[j],outline[i]];put([rim[i],rim[j],fold[j],rim[i],fold[j],fold[i]],u)}
    if(phone)return;
    // A triangle is narrow at one end, so its rails follow the outline.
    for(const b of [.52,-.42]){
      let a=1;for(let i=0;i<n;i++){const [p,q]=[outline[i],outline[(i+1)%n]];if((p[1]-b)*(q[1]-b)<=0&&p[1]!==q[1])a=Math.min(a,Math.abs(p[0]+(q[0]-p[0])*(b-p[1])/(q[1]-p[1])))}
      const p=at([0,b],.0365);box(p.x,p.y,p.z,w*a*.86,.034,.021,0x8a9194,yaw,ZINC);
      for(const d of posts){const q=at([d*2/w,b],.012);box(q.x,q.y,q.z,.088,.03,.076,0x737a7e,yaw,ZINC)}
    }
  }
  const round=(n,r=1)=>Array.from({length:n},(_,i)=>[Math.sin(i/n*2*pi)*r,Math.cos(i/n*2*pi)*r]);
  /** A polygon with its corners rounded by `r` metres, on a plate of w by h. */
  function rounded(points,r,w,h){
    const out=[],n=points.length,steps=phone?1:ultra?5:3;
    points.forEach(([x,z],i)=>{
      const [a,b]=points.at(i-1),[u,v]=points[(i+1)%n],p=[(a-x)*w/2,(b-z)*h/2],q=[(u-x)*w/2,(v-z)*h/2],l=Math.hypot(...p),m=Math.hypot(...q);
      const turn=Math.acos((p[0]*q[0]+p[1]*q[1])/l/m),d=Math.min(l*.45,m*.45,r/Math.tan(turn/2));
      const A=[x+p[0]/l*d*2/w,z+p[1]/l*d*2/h],B=[x+q[0]/m*d*2/w,z+q[1]/m*d*2/h];
      for(let k=0;k<=steps;k++){const t=k/steps,s=1-t;out.push([s*s*A[0]+2*s*t*x+t*t*B[0],s*s*A[1]+2*s*t*z+t*t*B[1]])}
    });
    return out;
  }
  const square=[[-1,1],[1,1],[1,-1],[-1,-1]],outlines=new Map();
  function outlineOf(name,w,h){
    const key=name==='yield'||name==='round'?name:w+'/'+h;
    if(!outlines.has(key))outlines.set(key,name==='round'?round(phone?16:ultra?48:28):name==='yield'?rounded([[-1,1],[1,1],[0,-1]],.055,w,h):rounded(square,Math.min(.05,h*.12),w,h));
    return outlines.get(key);
  }
  function sign(x,y,z,w,h,yaw,name,{flat=false,posts}={}) {
    if(!atlas.street(name))return;
    const outline=outlineOf(name,w,h);
    // Signs for one direction are grey behind.
    const only=name==='chevrons'?1:name==='yield'||name==='round'?-1:0;
    for(const side of only?[only]:[-1,1]){
      if(!flat)plate(x,y,z,w,h,yaw,side,outline,posts);
      print(x,y,z,w,h,yaw,name,side,flat?.052:.0532,outline);
    }
  }
  /** A flat box of aluminium on top of its post, with the name of the street on both sides. */
  function nameplate(x,y,z,w,h,yaw,name){
    if(!atlas.street(name))return;
    box(x,y,z,w+.014,h+.014,.052,0xa3a9ab,yaw,ZINC);
    for(const side of [-1,1])print(x,y,z,w,h,yaw,name,side,.0275,square);
    if(!phone)for(const s of [-1,1])box(x+Math.cos(yaw)*s*.06,y-h/2-.03,z-Math.sin(yaw)*s*.06,.045,.075,.034,0x7c8386,yaw,ZINC);
  }
  const occupied=[];
  function reserve(x,z,dist=2){
    if (occupied.some(([a,b])=>dist2(x,z,a,b)<dist*dist))return false;
    occupied.push([x,z]);return true;
  }
  /** A zinc tube with a plastic cap, set in a collar of concrete. */
  function post(x,z,h){
    const y=H(x,z)+mound(x,z);
    tube(vec(x,y-.06,z),vec(x,y+h,z),.0303,0x8f979a,ZINC);
    tube(vec(x,y+h-.012,z),vec(x,y+h+.014,z),.0345,0x2b2f31,PLAIN);
    beam(vec(x,y-.1,z),vec(x,y+.035,z),.135,.128,0x9c988d,true,CONCRETE);
    return y;
  }
  function signpost(x,z,h,height,draw,stopCode){
    obstacle({kind:'sign',x,z,radius:.064,height,stopCode},vec(x,H(x,z),z),()=>{
      draw(post(x,z,h));
    },undefined,undefined,phone?0:.011);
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
  /** Diamond wire between two posts, with a taut wire above and below. */
  function netting(a,b,low,high){
    const {w,wn,wu}=batch(a.x,a.z),L=Math.hypot(b.x-a.x,b.z-a.z),nx=(b.z-a.z)/L,nz=-(b.x-a.x)/L,slip=(a.x*3.1+a.z)%1;
    for(const [e,h] of [[0,low],[1,low],[1,high],[0,low],[1,high],[0,high]]){const p=e?b:a;w.push(p.x,p.y+h,p.z);wn.push(nx,0,nz);wu.push((e*L+slip)/.22,h/.22)}
    for(const h of [low+.02,(low+high)/2,high])tube(vec(a.x,a.y+h,a.z),vec(b.x,b.y+h,b.z),.0032,0x7d8385,ZINC);
  }
  const railPosts=new Set(),sections=new Set();
  function rails(points,offset,bridge,kind){
    const atGate=!bridge&&points.some(([x,z])=>Math.hypot(x-island.x,z-island.z)<19);
    const rail=atGate||bridge||kind==='railing';
    const h=bridge?1.12:rail?.99:kind==='panels'?1.91:kind==='wire'?1.6:.87, tint=atGate?0x818b8c:kind==='planks'?0x6d5c48:rail?0xa2a9ae:0x736658;
    const key=p=>Math.round(p.x*10)+','+Math.round(p.z*10);
    function upright(p,id){
      if(railPosts.has(id))return;
      railPosts.add(id);
      if(atGate){
        // A steel tube on a bolted foot, with a pressed cap.
        tube(vec(p.x,p.y-.05,p.z),vec(p.x,p.y+h+.012,p.z),.0302,tint,ZINC);
        if(phone)return;
        tube(vec(p.x,p.y+h,p.z),vec(p.x,p.y+h+.022,p.z),.0325,0x5f686b,ZINC);
        box(p.x,p.y+.006,p.z,.17,.022,.17,0x7a8386,0,ZINC);
        if(ultra)for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]])tube(vec(p.x+i*.062,p.y+.01,p.z+j*.062),vec(p.x+i*.062,p.y+.034,p.z+j*.062),.0105,0x5a5f60,ZINC);
      }else if(rail)box(p.x,p.y+h/2-.02,p.z,.065,h+.09,.065,tint,0,kind==='planks'?BOARD:bridge?PAINT:ZINC);
      else if(kind==='wire')tube(vec(p.x,p.y-.05,p.z),vec(p.x,p.y+1.66,p.z),.028,0x7d8688,ZINC);
      else if(kind==='fence'&&!phone){
        // Concrete posts with a chamfered head carry the wire netting.
        box(p.x,p.y+.78,p.z,.105,1.68,.105,0x9f9b90,0,CONCRETE);beam(vec(p.x,p.y+1.615,p.z),vec(p.x,p.y+1.665,p.z),.074,.074,0xa7a398,false,CONCRETE);
      }else box(p.x,p.y+h/2-.02,p.z,.098,h+.09,.098,tint,0,BOARD);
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
          box(pivot.x,pivot.y+.86,pivot.z,width+.015,1.97,.103,0x292d36,yaw,PLAIN);
          box(pivot.x,pivot.y+1.86,pivot.z,width+.03,.053,.141,0x535356,yaw,PLAIN);
          box(a.x,a.y+.92,a.z,.099,2.045,.159,0x72787d,yaw,ZINC);
          return;
        }
        if(kind==='wall'){
          const angle=Math.atan2(a.z-b.z,b.x-a.x);
          box(pivot.x,pivot.y+.36,pivot.z,a.distanceTo(b),1.04,.26,0x928d82,angle,CONCRETE);
          box(pivot.x,pivot.y+.89,pivot.z,a.distanceTo(b),.087,.34,0xbfb8ab,angle,CONCRETE);
          return;
        }
        // A shared upright belongs to the first panel only. A second copy
        // at a polyline joint would stay upright after the first one fell.
        upright(a,left);
        upright(b,right);
        if(atGate){
          // The tubes run into short sleeves on either side of the post.
          for(const dh of [.415,.943]){
            const p=vec(a.x,a.y+dh,a.z),q=vec(b.x,b.y+dh,b.z);
            tube(p,q,dh>.6?.0265:.022,tint,ZINC);
            if(!phone)for(const t of [.028,.972])tube(p.clone().lerp(q,t-.016),p.clone().lerp(q,t+.016),dh>.6?.031:.0265,0x747e81,ZINC);
          }
          return;
        }
        if(kind==='wire'||kind==='fence'&&!phone){netting(a,b,.06,kind==='wire'?1.6:1.5);return}
        for(const dh of bridge?[.31,.71,1.08]:atGate?[.415,.943]:rail?[.22,.93]:[.34,.73]){
          const thickness=rail&&!bridge?.052:.075;
          beam(vec(b.x,b.y+dh,b.z),vec(a.x,a.y+dh,a.z),thickness,thickness,tint,false,kind==='planks'?BOARD:bridge?PAINT:rail?ZINC:BOARD);
        }
        if(bridge)beam(vec(b.x,b.y+.076,b.z),vec(a.x,a.y+.076,a.z),.194,.194,kind==='planks'?0x5a4c3d:0xc0bcb2,false,kind==='planks'?BOARD:CONCRETE);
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
    if(!town.lowPlants?.mapped[i])rails(standing(fence,i),0,false,town.lowPlants?.barriers[i]);
  });
  rails(wireFence,0,false,'wire');
  for(const road of town.roads)if(road.bridge){
    // Both parallel footways belong to the same Aizputes bridge deck.
    // Only the two outside edges carry a physical rail.
    const [x,z]=road.p[0];
    if(road.k==='footway'&&x>-270&&x<-230&&z>-140&&z<-80)continue;
    if(road.name==='Aizputes iela'){
      for(const side of [-1,1])rails(road.p,side*6.21,true);
      continue;
    }
    for(const side of [-1,1])rails(road.p,side*(road.w/2+.24),true,road.planks&&'planks');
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
  // At the lime tree by the car park of Peldu iela 3.
  signpost(-165.4,-410,2.52,2.63,y=>{
    sign(-165.4,y+2.32,-410,.47,.51,-.79,'parking');
  });
  const stop=busSigns({box,signpost,sign,reserve});
  baznicas({box,beam,obstacle,reserve,vec});
  aizputes({site,box,beam,obstacle,vec,stop});
  drawSlabs({box,H,CONCRETE});
  centreStops({site,stop,beam});
  gateStops({site,stop,beam});
  gravelStops({site,stop,beam});
  airfieldProps({batch,vec,obstacle});
  purmsatiSigns({signpost,box,free,reserve,print});
  highwaySigns({signpost,box,free,reserve,print});
  bunkaSigns({signpost,box,free,reserve,print});
  knivereSigns({signpost,sign,nameplate,free,reserve});
  // Both crossings at Galvenā / Aizputes. The backing boards stand
  // beyond the paved apron so a falling post takes both faces with it.
  for(const [x,z,yaw,bright] of [
    [-193.86,-843.48,-.04,true],[-179.55,-846.86,-.04,true],
    [-171,-862.77,1.49,false],[-176.2,-849.31,1.49,false]
  ]){
    if(!free(x,z,1)||!reserve(x,z))continue;
    signpost(x,z,2.83,2.96,y=>{
      box(x,y+2.52,z,bright?.92:.82,bright?.92:.82,.079,bright?0xe8c631:0x384c65,yaw,PLAIN);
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
  const cloths=flagRow();
  /** The bolted foot of a steel pole with the hatch to its fuses, `dx,dz` towards the road. */
  function lampFoot(x,y,z,r,dx,dz){
    const yaw=Math.atan2(dx,dz);
    beam(vec(x,y-.12,z),vec(x,y+.05,z),.21,.2,0x98948a,true,CONCRETE);
    if(phone)return;
    box(x,y+.062,z,.29,.02,.29,0x7b8487,yaw,ZINC);
    if(ultra)for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const px=x+(i*Math.cos(yaw)+j*Math.sin(yaw))*.112,pz=z+(j*Math.cos(yaw)-i*Math.sin(yaw))*.112;
      tube(vec(px,y+.06,pz),vec(px,y+.105,pz),.0135,0x5d6466,ZINC);
    }
    const out=r*.93,sx=dz,sz=-dx;
    box(x+sx*out,y+.92,z+sz*out,.015,.42,.095,0x6f787b,yaw,PAINT);
    box(x+sx*(out+.007),y+1.05,z+sz*(out+.007),.012,.022,.022,0x23282a,yaw,PLAIN);
  }
  /** A street lantern hanging from its arm: a tapered housing over a bowl of glass. `p` is the middle of the glass. */
  function lantern(p,dx,dz,k=1){
    if(phone){const yaw=Math.atan2(dx,dz);box(p.x,p.y,p.z,.3*k,.13,.74*k,dark,yaw);box(p.x,p.y-.07,p.z,.25*k,.06,.6*k,white,yaw);return}
    const n=ultra?14:8,at=(u,v,h)=>vec(p.x+dx*u*k+dz*v*k,p.y+h*k,p.z+dz*u*k-dx*v*k);
    // Along the arm: distance, half width, height of the crown, height of the edge.
    const ring=(u,w,top,edge)=>Array.from({length:n},(_,i)=>{const a=i/n*2*pi,s=Math.sin(a),c=Math.cos(a);return at(u,s*w,c>0?edge+(top-edge)*c**.7:edge+c*.018)});
    const shell=[[-.52,.036,.035,-.03],[-.36,.055,.052,-.035],[-.22,.115,.075,-.03],[-.02,.165,.092,-.03],[.2,.165,.085,-.03],[.34,.125,.062,-.03],[.4,.05,.012,-.03]].map(q=>ring(...q));
    loft(shell,0x6d777b,PAINT);
    const bowl=ultra?6:3,glass=[];
    for(let j=0;j<=bowl;j++){const t=-1+2*j/bowl,r=Math.sqrt(Math.max(.03,1-t*t));glass.push(Array.from({length:n},(_,i)=>{const a=i/n*2*pi,c=Math.cos(a);return at(.09+t*.235,Math.sin(a)*.132*r,-.045-Math.max(0,-c)*.085*r)}))}
    loft(glass,0xe9e6da,PLAIN);
  }
  /** The ordinary lamp of the streets: a tapering zinc pole, a bent arm and a lantern 1.53 m from it. */
  function steelLamp(x,y,z,h,dx,dz){
    const at=(d,t)=>vec(x+d*dx,y+t,z+d*dz),steel=0x8b9396;stuff=ZINC;
    beam(at(0,-.09),at(0,h-.62),.084,.084,steel,true);
    lampFoot(x,y,z,.084,dx,dz);
    if(!phone)tube(at(0,h-.70),at(0,h-.60),.07,0x7c8588);
    const bend=phone?2:ultra?7:4,arm=t=>at(1.1*(t*.55+t*t*.45),h-.62+.6*Math.sin(t*pi/2)**.9);
    for(let j=0;j<bend;j++)tube(arm(j/bend),arm((j+1)/bend),.0265,steel);
    lantern(at(1.53,h-.03),dx,dz);
  }
  /** A tarred wooden pole on a concrete stub, with a crossarm, glass insulators and its lamp on an iron bracket. */
  function oldPole(x,y,z,h,dx,dz,side,yaw){
    const at=(u,t,v=0)=>vec(x-dz*side*u+dx*v,y+t,z+dx*side*u+dz*v),iron=0x4b4f4e;
    beam(at(0,phone?-.12:.34),at(0,h),.135,.135,0x857d70,true,LOG);
    if(!phone){
      box(x+dz*side*.19,y+.78,z-dx*side*.19,.19,1.84,.17,0xa19d92,yaw+pi/2,CONCRETE);
      for(const t of [.62,1.42])box(x+dz*side*.08,y+t,z-dx*side*.08,.44,.035,.3,iron,yaw+pi/2+(side>0?0:0),PAINT);
      // The cap of tin over the cut end, the number and the earth wire.
      beam(at(0,h-.01),at(0,h+.035),.118,.118,0x8d9395,true,ZINC);
      box(x-dz*side*.122,y+2.35,z+dx*side*.122,.11,.16,.012,0xe4e1d3,Math.atan2(-dz*side,dx*side),PLAIN);
      tube(at(-.09,.05,.09),at(-.075,h-.4,.075),.005,0x777b79,ZINC);
    }
    box(x,y+h-.24,z,1.36,.085,.085,0x6f6a60,yaw,phone?null:LOG);
    if(!phone)for(const s of [-1,1])beam(vec(x,y+h-.72,z),vec(x+dz*s*.42,y+h-.28,z-dx*s*.42),.022,.008,iron,false,PAINT);
    for(const o of [-.6,0,.6]){
      const X=x+dz*o,Z=z-dx*o,b=y+h+(o?-.2:-.03),glass=0xdfe4dc;
      if(phone){box(X,b+.08,Z,.055,.14,.055,0x3f4a4c,yaw);continue}
      tube(vec(X,b,Z),vec(X,b+.09,Z),.009,iron,PAINT);
      for(const [r,a,c] of [[.045,.05,.082],[.034,.08,.108],[.026,.106,.13]])beam(vec(X,b+a,Z),vec(X,b+c,Z),r,r,glass,true,PLAIN);
    }
    const arm=t=>at(.1+t*.72,6.3+.42*Math.sin(t*pi/2));
    for(let j=0;j<(phone?1:5);j++)tube(arm(j/(phone?1:5)),arm((j+1)/(phone?1:5)),.02,iron,PAINT);
    if(!phone)tube(at(.1,5.95),at(.5,6.6),.011,iron,PAINT);
    lantern(at(1.22,6.66),-dz*side,dx*side,.82);
  }
  function banner(x,y,z,angle){
    const cs=Math.cos(angle),sn=Math.sin(angle);
    for(const y0 of [3.38,5.48])box(x+.57*cs,y+y0,z-.57*sn,1.23,.035,.038,0x758087,angle);
    return cloths.add({x:x+.095*cs,y:y+5.465,z:z-.095*sn,yaw:angle,w:1.005,h:2.073,banner:true});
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
    const lamp={kind:'lamp',x,z,radius:.1,height:h+.06,head:[end.x,end.y-.067,end.z]};
    obstacle(lamp,vec(x,y,z),()=>{
      stuff=ZINC;
      beam(at(0,-.074),at(0,h-.68),.078,.078,steel,true);
      lampFoot(x,y,z,.078,dx,dz);
      for(let j=0;j<7;j++){
        const corner=t=>at(.68*(1-Math.cos(t*pi/14)),h-.68+.68*Math.sin(t*pi/14));
        tube(corner(j),corner(j+1),.034,steel);
      }
      tube(at(.68,h),at(1.5,h),.034,steel);
      lantern(vec(end.x,end.y,end.z),dx,dz,.9);
      if(flag)lamp.cloth=banner(x,y,z,yaw+.91);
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
  const flat=(cell,yaw,n=6)=>{if(shaded)for(let i=0;i<n;i++)cell.qn.push(Math.sin(yaw),0,Math.cos(yaw))};
  for(const b of town.buildings)if(b.plaque){
    const [x,y,z,yaw,text]=b.plaque;
    const [u0,v0,u1,v1]=atlas.number(text),cell=batch(x,z);flat(cell,yaw);
    for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]]){
      cell.q.push(x+a*.216*Math.cos(yaw),y+b*.105,z-a*.216*Math.sin(yaw));
      cell.u.push(a<0?u0:u1,b<0?v0:v1);
    }
  }
  for(const b of town.buildings)if(b.shopPlate){
    const [x,y,z,yaw,text,w,h]=b.shopPlate;
    const [u0,v0,u1,v1]=atlas.shop(text),cell=batch(x,z);flat(cell,yaw);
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
        signpost(X,Z,phone?2.43:2.16,2.54,y=>nameplate(X,y+2.32,Z,1.62,.39,Math.atan2(dx,dz),road.name));
        list.push([X,Z]);break;
      }
    });
  }
  // Older streets carry their lamps and overhead wires on tall weathered poles.
  const wired=/^(Baznīcas|Liepājas|Smilšu|Brīvības) iela$/,wires={cut(){}},wire=wireList();
  for (const road of town.roads) {
    if(!wired.test(road.name)||road.circle||road.dirt||road.bridge||road.w<3.8)continue;
    const side=/^[BS]/.test(road.name)?1:-1;
    let last=null;
    walk(road.p,11,39,(x,z,dx,dz)=>{
      if(road.name==='Baznīcas iela'&&x>-117)return;
      const X=x+dz*side*(road.w*.5+1.55),Z=z-dx*side*(road.w*.5+1.55);
      if(!free(X,Z,.9)||!reserve(X,Z,9)||houses.at(X,Z).some(b=>dist2(b.x,b.z,X,Z)<(b.l*.5+1)**2)){return}
      const y=H(X,Z),h=8.7,yaw=Math.atan2(dx,dz),node={x:X,z:Z,y:y+h-.09,dx,dz,down:false,spans:[]};
      const endX=X-dz*side*1.25,endZ=Z+dx*side*1.25;
      obstacle({kind:'lamp',x:X,z:Z,radius:.13,height:h,node,head:[endX,y+6.6,endZ]},vec(X,y,Z),()=>oldPole(X,y,Z,h,dx,dz,side,yaw),endX-X,endZ-Z);
      if(last&&dist2(last.x,last.z,X,Z)<85**2)for(const o of [-.6,0,.6]){
        // The middle wire runs over the head of the pole, the others over the crossarm.
        const lift=o?0:.17,a=[last.x+last.dz*o,last.y+lift,last.z-last.dx*o],b=[X+dz*o,node.y+lift,Z-dx*o];
        const span={...hangWire(wire,a,b,.012*Math.hypot(b[0]-a[0],b[2]-a[2]),{radius:.0055,tone:.8}),ends:[last,node]};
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
    beam(stump,end,.271,.271,0x413734,true,LOG);
    for(let i=0;i<6;i++)beam(end,end.clone().add(vec(.29*Math.cos(i),.48+.067*i,.33*Math.sin(i))),.115,.115,0x493930,true,LOG);
  });
  for(const [x,z,dx,dz] of poles){
    const y=H(x,z),node={x:x+dx,z:z+dz,y:y+7.86,down:false,spans:[]};
    support.push(node);
    obstacle({kind:'lamp',x,z,radius:.125,height:7.96,node},vec(x,y,z),()=>{
      const top=vec(node.x,node.y+.2,node.z);
      beam(vec(x,y-.11,z),top,.132,.132,0x5b4b43,true,LOG);
      if(dx)beam(vec(x-3.72,y-.18,z+.92),top,.12,.12,0x524740,true,LOG);
      box(node.x,node.y,node.z,.24,.14,.23,0x212b34,0,PLAIN);
    },1,0);
  }
  {
    const [a,b]=support,span={...hangWire(wire,[a.x,a.y,a.z],[b.x,b.y,b.z],.78,{radius:.014,tone:0}),ends:support};
    for(const node of support)node.spans.push(span);
  }
  if(wire.p.length){
    const hung=wireMesh(wire);scene.add(hung.mesh);
    // A felled pole takes its wires down until the street is restored.
    wires.cut=(node,down)=>{
      if(node.down===down)return;
      node.down=down;
      for(const span of node.spans)cutWire(hung,span,span.ends.some(e=>e.down));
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
      let {X,Z}=spot,to=side=spot.side;
      const over=road.name==='Aizputes iela'&&lampAcross(X,Z);
      if(over){[X,Z]=over;to=-side}
      if(road.name==='Aizputes iela'&&Z> -849&&Z< -824&&X>x)return;
      if(!free(X,Z,.79)||!reserve(X,Z,10))return;
      const y=H(X,Z),h=major?7.4:5.7,yaw=Math.atan2(dx,dz);
      const endX=X-dz*to*1.53,endZ=Z+dx*to*1.53;
      const lamp={kind:'lamp',x:X,z:Z,radius:.113,height:h+.082,head:[endX,y+h-.13,endZ]};
      obstacle(lamp,vec(X,y,Z),()=>{
        steelLamp(X,y,Z,h,(endX-X)/1.53,(endZ-Z)/1.53);
        if(road.name==='Aizputes iela'&&Z> -824&&Z< -265&&X>x)lamp.cloth=banner(X,y,Z,.14);
      },endX-X,endZ-Z);
    });
  }

  const {x:cx,z:cz}=island;
  const garden=batch(cx,cz);
  garden.foliage=islandGarden(garden,box);
  for(const [x,z] of crossingSites){
    const yaw=Math.atan2(x-cx,z-cz),dx=Math.sin(yaw),dz=Math.cos(yaw);
    const X=cx+dx*4.86,Z=cz+dz*4.86;
    const a=X-dz*.555,b=Z+dx*.555,u=X+dz*.555,v=Z-dx*.555;
    const y=H(X,Z)+mound(X,Z);
    obstacle({kind:'sign',x:a,z:b,x2:u,z2:v,radius:.064,height:1.203},vec(X,y,Z),()=>{
      post(a,b,1.14);post(u,v,1.14);
      sign(X,y+.92,Z,1.82,.565,yaw,'chevrons',{posts:[-.555,.555]});
    });
  }

  cloths.finish(scene);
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
        if(shaded)geo.setAttribute('normal',new THREE.Float32BufferAttribute(cell.qn,3));
        printed=geo.attributes;
      }else{
        geo.setAttribute('color',new THREE.Float32BufferAttribute(cell.c,3));geo.computeVertexNormals();
        // Round things bring their own normals.
        level0(cell);
        const {array}=geo.attributes.normal,own=cell.n;
        for(let i=0;i<own.length;i+=3)if(own[i]||own[i+1]||own[i+2]){array[i]=own[i];array[i+1]=own[i+1];array[i+2]=own[i+2]}
        if(grained)geo.setAttribute('grain',new THREE.Float32BufferAttribute(cell.s,3));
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
        finish=weathered(material.clone(),'covered');finish.map=cell.covering.map;
      }
      if(!print&&cell.foliage){
        const lift=new Float32Array(positions.length/3);lift.set(cell.foliage.lifts,cell.foliage.offset/3);
        geo.setAttribute('lift',new THREE.BufferAttribute(lift,1));finish=flatten(weathered(finish.clone()));
      }
      const mesh=new THREE.Mesh(geo,finish);
      mesh.castShadow=mesh.receiveShadow=!print;
      group.add(mesh);
    }
    // Glass has its own depth policy. Keep it in the shelter's spatial
    // group and the same impact pose as its frame so it cannot float.
    let panes,mesh;
    if(cell.w.length){
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(cell.w,3).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('normal',new THREE.Float32BufferAttribute(cell.wn,3).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(cell.wu,2));
      geo.computeBoundingSphere();geo.boundingSphere.radius+=5;
      const net=new THREE.Mesh(geo,netMaterial());net.receiveShadow=true;group.add(net);mesh=geo.attributes;
    }
    if(cell.g.length){
      const geo=new THREE.BufferGeometry();
      panes=new THREE.Float32BufferAttribute(cell.g,3).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position',panes);
      if(shaded)geo.setAttribute('normal',new THREE.Float32BufferAttribute(cell.gn,3));
      geo.computeBoundingSphere();geo.boundingSphere.radius+=5;
      group.add(new THREE.Mesh(geo,glass));
    }
    for(const {spec,pivot,ax,az,p,q,g,w,pCount,qCount,gCount,wCount} of cell.objects){
      const spans=[
        {attr:solid.position,start:p,count:pCount},
        {attr:solid.normal,start:p,count:pCount,normal:true}
      ];
      if(qCount)spans.push({attr:printed.position,start:q,count:qCount});
      if(qCount&&shaded)spans.push({attr:printed.normal,start:q,count:qCount,normal:true});
      if(wCount)spans.push({attr:mesh.position,start:w,count:wCount},{attr:mesh.normal,start:w,count:wCount,normal:true});
      if(gCount)spans.push({attr:panes,start:g,count:gCount});
      if(spec.cloth)spans.push(...spec.cloth.spans());
      const pose=makePose(pivot,spans,ax,az),{node,head,cloth,...rest}=spec;
      const o=addObstacle({...rest,pose:node?(...a)=>{pose(...a);wires.cut(node,a[0]>0)}:pose});
      if(head)addLamp(...head,o);
    }
    scene.add(group);
    visible.push([group,cell.x,cell.z]);
  }
  cells.clear();
  return (x,z)=>{
    flutter();
    for(let i=0;i<visible.length;i++){const v=visible[i];v[0].visible=dist2(x,z,v[1],v[2])<620**2}
  };
}
