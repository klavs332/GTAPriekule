import * as T from 'three';
import {H,roadHeight} from './height.js';
import {atGetz} from './ditch.js';
import {winter} from './season.js';
import {light,medium} from './device.js';

// Taller clumps rooted along the wet bottom of the roadside ditch. Keep
// the wheel tracks clear and use the same positions in both seasons.
export function ditchGrass(){
 const y=roadHeight(),p=[],colours=[],colour=new T.Color();
 let seed=2008;
 const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<185;i++){
   const u=16*next()-8,v=1.31+1.15*next();
   if(Math.abs(u)<.92&&v<1.85)continue;
   const [x,z]=atGetz(u,v),h=y(x,z)-.028;
   const size=(.19+.38*next())*(winter?.64:1);
   colour.setHex(winter?0xb5a179:next()<.23?0xc1ac61:0x87963f);
   for(let j=0;j<10;j++){
     const a=next()*Math.PI*2,f=Math.sin(a),g=Math.cos(a),r=.012+next()*.014;
     const X=x+f*.08,Z=z+g*.08,tip=size*(.46+.64*next());
     p.push(X-g*r,h,Z+f*r,X+g*r,h,Z-f*r,X+f*.15,h+tip,Z+g*.15);
     for(const shade of [.26,.33,.84+next()*.46])colours.push(colour.r*shade,colour.g*shade,colour.b*shade);
   }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 geometry.computeVertexNormals();
 const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 mesh.receiveShadow=true;
 return mesh;
}

/**
 * Blades of grass on the lawns around the camera. The field is a square grid
 * that wraps around, so driving on only fills the row that comes into reach.
 */
export function grass(scene,lawn,uniforms){
 if(winter||light||medium)return {update(){},show(){}};
 const N=104,STEP=.25,HALF=N*STEP/2,at=new Float32Array(N*N*4),cells=new Int32Array(N*N*2).fill(1<<30);
 const geo=new T.InstancedBufferGeometry(),pos=[],index=[];
 // Four leaning blades to a tuft, narrow at the top.
 for(let k=0;k<4;k++){
  const a=k*1.7+.4,c=Math.cos(a),s=Math.sin(a),x=c*.055,z=s*.055;
  pos.push(x-s*.017,0,z+c*.017, x+s*.017,0,z-c*.017, x*2.3,1-.17*k,z*2.3);
  index.push(k*3,k*3+1,k*3+2);
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('normal',new T.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3));
 geo.setIndex(index);
 const spots=new T.InstancedBufferAttribute(at,4).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('spot',spots);geo.instanceCount=N*N;
 const middle={value:new T.Vector2()};
 const material=new T.MeshLambertMaterial({side:T.DoubleSide});material.defines={NO_SNOW:1};
 material.onBeforeCompile=shader=>{
  shader.uniforms.photo=uniforms.photo;shader.uniforms.middle=middle;
  shader.vertexShader='attribute vec4 spot;uniform sampler2D photo;uniform vec2 middle;varying vec3 blade;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   // The same aerial tint as the lawn below, so the blades grow out of it.
   vec3 aerial=texture2D(photo,vec2((spot.x+1500.)/4000.,(1350.-spot.z)/3850.)).rgb;
   float bare=(1.-smoothstep(.01,.075,aerial.g-aerial.b))*smoothstep(.365,.63,dot(aerial,vec3(.3,.5,.2)));
   float reach=1.-smoothstep(${(HALF*.62).toFixed(1)},${(HALF*.97).toFixed(1)},distance(spot.xz,middle));
   float tall=(.07+.10*fract(spot.w*7.31))*reach*(1.-bare)*step(0.,spot.w),turn=spot.w*6.283;
   vec3 transformed=vec3(position.x*cos(turn)-position.z*sin(turn),position.y*tall,position.x*sin(turn)+position.z*cos(turn));
   transformed.xz*=.8+.9*fract(spot.w*3.7);transformed*=step(.02,tall);
   transformed+=spot.xyz;
   vec3 local=clamp((aerial-vec3(.18,.20,.25))*1.28+vec3(.24,.34,.12),.10,.83);
   // The roots sit in the shade. Only some blades within a tuft have
   // bleached tips, most often where the aerial colour is already dry.
   vec3 green=mix(vec3(.34,.40,.20),local,.34);
   float dry=smoothstep(.70,1.,fract(spot.w*17.9+position.y*1.7));
   dry*=.28+.43*(1.-smoothstep(.0,.13,local.g-local.r));
   vec3 stem=mix(green,vec3(.62,.54,.31),dry*position.y);
   blade=pow(stem*(.74+.45*position.y+.20*fract(spot.w*13.7)),vec3(2.2));`);
  shader.fragmentShader='varying vec3 blade;\n'+shader.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=blade;')
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
 };
 const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh);
 let ci=1e9,cj=1e9,retry=0;
 return {
  show(value){mesh.visible=value},
  update(x,z){
   if(!mesh.visible)return;
   middle.value.set(x,z);
   const i0=Math.floor(x/STEP),j0=Math.floor(z/STEP);
   if(i0===ci&&j0===cj&&!retry)return;
   ci=i0;cj=j0;
   let changed=false,waiting=false;
   for(let j=j0-N/2;j<j0+N/2;j++)for(let i=i0-N/2;i<i0+N/2;i++){
    const slot=((j%N+N)%N)*N+(i%N+N)%N;
    if(cells[slot*2]===i&&cells[slot*2+1]===j)continue;
    let r=Math.imul(i,374761393)+Math.imul(j,668265263);r=Math.imul(r^r>>>13,1274126177);r=((r^r>>>16)>>>0)/4294967296;
    const u=(i+.15+.7*r)*STEP,v=(j+.15+.7*(r*17.3%1))*STEP,green=lawn(u,v);
    changed=true;
    if(green===null){waiting=true;at[slot*4+3]=-1;cells[slot*2]=1<<30;continue} // tile not painted yet
    cells[slot*2]=i;cells[slot*2+1]=j;
    at[slot*4]=u;at[slot*4+2]=v;at[slot*4+3]=green?r:-1;
    if(green)at[slot*4+1]=H(u,v)-.012;
   }
   retry=waiting;
   if(changed)spots.needsUpdate=true;
  }
 };
}
