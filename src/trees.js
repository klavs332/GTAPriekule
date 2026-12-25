import * as THREE from 'three';
import { H } from './height.js';
import { winter, festive, evening, december, night } from './season.js';
import { light } from './device.js';
import { sway, breeze } from './wind.js';
const REACH = light ? [36,85,250] : [75,153,454];

// Fixed seeds keep the branches in the same places when detail changes.
const TAU = Math.PI * 2;
const widthFactors=[1.01,1.17,.87,1.08,.72,.81,.78,.62];
const variants = 13; // Eight standard, four low-branched and one pollarded tree.
function seeded(state = 918273) {
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function foliageAtlas() {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 1024;
  const g = c.getContext('2d'), random = seeded();
  function colour(shade) {
    const b = Math.floor(Math.max(0, Math.min(255, shade)));
    g.fillStyle = 'rgb(' + b + ',' + b + ',' + b + ')';
  }
  function line(x, y, X, Y, width, tint) {
    g.strokeStyle = tint;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x,y);
    g.lineTo(X,Y);
    g.stroke();
  }
  function blade(x,y,len,angle,light) {
    const dx = Math.cos(angle)*len;
    const dy = Math.sin(angle)*len;
    colour(light);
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
    for (let i=-2; i<=2; ++i) twig(256,437,lean+i*.58,82+random()*38,4);
    for(const [x,y,a,r] of shoots.sort((a,b) => a[3] - b[3])) {
      const light = 42 + (445-y)*.15 + r*94;
      if(festive){ // bare terminal twigs, with hoar frost only in the snow
        if(r<.3)continue;
        for(let j=0;j<3;j++){
          const b=a+random()*2-1,l=14+random()*26,X=x+Math.sin(b)*l,Y=y-Math.cos(b)*l;
          line(x,y,X,Y,2.3,'#857d76');
          if(winter)line(x-.6,y-1,X-.6,Y-1,1.4,'#e6ebef');
        }
        continue;
      }
      if(random()<.18)continue;
      for(let j=0;j<10;j++) {
        const beta=a+random()*4-2, spread=random()*36;
        const dx = Math.sin(beta)*spread, dy = Math.cos(beta)*spread;
        blade(x+dx,y-dy,3+random()*6,beta-1.6+random()-.5,light+dy*1.7+random()*66);
      }
    }
    g.restore();
  }
  // Spruce boughs and the vertical strips of bark.
  for(let j = 0; j<38; j++) {
    const y = 425-j*10, width=(y-8)*(.26+random()*.26);
    for(let k = -1;k<=1;k+=2) {
      const light=98+random()*112;
      for(let i=0;i<width;i+=2) {
        const x=1792+i*k;
        const Y=y+i*.16+10*Math.sin(i/width*3);
        for(let q=0;q<7;q++) blade(x,Y+random()*23,4+random()*13,k*(.72+random()),light+random()*88);
      }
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
  // Far trees are baked from the same sprays for a consistent canopy profile.
  for (let k=0;k<3;k++) {
    g.save();
    g.translate(k*512,512);
    line(256,505,256,114,10,'#705540');
    if(k===2) g.drawImage(c,1536,0,512,512,0,0,512,484);
    else for(let j=0;j<23;j++) {
      const t=j/23, a=j*2.39;
      const x=256+Math.cos(a)*(152-t*97);
      const y=355-t*249+random()*36;
      line(256,412-t*194,x,y,5,'#715345');
      g.drawImage(c,j%3*512,0,512,512,x-120,y-114,232,189);
    }
    g.restore();
  }
  const map=new THREE.CanvasTexture(c);
  map.anisotropy=4;
  return map;
}

function treeGeometry(type, lod) {
  const pollard=type===12;
  if(pollard)type=0;
  const low=type>=8;
  if(low)type-=8;
  const birch = type === 4 || type === 5, pine = type >= 6;
  const p = [], n = [], colors = [], uv = [], indices = [];
  const bark = new THREE.Color(birch ? 0xeee9da : 0x765d4a);
  const leaf = new THREE.Color(december&&!pine?0x645c57:(winter?[0xb3aca6,0xaaa39c,0xb0a8a0,0xa8a099,0xbcb4ae,0xb8b0aa,0x3f5f4a,0x47634d]:
    [0x5f8646,0x6f8942,0x58803f,0x748f49,0x86a552,0x7a9c4b,0x3c664a,0x46694c])[type]);
  const random = seeded(7340 + type*618);
  const detail = seeded(6767+type);
  function quad(vertices, rect, tint, low, high, angle, foliage) {
    const base = p.length / 3;
    for (let i=0;i<4;i++) {
      const top = i >= 2, right = i === 1 || i === 2;
      const [x,y,z] = vertices[i];
      p.push(x,y,z);
      uv.push(rect[right ? 2 : 0],rect[top ? 3 : 1]);
      const mul = top ? high : low;
      colors.push(tint.r * mul, tint.g * mul, tint.b * mul);
      // The light follows the crown volume rather than each flat leaf card.
      if(foliage) n.push(x*1.5, .15+(y-.45)*.82, z*1.5);
      else {
        const a = angle + (right ? .63 : -.63);
        n.push(Math.cos(a),.05,Math.sin(a));
      }
    }
    indices.push(base,base+1,base+2,base+2,base+3,base);
  }
  function stick(start, end, r0, r1, sides = 3) {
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
  const girth = birch ? .013 : pine ? .018 : .022;
  if (lod===2) {
    for(let j=0;j<3;j++)spray(0,.485,0,.79*w,1.1,j*TAU/6,0,1.2,pine?2:birch?1:0,true);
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
    stick([0,-.04,0],[0,.94,0],girth,.003,lod ? 3 : 7);
    for(let i=0;i<(lod ? 3 : 7);i++) {
      const f=i/(lod?3:7),h=(lod?.63:.45)-f*.16;
      for(let k=0;k<(lod?2:4);k++) {
        spray(0,.36+f*.57,0,w*(.65-f*.51),h,k*Math.PI/(lod?2:4)+i*2.4,.04,.65+f*.68,3);
      }
    }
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
      const len=w*(.12+random()*.123)*(1-.59*f);
      const start=trunk(base+f*.34);
      const bend=[start[0]+Math.cos(a+.13)*len*.43,(start[1]+y)*.5,start[2]+Math.sin(a+.13)*len*.43];
      const x=start[0]+Math.cos(a)*len, z=start[2]+Math.sin(a)*len;
      const end=[x,y,z];
      const shade=.64+f*.52+random()*.22;
      const width=(.28+random()*.14)*w, height=(birch?.36:.29)+random()*.116;
      if(lod===0) {
        stick(start,bend,girth*.57,girth*.32);
        stick(bend,end,girth*.33,.0023);
        // Diverging terminal branches break the outline in all three axes.
        for(let j=0;j<3;j++) {
          const b=a+(j-1)*1.95;
          const tilt=.17+detail()*.41;
          const X=x+Math.sin(b)*width*.123, Z=z+Math.cos(b)*width*.123;
          const Y=y+height*(.13+detail()*.22);
          const size=.68+detail()*.29;
          spray(X,Y,Z,width*size,height*size,b,tilt,shade,j);
          spray(X,Y,Z,width*size,height*size,b+1.57,detail()*.77-.38,shade*1.02,(j+1)%3);
        }
      } else {
        for(let k=0;k<2;k++)spray(x,y+height*.24,z,width*1.28,height*1.15,a+k*1.57,.14,shade,(i+k)%3);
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
  mat.onBeforeCompile = shader => {
    // The same bend for wood, leaves and all three levels of detail: nothing at
    // the root, about a hundredth of the height at the top. The place of the
    // tree gives the phase. A tree that has been knocked over lies still.
    sway(shader,`
      vec2 root=instanceMatrix[3].xz;
      float tall=length(instanceMatrix[1].xyz),y=max(0.,position.y),g=gust(root);
      float upright=smoothstep(.86,.995,instanceMatrix[1].y/tall),phase=dot(root,vec2(1.31,2.17));
      float t=windTime*(1.55+.75*fract(phase))+phase;
      windShift.xz=(downwind*(.15+.45*g+(.16+.34*g)*sin(t))+crosswind*(.12+.24*g)*sin(1.37*t+phase))*tall*y*y*.0105;
      ${light||festive?'':`// Limbs rock further out from the stem, and the leaf cards (upper half of the atlas) flutter.
      float limb=dot(position.xz,position.xz)*tall;
      windShift.y+=limb*(.008+.02*g)*sin(windTime*2.3+phase+dot(position,vec3(7.,3.,9.)));
      vec3 k=windTime*vec3(5.3,6.1,4.7)+phase+dot(position,vec3(23.,17.,29.))*vec3(1.,1.3,.8);
      windShift+=step(.5,uv.y)*(.010+.026*g)*sin(k);`}
      windShift*=upright*${breeze.toFixed(2)};
    `);
    // Unmultiply the dark mipmap fringes of the transparent leaf cards.
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',`
      vec4 leaves=texture2D(map,vMapUv,${winter?'-.35':'-.84'});
      float illumination=clamp(1.0+1.6*(leaves.g/max(.15,leaves.a)-.65),.37,1.48);
      diffuseColor.rgb*=illumination;
      diffuseColor.a*=leaves.a;
    `).replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;'+(festive||night?'':`
      #if NUM_DIR_LIGHTS > 0
      // Sunlight through the leaves when looking towards the sun.
      float through=max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction));
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.95,1.05,.42)*(.10+.55*through*through*through)*leaves.g;
      #endif`)+(winter?`
      // Rime on the twigs, thicker on the upper boughs.
      float rime=smoothstep(-.35,.95,dot(normalize(normal),viewMatrix[1].xyz));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.76,.83),rime*.52);`:''));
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
    const birchRow=x>-48&&x<122&&Math.abs(z+822-(x-3)*.196)<2.9;
    const park=(x+55)**2+(z+510)**2<69**2||(x-1209)**2+(z+393)**2<54**2;
    const columnar=x>439&&x<450&&z>-786&&z<-764;
    let type = columnar?7:birchRow?4+Math.floor(sample*2):park?Math.floor(sample*4):Math.min(7,Math.floor(sample*7.37));
    if(measured&&!columnar&&!birchRow){
      const [diameter,bottom]=measured;
      type=diameter<.39*height&&sample<.44?6+Math.floor(sample*4):
        diameter<.62*height&&sample>.66?4+Math.floor((sample-.66)*5.8):
        (bottom<height*.19?8:0)+Math.floor(sample*4);
    }
    if(treePoint.pollard)type=12;
    counts[type]++;
    const fallback=(.77 + .38*random()) * height*(columnar?.49:treePoint.pollard?.82:1);
    const width=measured?THREE.MathUtils.clamp(measured[0]/(.75*widthFactors[type%8]),height*.44,height*1.6):fallback;
    matrix.makeRotationY(random()*TAU).scale(scale.set(width,height,width*(.82+.31*random())));
    matrix.setPosition(x,H(x,z)-.06,z);
    const gold = random() < .016 && type%8 < 6;
    const shade=[random(),random(),random()];
    const tint = new THREE.Color().setRGB(
      gold ? 1.37 : .62 + .33*shade[0],
      gold ? .91 : .7 + .25*shade[1],
      gold ? .65 : .64 + .32*shade[2]
    );
    if(winter)tint.setScalar(.80+.2*shade[0]);
    const tree={x,z,type,matrix:matrix.clone(),tint};
    cells.get(id).push(tree);
    if(trunks){trunks[index].tree=tree;trunks[index].pose=pose}
  }
  const batches = [];
  for (let lod = 0; lod < 3; lod++) for (let type = 0; type < variants; type++) {
    const mesh = new THREE.InstancedMesh(treeGeometry(type,lod),mat,counts[type]);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(counts[type]*3),3);
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    // Player-centred streaming handles culling. The sphere always passes the test,
    // which still sorts the trees into the right shadow map.
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(),1e5);
    mesh.castShadow = lod < (evening ? 2 : 1); // long shadows start further away
    mesh.receiveShadow = lod === 0;
    mesh.count = 0;
    scene.add(mesh);
    batches.push(mesh);
  }
  let px = Infinity, pz = Infinity,generation=0;
  return (x,z) => {
    if ((px-x)**2 + (pz-z)**2 < 9) {
      for(const tree of dirty)if(tree.generation===generation){
        const mesh=tree.mesh;
        mesh.setMatrixAt(tree.index,tree.matrix);
        mesh.instanceMatrix.addUpdateRange(tree.index*16,16);
        mesh.instanceMatrix.needsUpdate=true;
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
        const mesh = batches[tree.type + variants * (d < REACH[0]**2 ? 0 : d < REACH[1]**2 ? 1 : 2)];
        tree.generation=generation;tree.mesh=mesh;tree.index=mesh.count;
        mesh.setMatrixAt(mesh.count,tree.matrix);
        mesh.setColorAt(mesh.count++,tree.tint);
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

