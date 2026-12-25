import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {radiance,skyShader} from './light.js';
import {classicMaterials,classicBody,classicCabin,axles,radius} from './classic-coupe.js';
import {classicWheel} from './classic-wheels.js';
import {classicDash} from './dash-simple.js';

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
  const roof=classicCabin(group,mats,lod), dash=remote?null:classicDash(group,{},{paint:mats.red});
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
      const v=front?speed:speed+wheelspin;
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
  return {group,update,cockpit:dash?.eye??cockpit,tilt:dash?.tilt,instruments:dash?.instruments,street,connectMirrors:dash?.connectMirrors};
}
