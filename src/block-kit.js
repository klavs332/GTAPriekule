// Building kit for the blocks of flats on Liepājas iela. Every block has a module of its own
// (block-*.js) that places these parts where they are on the real house. All drawing is our own.
//
// Points on the ground are [x,z] in game metres. Heights are metres above `k.grade`.
// A wall `f` runs from its left to its right end as seen from outside:
// u metres from the left end, y metres above grade, d metres out of the wall (negative is inside).
import * as T from 'three';
import {litWindow} from './night.js';
import {townFinish} from './facade-light.js';
import {H} from './height.js';
import {light,ultra} from './device.js';
import {roomCode} from './house-rooms.js';
import {festive} from './season.js';

const COLS=8,ROWS=4,PAD=8,CELL=256,IN=CELL-2*PAD;
// Name, slot in the atlas and metres that one tile covers across and up.
const skins={
  plain:[0,1,1],silicate:[1,2.12,2.112],redbrick:[2,2.12,2.112],plaster:[3,3,3],worn:[4,3.4,3.4],
  corrugated:[5,1.6,1.6],sheet:[6,1.5,1.5],pebble:[7,1.9,1.9],slate:[8,1.75,1.75],concrete:[9,2.6,2.6],
  boards:[10,1.4,1.4],planks:[11,1.4,1.4],felt:[12,3,3],peeling:[13,3.6,3.6],leaves:[14,1.5,1.5],tiles:[15,1.2,1.2]
};
// Behind the glass. The frame is geometry, so any division of the window can be built.
const panes={dark:16,voile:17,drapes:18,blind:19,roller:20,plants:21,bright:22,stair:23,lace:24,room:25};
// With ultra graphics a room takes the place of the picture (house-rooms.js): what hangs in the window and stands on its sill.
const behind={16:[.95,1],17:[.1,1],18:[.6,.5],19:[.8,1],20:[.8,.6],21:[.6,.3],22:[.95,.6],23:[.95,1],24:[.35,.3],25:[.95,.1]};
const DOORS={planks:28,panel:29,glazed:30},LABELS=31;
const labels=['1','3','5','5A','5B','7','7A','11A','11B'];

function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

