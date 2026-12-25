import * as T from 'three';
import {H} from './height.js';
import {closest,inside} from './town.js';
import {addObstacle} from './impacts.js';
import {winter} from './season.js';
import {sway,breeze} from './wind.js';

// Inferred details only. OSM fence outlines remain in props.js. Work from
// the address and the public frontage, without inferring entire parcels.
function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

// Keep a setback from every mapped footpath, driveway and crossing. The
// sample spacing along a proposed fence is smaller than the safety margins.
function clearance(town,excluded){
  const cells=new Map(),cell=x=>Math.floor(x/32);
  function line([x,z],[u,v],r){
    const dx=u-x,dz=v-z,s={x,z,dx,dz,inv:1/Math.max(.0001,dx*dx+dz*dz),r2:r*r};
    for(let i=cell(Math.min(x,u)-r);i<=cell(Math.max(x,u)+r);i++){
      for(let j=cell(Math.min(z,v)-r);j<=cell(Math.max(z,v)+r);j++){
        const k=i*512+j;
        if(!cells.has(k))cells.set(k,[]);
        cells.get(k).push(s);
      }
    }
  }
  function chain(p,r){
    for(let i=1;i<p.length;i++)line(p[i-1],p[i],r);
  }
  for(const {p,w,bridge,circle,k} of town.roads){
    const margin=bridge||circle||k==='primary'||k==='secondary'?10:w>=4?3.05:w>=2?1.8:1.28;
    chain(p,w/2+margin);
  }
  for(const p of town.fences)chain(p,4);
  for(const a of town.frontPaths)chain(a.p,a.w*.5+.66);
  for(const [,p] of town.streetYards.fences)chain(p,3);
  // Don't infer another picket fence through a measured row of shrubs.
  for(const [x,z,u,v,,r] of town.lowPlants?.rows||[])line([x,z],[u,v],r+.92);
  for(const [p,w] of town.streams)chain(p,w*.5+3);
  for(const p of town.stops)line(p,p,10);
  for(const b of town.buildings){
    if(b.name||b.shop||excluded.has(b.i)||b.kind==='school'){
      const a=[b.x,b.z];
      line(a,a,Math.max(58,b.l*.5+36));
    }
    chain(b.p,2.1);
    line(b.p[0],b.p.at(-1),2.1);
  }
  for(const t of town.trees)line(t,t,.95);
  function free(x,z){
    for(const s of cells.get(cell(x)*512+cell(z))||[]){
      const u=x-s.x,v=z-s.z,t=Math.min(1,Math.max(0,(u*s.dx+v*s.dz)*s.inv));
      if((u-t*s.dx)**2+(v-t*s.dz)**2<s.r2)return false;
    }
    return true;
  }
  return {line,free};
}

