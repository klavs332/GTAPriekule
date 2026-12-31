window.exportSet=async()=>{
 const {T,SceneWriter}=window.io3d,{world,film}=window.filmReady,{scene}=world.debug;
 const {set,men}=film.stage;
 const car=world.seat().group,golf=world.peer('rival-spainis').group;
 film.seek(0);
 scene.updateMatrixWorld(true);
 // All geometry is in the same metre / Y-up coordinates as export.mjs.
 const inv=set.matrixWorld.clone().invert(),origin=new T.Vector3();
 const frame=o=>inv.clone().multiply(o.matrixWorld);
 const result=new T.Scene(),materials=new Map(),skip=new Set();
 const rigid=new Set(),props=new Set();
 {
  for(const item of [film.stage.beer.group,film.stage.loose,film.stage.fire.group,film.stage.legs]){
   item.traverse(o=>{if(o.isMesh)props.add(o)});
  }
  golf.traverse(o=>{if(o.isMesh&&o.userData.moves)props.add(o)});
 }
 function material(m,category,g){
  const textured=!!g.attributes.uv&&m.map?.image?.width>0;
  const colors=!!(m.vertexColors&&g.attributes.color);
  const key=[category,m.uuid,!!textured,colors].join('/');
  if(materials.has(key))return materials.get(key);
  let map=textured?m.map:null;
  if(map&&map.image instanceof ImageData){
   const c=document.createElement('canvas');
   c.width=map.image.width;c.height=map.image.height;
   c.getContext('2d').putImageData(map.image,0,0);
   map=new T.CanvasTexture(c);map.flipY=m.map.flipY;
  }
  if(map&&!(map.image instanceof HTMLCanvasElement||map.image instanceof ImageBitmap||map.image instanceof HTMLImageElement))map=null;
  if(category==='Mirror')map=null;
  if(category==='Tree'&&map){
   const c=document.createElement('canvas');
   c.width=map.image.width;c.height=map.image.height;
   const ctx=c.getContext('2d');
   ctx.drawImage(map.image,0,0);
   const img=ctx.getImageData(0,0,c.width,c.height),p=img.data;
   for(let i=0;i<p.length;i+=4){
    const l=p[i],wood=p[i+1]>215;
    p[i]=l*(wood ? .62 : .5);p[i+1]=l*(wood ? .51 : .63);p[i+2]=l*.33;
   }
   ctx.putImageData(img,0,0);
   map=new T.CanvasTexture(c);map.flipY=m.map.flipY;map.colorSpace=T.SRGBColorSpace;
  }
  if(m.name==='zeme'&&!map)throw Error('Missing ground texture');
  const color=category==='GetzBody'?0xffffff:m.color;
  const mat=new T.MeshStandardMaterial({color,map,vertexColors:colors,side:T.DoubleSide,
   roughness:m.roughness??0.72,metalness:m.metalness??0,
   transparent:category!=='Tree'&&m.transparent,opacity:m.opacity,alphaTest:category==='Tree' ? .42 : m.alphaTest});
  mat.name=category+' '+(m.name||mat.color.getHexString());
  materials.set(key,mat);
  return mat;
 }
 function pose(o,mat){
  const p=new Float32Array(o.geometry.attributes.position.count*3),v=new T.Vector3();
  for(let i=0;i<p.length/3;i++)o.getVertexPosition(i,v).applyMatrix4(mat).toArray(p,i*3);
  return p;
 }
 function add(o,category,mat,moving=false){
  const src=o.geometry,ms=[o.material].flat();
  if(!src.attributes.position||ms.some(m=>m.isShaderMaterial||!m.visible||!m.opacity))return;
  // The cars' flat contact shadows and mirror textures are WebGL stand-ins.
  if((category==='Getz'||category==='Golf')&&o.material.map?.image?.width===128&&o.material.isMeshBasicMaterial)return;
  if(category==='Getz'){
   if(o.material.color?.getHexString()==='f3f8ff')category='Mirror';
   if(o.name==='Vējstikls')return;
  }
  if(o.name.includes('· koki'))category='Tree';
  const g=new T.BufferGeometry();
  for(const name of ['position','normal','uv','color']){
   const a=src.attributes[name];
   if(a)g.setAttribute(name,a.clone());
  }
  if(src.index)g.setIndex(src.index.clone());
  if(category==='GetzBody'){
   const role=src.attributes.surface,c=g.attributes.color;
   for(let i=0;i<c.count;i++){
    if(Math.round(role.getX(i))===1){
     const shade=new T.Color().fromBufferAttribute(c,i).multiply(o.material.color);
     c.setXYZ(i,shade.r,shade.g,shade.b);
    }
   }
   // The cabin has its own windows. Keep the driver's window open.
   const faces=[],glass=[];
   const pos=g.attributes.position;
   for(let i=0;i<(src.index?.count??c.count);i+=3){
    const a=src.index?.getX(i)??i;
    const tri=[a,src.index?.getX(i+1)??i+1,src.index?.getX(i+2)??i+2];
    if(Math.round(role.getX(a))!==2)faces.push(...tri);
    else if(!tri.every(j=>pos.getX(j)<-.4)||tri.every(j=>pos.getZ(j)>.25))glass.push(...tri);
   }
   if(glass.length){
    const windows=new T.BufferGeometry();
    windows.setAttribute('position',pos.clone());
    windows.setIndex(glass);
    windows.computeVertexNormals();
    windows.applyMatrix4(mat);
    const tint=new T.MeshStandardMaterial({color:0x415065,roughness:.14,side:T.DoubleSide});
    tint.name='Windows';
    const pane=new T.Mesh(windows,tint);
    pane.name='Windows Getz';
    result.add(pane);
   }
   g.setIndex(faces);
  }
  if(Array.isArray(o.material))for(const r of src.groups)g.addGroup(r.start,r.count,r.materialIndex);
  if(mat.determinant()<0){
   if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
   const a=g.index.array;
   for(let i=0;i<a.length;i+=3)[a[i],a[i+1]]=[a[i+1],a[i]];
  }
  if(props.has(o))moving=false;
  if(moving){
   g.setAttribute('position',new T.BufferAttribute(pose(o,mat),3));
   g.deleteAttribute('normal');
  }else g.applyMatrix4(mat);
  if(!g.attributes.normal)g.computeVertexNormals();
  const mats=ms.map(m=>material(m,category,g));
  const mesh=new T.Mesh(g,Array.isArray(o.material)?mats:mats[0]);
  mesh.name=category+' '+(o.name||o.parent?.name||result.children.length);
  if(props.has(o)){
   mesh.name='Move'+rigid.size;
   rigid.add(o);
  }
  result.add(mesh);
 }
 for(const root of [car,golf,set])root.traverse(o=>skip.add(o));
 for(const [root,category] of [[car,'Getz'],[golf,'Golf']]){
  root.traverseVisible(o=>{if(o.isMesh&&!o.geometry.attributes.surface)add(o,category,frame(o))});
 }
 // The game hides the body and wheels while the driver camera is active.
 car.traverse(o=>{
  if(o.isMesh&&o.geometry.attributes.surface)add(o,'GetzBody',frame(o));
 });
 const exclude=new Set();
 men.gatis.actor.group.traverse(o=>exclude.add(o));
 set.traverseVisible(o=>{
  if(o.isMesh&&!exclude.has(o)&&!props.has(o))add(o,'Stage',frame(o),true);
 });
 for(const o of props)if(!rigid.has(o))add(o,'Stage',frame(o));
 scene.traverseVisible(o=>{
  if(!o.isMesh||skip.has(o)||o.isSkinnedMesh||/· vadi|nezāles/.test(o.name))return;
  const g=o.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  const base=frame(o);
  for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
   const mat=base.clone();
   if(o.isInstancedMesh){
    const instance=new T.Matrix4();
    o.getMatrixAt(i,instance);mat.multiply(instance);
   }
   if(g.boundingBox.clone().applyMatrix4(mat).distanceToPoint(origin)<(o.isInstancedMesh?22:42))
    add(o,'Priekule',mat);
  }
 });
 if(!result.children.some(m=>m.name.startsWith('Stage ')&&m.name.includes('seja')))
  throw Error('Nav skatītāju seju. Pārbaudi skatuves eksportu.');
 console.log('Meshes',result.children.length);
 const data=new Uint8Array(await new SceneWriter().parseAsync(result,{binary:true,maxTextureSize:3072}));
 const step=1536*1024;
 for(let offset=0;offset<data.length;offset+=step){
  let s='';
  for(let i=offset;i<Math.min(offset+step,data.length);i+=32768)
   s+=String.fromCharCode(...data.subarray(i,i+32768));
  await window.storeSet(btoa(s),offset>0);
 }
}
