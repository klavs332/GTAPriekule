import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {radiance,skyShader} from './light.js';
import {classicMaterials,classicBody,classicCabin,axles,radius} from './classic-coupe.js';
import {classicWheel} from './classic-wheels.js';
import {finish} from './car-finish.js';
import {ultra} from './device.js';

const pi = Math.PI;
const v = (x, y, z) => new T.Vector3(x, y, z);
export const plain = color => new T.MeshBasicMaterial({ color, side: T.DoubleSide });
/** Stays bright at night, see night.js. */
export const glowing = m => { m.defines={...m.defines,GLOW:1}; return m };
export const enamel = (color, shine = 18, specular = 0x262626) =>
  new T.MeshPhongMaterial({ color, shininess: shine, specular, side: T.DoubleSide });

// Shared sky reflection with a narrow highlight along the waistline.
// `like` gives mirrors and trims of a detailed car the finish of its panels.
export function lacquer(color, glass = false, like) {
  if (ultra && !glass) return finish(enamel(color,410,0x303030), like ? 'paint' : new T.Color(color).g > .1 ? 'bright' : 'gloss');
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
  const label = paintedLabel(512,110,ctx=>{
    ctx.fillStyle = '#ebeee9'; ctx.fillRect(0,0,512,110);
    ctx.fillStyle = '#11398b'; ctx.fillRect(0,0,66,110);
    ctx.textAlign='center'; ctx.fillStyle = '#ffd645';
    for (let i=0;i<12;i++) {
      ctx.beginPath(); ctx.arc(33+18*Math.cos(i*pi/6),31+18*Math.sin(i*pi/6),2.6,0,2*pi); ctx.fill();
    }
    ctx.font='bold 34px Arial'; ctx.fillStyle='#fff'; ctx.fillText('LV',33,94);
    ctx.font='bold 96px Arial'; ctx.fillStyle='#15212d'; ctx.fillText(number,289,89,405);
  });
  return ultra && label.map ? pressed(label.map) : label;
}
/** The plate as pressed sheet metal: it stands in the light and shade of the street, its raised letters
 * and rim catch the sun, and at night the small lamp over the rear one is lit. */
function pressed(map) {
  const m = new T.MeshPhongMaterial({map,shininess:70,specular:0x3a3a3a,side:T.DoubleSide});
  m.defines = {NO_SNOW:1};
  m.customProgramCacheKey = () => 'pressed-plate';
  m.onBeforeCompile = shader => {
    shader.vertexShader = 'varying float behind;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n behind=step(0.,position.z);');
    shader.fragmentShader = 'varying float behind;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 sheet=min(vMapUv,1.-vMapUv)*vec2(520.,112.); // millimetres to the edge
      float brim=min(sheet.x,sheet.y),edge=max(.4,fwidth(brim));
      float press=dot(texture2D(map,vMapUv-vec2(.0016,-.008)).rgb-diffuseColor.rgb,vec3(.33))*(1.-smoothstep(.0008,.004,fwidth(vMapUv.x)));
      diffuseColor.rgb*=.93+.16*press;
      diffuseColor.rgb*=1.-.55*exp(-pow((brim-4.)/max(1.1,edge),2.));
      diffuseColor.rgb*=mix(1.,.80+.2*smoothstep(0.,.5,vMapUv.y),1.);
    `).replace('#include <opaque_fragment>',`
      if(nightState[0].x>0.){float lamp=length((vMapUv-vec2(.5,1.2))*vec2(1.1,1.));
       outgoingLight+=diffuseColor.rgb*vec3(1.,.86,.62)*behind*nightState[0].x*.62*(1.-smoothstep(.25,1.35,lamp));}
      #include <opaque_fragment>`);
  };
  return m;
}

