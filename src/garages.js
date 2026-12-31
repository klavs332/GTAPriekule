import {perf} from './perf-log.js';
import {farCar} from './far-car.js';
import {preload} from './hangar-small.js';
import {hangar,bay} from './hangar.js';
import {available} from './car-assets.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {light} from './device.js';
import {row,atRow,local,spot} from './places.js';
import {dimensions} from './vehicle-dimensions.js';
import {H} from './height.js';
import {garage,carSteps} from './cars.js';
import {gradual,left} from './steps.js';
import * as K from './surfaces.js';
import {row as richRow} from './workshop-parts.js';
// The garages by the paint shop: the building with its four doors, its glazed doors and the cars behind them.
// Who stands where is decided in garage-mode.js. Lengths are in lot axes, as in workshops.js.
const {count,wide,door,back,middle}=row,pi=Math.PI,depth=back-door,end=count/2*wide;
const OPEN=2.85,PANELS=5,TIME=1.1; // metres of headroom, panels of a door, seconds it takes
const SEEN=130,SHOWN=85; // metres from which the cars inside are built, and from which they are drawn
const KEEP=light?count+1:count+3,FAR=light?400:Infinity; // finished models kept, and how far away a weak phone lets go of them
const ROW='angārs';
const nameOf=kind=>garage.find(g=>g.id===kind)?.name||'';
/** Where a car without a garage waits: right of the row, level with those inside. */
export const YARD=-end-2.4;
/** How far in the middle of a parked car stands: as much air before it as behind. */
export function seat(kind,nose){const s=dimensions[kind],off=s?(s.front-s.rear)/2:0;return (back-3.7)+(nose?-off:off)}
/** Height of the opening above the lowest point of the lot; the floor follows the ground. */
const headroom=ground=>Math.max(...[-end,0,end].flatMap(u=>[ground(u,door),ground(u,back)]))+OPEN;

// Open workshop. Low rails protect cars in the neighbouring lanes.
function hall(b,top){
 const steel=0x202c3b,ice=0x9feaff,gold=0xffac41,fixed={fixed:true,inside:.65};
 // Follow the slope continuously, including both edges of the painted lines.
 function surface(u,v,w,d,h,color){
  const g=new T.PlaneGeometry(w,d,Math.ceil(w),Math.ceil(d*2)).rotateX(-pi/2),p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,b.ground(u+p.getX(i),v-p.getZ(i))+h);
  b.add(g,color,u,0,v,{fixed:true,inside:.46,s:K.CONCRETE});
 }
 surface(0,(door+back)/2,count*wide,depth,.016,0x586776);
 for(let i=0;i<=count;i++){
  const u=(i-count/2)*wide;
  b.box(steel,u,top+.02,7.15,.18,.21,8.5,fixed);
  b.box(steel,u*.976,1.34,back-.21,.22,2.7,.17);
  b.glow(u*.976,1.43,back-.31,.05,2.38,.025,ice);
  if(i===0||i===count)continue;
  for(let k=0;k<8;k++)b.box(k%2?steel:0xe79826,u,.067,door+.65+k,.14,.15,1);
 }
 for(let i=0;i<count;i++){
  const u=middle(i);
  for(const s of [-1,1]){
   b.box(steel,u+s*1.12,top-.04,7.6,.15,.09,5.6,fixed);
   b.glow(u+s*1.12,top-.1,7.6,.075,.025,5.54,ice,true);
   b.glow(u,top-.1,7.6+s*2.74,2.24,.025,.075,ice,true);
   surface(u+s*1.48,7.35,.055,7.4,.026,0xffb43a);
   for(const v of [4.1,10.6])surface(u+s*1.19,v,.63,.06,.03,0xffb43a);
  }
  b.box(steel,u,2.54,back-.2,wide-.25,.44,.12);
  b.glow(u,2.54,back-.27,2.92,.045,.02,gold);
  b.glow(u,1.9,back-.49,2.78,.036,.035,ice);
 }
 for(const s of [-1,1]){
  const u=s*(end-.15);
  for(let k=0;k<8;k++)b.box(steel,u,1.4,door+.65+k,.08,2.85,.11);
  for(const y of [.42,2.4])b.glow(u-s*.055,y,7.04,.04,.055,8.75,gold);
 }
}

