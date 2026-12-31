import * as T from 'three';
import {handOver} from './memory.js';
import {closest} from './town.js';
import {roadHeight} from './height.js';
import {roadMeshes,roadQuad,roadPiece,Patch} from './road-quad.js';
import {crossings} from './road-markings.js';
import {byPond} from './road-wear.js';
import {island} from './roundabout.js';
import {lotAt} from './places.js';
import {cornerAt} from './corners.js';
import {streetStyle} from './neighbourhoods.js';
import {pick,ultra} from './device.js';
import {relief,slopes} from './road-relief.js';
import {yardAt} from './liepajas-map.js';
import {once} from './once.js';

// Sewer covers also lie on the paved streets without kerbs and drains.
function sewered(road){
  const style=streetStyle(road.name);
  return road.w>=5&&style&&!style.dirt&&!style.paving&&!style.sections&&style.gravelNorth===undefined&&style.gravelSouth===undefined;
}

// Illustrative ironwork only on built-up streets, drains only along kerbs. Keep the
// centre line clear and stop before crossings, bridge decks and side streets.
export function drainSites(town){
  const sites=[],lived=town.buildings.filter(h=>h.address||h.name||h.shop);
  const peopled=(x,z)=>{for(let i=0;i<lived.length;i++){const u=x-lived[i].x,v=z-lived[i].z;if(u*u+v*v<53*53)return true}return false};
  for(const road of town.roads){
    if(road.dirt||road.bridge||road.one||road.circle||!road.name.endsWith(' iela'))continue;
    const drained=road.real>=6||road.name==='Galvenā iela';
    if(!drained&&!sewered(road))continue;
    let seed=Math.imul(road.i,2599);
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    let at=14+rand()*22,side=rand()<.5?1:-1,n=Math.floor(rand()*3);
    for(let i=1;i<road.p.length;i++){
      const [a,b]=road.p[i-1],[u,v]=road.p[i],len=Math.hypot(u-a,v-b);
      if(!len)continue;
      const dx=(u-a)/len,dz=(v-b)/len;
      for(;at<len;at+=29+17*rand(),n++,side=-side){
        const grate=n%3!==0;
        if(grate&&!drained)continue;
        const offset=side*(grate?road.w/2-.315:-Math.max(.95,road.w*(.14+.16*rand())));
        if(at<1||len-at<1)continue;
        const X=a+at*dx,Z=b+at*dz,x=X-dz*offset,z=Z+dx*offset;
        if(byPond(road,z)||grate&&road.name==='Galvenā iela'&&x>=-125&&x<=55&&z>Z)continue;
        if((x-island.x)**2+(z-island.z)**2<45**2||lotAt(x,z,1))continue;
        if(crossings.some(([u,v])=>(x-u)**2+(z-v)**2<6**2))continue;
        const q=closest(X,Z,false,r=>r!==road);
        if(q.s&&q.d<q.s.r.w/2+4||cornerAt(x,z,.5))continue;
        if(!peopled(x,z))continue;
        sites.push({x,z,dx,dz,road,grate});
        // The shut-off valve of the water main sits a few steps from the sewer.
        if(!grate&&rand()<.7){
          const along=(rand()<.5?-1:1)*(1.7+rand()*2),off=offset+Math.sign(offset)*(rand()*.35-.2);
          const u=X+along*dx-dz*off,v=Z+along*dz+dx*off,p=closest(u,v);
          if(p.s?.r===road&&p.d>.9&&p.d<road.w/2-.3)sites.push({x:u,z:v,dx,dz,road,grate:false,valve:true});
        }
      }
      at-=len;
    }
  }
  return sites;
}

// Where each drawing lies on the sheet, in pixels: left, top, width, height.
const SHEET=[1024,1024],FINE=ultra?2:1,ART={
  grate:[0,0,256,256],ribbed:[256,0,256,256],chequered:[512,0,256,256],valve:[768,0,128,128],stain:[768,128,128,128],tar:[928,8,64,240],
  scales:[512,256,256,256],crazing:[768,256,256,256],fan:[512,512,256,256],grit:[768,512,256,128],leaves:[768,640,256,128],
  hollow:[0,768,256,256],hollows:[256,768,256,256],ridge:[512,768,512,128],strewn:[512,896,512,128]
};
// The colour that shows through where a drawing thins out. Without it the
// transparent pixels are black and darken the sand at a distance.
const DUST=[146,135,117],TAR=[38,35,33];

