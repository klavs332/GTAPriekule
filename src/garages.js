import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {light} from './device.js';
import {row,atRow,spot} from './places.js';
import {dimensions} from './vehicle-dimensions.js';
import {H} from './height.js';
import {garage,makeCar} from './cars.js';
import * as K from './surfaces.js';
import {row as richRow} from './workshop-parts.js';
// The four garages by the turbo workshop: the building, its glazed doors and the cars behind them.
// Who stands where is decided in garage-mode.js. Lengths are in lot axes, as in workshops.js.
const {count,wide,door,back,middle}=row,pi=Math.PI,depth=back-door,end=count/2*wide;
const OPEN=2.85,PANELS=5,TIME=1.1; // metres of headroom, panels of a door, seconds it takes
const SEEN=130; // metres from which the cars inside are built
const nameOf=kind=>garage.find(g=>g.id===kind)?.name||'';
/** Where a car without a garage waits: right of the row, level with those inside. */
export const YARD=-end-2.4;
/** How far in the middle of a parked car stands: as much air before it as behind. */
export function seat(kind,nose){const s=dimensions[kind],off=s?(s.front-s.rear)/2:0;return (door+back)/2+(nose?-off:off)}
/** Height of the opening above the lowest point of the lot; the floor follows the ground. */
const headroom=ground=>Math.max(...[-end,0,end].flatMap(u=>[ground(u,door),ground(u,back)]))+OPEN;

/** What never moves: walls, roof, floor and a shelf in every garage. */
export function rowLot(b,shop,look){
 if(K.rich)return richRow(b,look,headroom(b.ground),OPEN);
 const top=headroom(b.ground),W=look.wall,mid=(door+back)/2,low=-.35,roof=top+.62;
 const fixed={fixed:true},wall=(u,v,w,d)=>b.box(W,u,(roof+low)/2,v,w,roof-low,d,fixed);
 for(let i=0;i<=count;i++)wall((i-count/2)*wide,mid,.14,depth);
 wall(0,back,count*wide+.14,.14);
 b.box(0xe4e6e0,0,top+.2,mid+.1,count*wide,.08,depth-.2,fixed);
 b.box(0x4a4f50,0,roof+.02,mid,count*wide+.3,.1,depth+.4,fixed);b.box(look.trim,0,roof+.04,door-.12,count*wide+.5,.2,.2,fixed);
 b.box(W,0,(top+roof)/2,door,count*wide+.14,roof-top,.16,fixed);
 for(let i=0;i<=count;i++)b.box(look.trim,(i-count/2)*wide,(top+low)/2,door-.03,.22,top-low,.2,fixed);
 for(let i=0;i<count;i++){
  const u=middle(i);
  for(let v=door+.5;v<back;v++)b.box(0x8f918b,u,-.085,v,wide-.14,.2,1.01);
  b.box(0xd3a21e,u,-.082,door+.05,wide-.24,.2,.12);
  b.glow(u,OPEN-.02,mid-.6,.13,.05,3);b.box(0xd8dcd9,u,OPEN+.05,mid-.6,.26,.06,3.2);
  // A shelf over the bonnet, and by turns tyres, a barrel or a cupboard in the corner.
  b.box(0x7a5836,u,1.95,back-.27,2.9,.05,.38);
  if(!light)for(let k=0;k<6;k++)b.box([0xb5381f,0x2f6a8c,0xd3a21e,0x3f7d45,0x5f686c][(k*3+i)%5],u-1.2+k*.46,2.08+.03*((k+i)%3),back-.27,.26,.2+.06*((k+i)%3),.24);
  const side=u+(i%2?1.4:-1.4);
  if(i%3===0)for(let k=0;k<3;k++)b.add(new T.TorusGeometry(.2,.085,light?5:8,light?9:18),0x17181a,side,.1+k*.17,back-.4,{rx:pi/2});
  else if(i%3===1)b.cyl(0x2f5f8c,side,.44,back-.4,.24,.88);
  else b.box(0xa02c22,side,.5,back-.35,.46,1,.4);
 }
 // The board on the roof and the lamps under it.
 b.box(0x23282b,0,roof+.92,door-.1,6.5,1.7,.12,fixed);b.sign([0,0,1,.25],0,roof+.92-b.ground(0,door-.18),door-.18,6.3,1.55);
 for(const u of [-2.6,2.6])b.box(0x5f686c,u,roof+.4,door+.3,.1,.9,.1,fixed);
 for(const u of [-5.4,5.4]){b.box(0x23282b,u,roof-.02,door-.35,.36,.1,.5,fixed);b.glow(u,roof-.09-b.ground(u,door-.4),door-.4,.3,.04,.3)}
 // The sign stands at the side, clear of the last garage, and faces those who come along the drive.
 for(const v of [-10.9,-8.6])b.box(0x5f686c,11.6,1.65,v,.14,3.7,.14);
 b.box(0x23282b,11.6,3.35,-9.75,.16,2.56,2.56);for(const s of [-1,1])b.sign([0,.25,.5,.75],11.6+s*.09,3.35,-9.75,2.4,2.4,s*pi/2);b.glow(11.6,4.75,-9.75,.12,.07,1.7);
}

