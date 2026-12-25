import * as T from 'three';
import {cornerAt} from './corners.js';
import {H,roadHeight} from './height.js';
import {blocked,closest,inside} from './town.js';
import {addObstacle} from './impacts.js';
import {winter,festive} from './season.js';
import {swayingYards,blow} from './wind.js';
import {shops as lots} from './places.js';
import {houseStyle,streetStyle} from './neighbourhoods.js';
import {surveyedYards,ironwork} from './survey-yards.js';
import {loadingYard} from './baznicas.js';
import {soilAt} from './soil.js';

// Inferred details only. OSM fence outlines remain in props.js. Work from
// the address and the public frontage, without inferring entire parcels.
function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

// A frontage can have a different material and gate from the rest of the
// street. Hand-traced runs already have their own start and end points.
function fenceFinish(b,street){
  const house=houseStyle(b),area=street?streetStyle(street):{};
  const fence=house.fence??area.fence;
  const same=fence===area.fence;
  return {fence,paint:house.paint??(same?area.paint:null),
    height:house.height??(same?area.height:null),gate:house.gate,pier:house.pier};
}

// Keep a setback from every mapped footpath, driveway and crossing. The
// sample spacing along a proposed fence is smaller than the safety margins.
function clearance(town,excluded){
  const cells=new Map(),cell=x=>Math.floor(x/32);
  function line([x,z],[u,v],r,opening=r){
    const dx=u-x,dz=v-z,s={x,z,dx,dz,inv:1/Math.max(.0001,dx*dx+dz*dz),r2:r*r,gate2:opening*opening};
    for(let i=cell(Math.min(x,u)-opening);i<=cell(Math.max(x,u)+opening);i++){
      for(let j=cell(Math.min(z,v)-opening);j<=cell(Math.max(z,v)+opening);j++){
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
  for(const {x,z} of lots)line([x,z],[x,z],19);
  for(const a of town.frontPaths)chain(a.p,a.w*.5+.66);
  for(const [,p] of town.streetYards.fences)chain(p,3);
  // Don't infer another picket fence through a measured row of shrubs.
  for(const [x,z,u,v,,r] of town.lowPlants?.rows||[])line([x,z],[u,v],r+.92,r+1.18);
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
  for(const t of town.trees)line(t,t,.95,1.17+Math.min(.48,t[2]*.0135));
  function free(x,z,gate=false){
    for(const s of cells.get(cell(x)*512+cell(z))||[]){
      const u=x-s.x,v=z-s.z,t=Math.min(1,Math.max(0,(u*s.dx+v*s.dz)*s.inv));
      if((u-t*s.dx)**2+(v-t*s.dz)**2<(gate?s.gate2:s.r2))return false;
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
    if(!r.name||r.name==='Galvenā iela'||r.name==='Baznīcas iela')continue;
    // Orient local +v toward the garden and +u along the street.
    const side=Math.sign(dx*(z-q.z)-dz*(x-q.x));
    const ax=dx*Math.sqrt(inv)*side,az=dz*Math.sqrt(inv)*side;
    if(!side||Math.abs((x-q.x)*ax+(z-q.z)*az)>2)continue;
    const rand=random(b.i),setback=r.w/2+3.45+rand()*1.24;
    const X=q.x-az*setback,Z=q.z+ax*setback;
    if(b.p.some(([u,v])=>(v-Z)*ax-(u-X)*az<2.35))continue;
    const pt=(s,v=0)=>[X+s*ax-v*az,Z+s*az+v*ax];
    const sides=b.p.map(([u,v])=>(u-X)*ax+(v-Z)*az);
    const span=Math.min(11.9,Math.max(...sides.map(Math.abs))+2.6+rand()*2.9);
    // Open gate flanked by taller posts. Shorten each wing for side drives,
    // corner lots or large old trees. Avoid isolated scraps of fence.
    // At Ganību 5 the entrance lies well west of the house itself.
    const fixed=b.i===660320488?17.6:b.i===659223427?Math.min(span-4.9,5.6):null;
    const middle=fixed??(rand()-.5)*Math.min(span,5.6);
    const gap=1.97+rand()*.45;
    // Two of three people drive in past the side of the house, where there is room, see yards.js.
    const right=Math.max(...sides)+2.35,left=Math.min(...sides)-2.35;
    const beside=fixed!==null||b.i%3===0?[]:b.i%2?[right,left]:[left,right];
    let gate,wings=[];
    for(const s of [...beside,middle]){
      gate=s;wings=[];
      if(!free(...pt(gate),true))continue;
      let clear=true;
      for(let s=gate-gap;s<gate+gap;s+=.35)if(!free(...pt(s)))clear=false;
      if(gate!==middle)for(let v=.4;v<9;v+=.8)if(!free(...pt(gate,v),true))clear=false;
      if(!clear)continue;
      for(const sign of [-1,1]){
        const start=gate+gap*sign;
        let end=start;
        const last=b.i===660320488&&sign>0?31:Math.max(span,gate*sign+gap+3.4);
        for(let u=start;u*sign<last;u+=sign*.32){
          const p=pt(u);
          if(!free(...p)||Math.abs(H(...p)-H(...pt(end)))>.11)break;
          end=u;
        }
        if(Math.abs(end-start)>=2.4)wings.push([start,end]);
      }
      if(wings.length===2)break;
    }
    if(wings.length!==2)continue;
    const finish=fenceFinish(b,r.name),open=finish.fence==='open';
    const yard={pt,wings:open?[]:wings,beds:wings,X,Z,seed:b.i,building:b,gate,finish,apron:setback-r.w/2};
    // Both leaves swing into the yard. Keep the whole drive clear, and
    // omit the pair if either side would meet a path, tree or building.
    if(!open&&(finish.gate||rand()<.31)){
      const leaves=[];
      for(const [s] of wings){
        const side=Math.sign(s-gate),swing=.22+rand()*.36;
        const reach=gap-(finish.pier?.26:.15),hinge=gap-reach;
        const leaf=(u,v=0)=>pt(s+side*Math.sin(swing)*u-Math.cos(swing)*v,
          hinge+Math.cos(swing)*u+side*Math.sin(swing)*v);
        let clear=true;
        for(let i=0;i<=8;i++){
          const p=leaf(reach*i/8);
          if(!free(...p)||Math.abs(H(...p)-H(...leaf(0)))>.13)clear=false;
        }
        if(clear)leaves.push({pt:leaf,wings:[[0,reach]],seed:b.i,leaf:true,finish});
      }
      if(leaves.length===2)yard.leaves=leaves;
    }
    for(const [a,b] of wings)line(pt(a),pt(b),2.3);
    yards.push(yard);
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
  // The actual leaf hue comes from the survey. Keep this mask light so
  // it adds dappled contrast without shading the entire hedge twice.
  gray(winter?141:182);g.fillRect(0,256,512,256);
  for(let i=0;i<12000;i++){
    const x=rand()*512,y=256+rand()*256;
    const patch=Math.sin(.082*x+.04*y)+Math.cos(.07*y-.05*x)+.55*Math.cos(.18*x+.17*y);
    gray(Math.round((winter?99:146)+rand()*106+patch*16));
    g.beginPath();g.ellipse(x,y,2+rand()*4,1+rand()*2,rand()*3.14,0,Math.PI*2);g.fill();
  }
  gray(255);g.fillRect(525,274,480,214);
  // Fine welded wire between the two plant swatches. The centre of the
  // white tile stays solid for posts, rails and the gravel shoulders.
  g.clearRect(684,264,165,94);
  gray(196);
  for(let i=0;i<=16;i++)g.fillRect(694+i*9,274,1.3,74);
  for(let i=0;i<=8;i++)g.fillRect(694,274+i*9,145,1.3);
  // The tighter, painted boarding at the eastern end of Galvenā.
  for(let i=0;i<16;i++){
    const x=694+i*9;
    gray(211+Math.floor(rand()*39));g.fillRect(x,416,9,74);
    gray(134);g.fillRect(x,416,1,74);
    gray(255);g.fillRect(x+1,416,.65,74);
  }
  // Two isolated parts of the white swatch hold a shrub and flowering stems.
  for(let mode=0;mode<2;mode++){
    g.save();g.translate(mode?860:524,267);g.clearRect(0,0,150,240);
    g.beginPath();g.rect(0,0,150,240);g.clip();
    const r=random(813+mode),shrub=!festive&&!mode;
    function petal(x,y,w,h,t,col){
      g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,t,0,Math.PI*2);g.fill();
    }
    for(let i=0;i<46;i++){
      const a=2*r()-1,x=75+62*a,y=11+68*Math.abs(a)**2+104*r(),base=75+a*13;
      g.strokeStyle=shrub?'#4f4e32':'#4e5e20';g.lineWidth=shrub?1.05:1.6;
      g.beginPath();g.moveTo(base,242);g.lineTo(x,y);g.stroke();
      for(let j=0;j<36;j++){
        const t=r(),u=base*(1-t)+x*t,v=240*(1-t)+y*t;
        const side=j%2?1:-1;
        const light=Math.floor(21+23*r()+18*t-11*y/140);
        // The shrub swatch covers a much wider area than the flowers.
        const px=u+side*r()*(shrub?7:10),ry=(2+3*r())*(shrub?.70:1),angle=-side*(.29+r());
        const leaf=festive?'hsl('+(22+16*r())+',14%,'+(light+12+(r()<.3&&winter?34:0))+'%)':
          'hsl('+(93+25*r()-16*t)+',33%,'+light+'%)';
        petal(px,v,shrub?4.8:mode?6:9,ry,angle,leaf);
      }
      if(mode)for(let k=0;k<8;k++){
        const t=k*.7854;
        petal(x+Math.cos(t)*3,y+Math.sin(t)*3,3,2,t,festive?winter?'#dfe6ec':'#8b7c64':r()>.27?'#ffced2':'#c65470');
      }
      if(mode&&!festive)petal(x,y,1.8,1.8,0,'#ffb541');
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

/** A surveyed hedge that would stand on a pavement steps to the lawn beside it. */
function aside(x,z,u,v,h,r,...rest){
  const len=Math.hypot(u-x,v-z)||1,ax=(u-x)/len,az=(v-z)/len,n=Math.ceil(len/.6);
  const clear=d=>{
    for(let i=0;i<=n;i++)for(const e of [d-r,d,d+r]){
      const a=x+ax*len*i/n-az*e,b=z+az*len*i/n+ax*e;
      if(soilAt(a,b)===0)return false;
      if(!d)continue;
      const q=closest(a,b);
      if(q.s&&q.d<q.s.r.w/2+.5||blocked(a,b,.1,false,false))return false;
    }
    return true;
  };
  if(rowOnPaving(x,z,u,v,n))for(let d=.2;d<4.4;d+=.2)for(const e of [d,-d])if(clear(e))return [x-az*e,z+ax*e,u-az*e,v+ax*e,h,r,...rest];
  return [x,z,u,v,h,r,...rest];
}
function rowOnPaving(x,z,u,v,n){for(let i=0;i<=n;i++)if(soilAt(x+(u-x)*i/n,z+(v-z)*i/n)===0)return true;return false}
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
  for(const item of rows)row(...aside(...item));
  for(const [id,h] of Object.entries(mapped)){
    const p=town.fences[id];
    for(let i=1;i<p.length;i++)row(...p[i-1],...p[i],h,.41,town.lowPlants.barriers[id]==='retaining_wall');
  }
  return groups;
}
function streetGardens({streetYards}){
  const list=[];
  for(const [seed,points] of streetYards.fences){
    const finish=fenceFinish({i:seed});
    if(finish.fence==='open')continue;
    for(let i=1;i<points.length;i++){
      const [X,Z]=points[i-1],[u,v]=points[i],len=Math.hypot(u-X,v-Z);
      if(len<.1)continue;
      const ax=(u-X)/len,az=(v-Z)/len,pt=(s,w=0)=>[X+s*ax-w*az,Z+s*az+w*ax];
      list.push({X,Z,pt,seed,wings:[[0,len]],parcel:true,corner:i>1,finish});
    }
  }
  for(const [X,Z,h,r] of streetYards.shrubs){
    list.push({X,Z,r,shrub:h,seed:Math.round(X*417+Z*633)});
  }
  return list;
}
function build(list,material){
  const xyz=[],rgb=[],uv=[],indices=[],panels=[],color=new T.Color();
  const shoots=new T.Color(0xa6b968);
  const styles={pickets:0,boards:1,hedge:2,mesh:6};
  const hex=value=>Number.parseInt(value.slice(1),16);
  for(const yard of list){
    const {pt,wings,beds=wings,seed,bush,r,retaining,X,Z,shrub,parcel,corner,finish={},leaf,iron,cabinet,stone}=yard;
    const rand=random(seed^374011),pick=a=>a[Math.floor(rand()*a.length)];
    const fallback=bush||seed===659223427?2:pick(parcel?[0,0,0,1,1]:[0,0,0,1,1,2,2]);
    const fence=styles[finish.fence]??fallback;
    const style=yard.vertical?7:leaf&&fence===2?6:fence,hedge=style===2,mesh=style===6;
    const wood=pick([0x98846f,0xaaa799,0x897260,0x72594c,0x856353,0x668178,0xb79b80]);
    const leaves=hedge?pick(festive?[0x8d867c,0x857d74,0x7a746c,0x928a80]:[0x788d50,0x788e60,0x607e51,0x869254]):0;
    const paint=leaf&&finish.gate||finish.paint;
    const tint=paint&&!(hedge&&festive)?hex(paint):hedge?leaves:mesh?0x586862:wood;
    const height=bush||finish.height||(fence===2?1.05+rand()*.43:.91+rand()*.31);
    const post=finish.pier?hex(finish.pier):hedge||rand()<.32?0x9b9686:tint;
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
      if(tile===2&&!festive)color.lerp(shoots,.19);
      for(const m of [lo,lo,hi,hi])rgb.push(color.r*m,color.g*m,color.b*m);
      if(tile===4||tile===5){
        const x=(tile===4?524:860)/1024,u=x+150/1024;
        uv.push(x,.011,u,.011,u,.478,x,.478);return;
      }
      if(tile===6||tile===7){
        const x=694/1024,u=838/1024,z=(tile===6?166:23)/512,v=z+72/512;
        uv.push(x,z,u,z,u,v,x,v);return;
      }
      const x=(tile%2)*.5,y=tile<2?.5:0;
      const pad=tile===3?.24:.005;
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
      const pier=gate&&finish.pier,cap=seed===660320488&&pier;
      const w=cap?.372:(pier||yard.masonry)?.234:gate?.16:mesh?.067:.104;
      const h=seed===653641232?.85:height+(cap?.34:gate?.145:.04);
      box(s,0,-.17,w,h+.17,w,post);
      if(cap){
        box(s,0,-.07,w+.071,.25,w+.071,post);
        box(s,0,h-.19,w+.052,.067,w+.052,post);
        box(s,0,h,w+.101,.078,w+.101,post);
        box(s,0,h+.077,w-.05,.071,w-.05,post);
        box(s,0,h+.147,.123,.114,.123,post);
      }else box(s,0,h,w+.027,.042,w+.027,mesh&&!pier?post:0x554f49);
      if(yard.masonry){
        for(let y=.27;y<h;y+=.18){
          quad(point(s-w/2,y,-w*.51),point(s+w/2,y,-w*.51),
               point(s+w/2,y+.012,-w*.51),point(s-w/2,y+.012,-w*.51),0xb9b6aa);
        }
      }
    }
    if(stone){
      const ring=(angle,k)=>point(Math.cos(angle)*stone*k,k===1?-.036:stone*(.54+.12*Math.sin(X+angle)),Math.sin(angle)*stone*k);
      const top=[];
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3,b=(i+1)*Math.PI/3;
        const tint=pick([0x847465,0x897e70,0x766c62]);
        quad(ring(a,1),ring(b,1),ring(b,.72),ring(a,.72),tint,3,.48,1);
        top.push(ring(a,.72));
      }
      quad(top[0],top[1],top[2],top[3],0x928877);
      quad(top[3],top[4],top[5],top[0],0x908679);
      continue;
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
        // An inferred hedge leaves a gap for a pavement or a square, a surveyed one is there in reality.
        if(hedge&&!bush&&[s,(s+t)/2,t].some(u=>{const [x,z]=pt(u);return soilAt(x,z)===0}))continue;
        // The post nearest the drive belongs to this bay, as does the
        // terminal post of the final bay. The mailbox moves with its post.
        if(!leaf&&!bush&&!cabinet&&(!j||!hedge))support(s,!j);
        if(!leaf&&!hedge&&!cabinet&&j===steps-1)support(t,false);
        if(!leaf&&!bush&&!j&&a===wings[0][0]&&mailbox){
          const h=Math.min(.99,height-.09);
          const v=finish.pier?(seed===660320488?-.257:-.187):-.147;
          box(s,v,h-.22,.34,.31,.14,mailbox);
          box(s,v-.008,h+.085,.375,.038,.16,0x383b3c);
          box(s,v-.078,h,.24,.028,.018,0x202323);
          box(s,v-.073,h-.135,.125,.053,.012,0xcac3af);
        }
        if(cabinet){
          box(0,0,-.12,span-.065,.39,.255,0x777871);
          box(0,0,.24,span,height-.24,.29,0xa9aea9);
          box(0,0,height,span+.036,.038,.34,0xb7bbb8);
          box(0,-.152,.295,span-.04,height-.33,.021,0xbec1bc);
          box(t-.08,-.166,height-.142,.046,.058,.019,0x2a2d2d);
        }else if(iron){
          ironwork(iron,span,point,box,quad,tint);
        }else if(leaf){
          const top=height-.035,frame=mesh?tint:0x514b42;
          quad(point(s,.15,0),point(t,.15,0),point(t,top,0),point(s,top,0),tint,style,.62,1);
          for(const u of [s,t])box(u,0,.117,.054,top-.073,.067,frame);
          for(const y of [.117,top])box((s+t)/2,0,y,span,.049,.067,frame);
          for(const y of [.19,top-.12])box(s,0,y,.102,.069,.112,0x42423e);
          box(t,0,top*.71,.14,.035,.114,0x837f76);
        }else if(mesh){
          quad(point(s,.09,0),point(t,.09,0),point(t,height,0),point(s,height,0),tint,6);
          box((s+t)/2,0,height-.037,Math.abs(span),.039,.039,tint);
        }else if(!hedge){
          if(finish.pier)box((s+t)/2,0,-.1,Math.abs(span),.25,.125,post);
          if(yard.arched){
            for(let k=0;k<16;k++){
              const x=s+span*(k+.5)/16,h=height+.12*Math.sin(k*Math.PI/15);
              box(x,0,.14,Math.abs(span)/19,h-.14,.047,tint);
            }
          }else quad(point(s,.07,0),point(t,.07,0),point(t,height,0),point(s,height,0),tint,style,.58,1);
          if(!style)for(const h of [.26,.79])box((s+t)/2,.057,height*h,Math.abs(span),.073,.066,tint);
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
          // A slightly bellied side above a narrower foot. Sample the
          // same profile at a shared post even when the next bay falls.
          const phase=seed%41,width=r||.38;
          const cross=u=>{
            const w=retaining?r-.037:width*(1+.072*Math.sin(2.07*u+phase));
            const h=height+.049*Math.sin(1.71*u+phase)+.027*Math.sin(5.28*u);
            const mid=foot+(h-foot)*.49,shoulder=Math.min(.23,(h-foot)*.28);
            return [point(u,foot-.14,-w*.83),point(u,mid,-w),point(u,h-shoulder,-w*.91),point(u,h,-w*.48),
                    point(u,h,w*.48),point(u,h-shoulder,w*.91),point(u,mid,w),point(u,foot-.14,w*.83)];
          };
          const A=cross(s),B=cross(t);
          const light=[.36,.79,.99,1.18,1.18,.99,.79,.36];
          for(let k=0;k<7;k++)quad(A[k],B[k],B[k+1],A[k+1],tint,2,light[k],light[k+1]);
          function cap(P){
            for(let k=0;k<3;k++)quad(P[k],P[7-k],P[6-k],P[k+1],tint,2,light[k],light[k+1]);
          }
          // A neighbouring bay can fall independently and reveal either end.
          cap(A);cap(B);
          quad(A[7],B[7],B[0],A[0],tint,2,.33,.33);
          for(let n=0;n<8;n++){
            const mid=s+span*(n+rand())/8,a=.17+rand()*.23,side=n%2?1:-1;
            const v=side*width*(.69+.22*rand()),h=height+rand()*.2-.055;
            const bottom=Math.max(foot,h-.38-rand()*.21),angle=rand()*.23-.115;
            quad(point(mid-a,bottom,v-angle),point(mid+a,bottom,v+angle),
                 point(mid+a,h,v+angle+side*.08),point(mid-a,h,v-angle+side*.08),
                 festive?0xc0b8a2:0xf0f6ca,4,.77,1.28);
          }
        }
        const [x,z]=pt(s),[x2,z2]=pt(t);
        panels.push({first,last:xyz.length,kind:hedge?'hedge':'fence',x,z,x2,z2,
          radius:r||(hedge?.35:j?.068:.11),height:height+(bush?.047:!j?.218:hedge?.047:.093)});
      }
    }
    for(const [a,b] of beds){
      if(leaf||bush||rand()<.18)continue;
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
  const ground=roadHeight();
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
        if(baznicas&&inside(X,Z,loadingYard))continue;
        if(!baznicas&&Z<255||closest(X,Z).s?.r!==r||cornerAt(X,Z,.6))continue;
        const key=Math.floor(X/150)*512+Math.floor(Z/150);
        if(!cells.has(key))cells.set(key,{xyz:[],rgb:[],uv:[]});
        const {xyz,rgb,uv}=cells.get(key);
        function vertex(a,h,b,light,tip=0){
          const U=X+a*dx+side*b*dz,V=Z+a*dz-side*b*dx;
          xyz.push(U,ground(U,V)+h,V);
          rgb.push(color.r*light,color.g*light,color.b*light);
          uv.push(.75,tip?.285:.25); // white both, but wind.js moves the tips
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
          color.setHex(rand()<.45?festive?0xb3a88a:0xb7af65:festive?0x9d937b:0x899846);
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
  swayingYards(material);
  for(const yard of [...frontages(town,excluded),...plantRows(town),...streetGardens(town),...surveyedYards()]){
    const {pt,gate,apron,building}=yard;
    if(building)building.gate=[pt(gate,-apron-.45),pt(gate),pt(gate,.96)];
    const key=Math.floor(yard.X/150)*512+Math.floor(yard.Z/150);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(yard);
    for(const [a,b] of yard.wings||[])fences.push([yard.pt(a),yard.pt(b)]);
    for(const leaf of yard.leaves||[]){
      groups.get(key).push(leaf);
      fences.push([leaf.pt(0),leaf.pt(leaf.wings[0][1])]);
    }
  }
  for(const list of groups.values()){
    const m=build(list,material);
    scene.add(m);meshes.push(m);
  }
  const gravel=shoulders(scene,town,material);
  function update(x,z){
    blow();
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
