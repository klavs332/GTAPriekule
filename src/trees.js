import * as THREE from 'three';
import { H } from './height.js';
import { winter } from './season.js';
import { pick } from './device.js';
import {parkCrown} from './park-tree.js';
const REACH = pick([36,85,250],[52,115,345],[75,153,454]);

// Fixed seeds keep the branches in the same places when detail changes.
const TAU = Math.PI * 2;
const widthFactors=[1.01,1.17,.87,1.08,.72,.81,.78,.62];
const variants = 15; // Eight standard trees, four yard trees, three park crowns.
function seeded(state = 918273) {
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function foliageAtlas() {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 1024;
  const g = c.getContext('2d'), random = seeded(),clusters=seeded(35834);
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
      if(winter){ // bare terminal twigs with hoar frost
        if(r<.3)continue;
        for(let j=0;j<3;j++){
          const b=a+random()*2-1,l=14+random()*26,X=x+Math.sin(b)*l,Y=y-Math.cos(b)*l;
          line(x,y,X,Y,2.3,'#857d76');line(x-.6,y-1,X-.6,Y-1,1.4,'#e6ebef');
        }
        continue;
      }
      if(random()<.18)continue;
      // Leave holes between groups of shoots. Give the leaves at the tip
      // of each branch the same exposure instead of uniform green noise.
      const gap=clusters()<.29,exposure=.52+clusters()*.71;
      for(let j=0;j<10;j++) {
        const beta=a+random()*4-2, spread=random()*36;
        const dx = Math.sin(beta)*spread, dy = Math.cos(beta)*spread;
        const len=2.7+random()*5.6,angle=beta-1.6+random()-.5,value=light+dy*1.7+random()*66;
        if(!gap)blade(x+dx,y-dy,len,angle,value*exposure);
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
  const park=type>=12?type-12:-1,low=type>=8&&type<12;
  if(park>=0)type=[3,0,4][park];
  else if(low)type-=8;
  const birch = type === 4 || type === 5, pine = type >= 6;
  const p = [], n = [], colors = [], uv = [], indices = [];
  const bark = new THREE.Color(birch ? 0xd5cfc0 : winter ? 0x765d4a : 0x716153);
  const leaf = new THREE.Color((winter?[0xb3aca6,0xaaa39c,0xb0a8a0,0xa8a099,0xbcb4ae,0xb8b0aa,0x3f5f4a,0x47634d]:
    [0x627f48,0x738647,0x537448,0x748849,0x879e5b,0x779453,0x41634b,0x50684c])[type]);
  const random = seeded(7340 + type*618);
  const detail = seeded(6767+type);
  function quad(vertices, rect, tint, low, high, angle, foliage) {
    const base = p.length / 3;
    for (let i=0;i<4;i++) {
      const top = i >= 2, right = i === 1 || i === 2;
      const [x,y,z] = vertices[i];
      p.push(x,y,z);
      uv.push(rect[right ? 2 : 0],rect[top ? 3 : 1]);
      // Shade bark by height so a new trunk section does not start with
      // another dark band. The roots and the wood inside the canopy are dim.
      let mul = foliage||winter ? (top ? high : low) :
        .42+.55*THREE.MathUtils.smoothstep(y,-.006,.083)-.31*THREE.MathUtils.smoothstep(y,.16,.58);
      if(birch&&!foliage&&!winter)mul*=.22+.78*THREE.MathUtils.smoothstep(y,.012,.16);
      colors.push(tint.r * mul, tint.g * mul, tint.b * mul);
      // The light follows the crown volume rather than each flat leaf card.
      if(foliage){
        // Each spray curves around the end of its branch. Blend that
        // normal with the whole crown so that the two cards meet softly.
        const curl=winter||lod===2?0:.19;
        n.push(x*1.5+(right?1:-1)*curl*Math.cos(angle),
          .15+(y-.45)*.82+(top?1:-1)*curl, z*1.5-(right?1:-1)*curl*Math.sin(angle));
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
  const girth = birch ? .012 : pine ? .018 : .017;
  if (lod===2) {
    for(let j=0;j<3;j++)spray(0,.485,0,.79*w,1.1,j*TAU/6,0,1.2,pine?2:birch?1:0,true);
  } else if (park>=0) {
    parkCrown(park,lod,random,stick,spray);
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
        for(let j=0;j<3;j++) {
          const b=a+(j-1)*1.95;
          const tilt=.17+detail()*.41;
          const X=x+Math.sin(b)*width*.18, Z=z+Math.cos(b)*width*.18;
          const Y=y+height*(.13+detail()*.22);
          const size=(winter?.68:.55)+detail()*.29;
          spray(X,Y,Z,width*size,height*size,b,tilt,shade,j);
          spray(X,Y,Z,width*size,height*size,b+1.57,detail()*.77-.38,shade*1.02,(j+1)%3);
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
  mat.onBeforeCompile = shader => {
    // Unmultiply the dark mipmap fringes of the transparent leaf cards.
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',`
      vec4 leaves=texture2D(map,vMapUv,${winter?'-.35':'-.84'});
      float illumination=clamp(1.0+1.9*(leaves.g/max(.15,leaves.a)-.65),.24,1.53);
      diffuseColor.rgb*=illumination;
      diffuseColor.a*=leaves.a;
    `).replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;'+(winter?`
      // Rime on the twigs, thicker on the upper boughs.
      float rime=smoothstep(-.35,.95,dot(normalize(normal),viewMatrix[1].xyz));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.76,.83),rime*.52);`:''));
    if(!winter)shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      #if NUM_DIR_LIGHTS > 0
      // Bark occupies the bottom right corner of the atlas. Leaves in
      // shade catch cool skylight, while the lit side shows warmer tips.
      float foliage=(vMapUv.x<.75||vMapUv.y>.5)?nightState[0].w:0.;
      reflectedLight.indirectDiffuse*=1.+vec3(-.25,-.17,.05)*foliage;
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
    counts[type]++;
    const fallback=(.77 + .38*random()) * height*(columnar?.49:avenue?.82:1);
    const proportion=type>=12?[.89,.59,.63][type-12]:.75*widthFactors[type%8];
    const width=measured?THREE.MathUtils.clamp(measured[0]/proportion,height*.44,height*1.6):fallback;
    matrix.makeRotationY(random()*TAU).scale(scale.set(width,height,width*(.82+.31*random())));
    matrix.setPosition(x,H(x,z)-.06,z);
    const gold = random() < .016 && type%8 < 6;
    const hue=random(),value=random(),silver=random(),tint=new THREE.Color();
    if(winter)tint.setScalar(.80+.2*hue);
    else {
      // Vary brightness independently of the shift from sage to olive.
      // Keep the same three random draws for every tree and every season.
      const warmth=gold?.63:(hue-.5)*.49;
      tint.setRGB(1+warmth,1,.9+.28*silver-.46*warmth).multiplyScalar(.67+.33*value);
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
  for (let lod = 0; lod < 3; lod++) for (let type = 0; type < variants; type++) {
    const mesh = new THREE.InstancedMesh(treeGeometry(type,lod),mat,counts[type]);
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
        const close=tree.type>=12?pick(53,70,92):REACH[0];
        const mesh = batches[tree.type + variants * (d < close**2 ? 0 : d < REACH[1]**2 ? 1 : 2)];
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