/** One picture with a name plate for every garage, drawn again when a car changes. */
function plates(group,b){
 const W=light?512:1024,h=W/8,c=document.createElement('canvas');c.width=W;c.height=h*count;
 const g=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const top=headroom(b.ground)+.3,parts=Array.from({length:count},(_,i)=>{
  const p=new T.PlaneGeometry(3.24,.405),uv=p.attributes.uv;
  for(let k=0;k<uv.count;k++)uv.setY(k,1-(i+1-uv.getY(k))/count);
  return p.translate(middle(i),top,-door+.1);
 });
 const m=new T.Mesh(mergeGeometries(parts),Object.assign(new T.MeshBasicMaterial({map}),{defines:{GLOW:1}}));group.add(m);
 return list=>{
  g.textBaseline='middle';
  list.forEach((o,i)=>{
   const y=i*h,k=h/128,name=o?nameOf(o.kind):'BRĪVA';
   g.fillStyle='#12211d';g.fillRect(0,y,W,h);g.fillStyle='#2c6a5a';g.fillRect(0,y,h,h);
   g.textAlign='center';g.fillStyle='#eafff6';g.font='800 '+Math.round(92*k)+'px Bahnschrift,"Segoe UI",Roboto,sans-serif';g.fillText(String(i+1),h/2,y+h*.53);
   g.textAlign='left';g.fillStyle=o&&(!o.away||o.here)?'#fff':'#8fb8aa';g.font='700 '+Math.round(68*k)+'px Bahnschrift,"Segoe UI",Roboto,sans-serif';
   g.fillText(o?.away&&!o.here?name+' · izbraucis':name,h*1.25,y+h*.53,W-h*1.5);
  });
  map.needsUpdate=true;
 };
}

/**
 * set(list): for each garage null or {kind,nose,away,color,rust}; `away` while its car is out driving.
 * `here` belongs to an `away` car that stands inside after all: the player's own, while he looks round.
 * now(i) builds the car of garage `i` at once. wait(o) puts one more car beside the row, null takes it away. `hold` is an array of doors wanted open (1) or shut (0),
 * without it they open for a car in front of them. `shot` is what a film shows, see view().
 */
