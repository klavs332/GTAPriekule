// Runs inside the page for `node tools/telefona_budzets.mjs --atlase`: how much of the town the view leaves out (frustum culling),
// how much is still drawn beside the picture, and what the first frame of "look back" (V) has to send to the graphics card.
export function watchCulling(){
  const {renderer,scene,camera}=__world,next=()=>new Promise(r=>requestAnimationFrame(r)),direct=renderer.renderBufferDirect;
  const Vector=camera.position.constructor,Matrix=camera.matrixWorld.constructor;
  let base=null;for(const o of [scene,...scene.children])o.traverse?.(l=>{if(l.shadow?._frustum&&!base){let p=l.shadow._frustum;while(p&&Object.getPrototypeOf(p)!==Object.prototype)p=Object.getPrototypeOf(p);base=p}});
  const test=base.intersectsObject;
  let list=null,sent=0;
  const P=WebGL2RenderingContext.prototype;
  for(const [name,size] of [['bufferData',a=>a[1]?.byteLength??0],['bufferSubData',a=>a[4]?a[4]*(a[2].BYTES_PER_ELEMENT||1):a[2]?.byteLength??0],['texSubImage2D',a=>(a.length>7?a[4]*a[5]:(a.at(-1)?.width||0)*(a.at(-1)?.height||0))*4]]){
    const f=P[name];P[name]=function(...a){sent+=size(a);return f.apply(this,a)};
  }
  renderer.renderBufferDirect=function(view,world,geometry,material,object,group){
    const c=__calls,t=__tri;direct.call(this,view,world,geometry,material,object,group);
    if(list&&__calls!==c)list.push({pass:world===null?'shadow':view===camera?'view':'other',geometry,material,object,group,calls:__calls-c,tri:object.isLine||object.isPoints?0:__tri-t});
  };
  /** Averages of the drawn frames. */
  async function steady(n=20){
    const sum={view:[0,0],shadow:[0,0],other:[0,0]};let drawn=0,last;
    for(let i=0;i<200&&drawn<n;i++){
      list=[];await next();if(!list.some(r=>r.pass==='view'))continue;
      drawn++;last=list;for(const r of list){sum[r.pass][0]+=r.calls;sum[r.pass][1]+=r.tri}
    }
    list=null;for(const s of Object.values(sum)){s[0]/=drawn;s[1]/=drawn}
    return {sum,last,drawn};
  }
  const source=o=>{while(o.parent&&!o.parent.isScene&&!o.userData.source)o=o.parent;return o.userData.source||o.name||'bez atzīmes'};
  const matrix=new Matrix(),v=new Vector();
  /** The six sides of the picture in the space of `m`, as plain numbers. */
  function sides(m){
    const e=matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(m).elements.slice(),out=[];
    for(const [k,s] of [[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){
      const p=[0,1,2,3].map(i=>e[i*4+3]+s*e[i*4+k]),l=Math.hypot(p[0],p[1],p[2]);out.push(p.map(n=>n/l));
    }
    return out;
  }
  const reaches=(planes,a,b)=>planes.every(p=>p[0]*(p[0]>0?b[0]:a[0])+p[1]*(p[1]>0?b[1]:a[1])+p[2]*(p[2]>0?b[2]:a[2])+p[3]>=0);
  /** Triangles that reach into the picture, and what would be drawn if the mesh were cut into squares of 32 and 64 m.
   * `box`: whether a tight box around the whole mesh, turned with it, still reaches into the picture. */
  function inside(r){
    const {geometry:g,object:o,group,tri}=r,all={seen:tri,cut:[[1,tri],[1,tri]],known:false,box:true};
    if(!tri||o.isSkinnedMesh||g.isInstancedBufferGeometry||r.material.isShaderMaterial&&!o.isInstancedMesh)return all;
    const a=g.attributes.position;if(!a||!(a.count>0))return all;
    if(o.isInstancedMesh){
      if(!g.boundingSphere)g.computeBoundingSphere();const {center,radius}=g.boundingSphere,planes=sides(o.matrixWorld);let n=0;const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
      for(let i=0;i<o.count;i++){
        const m=new Matrix();o.getMatrixAt(i,m);const reach=radius*m.getMaxScaleOnAxis();v.copy(center).applyMatrix4(m);
        [v.x,v.y,v.z].forEach((n,k)=>{if(n-reach<low[k])low[k]=n-reach;if(n+reach>high[k])high[k]=n+reach});
        if(planes.every(p=>p[0]*v.x+p[1]*v.y+p[2]*v.z+p[3]>=-reach))n++;
      }
      const seen=o.count?tri*n/o.count:0;return {seen,cut:[[1,seen],[1,seen]],known:true,many:true,box:reaches(planes,low,high)};
    }
    const planes=sides(o.matrixWorld),low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity],code=new Uint8Array(a.count),X=new Float32Array(a.count),Z=X.slice(),Y=X.slice();
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i),z=a.getZ(i);let c=0;if(x<low[0])low[0]=x;if(y<low[1])low[1]=y;if(z<low[2])low[2]=z;if(x>high[0])high[0]=x;if(y>high[1])high[1]=y;if(z>high[2])high[2]=z;for(let k=0;k<6;k++){const p=planes[k];if(p[0]*x+p[1]*y+p[2]*z+p[3]<0)c|=1<<k}
      code[i]=c;v.set(x,y,z).applyMatrix4(o.matrixWorld);X[i]=v.x;Y[i]=v.y;Z[i]=v.z;
    }
    const {index,drawRange:d}=g,total=index?index.count:a.count,from=Math.max(d.start,group?.start??0),end=Math.min(total,d.start+d.count,group?group.start+group.count:Infinity);
    const grids=[32,64].map(size=>({size,cells:new Map()})),world=sides(new Matrix());let seen=0;
    for(let i=from;i+2<end;i+=3){
      const p=index?index.getX(i):i,q=index?index.getX(i+1):i+1,s=index?index.getX(i+2):i+2;
      if(!(code[p]&code[q]&code[s]))seen++;
      for(const {size,cells} of grids){
        const key=Math.floor((X[p]+X[q]+X[s])/3/size)+' '+Math.floor((Z[p]+Z[q]+Z[s])/3/size);let c=cells.get(key);
        if(!c)cells.set(key,c=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity,0]);c[6]++;
        for(const k of [p,q,s]){if(X[k]<c[0])c[0]=X[k];if(Y[k]<c[1])c[1]=Y[k];if(Z[k]<c[2])c[2]=Z[k];if(X[k]>c[3])c[3]=X[k];if(Y[k]>c[4])c[4]=Y[k];if(Z[k]>c[5])c[5]=Z[k]}
      }
    }
    return {seen,known:true,box:reaches(planes,low,high),cut:grids.map(({cells})=>{
      let calls=0,n=0;
      for(const c of cells.values())if(world.every(p=>p[0]*(p[0]>0?c[3]:c[0])+p[1]*(p[1]>0?c[4]:c[1])+p[2]*(p[2]>0?c[5]:c[2])+p[3]>=0)){calls++;n+=c[6]}
      return [calls,n];
    })};
  }
  function exact(rows){
    const out={tri:0,seen:0,unknown:0,cut:[[0,0],[0,0]],box:[0,0],none:[0,0],boxed:{},by:{}};
    for(const r of rows)if(r.pass==='view'){
      const i=inside(r);out.tri+=r.tri;out.seen+=i.seen;if(!i.known)out.unknown+=r.tri;
      if(i.box){out.box[0]+=r.calls;out.box[1]+=r.tri}else{const k=source(r.object),b=out.boxed[k]??=[0,0];b[0]+=r.calls;b[1]+=r.tri}
      if(i.seen||!r.tri){out.none[0]+=r.calls;out.none[1]+=r.tri}
      // Only a large mesh is worth cutting: the rest stays as it is.
      const cut=!i.many&&i.known&&r.tri>=1500;
      i.cut.forEach(([c,t],k)=>{out.cut[k][0]+=cut?c:r.calls;out.cut[k][1]+=cut?t:r.tri});
      const b=out.by[source(r.object)+(i.many?' (daudzi)':'')]??=[0,0,0];b[0]+=r.calls;b[1]+=r.tri;b[2]+=r.tri-i.seen;
    }
    out.by=Object.entries(out.by).sort((a,b)=>b[1][2]-a[1][2]).slice(0,8);return out;
  }
  /** Milliseconds of our own code in one drawn frame: the middle one of many. */
  async function time(n=40){
    const own=renderer.render,ms=[];let sum=0,deep=0;
    renderer.render=function(...a){const t=performance.now();deep++;try{return own.apply(this,a)}finally{if(!--deep)sum+=performance.now()-t}};
    for(let i=0;i<400&&ms.length<n;i++){sum=0;const c=__calls;await next();if(__calls!==c)ms.push(sum)}
    renderer.render=own;return ms.sort((a,b)=>a-b)[ms.length>>1];
  }
  const key=down=>document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:'KeyV',key:'v',bubbles:true}));
  return async()=>{
    const out={},settle=async n=>{for(let i=0;i<n;i++)await next()};
    const measure=async()=>{const s=await steady();const e=exact(s.last);return {sum:s.sum,exact:e,ms:await time()}};
    out.ahead=await measure();
    // Look back: frame by frame, before anything has been drawn over there.
    const from=()=>camera.getWorldDirection(new Vector()),was=from();out.turn=[];
    sent=0;await next();out.quiet=sent;
    key(true);
    for(let i=0;i<8;i++){sent=0;const c=__calls,t=performance.now();await next();out.turn.push([sent,__calls-c,performance.now()-t,from().dot(was)])}
    await settle(20);out.back=await measure();
    key(false);out.again=[];for(let i=0;i<8;i++){sent=0;const c=__calls;await next();out.again.push([sent,__calls-c,0,from().dot(was)])}
    await settle(20);
    key(true);out.second=[];for(let i=0;i<8;i++){sent=0;const c=__calls;await next();out.second.push([sent,__calls-c,0,from().dot(was)])}
    key(false);await settle(20);
    base.intersectsObject=()=>true;await settle(30);out.off={...(await steady()),last:null,ms:await time()};base.intersectsObject=test;await settle(5);
    return out;
  };
}
