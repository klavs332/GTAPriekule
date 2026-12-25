// Local, original models. Positions and orientations follow OpenStreetMap
// building footprints in the same east/south metre grid as tools/extract.py.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {localSites} from './local-buildings.js';
import {rainaShop} from './raina-shop.js';
import {winter,night} from './season.js';
import {seed,glazed} from './night.js';

const pi = Math.PI, side = [-1, 1];
const lime = 0xfff6df, plaster = 0xf6efde, chalk = 0xfffdf1, slate = 0x394252;
const clay = 0xc16242, brick = 0xa4553f, iron = 0x343d3c, wood = 0x623321;
const stone = 0x827974, sill = 0xbdb7a6, glass = 0x344354, gold = 0xe9b24c;
const umber = 0x6d4a3b, white = 0xfffdf6; // Zviedru vārti: brown tiles, white lime
const boards=[0x754533,0x663628,0x5b3126];
// The station's lime plaster is partly worn away, especially at the plinth.
const ochre=0xe7bd74,faded=0xe1d0a6,flaking=0xb3a38c;

export const sites = {
  ...localSites,
  663360213: ['Raiņa iela 3/5 · Kiwi Market',96.93,-633.32,-.28055,rainaShop],
  1557309772: ['Priekules depo',15.25,-805.21,-.19868,fireStation],
  627762242: ['Zviedru vārti', -320.17, 81.97, pi / 2 - .20, gate],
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
function materials() {
  if(finishes) return finishes;
  const N=512;
  const buffers=Array.from({length:6},()=>new Uint8Array(N*N*4));
  let seed=1987;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const field=Float32Array.from({length:N*N},random);
  const at=(x,y,n)=>field[(x&(n-1))+N*(y&(n-1))];
  function noise(x,y,n) {
    x*=n; y*=n;
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
    return (at(i,j,n)*(1-u)+at(i+1,j,n)*u)*(1-v)
      +(at(i,j+1,n)*(1-u)+at(i+1,j+1,n)*u)*v-.5;
  }
  const fract=x=>x-Math.floor(x);
  function paint(k,i,value,warmth=0) {
    const p=buffers[k];
    p[i]=T.MathUtils.clamp(value+warmth,0,255);
    p[i+1]=T.MathUtils.clamp(value,0,255);
    p[i+2]=T.MathUtils.clamp(value-warmth*1.35,0,255);
    p[i+3]=255;
  }
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x/N,v=y/N,i=(x+N*y)*4;
    const grain=(random()-.5)*36+noise(u,v,128)*31;
    const mottling=43*noise(u,v,4)+31*noise(u,v,16)+26*noise(u,v,64);
    const streak=noise(u*8,v,8);
    paint(0,i,220+grain+mottling+20*streak,-mottling*.35);
    // Interlocking red clay pantiles, softly curved and shaded at each lap.
    const tx=fract(u*16), wave=2*pi*tx, line=v*16+.046*Math.cos(wave);
    const face=at(Math.floor(u*16),Math.floor(line),16)-.5;
    const lap=fract(line);
    const red=180+face*64+grain*.53+mottling*.75+Math.sin(wave)*35+Math.cos(wave)*20;
    paint(1,i,red*(lap<.05?1.19:lap>.93?.43:1-Math.pow(lap,5)*.24),face*26);
    // Half-brick bond on the observation tower and chimney stacks.
    const row=Math.floor(v*32), bx=u*8+(row%2)*.5;
    const fired=at(Math.floor(bx)%8,row,32)-.5;
    const mortar=fract(v*32)<.12||fract(bx)<.04;
    paint(2,i,mortar?248:190+grain+mottling+fired*60,mortar?-41:fired*32);
    const rings=Math.sin(u*2*pi*43+noise(u*8,v,8)*8+noise(u*16,v,16)*2);
    paint(3,i,197+grain*.6+streak*48+rings*23+mottling*.9,streak*24);
    // Reflected tree line, sky and shadow below the window head.
    const canopy=.51+.23*noise(u,0,8)+.22*noise(u,v,32)+grain*.002;
    const sky=173+mottling+Math.sin(u*6*pi)*17;
    const value=(v>canopy?sky:76+mottling+grain)*Math.min(1,(1.02-v)*12);
    paint(4,i,value,v<canopy?14:0);
    const wear=1.1*noise(u,v,8)+noise(u,v,16)*.54+mottling/84+grain/145+streak*.32;
    const exposed=wear<-.54,edge=wear<-.45;
    paint(5,i,(exposed?138:edge?239:214)+grain*1.35+mottling+streak*36,
      exposed?-45:edge?-16:wear*9);
  }
  finishes=buffers.map(data=>{
    const map=new T.DataTexture(data,N,N);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.generateMipmaps=true;
    map.magFilter=T.LinearFilter;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.anisotropy=4;
    map.needsUpdate=true;
    return new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map});
  });
  if(night)glazed(finishes[4]);
  return finishes;
}

