import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {radiance,skyShader} from './light.js';
import {classicMaterials,classicBody,classicCabin,axles,radius} from './classic-coupe.js';
import {classicWheel} from './classic-wheels.js';
import {finish} from './car-finish.js';
import {ultra} from './device.js';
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

/** Darkness under the car: black between the sills and where the tyres stand, gone a hand's width
 * outside the body. `model` tells where the wheels are: {axles:[z,z],track}. */
export function contactShadow(parent,[front,rear],half,{axles,track}) {
  const edge=.34,w=2*(half+edge),l=rear-front+2*edge,m=128,n=m*2,data=new Uint8Array(m*n*4),smooth=T.MathUtils.smoothstep;
  for(let j=0;j<n;j++)for(let i=0;i<m;i++){
    // The plane's V axis points towards the nose once it lies on the road.
    const u=Math.abs((i+.5)/m-.5)*w,v=(front+rear)/2+(.5-(j+.5)/n)*l;
    // Distance from the outline of the body, which is rounded at the corners. The bumpers stand
    // higher over the road than the sills and let more light in below them.
    const x=u-half+.42,z=Math.max(front-v,v-rear)+.47;
    const out=Math.hypot(Math.max(0,x),Math.max(0,z))+Math.min(0,Math.max(x,z))-.42;
    const body=.62*(1-smooth(out,-.27,.29))+.27*(1-smooth(out,-.62,-.02));
    // A tyre closes in on the road slowly ahead and behind, but its side wall is upright.
    const dx=Math.abs(u-track),dz=Math.min(Math.abs(v-axles[0]),Math.abs(v-axles[1]));
    const patch=1-smooth(Math.hypot(dx,dz*.72),.085,.165),tyre=1-smooth(Math.hypot(dx,dz*.66),.06,.29);
    data.set([4,5,8,Math.round(255*(1-(1-body)*(1-.52*tyre)*(1-.94*patch)))],(j*m+i)*4);
  }
  const map=new T.DataTexture(data,m,n);
  map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  const plane=new T.Mesh(new T.PlaneGeometry(w,l),mat);
  plane.rotation.x=-pi/2;plane.position.set(0,.012,(front+rear)/2);
  plane.userData.contactShadow=true;plane.userData.outline={front,rear,half,axles};
  parent.add(plane);
}

// Only the player's shadow needs to follow each crease of the terrain
// mesh. The showroom has a flat floor and distant cars keep one quad.
export function terrainShadow(parent,ground,plane=parent.children.find(o=>o.userData.contactShadow),lift=.018){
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
      pos.setZ(i,(ground(point.x,point.z)+lift-point.y)/matrix.elements[9]);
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
  for(const wheel of wheels)wheel.front=wheel.z===axles[0];
  return {group,wheels,update,cockpit:dash?.eye??cockpit,tilt:dash?.tilt,instruments:dash?.instruments,street,connectMirrors:dash?.connectMirrors};
}
