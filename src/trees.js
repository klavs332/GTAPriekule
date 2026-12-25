import * as THREE from 'three';
import { H } from './height.js';
import { winter, festive, december } from './season.js';
import { pick, calm, light } from './device.js';
import {parkCrown} from './park-tree.js';
// Where the detailed tree, the simpler one and the far picture of it end, in metres. The last lies
// beyond the end of the haze in light.js. Over BLEND metres one dissolves into the next.
const REACH = pick([36,88,258],[52,120,366],[76,165,468]), BLEND = pick(10,14,20);
const STEP = 3, SPARE = STEP+1; // the lists are renewed after STEP metres, so they hold a little more

// Fixed seeds keep the branches in the same places when detail changes.
const TAU = Math.PI * 2;
const widthFactors=[1.01,1.17,.87,1.08,.72,.81,.78,.62];
const POLLARD = 15, variants = POLLARD+1; // Eight standard trees, four yard trees, three park crowns and the trees on Raiņa.
function seeded(state = 918273) {
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function foliageAtlas() {
  const c = document.createElement('canvas');
  c.width = 2560; // five columns: three leaf sprays, spruce and bark, spruce bough and birch strands
  c.height = 1024;
  const g = c.getContext('2d'), random = seeded(),clusters=seeded(35834);
  function colour(shade) {
    const b = Math.floor(Math.max(0, Math.min(255, shade)));
    g.fillStyle = 'rgb(' + b + ',' + b + ',' + b + ')';
  }
  // Leaves differ in hue too: `warm` above zero is yellower, below zero deeper green.
  function leafColour(shade,warm) {
    const b = Math.max(0, Math.min(255, shade));
    g.fillStyle = 'rgb(' + Math.min(255,b*(1+warm)) + ',' + b + ',' + b*(1-Math.abs(warm)*.8) + ')';
  }
  function line(x, y, X, Y, width, tint) {
    g.strokeStyle = tint;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x,y);
    g.lineTo(X,Y);
    g.stroke();
  }
  function blade(x,y,len,angle,light,warm=0) {
    const dx = Math.cos(angle)*len;
    const dy = Math.sin(angle)*len;
    leafColour(light,warm);
    g.beginPath();
    g.moveTo(x-dx,y-dy);
    g.quadraticCurveTo(x-dy*.91,y+dx*.91,x+dx,y+dy);
    g.quadraticCurveTo(x+dy*.82,y-dx*.82,x-dx,y-dy);
    g.fill();
  }
  // An uneven, open spray of twigs. A group casts a broken shadow and
  // catches highlights from above. Its edges are individual pointed leaves.
  for(let tile = 0; tile < 3; tile++) {
    g.save();
    g.translate(tile*512,0);
    const shoots = [];
    const lean = [0,-.17,.23][tile];
    function twig(x,y,a,l,depth) {
      const X = x+Math.sin(a)*l, Y = y-Math.cos(a)*l;
      if (X<35 || X>477 || Y<38 || Y>460) return;
      line(x,y,X,Y,(winter?2.1:1.3)+depth*1.16,winter?'#6f665f':'#93745a');
      if(winter)line(x-1,y-1.4,X-1,Y-1.4,1.3+depth*.35,'#dfe5ea');
      if (depth < 2) {
        shoots.push([X,Y,a,random()]);
        if (depth === 1) shoots.push([(x+X)*.5,(y+Y)*.5,a,random()]);
      }
      if (!depth) return;
      for(let j = -1; j<=1; ++j) {
        const d = j === 0 ? 1 : .53+random()*.43;
        twig(x+(X-x)*d,y+(Y-y)*d,a*.84 + j*(.55+.58*random())+(random()-.5)*.51,
          l*(.60+random()*.27),depth-1);
      }
    }
    for (let i=december?-1:-2; i<=(december?1:2); ++i) twig(256,437,lean+i*.58,82+random()*38,december?3:4);
    for(const [x,y,a,r] of shoots.sort((a,b) => a[3] - b[3])) {
      const light = 42 + (445-y)*.15 + r*94;
      if(festive){ // bare terminal twigs, with hoar frost only in the snow
        if(r<(december?.64:.3))continue;
        for(let j=0;j<3;j++){
          const b=a+random()*2-1,l=14+random()*26,X=x+Math.sin(b)*l,Y=y-Math.cos(b)*l;
          line(x,y,X,Y,2.3,'#857d76');
          if(winter)line(x-.6,y-1,X-.6,Y-1,1.4,'#e6ebef');
        }
        continue;
      }
      if(random()<.12)continue;
      // Leave holes between groups of shoots. Give the leaves at the tip
      // of each branch the same exposure instead of uniform green noise.
      const gap=clusters()<.22,exposure=.46+clusters()*.82,hue=clusters()*.22-.14;
      for(let j=0;j<17;j++) {
        const beta=a+random()*4-2, spread=random()*36;
        const dx = Math.sin(beta)*spread, dy = Math.cos(beta)*spread;
        const len=2.4+random()*4.3,angle=beta-1.6+random()-.5,value=light+dy*1.7+random()*66;
        if(!gap)blade(x+dx,y-dy,len,angle,value*exposure,hue+(value>150?.07:0));
      }
    }
    g.restore();
  }
  // One spruce bough from above, its foot at the bottom. Fingers grow forward
  // from the stem, needles close around them, and the fresh tips are lighter.
  const conifer=seeded(5511);
  function needles(x,y,X,Y,light) {
    const len=Math.hypot(X-x,Y-y),dx=(X-x)/len,dy=(Y-y)/len;
    line(x,y,X,Y,2.6,'#5e4a36');
    for(let d=0;d<len;d+=1.5)for(const side of [-1,1]) {
      const t=d/len,l=(6+conifer()*6)*(1-.35*t),fx=dx*.62-dy*side*.78,fy=dy*.62+dx*side*.78;
      const px=x+dx*d,py=y+dy*d,b=light+t*64+conifer()*58;
      g.lineWidth=1.9;leafColour(b,t>.72?.12:-.06);g.strokeStyle=g.fillStyle;
      g.beginPath();g.moveTo(px,py);g.lineTo(px+fx*l,py+fy*l);g.stroke();
    }
  }
  for(let i=0;i<21;i++)for(const side of [-1,1]) {
    const t=i/21,y=486-t*440,l=(58+165*Math.sin(Math.PI*Math.min(1,.16+t*.86)))*(.72+.4*conifer())*(1-.35*t);
    const a=.95-.25*t+conifer()*.2,X=2304+side*Math.sin(a)*l,Y=Math.max(14,y-Math.cos(a)*l);
    needles(2304,y,X,Y,48+conifer()*46);
    for(let k=1;k<4;k++) {
      const f=k*.24+conifer()*.1,m=l*.30*(1-f*.6),px=2304+(X-2304)*f,py=y+(Y-y)*f;
      for(const turn of [-.55,.6])needles(px,py,px+side*Math.sin(a+turn)*m,Math.max(12,py-Math.cos(a+turn)*m),54+conifer()*58);
    }
  }
  needles(2304,500,2304,20,82);
  // A whole spruce from the side for the distance, put together from boughs that sweep down and out.
  line(1792,505,1792,40,9,'#5a4636');
  for(let j=0;j<31;j++) {
    const t=j/30,y=432-t*392,w=(1-t)**.86*205+13;
    for(const [turn,share] of [[-1,1],[1,1],[-.35,.62],[.4,.62]]) {
      const l=w*share*(.80+conifer()*.34),a=turn*(1.98-.75*t+conifer()*.14);
      g.save();g.translate(1792,y);g.rotate(a);
      g.drawImage(c,2048,0,512,512,-l*.36,-l,l*.72,l);
      g.restore();
    }
  }
  // Birch: thin shoots hang straight down from the ends of the branches.
  for(let i=0;i<34;i++) {
    let x=2100+conifer()*408,y=530+conifer()*90+Math.abs(x-2304)*.16;
    const long=90+conifer()*conifer()*330,drift=(conifer()-.5)*.24,exposure=.62+conifer()*.6,hue=conifer()*.20-.10;
    for(let d=0;d<long&&y<1002;d+=7) {
      const X=x+drift*7+(conifer()-.5)*2.4,Y=y+7;
      line(x,y,X,Y,1.7,winter?'#857d76':'#6b5646');
      if(winter)line(x-.7,y,X-.7,Y,1.2,'#e6ebef');
      else if(!december)for(let k=0;k<3;k++)blade(x+(conifer()-.5)*17,y+conifer()*7,2.6+conifer()*3.6,1.57+(conifer()-.5)*1.7,(88+conifer()*112)*exposure,hue);
      x=X;y=Y;
    }
  }
  for(let i=0; i<2; ++i) {
    const x = 1536+i*256;
    g.fillStyle = i ? '#ddd5c1' : '#9a968c';
    g.fillRect(x,512,256,512);
    for(let j=0;j<1800;++j) {
      colour(i ? (j%7 ? random()*110+145 : random()*60+25) : 60+random()*170);
      g.fillRect(x+random()*232,512+random()*500,i ? random()*23+2 : random()*5, i ? 1+random()*4 : 16+random()*99);
    }
  }
  // Birch scars are wide enough to survive the first mip levels.
  // Leave irregular pale edges between the dark horizontal marks.
  const barkNoise=seeded(245);
  for(let i=0;i<136;i++){
    const x=1794+barkNoise()*219,y=516+barkNoise()*496,w=6+barkNoise()*43;
    for(let k=0;k<5;k++){
      colour(23+barkNoise()*65);
      g.fillRect(x+barkNoise()*w*.4,y+k*1.6,w*(.25+barkNoise()*.45),2+barkNoise()*4);
    }
  }
  // Far trees are baked from the same sprays for a consistent canopy profile.
  for (let k=0;k<3;k++) {
    g.save();
    g.translate(k*512,512);
    line(256,505,256,114,10,'#665c50');
    if(k===2) g.drawImage(c,1536,0,512,512,0,0,512,484);
    else for(let j=0;j<23;j++) {
      const t=j/23, a=j*2.39;
      const x=256+Math.cos(a)*(152-t*97);
      const y=355-t*249+random()*36;
      line(256,412-t*194,x,y,5,'#665a4e');
      g.drawImage(c,j%3*512,0,512,512,x-120,y-114,232,189);
    }
    g.restore();
  }
  const map=new THREE.CanvasTexture(c);
  map.anisotropy=4;
  return map;
}

