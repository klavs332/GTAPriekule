// From the driver's seat the car hides more than half of the picture. The town is drawn first and the car last, because
// the shades and the motion blur in between belong to the town alone. So without this the street behind the dashboard
// would be lit in full, only to be covered. Here the cabin first leaves its bare outline: how far it is, and one
// colour that tells post-fine.js and speed-view.js that there is no town at this point. (Alpha already means light beyond white.)
// The ordinary graphics leave the outline empty instead: post.js goes by its distance, speed-view.js by the missing alpha.
import * as T from 'three';
import {ultra} from './device.js';

/** GLSL: `outline(c)` tells whether a point is only this outline. A point of the town that has the very same colour,
 * all but black, would merely go without its shade. */
export const outlineShader=`
 bool outline(vec3 c){return all(lessThan(abs(c-vec3(2.,0.,2.)/255.),vec3(.0015)));}
`;
/** While the outline is there: what is nearer than this, in metres, is the cabin. For smoke and haze, which fade out in front of things. */
export const masked={near:0};
const shapes=new Map();
function material(side){
 let m=shapes.get(side);
 if(!m){
  // A little behind the real thing, which then always covers it.
  m=new T.ShaderMaterial({side,blending:T.NoBlending,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:4,
   vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`void main(){gl_FragColor=${ultra?'vec4(2./255.,0.,2./255.,1.)':'vec4(0.)'};}`});
  m.name='salona siluets';shapes.set(side,m);
  // All cabins share it for the whole game, and a car that is thrown away disposes of everything on it. three.js would then number the same
  // shader anew and build it once more, and the first look from the seat of the next car waited for that: 0.5 s on average, up to 2.1.
  m.dispose=()=>{};
 }
 return m;
}
/** Adds the outline to everything solid of a cabin, `group`. The function returned turns it on and off; without a cabin it does nothing. */
export function cabinMask(group){
 const made=[],solid=[];
 group?.traverse(o=>{
  const m=o.material;
  // Only what the shader of the cabin draws as it is: nothing cut out, bent or see-through.
  if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&m?.userData?.cabin&&m.visible&&m.opacity===1&&!m.transparent&&!m.alphaTest&&!o.geometry.groups.length)solid.push(o);
 });
 for(const o of solid){
  const mesh=new T.Mesh(o.geometry,material(o.material.side));
  // Before the town (0) and the marks on the road (-1).
  mesh.renderOrder=-2;mesh.visible=false;mesh.raycast=()=>{};mesh.matrixAutoUpdate=false;mesh.name='Salona siluets';
  o.add(mesh);made.push(mesh);
 }
 let on=false;
 return value=>{if(value!==on){on=value;masked.near=on&&made.length?3:0;for(const m of made){m.visible=on;m.geometry=m.parent.geometry}}};
}