export function frontages(town,excluded){
  const {free,line}=clearance(town,excluded),yards=[];
  const privateUse=new Set(['house','detached','residential','yes']);
  const residential=town.zones.filter(([k])=>k==='residential');
  const quiet=r=>r.k==='residential'||r.k==='living_street';
  for(const b of town.buildings){
    const {x,z,address,kind}=b;
    if(excluded.has(b.i)||!address||b.name||b.shed||b.shop||!privateUse.has(kind))continue;
    if(b.l>20||b.w<5.6||b.l*b.w<61||b.n>2||b.measure?.height>10.9)continue;
    if(kind==='yes'&&!residential.some(([,p])=>inside(x,z,p)))continue;
    // Centre, school park, church approach, railway square and shops.
    if((x>-590&&x<155&&z>-1100&&z<235)||(x-438)**2+(z+438)**2<105**2)continue;
    const q=closest(x,z,false,quiet);
    if(!q.s||q.d>35||q.d<10||!address.startsWith(q.s.r.name+' '))continue;
    const {dx,dz,inv,r}=q.s;
    if(!r.name||r.name==='Galvenā iela')continue;
    // Orient local +v toward the garden and +u along the street.
    const side=Math.sign(dx*(z-q.z)-dz*(x-q.x));
    const ax=dx*Math.sqrt(inv)*side,az=dz*Math.sqrt(inv)*side;
    if(!side||Math.abs((x-q.x)*ax+(z-q.z)*az)>2)continue;
    const rand=random(b.i),setback=r.w/2+3.45+rand()*1.24;
    const X=q.x-az*setback,Z=q.z+ax*setback;
    if(b.p.some(([u,v])=>(v-Z)*ax-(u-X)*az<2.35))continue;
    const pt=(s,v=0)=>[X+s*ax-v*az,Z+s*az+v*ax];
    const span=Math.min(11.9,Math.max(...b.p.map(([u,v])=>Math.abs((u-X)*ax+(v-Z)*az)))+2.6+rand()*2.9);
    // Open gate flanked by taller posts. Shorten each wing for side drives,
    // corner lots or large old trees. Avoid isolated scraps of fence.
    const gate=b.i===659223427?Math.min(span-4.9,5.6):(rand()-.5)*Math.min(span,5.6),gap=1.97+rand()*.45;
    let clear=true;
    for(let s=gate-gap;s<gate+gap;s+=.35)if(!free(...pt(s)))clear=false;
    if(!clear)continue;
    const wings=[];
    for(const sign of [-1,1]){
      const start=gate+gap*sign;
      let end=start;
      for(let u=start;Math.abs(u)<span;u+=sign*.32){
        const p=pt(u);
        if(!free(...p)||Math.abs(H(...p)-H(...pt(end)))>.11)break;
        end=u;
      }
      if(Math.abs(end-start)>=2.4)wings.push([start,end]);
    }
    if(wings.length!==2)continue;
    for(const [a,b] of wings)line(pt(a),pt(b),2.3);
    yards.push({pt,wings,X,Z,seed:b.i,building:b,gate,apron:setback-r.w/2});
  }
  return yards;
}

// Paint three original materials into one cutout atlas. Narrow spaces
// between weathered slats show the garden beyond, including in shadows.
function atlas(){
  const c=document.createElement('canvas');
  c.width=1024;c.height=512;
  const g=c.getContext('2d'),rand=random(179127);
  function gray(v){g.fillStyle='rgb('+v+','+v+','+v+')'}
  for(let mode=0;mode<2;mode++){
    g.save();
    if(mode){g.translate(1024,0);g.rotate(Math.PI/2)}
    const n=mode?7:15,h=mode?512:249,w=(mode?256:512)/n;
    for(let i=0;i<n;i++){
      const x=i*w+2,y=mode?0:rand()*5+2,b=w-(mode?6:8);
      gray(193+Math.floor(rand()*52));
      g.fillRect(x,y,b,h);
      gray(255);g.fillRect(x,y,1.6,h);g.fillRect(x,y,b,2);
      gray(134);g.fillRect(x+b-2,y,2,h);
      for(let j=0;j<175;j++){
        g.fillStyle=rand()<.52?'#fff2':'#180e0718';
        g.fillRect(x+rand()*(b-1.6),y+rand()*h,rand()*1.6,rand()*51);
      }
      if(!mode)for(const Y of [56,196]){
        gray(100);g.fillRect(x+b*.5,Y,3.8,4);
        gray(237);g.fillRect(x+b*.5,Y,3.8,1.5);
      }
    }
    g.restore();
  }
  gray(129);g.fillRect(0,256,512,256);
  for(let i=0;i<12000;i++){
    const x=rand()*512,y=256+rand()*256;
    const patch=Math.sin(.082*x+.04*y)+Math.cos(.07*y-.05*x);
    gray(Math.round(84+rand()*137+patch*17));
    g.beginPath();g.ellipse(x,y,2+rand()*4,1+rand()*2,rand()*3.14,0,Math.PI*2);g.fill();
  }
  gray(255);g.fillRect(525,274,480,214);
  // Two isolated parts of the white swatch hold a shrub and flowering stems.
  for(let mode=0;mode<2;mode++){
    g.save();g.translate(mode?860:524,267);g.clearRect(0,0,150,240);
    g.beginPath();g.rect(0,0,150,240);g.clip();
    const r=random(813+mode);
    function petal(x,y,w,h,t,col){
      g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,t,0,Math.PI*2);g.fill();
    }
    for(let i=0;i<46;i++){
      const a=2*r()-1,x=75+62*a,y=11+68*Math.abs(a)**2+104*r(),base=75+a*13;
      g.strokeStyle='#4e5e20';g.lineWidth=1.6;g.beginPath();g.moveTo(base,242);g.lineTo(x,y);g.stroke();
      for(let j=0;j<36;j++){
        const t=r(),u=base*(1-t)+x*t,v=240*(1-t)+y*t;
        const side=j%2?1:-1;
        const light=Math.floor(21+23*r()+18*t-11*y/140);
        petal(u+side*r()*10,v,mode?6:9,2+3*r(),-side*(.29+r()),winter?'hsl('+(22+16*r())+',14%,'+(light+12+(r()<.3?34:0))+'%)':'hsl('+(70+34*r())+',45%,'+light+'%)');
      }
      if(mode)for(let k=0;k<8;k++){
        const t=k*.7854;
        petal(x+Math.cos(t)*3,y+Math.sin(t)*3,3,2,t,winter?'#dfe6ec':r()>.27?'#ffced2':'#c65470');
      }
      if(mode&&!winter)petal(x,y,1.8,1.8,0,'#ffb541');
    }
    g.restore();
  }
  const tex=new T.CanvasTexture(c);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}