function atlas(){
  const c=document.createElement('canvas'),k=light?.5:1,r=random(7411);
  c.width=COLS*CELL*k;c.height=ROWS*CELL*k;
  const g=c.getContext('2d',{alpha:false});
  g.scale(k,k);
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  function fade(x,y,w,h,...cols){ // downwards
    const a=g.createLinearGradient(0,y,0,y+h);
    cols.forEach((v,i)=>a.addColorStop(i/(cols.length-1),v));
    rect(x,y,w,h,a);
  }
  const grey=(v,a=1)=>`rgba(${v|0},${v|0},${v|0},${a})`;
  const speckle=(n,a,big=1.2)=>{for(let i=0;i<n;i++)rect(r()*IN,r()*IN,.7+r()*big,.7+r()*big,r()<.5?grey(40,a):grey(255,a*1.4))};
  // Soft clouds of dirt that wrap round the edges of the tile.
  function clouds(n,dark,a,size=60){
    for(let i=0;i<n;i++){
      const x=r()*IN,y=r()*IN,R=size*(.35+r()*.65),v=r()<.55?dark:255;
      for(const X of [x-IN,x,x+IN])for(const Y of [y-IN,y,y+IN]){
        if(X+R<0||X-R>IN||Y+R<0||Y-R>IN)continue;
        const a0=g.createRadialGradient(X,Y,0,X,Y,R);
        a0.addColorStop(0,grey(v,a));a0.addColorStop(1,grey(v,0));
        rect(X-R,Y-R,2*R,2*R,a0);
      }
    }
  }
  function streaks(n,a){for(let i=0;i<n;i++){const y=r()*IN*.7,h=20+r()*120;fade(r()*IN,y,.8+r()*3.5,h,grey(50,a),grey(50,0))}}
  function bricks(base,spread,joint){
    rect(0,0,IN,IN,joint);
    for(let j=0;j<24;j++)for(let i=-1;i<8;i++){
      const x=i*30+(j%2)*15,y=j*10,v=(r()-.5)*spread;
      const col=base.map(q=>Math.max(0,Math.min(255,q+v+(r()-.5)*8))|0);
      rect(x+.6,y+.7,28.8,8.6,`rgb(${col})`);
      rect(x+.6,y+.7,28.8,.9,grey(255,.3));rect(x+.6,y+8.4,28.8,.9,grey(60,.2));
    }
  }
  // White silicate brick is laid roughly: uneven bricks, dark open joints and a stained one here and there.
  function rough(){
    rect(0,0,IN,IN,'#7f7a71');
    const drop=Array.from({length:8},()=>r()*.8);
    for(let j=0;j<24;j++){
      const push=Array.from({length:9},()=>(r()-.5)*2.6),tone=Array.from({length:8},()=>{const q=r();return q<.02?-38:q<.09?-17:(r()-.5)*17});
      for(let i=-1;i<8;i++){
        const n=(i+8)%8,x=i*30+(j%2)*15+push[n],w=30+push[(n+1)%8]-push[n]-1.5,y=j*10+.5+drop[n]*.6,h=8.5-drop[(n+3)%8]*.7,v=tone[n];
        rect(x+.7,y,w,h,`rgb(${234+v|0},${232+v|0},${227+v*1.05|0})`);
        rect(x+.7,y,w,.8,grey(255,.35));rect(x+.7,y+h-1,w,1,grey(60,.22));
      }
    }
  }
  const draw={
    0(){rect(0,0,IN,IN,'#fff')},
    1(){rough();clouds(16,90,.045,90);speckle(3000,.10)},
    2(){bricks([232,226,222],54,'#9d9791');clouds(12,60,.12);speckle(2600,.12)},
    3(){rect(0,0,IN,IN,'#f1f1ef');clouds(30,120,.045,110);streaks(40,.05);speckle(7000,.06)},
    4(){rect(0,0,IN,IN,'#e6e5e1');clouds(40,80,.10,90);streaks(60,.13);speckle(9000,.10)},
    5(){for(let i=0;i<16;i++){const a=g.createLinearGradient(i*15,0,i*15+15,0);a.addColorStop(0,'#8c8c8c');a.addColorStop(.5,'#fdfdfd');a.addColorStop(1,'#8c8c8c');rect(i*15,0,15.2,IN,a)}clouds(14,70,.16);streaks(30,.12);speckle(3000,.08)},
    6(){for(let i=0;i<20;i++){rect(i*12,0,7.4,IN,'#f8f8f8');rect(i*12+7.4,0,1.2,IN,'#8d8d8d');rect(i*12+8.6,0,3,IN,'#cfcfcf');rect(i*12+11.6,0,.6,IN,'#fff')}clouds(12,60,.13);streaks(22,.10)},
    7(){rect(0,0,IN,IN,'#b9b6af');for(let i=0;i<15000;i++){const v=110+r()*145;rect(r()*IN,r()*IN,1+r()*2.4,1+r()*2.1,`rgb(${v},${v*(.94+r()*.06)|0},${v*(.84+r()*.12)|0})`)}clouds(18,70,.13)},
    8(){for(let i=0;i<14;i++){const x=i*IN/14,a=g.createLinearGradient(x,0,x+IN/14,0);a.addColorStop(0,'#9b9b9b');a.addColorStop(.5,'#fafafa');a.addColorStop(1,'#9b9b9b');rect(x,0,IN/14+.2,IN,a)}rect(0,0,IN,5,grey(30,.42));clouds(26,60,.2);speckle(5200,.13)},
    9(){rect(0,0,IN,IN,'#dddcd7');clouds(38,80,.09,80);streaks(34,.12);speckle(9000,.13)},
    10(){for(let i=0;i<14;i++){const x=i*IN/14,v=205+r()*50;rect(x,0,IN/14,IN,grey(v));rect(x,0,1.7,IN,grey(40,.75));for(let j=0;j<16;j++)rect(x+2+r()*13,r()*IN,.7,20+r()*110,grey(60,.13))}streaks(18,.12)},
    11(){for(let i=0;i<14;i++){const y=i*IN/14,v=205+r()*50;rect(0,y,IN,IN/14,grey(v));rect(0,y,IN,1.7,grey(40,.75));for(let j=0;j<12;j++)rect(r()*IN,y+2+r()*13,20+r()*110,.7,grey(60,.13))}},
    12(){rect(0,0,IN,IN,'#e4e4e2');clouds(30,60,.16,70);for(let y=0;y<IN;y+=80)rect(0,y,IN,2,grey(40,.4));speckle(9000,.13)},
    // Paint coming off older plaster: ragged islands of the light ground under it.
    13(){rect(0,0,IN,IN,'#dcdad6');clouds(24,70,.12,70);for(let i=0;i<46;i++){let x=20+r()*200,y=20+r()*200;for(let j=0;j<26;j++){rect(x,y,2+r()*7,1.5+r()*6,r()<.8?grey(248,.8):grey(175,.6));x+=(r()-.5)*9;y+=(r()-.45)*9}}streaks(26,.12);speckle(5000,.09)},
    14(){rect(0,0,IN,IN,'#39442a');for(let i=0;i<2600;i++){const v=.55+r()*.7;g.fillStyle=`rgb(${92*v|0},${122*v|0},${56*v|0})`;g.beginPath();g.ellipse(r()*IN,r()*IN,3+r()*5,2+r()*3,r()*3.1,0,6.3);g.fill()}},
    15(){rect(0,0,IN,IN,'#77746e');for(let j=0;j<8;j++)for(let i=0;i<8;i++)rect(i*30+1,j*30+1,28,28,grey(218+r()*32));clouds(10,70,.1)}
  };
  // A pane as seen from the street: dim room, trees and sky mirrored in the upper part.
  function room(){fade(0,0,IN,IN,'#1d2a33','#4c6574','#6d818b','#35423f','#222c31')}
  function folds(x,w,col,a){for(let i=0;i<w;i+=3+r()*5)rect(x+i,0,1+r()*2.4,IN,`rgba(${col},${a*(.4+r()*.6)})`)}
  Object.assign(draw,{
    16(){room()},
    17(){room();rect(0,0,IN,IN,'rgba(232,232,224,.62)');folds(0,IN,'255,255,250',.55);folds(0,IN,'90,95,95',.20)},
    18(){room();for(const x of [0,166]){rect(x,0,74,IN,'rgba(214,202,180,.9)');folds(x,74,'120,104,84',.4);folds(x,74,'255,250,235',.5)}},
    19(){room();for(let y=0;y<150;y+=6){rect(0,y,IN,6,'#8b887f');rect(0,y,IN,4.4,'#e3e0d6')}},
    20(){fade(0,0,IN,IN,'#d8d2c4','#efeadd','#ddd6c6');for(let x=0;x<IN;x+=17)rect(x,0,1.2,IN,grey(90,.22));rect(0,208,IN,32,'#2b3a40')},
    21(){room();folds(0,64,'245,244,236',.75);folds(176,64,'245,244,236',.75);for(let i=0;i<260;i++){const x=30+r()*180,y=IN-18-Math.abs(Math.sin(x*.07))*62*r();rect(x,y,3+r()*5,2+r()*7,r()<.9?`rgb(${38+r()*40|0},${70+r()*55|0},${34+r()*20|0})`:'#b8443c')}for(const x of [46,104,168])rect(x,IN-22,26,22,'#8c4f37')},
    22(){fade(0,0,IN,IN,'#8ea5b1','#c3d0d4','#93a39f','#4b5a58')},
    23(){fade(0,0,IN,IN,'#3a444a','#67747a','#454f51');clouds(12,40,.25)},
    24(){room();rect(0,0,IN,170,'rgba(240,240,234,.72)');folds(0,IN,'255,255,252',.4);for(let x=0;x<IN;x+=20){g.fillStyle='rgba(240,240,234,.8)';g.beginPath();g.arc(x+10,170,10,0,3.15);g.fill()}for(let i=0;i<120;i++)rect(r()*IN,r()*165,5,2,grey(140,.25))},
    25(){fade(0,0,IN,IN,'#10161a','#2a363c','#1b2326');rect(28,60,70,120,'#4a4437');rect(130,40,80,95,'#39434a')},
    28(){for(let i=0;i<10;i++){const x=i*24,v=196+r()*46;rect(x,0,24,IN,grey(v));rect(x,0,2,IN,grey(35,.75));for(let j=0;j<14;j++)rect(x+3+r()*18,r()*IN,.8,30+r()*90,grey(60,.16))}streaks(16,.16)},
    29(){rect(0,0,IN,IN,'#e9e9e6');for(const y of [16,128]){rect(26,y,188,96,grey(70,.5));rect(29,y+3,182,90,'#e0e0dc');rect(29,y+3,182,2,'#fff')}clouds(8,60,.13)},
    30(){rect(0,0,IN,IN,'#e6e6e2');rect(30,18,180,110,'#23313a');fade(34,22,172,102,'#6f8590','#33434a');rect(26,146,188,78,grey(70,.45));rect(29,149,182,72,'#dededa')},
    31(){labels.forEach((t,i)=>{const x=i%3*80,y=(i/3|0)*80;rect(x,y,80,80,'#f4f4f0');rect(x+3,y+3,74,74,'#25323c');rect(x+6,y+6,68,68,'#f6f6f2');g.fillStyle='#1c262d';g.textAlign='center';g.textBaseline='middle';g.font='bold 40px Arial';g.fillText(t,x+40,y+43,60)})}
  });
  for(const [key,paint] of Object.entries(draw)){
    const id=+key,x=(id%COLS)*CELL,y=(id/COLS|0)*CELL;
    g.save();g.translate(x+PAD,y+PAD);g.beginPath();g.rect(0,0,IN,IN);g.clip();paint();g.restore();
    // The tile continues round its padding, so that repeats have no seam when minified.
    for(const [a,b] of [[0,IN],[IN+PAD,PAD]])g.drawImage(c,(x+b)*k,(y+PAD)*k,PAD*k,IN*k,x+a,y+PAD,PAD,IN);
    for(const [a,b] of [[0,IN],[IN+PAD,PAD]])g.drawImage(c,x*k,(y+b)*k,CELL*k,PAD*k,x,y+a,CELL,PAD);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=light?1:4;
  return map;
}

/** One material for all the blocks. */
export function blockMaterial(){
  const material=new T.MeshLambertMaterial({map:atlas(),vertexColors:true,side:T.DoubleSide});
  const size=`vec2(${COLS*CELL}.,${ROWS*CELL}.)`,ratio=`vec2(${IN}./${COLS*CELL}.,${IN}./${ROWS*CELL}.)`;
  const at=p=>`(origin+(${PAD}.+${IN}.*fract(${p}))/${size})`,clip=v=>`clamp(${v}*${ratio},-7./${size},7./${size})`;
  material.onBeforeCompile=s=>{
    s.vertexShader='attribute vec2 tile;flat varying float surface;flat varying float pane;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nsurface=tile.x;pane=fract(tile.y*.0137+.31);');
    if(ultra){
      s.vertexShader='attribute vec2 opening;flat varying vec2 blockSize;\n'+s.vertexShader.replace('surface=tile.x;','surface=tile.x;blockSize=opening*.04;');
      s.fragmentShader='flat varying vec2 blockSize;vec2 blockBow=vec2(0.);vec3 blockAcross=vec3(0.);float blockRoomy=0.;\n'+s.fragmentShader.replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\n'+roomCode);
    }
    s.fragmentShader='flat varying float surface;flat varying float pane;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 uv0=vMapUv;float slot=floor(surface+.5);
      vec2 origin=vec2(mod(slot,${COLS}.)/${COLS}.,(${ROWS-1}.-floor(slot/${COLS}.))/${ROWS}.);
      diffuseColor*=textureGrad(map,${at('uv0')},${clip('dFdx(uv0)')},${clip('dFdy(uv0)')});
      bool window=slot>15.5&&slot<27.5;${ultra?`
      if(window){
       vec3 N=normalize(vNormal)*mat3(viewMatrix),spot=vViewPosition*mat3(viewMatrix),eye=-spot/max(.01,length(spot));
       N.y=0.;N/=max(.01,length(N));blockAcross=vec3(N.z,0.,-N.x);
       vec3 ray=vec3(dot(eye,blockAcross),eye.y,max(.06,-dot(eye,N))),sun=vec3(0.,0.,-1.);
       #if NUM_DIR_LIGHTS > 0
        vec3 to=directionalLights[0].direction*mat3(viewMatrix);sun=vec3(dot(to,blockAcross),to.y,dot(to,N));
       #endif
       vec2 look=${Object.entries(behind).map(([id,a],i,all)=>(i<all.length-1?`slot<${+id+.5}?`:'')+`vec2(${a.map(v=>v.toFixed(2)).join(',')})`).join(':')};
       float foot=max(.0012,max(length(dFdx(vViewPosition)),length(dFdy(vViewPosition)))*.75);
       look.y+=.6*step(.45,fract(pane*5.13)); // not on every sill
       diffuseColor.rgb=houseRoom(uv0*blockSize/.99+ray.xy/ray.z*.02,ray,blockSize,pane,look,sun,foot,blockRoomy);
       blockBow=(uv0*2.-1.)*(fract(pane*7.7)<.4?-.012:.009);
      }`:''}`).replace('#include <emissivemap_fragment>',litWindow('pane',ultra?'window?1.+1.6*blockRoomy:0.':'window?1.:0.'));
  };
  return townFinish(material,{key:'blocks',uv:'uv0',clean:ultra,bow:'blockAcross*blockBow.x+vec3(0.,blockBow.y,0.)',
    tap:p=>`textureGrad(map,${at(p)},${clip('gx')},${clip('gy')})`,
    depth:'slot<.5||slot>14.5&&slot<27.5||slot>30.5?0.:slot<2.5?.013:slot<4.5?.006:slot<5.5?.035:slot<6.5?.018:slot<7.5?.012:slot<8.5?.035:.008',
    glass:'window?1.:0.',tilt:'pane',metal:'slot>5.5&&slot<6.5?1.:0.',grime:'slot>.5&&slot<14.5?.16:0.'});
}

const colours=new Map();
const colour=v=>{let c=colours.get(v);if(!c)colours.set(v,c=new T.Color(v));return c};
/** A finish: skin('silicate',0xe8e2d2). `dim` darkens it. */
export const skin=(name,tint=0xffffff,dim=1)=>{
  const s=skins[name];if(!s)throw new Error('Nezināma apdare '+name);
  return {id:s[0],mx:s[1],my:s[2],tint,dim};
};
const as=s=>typeof s==='number'?skin('plain',s):s;

/** Starts a building. `b` is its entry in town.buildings. */
export function kit(b){
  const pos=[],uv=[],rgb=[],tile=[],opening=[],index=[],r=random(b.i),pick=a=>a[r()*a.length|0];
  const hs=b.p.map(([x,z])=>H(x,z)),grade=Math.max(Math.max(...hs)-.72,H(b.x,b.z));
  // Corners are [x,y,z,u,v] with x,z relative to the building, seen counter-clockwise from the front.
  function face(p,col,id=0,dim=1,window=0,size=[0,0]){
    const k=tile.length/2,c=colour(col),m=255*dim;
    for(const [x,y,z,s=.5,t=.5] of p){
      pos.push(x,y,z);uv.push(s,t);tile.push(id,window);if(ultra)opening.push(Math.min(255,Math.round(size[0]*25)),Math.min(255,Math.round(size[1]*25)));
      rgb.push(Math.min(255,Math.round(c.r*m)),Math.min(255,Math.round(c.g*m)),Math.min(255,Math.round(c.b*m)));
    }
    index.push(k+1,k+2,k);if(p.length===4)index.push(k+2,k+3,k);
  }
  const terrain=(x,z)=>H(x,z)-grade;

  /** A wall from its left to its right end as seen from outside. `out` moves the whole wall outwards. */
  function wall([ax,az],[bx,bz],out=0){
    const L=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/L,tz=(bz-az)/L,nx=-tz,nz=tx;
    const ox=ax-b.x+nx*out,oz=az-b.z+nz*out;
    const p=(u,y,d=0,s,t)=>[ox+tx*u+nx*d,grade+y,oz+tz*u+nz*d,s,t];
    const f={L,p};
    /** The same place as [x,z] in the world. */
    f.world=(u,d=0)=>[ax+tx*u+nx*(d+out),az+tz*u+nz*(d+out)];
    /** Height of the ground, relative to grade. */
    f.ground=(u,d=0)=>terrain(...f.world(u,d));

    /** Flat rectangle facing out. Texture runs on in wall metres, so neighbours join. */
    f.panel=(a,z,y,Y,s,d=0,dim=1)=>{
      if(z-a<.002||Y-y<.002)return;s=as(s);
      face([p(a,y,d,a/s.mx,y/s.my),p(z,y,d,z/s.mx,y/s.my),p(z,Y,d,z/s.mx,Y/s.my),p(a,Y,d,a/s.mx,Y/s.my)],s.tint,s.id,s.dim*dim);
    };
    /** Any four points [u,y,d], counter-clockwise from the front, with the texture in metres along `along` ('u' or 'd'). */
    f.quad=(q,s,dim=1,along='u')=>{
      s=as(s);
      face(q.map(([u,y,d])=>p(u,y,d,(along==='d'?d:u)/s.mx,(along==='flat'?d:y)/s.my)),s.tint,s.id,s.dim*dim);
    };
    /** Box: a..z along the wall, y..Y up, from d to D out. `all` adds the underside and back. */
    f.box=(a,z,y,Y,d,D,s,all=false)=>{
      f.panel(a,z,y,Y,s,D);
      f.quad([[a,y,d],[a,y,D],[a,Y,D],[a,Y,d]],s,.84,'d');
      f.quad([[z,y,D],[z,y,d],[z,Y,d],[z,Y,D]],s,.84,'d');
      f.quad([[a,Y,D],[z,Y,D],[z,Y,d],[a,Y,d]],s,1,'flat');
      if(all){
        f.quad([[a,y,d],[z,y,d],[z,y,D],[a,y,D]],s,.6,'flat');
        f.quad([[z,y,d],[a,y,d],[a,Y,d],[z,Y,d]],s,.84);
      }
    };

    /**
     * Wall surface with rectangular holes: {a,b,y,Y,skin,d=0,holes}. Every hole is
     * {x (centre),y (sill),w,h,...}. kind 'window' (default), 'loggia', 'door' or 'open' fills it.
     */
    f.wall=({a=0,b:z=L,y,Y,skin:s,d=0,holes=[]})=>{
      s=as(s);
      const hs=holes.map(h=>({...h,l:Math.max(a,h.x-h.w/2),r:Math.min(z,h.x+h.w/2),b:Math.max(y,h.y),t:Math.min(Y,h.y+h.h)})).filter(h=>h.r>h.l&&h.t>h.b);
      const ys=[...new Set([y,Y,...hs.flatMap(h=>[h.b,h.t])].map(v=>+v.toFixed(4)))].sort((m,n)=>m-n);
      // Rows between the edges of the holes. A row like the one below it grows upwards.
      let open=[];
      for(let i=0;i+1<ys.length;i++){
        const mid=(ys[i]+ys[i+1])/2,cut=hs.filter(h=>h.b<mid&&h.t>mid).sort((m,n)=>m.l-n.l),runs=[];
        let u=a;for(const h of cut){if(h.l-u>.002)runs.push([u,h.l]);u=Math.max(u,h.r)}
        if(z-u>.002)runs.push([u,z]);
        const next=[];
        for(const [l,q] of runs){
          const same=open.find(o=>Math.abs(o.l-l)<.001&&Math.abs(o.r-q)<.001);
          if(same){open.splice(open.indexOf(same),1);same.t=ys[i+1];next.push(same)}else next.push({l,r:q,b:ys[i],t:ys[i+1]});
        }
        for(const o of open)f.panel(o.l,o.r,o.b,o.t,s,d);
        open=next;
      }
      for(const o of open)f.panel(o.l,o.r,o.b,o.t,s,d);
      for(const h of holes){
        const kind=h.kind||'window';
        if(kind==='open')continue;
        if(!f[kind])throw new Error('Nezināms caurums '+kind);
        f[kind]({wall:s,d,...h});
      }
    };
    /** The four sides of a hole, from the wall at d back to D. */
    f.reveal=(x,y,w,h,d,D,s)=>{
      const l=x-w/2,q=x+w/2,Y=y+h;
      f.quad([[l,y,d],[l,y,D],[l,Y,D],[l,Y,d]],s,.62,'d');f.quad([[q,y,D],[q,y,d],[q,Y,d],[q,Y,D]],s,.66,'d');
      f.quad([[l,Y,D],[q,Y,D],[q,Y,d],[l,Y,d]],s,.45,'flat');f.quad([[l,y,d],[q,y,d],[q,y,D],[l,y,D]],s,.95,'flat');
    };
    /**
     * Window: {x,y,w,h, bars:[.5], vents:[[column,.3]], frame:0xf4f4f0, glass, reveal:.12, sill, lintel, trim, thick:.055}.
     * bars are the upright divisions as shares of the width, vents split one column at that share from its top.
     * glass is a name from `panes` or a list, one per column. sill is a colour (false: none), lintel is {h,skin,over},
     * trim is {w,skin}: a painted surround, or concrete.
     */
    f.window=({x,y,w,h,bars=[.5],vents=[],frame=0xf4f4f0,glass,reveal=.12,sill=0xa8aaa8,lintel,trim,thick=.055,wall:s=0xcccccc,d=0})=>{
      const D=d-reveal,l=x-w/2,t=thick,Y=y+h,id=1+(r()*254|0);
      if(reveal>.005)f.reveal(x,y,w,h,d,D,s);
      if(trim){const e=trim.w,o=d+.012;f.panel(l-e,x+w/2+e,Y,Y+e,trim.skin,o);f.panel(l-e,x+w/2+e,y-e,y,trim.skin,o);f.panel(l-e,l,y,Y,trim.skin,o);f.panel(x+w/2,x+w/2+e,y,Y,trim.skin,o)}
      if(lintel)f.panel(l-(lintel.over??.12),x+w/2+(lintel.over??.12),Y,Y+lintel.h,lintel.skin,d+.008);
      if(sill!==false)f.box(l-.05,x+w/2+.05,y-.035,y+.005,d-.02,d+.06,sill,true);
      const edges=[0,...bars,1].map(v=>l+v*w),n=edges.length-1;
      const name=glass??pick(['dark','voile','voile','drapes','lace','blind','plants','roller','bright']);
      f.panel(l,x+w/2,y,y+t,frame,D);f.panel(l,x+w/2,Y-t,Y,frame,D);
      for(let i=0;i<=n;i++){
        const a=i?edges[i]-t*.8:l,q=i===n?x+w/2:i?edges[i]+t*.8:l+t;
        f.panel(i===n?q-t:a,q,y+t,Y-t,frame,D,i&&i<n?.94:1);
      }
      for(let i=0;i<n;i++){
        const a=i?edges[i]+t*.8:l+t,q=i===n-1?x+w/2-t:edges[i+1]-t*.8;
        const slot=panes[Array.isArray(name)?name[i%name.length]:name];
        if(slot===undefined)throw new Error('Nezināms stikls '+name);
        const parts=[[y+t,Y-t]],vent=vents.find(v=>v[0]===i);
        if(vent){const m=Y-h*vent[1];parts.splice(0,1,[y+t,m-t*.6],[m+t*.6,Y-t]);f.panel(a,q,m-t*.6,m+t*.6,frame,D,.96)}
        // One picture behind the whole window, or behind each column of a list.
        const U=u=>Array.isArray(name)?(u-a)/(q-a):(u-l)/w;
        for(const [e,o] of parts)face([p(a,e,D-.012,U(a)*.99,(e-y)/h*.99),p(q,e,D-.012,U(q)*.99,(e-y)/h*.99),p(q,o,D-.012,U(q)*.99,(o-y)/h*.99),p(a,o,D-.012,U(a)*.99,(o-y)/h*.99)],0xffffff,slot,1,id,[Array.isArray(name)?q-a:w,h]);
      }
    };
    /** Door in a hole: {x,y,w,h, leaves:1, look:'planks'|'panel'|'glazed', color, frame, reveal, bars}. */
    f.door=({x,y,w,h,leaves=1,look='planks',color=0x6b4532,frame=0x4a3428,reveal=.12,wall:s=0xcccccc,d=0})=>{
      const D=d-reveal,l=x-w/2,q=x+w/2,t=.06;
      if(reveal>.005)f.reveal(x,y,w,h,d,D,s);
      f.panel(l,q,y+h-t,y+h,frame,D);f.panel(l,l+t,y,y+h-t,frame,D);f.panel(q-t,q,y,y+h-t,frame,D);
      const e=(w-2*t)/leaves;
      for(let i=0;i<leaves;i++){
        const a=l+t+i*e+(i?.008:0),z=l+t+(i+1)*e,c=Array.isArray(color)?color[i%color.length]:color;
        face([p(a,y,D-.02,0,0),p(z,y,D-.02,.995,0),p(z,y+h-t,D-.02,.995,.995),p(a,y+h-t,D-.02,0,.995)],c,DOORS[look]);
        const side=leaves>1&&i===0?z-.09:a+.09;
        f.box(side-.015,side+.015,y+.95,y+1.15,D-.02,D+.035,0xb8b8b4);
      }
    };
    /**
     * Loggia: a room open to the street, behind a hole {x,y,w,h}. y is its floor.
     * depth, back: {skin, holes} of the wall behind (x from the left end of the WALL f, y as everywhere),
     * sides, ceiling, floor: finishes, front: parapet (see f.parapet), glazed: see f.glazing.
     */
    f.loggia=({x,y,w,h,depth=1.2,back={},sides,ceiling=0xcfccc2,floor=0x8f8b82,front,glazed,wall:s=0xcccccc,d=0})=>{
      const l=x-w/2,q=x+w/2,Y=y+h,D=d-depth,e=sides??s;
      f.quad([[l,y,d],[l,y,D],[l,Y,D],[l,Y,d]],e,.68,'d');f.quad([[q,y,D],[q,y,d],[q,Y,d],[q,Y,D]],e,.72,'d');
      f.quad([[l,Y,D],[q,Y,D],[q,Y,d],[l,Y,d]],ceiling,.55,'flat');f.quad([[l,y,d],[q,y,d],[q,y,D],[l,y,D]],floor,.7,'flat');
      const bs=as(back.skin??s);
      f.wall({a:l,b:q,y,Y,skin:{...bs,dim:bs.dim*.8},d:D,holes:back.holes||[]});
      if(front)f.parapet({x,y,w,d,...front});
      if(glazed)f.glazing({x,y:y+(front?.h??0),w,h:h-(front?.h??0),d:d-.05,...glazed});
    };
    /**
     * Parapet {x,y,w,h:1,skin, thick:.08, out:0, bars:n, rail:colour, gap:0}. With `skin` it is a solid front, with `bars`
     * n iron uprights. `rail` is the hand rail. `gap` leaves a slit under it.
     */
    f.parapet=({x,y,w,h=1,skin:s,thick=.07,out=0,bars=0,rail,gap=0,d=0})=>{
      const l=x-w/2,q=x+w/2,D=d+out;
      if(s!==undefined)f.box(l,q,y+gap,y+h,D-thick,D,s,true);
      if(bars){const e=(w-.04)/bars;for(let i=0;i<=bars;i++)f.box(l+i*e,l+i*e+.022,y+.06,y+h,D-.05,D-.028,rail??0x4b4f50);f.box(l,q,y+.06,y+.09,D-.055,D-.023,rail??0x4b4f50,true)}
      if(rail!==undefined)f.box(l,q,y+h,y+h+.045,D-thick*.5-.025,D-thick*.5+.03,rail,true);
    };
    /** Panes across an opening: {x,y,w,h,d, bars:n columns, rows:[shares from the bottom], frame, glass, thick}. */
    f.glazing=({x,y,w,h,d=0,bars=4,rows=[],frame=0xf0f0ea,glass='bright',thick=.045})=>{
      f.window({x,y,w,h,d,bars:Array.from({length:bars-1},(_,i)=>(i+1)/bars),reveal:0,sill:false,frame,glass,thick});
      for(const v of rows)f.panel(x-w/2,x+w/2,y+h*v-thick/2,y+h*v+thick/2,frame,d+.004);
    };
    /** Balcony that hangs on the wall: {x,y,w,depth, slab:.14, skin of the slab, front, sides:true, glazed}. y is the top of the slab. */
    f.balcony=({x,y,w,depth=1.1,slab=.14,skin:s=skin('concrete',0xb9b5ab),front={},sides=true,glazed,d=0})=>{
      const l=x-w/2,q=x+w/2;
      f.box(l,q,y-slab,y,d,d+depth,s,true);
      f.parapet({x,y,w,d:d+depth,...front});
      if(sides)for(const u of [l,q-(front.thick??.07)])if(front.skin!==undefined)f.box(u,u+(front.thick??.07),y+(front.gap??0),y+(front.h??1),d,d+depth-.01,front.skin,true);
      if(glazed)f.glazing({x,y:y+(front.h??1),w,h:glazed.h??1.4,d:d+depth-.05,...glazed});
    };
    /** Slab over the door: {x,y (underside),w,depth,t,skin,edge,posts:[u...],post:colour,rise}. `rise` lifts its outer edge. */
    f.canopy=({x,y,w,depth=1.3,t=.14,skin:s=skin('concrete',0xa9a59b),top=0x5d6262,posts=[],post=0x6d4f43,d=0})=>{
      const l=x-w/2,q=x+w/2;f.box(l,q,y,y+t,d,d+depth,s,true);f.box(l-.03,q+.03,y+t,y+t+.03,d,d+depth+.03,top,true);
      for(const u of posts)f.box(u-.035,u+.035,f.ground(u,d+depth-.1)-.1,y,d+depth-.13,d+depth-.06,post,true);
    };
    /** Steps down from a landing: {x,w,y (top),depth of the landing,n, skin, run}. They reach the ground by themselves. */
    f.steps=({x,w,y,depth=1.2,n,run=.3,skin:s=skin('concrete',0xb0aca2),d=0})=>{
      const g=f.ground(x,d+depth+.3),gap=Math.max(.08,y-g),k=Math.min(8,n??Math.max(1,Math.round(gap/.16)));
      for(let i=0;i<k;i++){const Y=y-i*gap/k,D=d+depth+i*run;f.box(x-w/2,x+w/2,Math.min(g,Y)-.35,Y,d,D,s)}
    };
    /** Downpipe with brackets, a kick at the foot. */
    f.pipe=(x,y,Y,col=0x7f8486,d=0)=>{
      const w=.1;f.box(x-w/2,x+w/2,y+.18,Y,d+.04,d+.04+w,col,true);
      f.quad([[x-w/2,y+.05,d+.26],[x+w/2,y+.05,d+.26],[x+w/2,y+.2,d+.04+w],[x-w/2,y+.2,d+.04+w]],col);
      for(let v=y+1;v<Y;v+=2.6)f.box(x-.075,x+.075,v,v+.035,d,d+.05+w,0x5e6364);
    };
    /** Small grille or cellar window. */
    f.vent=(x,y,w=.3,h=.2,col=0x2f3334,d=0)=>{f.panel(x-w/2,x+w/2,y,y+h,col,d+.006);for(let i=1;i<4;i++)f.panel(x-w/2,x+w/2,y+h*i/4-.008,y+h*i/4+.008,0x777a78,d+.012)};
    f.dish=(x,y,d=0,R=.32)=>{
      f.box(x-.02,x+.02,y-.03,y+.03,d,d+.3,0x777b7c,true);
      for(let i=0;i<10;i++){const a=i*Math.PI/5,e=(i+1)*Math.PI/5;face([p(x,y,d+.3),p(x+R*Math.cos(a),y+R*Math.sin(a),d+.42-.12*Math.sin(a)),p(x+R*Math.cos(e),y+R*Math.sin(e),d+.42-.12*Math.sin(e))],0xe4e4de)}
      f.box(x-.012,x+.012,y-R*.8,y-R*.8+.02,d+.4,d+.7,0x6d7172,true);f.box(x-.03,x+.03,y-R*.8,y-R*.8+.07,d+.68,d+.75,0x3d4142,true);
    };
    f.aircon=(x,y,d=0)=>{f.box(x-.4,x+.4,y,y+.56,d+.08,d+.38,0xeceae4,true);f.panel(x-.33,x+.13,y+.05,y+.5,0x3d4243,d+.386)};
    f.lamp=(x,y,d=0)=>{f.box(x-.02,x+.02,y,y+.04,d,d+.5,0x6f7475,true);f.box(x-.09,x+.09,y-.05,y+.05,d+.42,d+.72,0x9b9f9f,true)};
    f.flowers=(x,y,w=.8,d=0,cols=[0xc23a3a,0xd86a9a,0xe7c14a])=>{
      f.box(x-w/2,x+w/2,y-.2,y-.03,d+.02,d+.2,0x7a5a44,true);
// Small leaves first, then the blossoms on top and hanging over the edge. Each is one tilted square.
      const leaf=skin('leaves',0xf2ffd8),n=Math.round(10+w*26);
      for(let i=0;i<n*2;i++){
        const green=i<n,u=x+(r()-.5)*(w-.05),over=r(),v=y-.02+(green?.09:.13)*(1-over*over*1.9)*(.6+r()*.5),D=d+.05+over*.19,q=green?.035+r()*.04:.018+r()*.022,a=r()*.9-.45,t=q*(.3+r()*.6);
        const c=green?leaf:pick(cols),shade=green?.75+r()*.35:.85+r()*.2;
        if(!festive)f.quad([[u-q,v-q*a-q,D+t],[u+q,v+q*a-q,D+t],[u+q,v+q*a+q,D-t],[u-q,v-q*a+q,D-t]],c,shade); // empty boxes in December
      }
    };
    /** House number plate. */
    f.number=(x,y,text,size=.34,d=0)=>{
      const i=labels.indexOf(String(text));if(i<0)throw new Error('Nav plāksnes '+text);
      const u=i%3/3,v=(2-(i/3|0))/3,e=1/3;
      face([p(x-size/2,y,d+.02,u+.002,v+.002),p(x+size/2,y,d+.02,u+e-.002,v+.002),p(x+size/2,y+size,d+.02,u+e-.002,v+e-.002),p(x-size/2,y+size,d+.02,u+.002,v+e-.002)],0xffffff,LABELS);
    };
    /** Creeper that covers part of the wall: a clump of leafy slabs. */
    f.ivy=(x,y,w,h,d=0,n=9)=>{const s=skin('leaves',0xffffff);for(let i=0;i<n;i++){const W=w*(.3+r()*.35),E=h*(.25+r()*.3),u=x+(r()-.5)*(w-W),v=y+r()*(h-E);f.box(u-W/2,u+W/2,v,v+E,d,d+.08+r()*.16,s,true)}};
    return f;
  }
  /** Walls along the outline on the map, numbered as `node info.cjs` lists them. `out` pushes one outwards. */
  const area=b.p.reduce((a,q,i)=>{const o=b.p[(i+1)%b.p.length];return a+q[0]*o[1]-o[0]*q[1]},0);
  const edge=(i,out=0)=>{const q=b.p[i],o=b.p[(i+1)%b.p.length];return area>0?wall(o,q,out):wall(q,o,out)};

  // ---- roofs. Corners are world points [x,z]. ----
  const local=([x,z],y,s,t)=>[x-b.x,grade+y,z-b.z,s,t];
  const lerp=(a,c,t)=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t];
  const dist=(a,c)=>Math.hypot(a[0]-c[0],a[1]-c[1]);
  function plane(q,s,dim=1){ // a sloped quad q=[[x,z],y]..., texture up the slope, first edge is the eave
    s=as(s);const [A,B,C,D]=q,w=dist(A[0],B[0]),h=Math.hypot(dist(B[0],C[0]),C[1]-B[1]);
    face([local(...A,0,0),local(...B,w/s.mx,0),local(...C,w/s.mx,h/s.my),local(...D,0,h/s.my)],s.tint,s.id,s.dim*dim);
  }
  /**
   * Gable roof over the rectangle A,B,C,D (world points, A-B along the first eave, going round).
   * {eave, ridge, over:.3 past the long walls, end:.15 past the gables, shift:0 of the ridge from the middle towards C-D in metres,
   *  t:.12 thickness, skin, edge: colour of the boards, soffit, gables: finish of the triangles or false}
   */
  function gable([A,B,C,D],{eave,ridge,over=.3,end=.15,shift=0,t=.12,skin:s=skin('slate',0x9a9d9c),edge:e=0x6d6a63,soffit=0x8f8a80,gables=false}){
    const w=dist(B,C),l=dist(A,B),half=w/2+shift,m1=lerp(A,D,half/w),m2=lerp(B,C,half/w);
    const out=(q,a,k)=>[q[0]+(q[0]-a[0])*k,q[1]+(q[1]-a[1])*k];
    if(gables)for(const [P,Q,M] of [[D,A,m1],[B,C,m2]]){const g=as(gables),L=dist(P,Q),x=dist(P,M);
      face([local(P,eave,0,eave/g.my),local(Q,eave,L/g.mx,eave/g.my),local(M,ridge,x/g.mx,ridge/g.my)],g.tint,g.id,g.dim*.96)}
    for(const [a,c,ma,mc,span] of [[A,B,m1,m2,half],[C,D,m2,m1,w-half]]){
      const k=over/span,drop=(ridge-eave)*k,pa=out(a,ma,k),pc=out(c,mc,k),j=end/l;
      const Pa=out(pa,pc,j),Pc=out(pc,pa,j),Ma=out(ma,mc,j),Mc=out(mc,ma,j),y=eave-drop;
      plane([[Pa,y+t],[Pc,y+t],[Mc,ridge+t],[Ma,ridge+t]],s);
      plane([[Pc,y],[Pa,y],[Ma,ridge],[Mc,ridge]],soffit,.55);
      plane([[Pa,y],[Pc,y],[Pc,y+t],[Pa,y+t]],e);
      plane([[Pc,y],[Mc,ridge],[Mc,ridge+t],[Pc,y+t]],e,.9);plane([[Ma,ridge],[Pa,y],[Pa,y+t],[Ma,ridge+t]],e,.9);
    }
  }
  /** Flat plate over a convex polygon of world points: {y underside, t, skin, edge, rise:[per corner]}. */
  function slab(q,{y,t=.18,skin:s=skin('felt',0x6e7273),edge:e=0x8d8a82,rise=[]}){
    s=as(s);const Y=i=>y+(rise[i]||0),n=q.length;
    let a=0;q.forEach((v,i)=>{const o=q[(i+1)%n];a+=v[0]*o[1]-o[0]*v[1]});
    const order=q.map((_,i)=>a>0?n-1-i:i);
    for(let i=1;i+1<n;i++)for(const [lift,col,dim,seq] of [[t,s,1,[0,i,i+1]],[0,as(e),.5,[0,i+1,i]]])
      face(seq.map(j=>{const v=q[order[j]];return local(v,Y(order[j])+lift,v[0]/col.mx,v[1]/col.my)}),col.tint,col.id,col.dim*dim);
    for(let i=0;i<n;i++){const m=order[i],o=order[(i+1)%n];plane([[q[m],Y(m)],[q[o],Y(o)],[q[o],Y(o)+t],[q[m],Y(m)+t]],e)}
  }
  /**
   * Upright block standing on or in the roof: {at:[x,z], dir: radians of its long side (0 is along +x), l, w, y, Y, skin, cap, slope}.
   * `slope` raises or lowers the top at the far end of l: the wedge-shaped chimney walls of the brick series.
   */
  function stack({at:[x,z],dir=0,l=1,w=.5,y,Y,skin:s=skin('silicate',0xe6e1d4),cap,slope=0}){
    const c=Math.cos(dir),n=Math.sin(dir),q=(a,e)=>[x+c*a-n*e,z+n*a+c*e];
    const P=[q(-l/2,-w/2),q(l/2,-w/2),q(l/2,w/2),q(-l/2,w/2)],top=[Y,Y+slope,Y+slope,Y];s=as(s);
    for(let i=0;i<4;i++){const j=(i+1)%4,L=dist(P[i],P[j]);face([local(P[j],y,0,y/s.my),local(P[i],y,L/s.mx,y/s.my),local(P[i],top[i],L/s.mx,top[i]/s.my),local(P[j],top[j],0,top[j]/s.my)],s.tint,s.id,s.dim*(i%2?.88:1))}
    const o=[q(-l/2-.05,-w/2-.05),q(l/2+.05,-w/2-.05),q(l/2+.05,w/2+.05),q(-l/2-.05,w/2+.05)];
    slab(o,{y:0,t:.07,rise:top,skin:cap??0x8a8780,edge:cap??0x8a8780});
  }
  /** TV aerial. */
  function aerial(at,y,h=2,dir=0){
    stack({at,l:.045,w:.045,y,Y:y+h,skin:0x55595a});
    for(const [e,l] of [[.12,.9],[.36,1.1],[.6,.75]])stack({at,dir,l,w:.03,y:y+h-e,Y:y+h-e+.03,skin:0x6a6e6f});
  }
  /** Which way a line from one world point to another runs, for `dir`. */
  const along=(a,c)=>Math.atan2(c[1]-a[1],c[0]-a[0]);
  function mesh(material,name){
    const geo=new T.BufferGeometry();
    geo.setIndex(index);
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Uint8BufferAttribute(rgb,3,true));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('tile',new T.Uint8BufferAttribute(tile,2));
    if(ultra)geo.setAttribute('opening',new T.Uint8BufferAttribute(opening,2));
    geo.computeVertexNormals();
    const m=new T.Mesh(geo,material);
    m.name=name;m.position.set(b.x,0,b.z);m.updateMatrix();m.matrixAutoUpdate=false;m.receiveShadow=true;
    return m;
  }
  return {b,grade,terrain,random:r,pick,wall,edge,gable,slab,stack,aerial,along,lerp,mesh,skin};
}
