// The ground is painted by another thread of the processor. The game only writes down what to draw, the worker draws it
// and sends the finished picture back in strips, so that no frame waits for a whole tile: neither for the drawing
// nor for 16 megabytes on their way to the graphics card.
import * as T from 'three';

/** Runs in the worker as its whole source, so it uses nothing from outside. One picture at a time. */
export function brush(scope){
 let names=[],images=[],canvas=null,c=null,things=[],job=0;
 const open=size=>{
  canvas??=new OffscreenCanvas(size,size);canvas.width=canvas.height=size; // the size also clears it and forgets every setting
  c??=canvas.getContext('2d',{willReadFrequently:true});things=[];
 };
 function play(ops,fresh){
  for(const t of fresh){
   if(t&&t.gradient!==undefined){const g=c[names[t.gradient]](...t.at);for(const [at,colour] of t.stops)g.addColorStop(at,colour);things.push(g)}
   else things.push(t&&t.image!==undefined?images[t.image]:t);
  }
  for(let i=0;i<ops.length;){
   // Negative codes contain numbers only. Expand the common paths and shadow stamps here.
   const op=ops[i++];
   if(op===-1){c.lineTo(ops[i++],ops[i++]);continue}
   if(op===-2){
    const x=ops[i++],z=ops[i++],r=ops[i++];c.globalAlpha=ops[i++];c.drawImage(images[0],x-r,z-r,2*r,2*r);continue;
   }
   if(op<=-3){
    c.beginPath();
    for(let k=-3-op;k>0;k--)c.lineTo(ops[i++],ops[i++]);
    continue;
   }
   const name=names[op],n=ops[i++],mask=ops[i++],args=[];
   for(let k=0;k<n;k++)args.push(mask>>k&1?things[ops[i+k]]:ops[i+k]);
   i+=n;
   if(typeof c[name]==='function')c[name](...args);else c[name]=args[0];
  }
 }
 function send(id,keep){
  const size=canvas.width,rows=Math.max(1,Math.floor(262144/size));
  if(keep){const {data}=c.getImageData(0,0,size,size);scope.postMessage({id,pixels:data},[data.buffer])}
  // From the bottom up, as the graphics card counts.
  for(let from=0;from<size;from+=rows){
   const n=Math.min(rows,size-from),{data}=c.getImageData(0,size-from-n,size,n),wide=size*4,line=new Uint8ClampedArray(wide);
   for(let a=0,b=n-1;a<b;a++,b--){line.set(data.subarray(a*wide,a*wide+wide));data.copyWithin(a*wide,b*wide,b*wide+wide);data.set(line,b*wide)}
   scope.postMessage({id,from,rows:n,data,last:from+n===size},[data.buffer]);
  }
 }
 scope.onmessage=({data:m})=>{
  try{
   if(m.names){
    names=m.names;
    // In ordinary memory, like the ground itself. From the graphics card the shade of every single tree would be read back
    // while the game keeps the card busy: up to 10 ms a tree, and a tile with 400 trees came seconds after the car.
    images=m.images.map(i=>{const o=new OffscreenCanvas(i.width,i.height);o.getContext('2d',{willReadFrequently:true}).putImageData(i,0,0);return o});
    // Some browsers answer with other colours to protect the visitor. Then the ground is painted as before.
    open(8);c.fillStyle='#a5ba64';c.fillRect(0,0,8,8);const d=c.getImageData(0,0,8,8).data;
    let good=true;for(let i=0;i<d.length;i++)if(Math.abs(d[i]-[165,186,100,255][i%4])>3)good=false;
    scope.postMessage({ready:good});
   }else if(m.size){job=m.id;open(m.size)}
   else if(m.id===job){if(m.ops)play(m.ops,m.fresh);if(m.finish)send(m.id,m.keep)}
  }catch(e){scope.postMessage({failed:String(e)})}
 };
}
/** What a canvas can be told: its functions, and the settings that are assigned. */
function abilities(proto){
 const calls=[],settings=[];
 for(const [name,d] of Object.entries(Object.getOwnPropertyDescriptors(proto)))
  if(d.set)settings.push(name);else if(typeof d.value==='function'&&name!=='constructor')calls.push(name);
 return {calls,settings};
}
/** Stands in for the context of a canvas and writes down everything it is told. Nothing can be asked of it. */
export function recorder({calls,settings},images){
 const names=[...calls,...settings],code=new Map(names.map((n,i)=>[n,i])),pen={};
 let ops=new Float64Array(8192),n=0,fresh=[],known=new Map(),count=0;
 const add=(key,value)=>{let i=known.get(key);if(i===undefined){known.set(key,i=count++);fresh.push(value)}return i};
 // Numbers go as they are, anything else as its place in a list that grows with the picture.
 const thing=v=>typeof v==='object'&&v?v.gradient!==undefined?add(v,v):images.includes(v)?add(v,{image:images.indexOf(v)}):add({},Array.from(v)):add(v,v);
 function reserve(need){
  if(need>ops.length){const more=new Float64Array(Math.max(need,ops.length*2));more.set(ops.subarray(0,n));ops=more}
 }
 function write(op,args){
  const need=n+3+args.length;reserve(need);
  let mask=0;ops[n]=op;ops[n+1]=args.length;
  for(let k=0;k<args.length;k++){const v=args[k];if(typeof v==='number')ops[n+3+k]=v;else{mask|=1<<k;ops[n+3+k]=thing(v)}}
  ops[n+2]=mask;n=need;
 }
 // One header per path. Coordinates keep their full precision even far from town.
 pen.path=p=>{
  reserve(n+1+2*p.length);ops[n++]=-3-p.length;
  for(let i=0;i<p.length;i++){ops[n++]=p[i][0];ops[n++]=p[i][1]}
 };
 pen.shadow=(x,z,r,alpha)=>{reserve(n+5);ops[n++]=-2;ops[n++]=x;ops[n++]=z;ops[n++]=r;ops[n++]=alpha};
 for(const name of calls){
  if(name==='lineTo'){pen.lineTo=(x,y)=>{reserve(n+3);ops[n++]=-1;ops[n++]=x;ops[n++]=y};continue}
  const op=code.get(name);
  pen[name]=/^create\w+Gradient$/.test(name)?(...at)=>{const stops=[];return {gradient:op,at,stops,addColorStop(a,b){stops.push([a,b])}}}:(...args)=>write(op,args);
 }
 for(const name of settings){const op=code.get(name);Object.defineProperty(pen,name,{set(v){write(op,[v])}})}
 return {names,pen,
  /** Another picture begins: the list is empty again. */
  clear(){n=0;fresh=[];known=new Map();count=0},
  /** What has been written since the last time, or null. */
  take(minimum=1){
   if(n<minimum)return null;
   const out={ops:ops.slice(0,n),fresh:fresh.map(t=>t?.gradient!==undefined?{gradient:t.gradient,at:t.at,stops:t.stops}:t)};
   n=0;fresh=[];return out;
  }};
}
/**
 * The worker, or null where there is none. `images` are the canvases that drawImage() may be given.
 * begin(size,keep) starts a picture: draw with `pen`, flush() now and then, finish() at the end, and take the `strips` as they
 * come in. `keep` also asks for all of its pixels, from the top. `failed` tells to paint it in the old way.
 */