// Each panel owns a contiguous range in its original batch. Only a struck
// panel needs a rest copy. Absolute poses avoid drift and restore exactly.
function registerPanels(geo,panels){
  const {position,normal}=geo.attributes;
  position.setUsage(T.DynamicDrawUsage);
  normal.setUsage(T.DynamicDrawUsage);
  const pivot=new T.Vector3(),v=new T.Vector3(),rotation=new T.Quaternion();
  for(const {first,last,kind,x,z,x2,z2,radius,height} of panels){
    const cx=(x+x2)*.5,cz=(z+z2)*.5,cy=H(cx,cz);
    let rest,restNormals;
    function pose(angle,dx,dz,shift,lift){
      if(!angle&&!shift&&!lift){
        if(!rest)return;
        position.array.set(rest,first);
        normal.array.set(restNormals,first);
      }else{
        if(!rest){
          rest=position.array.slice(first,last);
          restNormals=normal.array.slice(first,last);
        }
        pivot.set(cx,cy,cz);
        rotation.setFromAxisAngle(v.set(dz,0,-dx),angle);
        for(let i=0;i<last-first;i+=3){
          v.fromArray(rest,i).sub(pivot).applyQuaternion(rotation).add(pivot);
          v.x+=shift*dx;v.y+=lift;v.z+=shift*dz;
          v.toArray(position.array,first+i);
          geo.boundingSphere.expandByPoint(v);
          v.fromArray(restNormals,i).applyQuaternion(rotation).toArray(normal.array,first+i);
        }
      }
      position.addUpdateRange(first,last-first);
      normal.addUpdateRange(first,last-first);
      position.needsUpdate=normal.needsUpdate=true;
    }
    addObstacle({kind,x,z,x2,z2,radius,height,pose});
  }
}

