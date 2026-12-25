// Aizputes iela 14B. Street elevation from the night photo, rear wing
// estimated from the surveyed outline. x runs to the right from the left gable foot.
import * as T from 'three';
import {DARK} from './surfaces.js';
import {porch} from './gaisma-porch.js';
import {coffee} from './gaisma-coffee.js';

const signX=3.18,signY=2.93,machine=8.54;

// Individual red letters, with a folded rim and the brighter spots of the bulbs.
function letters({box,lit}){
  box(signX,signY-.12,.056,2.29,.038,.06,0x423734);
  lit(signX,signY,.112,2.62,.63,'GAISMA','transparent','#f41511',c=>{
    c.font='900 136px Arial, sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    const name='GAISMA';
    c.strokeStyle='#671619';c.lineWidth=13;c.strokeText(name,256,72,481);
    c.strokeStyle='#ffae73';c.lineWidth=6;c.strokeText(name,256,69,481);
    c.fillStyle='#ff0512';c.fillText(name,256,69,481);
    c.globalCompositeOperation='source-atop';
    for(const [x,y] of [[48,85],[61,35],[132,74],[206,55],[259,82],[345,55],[454,68]]){
      const g=c.createRadialGradient(x,y,0,x,y,30);
      g.addColorStop(0,'#ffec62');g.addColorStop(.38,'#ff5a00');g.addColorStop(1,'#ff370000');
      c.fillStyle=g;c.fillRect(x-37,y-37,74,74);
    }
  });
}

// Keep the light local to this shop. The sign is a line source and the lamp
// under the coffee canopy shines down the siding and across the pavers.
function illuminated(base){
  const m=base.clone();
  m.customProgramCacheKey=()=>base.customProgramCacheKey()+'-gaisma';
  m.onBeforeCompile=(s,renderer)=>{
    base.onBeforeCompile(s,renderer);
    s.vertexShader='varying vec3 shopPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n shopPoint=position;');
    s.fragmentShader='varying vec3 shopPoint;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      if(nightState[0].z>0. && shopPoint.z>-.12){
        vec3 p=shopPoint-vec3(${signX},${signY},.12);
        p.x=max(abs(p.x)-1.04,0.);
        float red=.13/(1.+18.*dot(p,p));
        vec3 q=shopPoint-vec3(${machine},2.16,.82);
        float warm=3.15*(1.-.93*smoothstep(-.25,1.02,q.y))/(1.+dot(q,q));
        totalEmissiveRadiance+=nightState[0].z*diffuseColor.rgb*(vec3(1.,.04,.015)*red+vec3(1.,.88,.71)*warm);
      }`);
  };
  return m;
}

export function gaisma(k,b){
  const {box,wall,put,pave,window,local,level}=k;
  const L=Math.hypot(b.p[8][0]-b.p[9][0],b.p[8][1]-b.p[9][1]),door=L/2;
  const {eaves,ridge}=b.fit,peak=5.64,rise=ridge-eaves,white=0xf5f2e9,roof=0x8c3d37;
  wall(door,-4.32,L,8.64,eaves,0xe5dfcf);
  // Lower yard extension, with its recessed loading door.
  wall(5.89,-9.6,11.78,1.93,3.4,0xd3c5a9,1);
  wall(6.26,-12.68,9.78,4.27,3.37,0xd3c5a9,1);
  wall(10.78,-13.33,1.98,5.55,3.06,0xcfc3b2);
  box(5.89,3.43,-9.6,12.12,.13,2.15,roof,3);
  box(6.26,3.39,-12.6,10.05,.15,4.77,roof,3);
  box(10.78,3.1,-13.45,2.27,.13,5.57,0x656163,3);
  local(6,-14.82,Math.PI,()=>{
    box(0,1.23,.005,2.65,2.53,.1,0x504840);
    for(const x of [-.61,.61])box(x,1.21,.06,1.2,2.38,.04,0x79736b,2);
    for(const x of [-2.64,2.78])window(x,1.55,0,1.04,.61,1,white);
  });
  for(const z of [0,-8.64]){
    const face=new T.BufferGeometry();
    face.setAttribute('position',new T.Float32BufferAttribute([0,0,0,L,0,0,peak,rise,0],3));
    face.computeVertexNormals();
    put(face,0,eaves,z,0xd7d4ca);
  }
  for(const end of [0,L]){
    const dx=end-peak,tilt=-Math.atan(rise/dx),span=Math.hypot(dx,rise)+.22,mid=peak+dx/2+Math.sign(dx)*.09;
    box(mid,eaves+rise/2-.03,-4.32,span,.13,9.16,roof,3,0,tilt);
    box(mid,eaves+rise/2-.085,.262,span,.135,.066,white,0,0,tilt);
    box(mid,eaves+rise/2+.003,.29,span,.068,.071,roof,0,0,tilt);
    box(end,eaves/2,.026,.092,eaves,.075,white);
    box(end+Math.sign(dx)*.14,eaves-.116,-4.32,.16,.12,9.12,0x593e37);
  }
  box(peak,ridge+.044,-4.32,.21,.076,9.27,roof);
  // Overlapping pale horizontal siding, cut to the unequal roof slopes.
  for(let y=.215;y<ridge;y+=.117){
    const t=Math.max(0,(y-eaves)/rise);
    box(peak*t+door*(1-t),y,.015,L*(1-t),.109,.024,0xebeae2,0,-.14);
  }
  k.behind(DARK);
  for(const [x,w] of [[2.55,.59],[4.42,.59],[11.03,.82]])window(x,1.68,0,w,.5,1,white);
  for(const x of [5.43,6.14])window(x,3.84,0,.45,.89,1,white);
  local(L,-4.32,Math.PI/2,()=>{
    for(const x of [-2.86,-.24,2.48])window(x,1.65,0,1.09,.61,1,white);
    k.pipe(-4.05,.09,eaves);
  });
  pave(5.18,2.95,11.24,5.95);
  box(10.75,level(10.75,2)+.113,2,.106,.12,4,0x9d9587);
  // Small steel bin beside the right edge of the step.
  const base=level(8.04,1.15)+.084;
  k.tube(8.04,base+.24,1.15,.14,.46,0x89877e,.168);
  k.tube(8.04,base+.47,1.15,.174,.034,0x55534c);
  letters(k);
  porch(k,door,level(door,.5)+.084);
  coffee(k,machine,level(machine,.5)+.084);

  const mesh=k.finish();
  mesh.traverse(o=>{
    if(!Array.isArray(o.material)){o.material=illuminated(o.material);return}
    const mats=o.material=o.material.slice();
    // Basic materials normally dim with the sky. These letters and displays have bulbs.
    mats[7]=Object.assign(mats[7].clone(),{defines:{GLOW:1}});
    for(const {materialIndex:i} of o.geometry.groups)if(i===0||i===4)mats[i]=illuminated(mats[i]);
  });
  return mesh;
}
