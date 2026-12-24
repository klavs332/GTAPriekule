import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {radiance,skyShader} from './light.js';

const pi = Math.PI;
const v = (x, y, z) => new T.Vector3(x, y, z);
export const plain = color => new T.MeshBasicMaterial({ color, side: T.DoubleSide });
/** Stays bright at night, see night.js. */
const glowing = m => { m.defines={...m.defines,GLOW:1}; return m };
export const enamel = (color, shine = 18, specular = 0x262626) =>
  new T.MeshPhongMaterial({ color, shininess: shine, specular, side: T.DoubleSide });

// Shared sky reflection with a narrow highlight along the waistline.
// `like` gives mirrors and trims of a detailed car the finish of its panels.
export function lacquer(color, glass = false, like) {
  const m = enamel(color, glass ? 90 : 68, 0x999999);
  m.customProgramCacheKey = () => glass ? 'priekule-glass' : like ? 'priekule-trim' : 'priekule-paint';
  m.onBeforeCompile = shader => {
    shader.uniforms.clouds={value:radiance};
    if (like) shader.uniforms.finish={value:new T.Vector2(like.flake,like.coat)};
    shader.fragmentShader = skyShader+(like?'uniform vec2 finish;':'')+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 r = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
      float f = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
      float ridge = ${like ? '.12' : '.055 + .022*sin(r.x*18.) + .037*sin(r.z*35.) + .015*sin(r.x*83.)'};
      vec3 sky = outdoors(r);
      vec3 env = mix(vec3(.037,.045,.052),sky,smoothstep(ridge-.045,ridge+.05,r.y));
      float streak = smoothstep(.88,.99, dot(r, normalize(vec3(-.25,.4,.7))));
      outgoingLight = ${glass
        ? 'outgoingLight*.38 + env*(.22+.42*f) + .08*streak'
        : like ? 'outgoingLight*mix(1.,.62+.4*(1.-f),finish.x) + env*(finish.y+.05*finish.x+.6*f)'
        : 'outgoingLight*(.86+.25*r.y) + env*(.085+.43*f) + .1*streak'};
      #include <opaque_fragment>
    `);
  };
  return m;
}

// One static draw per material per moving assembly. Bake local transforms into
// the geometry so individual wheel, light, and trim details stay inexpensive.
export function assembly(parent) {
  const group = new T.Group(), bins = new Map();
  parent.add(group);
  function add(shape, mat, pos, rotation) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (!mat.map) g.deleteAttribute('uv');
    if (rotation) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotation)));
    if (pos) g.translate(...pos);
    if (!bins.has(mat)) bins.set(mat, []);
    bins.get(mat).push(g);
  }
  function box(mat, pos, size, radius = 0, rot) {
    add(radius ? new RoundedBoxGeometry(...size, 1, radius) : new T.BoxGeometry(...size), mat, pos, rot);
  }
  function strip(mat, a, b) {
    const xyz = [];
    for (let i=1;i<a.length;i++) xyz.push(...a[i-1],...b[i-1],...a[i], ...a[i],...b[i-1],...b[i]);
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    add(g, mat);
  }
  function rod(mat, p, q, radius, sides=6) {
    const delta = v(...q).sub(v(...p)), length = delta.length();
    const g = new T.CylinderGeometry(radius, radius, length, sides);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(v(0,1,0), delta.normalize()));
    add(g, mat, v(...p).add(v(...q)).multiplyScalar(.5).toArray());
  }
  function line(mat, points, radius, sides) {
    for (let i=1;i<points.length;i++) rod(mat,points[i-1],points[i],radius,sides);
  }
  function finish() {
    for (const [mat, geometries] of bins) {
      const mesh = new T.Mesh(mergeGeometries(geometries), mat);
      mesh.castShadow = mesh.receiveShadow = !mat.isMeshBasicMaterial;
      group.add(mesh);
      for (const g of geometries) g.dispose();
    }
    bins.clear();
    return group;
  }
  return { group, add, box, strip, rod, line, finish };
}

export function paintedLabel(w,h,draw) {
  if (typeof document === 'undefined') return plain(0xdddddd);
  const canvas = document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  draw(canvas.getContext('2d'));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshBasicMaterial({ map });
}

export function plate(number='PR-1905') {
  return paintedLabel(512,110,ctx=>{
    ctx.fillStyle = '#ebeee9'; ctx.fillRect(0,0,512,110);
    ctx.fillStyle = '#11398b'; ctx.fillRect(0,0,66,110);
    ctx.textAlign='center'; ctx.fillStyle = '#ffd645';
    for (let i=0;i<12;i++) {
      ctx.beginPath(); ctx.arc(33+18*Math.cos(i*pi/6),31+18*Math.sin(i*pi/6),2.6,0,2*pi); ctx.fill();
    }
    ctx.font='bold 34px Arial'; ctx.fillStyle='#fff'; ctx.fillText('LV',33,94);
    ctx.font='bold 96px Arial'; ctx.fillStyle='#15212d'; ctx.fillText(number,289,89,405);
  });
}

const frontZ = -1.35, rearZ = 1.31, radius = .33;

function buildWheel(parent, side, z, mats) {
  const {rubber, trim, silver, steel, red} = mats;
  const pivot = new T.Group();
  parent.add(pivot);
  pivot.position.set(side*.78,radius,z);
  const wheel = assembly(pivot);
  const face = d=>[side*d,0,0];
  const rim = (material, r, depth, offset) =>
    wheel.add(new T.CylinderGeometry(r,r,depth,32),material,face(offset),[0,0,pi/2]);
  // Radial profile of the tyre, starting on its inner bead.
  const tire = [[.196,-.094],[.258,-.111],[.303,-.109],[.324,-.096],[.33,-.073],
    [.33,.073],[.324,.096],[.303,.109],[.258,.111],[.196,.094],[.196,-.094]];
  wheel.add(new T.LatheGeometry(tire.map(([r,d])=>new T.Vector2(r,d)),40),rubber,null,[0,0,pi/2]);
  rim(trim,.204,.188,0); rim(steel,.168,.006,.097);
  wheel.add(new T.TorusGeometry(.203,.012,6,40),silver,face(.105),[0,pi/2,0]);
  wheel.add(new T.TorusGeometry(.264,.0035,4,36),trim,face(.112),[0,pi/2,0]);
  const brake = assembly(pivot);
  brake.box(red,[side*.102,.036,.13],[.016,.134,.048],.008);
  brake.finish();
  for(let i=0;i<5;i++){
    const angle = 2*pi*i/5;
    for (const s of [-1,1]) {
      const a = angle+s*.115, c=Math.cos(a), t=Math.sin(a);
      wheel.box(silver,[side*.115,.117*c,.117*t],[.019,.169,.022],0,[a+s*.11,0,0]);
    }
    wheel.rod(trim,[side*.122,.034*Math.cos(angle),.034*Math.sin(angle)],
      [side*.131,.034*Math.cos(angle),.034*Math.sin(angle)],.007);
  }
  rim(silver,.055,.03,.111); rim(trim,.023,.005,.128);
  return {pivot, rolling: wheel.finish(), z};
}

function buildBody(parent, mats) {
  const shell = assembly(parent);
  const {red, trim, shadow, silver, tail, reverse, head, orange, steel, window} = mats;
  const {box, line, strip, add, rod} = shell;

  // [longitudinal position, half-width, shoulder height, centre height].
  // The wheel arches are real cutouts in the side skin, not painted circles.
  const profile = [
    [-2.18,.647,.586,.676],[-2.13,.77,.628,.703],[-2.01,.85,.69,.741],
    [-1.76,.895,.748,.78],[-1.42,.911,.776,.816],[-1.08,.898,.792,.847],
    [-.82,.88,.808,.871],[-.38,.875,.819,.888],[.25,.88,.837,.902],
    [.80,.895,.859,.932],[1.2,.913,.88,.952],[1.6,.909,.892,.958],
    [1.92,.887,.88,.948],[2.075,.84,.859,.933],[2.154,.745,.834,.92],[2.175,.628,.824,.911]
  ];
  function cross(z) {
    const n = Math.max(1,profile.findIndex(p=>p[0]>=z));
    const a=profile[n-1], b=profile[n], t=(z-a[0])/(b[0]-a[0]);
    const lerp=i=>a[i]+t*(b[i]-a[i]);
    return [lerp(1),lerp(2),lerp(3)];
  }
  const wheelArch = .382;
  const sections = [...profile.map(p=>p[0]),-.887];
  for (const axle of [frontZ,rearZ]) {
    for (let i=0;i<=18;i++) sections.push(axle+wheelArch*Math.cos(pi*i/18));
    sections.push(axle-wheelArch-.001,axle+wheelArch+.001);
  }
  sections.sort((a,b)=>a-b);
  for (const s of [-1,1]) {
    const side = sections.map(z=>{
      const [w,b,h]=cross(z);
      const gap=Math.min(Math.abs(z-frontZ),Math.abs(z-rearZ));
      const edge=gap<=wheelArch+.00001 ? radius+Math.sqrt(Math.max(0,wheelArch**2-gap**2)) : .165;
      const bulge = Math.max(0,1-Math.abs(edge-.6)*3);
      return [[0,h,z],[s*w*.61,h-.012,z],[s*w*.87,h-.033,z],[s*w*.974,b+.009,z],
        [s*w,b-.044,z],[s*(w-.013+.025*bulge),Math.max(edge,b-.258),z],
        [s*(w-.053+.062*bulge),edge,z],[s*(w-.244),edge-.008,z]];
    });
    for(let i=1;i<side[0].length;i++) {
      // Keep the steel deck out of the passenger compartment.
      const portions = i>2 ? [side] : [
        side.filter(p=>p[0][2]<=-.887),
        side.filter(p=>p[0][2]>=1.6)
      ];
      for (const section of portions) {
        strip(i===7?shadow:red,section.map(p=>p[i-1]),section.map(p=>p[i]));
      }
    }
    for (const axle of [frontZ,rearZ]) {
      const arch=[];
      for (let i=0;i<=18;i++) {
        const z=axle+wheelArch*Math.cos(pi*i/18);
        arch.push([s*(cross(z)[0]+.01),radius+wheelArch*Math.sin(pi*i/18),z]);
      }
      arch.unshift([arch[0][0],.166,arch[0][2]]);
      arch.push([arch.at(-1)[0],.166,arch.at(-1)[2]]);
      strip(red, arch, arch.map(([x,y,z])=>[x-s*.044,y+.026,z+(z-axle)*.07]));
      strip(shadow,arch,arch.map(([x,y,z])=>[x-s*.23,y,z]));
      strip(shadow,arch.map(([x,y,z])=>[x-s*.23,y,z]),arch.map(([x,y,z])=>[x-s*.23,.165,z]));
      line(red,arch,.013);
    }
    // Sill, sculpted door shut lines, handle and mirror.
    box(red,[s*.851,.202,-.02],[.088,.103,1.875],.028);
    box(trim,[s*.856,.154,-.02],[.105,.043,1.886],.016);
    line(trim,[[-.82,.804,.869],[-.855,.695,.882],[-.766,.316,.858],
      [-.68,.275,.848],[.524,.275,.853],[.723,.369,.878],[.795,.797,.898],[.795,.879,.854]]
      .map(([z,y,w])=>[w*s,y,z]),.005);
    box(shadow,[s*.896,.749,.543],[.015,.043,.202],.007);
    box(red,[s*.909,.754,.543],[.034,.029,.186],.012);
    rod(trim,[s*.77,.898,-.572],[s*.974,.969,-.602],.032);
    box(trim,[s*.98,.97,-.595],[.206,.113,.126],.045);
    box(red,[s*.987,.988,-.61],[.219,.111,.117],.043);
    box(window,[s*.989,.98,-.532],[.164,.077,.016],.007,[0,-s*.18,0]);
    // Hood seam.
    line(trim,profile.slice(1,7).map(([z,w,b,h])=>[s*w*.72,h-.018,z]),.004);
    for(const z of [-1.885,1.886]) {
      const [w,b]=cross(z);
      box(z<0?orange:tail,[s*(w+.003),b-.067,z],[.013,.044,.108],.005,[0,s*(z<0?-.19:.14),0]);
    }
  }

  box(shadow,[0,.184,0],[1.32,.126,3.98],.045);
  box(red,[0,.399,-1.962],[1.681,.457,.478],.098);
  box(red,[0,.448,1.991],[1.72,.532,.43],.084);
  box(red,[0,.675,2.035],[1.572,.44,.293],.062);
  box(red,[0,.543,-2.051],[1.519,.261,.306],.056);
  box(trim,[0,.187,-2.08],[1.66,.067,.296],.026);
  box(shadow,[0,.339,-2.199],[.966,.191,.043],.02);
  box(trim,[0,.586,-2.2],[.655,.153,.045],.02);
  for (let i=0;i<5;i++) box(steel,[0,.54+i*.023,-2.224],[.616,.006,.009]);
  box(trim,[0,.23,2.087],[1.63,.163,.279],.05);
  box(trim,[0,.587,2.197],[.691,.213,.025],.012);
  box(red,[0,.706,2.208],[.727,.036,.041],.015);
  box(steel,[0,.688,2.213],[.656,.012,.02]);
  const number=plate();
  for(const s of [-1,1]) {
    const front = s<0;
    const y=front?.434:.585, z=front?-2.231:2.215;
    box(shadow,[0,y,z],[.567,.142,.019],.008);
    add(new T.PlaneGeometry(.542,.114),number,[0,y,z+s*.012],[0,front?pi:0,0]);
    // Lamps wrap around the front corners.
    const turn = -s*.23;
    box(shadow,[s*.562,.592,-2.156],[.457,.162,.126],.043,[0,turn,0]);
    box(head,[s*.562,.606,-2.211],[.417,.115,.038],.017,[0,turn,0]);
    box(orange,[s*.753,.603,-2.17],[.056,.106,.045],.018,[0,turn,0]);
    box(shadow,[s*.65,.331,-2.198],[.227,.129,.03],.014);
    rod(head,[s*.636,.334,-2.205],[s*.636,.334,-2.224],.046,16);
    const turnBack = s*.224;
    box(shadow,[s*.606,.731,2.14],[.49,.192,.152],.041,[0,turnBack,0]);
    box(tail,[s*.606,.732,2.204],[.463,.155,.05],.022,[0,turnBack,0]);
    box(reverse,[s*.476,.709,2.261],[.148,.032,.011],.005,[0,turnBack,0]);
    box(orange,[s*.756,.709,2.194],[.098,.032,.012],.005,[0,turnBack,0]);
    for (let j=0;j<3;j++)
      box(trim,[s*.606,.68+.037*j,2.23],[.434,.006,.007],0,[0,turnBack,0]);
    box(tail,[s*.681,.36,2.207],[.148,.029,.015],.007);
    if(s<0) for(const x of [-.67,-.55]) {
      rod(silver,[x,.206,2.146],[x,.206,2.254],.05,16);
      rod(shadow,[x,.206,2.25],[x,.206,2.257],.041,16);
    }
    line(trim,[[s*.59,.933,1.56],[s*.623,.917,2.09],[s*.63,.86,2.173]],.004);
    box(red,[s*.556,.962,2.069],[.12,.083,.073],.013);
    for(let j=0;j<3;j++) box(trim,[s*(.4+j*.119),.233,2.221],[.022,.128,.05],.005);
  }
  // Low rear wing, high-mounted stop lamp, winged emblem.
  box(red,[0,1.018,2.083],[1.57,.056,.171],.022,[-.06,0,0]);
  box(tail,[0,1.015,2.17],[.432,.027,.013],.005);
  for (const [z,y] of [[-2.235,.589],[2.181,.81]]) {
    rod(silver,[0,y,z],[0,y,z+.01],.031,12);
    for(const s of [-1,1])rod(silver,[0,y-.011,z],[s*.087,y+.025,z],.006);
  }
  shell.finish();
}

function buildCabin(parent, mats) {
  const {red, trim, window, silver, shadow} = mats;
  const roof = assembly(parent);
  // Front screen, curved roof, and sloping rear screen. Shoulder slope at
  // each side of the glass is separately defined to give the roof a crown.
  const contour = [
    [-.909,.87,.757,.01],[-.854,.91,.757,.023],[-.717,1.023,.724,.025],
    [-.432,1.213,.658,.028],[-.226,1.327,.609,.026],[-.174,1.348,.601,.028],
    [.04,1.375,.594,.03],[.459,1.378,.595,.03],[.681,1.358,.6,.028],
    [.759,1.337,.606,.026],[.837,1.304,.608,.025],[1.046,1.192,.643,.021],
    [1.357,1.027,.69,.02],[1.527,.963,.716,.019],[1.659,.943,.736,.018]
  ];
  function curve([z,h,w,drop], sign) {
    return [0,.38,.72,1].map(t=>[sign*w*t,h-drop*t*t,z+.044*t*t*(z<0?1:-1)]);
  }
  for (const s of [-1,1]) {
    const edge = contour.map(c=>curve(c,s)[3]);
    for (let i=1;i<contour.length;i++) {
      const m = i===1 || i===5 || i===10 || i===14 ? trim : (i>5 && i<10) ? red : window;
      roof.strip(m,curve(contour[i-1],s),curve(contour[i],s));
    }
    const base = edge.map(([x,y,z])=>[s*(.818+.008*z),.841+.035*(z+1),z]);
    roof.strip(red,curve(contour[0],s),curve(contour[0],s).map(([x,y,z])=>[x,y-.08,z-.045]));
    roof.strip(red,curve(contour.at(-1),s),curve(contour.at(-1),s).map(([x,y,z])=>[x,y-.08,z+.065]));
    // Close the sloping cheeks at each corner.
    const top = edge.map(([x,y,z],i)=>[x+s*.05,Math.max(base[i][1],y-.026),z]);
    roof.strip(red,edge,top);
    for(let i=1;i<base.length;i++){
      const sideMat = i===1 || i>=12 ? red : window;
      roof.strip(sideMat,[top[i-1],top[i]],[base[i-1],base[i]]);
    }
    roof.strip(red,base,base.map(([x,y,z])=>[s*.83,y-.052,z]));
    roof.line(trim,base.slice(0,12),.017);
    roof.line(silver,base.slice(0,12).map(([x,y,z])=>[x+s*.014,y+.001,z]),.005);
    roof.line(trim,top.slice(1,12),.014);
    roof.line(red,edge.slice(1,13),.017);
    // Central door pillar and swept rear quarter.
    const pillar=(z,w)=>roof.strip(trim,
      [[s*.661,1.329,z],[s*.835,.887,z]],
      [[s*.661,1.329,z+w],[s*.835,.887,z+w]]);
    pillar(.366,.097);
    roof.strip(red,[[s*.651,1.30,.655],[s*.819,.901,.97]],
      [[s*.703,1.161,1.002],[s*.826,.899,1.38]]);
    roof.line(red,[[s*.652,1.304,.657],[s*.697,1.162,.829],[s*.826,.899,1.03]],.021);
  }
  roof.box(shadow,[0,1.364,.652],[.048,.022,.104],.009);
  roof.rod(trim,[0,1.371,.652],[0,1.575,.811],.006);
  return roof.finish();
}

// A broad light from the windscreen and two side windows. Using the local
// coordinates of each moving part keeps the grain fixed as the wheel turns.
function cabinMaterials() {
  const grain=new Uint8Array(128*128);
  let state=3295;
  for(let i=0;i<grain.length;i++){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    grain[i]=state>>>24;
  }
  const map=new T.DataTexture(grain,128,128,T.RedFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter; map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true; map.needsUpdate=true;
  function finish(color,grainStrength,polish){
    const material=plain(color);
    material.customProgramCacheKey=()=> 'priekule-interior';
    material.onBeforeCompile=shader=>{
      shader.uniforms.pores={value:map};
      shader.uniforms.surface={value:new T.Vector2(grainStrength,polish)};
      const vary='varying vec3 cabNormal, cabEye, cabLocal;\n';
      shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        cabNormal=normalMatrix*normal;
        cabEye=-(modelViewMatrix*vec4(position,1.)).xyz;
        cabLocal=position;
      `);
      shader.fragmentShader=vary+'uniform sampler2D pores; uniform vec2 surface;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 n=normalize(cabNormal)*(gl_FrontFacing?1.:-1.);
        vec3 e=normalize(cabEye);
        vec2 st=(cabLocal.xy+vec2(.41,.78)*cabLocal.z);
        float p=texture2D(pores,st*4.6).r-.5;
        float worn=texture2D(pores,st*.28).r-.5;
        float soft=.43+.42*max(0.,n.z)+.79*max(0.,n.y)+.24*abs(n.x);
        vec3 r=reflect(-e,n);
        float rim=pow(1.-clamp(dot(e,n),0.,1.),3.);
        float high=pow(max(0.,dot(r,normalize(vec3(-.69,.55,.44)))),10.);
        float sky=smoothstep(.02,.85,r.y);
        float horizon=mix(.035,.78,smoothstep(.06,.12,r.y))*smoothstep(-.82,-.12,-r.y);
        vec3 spec=vec3(.78,.89,1.)*(.25*rim+.17*sky+.34*high+.48*horizon);
        outgoingLight=(outgoingLight*soft+spec*surface.y*nightState[0].w)*max(.48,1.+surface.x*(p+.17*worn));
        #include <opaque_fragment>
      `);
    };
    return material;
  }
  return {
    charcoal:finish(0x3a3b3d,.85,.042),black:finish(0x16171a,.48,.012),
    trim:finish(0x222629,.53,.019),leather:finish(0x252326,1.02,.054),
    edge:finish(0x606465,.28,.16),chrome:finish(0x92979c,.05,.97),
    pillar:finish(0x504f4c,.89,.018),thread:finish(0x967862,.15,.035)
  };
}

// Fallback for the standalone car viewer without a rear camera.
function mirrorLabel(){
  return paintedLabel(512,232,c=>{
    const sky=c.createLinearGradient(0,0,0,232);
    for(const [y,color] of [[0,'#5e829e'],[.42,'#e1eef4'],[.52,'#b3c5cd'],[.53,'#797e77'],[1,'#39444f']])sky.addColorStop(y,color);
    c.fillStyle=sky;c.fillRect(0,0,512,232);
    c.filter='blur(5px)';
    c.fillStyle='#cddaddb2';
    for(let i=0;i<37;i++){
      c.beginPath();c.ellipse(i*16,24+13*Math.sin(i*.27),25,6+3*Math.sin(i),.06,0,2*pi);c.fill();
    }
    for(let i=0;i<44;i++){
      const x=-12+i*11,h=58-38*x/512+21*Math.sin(i*.24);
      c.fillStyle=i%3?'#3e5240b5':'#68744db8';
      c.beginPath();c.ellipse(x,126-h*.44,18,h*.62,.02,0,2*pi);c.fill();
    }
    c.fillStyle='#697944';
    c.beginPath();c.moveTo(0,119);c.lineTo(324,119);c.lineTo(0,207);c.fill();
    c.strokeStyle='#e3decd';c.lineWidth=7;
    c.beginPath();c.moveTo(-2,220);c.lineTo(329,121);c.stroke();
    c.filter='none';
    c.fillStyle='#6b1928';
    c.beginPath();c.moveTo(422,232);c.quadraticCurveTo(458,111,512,73);c.lineTo(512,232);c.fill();
    c.fillStyle='#b04245';
    c.beginPath();c.moveTo(427,232);c.lineTo(456,156);c.lineTo(512,111);c.lineTo(512,158);c.fill();
    const glare=c.createLinearGradient(21,0,401,232);
    glare.addColorStop(0,'#94c2e94f');glare.addColorStop(.4,'#afd6ea1a');glare.addColorStop(1,'#93b7d348');
    c.fillStyle=glare;c.fillRect(0,0,512,232);
    const vignette=c.createRadialGradient(256,126,56,256,126,280);
    vignette.addColorStop(0,'#10223300');vignette.addColorStop(1,'#11273f85');
    c.fillStyle=vignette;c.fillRect(0,0,512,232);
  });
}

function mirrorGeometry(side){
  const w=.179,h=.082,r=.019;
  const path=new T.Shape();
  path.moveTo(r,0);path.lineTo(w-r,0);path.quadraticCurveTo(w,0,w,r);
  path.lineTo(w,h-r);path.quadraticCurveTo(w,h,w-r,h);path.lineTo(r,h);
  path.quadraticCurveTo(0,h,0,h-r);path.lineTo(0,r);path.quadraticCurveTo(0,0,r,0);
  const geo=new T.ShapeGeometry(path,6);
  const {position,uv}=geo.attributes;
  for(let i=0;i<position.count;i++){
    const u=position.getX(i)/w,v=position.getY(i)/h;
    uv.setXY(i,side<0?u:1-u,v);
  }
  return geo.translate(-w/2,-h/2,0);
}

function dial(maximum, caption, step, red=maximum*.86) {
  const revs=caption!=='km/h';
  return paintedLabel(384,384,ctx=>{
    ctx.translate(192,192);
    const depth=ctx.createRadialGradient(0,26,10,0,0,192);
    depth.addColorStop(0,'#29282a'); depth.addColorStop(.44,'#191a1c');
    depth.addColorStop(.86,'#131416');depth.addColorStop(1,'#030406');
    ctx.fillStyle = depth;ctx.fillRect(-192,-192,384,384);
    ctx.lineWidth=7;ctx.strokeStyle='#a52714';
    ctx.beginPath();ctx.arc(0,0,180,(2*red/maximum-1)*2.34-pi/2,.78);ctx.stroke();
    ctx.lineWidth=2;ctx.strokeStyle='#3d4145';
    ctx.beginPath();ctx.arc(0,0,148,-3.91,.77);ctx.stroke();
    ctx.textAlign='center'; ctx.textBaseline='middle';
    const at = (a,r)=>[r*Math.sin(a),-r*Math.cos(a)];
    for (let i=0;i<=maximum;i+=step/5) {
      const a = (2*i/maximum-1)*2.34;
      const big = i%step===0;
      ctx.strokeStyle=ctx.fillStyle=i>=red ? '#f65c39':'#e5f4ed';
      ctx.lineWidth = big ? 5 : 2;
      ctx.beginPath(); ctx.moveTo(...at(a,173)); ctx.lineTo(...at(a,big ? 150:162)); ctx.stroke();
      if (big) {
        ctx.font = 'bold 30px Arial';
        ctx.fillText(revs?i/1000:i,...at(a,120));
      }
    }
    ctx.fillStyle='#ffb568';ctx.font='bold 19px Arial';ctx.fillText(caption,0,76);
    ctx.strokeStyle='#596166';ctx.lineWidth=3;ctx.strokeRect(-61,113,122,34);
    ctx.fillStyle='#27180f';ctx.fillRect(-60,114,120,32);
    ctx.fillStyle='#ff9f4f';ctx.font='bold 26px monospace';ctx.fillText(revs?'  90°C':'PR 1905',0,131);
    const reflection=ctx.createLinearGradient(-34,-180,41,169);
    reflection.addColorStop(0,'#b1daff46');reflection.addColorStop(.49,'#acceef18');
    reflection.addColorStop(.51,'#bddfff05');reflection.addColorStop(1,'#97bed200');
    ctx.fillStyle=reflection;ctx.fillRect(-192,-192,384,384);
  });
}

/** `revs` and `speed` are the ends of the two dials. */
export function buildDash(parent, mats, {revs=8000,redline,speed=220}={}) {
  const {shadow,red} = mats;
  const dash=assembly(parent), {box,rod,add,line}=dash;
  const {charcoal,black,leather,edge,chrome,pillar,trim,thread}=cabinMaterials();
  const mirror=glowing(mirrorLabel()); // it shows a picture that is dark already
  box(black,[0,.633,-.563],[1.789,.352,.62],.044);
  add(new RoundedBoxGeometry(1.69,.122,.583,4,.059),charcoal,[0,.823,-.592]);
  box(trim,[0,.82,-.327],[1.687,.105,.038],.017);
  box(edge,[0,.799,-.29],[1.735,.014,.025],.006);
  box(chrome,[0,.798,-.275],[1.682,.002,.003]);
  box(leather,[0,.716,-.281],[1.7,.141,.032],.01);
  for(let i=0;i<228;i++){
    const x=-.821+i*.0072;
    if(x>-.168&&x<.197)continue;
    box(thread,[x,.772,-.2645],[.004,.00085,.0005]);
  }
  for (const s of [-1,1]) {
    box(trim,[s*.85,.645,-.32],[.119,.454,1.4],.032);
    box(charcoal,[s*.804,.831,-.25],[.096,.092,1.01],.035);
    box(leather,[s*.756,.78,-.236],[.03,.115,.938],.014);
    box(edge,[s*.741,.814,-.217],[.01,.012,.847],.005);
    const post=[[s*.793,.827,-.839],[s*.717,1.051,-.562],[s*.607,1.346,-.111]];
    line(black,post,.035,20);
    line(pillar,post.map(([x,y,z])=>[x-s*.014,y+.001,z+.016]),.031,22);
    line(trim,post.map(([x,y,z])=>[x-s*.04,y+.012,z+.009]),.006,9);
    add(new RoundedBoxGeometry(.103,.134,.109,4,.044),trim,[s*.766,.89,-.649],[.09,0,s*.23]);
    // The cockpit lens sits just inside the original exterior housing.
    const tilt=[-.138,-s*.234,0];
    add(new RoundedBoxGeometry(.195,.097,.022,4,.011),black,[s*.989,.98,-.522],tilt);
    add(mirrorGeometry(s),mirror,[s*.986,.982,-.508],tilt);
    line(black,[[.045+s*.363,.891,-.839],[-.248+s*.356,.912,-.863],[-.504+s*.276,.898,-.837]],.007);
    rod(trim,[.159+s*.37,.881,-.824],[-.238+s*.31,.91,-.861],.007);
  }
  for(const x of [-.716,-.074,.108,.703]) {
    add(new RoundedBoxGeometry(.153,.081,.027,3,.011),edge,[x,.832,-.302]);
    add(new RoundedBoxGeometry(.147,.075,.026,3,.011),black,[x,.832,-.299]);
    for(let k=-2;k<=2;k++) box(trim,[x+k*.023,.832,-.284],[.004,.062,.007]);
    for(let i=0;i<5;i++){
      box(trim,[x,.807+i*.012,-.28],[.13,.004,.014],.0018,[-.17,0,0]);
      box(edge,[x,.808+i*.012,-.2728],[.127,.001,.001]);
    }
    box(charcoal,[x,.832,-.27],[.028,.012,.015],.004);
    box(chrome,[x,.832,-.262],[.021,.003,.003],.001);
  }
  // Centre console with its own local radio display.
  box(black,[.017,.697,-.255],[.36,.174,.057],.009);
  const label=paintedLabel(640,96, ctx=>{
    ctx.fillStyle='#22180e';ctx.fillRect(0,0,640,96);ctx.textAlign='center';
    ctx.fillStyle='#ffa749';ctx.font='bold 69px monospace';ctx.fillText('PRIEKULE  FM',320,53);
    for(let i=0;i<43;i++)ctx.fillRect(12+i*14.5,73,4,10);
  });
  add(new T.PlaneGeometry(.226,.034),label,[.017,.742,-.224]);
  for(const x of [-.125,.159]) {
    rod(chrome,[x,.737,-.229],[x,.737,-.206],.022,20);
    rod(charcoal,[x,.737,-.212],[x,.737,-.201],.018,20);
  }
  for(let i=0;i<6;i++) box(edge,[-.073+i*.036,.704,-.222],[.03,.009,.009]);

  const center=-.355;
  box(black,[center,.824,-.411],[.434,.12,.19],.029);
  // Rounded binnacle with a rolled edge and a recessed black instrument panel.
  const hood=new T.CylinderGeometry(.218,.218,.268,64,1,false,-pi/2,pi);
  hood.scale(1,1,.54);
  add(hood,leather,[center,.862,-.463],[-pi/2,0,0]);
  const brow=new T.TorusGeometry(.214,.008,10,64,pi);
  brow.scale(1,.54,1);
  add(brow,trim,[center,.862,-.328]);
  const panel=new T.CircleGeometry(.211,64,0,pi);
  panel.scale(1,.535,1);
  add(panel,black,[center,.862,-.326]);
  for(const s of [-1,1]){
    rod(black,[center+s*.045,.826,-.285],[center+s*.202,.84,-.253],.011,18);
    rod(trim,[center+s*.147,.834,-.264],[center+s*.2,.838,-.253],.017,20);
    for(let j=0;j<4;j++)rod(edge,[center+s*(.162+j*.008),.836,-.259],[center+s*(.164+j*.008),.836,-.259],.0172,20);
  }
  const needles=[];
  for (const sign of [-1,1]) {
    const point=[center+sign*.081,.89,-.294];
    rod(shadow,[point[0],point[1],point[2]-.043],point,.079,64);
    add(new T.TorusGeometry(.0769,.004,12,72),chrome,point);
    add(new T.TorusGeometry(.073,.0014,8,72),trim,[point[0],point[1],point[2]+.002]);
    add(new T.CircleGeometry(.0725,72),glowing(dial(sign<0?revs:speed,sign<0?'×1000 rpm':'km/h',sign<0?1000:20,sign<0?redline:undefined)),
      [point[0],point[1],point[2]+.001]);
    const hand = assembly(dash.group);
    hand.group.position.set(...point);
    hand.box(glowing(plain(0xff4c25)),[0,.026,.004],[.0031,.073,.002]);
    hand.box(glowing(plain(0xffb396)),[-.0005,.029,.0052],[.0009,.065,.0004]);
    hand.rod(edge,[0,0,.006],[0,0,.008],.009,24);
    hand.rod(trim,[0,0,.008],[0,0,.01],.0073,24);
    needles.push(hand.finish());
  }

  const axis = new T.Group(); dash.group.add(axis);
  axis.position.set(center,.858,-.17);axis.rotation.x=-.285;
  const wheel = assembly(axis);
  wheel.add(new T.TorusGeometry(.178,.019,22,96),leather);
  wheel.add(new T.TorusGeometry(.178,.01965,22,6,.067),red,null,[0,0,pi/2-.0335]);
  wheel.add(new T.TorusGeometry(.165,.007,12,80),black,[0,0,.006]);
  for(let i=0;i<154;i++){
    const a=2*pi*i/154;
    const point=(r,t,z)=>[r*Math.cos(t),r*Math.sin(t),z];
    wheel.rod(thread,point(.1635,a,.013),point(.166,a+.018,.0155),.00065,5);
  }
  for(const s of [-1,1]){
    wheel.add(new T.TorusGeometry(.177,.0201,18,24,1.02),trim,null,[0,0,s===1?-.61:pi-.41]);
    for(const a of [-.61,.41]){
      wheel.add(new T.TorusGeometry(.177,.0203,16,2,.014),black,null,[0,0,s===1?a:pi-a]);
    }
  }
  for (const a of [-pi*.47,pi*.47,pi]) {
    const along = (r,z)=>[r*Math.sin(a),r*Math.cos(a),z];
    wheel.add(new RoundedBoxGeometry(.051,.137,.031,3,.014),black,along(.104,-.001),[0,0,-a]);
    wheel.add(new RoundedBoxGeometry(.031,.085,.007,3,.003),edge,along(.111,.016),[0,0,-a]);
    wheel.box(trim,along(.108,.02),[.024,.069,.004],.002,[0,0,-a]);
    if(a!==pi){
      for(const r of [.097,.117,.137]){
        wheel.box(charcoal,along(r,.023),[.017,.017,.007],.003,[0,0,-a]);
        wheel.box(chrome,along(r,.027),[.0012,.006,.001],0,[0,0,-a]);
        if(r===.137)wheel.box(chrome,along(r,.027),[.006,.0012,.001],0,[0,0,-a]);
      }
    }
  }
  wheel.add(new RoundedBoxGeometry(.163,.123,.055,5,.026),leather,[0,0,.012]);
  wheel.add(new T.TorusGeometry(.022,.002,12,64),chrome,[0,0,.041]);
  wheel.rod(black,[0,0,.039],[0,0,.042],.02,36);
  for(const s of [-1,1])wheel.rod(chrome,[0,-.006,.043],[s*.013,.005,.043],.002,10);
  const group=dash.finish();
  function connectMirrors(texture){
    const lens=group.children.find(mesh=>mesh.material===mirror);
    if(!lens)return;
    const {position,uv}=lens.geometry.attributes;
    for(let i=0;i<position.count;i++){
      const left=position.getX(i)<0;
      const u=left?uv.getX(i):1-uv.getX(i);
      uv.setX(i,(left?1:.56)-u*.56);
    }
    uv.needsUpdate=true;
    mirror.map?.dispose();
    mirror.map=texture;
    mirror.color.setHex(0xe4f0ff);
    mirror.needsUpdate=true;
  }
  return {wheel:wheel.finish(),needles,group,connectMirrors};
}

/** Darkness under the car: nearly black between the sills, gone a hand's width outside them. */
export function contactShadow(parent,[front,rear]=[-2.18,2.18],half=.9,model) {
  const edge=model?.57:.34,w=2*(half+edge),l=rear-front+2*edge,m=model?128:64,n=m*2,data=new Uint8Array(m*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<m;i++){
    if(model){
      // Body penumbra, the low sill and the four tyre contacts share one draw.
      // The plane's V axis points towards the nose once it lies on the road.
      const u=Math.abs((i+.5)/m-.5)*w,v=(front+rear)/2+(.5-(j+.5)/n)*l;
      const gap=Math.min(v-front,rear-v);
      const rim=Math.hypot(Math.max(0,u-half+.32),Math.max(0,.39-gap));
      const body=1-T.MathUtils.smoothstep(rim,.12,.87);
      const sill=1-T.MathUtils.smoothstep(rim,.18,.49);
      const dx=Math.abs(u-model.track),dz=Math.min(Math.abs(v-model.axles[0]),Math.abs(v-model.axles[1]));
      const patch=1-T.MathUtils.smoothstep(Math.hypot(dx,dz*.65),.092,.21);
      const tyre=1-T.MathUtils.smoothstep(Math.hypot(dx,dz*.74),.08,.38);
      const alpha=1-(1-.58*body-.28*sill)*(1-.69*tyre)*(1-.98*patch);
      data.set([4,5,8,Math.round(255*alpha)],(j*m+i)*4);
      continue;
    }
    const x=Math.max(0,Math.abs((i+.5)/m-.5)*w-half+.26),z=Math.max(0,Math.abs((j+.5)/n-.5)*l-l/2+edge+.30);
    const t=Math.max(0,1-Math.hypot(x,z)/.6);
    data.set([9,8,12,205*t*t*(3-2*t)],(j*m+i)*4);
  }
  const map=new T.DataTexture(data,m,n);
  map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  const plane=new T.Mesh(new T.PlaneGeometry(w,l),mat);
  plane.rotation.x=-pi/2;plane.position.set(0,model?.012:.024,(front+rear)/2);
  parent.add(plane);
}

/** Metres, facing local -Z. Positive steering turns right. */
export function makeClassic() {
  const group = new T.Group();
  group.name = 'Priekule • PR-1905';
  const mats = {
    red:lacquer(0xb90e21), window:lacquer(0x081422,true),
    trim:enamel(0x242931), rubber:enamel(0x17181c,6,0x0d0d0d),
    silver:enamel(0xd0d5da,45,0xaab3bd), steel:enamel(0x5c6366,32,0x555555),
    orange:plain(0xf49b38), shadow:plain(0x101114),
    head:glowing(plain(0xfff7dd)), tail:glowing(plain(0xb10f16)), reverse:plain(0xe0d4c7),
  };
  buildBody(group,mats);
  const roof = buildCabin(group,mats), dash = buildDash(group,mats);
  const wheels = [-1,1].flatMap(s=>[frontZ,rearZ].map(z=>buildWheel(group,s,z,mats)));
  contactShadow(group);
  const cockpit = v(-.355,1.145,.26);
  let rpm=850;
  function update(dt,speed,steering,braking,cockpitMode=false) {
    for(const wheel of wheels) {
      if (wheel.z===frontZ) wheel.pivot.rotation.y=-steering;
      wheel.rolling.rotation.x=(wheel.rolling.rotation.x-speed*dt/radius)%(pi*2);
    }
    roof.visible = !cockpitMode;
    dash.group.visible = !!cockpitMode;
    mats.tail.color.setHex(braking ? 0xff4431 : 0xb10f16);
    mats.reverse.color.setHex(speed<-.05?0xfffffb:0xc2b1ab);
    const kmh=Math.abs(speed)*3.6;
    const reduction=kmh<38?138:kmh<70?80:kmh<105?56:kmh<142?41:32;
    rpm += (Math.min(7800,840+kmh*reduction)-rpm)*(1-Math.exp(-dt*9));
    dash.wheel.rotation.z=-steering*4.4;
    dash.needles[0].rotation.z=2.34-4.68*rpm/8000;
    dash.needles[1].rotation.z=2.34-4.68*Math.min(1,kmh/220);
  }
  update(0,0,0,false,false);
  return {group,update,cockpit,connectMirrors:dash.connectMirrors};
}