// Bake tint and local transformations into one opaque mesh per landmark.
function kit() {
  const parts = [[],[],[],[],[],[]];
  const signs=[];
  let base = new T.Matrix4();
  function label(text,x,y,z,w,h,bg,ink){
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=Math.round(512*h/w);
    const g=canvas.getContext('2d');
    g.fillStyle=bg;g.fillRect(0,0,512,canvas.height);
    g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
    g.font='bold '+Math.min(canvas.height*.71,90)+'px Segoe UI';
    g.fillText(text,256,canvas.height*.48,479);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const board=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map}));
    board.position.set(x,y,z);board.applyMatrix4(base);signs.push(board);
  }
  function local(x, z, angle, draw) {
    const saved = base;
    base = base.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(x, 0, z));
    draw();
    base = saved;
  }
  function put(g, color, x, y, z, rz = 0, rx = 0, ry = 0) {
    const finish=color===ochre||color===faded||color===flaking?5:
      color===glass?4:color===clay||color===umber?1:color===brick?2:
      (wood===color||boards.includes(color)||color===0x72442c)?3:0;
    const wall=g.userData.wall;
    const cylinder=g.type==='CylinderGeometry'?g.parameters:null;
    if (g.index) g = g.toNonIndexed();
    if (!g.attributes.normal) g.computeVertexNormals();
    const {position:p,normal:n}=g.attributes;
    const colors = new Float32Array(p.count * 3);
    const uv = new Float32Array(p.count * 2);
    const tint = new T.Color(color);
    const scale=[6,4,2.4,1.8,1,6.86][finish];
    if(color===glass)g.computeBoundingBox();
    const lit=night&&color===glass&&seed()<.45?2+2*Math.floor(seed()*3):0;
    const projection=new T.Vector3();
    for (let i=0;i<p.count;i++) {
      const px=p.getX(i), py=p.getY(i), pz=p.getZ(i);
      projection.fromBufferAttribute(n,i);
      let a=Math.abs(projection.x)>Math.abs(projection.z)?pz+z:px+x;
      let b=Math.abs(projection.y)>.96?pz+z:py+y;
      if(cylinder) {
        a=g.attributes.uv.getX(i)*Math.ceil(cylinder.radiusBottom*2*pi/scale)*scale;
        b=py+y;
      } else if (finish===1) {
        b=py*1.3;
      } else if(finish===3&&boards.includes(color)) {
        a=py-.8*Math.abs(px);
        b=px;
      }
      uv[i*2]=a/scale;
      uv[i*2+1]=b/scale;
      // Dirt at the base, cool sky reflections on the upper panes.
      let shade=finish===1?1.11:Math.min(1.04,.7+.19*Math.max(0,py+y));
      if(wall) {
        const corner=Math.min(wall.w/2-Math.abs(px),wall.d/2-Math.abs(pz));
        const edge=Math.max(wall.w/2-Math.abs(px),wall.d/2-Math.abs(pz));
        if(corner<.01 && edge<.2) shade*=.83;
        if(py>wall.h/2-.21) shade*=.47;
        if(py<.87-wall.h/2) shade*=.69;
      }
      if(color===glass) {
        const {min,max}=g.boundingBox;
        uv[i*2]=(px-min.x)/(max.x-min.x)*.59+.1+Math.cos(x+z)*.15;
        uv[i*2+1]=.025+.94*(py-min.y)/(max.y-min.y);
        const level=.76+.13*Math.cos(x*13+z*2)+px*.13;
        colors[i*3]=level*.19+lit;
        colors[i*3+1]=level*.295;
        colors[i*3+2]=level*.37;
      } else {
        colors[i*3]=tint.r*shade;
        colors[i*3+1]=tint.g*shade;
        colors[i*3+2]=tint.b*shade;
      }
    }
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z));
    g.applyMatrix4(base);
    parts[finish].push(g);
  }
  function box(x, y, z, w, h, d, color, rz, rx) {
    put(new T.BoxGeometry(w, h, d), color, x, y, z, rz, rx);
  }
  function drum(x, y, z, r, h, color, top = r, n = 16, ry = 0) {
    put(new T.CylinderGeometry(top, r, h, n), color, x, y, z, 0, 0, ry);
  }
  function ball(x, y, z, r, color) {
    put(new T.IcosahedronGeometry(r, 1), color, x, y, z);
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
  function window(x,y,z,w,h,rounded=false,bars=1) {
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
  function roof(x,y,z,w,d,rise,color,hip=0) {
    const a=w/2,b=d/2;
    box(x,y-.07,z,w,.16,d,0x514139);
    box(x,y-.15,z,w-.25,.12,d-.25,0x80695b);
    const vertices=[[-a,0,b],[a,0,b],[a,0,-b],[-a,0,-b],[-a+hip,rise,0],[a-hip,rise,0]];
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(
      [0,1,5,0,5,4,2,3,4,2,4,5,3,0,4,1,2,5].flatMap(i=>vertices[i]),3));
    put(g,color,x,y,z);
    box(x,y+rise,z,w-hip*2+.06,.13,.19,color);
    // Rounded caps along ridge and hips.
    if (color===clay||color===umber) {
      const dark=color===umber;
      const ridge=w-hip*2;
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
  function block(x,z,w,d,h,color,baseDepth=1.71) {
    const wall=new T.BoxGeometry(w,h,d,4,4,4);
    wall.userData.wall={w,h,d};
    const p=wall.attributes.position;
    // Shift the outer subdivisions to grade shading near corners and eaves.
    for (let i=0;i<p.count;i++) {
      const edge=(u,size)=>Math.abs(Math.abs(u)-size*.25)<.001?Math.sign(u)*(size/2-.56):u;
      p.setXYZ(i,edge(p.getX(i),w),edge(p.getY(i),h),edge(p.getZ(i),d));
    }
    put(wall,color,x,h/2,z);
    box(x,(.47-baseDepth)/2,z,w+.14,baseDepth+.47,d+.14,stone);
    box(x,.49,z,w+.21,.13,d+.21,sill);
    box(x,h-.16,z,w+.21,.22,d+.21,lime);
  }
  function finish() {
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
  return {local,put,box,drum,ball,shape,arch,window,roof,block,label,finish,add:mesh=>signs.push(mesh)};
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

function gate({local,box,drum,ball,arch,shape,window,roof,block}) {
  // Two wings and the storey above leave the driveway open, as it is today.
  // ARCHWAY in town.js uses the same clear width.
  block(-6.085,-5.05,8.23,10.5,8.34,white);
  block(4.835,-5.05,5.73,10.5,8.34,white);
  box(0,6.3,-5.05,3.98,4.1,10.5,white);
  const curve=[[-1.99,2.3],[-1.99,4.4],[1.99,4.4],[1.99,2.3]];
  for(let i=0;i<=18;i++){const a=i*pi/18;curve.push([1.97*Math.cos(a),2.3+1.97*Math.sin(a)])}
  shape(curve,white,0,0,-10.3,10.5);
  roof(-1.25,8.41,-5.05,18.75,11.3,3.45,umber,4.4);
  for (const edge of [-2.46,2.46]) {
    box(edge,11.96,-4.73,.65,1.58,.65,brick);
    box(edge,12.61,-4.73,.71,.12,.71,0x9a4f3a);
    box(edge,12.76,-4.73,.78,.17,.78,0x71382e);
    box(edge,12.86,-4.73,.49,.08,.51,iron);
  }
  box(-1.25,4.14,-5.05,18.06,.23,10.76,sill);
  box(-1.25,4.29,-5.05,18.18,.081,10.82,lime);
  box(-1.25,7.99,-5.05,18.18,.126,10.78,sill);
  function grille(x) {
    window(x,5.51,.2,1.18,1.47,false,3);
    for(let i=1;i<6;i++) if(i!==4)box(x,5.51+.245*i,.315,1.2,.033,.06,lime);
  }
  function downpipe(x,y,z) {
    drum(x,y/2,z,.074,y,0x584e45,.074,10);
    drum(x,y-.07,z,.081,.24,iron,.157,10);
    for(let h=.34;h<y;h+=1.85)drum(x,h,z,.089,.057,0x332f29,.089,10);
    box(x,.204,z+.103,.143,.162,.26,iron,0,.49);
  }
  downpipe(7.43,8.29,.43);
  downpipe(-6.19,8.29,.43);
  grille(0);
  for (const s of side) {
    const x=s*2.96;
    drum(x,1.98,.16,.44,5.45,lime,.31,20);
    for(const [y,r] of [[.33,.53],[1.68,.52],[2.12,.51],[4.12,.43],[4.46,.4]])
      drum(x,y,.16,r,.13,sill);
    drum(x,4.78,.16,.31,.74,lime,1.01,20);
    drum(x,6.09,.16,1.01,1.92,lime,1.01,20);
    drum(x,7.04,.16,1.083,.13,sill);
    drum(x,6.91,.16,1.039,.078,plaster);
    drum(x,5.22,.16,1.034,.112,0xd1c4ad);
    drum(x,7.41,.16,1.169,.64,umber,.046,16);
    ball(x,7.74,.16,.075,0x935039);
    ball(x,6.53,1.164,.106,stone);
    const guardX=s*4.16;
    arch(guardX,.43,.2,1.04,2.63,0xbdab8d,.09);
    arch(guardX,.45,.3,.85,2.39,0x554435,.072);
    box(guardX,.28,.61,.8,.42,.65,sill);
    // Carved sentries on brackets flanking the entrance.
    local(guardX,.61,0,()=>{
      for (const leg of side) {
        box(leg*.108,.82,0,.14,.76,.19,0x482e25);
        box(leg*.108,.56,.056,.16,.15,.254,0x332419);
        drum(leg*.108,.89,0,.092,.064,0x633924);
        box(leg*.217,1.46,0,.1,.57,.17,0x91503b,leg*.21);
        ball(leg*.224,1.64,.029,.114,0x86513b);
        ball(leg*.267,1.2,.109,.072,0xb47c58);
      }
      drum(0,1.37,0,.24,.63,wood,.18,8);
      drum(0,1.29,0,.245,.088,0x44291d,.231,8);
      box(0,1.29,.232,.119,.084,.031,0xbd8854);
      drum(0,1.68,0,.204,.073,0xcda074,.186,8);
      ball(0,1.84,0,.164,0xb78055);
      box(0,1.84,.164,.043,.082,.046,0xac6f4a);
      for(const eye of side)ball(.067*eye,1.89,.144,.02,iron);
      drum(0,2.03,0,.23,.23,iron,.1,8);
      drum(0,1.946,0,.254,.049,0x444543,.252,12);
      drum(s*.36,1.46,.18,.023,2.04,0x523429);
      drum(s*.36,2.58,.18,.078,.28,iron,0,6);
    });
    grille(s*4.91);
    box(s*4.91,5.31,.48,1.13,.14,.39,0x866052);
    if(!winter)for(let i=-1;i<=1;i++) {
      ball(s*4.91+i*.35,5.44,.55,.18,0x52632b);
      ball(s*4.91+i*.35,5.53,.68,.102,0xdb4344);
    }
  }
  function portal(z,decorated) {
    for(const s of side) {
      for(let j=0;j<7;j++) box(s*2.1,.18+j*.34,z+.132,.53,.326,.15,j%2?stone:sill);
    }
    for(let i=0;i<19;i++) {
      const a=i*pi/19+.004,b=(i+1)*pi/19-.004;
      const p=(ang,r)=>[r*Math.cos(ang),r*Math.sin(ang)];
      shape([p(a,1.87),p(a,2.38),p(b,2.38),p(b,1.87)],i%2?stone:sill,0,2.39,z+.146,.096);
    }
    if (decorated) {
      // Shield, arch keystone and golden details.
      shape([[-.77,.41],[.77,.41],[.62,-.18],[0,-.46],[-.62,-.18]],0xb79c75,0,4.84,z+.01,.225);
      for(const s of side) {
        box(s*.32,4.92,z+.26,.43,.49,.104,s===1?0x884237:slate,s*.13);
        box(s*.32,4.97,z+.315,.37,.09,.05,gold,s*.13);
      }
      ball(0,4.38,z+.33,.23,sill);
      ball(0,5.39,z+.28,.17,0xd4d8d6);
    }
  }
  portal(.25,true);
  local(0,-10.3,pi,()=>{portal(.05,false);for(const s of side) for(const y of [1.32,5.51]) window(4.7*s,y,0,1.13,1.45)});
  for (const s of side) local(s===1?7.7:-10.2,-5.05,s*pi/2,()=>{
    for(const x of [-2.4,2.4]) for(const y of [1.3,5.51]) window(x,y,0,1.04,1.46);
  });
  // The adjoining wing turns towards the roundabout.
  block(-13.67,7.2,14.55,15.78,6.81,lime);
  roof(-13.67,6.88,7.2,15.3,16.54,3.51,clay,5);
  box(-13.67,3.56,7.2,14.65,.18,15.92,sill);
  box(-13.67,10.37,7.2,.61,2.37,.61,brick);
  box(-13.67,11.57,7.2,.72,.13,.72,0x904339);
  for(const x of [-20.67,-6.78])downpipe(x,6.76,15.28);
  local(-6.39,7.2,pi/2,()=>{
    for (const x of [-4.62,.06,4.76]) {
      window(x,4.54,.01,1.05,1.29);
      if (Math.abs(x)>4) window(x,1,.01,1.1,1.46);
      else {
        box(x,1.82,.02,1.53,2.65,.16,sill);
        box(x,1.79,.11,1.2,2.39,.11,wood);
        for(const s of side)for(const y of [1.32,2.38]){
          box(x+s*.254,y,.178,.409,.907,.051,0x391f19);
          box(x+s*.254,y,.207,.335,.833,.051,0x794634);
        }
        box(x+.412,1.73,.253,.22,.043,.063,gold);
        for(let j=0;j<4;j++)box(x,.5-j*.102,.34+.34*j,2,.56,.47,stone);
        box(x,3.21,.34,1.89,.12,.87,iron);
        for(const s of side){
          for(let j=0;j<4;j++)box(x+s*.94,1.21-j*.102,.35+j*.34,.044,1,.044,iron);
          box(x+s*.94,1.56,.86,.06,.062,1.29,iron,0,.285);
        }
      }
    }
  });
  for(const s of side) local(-13.67,7.2,s===1?0:pi,()=>{
    for(const x of [-5,-2,2,5]) for(const y of [1.11,4.54]) window(x,y,7.89,1.09,1.26);
  });
}

function church({local,box,drum,ball,arch,window,roof,block,put}) {
  block(1.2,.04,13.65,9.67,8.28,plaster);
  roof(1.2,8.36,.04,14.2,10.48,5.55,slate);
  // Polygonal apse and sacristy.
  drum(7.36,3.3,.04,4.7,9.84,lime,4.7,8,pi/8);
  drum(7.36,-.57,.04,4.78,2.23,stone,4.78,8,pi/8);
  drum(7.36,8.27,.04,4.86,.24,sill,4.94,8,pi/8);
  drum(7.36,11.11,.04,5.24,5.55,slate,.06,8,pi/8);
  for(const a of [pi/4,pi/2,3*pi/4])local(7.36,.04,a,()=>window(0,2.04,4.35,1.28,4.73,true,2));
  block(5.85,-6.79,4.23,4.27,5.36,lime);
  local(5.85,-8.93,pi,()=>window(0,1.43,0,1.27,2.2,true));
  roof(5.85,5.4,-6.79,4.85,4.89,2.3,slate,1.9);
  for(const s of side) local(1.2,.04,s===1?0:pi,()=>{
    for(const x of [-3.6,.89])window(x,2.22,4.84,1.76,4.12,true,3);
    for(let i=0;i<14;i++)box(i-6.5,11.15,2.62,.043,.076,7.63,0x525b65,0,.814);
  });
  block(-8.98,.14,6.65,6.57,17.02,lime);
  for(let j=0;j<4;j++)local(-8.98,.14,j*pi/2,()=>{
    for (const y of [11.63,14.57]) window(0,y,3.336,.73,1.45,true);
    for (const x of [-3.11,3.11]) box(x,8.2,3.326,.29,16.57,.14,chalk);
    if(j===3) {
      arch(0,.01,3.34,3.21,4.38,sill,.15);
      arch(0,.02,3.49,2.48,3.84,wood,.11);
      box(0,1.89,3.61,.062,3.74,.043,iron);
      for(let i=0;i<3;i++) box(0,-.21-i*.14,3.86+i*.4,3.5,.58,.52,stone);
    }
    if(j!==1) {
      for(const [r,z,c] of [[.84,3.32,sill],[.65,3.43,glass]]) put(new T.CylinderGeometry(r,r,.13,20),c,0,6.32,z,0,pi/2);
      box(0,6.32,3.52,.064,1.29,.055,lime);
      box(0,6.32,3.52,1.29,.064,.055,lime);
    }
  });
  box(-8.98,16.84,.14,7.15,.42,7.15,sill);
  drum(-8.98,18.34,.14,5.36,2.6,slate,3.39,4,pi/4);
  drum(-8.98,25.26,.14,3.48,11.4,0x333e4b,.08,8,pi/8);
  drum(-8.98,31.72,.14,.057,2.18,iron);
  ball(-8.98,31.14,.14,.28,gold);
  box(-8.98,32.13,.14,1.74,.095,.105,gold);
  box(-8.42,32.28,.14,.58,.37,.066,gold);
}

function watchtower({local,box,drum,ball,window,arch}) {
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
  for(let i=0;i<24;i++){
    const z=.21*Math.sin(i*.29);
    for(const [y,h,c] of [[18.8,.294,0xfffcf4],[19.24,.59,0x9d2037],[18.36,.59,0x9d2037]])
      box(i*.13+.065,y-i*.009,z,.137,h+.009,.086,c);
  }
}

function school({local,box,window,roof,block,arch,drum}) {
  const facade=0xb6b8b2, copper=0x5b7972;
  block(-.8,0,51.8,22.3,10.2,facade,3.8);
  roof(-.8,10.29,0,52.7,23.1,5.37,copper,9.3);
  for(const s of side) local(-2.39,0,s===1?pi:0,()=>{
    for(let i=-7;i<=7;i++) {
      if(Math.abs(i)<2)continue;
      for(const y of [2.67,6.76]) window(i*3.23,y,11.16,1.39,2.24);
    }
    box(0,5.8,11.18,47.87,.22,.33,chalk);
    block(0,12.81,10.4,4.78,11.5,facade,3.8);
    roof(0,11.6,11.17,11.42,9.21,3.2,copper,4.6);
    for(const x of [-4.78,-2.55,2.55,4.78]) {
      box(x,6.44,15.26,.38,9.33,.27,lime);
      box(x,10.98,15.28,.64,.31,.48,chalk);
    }
    arch(0,6.19,15.21,4.43,4.38,chalk);
    arch(0,6.2,15.27,3.93,4.11,glass);
    for(const x of [-1,0,1])box(x,8.02,15.34,.079,3.63,.092,chalk);
    for(const x of [-3.65,3.65]) window(x,6.69,15.2,1.25,2.57);
    box(0,4.09,15.25,3.96,3.61,.31,wood);
    box(0,6.06,15.81,6.09,.36,1.98,chalk);
    for (const x of [-2.63,2.63])drum(x,4.02,16.51,.21,4.16,lime);
    for(let i=-10;i<=10;i++) box(i*.28,6.68,16.72,.095,.86,.09,iron);
    box(0,7.13,16.72,5.89,.094,.1,iron);
    const count=s===1?32:7;
    for(let i=0;i<count;i++){
      const z=15.45+i*(s===1?.262:.36);
      box(0,1.16-i*.18,z,6,2.45,.42,stone);
      for(const x of [-3,3])box(x,1.66-i*.18,z,.43,3.19,.43,chalk);
    }
  });
  for(const s of side)local(-.8,0,s*pi/2,()=>{
    for(let i=-2;i<=2;i++)for(const y of [2.67,6.76])window(i*3.82,y,25.92,1.53,2.24);
    box(0,5.8,25.96,22.34,.22,.33,chalk);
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
function station({local,box,drum,shape}) {
  const trim=0xe6ddc9,plank=0x847165,frame=0x443d36,rail=0x363539;
  const eaves=7.65,low=4.37;
  box(0,1.885,0,36,3.77,12.85,ochre);
  box(-6.43,5.7,0,23.14,3.91,12.86,faded);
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
      box(bay,3.77,6.347,6.18,7.94,.823,faded);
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
    box(x,5.839,z+.036,1.6,2.213,.124,trim);
    box(x,5.824,z+.11,1.299,2.019,.098,0x322c26);
    box(x,5.816,z+.167,1.154,1.886,.059,0x3e4543);
    for(const y of [5.286,5.827,6.341])box(x,y,z+.213,1.183,.074,.068,frame);
    box(x,5.821,z+.213,.069,1.967,.072,frame);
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
function cultureHouse({local,put,box,shape,roof,drum}) {
  const cream=0xf5ebd8,steel=0x6a7680,trim=0x49535a,whiteFrame=0xf5f2ea;
  function wing(x,z,w,d,h) {
    box(x,h/2,z,w,h,d,cream);
    box(x,-.814,z,w+.096,2.16,d+.096,0x645c57);
    box(x,.274,z,w+.146,.087,d+.146,trim);
    box(x,h-.16,z,w+.172,.143,d+.172,lime);
    for(const s of side)for(const t of side)box(x+s*(w/2-.085),h/2,z+t*(d/2-.088),.249,h,.271,0xfcf1df);
  }
  function sheetRoof(x,z,w,d,h,rise,hip) {
    roof(x,h,z,w,d,rise,steel,hip);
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
        put(new T.IcosahedronGeometry(.083,0),j%3===0?0xf88196:0xd12653,px,y+.19+Math.sin(j)*.048,1.981);
      }
    }
  });
}

function townHall({local,box,window,block,drum,ball}) {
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
    for(const x of [-.61,.61])window(x,.73,6.8,.92,2.42);
    box(0,3.69,7.86,7.19,.46,2.53,lime);
    for(const x of [-3.21,3.21])box(x,1.93,8.75,.42,3.4,.42,chalk);
    for(let i=0;i<5;i++)box(0,.17-i*.11,7.89+i*.35,7,.6,2.81,stone);
  });
  drum(-5.3,4,9,.056,8.5,sill);
  ball(-5.3,8.26,9,.077,gold);
  for(let i=0;i<16;i++){
    const z=9+.18*Math.sin(i*.47);
    for(const [y,h,c] of [[7.42,.24,0xfffcf4],[7.78,.48,0x97263e],[7.06,.48,0x97263e]])
      box(i*.15-5.22,y-i*.009,z,.16,h+.005,.095,c);
  }
}

// A 95th-percentile laser measurement describes the effective roofline.
// The church spire and the mast on the watchtower project above it.
const referenceHeight=new Map([[gate,11.86],[church,19.64],[watchtower,14.95],
  [school,16.2],[station,9.1],[cultureHouse,9.78],[townHall,7.67],[fireStation,7.46]]);
export function landmark(id,measurement) {
  if (!Object.hasOwn(sites,id)) return null;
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