// Furrowed bark, repeating every .8 by 1.6 metres: height in red, its slopes in green and blue.
function barkRelief() {
  const W=128,S=256,h=new Float32Array(W*S),data=new Uint8Array(W*S*4),random=seeded(60113);
  const layer=(n,m)=>{
    const a=Float32Array.from({length:n*m},random),ease=t=>t*t*(3-2*t);
    return (x,y)=>{
      const u=((x/W*n)%n+n)%n,v=((y/S*m)%m+m)%m,i=Math.floor(u),j=Math.floor(v),s=ease(u-i),t=ease(v-j),I=(i+1)%n,J=(j+1)%m;
      return (a[j*n+i]*(1-s)+a[j*n+I]*s)*(1-t)+(a[J*n+i]*(1-s)+a[J*n+I]*s)*t;
    };
  };
  const bend=layer(5,9),ridge=layer(18,8),fine=layer(40,34),grain=layer(64,128);
  for(let y=0;y<S;y++)for(let x=0;x<W;x++) {
    // Long furrows wander between plates that are broken across here and there.
    const X=x+(bend(x,y)-.5)*26,furrow=Math.min(1,Math.abs(ridge(X,y)-.5)*4.2);
    h[y*W+x]=Math.sqrt(furrow)*.62+fine(X,y)*.24+grain(x,y)*.14;
  }
  const at=(x,y)=>h[(y+S)%S*W+(x+W)%W],byte=v=>Math.max(0,Math.min(255,v));
  for(let y=0;y<S;y++)for(let x=0;x<W;x++) {
    const k=(y*W+x)*4;
    data[k]=byte(at(x,y)*255);
    data[k+1]=byte(127.5+(at(x+1,y)-at(x-1,y))*190);
    data[k+2]=byte(127.5+(at(x,y+1)-at(x,y-1))*190);
    data[k+3]=255;
  }
  const map=new THREE.DataTexture(data,W,S);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
  return map;
}