export function garageRow(group,b,shop){
 const g=Array.from({length:count},(_,i)=>b.ground(middle(i),door)),top=headroom(b.ground);
 const write=plates(group,b),amount=new Float32Array(count),wanted=new Float32Array(count),cars=Array(count).fill(null);
 let list=Array(count).fill(null),keys=list.map(()=>''),wait=0,drawn='';
 // A panel one metre high, stretched to a fifth of its door. The lowest one is solid.
 const w=wide-.24,frame=[];
 for(const y of [-.45,.45])frame.push(new T.BoxGeometry(w,.1,.05).translate(0,y,0));
 for(const x of [-w/2+.05,-w/6,w/6,w/2-.05])frame.push(new T.BoxGeometry(.07,.82,.045).translate(x,0,0));
 const metal=new T.MeshLambertMaterial({color:0xd9ddd9}),pane=new T.MeshPhongMaterial({color:0x6f8a94,transparent:true,opacity:.1,shininess:90,specular:0x667077,depthWrite:false,side:T.DoubleSide});
 const many=(geometry,material,n)=>{const m=new T.InstancedMesh(geometry,material,n);m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;m.userData.moves=false;group.add(m);return m};
 const frames=many(mergeGeometries(frame),metal,count*PANELS),panes=many(new T.BoxGeometry(w-.1,.82,.012),pane,count*(PANELS-1)),solid=many(new T.BoxGeometry(w-.1,.82,.03),metal,count);
 panes.renderOrder=4;
 const matrix=new T.Matrix4(),at=new T.Vector3(),turn=new T.Quaternion(),size=new T.Vector3(1,1,1),axis=new T.Vector3(1,0,0);
 /** The panels climb straight up and then lie down under the ceiling. */
 function pose(i){
  const tall=top-.04-g[i],h=tall/PANELS,o=amount[i],k=o*o*(3-2*o);
  const point=s=>s<=tall?[g[i]+s,door+.1]:[top-.04,door+.1+s-tall];
  for(let p=0;p<PANELS;p++){
   const s=p*h+k*(tall+.02),[y0,v0]=point(s),[y1,v1]=point(s+h);
   at.set(middle(i),(y0+y1)/2,-(v0+v1)/2);turn.setFromAxisAngle(axis,Math.atan2(v0-v1,y1-y0));size.y=h;matrix.compose(at,turn,size);
   frames.setMatrixAt(i*PANELS+p,matrix);if(p)panes.setMatrixAt(i*(PANELS-1)+p-1,matrix);else solid.setMatrixAt(i,matrix);
  }
  for(const m of [frames,panes,solid])m.instanceMatrix.needsUpdate=true;
 }
 for(let i=0;i<count;i++)pose(i);
 let extra=null,extraKey='';
 function clear(i){if(cars[i]){group.remove(cars[i].group);cars[i].dispose();cars[i]=null}}
 function build(i){
  const o=list[i];if(!o||o.away||cars[i])return;
  cars[i]=stand(o,middle(i));
 }
 function stand(o,u){
  const auto=makeCar(o.kind,{remote:true,color:o.color,rust:o.rust}),v=seat(o.kind,o.nose),f=o.nose?1:-1;
  auto.group.position.set(u,b.ground(u,v)+.045,-v);
  auto.group.rotation.set(Math.atan2(b.ground(u,v+f*1.3)-b.ground(u,v-f*1.3),2.6),o.nose?0:pi,0,'YXZ');
  auto.group.traverse(x=>{x.castShadow=x.userData.moves=false});group.add(auto.group);return auto;
 }
 const place=([u,y,v],to)=>{const [x,z]=spot(shop,u,v);return to.set(x,H(x,z)+y,z)},from=new T.Vector3(),to=new T.Vector3();
 const api={
  hold:null,shot:null,moved:null,cars,amount,
  get filming(){return !!api.shot},
  set(next){
   next.forEach((o,i)=>{const key=o&&!o.away?[o.kind,o.nose,o.color,o.rust].join():'';list[i]=o;if(key!==keys[i]){keys[i]=key;clear(i)}});
   const text=JSON.stringify(next.map(o=>o&&[o.kind,o.away,o.here]));if(text!==drawn){drawn=text;write(next)}
  },
  now(i){build(i)},
  wait(o){
   const key=o?[o.kind,o.color,o.rust].join():'';if(key===extraKey)return;
   extraKey=key;if(extra){group.remove(extra.group);extra.dispose()}extra=o&&stand(o,YARD);
  },
  /** Sets a door without moving it. */
  snap(i,value){amount[i]=wanted[i]=value;pose(i)},
  update(dt,x,z){
   const near=Math.hypot(shop.x-x,shop.z-z);if(near>SEEN+40){for(let i=0;i<count;i++)clear(i);return}
   if(near<SEEN&&(wait-=dt)<=0){const i=list.findIndex((o,i)=>o&&!o.away&&!cars[i]);if(i>=0){build(i);wait=.25}}
   const p=api.hold?null:atRow(x,z);
   for(let i=0;i<count;i++){
    // A door opens for a car on its way in, and stays open over one that stands below it.
    const want=api.hold?api.hold[i]:p&&p.v>-7.5&&p.v<back&&Math.abs(p.u-middle(i))<(p.v>door?1.8:2.4)?1:0;
    if(want!==wanted[i]){wanted[i]=want;if(near<60)api.moved?.(want===1)}
    if(amount[i]!==want){const d=dt/TIME;amount[i]=want?Math.min(1,amount[i]+d):Math.max(0,amount[i]-d);pose(i)}
   }
  },
  /** Where the camera stands to look into a garage: in front of its door, a little to the middle of the lot. */
  frame:(u,v)=>({from:[u-Math.sign(u)*(2.2+(8-v)*.32),2.05,Math.min(-4.6,v-10.4)],to:[u,.75,v]}),
  /** The same from close by, to look at the cars one after another. */
  near(u,v,kind){const far=4.7+(dimensions[kind]?dimensions[kind].front+dimensions[kind].rear:4.4)/2;return {from:[u-(Math.sign(u)||1)*far*.29,1.55,v-far],to:[u,.34,v-.6]}},
  /** {from,to} for the camera, or null while the car is not in a garage and no film runs. */
  view(car){
   const p=api.shot?null:atRow(car.x,car.z),out=Math.cos(car.dir-shop.dir)<0;
   // With the nose to the road the usual camera would hang over the roof until the car is well clear.
   if(!api.shot&&!(p&&p.v>(out?-4:3)&&p.v<back))return null;
   const s=api.shot||api.frame(middle(p.i),p.v);return {from:place(s.from,from),to:place(s.to,to)};
  }
 };
 return api;
}
