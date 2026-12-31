// Local, original models. Positions and orientations follow OpenStreetMap
// building footprints in the same east/south metre grid as tools/extract.py.
import * as T from 'three';
import {handOver} from './memory.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {mezupesSites} from './mezupes.js';
import {vainodeStation} from './vainode-station.js';
import {bunkaHall} from './bunka-hall.js';
import {gramzdaChurch} from './gramzda-church.js';
import {localSites} from './local-buildings.js';
import {pelduSites} from './peldu-3.js';
import {rainaShop} from './raina-shop.js';
import {winter,december,festive} from './season.js';
import {townFinish} from './facade-light.js';
import {light,medium,ultra} from './device.js';
import {gateHouse,opening,WIDER} from './zviedru-varti.js';
import {litWindow} from './night.js';
import {flagMesh} from './karogi.js';
import {plasterFinish,tileFinish,brickFinish,TILES,BRICKS} from './landmark-finish.js';
import {plainBox} from './quick-shapes.js';

const pi = Math.PI, side = [-1, 1];
const lime = 0xfff6df, plaster = 0xf6efde, chalk = 0xfffdf1, slate = 0x394252;
const clay = 0xc16242, brick = 0xa4553f, iron = 0x343d3c, wood = 0x623321;
const stone = 0x827974, sill = 0xbdb7a6, glass = 0x344354, gold = 0xe9b24c;
const tiles = 0x6a3b33, white = 0xecebe5; // Zviedru vārti: brown tiles, white lime
const boards=[0x754533,0x663628,0x5b3126];
// The station's lime plaster is partly worn away, especially at the plinth.
const ochre=0xe7bd74,faded=0xe1d0a6,flaking=0xb3a38c;

export const sites = {
  ...localSites,
  ...mezupesSites,
  ...pelduSites,
  170648833: ['Vaiņodes stacija',5538.29,704.86,.55596,vainodeStation],
  143349707: ['Bunkas kultūras nams',-4806.49,-5926.32,pi-.12035,bunkaHall],
  902131387: ['Gramzdas luterāņu baznīca',533.64,3868.91,-.28784,gramzdaChurch],
  663360213: ['Raiņa iela 3/5 · Kiwi Market',96.93,-633.32,-.28055,rainaShop],
  1557309772: ['Priekules depo',15.25,-805.21,-.19868,fireStation],
  [gateHouse.i]: ['Zviedru vārti', gateHouse.x, gateHouse.z, gateHouse.turn, gate],
  659613528: ['Priekules luterāņu baznīca', -188, -284.41, -.08, church],
  627762239: ['Pils tornītis', -322.28, 27.68, .025, watchtower],
  627441591: ['Priekules vidusskola', -416, 19, -.135, school],
  627441605: ['Kultūras nams', -44, -515, -.669, cultureHouse],
  627441600: ['Priekules dome', 78.22, -977.5, -.199, townHall],
  198035673: ['Priekules stacija', 438.36, -438.07, -.449, station]
};

// Finish maps shared by all the buildings. Distances are
// measured in metres and the same mapping is used on details and façades.
let finishes;
// Metres that one repeat of the picture covers, in the order of the finishes. Worn plaster has
// a picture of its own except on strong computers, where the wall itself can age.
const METRES=ultra?[6,TILES,BRICKS,1.8,1,6,6]:[6,4,2.4,1.8,1,6.86,6];
const DARK=1; // alpha of a pane that never lights up, the numbers of the others end at 254/255
const fine=!light&&!medium;
// Painted and galvanized sheet: roofs, gutters, railings. It shines at a low angle and has no grain.
const sheets=new Set([slate,iron,0x333e4b,0x525b65,0x67696b,0x6a7680,0x49535a,0x454444,0x798188,0x57504a,0x2c2927,0x54413b,0x53302f,0x6d6259,0xa7a59e,0x8f8d86,0x32353a,0x6a6e70,0x754133,0x43251e]);
function materials() {
  if(finishes) return finishes;
  const N=512;
  const buffers=Array.from({length:6},()=>new Uint8Array(N*N*4));
  let seed=1987;
  const field=new Float32Array(N*N);
  for(let i=0;i<field.length;i++){seed=Math.imul(seed,1664525)+1013904223|0;field[i]=(seed>>>0)/4294967296}
  const at=(x,y,n)=>field[(x&(n-1))+N*(y&(n-1))];
  /**
   * Smooth noise of n cells, repeated `times` along the row: `to` fills one row of it, y cells down. Between two rows
   * of cells only the share of each changes, so what lies along them is worked out once.
   */
  function noise(n,times=1) {
    const out=new Float64Array(N),along=(j,line)=>{
      for(let x=0;x<N;x++){const q=x/N*times*n,i=Math.floor(q),u=q-i;line[x]=at(i,j,n)*(1-u)+at(i+1,j,n)*u}
      return line;
    };
    let last=-1,above=new Float64Array(N),below=new Float64Array(N);
    return y=>{
      const j=Math.floor(y),v=y-j;
      if(j!==last){const free=above;above=j===last+1&&last>=0?below:along(j,below);below=along(j+1,free);last=j}
      for(let x=0;x<N;x++)out[x]=above[x]*(1-v)+below[x]*v-.5;
      return out;
    };
  }
  const fract=x=>x-Math.floor(x);
  function paint(k,i,value,warmth) {
    const p=buffers[k],r=value+warmth,b=value-warmth*1.35;
    p[i]=r>0?r<255?r:255:0;
    p[i+1]=value>0?value<255?value:255:0;
    p[i+2]=b>0?b<255?b:255:0;
    p[i+3]=255;
  }
  const noise4=noise(4),noise8=noise(8),noise16=noise(16),noise32=noise(32),noise64=noise(64),noise128=noise(128),streaks=noise(8,8),veins=noise(16,16);
  // What only depends on the column is worked out once.
  const column=f=>{const l=new Float64Array(N);for(let x=0;x<N;x++)l[x]=f(x/N);return l};
  const waveOf=column(u=>2*pi*fract(u*16)),bend=waveOf.map(w=>.046*Math.cos(w)),sine=waveOf.map(w=>Math.sin(w)*35),cosine=waveOf.map(w=>Math.cos(w)*20);
  const skyline=noise(8)(0),glow=column(u=>Math.sin(u*6*pi)*17);
  for(let y=0;y<N;y++){
   const v=y/N;
   const n4=noise4(v*4),n8=noise8(v*8),n16=noise16(v*16),n32=noise32(v*32),n64=noise64(v*64),n128=noise128(v*128),streaky=streaks(v*8),veined=veins(v*16);
   for(let x=0;x<N;x++){
    const u=x/N,i=(x+N*y)*4;
    seed=Math.imul(seed,1664525)+1013904223|0;
    const grain=((seed>>>0)/4294967296-.5)*36+n128[x]*31;
    const mottling=43*n4[x]+31*n16[x]+26*n64[x];
    const streak=streaky[x];
    paint(0,i,220+grain+mottling+20*streak,-mottling*.35);
    // Interlocking red clay pantiles, softly curved and shaded at each lap.
    const line=v*16+bend[x];
    const face=at(Math.floor(u*16),Math.floor(line),16)-.5;
    const lap=fract(line);
    const red=180+face*64+grain*.53+mottling*.75+sine[x]+cosine[x];
    paint(1,i,red*(lap<.05?1.19:lap>.93?.43:1-Math.pow(lap,5)*.24),face*26);
    // Half-brick bond on the observation tower and chimney stacks.
    const row=Math.floor(v*32), bx=u*8+(row%2)*.5;
    const fired=at(Math.floor(bx)%8,row,32)-.5;
    const mortar=fract(v*32)<.12||fract(bx)<.04;
    paint(2,i,mortar?248:190+grain+mottling+fired*60,mortar?-41:fired*32);
    const rings=Math.sin(u*2*pi*43+streak*8+veined[x]*2);
    paint(3,i,197+grain*.6+streak*48+rings*23+mottling*.9,streak*24);
    // Reflected tree line, sky and shadow below the window head.
    const canopy=.51+.23*skyline[x]+.22*n32[x]+grain*.002;
    const sky=173+mottling+glow[x];
    const value=(v>canopy?sky:76+mottling+grain)*Math.min(1,(1.02-v)*12);
    paint(4,i,value,v<canopy?14:0);
    const wear=1.1*n8[x]+n16[x]*.54+mottling/84+grain/145+streak*.32;
    const exposed=wear<-.54,edge=wear<-.45;
    paint(5,i,(exposed?138:edge?239:214)+grain*1.35+mottling+streak*36,
      exposed?-45:edge?-16:wear*9);
   }
  }
  finishes=buffers.map((data,k)=>{
    const map=handOver(new T.DataTexture(data,N,N));
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.generateMipmaps=true;
    map.magFilter=T.LinearFilter;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.anisotropy=4;
    map.needsUpdate=true;
    // Lime, tiles, brick, wood, glass, worn plaster.
    const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map});
    if(ultra&&k===0)return plasterFinish(material,METRES[0]);
    if(ultra&&k===1)return tileFinish(material);
    if(ultra&&k===2)return brickFinish(material);
    // Vertex alpha of a pane is its number, so that some rooms are lit in the evening.
    if(k===4)material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',litWindow('floor(vColor.a*255.+.5)/255.','step(vColor.a,.998)'))};
    return townFinish(material,k===4?{key:'landmark-glass',glass:'1.',tilt:'fract(vColor.a*7.3)'}:
      {key:'landmark'+k,depth:['.012','.045','.016','.014','0.','.018'][k],grime:k&&k!==5?'0.':'.22'});
  });
  finishes.push(townFinish(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:finishes[0].map}),{key:'landmark-sheet',metal:'.9',grime:'.12'}));
  return finishes;
}

