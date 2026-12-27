// Fewer messages to the graphics card. On an iPhone every WebGL call goes to another process, and that costs more than drawing itself.
// The numbers that are the same for the whole picture (camera, sun, sky light, shadow matrices, night) three.js sends again to each of about
// 40 shaders. Here they lie in one uniform block that all shaders read, and it is sent again only when a number in it has changed.
// Nothing else decides about them: three.js still hands over every value at the same moment as before, only into this block.
//   ?bezbloka in the address turns the block off, to compare on a real phone. blockWorks() turns it off where it draws wrongly.
// The functions below are put into three.module.js as text by three-caches.mjs, so each must stand on its own.

// Only vec4 and mat4: they lie in memory the same way in std140, in Metal and in Direct3D, so no driver has to rearrange them.
// The numbers in WHERE (sharedBlock) are the places of the members, counted in floats.
export const NIGHT=20; // SLOTS in src/night.js at its largest
export const BLOCK=`layout(std140) uniform FrameNumbers{highp mat4 frameProjection;highp mat4 frameView;highp vec4 frameEye;highp vec4 frameSuns[4];highp vec4 frameDome[3];highp mat4 frameShade[2];highp vec4 frameNight[${NIGHT}];};`;
const FLOATS=96+NIGHT*4;

/** Draws two dots with one block that changes in between, as the game does, and looks at them. */
function blockWorks(gl){
 const make=(type,text)=>{const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);gl.attachShader(program,s);gl.deleteShader(s)};
 const view=gl.getParameter(gl.VIEWPORT),program=gl.createProgram(),block=FRAME_BLOCK;
 make(gl.VERTEX_SHADER,'#version 300 es\nprecision highp float;'+block+'out vec4 c;void main(){gl_Position=frameProjection*frameView*vec4(0.,0.,0.,1.);gl_PointSize=1.;int i=int(frameEye.w);c=vec4(frameSuns[1].x,frameShade[1][3].y,frameNight[i].z,1.);}');
 make(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;'+block+'in vec4 c;out vec4 o;void main(){o=c*frameDome[2];}');
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return !!gl.isContextLost()}
 const picture=gl.createTexture(),target=gl.createFramebuffer(),buffer=gl.createBuffer(),numbers=new Float32Array(FRAME_FLOATS),seen=new Uint8Array(12);
 gl.bindTexture(gl.TEXTURE_2D,picture);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,3,1);
 gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,picture,0);
 gl.viewport(0,0,3,1);gl.clearColor(0,0,1,1);gl.clear(gl.COLOR_BUFFER_BIT);
 gl.bindBufferBase(gl.UNIFORM_BUFFER,0,buffer);gl.useProgram(program);
 for(const at of [0,16])for(let i=0;i<4;i++)numbers[at+i*5]=1;
 for(const [x,r,g,b,i] of [[-2/3,1,0,.4,7],[0,0,1,.8,19]]){
  numbers[12]=x;numbers[35]=i;numbers[40]=r;numbers[93]=g;numbers[96+i*4+2]=b;numbers.fill(1,60,64);
  gl.bufferData(gl.UNIFORM_BUFFER,numbers,gl.DYNAMIC_DRAW);gl.drawArrays(gl.POINTS,0,1);
 }
 gl.readPixels(0,0,3,1,gl.RGBA,gl.UNSIGNED_BYTE,seen);
 gl.useProgram(null);gl.bindBufferBase(gl.UNIFORM_BUFFER,0,null);gl.bindBuffer(gl.UNIFORM_BUFFER,null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,null);
 gl.deleteProgram(program);gl.deleteTexture(picture);gl.deleteFramebuffer(target);gl.deleteBuffer(buffer);
 gl.viewport(view[0],view[1],view[2],view[3]);gl.clearColor(0,0,0,0);
 const like=(from,...want)=>want.every((v,i)=>Math.abs(seen[from+i]-v)<8);
 // The third dot is only cleared. If even that cannot be read (a browser that hides the picture from pages), this says nothing.
 return !like(8,0,0,255,255)||like(0,255,0,102,255)&&like(4,0,255,204,255);
}