/** What never moves: walls, roof, floor and a shelf in every garage. */
export function rowLot(b,shop,look){
 hall(b,headroom(b.ground));
 if(K.rich)return richRow(b,look,headroom(b.ground),OPEN);
 const top=headroom(b.ground),W=look.wall,mid=(door+back)/2,low=-.35,roof=top+.62;
 const fixed={fixed:true},wall=(u,v,w,d)=>b.box(W,u,(roof+low)/2,v,w,roof-low,d,fixed);
 for(const side of [-1,1])wall(side*end,mid,.14,depth);
 wall(0,back,count*wide+.14,.14);
 b.box(0xe4e6e0,0,top+.2,mid+.1,count*wide,.08,depth-.2,fixed);
 b.box(0x4a4f50,0,roof+.02,mid,count*wide+.3,.1,depth+.4,fixed);b.box(look.trim,0,roof+.04,door-.12,count*wide+.5,.2,.2,fixed);
 b.box(W,0,(top+roof)/2,door,count*wide+.14,roof-top,.16,fixed);
 for(let i=0;i<=count;i++)b.box(look.trim,(i-count/2)*wide,(top+low)/2,door-.03,.22,top-low,.2,fixed);
 for(let i=0;i<count;i++){
  const u=middle(i);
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
 return (list,labels)=>{
  g.textBaseline='middle';
  list.forEach((o,i)=>{
   const y=i*h,k=h/128,name=o?nameOf(o.kind):labels[i]?.free||'BRĪVA';
   g.fillStyle='#12211d';g.fillRect(0,y,W,h);g.fillStyle='#2c6a5a';g.fillRect(0,y,h,h);
   g.textAlign='center';g.fillStyle='#eafff6';g.font='800 '+Math.round(92*k)+'px Bahnschrift,"Segoe UI",Roboto,sans-serif';g.fillText(String(labels[i]?.no||i+1),h/2,y+h*.53);
   g.textAlign='left';g.fillStyle=o&&(!o.away||o.here)?'#fff':'#8fb8aa';g.font='700 '+Math.round(68*k)+'px Bahnschrift,"Segoe UI",Roboto,sans-serif';
   g.fillText(o?.away&&!o.here?name+' · izbraucis':name,h*1.25,y+h*.53,W-h*1.5);
  });
  map.needsUpdate=true;
 };
}

/** A car that never moves again: its matrices are worked out once and not in every frame. */
export function park(group){group.traverse(o=>{o.castShadow=o.userData.moves=false;o.updateMatrix();o.matrixAutoUpdate=false});return group}

/**
 * `prepare(group)` starts building the shaders of a model and returns a function that tells whether they are there,
 * `prepare.within(scene,camera)` makes the same for a scene with lamps of its own.
 * `prepare.slow()` tells that each first drawing stops the picture for long, see firstWatch(). Then only the car he looks at gets its shaders in the hall, and
 * those of the street wait for a menu: until then it stands there in plain colours, see bare().
 * A finished model stays for as long as the car is his, out of the scene while nobody can see it: built anew
 * with its shaders at every visit, it stopped the picture each time.
 * set(list,labels): for each door null or {kind,nose,away,plate,color,rust,neon,height,rims,kit}; `away` while its car is out driving.
 * `here` belongs to an `away` car that stands inside after all: the player's own, while he looks round.
 * `labels` has for each door the number on its plate, `no`, and what it says without a car, `free`.
 * now(i) builds the car of garage `i` at once, ahead() all of them one by one. wait(o) puts one more car beside the row, null takes it away. `hold` is an array of doors wanted open (1) or shut (0),
 * without it they open for a car in front of them. `shot` is what a film shows, see view().
 */
export function garageRow(group,b,shop,prepare=()=>()=>true){
 const g=Array.from({length:count},(_,i)=>b.ground(middle(i),door)),top=headroom(b.ground);
 const write=plates(group,b),amount=new Float32Array(count),wanted=new Float32Array(count),cars=Array(count).fill(null);
 let list=Array(count).fill(null),wait=0,drawn='';
 // A panel one metre high, stretched to a fifth of its door. The lowest one is solid.
 const w=wide-.24,frame=[];
 for(const y of [-.45,.45])frame.push(new T.BoxGeometry(w,.1,.05).translate(0,y,0));
 for(const x of [-w/2+.05,-w/6,w/6,w/2-.05])frame.push(new T.BoxGeometry(.07,.82,.045).translate(x,0,0));
 const metal=new T.MeshLambertMaterial({color:0xd9ddd9}),pane=new T.MeshPhongMaterial({color:0x6f8a94,transparent:true,opacity:.1,shininess:90,specular:0x667077,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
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
 const models=new Map(); // kind -> {auto,key,town,hall,at}, see there()
 const slow=()=>!!prepare.slow?.();
 let extra=null,outside=null,inside=null,lit=null,opening=null,index=-1,stock=[],queue=[];
 const keyOf=o=>o.kind+','+o.plate+','+o.color+','+(o.livery||'')+','+(o.stickers||'')+','+o.neon+','+(o.height||0)+','+(o.rims||0)+','+(o.kit||'')+','+(o.rimStyle||'')+','+(o.rimColor||'')+','+(o.offset||0)+','+(o.rearOffset??o.offset??0),fresh=o=>{const m=models.get(o.kind);return m?.key===keyOf(o)?m:null};
 let making=null; // the car being built, {key,o,work}
 function drop(kind){const m=models.get(kind);m.auto.group.removeFromParent();m.far?.dispose();m.auto.dispose();models.delete(kind)}
 /** The model of this car, built if there is none, for `ms` at a time. Tells whether that is done. */
 function build(o,ms=Infinity){
  if(fresh(o)||!available(o.kind,true))return true;
  const key=keyOf(o);
  if(making?.key!==key)making={key,work:gradual(carSteps(o.kind,{remote:true,ages:true,plate:o.plate,color:o.color,livery:o.livery,stickers:o.stickers,rust:o.rust,neon:o.neon,height:o.height,rims:o.rims,rimStyle:o.rimStyle,rimColor:o.rimColor,offset:o.offset,rearOffset:o.rearOffset,kit:o.kit}))};
  const {work}=making;if(!work.work(ms))return false;
  const auto=work.made;making=null;auto.rust.value=o.rust||0;
  if(models.has(o.kind))drop(o.kind);
  auto.group.userData.sale=ROW; // no lot has that name, so nobody ever stands at it, see wait() in world.js
  const m={auto,key,town:null,hall:null,at:''};models.set(o.kind,m);if(may(o))there(m);
  for(const kind of [...models.keys()])if(models.size>KEEP&&kind!==extra?.kind&&!(index<0?list:queue).some(q=>q?.kind===kind))drop(kind);
  return true;
 }
 /** The room behind the doors. Made at first entry on a phone. Until then only the street shaders can be prepared. */
 function room(){
  if(inside)return;
  inside=hangar();lit=prepare.within?.(inside.scene,inside.camera);opening=lit?.(inside.scene);
 }
 /**
  * Are the shaders of a model there for this place, 'town' or the 'hall' behind the doors? The lamps differ, so each needs its own.
  * The first question starts on them: a car that is only seen inside does not wait for those of the street, and the room itself comes before any car.
  */
 function there(m,place=index<0?'town':'hall'){
  if(opening&&place==='hall')return false;
  if(!m[place])m[place]=(place==='town'?prepare:lit||prepare)(m.auto.group,!m.town&&!m.hall);
  if(m[place]!==true&&m[place]()){m[place]=true;if(place==='town')m.auto.group.userData.waits=false}
  return m[place]===true;
 }
 /** May it get shaders now? Where each stops the picture, in the hall only the one he looks at does. */
 const may=o=>index<0||!slow()||o===queue[0];
 /** Its plain shape while its shaders wait. True when that can be seen. */
 function bare(m){
  m.far??=farCar(m.auto);if(!m.far.work(1)||!m.far.shrink(1))return false;
  m.far.show(true,true,true);return true;
 }
 /** The same in the hall. The first of them needs two shaders for its lamps, and it is not seen before they are there. */
 function neighbour(m){
  if(!bare(m)||!lit)return false;
  if(!m.thin){
   const list=[],walk=o=>{if(!o.visible)return;if(o.isMesh&&o.layers.mask&1)list.push(o);o.children.forEach(walk)};walk(m.auto.group);
   m.thin=lit({visible:true,children:list,traverse:f=>list.forEach(f),traverseVisible(){}},false);
  }
  if(m.thin!==true&&m.thin())m.thin=true;
  return m.thin===true;
 }
 /** The model of a car for the room, or null: until it is ready its plain shape stands in for it. */
 // Drawing must not advance every visible model a second time. Only update() works through the queue.
 const within=o=>{const m=fresh(o);if(m?.hall===true){m.far?.show(false);return m}return m&&slow()&&neighbour(m)?m:null};
 /** Puts a model that is ready into its place, or takes it out of the scene. Tells which one stands there. */
 function stand(o,u,seen,was){
  const m=o&&seen&&fresh(o),whole=m&&there(m,'town'),auto=whole||m&&m.auto.group.userData.waits&&bare(m)?m.auto:null;if(whole)m.far?.show(false);
  if(was&&was!==auto&&was.group.parent===group&&!cars.some((c,i)=>c===was&&middle(i)!==u))group.remove(was.group);
  if(!auto)return null;
  auto.group.visible=true;
  const at=[u,o.nose].join();
  if(m.at!==at){
   m.at=at;const v=seat(o.kind,o.nose),f=o.nose?1:-1,g=auto.group;
   g.position.set(u,b.ground(u,v)+.045,-v);
   g.rotation.set(Math.atan2(b.ground(u,v+f*1.3)-b.ground(u,v-f*1.3),2.6),o.nose?0:pi,0,'YXZ');
   park(g);g.matrixWorldNeedsUpdate=true;
  }
  if(auto.group.parent!==group){group.add(auto.group);auto.group.matrixWorldNeedsUpdate=true}
  return auto;
 }
 /** Every car that is there to be seen, and none of the others. */
 function settle(seen){
  for(let i=0;i<count;i++)cars[i]=stand(list[i]&&!list[i].away?list[i]:null,middle(i),seen,cars[i]);
  outside=stand(extra,YARD,seen,outside);
 }
 // Only idle time may be spent on a parked copy of the car he is driving.
 let street=[];
 function lineup(){street=list.filter(o=>o&&!o.away);if(extra)street.push(extra)}
 const slice=()=>index<0?Math.min(1.5,left()):left();
 const place=([u,y,v],to)=>{const [x,z]=spot(shop,u,v);return to.set(x,H(x,z)+y,z)},from=new T.Vector3(),to=new T.Vector3();
 const api={
  hold:null,shot:null,moved:null,cars,amount,room,
  wide:false,depart:null,get indoors(){return index>=0},
  inventory(all){
   stock=all;
   for(const kind of models.keys())if(!stock.some(o=>o?.kind===kind)&&!list.some(o=>o?.kind===kind))drop(kind);
   for(const o of all)if(o){
    const m=fresh(o);if(m)m.auto.rust.value=o.rust||0;else if(models.has(o.kind))drop(o.kind);
   }
  },
  focus(n){
   index=n;api.depart=null;
   if(n<0){api.wide=false;inside?.clear();queue=[];return}
   preload();room();settle(false);
   const p=bay(n),distance=i=>Math.hypot(bay(i).x-p.x,bay(i).z-p.z);
   queue=stock.map((o,i)=>({o,d:distance(i)})).sort((a,b)=>a.d-b.d).map(x=>x.o).filter(Boolean).slice(0,light?1:3);
   wait=.22;
  },
  interior(renderer,aspect,dt){
   if(index<0)return false;
   // Drawn before its own shaders are there, the room would stop the picture for seconds on a phone. Until then he sees only its dark.
   if(opening)inside.dark(renderer);else inside.draw(renderer,aspect,dt,index,stock,within,api.wide);
   return true;
  },
  get filming(){return !!api.shot},
  set(next,labels=[]){
   next.forEach((o,i)=>{list[i]=o});
   lineup();
   for(const o of next){const m=o&&fresh(o);if(m)m.auto.rust.value=o.rust||0;else if(o&&models.has(o.kind))drop(o.kind)}
   for(let i=0;i<count;i++)if(cars[i]&&(!list[i]||list[i].away||fresh(list[i])?.auto!==cars[i])){group.remove(cars[i].group);cars[i]=null}
   const text=JSON.stringify(next.map(o=>o&&[o.kind,o.away,o.here]).concat(labels));if(text!==drawn){drawn=text;write(next,labels)}
  },
  /** One step for the car whose shaders for the street wait. True as long as there is one. */
  street(){for(const m of models.values())if(m.auto.group.userData.waits){there(m,'town');return true}return false},
  get waits(){for(const m of models.values())if(m.auto.group.userData.waits)return true;return false},
  now(i){const o=list[i];if(o&&!o.away)build(o)},
  /** After loading: whatever is ready goes to the graphics card. True when nothing is left. */
  finish(){let all=true;for(const m of models.values())if(!there(m,'town')||inside&&!there(m,'hall'))all=false;return all},
  /**
   * Before the first drive, for a browser where each new shader stops the picture: two cars with their shaders for the street and for the lamps of the hall.
   * The next ones need hardly any others, so on the start page, where nobody knows his cars yet, any `some` do. A step is a frame.
   */
  *early(some=street.concat(list.filter(o=>o?.away))){
   for(const o of some.filter(o=>available(o.kind)).slice(0,2))while(!build(o,left()))yield;
   room();while(opening&&!opening())yield;
   opening=null;while(!api.finish())yield;
  },
  /** All that are missing, `true` after a small step and nothing after a finished car. */
  *ahead(){
   const all=index>=0?queue:street.concat(list.filter(o=>o?.away));
   for(const o of all)if(!fresh(o)&&available(o.kind)){while(!build(o,left()))yield true;yield}
  },
  wait(o){extra=o;lineup();const m=o&&fresh(o);if(m)m.auto.rust.value=o.rust||0},
  /** Sets a door without moving it. */
  /** Hides the cars behind the doors and in the yard until the next update(). */
  clear(){for(const a of [...cars,outside])if(a)a.group.visible=false},
  snap(i,value){amount[i]=wanted[i]=value;pose(i)},
  update(dt,x,z){
   // The counter of long frames tells the waiting for shaders apart from the building, see hitch-count.js.
   const tell=name=>{if(index>=0)perf.to(name)};
   tell('angārs, šeideri');
   const near=Math.hypot(shop.x-x,shop.z-z);if(opening?.())opening=null;
   const seen=index<0&&near<SHOWN&&local(shop,x,z)[1]<back;
   settle(seen);
   if(near<45&&stock.length)preload();
   if(index>=0&&(api.wide||api.depart))return;
   if(near>SEEN){if(near>FAR){making=null;for(const kind of [...models.keys()])drop(kind)}return}
   // One at a time, and the next one only when the last has all its shaders.
   // An idle build outside this list can resume in ahead() without blocking the cars needed here.
   const wantedCars=index<0?street:queue,current=making&&wantedCars.find(o=>keyOf(o)===making.key);
   if(current){tell('angārs, būve');build(current,slice())}
   else if((wait-=dt)<=0){
    let busy=false;
    for(const o of wantedCars){
     // Before the doors come into view, use every frame for shaders too. Once visible, settle already did that work.
     const m=may(o)&&fresh(o);if(m&&!(index<0&&m.auto.group.userData.waits)&&(seen?m.town!==true:!there(m))){busy=true;break}
    }
    const o=!busy&&wantedCars.find(o=>!fresh(o));
    if(o&&available(o.kind,true)){tell('angārs, būve');build(o,slice())}
    else if(index<0&&!busy)wait=.25;
    // Then for the street as well: he may drive out and see them through the doors.
    if(index>=0&&!busy&&!o&&!slow())for(const o of queue){const m=fresh(o);if(m&&!there(m,'town'))break}}
   const p=api.hold?null:atRow(x,z);
   for(let i=0;i<count;i++){
    // A door opens for a car on its way in, and stays open over one that stands below it. When he looks round
    // it waits for the car behind it.
    const o=list[i],want=api.hold?api.hold[i]&&(!o||o.away||cars[i])?1:0:p&&p.v>-7.5&&p.v<back&&Math.abs(p.u-middle(i))<(p.v>door?1.8:2.4)?1:0;
    if(want!==wanted[i]){wanted[i]=want;if(near<60)api.moved?.(want===1)}
    if(amount[i]!==want){const d=dt/TIME;amount[i]=want?Math.min(1,amount[i]+d):Math.max(0,amount[i]-d);pose(i)}
   }
  },
  /** Where the camera stands to look into a garage: in front of its door, a little to the middle of the lot. */
  frame:(u,v)=>({from:[u-Math.sign(u)*(2.2+(8-v)*.32),2.05,Math.min(-4.6,v-10.4)],to:[u,.75,v]}),
  /** The same from close by, to look at the cars one after another. */
  near(u,v){return {from:[u-Math.sign(u)*1.95,1.21,door+.42],to:[u,-.1,v-.4]}},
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