// Bake tint and local transformations into one opaque mesh per landmark.
function kit() {
  const parts = [[],[],[],[],[],[],[]];
  const signs=[],walls=[],balls=new Map();
  let base = new T.Matrix4(),age=.14,asleep=false,serial=1;
  const random=()=>((serial=serial*16807%2147483647)/2147483647);
  /** How weathered the render is that follows, 0 fresh to 1 with the bricks showing. */
  const weathered=v=>{age=v};
  /** Nobody is in here in the evening. */
  const unlit=()=>{asleep=true};
  function label(text,x,y,z,w,h,bg,ink){
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=Math.round(512*h/w);
    const g=canvas.getContext('2d');
    g.fillStyle=bg;g.fillRect(0,0,512,canvas.height);
    g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
    g.font='bold '+Math.min(canvas.height*.71,90)+'px Segoe UI';
    const letters=bg==='transparent';
    if(letters){
      g.font='bold '+canvas.height*.78+'px sans-serif';
      g.shadowColor='#49291f';g.shadowOffsetX=3;g.shadowOffsetY=4;
    }
    g.fillText(text,256,canvas.height*.48,479);
    const map=handOver(new T.CanvasTexture(canvas));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const board=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map,transparent:letters,depthWrite:!letters}));
    board.position.set(x,y,z);board.applyMatrix4(base);signs.push(board);
  }
  /** A cloth flag whose upper corner at the staff is at (x,y,z). `turn` is the way it flies. */
  function flag(x,y,z,turn,options){
    const cloth=flagMesh(options);cloth.position.set(x,y,z);cloth.rotation.y=turn;
    cloth.updateMatrix();cloth.applyMatrix4(base);signs.push(cloth);
  }
  function local(x, z, angle, draw) {
    const saved = base;
    base = base.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(x, 0, z));
    draw();
    base = saved;
  }
  function put(g, color, x, y, z, rz = 0, rx = 0, ry = 0, as = -1) {
    const worn=color===ochre||color===faded||color===flaking;
    const finish=as>=0?as:worn?ultra?0:5:
      color===glass?4:color===clay||color===tiles?1:color===brick?2:
      (wood===color||boards.includes(color)||color===0x72442c)?3:fine&&sheets.has(color)?6:0;
    const {wall,picture}=g.userData,shades=g.attributes.shade,centre=new T.Vector3(x,y,z).applyMatrix4(base);
    const fract=v=>v-Math.floor(v),number=fract(Math.sin(centre.x*12.99+centre.y*78.23+centre.z*37.72)*43758.55);
    const cylinder=g.type==='CylinderGeometry'?g.parameters:null;
    if (g.index) g = g.toNonIndexed();
    // A prism has edges, only a round one is smooth.
    if(!g.attributes.normal||cylinder&&cylinder.radialSegments<=8&&cylinder.radiusBottom>1)g.computeVertexNormals();
    const p=g.attributes.position.array,n=g.attributes.normal.array,own=g.attributes.uv?.array,dark=shades?.array,count=p.length/3;
    const colors = new Float32Array(count * 4);
    const uv = new Float32Array(count * 2);
    const tint = new T.Color(color);
    const scale=METRES[finish];
    if(color===glass)g.computeBoundingBox();
    const plank=finish===3&&boards.includes(color);
    for (let i=0;i<count;i++) {
      const px=p[i*3], py=p[i*3+1], pz=p[i*3+2];
      let a=Math.abs(n[i*3])>Math.abs(n[i*3+2])?pz+z:px+x;
      let b=Math.abs(n[i*3+1])>.96?pz+z:py+y;
      if(cylinder) {
        a=own[i*2]*Math.ceil(cylinder.radiusBottom*2*pi/scale)*scale;
        b=py+y;
      } else if (finish===1) {
        // Along the slope, whatever its pitch.
        b=py/Math.max(.25,Math.sqrt(1-n[i*3+1]**2));
      } else if(plank) {
        a=py-.8*Math.abs(px);
        b=px;
      }
      if(picture){uv[i*2]=own[i*2];uv[i*2+1]=own[i*2+1]}
      else{uv[i*2]=a/scale;uv[i*2+1]=b/scale}
      // Dirt at the base, cool sky reflections on the upper panes.
      let shade=(finish===1?1.11:Math.min(1.04,.7+.19*Math.max(0,py+y)))*(dark?dark[i]:1),wear=wall?age:age*.6;
      if(wall) {
        const joined=wall.joined?.[(px>0)+2*(pz>0)];
        const corner=joined?9:Math.min(wall.w/2-Math.abs(px),wall.d/2-Math.abs(pz));
        const edge=Math.max(wall.w/2-Math.abs(px),wall.d/2-Math.abs(pz));
        if(corner<.01 && edge<.2) shade*=.83;
        if(py>wall.h/2-.21) shade*=.47;
        if(py<.87-wall.h/2&&!wall.raised) shade*=.69;
        // Rain and splashes wear the foot and the corners first.
        wear=Math.min(1,age+(py<.95-wall.h/2&&!wall.raised?.26:0)+(corner<.01?.14:0)+(py>wall.h/2-.6?.08:0));
      }
      if(color===glass) {
        const {min,max}=g.boundingBox;
        uv[i*2]=(px-min.x)/(max.x-min.x)*.59+.1+Math.cos(x+z)*.15;
        uv[i*2+1]=.025+.94*(py-min.y)/(max.y-min.y);
        const level=.76+.13*Math.cos(x*13+z*2)+px*.13;
        colors[i*4]=level*.19;
        colors[i*4+1]=level*.295;
        colors[i*4+2]=level*.37;
        colors[i*4+3]=asleep?DARK:Math.floor(number*255)/255;
      } else {
        colors[i*4]=tint.r*shade;
        colors[i*4+1]=tint.g*shade;
        colors[i*4+2]=tint.b*shade;
        colors[i*4+3]=wear;
      }
    }
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    g.setAttribute('color', new T.BufferAttribute(colors, 4));
    g.deleteAttribute('shade');
    g.boundingBox=null; // or it would be measured anew after each move
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z));
    g.applyMatrix4(base);
    parts[finish].push(g);
  }
  function box(x, y, z, w, h, d, color, rz, rx) {
    put(plainBox(w, h, d), color, x, y, z, rz, rx);
  }
  function drum(x, y, z, r, h, color, top = r, n = 16, ry = 0) {
    put(new T.CylinderGeometry(top, r, h, n), color, x, y, z, 0, 0, ry);
  }
  function ball(x, y, z, r, color) {
    // Many flowers and knobs have the same size. Each gets a copy of its own, because put() moves the corners.
    let g,made=balls.get(r);
    if(made){g=new T.BufferGeometry();for(const [name,list,size] of made)g.setAttribute(name,new T.BufferAttribute(list.slice(),size))}
    else{
      g=new T.IcosahedronGeometry(r, fine&&r>.14?3:1);
      balls.set(r,Object.entries(g.attributes).map(([name,a])=>[name,a.array.slice(),a.itemSize]));
    }
    put(g, color, x, y, z);
  }
  /** Rounded limb or bar from one point to another, thicker or thinner towards the end. */
  function limb([a,b,c],[d,e,f],r,color,end=r,n=10,as=-1){
    const from=new T.Vector3(a,b,c),way=new T.Vector3(d,e,f).sub(from),g=new T.CylinderGeometry(end,r,way.length(),n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),way.clone().normalize()));
    from.addScaledVector(way,.5);put(g,color,from.x,from.y,from.z,0,0,0,as);
  }
  function shape(points, color, x, y, z, depth) {
    const s = new T.Shape(points.map(([a,b]) => new T.Vector2(a,b)));
    put(new T.ExtrudeGeometry(s, {depth, bevelEnabled:false}), color, x,y,z);
  }
  function arch(x,y,z,w,h,color,depth=.055) {
    const r=w/2, pts=[[-r,0],[r,0]];
    for(let i=0;i<=16;i++) pts.push([r*Math.cos(i*pi/16),h-r+r*Math.sin(i*pi/16)]);
    shape(pts,color,x,y,z,depth);
  }
  // --- walls with real openings -----------------------------------------
  // A wall is kept until the end. Every window that is set into it cuts its own hole
  // and gets a reveal, so the frame stands back and the wall throws a shadow on it.
  /** Upright box between `foot` and `foot+h` whose four sides can be cut. */
  function wall(x,z,w,d,h,color,foot=0){
    walls.push({frame:base.clone().multiply(new T.Matrix4().setPosition(x,foot,z)),w,d,h,color,age,raised:foot>.6,holes:[[],[],[],[]]});
  }
  const rise=(q,t)=>q.round?q.w/2*(1-Math.sqrt(Math.max(0,1-t*t))):q.rise*t*t;
  /**
   * Cuts an opening w by h with its sill in (x,y) on the wall near z. Returns the z of the wall's face and
   * of the back of the reveal in the caller's frame, or null where there is no such wall. `rise` is
   * the height of a segmental head, `round` a full half circle.
   */
  function cut(x,y,z,w,h,{deep=.15,rise=0,round=false}={}){
    // Phones keep the flat walls with the windows on them.
    if(!fine)return null;
    const middle=new T.Vector3(x,y+h/2,z).applyMatrix4(base),out=new T.Vector3(0,0,1).transformDirection(base);
    for(const q of walls){
      const inside=q.frame.clone().invert(),p=middle.clone().applyMatrix4(inside),n=out.clone().transformDirection(inside);
      const side=n.z>.99?0:n.x>.99?1:n.z<-.99?2:n.x<-.99?3:-1;
      if(side<0)continue;
      const off=side===0?p.z-q.d/2:side===1?p.x-q.w/2:side===2?-p.z-q.d/2:-p.x-q.w/2;
      const u=[p.x,-p.z,-p.x,p.z][side],width=side%2?q.d:q.w,v=p.y-h/2;
      if(Math.abs(off)>.17||Math.abs(u)+w/2>width/2-.12||v<.02||v+h>q.h-.1)continue;
      if(q.holes[side].some(o=>Math.abs(o.u-u)<(o.w+w)/2+.05&&v<o.v+o.h+.05&&o.v<v+h+.05))continue;
      q.holes[side].push({u,v,w,h,deep,rise,round});
      return {face:z-off,back:z-off-deep};
    }
    return null;
  }
  function raise({frame,w,d,h,color,age:worn,raised,holes}){
    const saved=base,before=age;base=frame;age=worn;
    // No corner shows where the next part of the same house carries on in line.
    const joined=[0,1,2,3].map(k=>{
      const p=new T.Vector3((k&1?1:-1)*(w/2+.12),0,(k&2?1:-1)*(d/2-.12)).applyMatrix4(frame);
      return walls.some(o=>{if(o.frame===frame)return false;const q=p.clone().applyMatrix4(o.frame.clone().invert());return Math.abs(q.x)<o.w/2&&Math.abs(q.z)<o.d/2});
    });
    const at=[],norm=[],toneAt=[];
    for(let side=0;side<4;side++){
      const width=side%2?d:w,depth=(side%2?w:d)/2,cos=[1,0,-1,0][side],sin=[0,1,0,-1][side];
      // u to the right along the face, v up and n outwards.
      const vertex=(u,v,n,nu,nv,nn,k)=>{at.push(u*cos+n*sin,v,n*cos-u*sin);norm.push(nu*cos+nn*sin,nv,nn*cos-nu*sin);toneAt.push(k)};
      const quad=(a,b,c,e,nu,nv,nn,ka=1,kb=1,kc=1,ke=1)=>{
        for(const [q,k] of [[a,ka],[b,kb],[c,kc],[a,ka],[c,kc],[e,ke]])vertex(q[0],q[1],q[2],nu,nv,nn,k);
      };
      const lines=(from,to,extra)=>[from,to,...extra].filter(v=>v>=from&&v<=to).sort((a,b)=>a-b).filter((v,i,l)=>!i||v-l[i-1]>1e-4);
      const list=holes[side];
      const us=lines(-width/2,width/2,[-width/2+.56,width/2-.56,...list.flatMap(o=>[o.u-o.w/2,o.u+o.w/2])]);
      const vs=lines(0,h,[.8,h-.56,h-.2,...list.flatMap(o=>[o.v,o.v+o.h])]);
      for(let i=1;i<us.length;i++)for(let j=1;j<vs.length;j++){
        const a=us[i-1],b=us[i],c=vs[j-1],e=vs[j],mu=(a+b)/2,mv=(c+e)/2;
        if(list.some(o=>Math.abs(mu-o.u)<o.w/2&&mv>o.v&&mv<o.v+o.h))continue;
        quad([a,c,depth],[b,c,depth],[b,e,depth],[a,e,depth],0,0,1);
      }
      for(const o of list){
        const l=o.u-o.w/2,r=o.u+o.w/2,top=o.v+o.h,back=depth-o.deep,steps=o.round||o.rise?fine?14:8:1,near=.82,far=.55;
        const head=t=>top-rise(o,t),foot=head(1);
        quad([l,o.v,depth],[l,o.v,back],[l,foot,back],[l,foot,depth],1,0,0,near,far,far,near);
        quad([r,o.v,back],[r,o.v,depth],[r,foot,depth],[r,foot,back],-1,0,0,far,near,near,far);
        quad([l,o.v,depth],[r,o.v,depth],[r,o.v,back],[l,o.v,back],0,1,0,near,near,far,far);
        for(let i=0;i<steps;i++){
          const a=-1+2*i/steps,b=-1+2*(i+1)/steps,ua=o.u+a*o.w/2,ub=o.u+b*o.w/2,va=head(a),vb=head(b);
          if(steps>1)quad([ua,va,depth],[ub,vb,depth],[ub,top,depth],[ua,top,depth],0,0,1);
          const len=Math.hypot(ub-ua,vb-va)||1;
          quad([ua,va,back],[ub,vb,back],[ub,vb,depth],[ua,va,depth],(vb-va)/len,-(ub-ua)/len,0,far*.9,far*.9,near*.9,near*.9);
        }
      }
    }
    const g=new T.BufferGeometry(),half=h/2;
    for(let i=1;i<at.length;i+=3)at[i]-=half;
    g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    g.setAttribute('shade',new T.Float32BufferAttribute(toneAt,1));
    g.userData.wall={w,h,d,raised,joined};
    put(g,color,0,half,0);
    base=saved;age=before;
  }
  /** A moulding swept round a rectangle, mitred at the corners. `profile` lists [out,up] from the bottom. */
  function ring(x,y,z,w,d,profile,color){
    const at=[],shade=[];
    for(let i=1;i<profile.length;i++){
      const [a,b]=profile[i-1],[c,e]=profile[i];
      // The underside lies in the shade of the moulding itself.
      const dark=e-b<Math.abs(c-a)*.6&&c>a?.62:e-b<Math.abs(c-a)*2&&c>a?.82:1;
      for(let s=0;s<4;s++){
        const p=(out,up,t)=>{const X=w/2+out,Z=d/2+out,[px,pz]=[[-X,Z],[X,Z],[X,-Z],[-X,-Z]][(s+t)%4];return [px,up,pz]};
        const l=p(a,b,0),r=p(a,b,1),m=p(c,e,1),n=p(c,e,0);
        at.push(...l,...r,...m,...l,...m,...n);for(let k=0;k<6;k++)shade.push(dark);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('shade',new T.Float32BufferAttribute(shade,1));
    put(g,color,x,y,z);
  }
  /** A dressed stone with its front edges taken off, its back at z. */
  function ashlarBlock(x,y,z,w,h,d,color,rz=0,edge=.022){
    if(!fine)return box(x,y,z+d/2,w,h,d,color,rz);
    const a=w/2,b=h/2,i=a-edge,j=b-edge,f=d-edge,at=[];
    const quad=(...p)=>{for(const k of [0,1,2,0,2,3])at.push(...p[k])};
    quad([-i,-j,d],[i,-j,d],[i,j,d],[-i,j,d]);
    const outer=[[-a,-b],[a,-b],[a,b],[-a,b]],inner=[[-i,-j],[i,-j],[i,j],[-i,j]];
    for(let k=0;k<4;k++){
      const n=(k+1)%4,o=outer[k],q=outer[n];
      quad([...o,f],[...q,f],[...inner[n],d],[...inner[k],d]);quad([...o,0],[...q,0],[...q,f],[...o,f]);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));
    put(g,color,x,y,z,rz);
  }
  /** Flat band round an opening, standing `out` proud of the wall at z. */
  function surround(x,y,z,w,h,band,out,color,{round=false,rise:up=0,foot=0}={}){
    if(!round&&!up){
      for(const s of side)box(x+s*(w/2+band/2),y+h/2-foot/2,z+out/2,band,h+foot,out,color);
      box(x,y+h+band/2,z+out/2,w+band*2,band,out,color);
      return;
    }
    const outer=[],inner=[],n=fine?18:10,r=w/2;
    for(let i=0;i<=n;i++){
      const t=-1+2*i/n,c=-Math.cos(i*pi/n),e=Math.sin(i*pi/n);
      inner.push(round?[r*c,h-r+r*e]:[t*r,h-up*t*t]);
      outer.push(round?[(r+band)*c,h-r+(r+band)*e]:[t*(r+band),h+band-up*t*t]);
    }
    shape([[-w/2,-foot],...inner,[w/2,-foot],[w/2+band,-foot],...outer.reverse(),[-w/2-band,-foot]],color,x,y,z,out);
  }
  function window(x,y,z,w,h,rounded=false,bars=1) {
    const seat=cut(x,y,z,w,h,{round:rounded});
    if(seat)return recessed(x,y,seat,w,h,rounded,bars);
    const rim=.13, mid=y+h/2;
    if (rounded) {
      arch(x,y-rim,z-.04,w+rim*2,h+rim*2,0xa39a8b,.095);
      arch(x,y,z+.04,w,h,glass);
    } else {
      box(x,mid,z,w+rim*2,h+rim*2,.073,0x9e9482);
      box(x,mid,z+.044,w+.12,h+.12,.041,iron);
      box(x,mid,z+.069,w,h,.048,glass);
      for (const s of side) {
        box(x+s*(w/2+.065),mid,z+.093,.106,h+.245,.148,chalk);
        box(x,y+h/2+s*(h/2+.065),z+.099,w+.19,.106,.133,chalk);
      }
      box(x,y+h+.13,z+.051,w+.38,.083,.237,lime);
    }
    box(x,y-.148,z+.037,w+.24,.105,.17,0x998e7c);
    box(x,y-.07,z+.102,w+.37,.11,.364,sill);
    for (let i=1;i<=bars;i++) {
      const offset=(i/(bars+1)-.5)*w;
      const cut=rounded?w*.5-Math.sqrt(w*w*.25-offset*offset):0;
      box(x+offset,mid-cut/2,z+.11,.055,h-cut,.07,rounded?stone:lime);
    }
    for(let i=1;i<=(rounded?3:1);i++) box(x,y+h*(rounded?i/4:.67),z+.121,w,.058,.07,rounded?stone:lime);
  }
  /** Casement at the back of its reveal, with a surround on the wall and a sill that carries the rain off. */
  function recessed(x,y,{face,back},w,h,rounded,bars){
    const mid=y+h/2,paint=rounded?stone:lime,b=.065;
    if(rounded){
      surround(x,y,face,w,h,.13,.035,0xb3aa9b,{round:true});
      arch(x,y,back,w,h,glass,.02);
      surround(x,y,back,w-b*2,h-b,b+.004,.062,paint,{round:true});
      box(x,y+b/2,back+.034,w,b,.062,paint);
    }else{
      surround(x,y,face,w,h,.12,.03,chalk);
      ring(x,y+h+.12,face,w+.26,.03,[[0,0],[.03,.02],[.05,.055],[.085,.07],[.085,.115],[0,.14]],lime);
      box(x,mid,back+.012,w,h,.02,glass);
      for(const s of side){
        box(x+s*(w/2-b/2),mid,back+.036,b,h,.064,chalk);
        box(x,mid+s*(h/2-b/2),back+.036,w-b*2,b,.064,chalk);
      }
    }
    for(let i=1;i<=bars;i++){
      const u=(i/(bars+1)-.5)*w,drop=rounded?w*.5-Math.sqrt(w*w*.25-u*u):0;
      box(x+u,mid-drop/2,back+.045,rounded?.05:.072,h-drop,.068,paint);
    }
    for(let i=1;i<=(rounded?3:1);i++)box(x,y+h*(rounded?i/4:.67),back+.045,w-.02,.045,.062,paint);
    // Sheet sill with a turned down edge.
    const out=.075,run=face-back+out;
    box(x,y+.012,back+run/2,w+.10,.02,run,0xa7a59e,0,.09);
    box(x,y-.022,face+out,w+.10,.055,.014,0x8f8d86);
    box(x,y-.10,face+.03,w+.24,.10,.09,sill);
  }
  /** Standing seams of a sheet roof, cut off along the hips. */
  function seams(x,y,z,w,d,rise,hip,color){
    const r=d/2,half=w/2,pitch=.62;
    for(const s of side){
      for(let i=-Math.floor((half-.05)/pitch);i<=(half-.05)/pitch;i++){
        const u=pitch*i,k=hip?Math.min(1,(half-Math.abs(u))/hip):1;
        if(k>.05)put(plainBox(.026,.036,k*Math.hypot(rise,r)),color,x+u,y+rise*k/2+.016,z+s*r*(1-k/2),0,s*Math.atan2(rise,r),0,6);
      }
      if(hip)for(let i=-Math.floor((r-.05)/pitch);i<=(r-.05)/pitch;i++){
        const v=i*pitch,k=1-Math.abs(v)/r;
        if(k>.05)put(plainBox(k*Math.hypot(hip,rise),.036,.026),color,x+s*(half-hip*k/2),y+rise*k/2+.016,z+v,-s*Math.atan2(rise,hip),0,0,6);
      }
    }
  }
  function roof(x,y,z,w,d,rise,color,hip=0,plain=false) {
    const a=w/2,b=d/2;
    box(x,y-.07,z,w,.16,d,0x514139);
    box(x,y-.15,z,w-.25,.12,d-.25,0x80695b);
    const vertices=[[-a,0,b],[a,0,b],[a,0,-b],[-a,0,-b],[-a+hip,rise,0],[a-hip,rise,0]];
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(
      [0,1,5,0,5,4,2,3,4,2,4,5,3,0,4,1,2,5].flatMap(i=>vertices[i]),3));
    const tiled=color===clay||color===tiles;
    put(g,color,x,y,z,0,0,0,tiled?1:fine?6:0);
    if(tiled||!fine)box(x,y+rise,z,w-hip*2+.06,.13,.19,color);
    else{
      put(new T.CylinderGeometry(.075,.075,w-hip*2+.06,8),color,x,y+rise-.01,z,pi/2,0,0,6);
      if(!plain){seams(x,y,z,w,d,rise,hip,new T.Color(color).multiplyScalar(.82).getHex());gutter(x,y-.03,z,w-.05,d-.05)}
    }
    // Rounded caps along ridge and hips.
    if (color===clay||color===tiles) {
      const dark=color!==clay;
      const ridge=w-hip*2;
      if(fine){
        const v=(...p)=>new T.Vector3(x+p[0],y+p[1],z+p[2]),r=ridge/2;
        capped(v(-r,rise+.02,0),v(r,rise+.02,0),color);
        for(const s of side)for(const t of side)capped(v(t*a,.03,s*b),v(t*r,rise+.02,0),color);
        const corners=[v(-a,0,b),v(a,0,b),v(a,0,-b),v(-a,0,-b)];
        if(ultra)for(let i=0;i<4;i++)if(hip||!(i%2))firstCourse(corners[i],corners[(i+1)%4],i%2?v(i===1?a-hip:hip-a,rise,0):null,rise,b,color);
        gutter(x,y-.02,z,w,d);
        return;
      }
      const tube=(p,q,r,c)=>{
        const delta=q.clone().sub(p);
        const g=new T.CylinderGeometry(r,r,delta.length(),8);
        g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));
        const mid=p.clone().lerp(q,.5);
        put(g,c,mid.x,mid.y,mid.z);
      };
      tube(new T.Vector3(x-ridge/2,y+rise,z),new T.Vector3(x+ridge/2,y+rise,z),.14,dark?0x5d3f33:0xb35a3c);
      for(const s of side) {
        tube(new T.Vector3(x-a,y-.073,z+s*b),new T.Vector3(x+a,y-.073,z+s*b),.105,0x594f4b);
        for(const t of side) {
          tube(new T.Vector3(x+t*a,y,z+s*b),new T.Vector3(x+t*ridge/2,y+rise,z),.123,dark?0x5d3f33:0xb55a39);
        }
      }
    }
  }
  /** Half-round caps bedded one over the other from p up to q. */
  function capped(p,q,color){
    const way=q.clone().sub(p),long=way.length(),n=Math.max(1,Math.round(long/.33)),step=long/n;way.normalize();
    const over=new T.Vector3(0,1,0).addScaledVector(way,-way.y).normalize(),across=new T.Vector3().crossVectors(way,over);
    const arc=6,tint=new T.Color();
    for(let k=0;k<n;k++){
      const at=[],uv=[],shade=[],shift=(random()-.5)*.018,lift=(random()-.5)*.014,column=Math.floor(random()*16),row=Math.floor(random()*12);
      // Wide at the foot, narrow where the next one covers it.
      const spot=(i,e)=>{
        const an=pi*(i/arc*1.08-.04),r=e?.112:.135,s=(k+(e?1.16:0))*step;
        return p.clone().addScaledVector(way,s).addScaledVector(across,Math.cos(an)*r+shift).addScaledVector(over,Math.sin(an)*r-.035+lift+(e?.0:.018));
      };
      const point=(i,e,dark=1)=>{at.push(...spot(i,e).toArray());uv.push((column+.12+.76*i/arc)/16,(row+(e?.9:.12))/12.8);shade.push(dark)};
      for(let i=0;i<arc;i++){
        point(i,0);point(i+1,0);point(i+1,1,.8);point(i,0);point(i+1,1,.8);point(i,1,.8);
        // The open end, bedded in mortar.
        const c=p.clone().addScaledVector(way,k*step+.012).addScaledVector(over,-.04),f=spot(i+1,0),e=spot(i,0);
        for(const q of [e,c,f]){at.push(...q.toArray());uv.push((column+.5)/16,(row+.05)/12.8);shade.push(.42)}
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setAttribute('shade',new T.Float32BufferAttribute(shade,1));g.userData.picture=true;
      put(g,tint.setHex(color).multiplyScalar(.86+random()*.34).getHex(),0,0,0,0,0,0,1);
    }
  }
  /** The lowest course of pantiles, whose waves stand out against the sky along the eaves. */
  function firstCourse(a,b,top,rise,half,color){
    const way=b.clone().sub(a),long=way.length(),n=Math.round(long/(METRES[1]/16)),step=long/n;way.normalize();
    const mid=a.clone().lerp(b,.5),up=(top||new T.Vector3(mid.x,mid.y+rise,mid.z).addScaledVector(new T.Vector3().crossVectors(new T.Vector3(0,1,0),way),half)).clone().sub(mid);
    up.addScaledVector(way,-up.dot(way)).normalize();
    const out=new T.Vector3().crossVectors(way,up);if(out.y<0)out.negate();
    const at=[],uv=[],shade=[],wave=5,tint=[];
    for(let k=0;k<n;k++){
      const slip=(random()-.5)*.022,lift=random()*.008,column=k%16,row=Math.floor(random()*12);
      const spot=(i,e)=>{
        const t=i/wave,h=.020+.026*Math.sin(2*pi*(t-.12))+lift;
        return a.clone().addScaledVector(way,(k+t)*step).addScaledVector(up,e?.36:-.075+slip).addScaledVector(out,e?h*.35:h+.012);
      };
      const point=(q,u,v,s)=>{at.push(q.x,q.y,q.z);uv.push(u,v);shade.push(s)};
      for(let i=0;i<wave;i++){
        const p=spot(i,0),q=spot(i+1,0),r=spot(i+1,1),s=spot(i,1),u=(column+.04+.92*i/wave)/16,w=(column+.04+.92*(i+1)/wave)/16,v=(row+.1)/12.8,e=(row+.95)/12.8;
        point(p,u,v,1);point(q,w,v,1);point(r,w,e,.85);point(p,u,v,1);point(r,w,e,.85);point(s,u,e,.85);
        const d=o=>o.clone().addScaledVector(out,-.019).addScaledVector(up,.004);
        point(d(p),u,v,.45);point(d(q),w,v,.45);point(q,w,v,.7);point(d(p),u,v,.45);point(q,w,v,.7);point(p,u,v,.7);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('shade',new T.Float32BufferAttribute(shade,1));g.userData.picture=true;
    put(g,color,0,0,0,0,0,0,1);
  }
  /** Half-round sheet gutter round the eaves. */
  function gutter(x,y,z,w,d){
    const r=.075,profile=[];
    for(let i=0;i<=5;i++){const a=pi*(1+i/5);profile.push([r+.03+r*Math.cos(a),-.02+r*Math.sin(a)])}
    ring(x,y,z,w,d,profile,0x57504a);
    ring(x,y,z,w,d,[...profile].reverse().map(([a,b])=>[a,b+.006]),0x2c2927);
  }
  const eaves=[[0,-.33],[.035,-.32],[.04,-.27],[.075,-.25],[.10,-.17],[.105,-.13],[.135,-.12],[.14,-.045],[.105,-.04]];
  const plinth=[[.075,-.09],[.095,-.08],[.10,-.02],[.03,.05],[0,.055]];
  function block(x,z,w,d,h,color,baseDepth=1.71) {
    wall(x,z,w,d,h,color);
    box(x,(.47-baseDepth)/2,z,w+.14,baseDepth+.47,d+.14,stone);
    ring(x,.52,z,w,d,plinth,sill);
    ring(x,h,z,w,d,eaves,lime);
  }
  function finish() {
    for(const w of walls)raise(w);
    const g=mergeGeometries(parts.flat(),false);
    let start=0;
    parts.forEach((batch,idx)=>{
      const count=batch.reduce((n,part)=>n+part.attributes.position.count,0);
      if(count) g.addGroup(start,count,idx);
      start+=count;
    });
    const mesh=new T.Mesh(g,materials());
    for(const sign of signs)mesh.add(sign);
    mesh.castShadow=mesh.receiveShadow=true;
    return mesh;
  }
  return {local,put,box,drum,ball,limb,shape,arch,window,roof,seams,block,wall,cut,ring,surround,ashlarBlock,weathered,unlit,flag,label,finish,add:mesh=>signs.push(mesh)};
}

// Galvenā 6. The L-shaped footprint comes from the current survey map.
// The three dark glazed doors, red portal and long brick return are visible
// in the LSM reports of 1 June 2023 and 15 March 2024.
function fireStation({local,box,drum}){
  const rail=0x32353a,alu=0x6a6e70,red=0xc9362e,cement=0xbebdb8;
  const volume=(a,b,c,d,h,color)=>{
    const x=(a+c)*.5,z=(b+d)*.5,w=c-a,t=d-b;
    box(x,h*.5,z,w,h,t,color);
    box(x,-.56,z,w+.06,2.77,t+.06,0xaba8a4);
    box(x,h+.03,z,w+.18,.135,t+.18,rail);
    box(x,h-.087,z,w+.04,.08,t+.04,alu);
  };
  volume(.1,0,9.28,33.45,5.08,brick);
  volume(9.25,26.75,27.04,33.45,5.08,brick);
  volume(9.22,10.96,26.47,26.87,7.46,cement);
  const panes=(x,z,w,y=1.36,h=1.42,n=3)=>{
    box(x,y+h/2,z,w+.18,h+.2,.09,rail);
    for(let i=0;i<n;i++){
      const u=x-w/2+(i+.5)*w/n;
      box(u,y+h/2,z,w/n-.065,h,.106,glass);
      for(let j=0;j<7;j++)box(u,y+.08+j*.147,z-.06,w/n-.07,.014,.019,alu);
    }
    box(x,y-.05,z-.04,w+.24,.062,.17,0x777576);
  };
  panes(3.12,-.045,4.52);
  panes(7.86,-.045,1.04,1.36,1.42,1);
  local(9.3,0,-pi/2,()=>panes(8.42,0,4.64));
  local(.064,0,pi/2,()=>{
    for(const z of [3.8,10.5,23.8,30.18])panes(-z,0,4.26);
    panes(-16.7,0,2.5,.08,2.62,2);
    box(-16.7,2.98,-.84,4.4,.155,1.85,rail);
  });
  local(27.1,33.52,pi,()=>{for(const x of [3.1,9.8,16.9,23.7])panes(x,0,4.45)});
  // Dark sectional doors with three rows of glazing, handles and a wicket.
  for(const [j,x] of [12.13,17.43,23.53].entries()){
    box(x,2.25,10.884,4.05,4.67,.17,0x191d21);
    box(x,2.22,10.782,3.8,4.45,.052,0x41444a);
    for(let k=1;k<=8;k++)box(x,k*.49,10.744,3.8,.035,.035,rail);
    for(let r=0;r<3;r++)for(let u=-2;u<=2;u++){
      box(x+u*.739,2.716+.487*r,10.735,.672,.42,.045,glass);
    }
    box(x-1.6,.93,10.706,.19,.05,.035,0x999899);
    if(j===0){
      for(const u of [-.54,.54])box(x-.59+u,1.03,10.68,.041,2.18,.065,0xb4afa8);
      box(x-.59,2.115,10.68,1.13,.047,.062,0xb4afa8);
    }
  }
  for(const x of [9.56,14.61,20.36,26.19]){
    box(x,3.65,10.946,.026,7.36,.06,0x828381);
    box(x,5.12,10.79,.084,.093,.37,rail);
    box(x,5.04,10.63,.43,.089,.2,0xf7f5ea);
  }
  box(17.92,5.96,10.34,17.38,.54,1.48,red);
  box(17.92,5.69,10.31,17.36,.061,1.41,0x8e2923);
  box(26.19,2.63,10.23,.56,6.69,1.23,red);
  for(const x of [.46,8.85]){
    drum(x,2.48,-.104,.068,5.06,rail);
    for(const y of [.44,2.36,4.4])drum(x,y,-.104,.094,.069,alu);
  }
  drum(26.6,3.18,11.31,.077,8.42,rail);
  for(const x of [7,7.94]){
    drum(x,.42,-.92,.055,1.46,rail);
    drum(x,.83,-.92,.058,.17,0xffbb27);
  }
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)
    box(11.9+i*2.85,7.77,14.5+3.45*j,2.7,.1,2.55,0x374963,0,.1);
}

function gate({local,put,limb,box,drum,ball,arch,shape,window,roof,block,wall:walling,cut,ring,ashlarBlock,weathered,label}) {
  // Local +Z looks out of the gate. The wing's inside corner and the
  // centreline of the arch are control points on the cadastral footprint.
  const ashlar=0xc6beb4,shadow=0x594e46,mortar=0x998e81,metal=0x454444;
  const wall=0xf1eee6, stud=0x9b9186;
  weathered(.30);
  // Two cars pass each other in the opening: a flattened arch, as high as the round one of the real gate.
  // `beside` puts what stands on either side of the arch as far from it as there.
  const jamb=opening.half, mid=opening.mid, spring=1.94, rise=1.97, more=WIDER/2, beside=(s,x)=>mid+s*(x+more);
  // Equal steps along the arch from the north side: the point and the way out of it.
  const bend=[[0,0]];
  for(let i=1;i<=400;i++){const a=i*pi/400,b=a-pi/400;bend.push([a,bend[i-1][1]+Math.hypot(jamb*(Math.cos(a)-Math.cos(b)),rise*(Math.sin(a)-Math.sin(b)))])}
  const curveAt=(t,out=0)=>{
    const want=t*bend[400][1],i=Math.max(1,bend.findIndex(q=>q[1]>=want-1e-9)),[a,m]=bend[i-1],[b,n]=bend[i],w=a+(b-a)*(want-m)/(n-m);
    const c=Math.cos(w),s=Math.sin(w),l=Math.hypot(rise*c,jamb*s),nx=rise*c/l,ny=jamb*s/l;
    return {x:jamb*c+nx*out,y:rise*s+ny*out,turn:Math.atan2(ny,nx)};
  };
  block(-6.085-WIDER,-5.05,8.23,10.5,8.34,wall);
  block(4.835,-5.05,5.73,10.5,8.34,wall);
  // Keep the driving corridor clear all the way to the courtyard.
  const curve=[[-jamb,spring],[-jamb,4.2],[jamb,4.2],[jamb,spring]];
  for(let i=1;i<40;i++){const q=curveAt(i/40);curve.push([q.x,spring+q.y])}
  shape(curve,wall,mid,0,-10.3,10.5);
  walling(mid,-5.05,jamb*2,10.5,8.34-4.2,wall,4.2);
  // A shaded vault with alternating courses and an open, folded gate.
  for(let i=0;i<26;i++){
    const p=curveAt(i/26),q=curveAt((i+1)/26);
    box(mid+(p.x+q.x)/2,spring+(p.y+q.y)/2,-5.08,Math.hypot(p.x-q.x,p.y-q.y)+.01,.028,10.47,i%3?0x8e8477:0x867c6e,Math.atan2(p.y-q.y,p.x-q.x));
  }
  for(const s of side){
    box(beside(s,1.976),.94,-5.04,.02,2,10.48,0x897d6d);
    for(let j=0;j<15;j++)box(beside(s,1.968),1.04,-.35-j*.191,.026,2.1,.187,boards[j%3]);
    for(const y of [.35,1.77])box(beside(s,1.946),y,-1.69,.044,.094,2.86,metal);
  }
  roof(-1.25-more,8.41,-5.05,18.75+WIDER,11.3,3.28,tiles,4.4);
  function chimney(x,z,h){
    box(x,h-.63,z,.58,1.36,.71,brick);
    for(const [dy,w,c] of [[-.19,.64,0x71382e],[-.08,.725,0x8c4c42],[.02,.764,0x5b3931]])
      put(new T.BoxGeometry(w,.095,w+.11),c,x,h+dy,z,0,0,0,2);
    box(x,h+.056,z,.48,.074,.53,iron);
  }
  for(const edge of [-2.46,2.46])chimney(mid+edge,-4.73,12.58);
  // Swept string course and main cornice. The coves catch the light and shade the wall below them.
  const course=[[0,-.17],[.05,-.165],[.066,-.10],[.118,-.085],[.146,-.045],[.146,.058],[.168,.075],[.19,.10],[.19,.152],[0,.215]];
  const cornice=[[0,-.62],[.052,-.612],[.066,-.548],[.092,-.533],[.108,-.47],[.15,-.442],[.15,-.352],[.182,-.336],[.192,-.268],[.232,-.226],[.262,-.196],[.262,-.112],[.286,-.098],[.286,-.03],[0,-.02]];
  function moulding(x,z,width,depth,mid,h){
    ring(x,mid,z,width,depth,course,ashlar);
    ring(x,h,z,width,depth,cornice,ashlar);
  }
  moulding(-1.25-more,-5.05,17.92+WIDER,10.5,4.18,8.34);
  function downpipe(x,y,z){
    drum(x,y/2,z,.06,y,0x54413b,.06,10);
    drum(x,y-.07,z,.079,.24,iron,.145,10);
    for(let h=.34;h<y;h+=1.85)drum(x,h,z,.075,.048,0x332f29,.075,10);
    box(x,.204,z+.103,.132,.137,.26,iron,0,.49);
  }
  downpipe(7.59,8.29,.43);
  downpipe(-6.24-WIDER,8.29,.43);
  function sash(x,y,z,w,h,panes){
    const seat=cut(x,y,z,w,h,{deep:.17}),mid=y+h*.5,face=seat?seat.face:z,back=seat?seat.back:z,paint=0xe6e2d4,f=.055;
    box(x,mid,back+.012,w,h,.02,glass);
    for(const s of side){
      box(x+s*(w-f)/2,mid,back+.045,f,h,.075,paint);
      box(x,mid+s*(h-f)/2,back+.045,w-f*2,f,.075,paint);
    }
    // Two leaves meet in the middle. Thin bars divide the panes.
    if(panes>1)box(x,mid,back+.06,.075,h-f,.07,paint);
    for(let i=1;i<panes;i++)if(i*2!==panes)box(x+(i/panes-.5)*w,mid,back+.045,.024,h-f,.045,paint);
    for(let j=1;j<=(panes===4?7:1);j++)box(x,y+h*(panes===4?j/8:.705),back+.045,w-f,panes===4&&j!==5?.022:.05,panes===4&&j!==5?.045:.068,paint);
    const run=face-back+.07;
    box(x,y+.014,back+run/2,w+.09,.018,run,0x6d6259,0,.10);
    box(x,y-.018,face+.07,w+.09,.05,.013,shadow);
  }
  function windowBox(x,y,z){
    if(festive)return;
    box(x,y,z,.91,.142,.248,0x684135);
    for(let j=0;j<13;j++){
      const u=x+(j-6)*.071;
      ball(u,y+.064*Math.sin(j*4),z+.122,.12,j%3?0x2e4926:0x586032);
      ball(u+.019,y+.05+.075*Math.cos(j*2.7),z+.183,.055,j%4?0xbb304c:0xed7893);
    }
  }
  sash(mid,5.53,.2,1.17,1.48,4);
  for(const s of side){
    const x=beside(s,2.96);
    // The small lookouts sit on baluster-shaped supports. Each has two
    // slits, a white cornice and a low, seamed metal cap.
    for(const [y,r,h,top,c] of [
      [.91,.515,2.06,.412,white],[1.84,.49,.108,.49,mortar],[1.98,.49,.18,.47,ashlar],
      [2.14,.55,.13,.54,sill],[2.24,.54,.07,.485,shadow],[2.39,.33,.23,.47,white],
      [3.26,.47,1.55,.38,wall],[4.12,.414,.126,.42,ashlar],[4.22,.46,.085,.45,mortar],
      [4.57,.284,.644,.246,white],[5.01,.26,.45,.975,white],[6.128,.975,1.79,1,wall],
      [7.03,1.024,.103,1.04,ashlar],[7.13,1.064,.113,1.083,white],[7.213,1.111,.079,1.11,shadow],
      [7.422,1.126,.395,.022,0x754133]
    ])drum(x,y,.155,r,h,c,top,24);
    for(let j=0;j<7;j++){
      const a=(j-3)*pi/7;
      local(x,.155,a,()=>box(0,7.44,.564,.033,.036,1.166,0x43251e,0,.338));
    }
    ball(x,7.65,.155,.05,metal);
    for(const a of [-.61,.61])local(x,.155,a,()=>{
      arch(0,6.654,.971,.164,.18,mortar,.032);
      arch(0,6.66,.998,.087,.138,0x4d4641,.035);
    });
    // The right recess is empty. Both grilles sit high inside the niches.
    const u=beside(s,4.28);
    arch(u,.32,.196,1.147,2.659,0xb8afa3,.05);
    arch(u,.355,.243,1.022,2.54,0xd6cfc3,.044);
    arch(u,2.211,.29,.88,.665,0x342b28,.024);
    for(let j=-3;j<=3;j++)box(u+.12*j,2.476,.33,.024,.52-.014*j*j,.029,stud);
    for(const j of [0,1,2])box(u,2.284+j*.19,.34,.861-.03*j,.023,.024,stud);
    box(u,.29,.412,1.1,.28,.45,mortar);
    sash(beside(s,4.91),5.53,.2,1.12,1.5,4);
    windowBox(beside(s,4.91),5.38,.415);
  }
  shape([[-.115,.15],[.115,.15],[.115,-.057],[0,-.157],[-.115,-.057]],0x183354,6.821,3.319,.196,.03);
  for(const s of side)shape([[s*.106,.127],[0,.03],[s*.106,-.055]],0xe4e2d5,6.821,3.319,.225,.006);
  // Wooden guard on the left-hand side, with a raised sword.
  local(-4.27-WIDER,.684,0,()=>{
    // Carved from one trunk: soft rounded forms, the grain running up through them.
    const oak=0x5a4130,darker=0x46311f,c=(from,to,r,color,end)=>limb(from,to,r,color,end,fine?14:7,3),lump=(x,y,z,r,sx,sy,sz,color=oak)=>put(new T.IcosahedronGeometry(r,fine?3:+(r>.12)).scale(sx,sy,sz),color,x,y,z,0,0,0,3);
    drum(0,.39,0,.47,.16,0x3a322b,.45,18);drum(0,.475,0,.40,.03,0x51463b,.39,18);
    for(const s of side){
      c([s*.13,.49,.02],[s*.135,.86,0],.095,darker,.112);          // boots
      lump(s*.14,.535,.10,.10,1.05,.62,1.75,darker);
      drum(s*.135,.87,0,.128,.075,darker,.135,14);
      c([s*.135,.88,0],[s*.115,1.12,0],.118,oak,.14);              // breeches
    }
    c([0,1.02,0],[0,1.33,0],.315,oak,.235);                          // skirts of the coat
    c([0,1.33,0],[0,1.66,0],.232,oak,.262);
    lump(0,1.665,0,.262,1.06,.46,.92);
    drum(0,1.325,0,.247,.075,0x2f2118,.243,16);
    box(0,1.325,.246,.11,.085,.02,0xa9874a);
    for(let i=0;i<4;i++)ball(0,1.42+i*.075,.238+.006*i,.017,0xa9874a);
    for(const s of side)limb([s*.235,1.70,.03],[-s*.12,1.35,.215],.030,0x3a2819,.030,6,3); // crossed belts
    c([.25,1.67,0],[.385,1.42,.02],.092,oak,.080);c([.385,1.42,.02],[.17,1.335,.22],.078,oak,.062);lump(.15,1.33,.235,.062,1.1,.9,1,0x6b4a36);
    c([-.25,1.67,0],[-.47,1.50,.06],.092,oak,.080);c([-.47,1.50,.06],[-.545,1.785,.13],.076,oak,.060);lump(-.55,1.825,.135,.066,1,1.1,1,0x6b4a36);
    lump(0,1.875,.012,.135,.92,1.16,1,0x7a553d);                     // face, beard and nose
    lump(0,1.80,.07,.105,.95,1.0,.8,darker);lump(0,1.885,.145,.026,.8,1.3,1.1,0x7a553d);
    for(const s of side){lump(s*.047,1.918,.118,.015,1.2,.8,.7,0x1f1712);lump(s*.052,1.945,.115,.03,1.3,.4,.7,darker);lump(s*.05,1.845,.128,.035,1.5,.45,.7,darker)}
    drum(0,1.985,0,.262,.028,darker,.235,20);drum(0,2.055,0,.158,.135,darker,.128,18);lump(0,2.115,0,.13,1,.32,1,darker);
    box(-.555,1.945,.145,.27,.035,.05,0x4b4e4d,.06);
    shape([[-.592,1.96],[-.665,2.62],[-.618,2.79],[-.535,1.96]],0x767b7c,0,0,.13,.022);
    shape([[-.572,1.97],[-.638,2.62],[-.618,2.72],[-.553,1.97]],0x8b9091,0,0,.124,.034);
  });
  function portal(z,decorated){
    for(const s of side)for(let j=0;j<4;j++){
      const y=.228+j*.48;
      ashlarBlock(s*(2.276+more),y,z+.009,.619,.462,.17+.012*((j+(s>0))%2),white,0,.03);
      box(s*(2.286+more),y-.167,z+.203,.624,.091,.092,ashlar);
    }
    // Continuous pale arch with raised radial ribs and a carved keystone.
    const stones=15,point=(t,out)=>{const q=curveAt(t,out);return [q.x,q.y]};
    for(let i=0;i<stones;i++){
      // Separate wedges, no two standing out quite alike, with an open joint between them.
      const a=i/stones+.0015,b=(i+1)/stones-.0015,out=.139+.014*Math.sin(i*5.1),half=(a+b)/2;
      shape([point(a,0),point(a,.637),point(half,.642),point(b,.637),point(b,0),point(half,-.001)],white,0,spring,z,out-.024);
      shape([point(a+.003,.026),point(a+.003,.613),point(half,.618),point(b-.003,.613),point(b-.003,.026),point(half,.026)],white,0,spring,z+out-.026,.026);
    }
    for(let i=0;i<=stones;i++){
      const t=i/stones,reach=(i===7||i===8)?.57:.76,p=curveAt(t,.34),q=curveAt(t,.35);
      box(p.x,spring+p.y,z+.19,.146,reach,.138,ashlar,p.turn-pi/2);
      box(q.x,spring+q.y,z+.272,.057,reach,.04,mortar,q.turn-pi/2);
    }
    if(!decorated)return;
    shape([[-.5,.36],[-.367,-.24],[.367,-.24],[.5,.36]],ashlar,0,4.098,z+.12,.23);
    // Carved head: brow, cheeks, nose and an open mouth, with locks of hair on both sides.
    const carve=(x,y,out,r,sx,sy,sz,color=0xa89c8a)=>put(new T.IcosahedronGeometry(r,fine?3:+(r>.12)).scale(sx,sy,sz),color,x,y,z+out,0,0,0,0);
    carve(0,4.11,.36,.165,.92,1.14,.80);
    for(const s of side){
      for(let j=0;j<4;j++)carve(s*(.145+.018*Math.sin(j*2)),4.24-j*.082,.365,.058,1,.86,.9,0x8f8372);
      carve(s*.062,4.075,.452,.055,1.1,.95,.8);carve(s*.058,4.155,.473,.024,1.3,.65,.6,0x5a5044);
      carve(s*.06,4.19,.468,.045,1.35,.38,.8,0x9a8e7c);
    }
    carve(0,4.115,.505,.031,.85,1.6,1.1);carve(0,4.012,.468,.040,1.5,.55,.6,0x554b40);carve(0,3.968,.452,.046,1.2,.65,.8);
    // Moulded arc over the coat of arms. Draw as a single curved ribbon.
    for(const [y,w,d,c] of [[4.29,.165,.09,ashlar],[4.257,.047,.176,mortar],[4.366,.05,.156,sill]]){
      const edge=[];
      for(let j=-20;j<=20;j++){const x=j*(2.96+more)/20;edge.push([x,.92*(1-(j/20)**2)])}
      shape(edge.concat([...edge].reverse().map(([x,h])=>[x,h+w])),c,0,y,z+.092,d);
    }
    box(0,4.745,z+.263,1.182,.823,.21,ashlar);
    box(0,4.749,z+.382,1.04,.71,.094,0x736c5c);
    for(const s of side)shape([[-.173,.132],[.173,.132],[.136,-.082],[0,-.196],[-.136,-.082]],0x998e78,s*.208,4.678,z+.419,.051);
    label('1688',0,4.962,z+.442,.439,.132,'#726a59','#cdbfa4');
    // Helmet with its plume above the two shields.
    carve(0,5.245,.335,.135,1,1.05,.9,0x8d846f);box(0,5.232,z+.452,.15,.022,.02,0x40392f);
    for(let j=-2;j<=2;j++)carve(j*.052,5.395-Math.abs(j)*.03,.33,.055,.6,1.35,.7,0x9a907b);
  }
  local(mid,0,0,()=>portal(.231,true));
  local(mid,-10.3,pi,()=>{portal(.05,false);for(const s of side)for(const y of [1.32,5.51])window((4.7+more)*s,y,0,1.13,1.45)});
  for(const s of side)local(s===1?7.7:-10.2-WIDER,-5.05,s*pi/2,()=>{
    for(const x of [-2.4,2.4]){
      sash(x,5.53,0,1.049,1.48,4);
      windowBox(x,5.38,.212);
    }
    sash(0,1.331,0,.95,1.34,4);
  });
  // South wing, its two street entrances, side door and basement stair.
  local(-WIDER,0,0,()=>{
  block(-13.67,7.2,14.55,15.78,7.61,wall);
  roof(-13.67,7.68,7.2,15.3,16.54,3.26,tiles,5);
  moulding(-13.67,7.2,14.55,15.78,3.76,7.61);
  for(const x of [-16.41,-10.86])chimney(x,7.2,11.61);
  function stairs(x,z,canopy){
    local(x,z,0,()=>{
      box(0,2.012,.025,1.486,2.412,.157,shadow);
      box(0,1.99,.11,1.287,2.279,.11,wood);
      for(const s of side){
        for(const y of [1.47,2.507]){
          box(s*.278,y,.178,.49,.919,.051,0x391f19);
          box(s*.278,y,.207,.406,.817,.051,0x67352a);
        }
        for(let j=0;j<=4;j++)box(s*1.065,1.39-j*.163,.49+j*.305,.039,1.019,.039,metal);
        for(const h of [1.88,1.16])box(s*1.065,h-.327,1.1,.046,.048,1.456,metal,0,.491);
      }
      box(.428,1.981,.258,.147,.039,.045,0x9c8352);
      for(let j=0;j<5;j++){
        const h=.878-j*.163;
        box(0,h/2,.281+j*.313,2.226,h,.59,0x747272);
        box(0,h,.308+j*.313,2.247,.044,.586,0x969493);
      }
      if(canopy){
        for(let j=-5;j<=5;j++)box(j*.171,3.443-.009*j*j,.534,.186,.043,1.027,0x50443e,-j*.1);
        for(const s of side)box(.827*s,3.04,.463,.049,.044,.995,metal,0,-.594);
      }
    });
  }
  for(const x of [-20.67,-6.78])downpipe(x,7.68,15.28);
  local(-6.39,7.2,pi/2,()=>{
    for(const x of [-4.62,.06,4.76]){
      sash(x,4.89,.01,1.156,1.536,2);
      if(Math.abs(x)>4){
        sash(x,1.46,.01,1.11,1.337,2);
        for(let j=-3;j<=3;j++)box(x+j*.154,2.12,.139,.032,1.39,.045,metal);
      }else stairs(x,.01,true);
    }
    box(-6.517,2.048,.079,1.98,1.58,.116,0x594b40);
    box(-6.517,2.048,.146,1.847,1.45,.052,0xcec2a8);
    for(let i=0;i<12;i++){
      const x=-7.165+i%4*.43,y=1.612+Math.floor(i/4)*.437;
      box(x,y,.183,.372,.398,.018,i%5?0xfaf5e9:0x95afb6,.034*Math.cos(i));
      box(x,y+.086,.197,.263,.077,.013,i%3?0x827870:0x774734);
    }
    label('SKOLA  ↗',-6.562,3.286,.153,2.1,.391,'#173555','#fcfbf2');
  });
  local(-13.67,15.09,0,()=>{
    for(const x of [-4.62,-.08,4.48])sash(x,4.89,0,1.156,1.536,2);
    for(const x of [-4.62,4.48])stairs(x,0,false);
    sash(-.08,1.46,0,1.123,1.334,2);
  });
  local(-13.67,-.69,pi,()=>{for(const x of [-5,-2,2,5])for(const y of [1.23,4.89])window(x,y,0,1.09,1.26)});
  });
}

function church({local,box,drum,ball,arch,window,roof,block,put,unlit,weathered,ring,surround,cut}) {
  unlit();weathered(.12);
  block(1.2,.04,13.65,9.67,8.28,plaster);
  roof(1.2,8.36,.04,14.2,10.48,5.55,slate);
  // Polygonal apse and sacristy.
  drum(7.36,3.3,.04,4.7,9.84,lime,4.7,8,pi/8);
  drum(7.36,-.57,.04,4.78,2.23,stone,4.78,8,pi/8);
  drum(7.36,8.27,.04,4.86,.24,sill,4.94,8,pi/8);
  drum(7.36,11.11,.04,5.24,5.55,slate,.06,8,pi/8);
  // The sheets of the apse and of the spire are folded along every edge.
  const folds=(x,z,y0,r0,y1,r1,n,color)=>{
    for(let j=0;j<8*n;j++){
      const edge=j%n===0,a=pi/8+(Math.floor(j/n)+(j%n)/n)*pi/4,near=Math.cos(pi/8)/Math.cos(((j%n)/n-.5)*pi/4);
      const k=edge?1:near*1.004,len=Math.hypot(y1-y0,(r0-r1)*k)*(edge?1:.80);
      const at=edge?.5:.40,r=(r0+(r1-r0)*at)*k,w=edge?.06:.028;
      local(x,z,a,()=>put(new T.BoxGeometry(w,len,w),color,0,y0+(y1-y0)*at,r,0,-Math.atan2((r0-r1)*k,y1-y0),0,6));
    }
  };
  if(fine)folds(7.36,.04,8.335,5.24,13.885,.06,4,0x2f3944);
  for(const a of [pi/4,pi/2,3*pi/4])local(7.36,.04,a,()=>window(0,2.04,4.35,1.28,4.73,true,2));
  block(5.85,-6.79,4.23,4.27,5.36,lime);
  local(5.85,-8.93,pi,()=>window(0,1.43,0,1.27,2.2,true));
  roof(5.85,5.4,-6.79,4.85,4.89,2.3,slate,1.9);
  for(const s of side) local(1.2,.04,s===1?0:pi,()=>{
    for(const x of [-3.6,.89])window(x,2.22,4.84,1.76,4.12,true,3);
  });
  /** Sound opening of the belfry with sloping boards. */
  function louvre(x,y,z,w,h){
    const {face,back}=cut(x,y,z,w,h,{round:true,deep:.24})??{face:z,back:z};
    surround(x,y,face,w,h,.14,.05,chalk,{round:true});
    arch(x,y,back,w,h,0x1d1b19,.01);
    for(let j=0;j<Math.floor(h/.115)-1;j++){
      const v=.07+j*.115,over=v-(h-w/2),half=over>0?Math.sqrt(Math.max(0,w*w/4-over*over)):w/2;
      if(half>.06)box(x,y+v,back+.10,half*2,.016,.15,0x5d5348,0,.72);
    }
    box(x,y-.04,face+.05,w+.34,.09,.20,sill);
  }
  block(-8.98,.14,6.65,6.57,17.02,lime);
  for(let j=0;j<4;j++)local(-8.98,.14,j*pi/2,()=>{
    for (const y of [11.63,14.57]) louvre(0,y,3.33,.73,1.45);
    for (const x of [-3.11,3.11]) box(x,8.2,3.326,.29,16.57,.14,chalk);
    if(j===3) {
      // Stepped portal round a pair of boarded doors with long strap hinges.
      surround(0,.01,3.32,2.86,4.05,.24,.20,sill,{round:true});
      surround(0,.01,3.32,2.48,3.84,.21,.29,chalk,{round:true});
      arch(0,.02,3.40,2.48,3.84,0x2c1a14,.02);
      for(let i=0;i<12;i++){
        const x=-1.24+(i+.5)*2.48/12,top=3.84-1.24+Math.sqrt(1.24**2-(Math.abs(x)+.09)**2);
        box(x,.02+top/2,3.445,.196,top,.035,boards[(i*7+2)%3]);
      }
      box(0,1.93,3.475,.085,3.70,.045,boards[2]);
      for(const s of side)for(const y of [.62,2.35]){
        box(s*.72,y,3.475,.98,.075,.018,iron);ball(s*.27,y,3.48,.045,iron);
        for(const k of [.4,.7,1])ball(s*k,y,3.485,.016,0x67696b);
      }
      box(.13,1.28,3.50,.035,.23,.03,iron);
      // The hill falls away from the door: the flight goes on down to the grass.
      for(let i=0;i<7;i++){
        const top=.08-i*.17,z=3.62+i*.15;
        box(0,(top-1.75)/2,z,3.5+i*.006,top+1.75,.62+i*.30,stone);
        box(0,top-.02,z+.32+i*.15,3.54,.05,.05,0x9a928c);
      }
    }
    if(j!==1) {
      for(const [r,z,c] of [[.84,3.32,sill],[.65,3.43,glass]]) put(new T.CylinderGeometry(r,r,.13,20),c,0,6.32,z,0,pi/2);
      box(0,6.32,3.52,.064,1.29,.055,lime);
      box(0,6.32,3.52,1.29,.064,.055,lime);
    }
  });
  ring(-8.98,17.05,.14,6.65,6.57,[[0,-.62],[.05,-.6],[.06,-.5],[.13,-.44],[.17,-.33],[.25,-.29],[.25,-.13],[.31,-.1],[.31,0],[0,.01]],sill);
  ring(-8.98,10.72,.14,6.65,6.57,[[0,-.12],[.05,-.1],[.09,-.02],[.09,.06],[0,.13]],sill);
  drum(-8.98,18.34,.14,5.36,2.6,slate,3.39,4,pi/4);
  drum(-8.98,25.26,.14,3.48,11.4,0x333e4b,.08,8,pi/8);
  if(fine){folds(-8.98,.14,19.56,3.48,30.96,.08,3,0x28323d);ring(-8.98,17.05,.14,7.42,7.42,[[.05,-.01],[.17,-.03],[.17,.05],[0,.06]],0x28323d)}
  drum(-8.98,31.72,.14,.057,2.18,iron);
  ball(-8.98,31.14,.14,.28,gold);
  box(-8.98,32.13,.14,1.74,.095,.105,gold);
  box(-8.42,32.28,.14,.58,.37,.066,gold);
}

function watchtower({local,box,drum,ball,window,arch,flag,unlit}) {
  unlit();
  const layer=(y,r,h,c)=>drum(0,y,0,r,h,c,r,8,pi/8);
  layer(2.42,2.88,8.42,plaster);
  layer(-.52,2.99,2.01,stone);
  layer(6.56,2.98,.24,sill);
  layer(10.24,2.85,7.14,brick);
  layer(13.45,3.02,.37,0x783c31);
  layer(13.83,3.16,.41,brick);
  layer(14.03,3.2,.11,stone);
  for(let j=0;j<8;j++) local(0,0,j*pi/4,()=>{
    for(let i=-3;i<=3;i++)box(i*.301,6.42,2.707,.155,.31,.11,lime);
    for(const x of [-.82,.82]){
      box(x,14.46,2.74,.77,.89,.41,brick);
      box(x,14.96,2.74,.82,.13,.49,stone);
    }
    box(0,13.12,2.7,.3,.49,.21,0x763426);
    window(0,9.22,2.64,.52,2.66,true);
    if(j===2) {
      arch(0,3.61,2.65,1.2,2.47,wood,.09);
      box(0,3.54,3.29,1.88,.18,1.56,iron);
      for(let i=0;i<24;i++){
        const ang=.15+i*.132;
        local(0,0,ang,()=>{
          const top=3.55-i*.161;
          box(0,top,3.32,.48,.105,1.1,iron);
          box(0,top+.51,3.86,.046,1.04,.046,iron);
          box(0,top+1,3.86,.56,.065,.065,iron,-.29);
        });
      }
    } else if(j%2===0) window(0,3.87,2.67,.43,1.72,true);
  });
  drum(0,16.78,0,.074,5.73,iron);
  ball(0,19.7,0,.112,gold);
  flag(.075,19.52,0,0,{w:3,h:1.5,wind:.62,seed:4});
}

// Three storeys as in the LSM report of 22 July 2026: short windows of
// the half-sunken ground storey, then two full storeys. String courses between.
const schoolRows=[[.82,1.35],[3.05,2.1],[6.9,1.95]],schoolCourses=[2.56,5.85];
// The car park entrance on the west end is recessed between two plain wings.
function schoolEntrance({box,wall,window,cut,limb,label}){
  const red=0xd56a50,rail=0x67696b;
  wall(0,25.89,8.4,.62,11.44,red,-.8);
  for(const s of side){
    box(s*7.68,4.87,26.42,6.96,11.73,1.08,0xcbccca);
    box(s*7.68,10.76,26.42,7.04,.09,1.18,iron);
    window(s*3.22,.04,26.2,1.24,1.33);
    window(s*3.22,2.77,26.2,1.24,2.52);
  }
  for(const x of [-3.22,0,3.22])window(x,6.89,26.2,1.24,2.23);
  box(0,10.57,26.21,8.39,.12,.17,iron);
  const z=cut(0,.68,26.2,1.84,2.61,{deep:.21})?.back??26.21;
  box(0,1.99,z+.03,1.84,2.61,.06,white);
  for(const s of side){
    box(s*.44,2.28,z+.07,.79,1.84,.045,glass);
    box(s*.44,1.03,z+.07,.78,.48,.035,0xd7d8d0);
  }
  limb([.11,1.64,z+.1],[.11,1.98,z+.1],.036,rail);
  label('PRIEKULES',0,4.53,26.24,3.35,.63,'transparent','#ffffff');
  label('VIDUSSKOLA',0,4.04,26.24,3.35,.63,'transparent','#ffffff');
  box(0,5.04,26.41,2.28,.045,.07,iron);
  for(const x of [-1,0,1])box(x,5.08,26.34,.16,.07,.29,iron);
  // Landing, six stone treads and tubular handrails.
  box(0,-.08,26.82,3.51,1.56,1.54,stone);
  for(let i=0;i<6;i++)box(0,-.16-i*.085,27.74+i*.32,3.18,1.36-i*.17,.33,0xcabda6);
  for(const s of side){
    const x=s*1.52;
    for(const [d,h] of [[26.29,.7],[27.58,.7],[29.43,-.29]])box(x,h+.48,d,.055,1,.055,rail);
    for(const h of [.23,.47,.71,.97]){
      limb([x,.7+h,26.22],[x,.7+h,27.58],.026,rail);
      limb([x,.7+h,27.58],[x,h-.29,29.43],.026,rail);
    }
  }
}

// Park façade. The three openings go right through the front of the porch.
function schoolPorch({box,block,window,shape,limb}){
  const render=0xc3c1bb;
  block(0,12.21,10.4,2.92,11.5,render,3.8);
  for(const x of [-3.12,0,3.12]){
    window(x,7.18,13.67,1.46,2.37);
    if(x)window(x,2.78,13.67,1.58,2.63);
    else{
      box(0,3.96,13.7,1.94,3.03,.12,chalk);
      for(const s of side)box(.45*s,3.91,13.78,.78,2.6,.04,glass);
    }
  }
  box(0,.32,14.61,10.13,4.24,2.23,render);
  box(0,6.68,14.61,10.44,.27,2.45,chalk);
  for(const x of [-4.68,-1.56,1.56,4.68]){
    box(x,4.5,15.38,.79,4.21,.69,render);
    box(x,5.36,15.38,.92,.11,.82,chalk);
    box(x,7.35,15.45,.54,1.19,.55,render);
    shape([[-.38,0],[0,.36],[.38,0]],chalk,x,7.91,15.12,.66);
  }
  for(const x of [-3.12,0,3.12]){
    shape([[-1.2,0],[-1.03,.19],[0,.57],[1.03,.19],[1.2,0],[1.2,1.03],[-1.2,1.03]],render,x,5.57,15.04,.68);
    box(x,7.16,15.44,2.65,.72,.24,render);
    if(!x){
      box(0,7.16,15.58,2.59,.52,.06,0x777472);
      for(let i=-2;i<=2;i++)for(const s of side)box(i*.51,7.16,15.63,.69,.07,.06,chalk,s*pi/4);
    }else{
      box(x,3.32,15.49,2.43,.12,.31,chalk);
      for(let i=-4;i<=4;i++)box(x+i*.25,2.86,15.49,.1,.84,.15,chalk);
    }
  }
  // Narrow upper flight meets the existing park path at the foot of the hill.
  for(let i=0;i<23;i++){
    const y=2.44-i*.177,z=15.85+i*.34;
    box(0,y-.96,z,3.45,1.92,.35,stone);
    box(0,y-.025,z+.17,3.45,.05,.05,sill);
  }
  for(const s of side){
    const x=s*1.86;
    box(x,.04,19.59,.32,2.52,8.83,render,0,.48);
    box(x,1.47,19.59,.43,.12,8.91,chalk,0,.48);
    limb([x,3.37,15.84],[x,3.37,15.41],.055,chalk);
  }
}

function school(kit) {
  const {local,box,window,roof,block,drum,weathered}=kit;
  weathered(.10);
  const facade=0xb6b8b2, copper=0x5b7972;
  block(-.8,0,51.8,22.3,10.2,facade,3.8);
  roof(-.8,10.29,0,52.7,23.1,5.37,copper,9.3);
  for(const s of side) local(-2.39,0,s===1?pi:0,()=>{
    for(let i=-7;i<=7;i++) {
      if(Math.abs(i)<2)continue;
      for(const [y,h] of schoolRows) window(i*3.23,y,11.16,1.39,h);
    }
    for(const y of schoolCourses) box(-s*1.59,y,11.18,51.8,.22,.33,chalk);
    roof(0,11.6,11.17,11.42,9.21,3.2,copper,4.6);
    if(s===1)schoolPorch(kit);
    else{
      // Service side facing the lawn, with a low metal canopy.
      block(0,12.8,10.4,4.8,11.5,facade,3.8);
      for(const x of [-3.26,0,3.26]){
        window(x,6.95,15.2,1.48,2.34);
        window(x,3.16,15.2,1.48,2.05);
      }
      box(0,1.49,15.24,1.7,2.28,.1,iron);
      box(0,2.85,16.75,8.8,.19,3.45,0x454444);
      box(0,.27,16.75,8.8,.5,3.45,stone);
      for(const x of [-4,0,4])box(x,1.63,18.19,.1,2.37,.1,iron);
    }
    for(const x of [-4.91,4.91])box(x,5.82,s===1?13.73:15.26,.46,11.24,.23,facade);
    if(fine)for(let i=-19;i<=19;i++)box(i*.247,10.28,s===1?13.72:15.25,.126,.22,.19,facade);
  });
  local(-.8,0,-pi/2,()=>schoolEntrance(kit));
  local(-.8,0,pi/2,()=>{
    for(let i=-2;i<=2;i++)for(const [y,h] of schoolRows)window(i*3.82,y,25.92,1.53,h);
    for(const y of schoolCourses)box(0,y,25.96,22.34,.22,.33,chalk);
    box(0,10.06,25.96,22.59,.23,.41,lime);
    for(const x of [-10.54,10.54]){
      box(x,5.61,25.96,.68,8.9,.26,chalk);
      drum(x*.942,4.97,26.12,.074,10.03,0x59645f);
    }
  });
}

// Segmental window heads have a much shallower rise than the church arches.
function segmental(shape,x,y,z,w,h,rise,color,depth=.065) {
  const pts=[[-w/2,0],[w/2,0]];
  for(let i=0;i<=12;i++){
    const t=1-i/6;
    pts.push([w*t/2,h-rise*t*t]);
  }
  shape(pts,color,x,y,z,depth);
}

// Platform and yard have different elevations. The only nameboard is on
// the platform side. See Commons, Priekules dzelzceļa stacija, photos 1–3.
function station({local,box,drum,shape,wall,cut,weathered}) {
  const trim=0xe6ddc9,plank=0x847165,frame=0x443d36,rail=0x363539;
  const eaves=7.65,low=4.37;
  weathered(.70);
  wall(0,0,36,12.85,3.77,ochre);
  wall(-6.43,0,23.14,12.86,3.91,faded,3.745);
  box(11.57,3.99,0,12.86,.75,12.85,faded);
  box(0,-.685,0,36.16,2.08,13.01,0x736d63);
  box(0,.37,0,36.19,.093,13.04,flaking);
  // Shallow parallel corrugated roofs, with a projecting cross-gable.
  function sheet(x,y,z,w,d,a) {
    box(x,y,z,w,.16,d,0x5c5b58,0,a);
    for(let i=.18;i<w;i+=.34)
      box(x-w/2+i,y+.088,z,.056,.06,d,0x716f6b,0,a);
  }
  for(const s of side) {
    sheet(-6.45,eaves+.594,s*3.55,24.34,7.32,s*.175);
    sheet(11.67,low+.39,s*3.51,13.88,7.23,s*.12);
    box(-9.848,eaves-.02,s*7.06,17.584,.13,.14,frame);
    box(11.67,low-.04,s*7.04,13.96,.14,.181,rail);
    local(2.07,0,s*pi/2,()=>sheet(0,8.34,1.895,14.89,4.14,.36));
    local(0,0,s===1?0:pi,()=>{
      const bay=s*2.07;
      wall(bay,6.347,6.18,.823,7.94,faded,-.2);
      box(bay,-.44,6.369,6.29,1.622,.846,flaking);
      shape([[-3.61,0],[3.61,0],[0,1.36]],s===1?faded:0x9f9076,bay,7.611,6.601,.16);
      box(bay,7.59,6.79,6.21,.171,.213,trim);
      for(const t of side) {
        box(bay+1.86*t,8.276,7.403,4.09,.147,.175,rail,-t*.36);
        box(bay+t*3.088,7.298,6.956,.161,.962,.31,frame);
        box(bay+t*3.088,7.492,7.145,.124,.737,.136,frame,0,.89);
      }
      if(s===-1){
        // Dark timber sunburst in the station square pediment.
        for(let i=-6;i<=6;i++){
          const x=i*.474,y=1.255-Math.abs(x)*.359;
          box(bay+x/2,7.685+y/2,6.821,Math.hypot(x,y),.061,.12,rail,Math.atan2(y,x));
        }
        segmental(shape,bay,7.66,6.875,1.066,.524,.43,frame);
      }
    });
  }
  box(-6.43,eaves+1.29,0,24.36,.137,.24,0x676863);
  box(11.66,low+.826,0,13.81,.123,.241,0x73706a);
  local(5.122,0,pi/2,()=>{
    shape([[-6.457,0],[6.457,0],[0,1.227]],faded,0,eaves-.027,0,.071);
  });
  for(const [x,z,height] of [[-14.79,.92,9.54],[-13.55,-2.14,9.38],[-7.23,-1.22,9.58],
    [-6.83,1.32,9.41],[-2.65,-1.62,9.51],[-1.77,.58,9.83],[1.84,.61,9.24],[13.07,.42,5.58]]){
    box(x,height-.994,z,.62,1.988,.71,flaking);
    box(x,height-.132,z,.684,.241,.791,flaking);
    box(x,height,z,.728,.068,.766,0x796c59);
  }
  function upper(x,z){
    const seat=cut(x,4.815,z,1.299,2.019,{deep:.17});
    if(seat){
      // The upper floor has stood empty for years: dark rooms behind old sashes, one pane boarded up.
      const {face,back}=seat;
      for(const t of side)box(x+t*.735,5.839,face+.02,.17,2.213,.05,trim);
      box(x,6.89,face+.02,1.64,.13,.05,trim);
      box(x,5.824,back+.01,1.299,2.019,.02,0x23211e);
      box(x,5.816,back+.022,1.154,1.886,.012,glass);
      for(const t of side)box(x+t*.61,5.824,back+.04,.08,2.019,.07,frame);
      for(const y of [4.855,5.286,5.827,6.341,6.79])box(x,y,back+.042,1.2,.06,.06,frame);
      box(x,5.821,back+.045,.069,1.967,.066,frame);
      if(Math.round(x*3)%4===0)box(x-.3,6.07,back+.05,.56,.46,.03,plank);
    }else{
      box(x,5.839,z+.036,1.6,2.213,.124,trim);
      box(x,5.824,z+.11,1.299,2.019,.098,0x322c26);
      box(x,5.816,z+.167,1.154,1.886,.059,0x3e4543);
      for(const y of [5.286,5.827,6.341])box(x,y,z+.213,1.183,.074,.068,frame);
      box(x,5.821,z+.213,.069,1.967,.072,frame);
    }
    box(x,4.713,z+.095,1.697,.102,.331,0xcac0a8);
    box(x,7.112,z+.082,1.839,.144,.277,trim);
    box(x,7.226,z+.109,1.918,.081,.316,0xc0ad8e);
  }
  function shutter(x,z,curved,variant=0) {
    const bottom=.405;
    if(curved){
      segmental(shape,x,bottom-.03,z+.017,1.799,2.605,.227,trim,.118);
      segmental(shape,x,bottom,z+.141,1.507,2.435,.192,frame);
      segmental(shape,x,bottom+.069,z+.199,1.374,2.258,.176,variant===1?0xcaae85:0x70594b);
    }else{
      box(x,1.527,z+.061,1.353,2.269,.153,0x463c32);
      box(x,1.541,z+.157,1.204,2.097,.087,0x383633);
      for(let i=-2;i<=2;i++)box(x+i*.223,2.309,z+.201,.029,.491,.038,0x8c8270);
    }
    const width=curved?1.384:1.174;
    if(variant===2){
      box(x,1.263,z+.276,width,1.634,.052,0x1d2121);
      for(const y of [.918,1.639])box(x,y,z+.323,width,.055,.042,plank);
      box(x,1.314,z+.321,.077,1.706,.062,plank);
    }else{
      const board=[0x786e62,0xbb976f,0x806956,0x877668,0x776853][variant];
      box(x,1.246,z+.276,width,1.68,.041,board);
      for(const t of side)for(const y of [.515,1.987])box(x+t*(width/2-.078),y,z+.302,.039,.037,.023,rail);
    }
    box(x,2.093,z+.275,width+.068,.097,.083,frame);
    box(x,.365,z+.221,width+.251,.107,.323,sill);
  }
  function door(x,z,w=1.397){
    box(x,1.394,z+.047,w+.27,2.817,.119,trim);
    box(x,1.392,z+.136,w,2.729,.097,0x3d3b33);
    box(x,2.449,z+.192,w-.167,.391,.046,0x202827);
    for(const t of side) {
      box(x+t*.236*w,1.184,z+.19,.453*w,2.092,.043,0x3c4741);
      box(x+t*.165*w,2.446,z+.233,.066,.459,.048,frame);
      for(const y of [.674,1.68]){
        box(x+t*.236*w,y,z+.238,w*.316,.827,.056,0x252822);
        box(x+t*.236*w,y,z+.281,w*.252,.746,.046,0x424440);
      }
    }
    box(x,.061,z+.344,w+.39,.265,.799,stone);
  }
  for(const s of side)local(0,0,s===1?0:pi,()=>{
    const z=6.441,zc=6.764;
    // Rusticated quoins, string courses and exposed eave brackets.
    for(const [u,w,d] of [[-9.51,16.99,z],[2.07,6.25,zc],[11.57,12.83,z]]){
      for(const y of [3.101,3.886])box(u*s,y,d+.046,w,.126,.184,sill);
      box(u*s,3.984,d+.048,w,.083,.177,trim);
      if(u<6)box(u*s,7.251,d+.034,w,.122,.179,sill);
    }
    for(const u of [-17.596,-11.084,-7.312,-.865,5.009,11.36,17.719]){
      const d=(u===-.865||u===5.009)?zc:z,height=u>6?4.273:7.414;
      const x=u*s;
      box(x,height/2,d+.03,.578,height,.165,trim);
      for(let i=0;i<8;i++)box(x,.633+i*.337,d+.122,.56,.031,.026,stone);
    }
    for(let i=0;i<12;i++){
      const x=s*(-17.57+i*1.418);
      box(x,7.429,6.668,.137,.71,.24,frame);
      box(x,7.464,6.837,.115,.611,.123,frame,0,.926);
    }
    for(const u of [-14.45,-9.097,-5.431,-2.976,.773,3.337])upper(u*s,u>0?zc:z);
    shutter(-14.45*s,z,false,3);
    door(-9.097*s,z,1.18);
    shutter(-5.431*s,z,s===1);
    shutter(-2.976*s,z,s===1,s===1?1:3);
    shutter(.773*s,zc,s===1,s===1?2:4);
    door(3.337*s,zc,1.977);
    if(s===1){
      shutter(6.984,z,true,3);shutter(9.56,z,true,0);
      box(14.035,1.551,z+.046,1.284,2.24,.088,flaking);
      for(let j=0;j<7;j++)box(14.56,.629+j*.328,z+.102,5.644,.027,.039,sill);
    }else{
      shutter(-6.986,z,false);shutter(-10.079,z,false,4);
      door(-13.08,z,1.198);
    }
    for(const x of [-17.923,17.917,-7.618]){
      const h=x>6?low:eaves;
      drum(x*s,h/2,z+.243,.056,h,frame,.056,8);
    }
    // Missing render exposes the original masonry at the corners.
    for(let i=0;i<7;i++){
      const width=.538+.237*Math.cos(i*1.13);
      box(s*(-18+width/2),4.12+i*.176,z+.132,width,.182,.047,brick);
    }
  });
  for(const s of side)local(0,0,s*pi/2,()=>{
    const h=s>0?low:eaves;
    shape([[-6.43,0],[6.43,0],[0,s>0?.838:1.203]],faded,0,h-.065,17.945,.106);
    for(const y of [3.096,3.899])box(0,y,18.061,12.937,.14,.132,sill);
    if(s===-1)for(const x of [-4.25,0,4.25]){
      upper(x,18.043);shutter(x,18.05,false,3);
    }
  });
  // Faded lettering picked out on a backing of dark vertical planks.
  const strokes = {
    P:[[0,0,0,4],[0,0,2,0],[2,0,2,2],[0,2,2,2]],
    R:[[0,0,0,4],[0,0,2,0],[2,0,2,2],[0,2,2,2],[.6,2,2.1,4]],
    I:[[1,0,1,4]], E:[[0,0,0,4],[0,0,2,0],[0,2,1.6,2],[0,4,2,4]],
    K:[[0,0,0,4],[0,2.2,2,0],[.7,1.5,2,4]],
    U:[[0,0,0,4],[0,4,2,4],[2,0,2,4]], L:[[0,0,0,4],[0,4,2,4]]
  };
  local(-4.146,6.574,0,()=>{
    box(0,3.52,.118,5.209,.674,.163,iron);
    for(let i=-16;i<=16;i++)box(.155*i,3.52,.224,.141,.628,.073,i%3===0?0x756459:0x60534b);
    [...'PRIEKULE'].forEach((letter,i)=>{
      for(const [a,b,c,d] of strokes[letter])
        box((i-3.5)*.424+((a+c)/2-1)*.114,3.52+(2-(b+d)/2)*.114,.292,
          .114*Math.hypot(c-a,d-b)+.057,.067,.041,0xc1ccce,Math.atan2(b-d,c-a));
    });
  });
}

// Peldu iela 1. The entrance is recessed between the two former school
// wings. The tall white casements have shallow segmental lintels.
function cultureHouse({local,put,box,shape,roof,drum,wall,cut,surround,ring,weathered}) {
  weathered(.16);
  const cream=0xf5ebd8,steel=0x6a7680,trim=0x49535a,whiteFrame=0xf5f2ea;
  function wing(x,z,w,d,h) {
    wall(x,z,w,d,h,cream);
    box(x,-.814,z,w+.096,2.16,d+.096,0x645c57);
    box(x,.274,z,w+.146,.087,d+.146,trim);
    ring(x,h-.02,z,w,d,[[0,-.36],[.04,-.35],[.045,-.29],[.085,-.26],[.105,-.19],[.11,-.12],[.15,-.105],[.15,-.02],[0,0]],lime);
    for(const s of side)for(const t of side)box(x+s*(w/2-.085),h/2,z+t*(d/2-.088),.249,h,.271,0xfcf1df);
  }
  function sheetRoof(x,z,w,d,h,rise,hip) {
    roof(x,h,z,w,d,rise,steel,hip,true);
    const r=d*.5,half=w*.5,run=half-hip;
    for(const s of side){
      box(x,h-.102,z+s*r,w+.02,.145,.137,trim);
      box(x+s*half,h-.102,z,.132,.145,d+.02,trim);
      // Standing seam strips terminate at the diagonal hip.
      for(let i=-Math.floor(half/.664);i<=Math.floor(half/.664);i++){
        const u=.664*i,k=Math.min(1,(half-Math.abs(u))/hip);
        if(k<.036)continue;
        box(x+u,h+rise*k/2+.033,z+s*r*(1-k/2),.034,.055,
          k*Math.hypot(rise,r),trim,0,s*Math.atan2(rise,r));
      }
      for(let i=-Math.floor(r/.664);i<=Math.floor(r/.664);i++){
        const v=i*.664,k=1-Math.abs(v)/r;
        if(k<.036)continue;
        box(x+s*(half-hip*k/2),h+rise*k/2+.033,z+v,k*Math.hypot(hip,rise),.056,.034,
          trim,-s*Math.atan2(rise,hip));
      }
      for(const t of side){
        const edge=new T.Vector3(s*hip,-rise,t*r);
        const metal=new T.CylinderGeometry(.062,.062,edge.length(),7);
        metal.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),edge.normalize()));
        put(metal,0x798188,x+s*(run+hip/2),h+rise/2+.017,z+t*r/2);
      }
    }
  }
  function light(x,y,z,w=1.16,h=2.49,blinds=false){
    const seat=cut(x,y-.06,z,w+.06,h+.12,{rise:.119,deep:.16});
    if(seat){
      const {face,back}=seat;
      surround(x,y-.06,face,w+.06,h+.12,.17,.045,chalk,{rise:.125,foot:.1});
      segmental(shape,x,y-.06,back,w+.06,h+.12,.119,glass,.02);
      surround(x,y,back+.01,w-.12,h-.06,.095,.075,whiteFrame,{rise:.112,foot:.055});
      box(x,y-.03,back+.047,w,.075,.074,whiteFrame);
      box(x,y+h/2,back+.06,.075,h,.07,whiteFrame);
      for(const f of [.295,.681])box(x,y+h*f,back+.055,w,f>.5?.085:.05,.066,whiteFrame);
      for(const s of side)box(x+s*w*.25,y+h*.835,back+.045,.026,h*.27,.045,chalk);
      if(blinds)for(let j=0;j<7;j++)box(x,y+h*.71+j*.085,back+.026,w-.12,.05,.012,0xd6d1c4);
      const run=face-back+.09;
      box(x,y-.045,back+run/2,w+.24,.02,run,trim,0,.09);
      box(x,y-.085,face+.09,w+.24,.06,.014,trim);
      return;
    }
    segmental(shape,x,y-.161,z-.034,w+.41,h+.345,.155,chalk,.122);
    segmental(shape,x,y-.036,z+.101,w+.139,h+.147,.128,0x797670,.046);
    segmental(shape,x,y,z+.155,w,h,.119,glass,.042);
    box(x,y-.127,z+.179,w+.35,.067,.322,trim);
    box(x,y+h/2,z+.215,.063,h,.052,0xf8f8ed);
    for(const s of side)box(x+s*w/2,y+h*.468,z+.219,.064,h-.127,.058,chalk);
    for(const f of [.295,.681])box(x,y+h*f,z+.216,w,.072,.062,whiteFrame);
    for(const s of side)box(x+s*w*.25,y+h*.805,z+.216,.026,h*.293,.039,chalk);
    if(blinds)for(let j=0;j<7;j++)box(x,y+h*.71+j*.085,z+.213,w,.042,.043,0xbfbbb0);
  }
  function pipe(x,z,h=5.28){
    drum(x,h/2,z,.074,h,trim,.074,8);
    drum(x,h-.179,z,.071,.241,trim,.141,8);
    for(const y of [.72,2.68,4.41])drum(x,y,z,.086,.051,iron,.086,8);
    box(x,.187,z+.109,.131,.147,.311,trim,0,.51);
  }
  wing(.54,-3.69,35.18,15.17,5.25);
  sheetRoof(.54,-3.69,35.91,15.96,5.33,4.06,6.51);
  wing(-.55,11.93,17.7,16.78,5.33);
  local(-.55,9.69,pi/2,()=>sheetRoof(0,0,22.17,18.53,5.42,4.16,7.93));
  // Forward-facing returns along the main entrance.
  wing(2.98,-13.29,8.87,4.37,5.28);
  local(2.98,-10.65,pi/2,()=>sheetRoof(0,0,10.34,9.56,5.36,2.396,4.12));
  wing(-14.18,-10.71,5.84,1.767,5.237);
  sheetRoof(-14.18,-7.943,6.413,8.02,5.315,1.92,2.96);
  for(const s of side) {
    local(.54,-3.69,s*pi/2,()=>{
      for(const x of [-5.62,-3.81,-.86,2.79,4.6])light(x,1.145,17.595,1.137,2.658,true);
      for(const x of [-7.081,7.093])pipe(x,17.798);
    });
    local(-.55,11.93,s*pi/2,()=>{
      for(const x of [-5.7,-1.9,1.9,5.7])light(x,1.097,8.854,1.38,2.797);
      pipe(-7.93*s,9.103);
    });
    for (const x of [11.91,14.86]) light(s*x,1.148,3.897);
    pipe(-.55+s*8.179,20.476);
  }
  for(const x of [-6.39,-3.18,0,3.18,6.39])light(x-.55,1.121,20.333,1.316,2.753,true);
  local(0,-11.278,pi,()=>{
    for(const x of [-15.884,-13.66,-10.67])light(x,1.111,0);
    for(const x of [-4.523,-1.334])light(x,1.224,4.207,1.312,2.469,true);
    for(const x of [2.609,6.701,8.389,10.077])light(x,1.19,0,1.221,2.628);
    for(const x of [12.678,15.234])light(x,1.173,.327,1.234,2.665,true);
    for(const x of [1.617,10.975,11.476])pipe(x,x===11.476?.595:.206);
    pipe(-6.977,4.41);
    const entry=4.642;
    segmental(shape,entry,.426,.012,1.947,3.449,.179,chalk,.112);
    segmental(shape,entry,.489,.137,1.609,3.165,.133,0x776b5b,.065);
    segmental(shape,entry,.542,.207,1.452,3.042,.118,glass);
    for(const s of side){
      box(entry+s*.371,1.791,.278,.724,2.563,.072,0xe7e0d2);
      box(entry+s*.371,1.919,.328,.553,2.065,.047,glass);
      box(entry+s*.079,1.669,.419,.03,.521,.047,iron);
      box(entry+s*1.099,2.286,.169,.146,.362,.27,trim);
      box(entry+s*1.099,2.341,.312,.107,.253,.085,lime);
      box(entry+s*1.099,2.471,.202,.221,.067,.311,iron);
    }
    box(entry,.193,.974,2.465,.79,1.963,stone);
    for(let i=0;i<4;i++)box(entry,.145-i*.138,2.116+i*.322,2.495,.521,.373,sill);
    // Narrow access ramp and wrought rail with summer flower boxes.
    box(8.399,.021,.923,5.224,.627,1.677,sill,-.093);
    box(8.399,.339,.923,5.224,.112,1.677,stone,-.093);
    for(let i=0;i<=12;i++){
      const x=5.928+.408*i,y=.605-.038*i;
      box(x,y+.418,1.703,.043,.883,.041,trim);
    }
    box(8.396,1.248,1.711,5.111,.055,.061,trim,-.093);
    box(8.396,.563,1.711,5.111,.043,.052,trim,-.093);
    for(const x of [6.537,8.073,9.594]){
      const y=1.309-.093*(x-6.537);
      box(x,y,1.836,1.272,.196,.269,0x57493c);
      for(let j=0;j<13;j++){
        const px=x-.569+j*.092;
        put(new T.IcosahedronGeometry(.15,0),j%2?0x47612e:0x26432a,px,y+.116,1.867);
        if(!winter&&(!december||j%4===1))put(new T.IcosahedronGeometry(december?.045:.083,0),j%3===0&&!december?0xf88196:0xd12653,px,y+.19+Math.sin(j)*.048,1.981);
      }
    }
  });
}