// Everything flat that lies on the asphalt, drawn on one sheet: ironwork,
// cracks, tarred joints and what the wind and the rain leave at the edges.
export const detailsAtlas=once(()=>{
  const c=document.createElement('canvas');
  [c.width,c.height]=SHEET.map(n=>n*FINE);
  const g=c.getContext('2d',{willReadFrequently:true});
  g.scale(FINE,FINE);
  let seed=3819;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const disk=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
  const line=(col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.stroke()};
  const within=(name,draw)=>{const [x,y,w,h]=ART[name];g.save();g.beginPath();g.rect(x+1,y+1,w-2,h-2);g.clip();g.translate(x,y);draw(w,h);g.restore()};
  // Irregular blot, for the filling round a frame.
  function blot(x,y,r,rough,col){
    g.beginPath();
    for(let i=0;i<90;i++){
      const a=i*Math.PI/45,d=r+rough*(rand()+Math.sin(a*3+r)*.6+Math.cos(a*5)*.5);
      g.lineTo(x+d*Math.cos(a),y+d*Math.sin(a));
    }
    g.closePath();g.fillStyle=col;g.fill();
  }
  const soft=(x,y,r,col,a)=>{const s=g.createRadialGradient(x,y,0,x,y,r);s.addColorStop(0,`rgba(${col},${a})`);s.addColorStop(1,`rgba(${col},0)`);g.fillStyle=s;g.fillRect(x-r,y-r,2*r,2*r)};
  g.lineJoin=g.lineCap='round';

  within('grate',()=>{
    // Silt collects round the sunken frame, thickest on the side of the kerb.
    for(let i=0;i<26;i++)soft(20+rand()*216,rand()<.6?238:20+rand()*200,16+rand()*22,DUST,.16);
    rect(13,17,230,222,'#392c2388');rect(21,24,214,208,'#1d1b19');
    rect(26,28,204,198,'#7d736a');rect(29,31,198,193,'#4f4843');rect(36,39,184,178,'#0d0d0d');
    for(let i=0;i<10;i++){
      const x=41+17*i;
      rect(x,42,10,172,'#2f2b29');rect(x,45,8,169,'#6f675e');rect(x,45,2,169,'#978f86');
    }
    rect(36,121,184,14,'#3a3530');rect(36,121,184,10,'#6d655c');
    // The frame throws a shadow inside, and last year's leaves clog a corner.
    rect(36,39,184,9,'#0007');rect(36,39,9,178,'#0006');
    for(let i=0;i<150;i++)rect(40+rand()**2*150,205-rand()**2*90,2+rand()*5,2+rand()*3,rand()<.5?'#6b553ad0':'#4b4032d0');
  });
  function cover(top){
    // Hand-laid asphalt round the frame, a crack where it meets the old one,
    // the cast rim, a black gap and the lid a little lower than all of it.
    blot(128,128,108,9,'#2e2c2bb0');blot(128,128,99,6,'#3b3835c4');
    g.beginPath();g.arc(128,128,113,.4,2.9);line('#1b191899',2.4);g.beginPath();g.arc(128,128,115,3.5,5.6);line('#1b191877',2);
    for(let i=0;i<34;i++){const a=rand()*6.29;soft(128+88*Math.cos(a),128+88*Math.sin(a),9+rand()*11,DUST,.3)}
    disk(128,128,86,'#1f1c1a');disk(128,128,84,'#76726c');disk(128,128,78,'#504c48');disk(128,128,74,'#0f0e0d');
    disk(128,129,71,'#85807a');disk(128,129,69,'#494643');
    top();
    // Shadow of the rim on the lid, and rust.
    g.beginPath();g.arc(128,128,71,Math.PI*.95,Math.PI*1.75);line('#0009',5);
    g.beginPath();g.arc(128,128,82,Math.PI*.05,Math.PI*.8);line('#b0a59566',2);
    for(let i=0;i<9;i++){const a=rand()*6.29,r=rand()*60;soft(128+r*Math.cos(a),128+r*Math.sin(a),14+rand()*18,i%2?[104,78,56]:DUST,.16)}
  }
  within('ribbed',()=>cover(()=>{
    for(let j=1;j<=3;j++)for(let i=0;i<j*5;i++){
      const a=(i+j*.25)*Math.PI*2/(j*5);
      for(const k of [0,1]){g.beginPath();g.arc(128,130-k*2,j*18+6,a,a+4.9/(j*5));line(k?'#7b7873':'#2e2a28',k?6:9)}
    }
    disk(128,129,12,'#7a7269');
    for(const x of [75,167]){rect(x,122,14,14,'#8f8070');rect(x+1,122,12,12,'#12100f')}
  }));
  within('chequered',()=>cover(()=>{
    // Raised studs, and the K of kanalizācija on the plate in the middle.
    g.save();g.beginPath();g.arc(128,129,66,0,7);g.clip();
    for(let y=60;y<200;y+=13)for(let x=60+(y%2)*6;x<200;x+=13){rect(x,y+2,9,8,'#2b2826');rect(x,y,9,8,'#756e65');rect(x,y,9,2,'#978f84')}
    g.restore();
    rect(100,101,56,56,'#2d2a27');rect(102,102,52,52,'#5d564f');
    for(const [o,col] of [[2,'#262321'],[0,'#9a9287']]){
      g.beginPath();g.moveTo(117,112+o);g.lineTo(117,144+o);g.moveTo(140,112+o);g.lineTo(118,129+o);g.lineTo(141,144+o);line(col,6);
    }
    for(const y of [74,184])rect(121,y-6,14,12,'#11100f');
  }));
  within('valve',()=>{
    blot(64,64,46,8,'#2f2d2cb8');
    for(let i=0;i<14;i++){const a=rand()*6.29;soft(64+38*Math.cos(a),64+38*Math.sin(a),8+rand()*8,DUST,.3)}
    disk(64,64,37,'#1a1817');disk(64,64,35,'#786e63');disk(64,64,30,'#100f0e');disk(64,65,28,'#5b544d');
    g.beginPath();g.arc(64,64,28,Math.PI,Math.PI*1.75);line('#0009',3);
    for(const [o,col] of [[2,'#2a2624'],[0,'#988f84']]){g.beginPath();g.moveTo(54,53+o);g.lineTo(54,70+o);g.quadraticCurveTo(64,82+o,74,70+o);g.lineTo(74,53+o);line(col,4)}
  });
  // Worn iron: fine scratches and dirt over the ironwork alone.
  g.globalCompositeOperation='source-atop';
  for(let i=0;i<7000;i++)rect(896*rand(),256*rand(),1+rand()*3,1+rand()*2,rand()<.5?'#120f0a40':'#ffedde26');
  g.globalCompositeOperation='source-over';
  within('stain',()=>{for(let i=0;i<15;i++){const a=rand()*6.29,r=rand()**1.6*38;soft(64+r*Math.cos(a),64+r*Math.sin(a),6+rand()*18,[22,20,19],.2+rand()*.16)}});

  // Eight cracks, two of them sealed. All begin and end in the middle of
  // their strip, so that they join up into one long crack. A crack is a
  // chain of short breaks round the stones, wide where chips have come out.
  for(let i=0;i<8;i++){
    const u=i*64+32,sealed=i===1||i===6,main=[],twigs=[];
    let x=0,drift=0;
    for(let y=256;y<=768;y+=3+rand()*7){
      drift=.6*drift+(rand()-.5)*(sealed?2.4:4.6);x+=drift-.045*x+(rand()-.5)*(sealed?3:6);
      const free=Math.min(1,(y-256)/46,(768-y)/46);
      x=Math.max(-20,Math.min(20,x));
      main.push([u+x*free,y]);
      if(!sealed&&y>290&&y<730&&rand()<.13)twigs.push([u+x*free,y,rand()<.5?-1:1]);
    }
    main.push([u,768]);
    const trace=p=>{g.beginPath();for(const [a,b] of p)g.lineTo(a,b)};
    // A paler, crumbled rim catches the light beside the dark opening.
    if(!sealed){trace(main.map(([a,b])=>[a+1.7,b+.8]));line('#d2c9b83c',2.4)}
    trace(main);line('#2b272438',sealed?9:7);
    if(sealed){
      trace(main);line('#2a2929a0',4.6);
      for(let j=1;j<main.length;j++)if(rand()<.5){trace([main[j-1],main[j]]);line('#29282890',3+rand()*5)}
      trace(main.map(([a,b])=>[a-1.3,b]));line('#7a777455',1);
      continue;
    }
    for(let j=1;j<main.length;j++){trace([main[j-1],main[j]]);line('#191614'+(rand()<.8?'c0':'70'),1.3+rand()**2*3.4)}
    for(const [a,b,sign] of twigs){
      let p=a,q=b,bold=1.5;
      const angle=(rand()-.5)*1.7;
      for(let j=0,n=3+rand()*6;j<n;j++){
        const nx=p+sign*(2+rand()*4),ny=q+angle*4+(rand()-.5)*7;
        if(Math.abs(nx-u)>29)break;
        trace([[p,q],[nx,ny]]);line('#1d1916b8',bold);p=nx;q=ny;bold*=.86;
      }
    }
    // Lost chips.
    for(let j=0;j<16;j++){const [a,b]=main[Math.floor(rand()*main.length)];blot(a+(rand()-.5)*4,b,.8+rand()*1.6,.7,'#1b181699')}
  }

  // Asphalt broken into scales. The cells are smallest at the bottom of the
  // drawing, which is the edge of the road, and some of them have gone.
  function network(coarse){
    const n=coarse?12:17,cell=256/n,node=[];
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)node.push([(i+(j%2?.5:0)+(rand()-.5)*.72)*cell,(j+(rand()-.5)*.72)*cell]);
    const wander=rand()*6,strength=(x,y)=>{
      const top=60+38*Math.sin(x*.021+wander)+18*Math.sin(x*.067);
      return Math.max(0,Math.min(1,(y-top)/90))*Math.min(1,x/46,(256-x)/46);
    };
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const [x,y]=node[j*(n+1)+i];
      const ends=[i<n&&node[j*(n+1)+i+1],j<n&&node[(j+1)*(n+1)+i],j<n&&(j%2?i<n&&node[(j+1)*(n+1)+i+1]:i&&node[(j+1)*(n+1)+i-1])];
      ends.forEach((end,k)=>{
        if(!end||k===2&&rand()<(coarse?.8:.45)||rand()<.1)return;
        const s=strength((x+end[0])/2,(y+end[1])/2);
        if(s<.08||rand()>s*1.5)return;
        const bend=[(x+end[0])/2+(rand()-.5)*cell*.45,(y+end[1])/2+(rand()-.5)*cell*.45];
        g.beginPath();g.moveTo(x+1.2,y+1);g.lineTo(bend[0]+1.2,bend[1]+1);g.lineTo(end[0]+1.2,end[1]+1);line(`rgba(200,190,172,${.17*s})`,1.6);
        g.beginPath();g.moveTo(x,y);g.lineTo(...bend);g.lineTo(...end);line(`rgba(25,22,20,${.3+.52*s})`,.8+1.7*s*rand());
      });
      if(!coarse&&rand()<.16*strength(x,y)){blot(x+cell/2,y+cell/2,cell*.32,2.5,'#2b2622a8');soft(x+cell/2,y+cell/2,cell*.5,DUST,.4)}
    }
  }
  within('scales',()=>network(false));within('crazing',()=>network(true));

  // Sand. The bottom edge of each drawing lies at the kerb or the gravel.
  function sand(w,h,fall,blobs,specks){
    for(let i=0;i<blobs;i++){const r=9+rand()*26,x=r+rand()*(w-2*r),y=h-rand()**fall*h*.62;soft(x,y,r,DUST,.12+rand()*.2)}
    for(let i=0;i<specks;i++){
      const x=rand()*w,y=h-rand()**fall*h,tone=rand();
      if(rand()>Math.min(1,x/26,(w-x)/26))continue;
      rect(x,y,.8+rand()*1.6,.8+rand()*1.3,tone<.42?'#bdae90a8':tone<.7?'#8b7a5fb0':tone<.88?'#5c5144a8':'#dcd3bfb8');
    }
  }
  within('grit',(w,h)=>sand(w,h,2.1,80,2600));
  within('leaves',(w,h)=>{
    sand(w,h,2.4,60,1800);
    for(let i=0;i<34;i++){
      const x=14+rand()*(w-28),y=h-5-rand()**3.4*h*.85,a=rand()*3.14,col=['#8f7038','#7a5c30','#5f472b','#9a8347','#6a5a38'][Math.floor(rand()*5)];
      // Leaves are about twice as long as wide. The strip is drawn wider than it is long.
      g.save();g.translate(x,y);g.scale(.5,.8);g.rotate(a);
      g.beginPath();g.ellipse(1,1.4,5.4,2.9,0,0,7);g.fillStyle='#1a151055';g.fill();
      g.beginPath();g.ellipse(0,0,5.2,2.7,0,0,7);g.fillStyle=col;g.fill();
      g.beginPath();g.moveTo(-5,0);g.lineTo(6.5,0);line('#4a381f90',.7);g.restore();
    }
  });
  within('fan',(w,h)=>{
    for(let i=0;i<110;i++){const a=(rand()-.5)*2,r=12+rand()*28,y=h-rand()**1.7*h*.8*(1-a*a);soft(w/2+a*(w/2-r),y,r,DUST,.05+rand()*.12)}
    for(let i=0;i<4600;i++){
      const a=(rand()+rand()-1),y=h-rand()**1.8*h*(1-a*a)*.97,tone=rand(),s=1+rand()**3*3;
      rect(w/2+a*w*.49,y,s,s*.8,tone<.45?'#bdae90b0':tone<.72?'#8b7a5fb8':tone<.88?'#5c5144a8':'#dcd3bfc0');
    }
  });
  // Gravel streets: hollows that hold water after rain, washed pale at the rim,
  // and the loose stones that wheels push together between their paths.
  const stone=(x,y,s,dim=1)=>{const tone=rand();rect(x,y+s*.45,s,s*.7,`rgba(50,42,33,${.4*dim})`);rect(x,y,s,s*.8,`rgba(${tone<.4?'186,170,146':tone<.75?'140,124,102':tone<.92?'104,92,78':'214,204,186'},${.8*dim})`)};
  function hollow(x,y,rx,ry){
    g.save();g.translate(x,y);g.scale(rx/60,ry/60);
    // No sharp rim: many overlapping soft spots, darker and damper to the middle.
    soft(0,3,96,[186,166,136],.34);
    const lobes=Array.from({length:7},()=>[(rand()-.5)*58,(rand()-.5)*50,20+rand()*22]);
    for(const [u,v,r] of lobes)soft(u,v,r*1.5,[92,76,58],.3);
    for(const [u,v,r] of lobes)soft(u*.7,v*.7-3,r,[72,59,46],.17);
    for(let i=0;i<9;i++){const a=.2+rand()*2.7;soft(50*Math.cos(a),46*Math.sin(a),12+rand()*9,[208,190,160],.24)}
    g.restore();
    for(let i=0;i<90;i++){const a=rand()*6.29,r=.35+rand()*.95;stone(x+rx*r*Math.cos(a),y+ry*r*Math.sin(a),1+rand()*3)}
  }
  within('hollow',()=>hollow(128,128,88,74));
  within('hollows',()=>{hollow(82,96,54,46);hollow(178,150,48,56);hollow(92,196,30,24)});
  for(const [name,n,reach] of [['ridge',2600,.3],['strewn',1100,.5]])within(name,(w,h)=>{
    for(let i=0;i<70;i++){const r=14+rand()*26;soft(r+rand()*(w-2*r),h/2+(rand()-.5)*30,r,[176,157,128],name==='ridge'?.16:.07)}
    for(let i=0;i<n;i++){const x=rand()*w;if(rand()<Math.min(1,x/70,(w-x)/70))stone(x,h/2+(rand()+rand()+rand()-1.5)*h*reach*.62,1+rand()**2*3,.85)}
  });
  // A bead of tar, poured by hand: ragged edges and a duller middle.
  within('tar',(w,h)=>{
    let left=0,right=0;
    for(let y=0;y<h;y++){
      left=.9*left+(rand()-.5)*3.2;right=.9*right+(rand()-.5)*3.2;
      const a=19+left,b=45+right;
      const worn=.5+.32*Math.sin(y*Math.PI/20)+.2*Math.sin(y*Math.PI/60+1);
      g.globalAlpha=Math.max(.16,Math.min(1,worn+.2));
      rect(a-4,y,b-a+8,1,'#3a373528');rect(a,y,b-a,1,rand()<.1?'#33313150':'#2c2b2b6c');
      if(rand()<.7)rect(a+3+rand()*4,y,3+rand()*9,1,'#7a777426');
    }
    g.globalAlpha=1;
  });

  const image=g.getImageData(0,0,c.width,c.height),{data}=image;
  for(let y=0,k=0;y<c.height;y++)for(let x=0;x<c.width;x++,k+=4)if(data[k+3]<10){
    const tint=y>=768*FINE||x>=512*FINE&&y>=512*FINE?DUST:TAR;
    data[k]=tint[0];data[k+1]=tint[1];data[k+2]=tint[2];
  }
  const map=handOver(new T.Texture(image));
  map.needsUpdate=true;map.colorSpace=T.SRGBColorSpace;map.anisotropy=pick(2,4,8,16);
  return map;
});
// Iron, cracks and stones are drawn dark where they are deep. Tar is the other way round: a bead that lies
// on top and shines. Oil has only the shine.
function detailsRelief({image:{data,width,height}}){
  const inside=(x,y,[a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h;
  const kind=k=>{
    const x=k%width/FINE,y=Math.floor(k/width)/FINE;
    return y<256?inside(x,y,ART.stain)?'oil':inside(x,y,ART.tar)?'tar':'iron':x<512&&y<768?x>=64&&x<128||x>=384&&x<448?'tar':'crack':'dust';
  };
  const level=k=>(data[k*4]*.3+data[k*4+1]*.59+data[k*4+2]*.11)/255;
  return slopes(width,height,k=>{
    const a=data[k*4+3]/255,what=kind(k);
    return what==='tar'?.3+.45*a:what==='oil'?.3:a*(what==='crack'?.02+level(k)*.6:level(k))+(1-a)*.34;
  },k=>{
    const what=kind(k),a=data[k*4+3]/255;
    return what==='tar'?.72*a:what==='oil'?.6:what==='iron'?a*Math.min(.8,.25+level(k)*1.1):0;
  },1.5);
}

export function roadDetails(scene,town,seams){
  const mat=new T.MeshLambertMaterial({
    map:detailsAtlas(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  });
  const near=pick(27,34,40,55),far=pick(48,62,76,105);
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      diffuseColor.a*=1.-smoothstep(${near}.,${far}.,length(vViewPosition));
    `);
  };
  if(ultra)relief(mat,detailsRelief(mat.map),1.1);
  const cells=new Map(),ground=roadHeight();
  function cell(x,z){
    const id=Math.floor(x/128)*512+Math.floor(z/128);
    if(!cells.has(id))cells.set(id,new Patch);
    return cells.get(id);
  }
  // Left, right, bottom and top of a drawing in texture coordinates.
  const frame=([x,y,w,h])=>[x/SHEET[0],(x+w)/SHEET[0],1-(y+h)/SHEET[1],1-y/SHEET[1]];
  const art=Object.fromEntries(Object.entries(ART).map(([name,box])=>[name,frame(box)]));
  const cracks=Array.from({length:8},(_,i)=>frame([i*64,256,64,512]));
  const q=[]; // the corners of a seam, each with its place on the sheet
  for(const m of seams){
    m.corners(q,4);const x=q[0],z=q[1];
    if((x-island.x)**2+(z-island.z)**2<32**2||yardAt(x,z)?.type||yardAt(q[4],q[5])?.type||yardAt(q[8],q[9])?.type||yardAt(q[12],q[13])?.type)continue; // no cracks in gravel or grass
    const at=m.tar?art.tar:m.art?art[m.art]:cracks[m.crack];
    q[2]=q[14]=at[0];q[6]=q[10]=at[1];q[3]=q[7]=at[2];q[11]=q[15]=at[3];
    roadPiece(ground,cell(x,z),q);
  }
  for(const {x,z,dx,dz,road,grate,valve} of drainSites(town)){
    const length=grate?.76:valve?.42:1.16,width=grate?.56:length;
    // Lids lie as they were dropped. A grate has its silt towards the kerb.
    const turn=grate?0:(x*7.3+z*3.1)%6.28,c=Math.cos(turn),k=Math.sin(turn),a=dx*c-dz*k,b=dz*c+dx*k;
    const [u0,u1,v0,v1]=grate?art.grate:valve?art.valve:Math.abs(road.i+Math.round(x))%3?art.chequered:art.ribbed;
    const pt=(s,t)=>[x+a*length*s-b*width*t,z+b*length*s+a*width*t,u0+(u1-u0)*(s+.5),v1+(v0-v1)*(t+.5)];
    roadQuad(ground,cell(x,z),pt(-.5,-.5),pt(.5,-.5),pt(.5,.5),pt(-.5,.5));
  }
  return roadMeshes(scene,cells,mat,'Priekule · ielu remonti, aku vāki un restes',far+12);
}
