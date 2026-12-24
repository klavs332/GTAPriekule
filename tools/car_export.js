import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';

// The shader hooks are specific to the game. Replace them on a copy with
// editable PBR materials for tools such as Blender, preserving the real mesh,
// wheel pivots, UVs and texture maps. Leave the driving model untouched.
export async function exportBMW(car){
 const model=car.group.clone();
 model.userData={credit:'BMW E46 MSport by Ricy (ngon_3d), adapted for Priekule',
  source:'https://sketchfab.com/3d-models/none-614c2f1660474178a1d4717b7492d1c7',
  license:'https://creativecommons.org/licenses/by/4.0/'};
 const materials=new Map();
 function material(src){
  if(materials.has(src))return materials.get(src);
  const name=src.name||'trim';
  const [metalness,roughness]=({
   paint:[.62,.26],glass:[0,.13],clear:[0,.09],mirror:[1,.055],wheel:[.83,.24],
   rotor:[.86,.41],alloy:[.85,.29],chrome:[.97,.16],lamp:[.74,.19],tail:[.13,.21],
   hardware:[.82,.33],caliper:[.61,.39],tyre:[0,.59],rearTyre:[0,.59],tread:[0,.73]
  })[name]||[.025,.66];
  const m=new T.MeshPhysicalMaterial({name,color:src.color,map:src.map,metalness,roughness,
   side:src.side,transparent:!!src.transparent,opacity:name==='glass'?.64:src.opacity});
  if(name==='paint'){m.clearcoat=1;m.clearcoatRoughness=.095}
  if(name==='mirror')m.color.set(0xdce9f1);
  materials.set(src,m);return m;
 }
 model.updateMatrixWorld(true);
 model.traverse(o=>{
  if(!o.isMesh)return;
  // The contact shadow belongs to the road.
  if(o.material.map?.isDataTexture&&o.material.transparent){o.visible=false;return}
  o.material=material(o.material);
  const ao=o.geometry.getAttribute("cavity");
  if(ao){
   o.geometry=o.geometry.clone();
   o.geometry.setAttribute("cavity",new T.Float32BufferAttribute(Float32Array.from(ao.array,v=>v/255),1));
   // The game flattens only the rubber touching the road in its vertex
   // shader. Preserve this parked pose when the editor opens the GLB.
   if(o.name==='wheel tyre'||o.name==='wheel tread'){
    const m=o.matrixWorld.elements,down=new T.Vector3(-m[1],-m[5],-m[9]).normalize();
    const p=o.geometry.attributes.position,v=new T.Vector3();
    for(let i=0;i<p.count;i++){
     v.fromBufferAttribute(p,i);
     const h=down.dot(v);
     v.x+=.003*T.MathUtils.smoothstep(h,.265,.316)*Math.sign(v.x)*T.MathUtils.smoothstep(Math.abs(v.x),.068,.11);
     v.addScaledVector(down,-Math.max(0,h-.3129));
     p.setXYZ(i,v.x,v.y,v.z);
    }
   }
  }
  if(!o.name)o.name=o.material.name;
 });
 const exporter=new GLTFExporter();
 return await exporter.parseAsync(model,{binary:true,onlyVisible:true});
}