// All panels follow the surveyed ground. Elevations vary independently at
// the two ends of each short bay, including the rails and hedge shoulders.
export function plantRows(town){
  const {rows,mapped}=town.lowPlants||{rows:[],mapped:{}};
  const groups=[];
  function row(X,Z,x,z,h,r,retaining=false){
    const len=Math.hypot(x-X,z-Z),ax=(x-X)/len,az=(z-Z)/len;
    if(len<.15)return;
    const pt=(s,v=0)=>[X+s*ax-v*az,Z+s*az+v*ax];
    groups.push({pt,X,Z,seed:Math.round(X*1173+Z*439),wings:[[0,len]],bush:h,r,retaining});
  }
  for(const item of rows)row(...item);
  for(const [id,h] of Object.entries(mapped)){
    const p=town.fences[id];
    for(let i=1;i<p.length;i++)row(...p[i-1],...p[i],h,.41,town.lowPlants.barriers[id]==='retaining_wall');
  }
  return groups;
}
function streetGardens({streetYards}){
  const list=[];
  for(const [seed,points] of streetYards.fences){
    for(let i=1;i<points.length;i++){
      const [X,Z]=points[i-1],[u,v]=points[i],len=Math.hypot(u-X,v-Z);
      if(len<.1)continue;
      const ax=(u-X)/len,az=(v-Z)/len,pt=(s,w=0)=>[X+s*ax-w*az,Z+s*az+w*ax];
      list.push({X,Z,pt,seed,wings:[[0,len]],parcel:true,corner:i>1});
    }
  }
  for(const [X,Z,h,r] of streetYards.shrubs){
    list.push({X,Z,r,shrub:h,seed:Math.round(X*417+Z*633)});
  }
  return list;
}
function build(list,material){
  const xyz=[],rgb=[],uv=[],indices=[],panels=[],color=new T.Color();
  for(const {pt,wings,seed,bush,r,retaining,X,Z,shrub,parcel,corner} of list){
    const rand=random(seed^374011),pick=a=>a[Math.floor(rand()*a.length)];
    const style=bush||seed===659223427?2:pick(parcel?[0,0,0,1,1]:[0,0,0,1,1,2,2]),hedge=style===2;
    const wood=pick([0xa48c70,0xb7b2a1,0x92745d,0x72594c,0x856353,0x668178,0xb79b80]);
    const mesh=parcel&&[659613553,659613522,659613554,659613544].includes(seed);
    const tint=hedge?pick(winter?[0x8d867c,0x857d74,0x7a746c,0x928a80]:[0x789843,0x739055,0x597c42,0x84994b]):wood;
    const height=bush||(hedge?1.05+rand()*.43:.91+rand()*.31);
    const post=hedge||rand()<.32?0x9b9686:wood;
    const mailbox=!corner&&rand()<(parcel?.42:.74)?pick([0x47585d,0x773f32,0x38594b,0x53504c]):0;
    function point(s,h,v){
      const [x,z]=pt(s,v);
      return [x,H(...pt(s))+h,z];
    }
    function quad(a,b,c,d,hex,tile=3,lo=.78,hi=1){
      const i=xyz.length/3;
      xyz.push(...a,...b,...c,...d);
      indices.push(i,i+1,i+2,i,i+2,i+3);
      color.setHex(hex);
      for(const m of [lo,lo,hi,hi])rgb.push(color.r*m,color.g*m,color.b*m);
      if(tile===4||tile===5){
        const x=(tile===4?524:860)/1024,u=x+150/1024;
        uv.push(x,.011,u,.011,u,.478,x,.478);return;
      }
      const x=(tile%2)*.5,y=tile<2?.5:0;
      const pad=tile===3?.18:.005;
      uv.push(x+pad,y+pad,x+.5-pad,y+pad,x+.5-pad,y+.5-pad,x+pad,y+.5-pad);
    }
    function box(s,v,y,w,h,d,hex){
      const a=s-w*.5,b=s+w*.5,n=v-d*.5,f=v+d*.5;
      const A=point(a,y,n),B=point(b,y,n),C=point(b,y,f),D=point(a,y,f);
      const E=point(a,y+h,n),F=point(b,y+h,n),G=point(b,y+h,f),J=point(a,y+h,f);
      const lo=y<0?.42:.82;
      quad(A,B,F,E,hex,3,lo);quad(B,C,G,F,hex,3,lo);
      quad(C,D,J,G,hex,3,lo);quad(D,A,E,J,hex,3,lo);
      quad(E,F,G,J,hex,3,1,1);
      quad(D,C,B,A,hex,3,.48,.48);
    }
    function support(s,gate){
      const w=gate?.187:.104,h=height+(gate?.165:.04);
      box(s,0,-.17,w,h+.17,w,post);
      box(s,0,h,w+.033,.053,w+.033,0x554f49);
    }
    if(shrub){
      const y=H(X,Z)-.09,tint=pick([0xd4dea8,0xb5c7a6,0xc0c298,0xbacce0,0xdecea8]);
      for(let j=0;j<7;j++){
        const a=j*2.4+rand()*.32,c=Math.cos(a),s=Math.sin(a);
        const offset=j<3?0:r*.36,px=X-s*offset,pz=Z+c*offset;
        const w=r*(j<3?1.26:.87),h=shrub*(j<3?.91+rand()*.16:.62+rand()*.21);
        const lean=rand()*.46-.23;
        quad([px-c*w*.89,y,pz-s*w*.89],[px+c*w*.89,y,pz+s*w*.89],
             [px+c*w-s*lean,y+h,pz+s*w+c*lean],[px-c*w-s*lean,y+h,pz-s*w+c*lean],tint,4,.32,1.14);
      }
      continue;
    }
    for(const [a,b] of wings){
      const steps=Math.max(1,Math.round(Math.abs(b-a)/2.28)),span=(b-a)/steps;
      for(let j=0;j<steps;j++){
        const first=xyz.length,s=a+j*span,t=a+(j+1)*span;
        // The post nearest the drive belongs to this bay, as does the
        // terminal post of the final bay. The mailbox moves with its post.
        if(!bush&&(!j||!hedge))support(s,!j);
        if(!hedge&&j===steps-1)support(t,false);
        if(!bush&&!j&&a===wings[0][0]&&mailbox){
          const h=Math.min(.99,height-.09);
          box(s,-.164,h-.22,.34,.31,.14,mailbox);
          box(s,-.169,h+.085,.375,.038,.16,0x383b3c);
          box(s,-.237,h,.24,.028,.018,0x202323);
        }
        if(mesh){
          const wire=0x516055;
          for(let k=0;k<=7;k++)box((s+t)/2,0,.115+(height-.115)*k/7,Math.abs(span),k===7?.036:.016,.018,wire);
          for(let k=1;k<16;k++)box(s+span*k/16,0,.106,.017,height-.101,.021,wire);
        }else if(!hedge){
          quad(point(s,.07,0),point(t,.07,0),point(t,height,0),point(s,height,0),tint,style,.58,1);
          if(!style)for(const h of [.26,.79])box((s+t)/2,.057,height*h,Math.abs(span),.073,.066,wood);
        }else{
          const foot=retaining?Math.min(height*.52,.68):0;
          if(retaining){
            const start=s-(j===0?.139:0),end=t+(j===steps-1?.139:0);
            for(let sign of [-1,1]){
              const v=sign*(r+.01);
              quad(point(start,-.25,v),point(end,-.25,v),point(end,foot,v),point(start,foot,v),0xb6ac9c,3,.44,.89);
              for(let i=0;i<5;i++){
                const u=s+i*span*.2,d=u+.024;
                quad(point(u,-.19,v*1.01),point(d,-.19,v*1.01),point(d,foot,v*1.01),point(u,foot,v*1.01),0x726858);
              }
            }
            box((start+end)/2,0,foot-.054,end-start,.085,r*2+.16,0xb4afa0);
          }
          const cross=u=>{
            const w=retaining?r-.037:(r||.34)+.047*Math.sin(2*u),h=height+Math.sin(3*u)*.047;
            return [point(u,foot-.14,-w),point(u,h-.16,-w),point(u,h,-w*.61),
                    point(u,h,w*.61),point(u,h-.16,w),point(u,foot-.14,w)];
          };
          const A=cross(s),B=cross(t);
          for(let k=0;k<5;k++)quad(A[k],B[k],B[k+1],A[k+1],tint,2,k===0?.34:.95,k===4?.34:.95);
          function cap(P){
            quad(P[0],P[5],P[4],P[1],tint,2,.4);
            quad(P[1],P[4],P[3],P[2],tint,2);
          }
          // A neighbouring bay can fall independently and reveal either end.
          cap(A);cap(B);
          quad(A[5],B[5],B[0],A[0],tint,2,.33,.33);
          if(bush)for(let n=0;n<10;n++){
            const mid=s+span*rand(),a=.08+rand()*.17;
            const v=(n%2?1:-1)*r*(.73+.39*rand()),h=height+rand()*.14-.08;
            const bottom=Math.max(foot,h-.26-rand()*.23),angle=rand()*.24-.12;
            quad(point(mid-a,bottom,v-angle),point(mid+a,bottom,v+angle),
                 point(mid+a,h,v+angle),point(mid-a,h,v-angle),0xa7b491,4,.61,.96);
          }
        }
        const [x,z]=pt(s),[x2,z2]=pt(t);
        panels.push({first,last:xyz.length,kind:hedge?'hedge':'fence',x,z,x2,z2,
          radius:r||(hedge?.35:j?.068:.11),height:height+(bush?.047:!j?.218:hedge?.047:.093)});
      }
    }
    for(const [a,b] of wings){
      if(bush||rand()<.18)continue;
      const tile=rand()<.52?4:5;
      const n=2+Math.floor(rand()*5),outside=rand()<.42;
      const step=Math.min(.79,Math.abs(b-a)/(n+1));
      for(let i=0;i<n;i++){
        const s=a+Math.sign(b-a)*(.58+i*step),v=(outside?-1:1)*(.58+rand()*.3);
        const size=(outside?.49:1.04)+rand()*.75;
        const [px,pz]=pt(s,v),py=H(px,pz)-.055;
        const hue=pick([0xfffaf0,0xe9f3c7,0xf2f9d1,0xe1ecf5]);
        for(let angle=rand()*.56;angle<Math.PI;angle+=Math.PI/2){
          const dx=Math.cos(angle)*size*.42,dz=Math.sin(angle)*size*.42;
          quad([px-dx,py,pz-dz],[px+dx,py,pz+dz],[px+dx,py+size,pz+dz],[px-dx,py+size,pz-dz],hue,tile,.39,1.16);
        }
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
  registerPanels(geo,panels);
  const mesh=new T.Mesh(geo,material);
  mesh.name='Priekule · privātmāju priekšdārzi';
  mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
  return mesh;
}

// On the gravel approach from the south the shoulder runs into long grass
// without a kerb. Keep the scattered stone and dry tufts outside the lane.
function shoulders(scene,town,material){
  const cells=new Map(),rand=random(17933),color=new T.Color(),meshes=[];
  // Gravel sits just a few centimetres above ground. Interpolate the actual
  // 4 m terrain triangles so individual stones never float over a hollow.
  const heights=new Map();
  function sample(i,j){
    const key=i*2048+j;
    if(!heights.has(key))heights.set(key,H(i*4,j*4));
    return heights.get(key);
  }
  function ground(x,z){
    const i=Math.floor(x/4),j=Math.floor(z/4),u=x/4-i,v=z/4-j;
    const b=sample(i+1,j),d=sample(i,j+1);
    if(u+v<=1)return sample(i,j)*(1-u-v)+b*u+d*v;
    return sample(i+1,j+1)*(u+v-1)+b*(1-v)+d*(1-u);
  }
  for(const r of town.roads){
    const baznicas=r.name==='Baznīcas iela';
    if(!baznicas&&(!r.dirt||r.bridge||r.name!=='Priekule — Purmsāti — Kalēti'))continue;
    for(let i=1;i<r.p.length;i++){
      const [x,z]=r.p[i-1],[u,v]=r.p[i],len=Math.hypot(u-x,v-z);
      if(len<5)continue;
      const dx=(u-x)/len,dz=(v-z)/len;
      for(let d=2;d<len-2;d+=.64+rand()*1.7){
        const side=rand()<.5?-1:1,edge=r.w/2;
        const X=x+d*dx+side*dz*edge,Z=z+d*dz-side*dx*edge;
        if(!baznicas&&Z<255||closest(X,Z).s?.r!==r)continue;
        const key=Math.floor(X/150)*512+Math.floor(Z/150);
        if(!cells.has(key))cells.set(key,{xyz:[],rgb:[],uv:[]});
        const {xyz,rgb,uv}=cells.get(key);
        function vertex(a,h,b,light,tip=0){
          const U=X+a*dx+side*b*dz,V=Z+a*dz-side*b*dx;
          xyz.push(U,ground(U,V)+h,V);
          rgb.push(color.r*light,color.g*light,color.b*light);
          uv.push(.75,tip?.43:.25); // still white, but the wind moves it
        }
        for(let j=0;j<4;j++){
          color.setHex(rand()<.45?0xa99883:0xbdb6a4);
          const a=rand()*.84,b=.15+rand()*.5,w=.025+rand()*.052;
          for(let k=0;k<4;k++){
            const f=k*Math.PI/2;
            vertex(a+w*Math.cos(f),-.018,b+w*Math.sin(f),.56);
            vertex(a+w*Math.cos(f+Math.PI/2),-.018,b+w*Math.sin(f+Math.PI/2),.56);
            vertex(a+.012,w*.56,b+.01,1);
          }
        }
        const offset=.68+rand()*.84;
        for(let j=0;j<14;j++){
          const a=rand()*.42,b=offset+rand()*.18;
          color.setHex(rand()<.45?winter?0xb3a88a:0xb7af65:winter?0x9d937b:0x899846);
          vertex(a,-.08,b,.34);vertex(a+.05,-.08,b+.02,.34);
          vertex(a+rand()*.27-.13,.09+rand()*.19,b+rand()*.18-.09,1,1);
        }
      }
    }
  }
  for(const {xyz,rgb,uv} of cells.values()){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,material);
    mesh.name='Priekule · grants nomale';mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
    scene.add(mesh);meshes.push(mesh);
  }
  return meshes;
}

export function verges(scene,town,excluded=new Set()){
  const groups=new Map(),meshes=[],fences=[];
  const material=new T.MeshLambertMaterial({map:atlas(),vertexColors:true,side:T.DoubleSide,alphaTest:.49});
  // Only the upper edge of the shrub and flower cards has its texture coordinates
  // in this corner of the atlas, and the tips of the verge grass. Clipped hedges stand still.
  material.onBeforeCompile=shader=>sway(shader,`
    if(uv.x>.505&&uv.y>.4&&uv.y<.5){
      float g=gust(position.xz),t=windTime*2.6+dot(position.xz,vec2(1.7,2.3));
      windShift.xz=(downwind*(.25*g+(.25+.5*g)*sin(t))+crosswind*(.2+.25*g)*sin(1.7*t))*(abs(uv.x-.75)<.01?.035:.05)*${breeze.toFixed(2)};
    }
  `);
  for(const yard of [...frontages(town,excluded),...plantRows(town),...streetGardens(town)]){
    const {pt,gate,apron,building}=yard;
    if(building)building.gate=[pt(gate,-apron-.45),pt(gate),pt(gate,.96)];
    const key=Math.floor(yard.X/150)*512+Math.floor(yard.Z/150);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(yard);
    for(const [a,b] of yard.wings||[])fences.push([yard.pt(a),yard.pt(b)]);
  }
  for(const list of groups.values()){
    const m=build(list,material);
    scene.add(m);meshes.push(m);
  }
  const gravel=shoulders(scene,town,material);
  function update(x,z){
    for(const mesh of meshes){
      const {center,radius}=mesh.geometry.boundingSphere;
      const d=(x-center.x)**2+(z-center.z)**2;
      mesh.visible=d<(320+radius)**2;
      mesh.castShadow=d<(84+radius)**2;
    }
    for(const mesh of gravel){
      const {center,radius}=mesh.geometry.boundingSphere;
      mesh.visible=(x-center.x)**2+(z-center.z)**2<(65+radius)**2;
    }
  }
  update.fences=fences;
  return update;
}