function treeGeometry(type, lod) {
  const pollard=type===POLLARD;
  if(pollard)type=0;
  const park=type>=12?type-12:-1,low=type>=8&&type<12;
  if(park>=0)type=[3,0,4][park];
  else if(low)type-=8;
  const birch = type === 4 || type === 5, pine = type >= 6;
  const p = [], n = [], colors = [], uv = [], indices = [];
  const bark = new THREE.Color(birch ? 0xd5cfc0 : winter ? 0x6f6154 : pine ? 0x72675b : [0x746e64,0x68625a,0x6e6a62,0x787165][type]);
  const leaf = new THREE.Color(december&&!pine?0x645c57:(winter?[0xb3aca6,0xaaa39c,0xb0a8a0,0xa8a099,0xbcb4ae,0xb8b0aa,0x3f5f4a,0x47634d]:
    [0x5f7f42,0x6e8644,0x5b7541,0x708743,0x819c55,0x73914d,0x465f38,0x52663a])[type]);
  const random = seeded(7340 + type*618);
  const detail = seeded(6767+type);
  function quad(vertices, rect, tint, low, high, angle, foliage) {
    const base = p.length / 3;
    for (let i=0;i<4;i++) {
      const top = i >= 2, right = i === 1 || i === 2;
      const [x,y,z] = vertices[i];
      p.push(x,y,z);
      uv.push(rect[right ? 2 : 0]*.8,rect[top ? 3 : 1]); // rects count four columns, the picture has five
      // Shade bark by height so a new trunk section does not start with
      // another dark band. The roots and the wood inside the canopy are dim.
      let mul = foliage||winter ? (top ? high : low) :
        .42+.55*THREE.MathUtils.smoothstep(y,-.006,.083)-.31*THREE.MathUtils.smoothstep(y,.16,.58);
      // Little light reaches the inside and the underside of a crown.
      if(foliage&&!winter&&lod<2)mul*=.50+.50*THREE.MathUtils.smoothstep(Math.hypot(x,z,(y-.42)*.55)/widthFactors[type],pine?.0:.05,pine?.15:.27);
      if(birch&&!foliage&&!winter)mul*=.22+.78*THREE.MathUtils.smoothstep(y,.012,.16);
      colors.push(tint.r * mul, tint.g * mul, tint.b * mul);
      // The light follows the crown volume rather than each flat leaf card.
      if(foliage){
        // Each spray curves around the end of its branch. Blend that
        // normal with the whole crown so that the two cards meet softly.
        const curl=winter||lod===2?0:.19;
        n.push(x*1.5+(right?1:-1)*curl*Math.cos(angle),
          // Snow lies on every bough of a spruce, not only near its top.
          (winter&&pine?.62+(top?-.25:.25):.15+(y-.45)*.82)+(top?1:-1)*curl, z*1.5-(right?1:-1)*curl*Math.sin(angle));
      }
      else {
        const a = angle + (right ? .63 : -.63);
        n.push(Math.cos(a),.05,Math.sin(a));
      }
    }
    indices.push(base,base+1,base+2,base+2,base+3,base);
  }
  function stick(start, end, r0, r1, sides = 3) {
    if(park>=0){
      // Build cross-sections perpendicular to the branch, including the
      // forks growing nearly horizontally out of the lower trunk.
      const axis=new THREE.Vector3().fromArray(end).sub(new THREE.Vector3().fromArray(start)).normalize();
      const u=new THREE.Vector3(0,0,1);
      if(Math.abs(axis.z)>.94)u.set(1,0,0);
      u.cross(axis).normalize();
      const v=axis.clone().cross(u);
      const normal=a=>u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
      const off=(o,r,d)=>new THREE.Vector3().fromArray(o).addScaledVector(d,r).toArray();
      for(let j=0;j<sides;j++){
        const f=normal(TAU*j/sides),g=normal(TAU*(j+1)/sides);
        const left=birch?.879+.042*detail():.754;
        const base=n.length;
        quad([off(start,r0,f),off(start,r0,g),off(end,r1,g),off(end,r1,f)],
          [left,.018,left+(birch?.072:.091),.475],bark,.55,.88,0,false);
        [f,g,g,f].forEach((q,k)=>q.toArray(n,base+3*k));
      }
      return;
    }
    const point = ([x,y,z], r, a) => [x + Math.cos(a)*r, y, z + Math.sin(a)*r];
    for (let i=0;i<sides;i++) {
      const a=i * TAU / sides,b=(i+1) * TAU / sides;
      const left = (birch ? .88 : .755) + .038*detail();
      quad([point(start,r0,a),point(start,r0,b),point(end,r1,b),point(end,r1,a)],
        [left,.015,left+.078,.488],bark,.52,1.14,(a+b)*.5,false);
    }
  }
  function spray(x,y,z,w,h,angle,tilt,shade,tile,far=false) {
    const u=Math.cos(angle),v=-Math.sin(angle),dx=tilt*h;
    const point=(r,t)=>[x+u*r*w-v*dx*t, y+t*h, z+v*r*w+u*dx*t];
    const rect = [tile/4+.003,far?.006:.504,tile/4+.247,far?.495:.998];
    if(detail()>.5) [rect[0],rect[2]]=[rect[2],rect[0]];
    quad([point(-.5,-.5),point(.5,-.5),point(.5,.5),point(-.5,.5)],
      rect,leaf,.35*shade,1.46*shade,angle,true);
  }
  const w = widthFactors[type];
  const girth = birch ? .012 : pine ? .013 : .017;
  if (lod===2) {
    for(let j=0;j<3;j++)spray(0,.485,0,.79*w,1.1,j*TAU/6,0,1.2,pine?2:birch?1:0,true);
  } else if (park>=0) {
    parkCrown(park,lod,random,stick,spray);
  } else if(pollard){
    // The trees at the Raiņa iela kerb have an exposed stem and many
    // upright shoots growing from the same knuckle above head height.
    const fork=[.037,.42,-.014];
    stick([0,-.045,0],[.008,.13,.01],.041,.029,7);
    stick([.008,.13,.01],fork,.029,.022,7);
    for(let i=0;i<(lod?9:19);i++){
      const a=i*2.4,r=.04+random()*.19,y=.98-r*.9-random()*.095;
      const elbow=[fork[0]+Math.sin(a)*r*.44,.54+random()*.09,Math.cos(a)*r*.52];
      const tip=[fork[0]+Math.sin(a)*r,y,Math.cos(a)*r];
      stick(fork,elbow,.012,.006);
      stick(elbow,tip,.006,.001);
      if(festive&&!lod){
        for(let j=0;j<4;j++){
          const q=.23+.15*j,u=elbow.map((v,k)=>v*(1-q)+q*tip[k]);
          const b=a+2.4*j,l=.035+random()*.048;
          const t=[u[0]+Math.cos(b)*l,u[1]+.09+random()*.117,u[2]+Math.sin(b)*l];
          stick(u,t,.0031,.00085);
          stick(t,[t[0]+l*.45,t[1]+.035,t[2]-l*.24],.00095,.0004);
        }
      }else for(let j=0;j<(lod?1:3);j++)spray(tip[0],y-.026,tip[2],.247,.331,a+1.05*j,.25,1.08,(i+j)%3);
    }
  } else if (pine) {
    stick([0,-.04,0],[0,.96,0],girth,.002,lod ? 3 : 7);
    // Whorls of boughs down to the grass: a flat one, and one hanging below it on edge.
    const whorls=lod?7:17,round=lod?4:6;
    for(let i=0;i<whorls;i++) {
      const f=i/(whorls-1),y=.10+.84*f**.92;
      for(let k=0;k<round;k++) {
        const a=k*TAU/round+i*1.31+random()*.5,reach=w*(.44*(1-f)**.86+.026)*(.82+.32*random());
        const u=Math.cos(a),v=Math.sin(a),half=reach*(lod?.52:.40),drop=reach*(.52-.95*f)*(.8+.4*random());
        const shade=.74+.34*f+random()*.26,rect=[1.004,.505,1.246,.995];
        const foot=y+.012,tip=y-drop,sag=half*.30;
        // Narrow trees keep tall boughs, or the stem shows through between them.
        const deep=Math.max(half,.052-.018*f);
        quad([[-v*-half,foot-sag,u*-half],[-v*half,foot-sag,u*half],
          [u*reach-v*half,tip-sag,v*reach+u*half],[u*reach-v*-half,tip-sag,v*reach+u*-half]],rect,leaf,.55*shade,1.5*shade,a,true);
        quad([[0,foot-deep*1.1,0],[0,foot+deep*.6,0],[u*reach,tip+deep*.45,v*reach],[u*reach,tip-deep*1.1,v*reach]],
          rect,leaf,.45*shade,1.25*shade,a,true);
      }
    }
    if(lod)for(let j=0;j<2;j++)spray(0,.52,0,.72*w,1.0,j*1.57,0,.9,3);
  } else {
    const bend = (random()-.5)*.13;
    const lean = (random()-.5)*.16;
    const trunk = y=>[y*bend+Math.sin(y*9)*.009,y,lean*y];
    const base = (low?.034:.17) + random()*(low?.053:.115);
    const crownBase = base + .12;
    const levels = lod ? [-.04,.81] : [-.04,.062,base,.46,.74,.91];
    for(let i=1;i<levels.length;i++) {
      const r = y=>girth*(1.09-y+(y<0?.45:0));
      stick(trunk(levels[i-1]),trunk(levels[i]),r(levels[i-1]),r(levels[i]),lod?3:6);
    }
    for(let i=0;i<12;i++) {
      const f=i/11;
      const a=i*2.4+random()*.82;
      const y=crownBase+f*(.67-crownBase)+random()*.077;
      const len=w*(.12+random()*.123)*(1-.59*f)*(winter?1:1.13);
      const start=trunk(base+f*.34);
      const bend=[start[0]+Math.cos(a+.13)*len*.43,(start[1]+y)*.5,start[2]+Math.sin(a+.13)*len*.43];
      const x=start[0]+Math.cos(a)*len, z=start[2]+Math.sin(a)*len;
      const end=[x,y,z];
      const shade=(.64+f*.52+random()*.22)*(winter?1:.73+.47*Math.sin(i*12.98+type*3.1)**2);
      const width=(.28+random()*.14)*w, height=(birch?.36:.29)+random()*.116;
      if(lod===0) {
        stick(start,bend,girth*.57,girth*.32);
        stick(bend,end,girth*.33,.0023);
        // Diverging terminal branches break the outline in all three axes.
        for(let j=0;j<(december?1:3);j++) {
          const b=a+(j-1)*1.95;
          const tilt=.17+detail()*.41;
          const X=x+Math.sin(b)*width*.18, Z=z+Math.cos(b)*width*.18;
          const Y=y+height*(.13+detail()*.22);
          const size=(winter?.68:.55)+detail()*.29;
          spray(X,Y,Z,width*size,height*size,b,tilt,shade,j);
          if(birch)spray(X,Y-height*.16,Z,width*size,height*size,b+1.57,.06,shade*1.05,4,true);
          else spray(X,Y,Z,width*size,height*size,b+1.57,detail()*.77-.38,shade*1.02,(j+1)%3);
        }
      } else {
        if(!winter&&i%2===0)stick(start,end,girth*.48,.0025);
        for(let k=0;k<2;k++)spray(x,y+height*.24,z,width*(winter?1.28:1.12),height*(winter?1.15:1.06),a+k*1.57,.14,shade,(i+k)%3);
      }
    }
    for (let j=0;j<4;j++)spray(.68*bend,.795,.68*lean,.38*w,.445,j*.785,detail()*.4-.2,1.24,j%3);
  }
  const g = new THREE.BufferGeometry();
  for (const [name, data, size] of [['position',p,3],['normal',n,3],['color',colors,3],['uv',uv,2]]) {
    g.setAttribute(name,new THREE.Float32BufferAttribute(data,size));
  }
  g.setIndex(indices);
  g.normalizeNormals();
  return g;
}