/** The block of one WebGL context: `uniforms` take values from three.js by their old names, `send` hands the changed block over. */
function sharedBlock(gl){
 const off={on:false,dirty:false,uniforms:{},send(){},owns:()=>false};
 if(globalThis.location?.search.includes('bezbloka')||!blockWorks(gl))return off;
 const data=new Float32Array(FRAME_FLOATS),buffer=gl.createBuffer(),block={on:true,dirty:true,buffer,uniforms:{},owns:name=>/^frame[A-Z]/.test(name),
  send(){block.dirty=false;gl.bufferData(gl.UNIFORM_BUFFER,data,gl.DYNAMIC_DRAW)}};
 gl.bindBufferBase(gl.UNIFORM_BUFFER,0,buffer); // number 0 is where every program looks by itself
 const put=(at,x)=>{const was=data[at];data[at]=x;if(data[at]!==was)block.dirty=true};
 const vec=(at,v)=>{put(at,v.x);put(at+1,v.y);put(at+2,v.z)},colour=(at,v)=>{put(at,v.r);put(at+1,v.g);put(at+2,v.b)};
 const list=(at,v,n)=>{for(let i=0;i<n;i++)put(at+i,v[i])};
 const WHERE={
  projectionMatrix:v=>list(0,v.elements,16),viewMatrix:v=>list(16,v.elements,16),cameraPosition:v=>vec(32,v),
  directionalLights:v=>{for(let i=0;i<v.length&&i<2;i++){vec(36+i*8,v[i].direction);colour(40+i*8,v[i].color)}},
  hemisphereLights:v=>{if(v.length){vec(52,v[0].direction);colour(56,v[0].skyColor);colour(60,v[0].groundColor)}},
  directionalShadowMatrix:v=>{for(let i=0;i<v.length&&i<2;i++)list(64+i*16,v[i].elements,16)},
  nightState:v=>list(96,v,v.length)};
 for(const id in WHERE)block.uniforms[id]={id,setValue:(_,v)=>WHERE[id](v)};
 return block;
}

/** The two texts of a program with these numbers read from the block, and the names it reads there. */
function readShared(texts){
 const used=new Set(),count=(text,type,name)=>{const m=[...text.matchAll(new RegExp('uniform\\s+(?:highp\\s+)?'+type+'\\s+'+name+'\\s*(?:\\[\\s*(\\d+)\\s*\\])?\\s*;','g'))];return m.map(x=>x[1]===undefined?-1:+x[1])};
 // [old name, type, what is read instead, the longest list, and for lists of structures what stands for each part]
 const LIST=[['projectionMatrix','mat4','frameProjection',-1],['viewMatrix','mat4','frameView',-1],['cameraPosition','vec3','frameEye.xyz',-1],
  ['directionalShadowMatrix','mat4','frameShade',2],['nightState','vec4','frameNight',FRAME_NIGHT],
  ['directionalLights','DirectionalLight','frameSuns',2,['direction','color']],['hemisphereLights','HemisphereLight','frameDome',1,['direction','skyColor','groundColor']]];
 for(const [name,type,place,most,parts] of LIST){
  const sizes=texts.flatMap(t=>count(t,type,name));
  // A list of none stands in a part of the text that is left out. Too long a list stays as three.js has it, in both texts.
  if(!sizes.length||sizes.some(n=>most<0?n!==-1:n<1||n>most))continue;
  const declared=new RegExp('uniform\\s+(?:highp\\s+)?'+type+'\\s+'+name+'\\s*(?:\\[\\s*\\d+\\s*\\])?\\s*;','g');
  let next=texts.map(t=>t.replace(declared,()=>parts?'':'\n#define '+name+' '+place+'\n'));
  if(parts){
   const at=(i,k)=>place+'['+(i*parts.length+k)+'].xyz';
   next=next.map(t=>t.replace(new RegExp('\\b'+name+'\\s*\\[\\s*(\\d+)\\s*\\](?:\\s*\\.\\s*('+parts.join('|')+')\\b)?','g'),
    (_,i,part)=>part?at(+i,parts.indexOf(part)):type+'('+parts.map((p,k)=>at(+i,k)).join(',')+')'));
   if(next.some(t=>new RegExp('\\b'+name+'\\b').test(t)))continue; // read with a changing number
  }
  texts=next;used.add(name);
 }
 // Every text declares viewMatrix, after the precision, and the block takes its place.
 return {texts:texts.map(t=>used.has('viewMatrix')?t.replace('\n#define viewMatrix frameView\n',s=>'\n'+FRAME_BLOCK+s):t),used};
}
const fill=f=>f.toString().replaceAll('FRAME_BLOCK',()=>JSON.stringify(BLOCK)).replaceAll('FRAME_FLOATS',FLOATS).replaceAll('FRAME_NIGHT',NIGHT);
export const sharedCode=[blockWorks,sharedBlock,readShared].map(fill).join('\n');
