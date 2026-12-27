// One WebGL 1 program shared by the road, vehicles and buildings. No floating point targets,
// shadow passes, post-processing or WebGL 2 shader syntax.
import * as T from 'three';
import {sky} from './night.js';

const vertex=`
attribute vec3 position, normal, paint;
attribute vec2 uv;
uniform mat4 viewProjection, model;
uniform mat3 transform;
uniform vec3 tint;
uniform float night, lit;
varying vec3 colour;
varying vec2 at;
varying float fog;
void main(){
 gl_Position=viewProjection*model*vec4(position,1.);
 vec3 n=mat3(model)*normal;
 float light=dot(n,n)>.00001?clamp(.86+dot(normalize(n),vec3(.21,.29,.07)),.46,1.2):1.;
 float d=gl_Position.w;
 fog=smoothstep(42.,135.,d);
 colour=sqrt(max(vec3(0.),paint*tint))*mix(1.,light,lit)*(1.-night*min(.65,.24+.02*d));
 at=(transform*vec3(uv,1.)).xy;
}`;
const fragment=`
precision mediump float;
uniform sampler2D image;
uniform vec3 air;
uniform float opacity;
varying vec3 colour;
varying vec2 at;
varying float fog;
void main(){
 vec4 texel=texture2D(image,fract(at));
 if(texel.a<.05)discard;
 gl_FragColor=vec4(mix(texel.rgb*colour,air,fog),opacity*texel.a);
}`;