export function vegetation(scene, trees, trunks) {
  const random = seeded();
  const mat = new THREE.MeshLambertMaterial({
    map: foliageAtlas(), side: THREE.DoubleSide, vertexColors: true, alphaTest: .36
  });
  // Treat both sides of each leafy spray as outward-facing foliage.
  if(winter)mat.defines={NO_SNOW:1};
  const time={value:0},eye={value:new THREE.Vector2()},relief=light?null:{value:barkRelief()};
  // Furrows up close, lichen and moss near the ground. Phones get only the colours.
  const barkShade=`
      ${relief?'vec3 along=trunk.xyz*vec3(1.25,.625,1.25),alongX=dFdx(along),alongY=dFdy(along);':''}
      if(trunk.w>0.){
        float furrow=.62;
        ${relief?`float close=trunk.w*(1.-smoothstep(16.,38.,vViewPosition.z));
        if(close>0.){
          vec3 out_=abs((vec4(normal,0.)*viewMatrix).xyz);
          float side=smoothstep(.35,.65,out_.x/(out_.x+out_.z+.001));
          vec3 a=textureGrad(relief,along.xy,alongX.xy,alongY.xy).rgb,b=textureGrad(relief,along.zy,alongX.zy,alongY.zy).rgb;
          vec2 da=a.gb*2.-1.,db=b.gb*2.-1.;
          furrow=mix(.62,mix(a.r,b.r,side),close);
          normal=normalize(normal-close*1.1*(viewMatrix[0].xyz*da.x*(1.-side)+viewMatrix[2].xyz*db.x*side+viewMatrix[1].xyz*mix(da.y,db.y,side)*.6));
        }`:''}
        diffuseColor.rgb*=.30+.93*furrow;
        ${winter?'':`float patches=.5+.25*sin(trunk.y*5.1+trunk.x*9.)+.25*sin(trunk.y*2.3-trunk.z*13.);
        // Moss keeps to the shaded side and to the furrows.
        float moss=(1.-smoothstep(.15,.6+2.4*patches,trunk.y))*(.45+.4*patches)*trunk.w;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.125,.045)*(.5+.8*furrow),moss*.55);`}
      }`;
  mat.onBeforeCompile = shader => {
    // Gusts travel over the town from the south-west. The crown leans with them, more
    // towards the top, its boughs rock and the leaves tremble. All of it follows from the
    // place in the tree, so every level of detail moves alike. The roots stay put.
    shader.uniforms.time=time;shader.uniforms.eye=eye;
    if(relief)shader.uniforms.relief=relief;
    shader.vertexShader='uniform float time;uniform vec2 eye;attribute vec4 span;varying vec4 trunk;varying vec2 shown;\n'+shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
      trunk=vec4(0.);shown=vec2(1.,0.);
      #ifdef USE_INSTANCING
      float away=distance(instanceMatrix[3].xz,eye);
      shown=vec2(smoothstep(span.x,span.y,away),smoothstep(span.z,span.w,away));
      #endif
      #ifdef USE_INSTANCING
      if(uv.x>.6&&uv.x<.8&&uv.y<.5){
        // The leaves' tint would paint the bark red or green. Each stem has a grey or a brown of its own.
        float own=fract(sin(dot(instanceMatrix[3].xz,vec2(12.99,78.23)))*4375.85),brown=fract(own*17.3);
        vColor.rgb=color*mix(vec3(.96,1.,1.03),vec3(1.10,.99,.86),brown)*(.78+.44*own);
        trunk=vec4(mat3(instanceMatrix)*position,uv.x>.7?.35:1.);
      }
      #endif`).replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec2 from=instanceMatrix[3].xz;
      float phase=dot(from,vec2(.13,.09)),own=fract(phase*3.7)*6.283,tall=length(instanceMatrix[1].xyz);
      float gust=.55+.45*sin(time*.37-dot(from,vec2(.031,.022)));
      // Metres in the world, turned back into the frame of the tree.
      vec2 lean=(vec2(.80,.60)*(.35+sin(time*.95+phase)+.4*sin(time*2.1+own))+vec2(-.60,.80)*.45*sin(time*.71+own))*gust*tall*.0036*position.y*position.y;
      if(trunk.w==0.){
        float bough=dot(position,vec3(9.,6.,-8.))+own;
        lean+=vec2(.012,.009)*gust*sin(time*2.6+bough);
        transformed.xyz+=(.0008+.0010*gust)*sin(time*vec3(3.1,4.3,3.7)+own+position.yzx*41.+position.zxy*29.);
      }
      transformed.x+=dot(lean,instanceMatrix[0].xz)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);
      transformed.z+=dot(lean,instanceMatrix[2].xz)/dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz);
      if(shown.x<=0.||shown.y>=1.)transformed=vec3(0.); // nothing left of it
      #endif`);
    shader.fragmentShader='varying vec4 trunk;varying vec2 shown;\n'+(relief?'uniform sampler2D relief;\n':'')+shader.fragmentShader;
    // Unmultiply the dark mipmap fringes of the transparent leaf cards.
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',`
      // The next level of detail fills in first and only then the previous one dissolves, so the sky never shows through.
      float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(grain>=shown.x||grain<shown.y)discard;
      vec4 leaves=texture2D(map,vMapUv,${winter?'-.35':'-.84'});
      float illumination=clamp(1.0+1.9*(leaves.g/max(.15,leaves.a)-.65),.24,1.53);
      diffuseColor.rgb*=illumination*clamp(leaves.rgb/max(leaves.g,.02),.55,1.45);
      diffuseColor.a*=leaves.a;
    `).replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;'+barkShade+(winter?`
      // Rime on the twigs, thicker on the upper boughs.
      float rime=smoothstep(-.35,.95,dot(normalize(normal),viewMatrix[1].xyz));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.76,.83),rime*clamp(.30+leaves.g*.62,.0,.80));`:''));
    if(!festive)shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      #if NUM_DIR_LIGHTS > 0
      // Bark occupies the bottom of the fourth column of the atlas. Leaves in
      // shade catch cool skylight, while the lit side shows warmer tips.
      float foliage=(vMapUv.x<.6||vMapUv.x>.8||vMapUv.y>.5)?nightState[0].w:0.;
      reflectedLight.indirectDiffuse*=1.+vec3(-.20,-.12,-.06)*foliage;
      reflectedLight.directDiffuse*=1.+vec3(.12,.01,-.09)*foliage;
      float through=max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction));
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.44)*(.02+.39*through*through*through)*leaves.g*foliage;
      #endif`);
  };
  const cells = new Map(), cellSize = 100;
  const counts = Array(variants).fill(0);
  const key = (i,j) => i * 1000 + j;
  const matrix = new THREE.Matrix4(), scale = new THREE.Vector3();
  const dirty=new Set(),fall=new THREE.Matrix4(),axis=new THREE.Vector3();
  function pose(angle,dx,dz,shift,lift){
    const tree=this.tree;
    if(angle===0)tree.matrix.copy(tree.home);
    else{
      tree.home??=tree.matrix.clone();
      fall.makeRotationAxis(axis.set(dz,0,-dx),angle);
      tree.matrix.multiplyMatrices(fall,tree.home);
      tree.matrix.setPosition(tree.x+dx*shift,tree.home.elements[13]+lift,tree.z+dz*shift);
    }
    dirty.add(tree);
  }
  let order=0;
  for (const [index,treePoint] of trees.entries()) {
    const [x,z,height]=treePoint, measured=treePoint.crown;
    // Skip the eight random draws of each discarded LiDAR return.
    while(order<(treePoint.order??index)){for(let j=0;j<8;j++)random();order++}
    order++;
    const id = key(Math.floor(x/cellSize),Math.floor(z/cellSize));
    if (!cells.has(id)) cells.set(id,[]);
    const sample = random();
    const avenue=x> -120&&x<122&&Math.abs(z+831-x*.17)<13;
    const birchRow=avenue&&sample>.37;
    const park=(x+55)**2+(z+510)**2<69**2||(x-1209)**2+(z+393)**2<54**2;
    const columnar=x>439&&x<450&&z>-786&&z<-764;
    let type = columnar?7:birchRow?4+Math.floor(sample*2):park?Math.floor(sample*4):Math.min(7,Math.floor(sample*7.37));
    if(measured&&!columnar&&!birchRow){
      const [diameter,bottom]=measured;
      type=diameter<.39*height&&sample<.44?6+Math.floor(sample*4):
        diameter<.62*height&&sample>.66?4+Math.floor((sample-.66)*5.8):
        (bottom<height*.19?8:0)+Math.floor(sample*4);
    }
    // Both sides of Galvenā are lined with deciduous trees. The open
    // lawns by the ponds have a mix of birches and lower spreading crowns.
    if(avenue)type=birchRow?14:sample>.13?13:12;
    if(z> -690&&z< -450&&x> -208&&x< -172)type=sample>.78&&x!==-185.2?14:12;
    if(x> -201&&x< -190&&z> -840&&z< -807)type=sample>.32?12:14;
    const grove=(x+307)**2+(z-77)**2<63**2;
    if(grove&&height>10){
      // Narrow, high branches around the brick tower. Broader, lower
      // spreading crowns opposite the school, interspersed with birch.
      type=z<51?13:z>111&&z<119?14:sample<.85?12:14;
    }
    if(treePoint.pollard)type=POLLARD;
    if(treePoint.spruce)type=6;
    counts[type]++;
    const fallback=(.77 + .38*random()) * height*(columnar?.49:avenue||treePoint.pollard?.82:1);
    const proportion=type===POLLARD?.46:type>=12?[.89,.59,.63][type-12]:.75*widthFactors[type%8];
    const width=measured?THREE.MathUtils.clamp(measured[0]/proportion,height*.44,height*1.6):fallback;
    matrix.makeRotationY(random()*TAU).scale(scale.set(width,height,width*(.82+.31*random())));
    matrix.setPosition(x,H(x,z)-.06,z);
    const gold = random() < .016 && type%8 < 6;
    const hue=random(),value=random(),silver=random(),tint=new THREE.Color();
    if(festive)tint.setScalar(.80+.2*hue);
    else {
      // Vary brightness independently of the shift from sage to olive.
      // Keep the same three random draws for every tree and every season.
      // Spruces stay cooler than the leafy trees, but nothing turns blue.
      const warmth=gold?.63:type===6||type===7?hue*.22-.08:hue*.36-.09;
      tint.setRGB(1+warmth,1,.80+.12*silver-.42*warmth).multiplyScalar(.70+.36*value);
      // Older leafy trees in the manor park cast a darker, cooler canopy.
      const shade=1-THREE.MathUtils.smoothstep(Math.hypot(x+365,z-81),63,123);
      tint.r*=1-.34*shade;tint.g*=1-.31*shade;tint.b*=1-.15*shade;
      if(type>=12)tint.multiplyScalar(.90);
    }
    const tree={x,z,type,matrix:matrix.clone(),tint};
    cells.get(id).push(tree);
    if(trunks){trunks[index].tree=tree;trunks[index].pose=pose}
  }
  const batches = [];
  // The broad park crowns keep their full detail a little longer. The last level is gone at its reach.
  const limits=type=>[type>=12?pick(53,70,92):REACH[0],REACH[1],REACH[2]-BLEND/2-SPARE];
  for (let lod = 0; lod < 3; lod++) for (let type = 0; type < variants; type++) {
    const geometry=treeGeometry(type,lod),ends=limits(type),span=new Float32Array(geometry.attributes.position.count*4);
    const from=lod?ends[lod-1]:-2*BLEND,to=ends[lod];
    for(let i=0;i<span.length;i+=4)span.set([from-BLEND/2,from,to,to+BLEND/2],i);
    geometry.setAttribute('span',new THREE.BufferAttribute(span,4));
    const mesh = new THREE.InstancedMesh(geometry,mat,counts[type]);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(counts[type]*3),3);
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    // Player-centred streaming handles culling. The sphere always passes the test,
    // which still sorts the trees into the right shadow map.
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(),1e5);
    mesh.castShadow = lod === 0;
    mesh.receiveShadow = lod === 0;
    mesh.count = 0;
    scene.add(mesh);
    batches.push(mesh);
  }
  let px = Infinity, pz = Infinity,generation=0;
  return (x,z) => {
    if (!calm) time.value = performance.now()/1000%6283;
    eye.value.set(x,z);
    if ((px-x)**2 + (pz-z)**2 < STEP**2) {
      for(const tree of dirty)if(tree.generation===generation){
        for(let k=0;k<tree.drawn.length;k+=2){
          const mesh=tree.drawn[k],index=tree.drawn[k+1];
          mesh.setMatrixAt(index,tree.matrix);
          mesh.instanceMatrix.addUpdateRange(index*16,16);
          mesh.instanceMatrix.needsUpdate=true;
        }
      }
      dirty.clear();return;
    }
    generation++;dirty.clear();
    px = x; pz = z;
    for (const mesh of batches) mesh.count = 0;
    const i = Math.floor(x/cellSize), j = Math.floor(z/cellSize);
    for (let a = i-5; a <= i+5; ++a) for (let b = j-5; b <= j+5; ++b) {
      const cell = cells.get(key(a,b));
      if (!cell) continue;
      for (const tree of cell) {
        const d = (tree.x-x)**2 + (tree.z-z)**2;
        if (d > REACH[2]**2) continue;
        const away=Math.sqrt(d),ends=tree.ends??=limits(tree.type),room=BLEND/2+SPARE;
        tree.generation=generation;(tree.drawn??=[]).length=0;
        for(let lod=0;lod<3;lod++) {
          if(lod&&away<ends[lod-1]-room||away>ends[lod]+room)continue;
          const mesh=batches[tree.type+variants*lod];
          tree.drawn.push(mesh,mesh.count); // in pairs
          mesh.setMatrixAt(mesh.count,tree.matrix);
          mesh.setColorAt(mesh.count++,tree.tint);
        }
      }
    }
    for (const mesh of batches) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      for (const attr of [mesh.instanceMatrix,mesh.instanceColor]) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0,mesh.count*attr.itemSize);
        attr.needsUpdate = true;
      }
    }
  };
}