export function groundPainter(images){
 let worker=null,ready=false,current=null,ids=0;
 let address;
 const release=()=>{if(address){URL.revokeObjectURL(address);address=null}};
 const stop=()=>{release();ready=false;if(current)current.failed=true;current=null;worker?.terminate();worker=null};
 let write;
 try{
  address=URL.createObjectURL(new Blob(['('+brush+')(self)'],{type:'text/javascript'}));
  worker=new Worker(address);write=recorder(abilities(CanvasRenderingContext2D.prototype),images);
  worker.postMessage({names:write.names,images:images.map(i=>i.getContext('2d').getImageData(0,0,i.width,i.height))});
 }catch{stop();return null}
 worker.onerror=worker.onmessageerror=stop;
 worker.onmessage=({data:m})=>{
  if(m.ready!==undefined){release();if(m.ready)ready=true;else stop()}
  else if(m.failed){console.warn('Zemi krāso galvenais pavediens: '+m.failed);stop()}
  else if(m.id===current?.id){if(m.pixels)current.pixels=m.pixels;else current.strips.push(m)}
 };
 return {
  get ready(){return ready},
  begin(size,keep=false){
   const id=++ids;write.clear();worker.postMessage({id,size});let asked=0;
   const job=current={id,size,pen:write.pen,strips:[],pixels:null,failed:false,
    flush(final=false){const part=!job.failed&&write.take(final?1:4096);if(part)worker.postMessage({id,...part},[part.ops.buffer])},
    finish(){job.flush(true);if(!job.failed)worker.postMessage({id,finish:true,keep});asked=performance.now()},
    /** The next strip or null. A worker that says nothing for seconds is given up. */
    strip(){if(!job.strips.length&&performance.now()-asked>8000)stop();return job.strips.shift()||null},
    drop(){if(current===job)current=null}};
   return job;
  }
 };
}
/**
 * Pictures of the ground that are filled a strip at a time. Those that are no longer shown are used again,
 * because making a large one stops the graphics card as well. `spare` of them wait for that.
 */
export function groundSheets(renderer,spare=6){
 const gl=renderer.getContext(),{state}=renderer,free=[];
 const bind=t=>{state.activeTexture(gl.TEXTURE0);state.bindTexture(gl.TEXTURE_2D,t)};
 return (size,anisotropy)=>{
  const at=free.findIndex(s=>s.size===size);let own;
  if(at>=0)[own]=free.splice(at,1);
  else{
   own={size,texture:gl.createTexture()};bind(own.texture);
   gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(size))+1,gl.RGBA8,size,size);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   const more=gl.getExtension('EXT_texture_filter_anisotropic');
   if(more)gl.texParameterf(gl.TEXTURE_2D,more.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(anisotropy,renderer.capabilities.getMaxAnisotropy()));
  }
  const map=new T.ExternalTexture(own.texture);let gone=false;
  map.addEventListener('dispose',()=>{if(gone)return;gone=true;if(free.length<spare)free.push(own);else gl.deleteTexture(own.texture)});
  return {map,put({from,rows,data,canvas,last}){
   bind(own.texture);
   gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,!!canvas);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
   gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
   // Canvas rows start at the top. With FLIP_Y, SKIP_ROWS counts from the bottom as it does for the worker's strips.
   if(canvas)gl.pixelStorei(gl.UNPACK_SKIP_ROWS,from);
   try{gl.texSubImage2D(gl.TEXTURE_2D,0,0,from,size,rows,gl.RGBA,gl.UNSIGNED_BYTE,canvas||new Uint8Array(data.buffer))}
   finally{if(canvas)gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0)}
   if(last)gl.generateMipmap(gl.TEXTURE_2D);
  }};
 };
}