export function webgl1Renderer(gl){
 const program=gl.createProgram();
 for(const [kind,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(kind);
  gl.shaderSource(shader,text);gl.compileShader(shader);gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
  const reason=gl.getProgramInfoLog(program);gl.deleteProgram(program);
  throw Error('Xbox neizdevās sagatavot WebGL 1 skatu. '+reason);
 }
 gl.useProgram(program);
 const uniform={},attribute={};
 for(const name of ['viewProjection','model','transform','tint','night','lit','air','opacity'])uniform[name]=gl.getUniformLocation(program,name);
 for(const name of ['position','normal','paint','uv'])attribute[name]=gl.getAttribLocation(program,name);
 const uint=gl.getExtension('OES_element_index_uint'),expanded=new WeakMap(),buffers=new WeakMap(),maps=new WeakMap();
 const tint=new T.Color(),vp=new T.Matrix4(),identity=new T.Matrix3();
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 const white=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,white);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);

 function texture(map){
  const image=map?.image;
  if(!image?.width||!image.height||image.complete===false||map.isRenderTargetTexture)return white;
  if(image.data&&(!(image.data instanceof Uint8Array)||image.data.length!==image.width*image.height*4))return white;
  let entry=maps.get(map);
  if(!entry){
   entry={handle:gl.createTexture()};maps.set(map,entry);
   map.addEventListener('dispose',function release(){
    gl.deleteTexture(entry.handle);maps.delete(map);map.removeEventListener('dispose',release);
   });
  }
  if(entry.version!==map.version){
   const target=gl.TEXTURE_2D;
   gl.bindTexture(target,entry.handle);
   gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,map.flipY);
   gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   entry.version=map.version;
   try{
    if(image.data)gl.texImage2D(target,0,gl.RGBA,image.width,image.height,0,gl.RGBA,gl.UNSIGNED_BYTE,image.data);
    else gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
   }catch{entry.failed=true}
  }
  return entry.failed?white:entry.handle;
 }
 function buffer(target,data){
  let entry=buffers.get(data);
  if(!entry){entry={handle:gl.createBuffer()};buffers.set(data,entry)}
  gl.bindBuffer(target,entry.handle);
  if(entry.version!==data.version){gl.bufferData(target,data.array,data.usage);entry.version=data.version}
 }
 function bind(slot,a,base=0){
  if(!a){gl.disableVertexAttribArray(slot);gl.vertexAttrib3f(slot,base,base,base);return}
  const data=a.isInterleavedBufferAttribute?a.data:a,arr=data.array,bytes=arr.BYTES_PER_ELEMENT;
  buffer(gl.ARRAY_BUFFER,data);
  const type=arr instanceof Float32Array?gl.FLOAT:arr instanceof Int8Array?gl.BYTE:arr instanceof Int16Array?gl.SHORT:bytes===1?gl.UNSIGNED_BYTE:gl.UNSIGNED_SHORT;
  gl.enableVertexAttribArray(slot);
  gl.vertexAttribPointer(slot,a.itemSize,type,a.normalized,(data.stride||0)*bytes,(a.offset||0)*bytes);
 }
 // Drop the GPU copies when a streamed building or terrain tile leaves the scene.
 const watched=new WeakSet();
 function release({target:geo}){
  const copy=expanded.get(geo)||geo;
  for(const a of [...Object.values(copy.attributes),copy.index]){
   if(!a)continue;
   const data=a.isInterleavedBufferAttribute?a.data:a,entry=buffers.get(data);
   if(entry){gl.deleteBuffer(entry.handle);buffers.delete(data)}
  }
  expanded.delete(geo);watched.delete(geo);geo.removeEventListener('dispose',release);
 }
 function mesh(o,world,mat,first,last,land,colour){
  let geo=o.geometry;
  if(!watched.has(geo)){geo.addEventListener('dispose',release);watched.add(geo)}
  if(!uint&&geo.index?.array instanceof Uint32Array){
   if(!expanded.has(geo))expanded.set(geo,geo.toNonIndexed());
   geo=expanded.get(geo);
  }
  const {position,normal,uv,color}=geo.attributes;
  bind(attribute.position,position);bind(attribute.normal,normal);
  bind(attribute.paint,mat.vertexColors&&color,1);bind(attribute.uv,uv);
  const map=uv&&mat.map;
  gl.bindTexture(gl.TEXTURE_2D,texture(map));
  if(map?.matrixAutoUpdate)map.updateMatrix();
  gl.uniformMatrix3fv(uniform.transform,false,(map?.matrix||identity).elements);
  gl.uniformMatrix4fv(uniform.model,false,world.elements);
  tint.copy(colour).multiply(mat.color);
  if(mat.emissive)tint.add(mat.emissive);
  gl.uniform3f(uniform.tint,tint.r,tint.g,tint.b);
  gl.uniform1f(uniform.lit,mat.isMeshBasicMaterial||land?0:1);
  gl.uniform1f(uniform.opacity,mat.transparent?mat.opacity:1);
  if(mat.transparent)gl.enable(gl.BLEND);else gl.disable(gl.BLEND);
  gl.depthMask(mat.depthWrite);
  if(mat.side===T.DoubleSide)gl.disable(gl.CULL_FACE);
  else{gl.enable(gl.CULL_FACE);gl.cullFace(mat.side===T.BackSide?gl.FRONT:gl.BACK)}
  if(mat.polygonOffset){gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(mat.polygonOffsetFactor,mat.polygonOffsetUnits)}
  else gl.disable(gl.POLYGON_OFFSET_FILL);
  if(geo.index){
   const bytes=geo.index.array.BYTES_PER_ELEMENT;
   buffer(gl.ELEMENT_ARRAY_BUFFER,geo.index);
   gl.drawElements(gl.TRIANGLES,last-first,bytes===4?gl.UNSIGNED_INT:bytes===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_BYTE,first*bytes);
  }else gl.drawArrays(gl.TRIANGLES,first,last-first);
 }
 function begin(camera){
  const day=1-.87*sky.night;
  gl.depthMask(true);gl.clearColor(.55*day,.77*day,.93*day,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform3f(uniform.air,.55*day,.77*day,.93*day);
  gl.uniform1f(uniform.night,sky.night);
  gl.uniformMatrix4fv(uniform.viewProjection,false,vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements);
 }
 function setDrawingBufferSize(w,h,ratio){
  const scale=Math.min(ratio,Math.sqrt(700000/(w*h)));
  gl.canvas.width=Math.max(1,Math.round(w*scale));gl.canvas.height=Math.max(1,Math.round(h*scale));
  gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
 }
 return {begin,mesh,end(){},setDrawingBufferSize};
}
