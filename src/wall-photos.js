import * as T from 'three';
import {H} from './height.js';
export function photoRecords(){
  return typeof __WALL_IMAGES__==='undefined'?[]:__WALL_IMAGES__;
}
export function attachPhotos(town,records=photoRecords()){
  for(const item of records){
    const b=town.buildings.find(b=>b.i===item.building);
    if(!b||!(b.original||b.p)[item.wall])continue;
    (b.photos??=[]).push(item);
  }
}
export function cropAspect(image,wall){
  const u=Math.min(1,wall/image),v=Math.min(1,image/wall);
  return [(1-u)*.5,(1-v)*.5,u,v];
}
export function photoWalls(scene,town,renderer){
  const loader=new T.TextureLoader(),walls=[];
  for(const b of town.buildings)for(const item of b.photos||[]){
    const original=b.original||b.p;
    const a=original[item.wall],d=original[(item.wall+1)%original.length];
    const y=H(b.x,b.z);
    const panel=item.panel||{
       a,d,base:y+.32,top:y+(b.fit?.eaves||b.measure?.eaves||b.cad?.floors*3.1||b.n*3.1||3.2),
       depth:.22
    };
    const [x,z]=panel.a,[u,v]=panel.d;
    const w=Math.hypot(u-x,v-z),h=panel.top-panel.base;
    if(w<.5||h<.5)continue;
    const tex=loader.load(item.url,t=>renderer?.initTexture(t)); // not when the wall first comes into view
    const [ou,ov,ru,rv]=cropAspect(item.aspect,w/h);
    tex.repeat.set(ru,rv);tex.offset.set(ou,ov);
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map:tex,side:T.DoubleSide}));
    const sign=item.panel||original.reduce((s,[x,z],i)=>{
      const [u,v]=original[(i+1)%original.length];return s+x*v-z*u;
    },0)<0?1:-1;
    mesh.rotation.y=Math.atan2(sign*(z-v),sign*(u-x));
    mesh.position.set((x+u)/2+sign*(z-v)*panel.depth/w,(panel.top+panel.base)*.5,
                      (z+v)/2+sign*(u-x)*panel.depth/w);
    mesh.receiveShadow=true;scene.add(mesh);walls.push(mesh);
  }
  return (x,z)=>{for(const m of walls)m.visible=Math.hypot(m.position.x-x,m.position.z-z)<340};
}