// A broad light from the windscreen and two side windows. Using the local
// coordinates of each moving part keeps the grain fixed as the wheel turns.
function cabinMaterials(finishStyle) {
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
    material.customProgramCacheKey=()=>finishStyle?.name??'priekule-interior';
    material.onBeforeCompile=shader=>{
      shader.uniforms.pores={value:map};
      shader.uniforms.surface={value:new T.Vector2(grainStrength*(finishStyle?.grain??1),material.userData.polish??polish)};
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
        vec3 r=reflect(-e,n);
        float rim=pow(1.-clamp(dot(e,n),0.,1.),3.);
        ${finishStyle?.lighting??`
        float soft=.43+.42*max(0.,n.z)+.79*max(0.,n.y)+.24*abs(n.x);
        float high=pow(max(0.,dot(r,normalize(vec3(-.69,.55,.44)))),10.);
        float sky=smoothstep(.02,.85,r.y);
        float horizon=mix(.035,.78,smoothstep(.06,.12,r.y))*smoothstep(-.82,-.12,-r.y);
        vec3 spec=vec3(.78,.89,1.)*(.25*rim+.17*sky+.34*high+.48*horizon);
        outgoingLight=(outgoingLight*soft+spec*surface.y*nightState[0].w)*max(.48,1.+surface.x*(p+.17*worn));
        `}
        #include <opaque_fragment>
      `);
    };
    return material;
  }
  return {
    charcoal:finish(0x3a3b3d,.85,.042),black:finish(0x16171a,.48,.012),
    trim:finish(0x222629,.53,.019),leather:finish(0x252326,1.02,.054),
    edge:finish(0x606465,.28,.16),chrome:finish(0x92979c,.05,.97),
    satin:finish(0x747a80,.56,.235),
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

/** Door tops, pillars, wipers and mirror glass can frame different dashboards.
 * All the mirrors sample the same rear camera, including the optional centre one. */
export function cabinFrame(parent,{mirrorArms=false,centreMirror=false,finishStyle}={}){
  const dash=assembly(parent),{group,box,rod,line,add}=dash;
  const materials=cabinMaterials(finishStyle),{charcoal,black,leather,edge,pillar,trim}=materials;
  const mirror=glowing(mirrorLabel());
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
    if(mirrorArms)line(black,[[s*.79,.856,-.57],[s*.885,.91,-.542],[s*.956,.965,-.534]],.024,10);
    add(new RoundedBoxGeometry(.195,.097,.022,4,.011),black,[s*.989,.98,-.522],tilt);
    add(mirrorGeometry(s),mirror,[s*.986,.982,-.508],tilt);
    line(black,[[.045+s*.363,.891,-.839],[-.248+s*.356,.912,-.863],[-.504+s*.276,.898,-.837]],.007);
    rod(trim,[.159+s*.37,.881,-.824],[-.238+s*.31,.91,-.861],.007);
  }
  if(centreMirror){
    const tilt=[.115,-.24,0];
    rod(black,[0,1.381,-.16],[0,1.29,-.198],.014,12);
    box(black,[0,1.291,-.18],[.246,.077,.034],.016,tilt);
    add(mirrorGeometry(-1).scale(1.28,.76,1),mirror,[-.00435,1.288,-.162],tilt);
    box(black,[0,1.25,-.172],[.033,.013,.024],.005,tilt);
  }
  function connectMirrors(texture){
    const lens=group.children.find(mesh=>mesh.material===mirror);
    if(!lens)return;
    const {position,uv}=lens.geometry.attributes;
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),left=x<0;
      if(Math.abs(x)<.2){uv.setX(i,.96-.92*uv.getX(i));continue}
      const u=left?uv.getX(i):1-uv.getX(i);
      uv.setX(i,(left?1:.56)-u*.56);
    }
    uv.needsUpdate=true;
    mirror.map?.dispose();
    mirror.map=texture;
    mirror.color.setHex(0xe4f0ff);
    mirror.needsUpdate=true;
  }
  return {dash,materials,connectMirrors};
}

/** `revs` and `speed` are the ends of the two dials. */
export function buildDash(parent, mats, {revs=8000,redline,speed=220,mirrorArms=false}={}) {
  const {shadow,red} = mats;
  const {dash,materials,connectMirrors}=cabinFrame(parent,{mirrorArms});
  const {box,rod,add}=dash,{charcoal,black,leather,edge,chrome,trim,thread}=materials;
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
  return {wheel:wheel.finish(),needles,group,connectMirrors};
}

/** Darkness under the car: black between the sills and round the tyres, soft and gone half a metre outside them. */
export function contactShadow(parent,[front,rear]=[-2.18,2.18],half=.9,model) {
  const edge=.52,w=2*(half+edge),l=rear-front+2*edge,m=128,n=m*2,data=new Uint8Array(m*n*4),step=T.MathUtils.smoothstep;
  for(let j=0;j<n;j++)for(let i=0;i<m;i++){
    // The plane's V axis points towards the nose once it lies on the road.
    const u=Math.abs((i+.5)/m-.5)*w,v=(front+rear)/2+(.5-(j+.5)/n)*l;
    // Metres outside the outline seen from above, with rounded corners. Negative below the car.
    const out=Math.hypot(Math.max(0,u-half+.34),Math.max(0,.34-Math.min(v-front,rear-v)))-.34;
    const body=out<0?.60+.31*(1-step(out,-.30,0)):.60*Math.exp(-out/.15)*(1-step(out,.26,edge));
    let light=1-body;
    if(model){
      const dz=Math.min(Math.abs(v-model.axles[0]),Math.abs(v-model.axles[1]));
      const tyre=Math.hypot(Math.max(0,Math.abs(u-model.track)-.085),Math.max(0,dz-.07));
      light*=(1-.5*(1-step(tyre,0,.27)))*(1-.96*(1-step(tyre,0,.085)));
    }
    data.set([4,5,8,Math.round(255*(1-light))],(j*m+i)*4);
  }
  const map=new T.DataTexture(data,m,n);
  map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  const plane=new T.Mesh(new T.PlaneGeometry(w,l),mat);
  plane.rotation.x=-pi/2;plane.position.set(0,.012,(front+rear)/2);
  plane.userData.contactShadow=true;
  parent.add(plane);
}

// Only the player's shadow needs to follow each crease of the terrain
// mesh. The showroom has a flat floor and distant cars keep one quad.
export function terrainShadow(parent,ground){
  const plane=parent.children.find(o=>o.userData.contactShadow);
  const {width,height}=plane.geometry.parameters;
  plane.geometry.dispose();
  plane.geometry=new T.PlaneGeometry(width,height,8,16);
  const pos=plane.geometry.attributes.position.setUsage(T.DynamicDrawUsage);
  const matrix=new T.Matrix4(),point=new T.Vector3(),last=new T.Matrix4();
  plane.position.y=0;
  return ()=>{
    parent.updateMatrix();
    if(last.equals(parent.matrix))return;
    last.copy(parent.matrix);
    plane.updateMatrix();
    matrix.multiplyMatrices(parent.matrix,plane.matrix);
    for(let i=0;i<pos.count;i++){
      point.set(pos.getX(i),pos.getY(i),0).applyMatrix4(matrix);
      pos.setZ(i,(ground(point.x,point.z)+.018-point.y)/matrix.elements[9]);
    }
    pos.needsUpdate=true;
  };
}

/** Metres, facing local -Z. Positive steering turns right. */
export function makeClassic({remote=false,phone=false,color,plate}={}) {
  const group = new T.Group(), lod=remote||phone;
  group.name = 'Priekule • PR-1905';
  const street=lod?null:{townView:{value:null},useTownView:{value:false}};
  const mats=classicMaterials(street);
  if(color!=null)mats.red.color.set(color);
  mats.red.userData.body='paint';
  classicBody(group,mats,lod,plate);
  const roof=classicCabin(group,mats,lod), dash=remote?null:buildDash(group,mats);
  const wheels=[-1,1].flatMap(s=>axles.map(z=>classicWheel(group,s,z,mats,lod)));
  contactShadow(group,[-2.18,2.18],.9,{axles,track:.78});
  const cockpit=v(-.355,1.145,.26);
  mats.head.emissive.setHex(0xffefd0);
  mats.tail.emissive.setHex(0xff170e);
  mats.reverse.emissive.setHex(0xfff9ea);
  let rpm=850;
  function update(dt,speed,steering,braking,cockpitMode=false,wheelspin=0,headlights=.1,revs) {
    for(const wheel of wheels) {
      const front=wheel.z===axles[0];
      if (front) wheel.pivot.rotation.y=-steering;
      const v=wheel.v=front?speed:speed+wheelspin;
      wheel.rolling.rotation.x=(wheel.rolling.rotation.x-v*dt/radius)%(pi*2);
    }
    roof.visible=!cockpitMode;
    mats.head.emissiveIntensity=2.1*headlights;
    mats.tail.emissiveIntensity=braking?1.09:.075+.21*headlights;
    mats.reverse.emissiveIntensity=speed<-.05?5:.25;
    if(!dash)return;
    dash.group.visible=!!cockpitMode;
    const kmh=Math.abs(speed)*3.6;
    const reduction=kmh<38?138:kmh<70?80:kmh<105?56:kmh<142?41:32;
    if(typeof revs==='number')rpm=T.MathUtils.clamp(revs,0,8000);
    else rpm += (Math.min(7800,840+kmh*reduction)-rpm)*(1-Math.exp(-dt*9));
    dash.wheel.rotation.z=-steering*4.4;
    dash.needles[0].rotation.z=2.34-4.68*rpm/8000;
    dash.needles[1].rotation.z=2.34-4.68*Math.min(1,kmh/220);
  }
  update(0,0,0,false,false);
  for(const wheel of wheels)wheel.front=wheel.z===axles[0];
  return {group,wheels,update,cockpit,street,connectMirrors:dash?.connectMirrors};
}