function townHall({local,box,window,block,drum,ball,flag,weathered}) {
  weathered(.14);
  block(0,0,39.6,13.3,7.45,0xc1b8a8);
  box(0,7.54,0,40,.25,13.7,slate);
  for(const s of side) local(0,0,s===1?0:pi,()=>{
    box(0,4.11,6.65,39.72,.23,.21,lime);
    for(let i=-6;i<=6;i++){
      const x=i*3;
      window(x,4.57,6.65,2.23,2.21,false,2);
      if(i) window(x,1.1,6.65,2.23,2.21,false,2);
      if(i<6) box(x+1.5,3.91,6.76,.31,6.85,.34,chalk);
    }
    box(0,1.76,6.71,2.64,2.98,.16,iron);
    // Glazed entrance: two leaves with side lights and a transom, all in dark frames.
    for(const [x,w] of [[-.98,.42],[-.36,.70],[.36,.70],[.98,.42]]){
      box(x,1.62,6.796,w,2.18,.02,glass);box(x,3.0,6.796,w,.34,.02,glass);
      for(const s of side)box(x+s*(w/2+.02),1.70,6.82,.05,2.94,.05,0x3a4144);
    }
    for(const y of [.42,2.76,3.20])box(0,y,6.82,2.5,.09,.05,0x3a4144);
    for(const s of side)drum(s*.09,1.52,6.89,.017,.9,0xb5b7b3,.017,8);
    box(0,3.42,7.4,.9,.05,.16,0xf3efe2);
    box(0,3.69,7.86,7.19,.46,2.53,lime);
    for(const x of [-3.21,3.21])box(x,1.93,8.75,.42,3.4,.42,chalk);
    for(let i=0;i<5;i++)box(0,.17-i*.11,7.89+i*.35,7,.6,2.81,stone);
  });
  drum(-5.3,4,9,.056,8.5,sill);
  ball(-5.3,8.26,9,.077,gold);
  flag(-5.24,8.02,9,0,{w:2.2,h:1.1,wind:.5,seed:7});
}

// A 95th-percentile laser measurement describes the effective roofline.
// The church spire and the mast on the watchtower project above it.
const referenceHeight=new Map([[gate,11.86],[church,19.64],[watchtower,14.95],
  [school,16.2],[station,9.1],[cultureHouse,9.78],[townHall,7.67],[fireStation,7.46]]);
export const isLandmark=id=>Object.hasOwn(sites,id);
export function landmark(id,measurement) {
  if (!isLandmark(id)) return null;
  const [name, x, z, rotation, model]=sites[id];
  const group=new T.Group();
  const parts=kit();
  model(parts);
  group.name=name;
  group.position.set(x,0,z);
  group.rotation.y=rotation;
  const mesh=parts.finish();
  // The courtyard lies below the sidewalk on the street elevation.
  if(id===-64150080012001)mesh.position.y=1.73;
  if (model===school) mesh.position.y=.54; // hilly site with a deep north stair
  group.add(mesh);
  if(measurement&&referenceHeight.has(model)){
    const ratio=measurement.height/referenceHeight.get(model);
    if(ratio>.72&&ratio<1.3)group.scale.y=Math.max(.82,Math.min(1.17,ratio));
  }
  return group;
}
