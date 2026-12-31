import {loadCar} from '../car-assets.js';
// The stage for the later scenes of the career. A scene only says who walks where, who looks at whom, what the hands do and from where it
// is filmed; everything here works that out from the time, as scene01.js to scene03.js do by hand.
//
// Places are metres of the scene: its middle and its direction are `place` {x,z,dir} in the town, -z looks along `dir`, y is up.
// An actor with yaw 0 looks along +z, a car with yaw 0 drives along -z.
import * as T from 'three';
import {castActor} from './actors.js';
import {clips as every} from './clips.js';
import {phone} from './props.js';
import {clamp,drift,during,footwork,keyed,mix,puppet,rise,stride,turned} from './puppet.js';
import {spoken} from './spoken.js';
import {mouths} from './voice.js';
import {makeCar} from '../cars.js';
import {onlookers} from '../onlookers.js';
import {plainMaterial} from '../instances.js';
export {clamp,drift,during,keyed,mix,rise,T};

const PI=Math.PI,v=(x,y,z)=>new T.Vector3(x,y,z),unit=a=>{const l=Math.hypot(...a)||1;return a.map(q=>q/l)};
/** How tall they are, for the camera and for each other's eyes. */
export const TALL={gatis:1.86,tomass:1.72,vija:1.68,velta:1.64,arvids:1.78,eduards:1.80,eriks:1.84,klavs:1.83};

/** Keys with cuts: a key that ends with 'cut' is there at once, and nothing leads to it. */
function track(keys){
 const parts=[[]];for(const k of keys){if(k.at(-1)==='cut'&&parts.at(-1).length)parts.push([]);parts.at(-1).push(k.at(-1)==='cut'?k.slice(0,-1):k)}
 const ways=parts.map(p=>({from:p[0][0],way:keyed(p.length>1?p:[p[0],p[0].map((n,i)=>i?n:n+1)])}));
 const at=t=>{let i=ways.length-1;while(i&&t<ways[i].from-1e-6)i--;return ways[i].way(t)};at.parts=parts;at.from=ways.map(w=>w.from);return at;
}
/** The seconds at which soles come down on a way: a step for every 70 cm, and both feet together at its end. */
function steps(way,from,to){
 const lands=[from-3,from-2];let gone=0,last=from-2,moving=false,a=way(from);
 for(let t=from;t<to;t+=.02){
  const b=way(t+.02);let turn=Math.abs(b[2]-a[2]);const d=Math.hypot(b[0]-a[0],b[1]-a[1]);gone+=d+.32*turn;a=b;
  const now=d/.02>.06||turn/.02>.12;
  if(now&&gone>.66&&t-last>.36||!now&&moving&&t-last>.3){lands.push(+t.toFixed(2));last=t;gone=0;if(!now){lands.push(+(t+.42).toFixed(2));last=t+.42;moving=false;continue}}
  if(now)moving=true;
 }
 return lands;
}
/** Between two values that follow each other in time: the present one, the one before, and how far the change is. */
function change(list,t,time=.4,cuts=[]){
 let i=list.length-1;while(i&&t<list[i][0])i--;
 const here=list[i],soft=!cuts.some(c=>Math.abs(c-here[0])<.02);
 return i&&soft?[list[i-1],here,rise(t,here[0],here[0]+(typeof here.at(-1)==='number'&&here.length>3?here.at(-1):time))]:[here,here,1];
}

/** What hands do. `m`: at(left,up,ahead) and to(left,up,ahead) of the body, `q` 1 for the left hand, -1 for the right, `goal` a place of the scene. */
const GESTURES={
 hang:(m,q)=>{const a=-q*Math.cos(2*PI*m.beat)*m.pace*.6;return {at:m.at(q*.25,.87+.04*Math.abs(a),.05+.22*a),pole:m.at(q*.42,1.05,-.6),f:m.to(-q*.08,-1,.12),palm:m.to(-q,-.1,-.1),curl:.36,hang:1}},
 pocket:(m,q)=>({at:m.at(q*.235,.955,.03),pole:m.at(q*.75,1.10,-.45),f:m.to(-q*.10,-1,.10),palm:m.to(-q,0,0),curl:.35,hang:1}),
 hips:(m,q)=>({at:m.at(q*.215,1.04,.02),pole:m.at(q*.95,1.10,-.35),f:m.to(-q*.35,-.55,.75),palm:m.to(-q,-.25,-.2),curl:.4,hang:1}),
 crossed:(m,q)=>({at:m.at(q*-.03,1.22+(q>0?.025:-.02),.24+(q>0?.035:0)),pole:m.at(q*.62,.98,.10),f:m.to(-q*.92,.10,.02),palm:m.to(0,-.1,-1),curl:[.2,.45,.5,.5,.5],shrug:.06}),
 talk:(m,q)=>{const n=.03*Math.sin(m.t*5.1+q);return {at:m.at(q*.27,1.13+n,.33),pole:m.at(q*.55,.78,-.2),f:m.to(q*.12,.12,.95),palm:m.to(-q*.45,.85,.1),curl:[.12,.18,.24,.3,.36]}},
 palms:(m,q)=>({at:m.at(q*.34,1.10,.28),pole:m.at(q*.6,.75,-.2),f:m.to(q*.42,.05,.85),palm:m.to(0,1,.12),curl:[.1,.14,.18,.24,.3]}),
 phone:(m,q)=>({at:m.at(q*.075,1.21,.33),pole:m.at(q*.42,.86,.0),f:m.to(-q*.34,.86,.36),palm:m.to(-q*.30,.18,-.9),curl:[.45,.5,.55,.6,.65]}),
 ear:(m,q)=>({at:m.at(q*.125,1.53,.07),pole:m.at(q*.62,1.15,.15),f:m.to(-q*.06,.93,-.18),palm:m.to(-q*.95,0,.05),curl:[.35,.5,.55,.6,.6],shrug:.22}),
 fists:(m,q)=>({at:m.at(q*.24,.90,.10),pole:m.at(q*.5,1.05,-.5),f:m.to(-q*.1,-1,.1),palm:m.to(-q,0,-.1),curl:.95,hang:1}),
 rag:(m,q)=>{const a=.045*Math.sin(m.t*7.5+(q>0?0:1.4));return {at:m.at(q*.085,1.04+a,.31+.5*a*q),pole:m.at(q*.48,.80,-.1),f:m.to(-q*.7,.05,.7),palm:m.to(-q*.6,q>0?.75:-.75,-.1),curl:[.5,.7,.75,.8,.8]}},
 chin:(m,q)=>({at:m.at(q*.10,1.43,.20),pole:m.at(q*.35,1.02,.18),f:m.to(-q*.35,.9,.05),palm:m.to(-q*.2,0,-1),curl:[.4,.65,.7,.75,.8],shrug:.1}),
 wheel:(m,q)=>({at:m.at(q*.18,m.lap+.50,.31),pole:m.at(q*.5,m.lap+.12,.1),f:m.to(-q*.25,.35,.85),palm:m.to(-q*.35,-.55,.6),curl:.8}),
 lap:(m,q)=>({at:m.at(q*.14,m.lap+.13,.34),pole:m.at(q*.5,m.lap+.2,-.1),f:m.to(-q*.35,-.1,.9),palm:m.to(0,-1,0),curl:.3}),
 crate:(m,q)=>({at:m.at(q*.235,1.06,.40),pole:m.at(q*.62,.75,-.25),f:m.to(-q*.18,-.35,.92),palm:m.to(-q,-.1,-.05),curl:[.35,.7,.75,.78,.8]}),
 // Those with a goal: the wrist stays a hand's length before it.
 reach:(m,q,goal)=>{const d=m.way(goal);return {at:goal.map((g,i)=>g-d[i]*.10+(i===1?.02:0)),pole:m.at(q*.55,.80,.0),f:d,palm:m.to(-q*.9,.1,0),curl:[.35,.4,.45,.5,.5],shrug:.1,reach:.25}},
 give:(m,q,goal)=>{const d=m.way(goal);return {at:goal.map((g,i)=>g-d[i]*.10-(i===1?.03:0)),pole:m.at(q*.55,.75,.0),f:d,palm:m.to(0,1,-.15),curl:[.3,.35,.4,.45,.5],shrug:.08,reach:.2}},
 show:(m,q,goal)=>({at:[goal[0],goal[1]-.10,goal[2]],pole:m.at(q*.6,.70,.0),f:m.to(-q*.12,1,.02),palm:m.to(-q*.12,.10,1),curl:[.55,.03,.02,.03,.05],shrug:.08,reach:.15}),
 point:(m,q,goal)=>{const d=m.way(goal);return {at:m.at(q*.20,1.30,.46),pole:m.at(q*.6,.95,.1),f:d,palm:m.to(-q*.9,-.35,0),curl:[.5,.02,.8,.85,.9],shrug:.12,reach:.15}},
 wipe:(m,q,goal)=>{const d=m.way(goal);return {at:goal.map((g,i)=>g-d[i]*.05+(i===1?.03:0)),pole:m.at(q*.7,.9,.0),f:unit([d[0]*.3,.5,d[2]*.3].map((n,i)=>n+m.to(-q*.7,0,0)[i])),palm:d,curl:[.2,.3,.3,.3,.3],shrug:.05,reach:.2}},
 write:(m,q,goal)=>{const d=m.way(goal);return {at:goal.map((g,i)=>g-d[i]*.12-(i===1?.035:0)),pole:m.at(q*.6,.7,.0),f:unit([d[0],d[1]+.45,d[2]]),palm:m.to(-q*.45,-.8,.3),curl:[.5,.55,.6,.8,.85],shrug:.1,reach:.25}},
 lean:(m,q,goal)=>({at:[goal[0],goal[1]+.035,goal[2]],pole:m.at(q*.8,1.15,-.1),f:unit([m.to(0,0,1)[0],-.05,m.to(0,0,1)[2]]),palm:[0,-1,0],curl:.12,shrug:.15}),
 knock:(m,q,goal)=>{let k=0;for(const b of m.hits)k=Math.max(k,1-Math.abs(m.t-b)/.09);return {at:[goal[0]-m.to(0,0,.10)[0],goal[1]+.15-.085*clamp(k),goal[2]-m.to(0,0,.10)[2]],pole:m.at(q*.8,1.15,.2),f:unit([m.to(0,0,1)[0],-.28,m.to(0,0,1)[2]]),palm:[0,-1,-.05],curl:[.4,.62,.7,.72,.74],shrug:.25,reach:.2}},
 trail:(m,q,goal)=>({at:goal.map((g,i)=>g-m.to(0,-.7,.7)[i]*.14),pole:m.at(q*.6,.8,.1),f:unit(m.to(0,-.5,.8)),palm:m.to(0,-.8,-.5),curl:[.5,.03,.75,.8,.85],shrug:.05,reach:.2})
};
const five=c=>Array.isArray(c)?c:[c,c,c,c,c];
const blend=(a,b,k)=>{if(k<=0)return a;if(k>=1)return b;const l=(p,q)=>p.map((n,i)=>mix(n,q[i],k));return {at:l(a.at,b.at),pole:l(a.pole,b.pole),f:unit(l(a.f,b.f)),palm:unit(l(a.palm,b.palm)),curl:l(five(a.curl),five(b.curl)),shrug:mix(a.shrug||0,b.shrug||0,k),reach:mix(a.reach||0,b.reach||0,k),hang:mix(a.hang||0,b.hang||0,k)}};
const eased=(name,t)=>name==='lin'?clamp(t):name==='in'?clamp(t)**2:name==='out'?1-(1-clamp(t))**2:t*t*(3-2*t);

/**
 * One acted scene for the player of films. `spec`:
 *  id, length, title, place, hour, clouds, stamp, sign, cuts to black: veil [[from,full,clear,to]]
 *  lines [[t,who,text,clip,gain?]], cues [[t,clip,gain,at?]] where `at` is an actor or a car
 *  shots [{t, eye, at, fov, roll, hand, open, focus, to:{eye,at,fov,roll}, ease, over, phone, away}], or {t, seat:true, left, down, x, y, z, fov, to}
 *  cast {who:{walk,hands:{left,right},gaze,lean,face,sit,show,hits,calm}}, cars {name:{kind,color,plate,path,show,tilt}}
 *  me {left,right,show}: the hands of the player in his own view, mine [[t,x,z,yaw]]: where the player's car stands or goes
 *  fans [[x,z,yaw,kind]], props(stage,T) once, act(t,stage) with every picture.
 */
export function staged(spec){
 const {id,length,title,shots,cast={},cars={},place}=spec,cuts=shots.map(s=>s.t);
 const speech=spec.lines.map(([t,who,text,clip,gain])=>({t,end:Math.min(length,t+spoken[clip][0]-.12),who,text,clip,...(gain?{gain}:{})}));
 const mouth=mouths(speech,Object.fromEntries(speech.map(l=>[l.clip,[spec.jaw?.[l.clip]||.72,spoken[l.clip][1]]])));
 const people={};
 for(const [who,p] of Object.entries(cast)){
  const way=track(p.walk),ends=[...way.from.slice(1),length+1],feet=way.parts.map((k,i)=>{
   const part=t=>way(clamp(t,way.from[i]-9,ends[i]-.021)),lands=steps(part,way.from[i],ends[i]-.02);return {from:way.from[i],lands,put:footwork(t=>[...part(Math.max(t,way.from[i])),...(p.stance||[.115,.05])],lands),beat:stride(lands)};
  });
  const part=t=>{let i=feet.length-1;while(i&&t<feet[i].from-1e-6)i--;return feet[i]};
  people[who]={p,way,lean:p.lean?track(p.lean):()=>[0,0],lift:p.high?track(p.high):()=>[0],feet:(s,t)=>part(t).put(s,t),beat:t=>part(t).beat(t),pace(t){const a=way(t-.06),b=way(t+.06),d=Math.hypot(a[0]-b[0],a[1]-b[1])/.12;return d>4?0:clamp(d/1.35)},
   lands:feet.flatMap(f=>f.lands.filter(t=>t>f.from+.05))};
 }
 const roads=Object.fromEntries(Object.entries(cars).map(([k,c])=>[k,road(c.path)])),own=road(spec.mine||[[0,0,7,0]]);
 /** Where a car is and how far its wheels have rolled. */
 function road(path){
  const way=track(path),rolled=[0];let a=way(0);for(let i=1;i<=length*20+20;i++){const b=way(i/20),d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d);rolled.push(rolled[i-1]+(l>3?0:l*Math.sign(-(d[0]*Math.sin(b[2])+d[1]*Math.cos(b[2]))||1)));a=b}
  const at=t=>way(t);at.rolled=t=>{const i=clamp(t*20,0,rolled.length-1.001),k=Math.floor(i);return mix(rolled[k],rolled[k+1],i-k)};at.speed=t=>(at.rolled(t+.05)-at.rolled(t-.05))/.1;at.way=way;return at;
 }
 let ground=()=>0; // the height of the ground, known once it is built
 const eyesOf=(who,t)=>{const q=people[who],[x,z,yaw]=q.way(t),[f]=q.lean(t),s=q.p.sit||(q.p.sitting&&t>=q.p.sitting[0]&&t<q.p.sitting[1]?q.p.seat:null);const h=s?ground(x,z)+s.y+.70:ground(x,z)+TALL[who]*.935+q.lift(t)[0]-.32*Math.max(0,f)**1.5;return [x+Math.sin(yaw)*(f*.62+.06),h,z+Math.cos(yaw)*(f*.62+.06)]};
 const put=(p,t)=>typeof p==='function'?p(t):typeof p==='string'?eyesOf(p,t):p;
 const shotAt=t=>{let i=shots.length-1;while(i&&t<shots[i].t-1e-6)i--;return [shots[i],shots[i+1]?.t??length,i]};
 const veil=t=>Math.max(0,...(spec.veil||[]).map(([a,b,c,d])=>t<a||t>d?0:t<b?(t-a)/(b-a||1):t<=c?1:1-(t-c)/(d-c||1)));
 function view(now){
  const t=now, [s,end,n]=shotAt(t),k=eased(s.ease,clamp((t-s.t-(s.wait||0))/((s.over??end-s.t-(s.wait||0))||1))),to=s.to||{},num=(name,d=0)=>mix(s[name]??d,to[name]??s[name]??d,k),h=s.hand??1;
  const base={left:0,down:0,roll:num('roll')+.0045*h*drift(t*1.1,n+3),x:0,y:0,z:0,steady:0,grade:s.grade??1,bars:1,fov:num('fov',38),away:s.away??!spec.mine,veil:veil(t),lift:num('lift',spec.lift??0),rec:s.rec||'',open:s.open??.45};
  if(s.seat)return {...base,left:num('left')+.006*h*drift(t*.9,n),down:num('down')+.005*h*drift(t*1.2,n+1),x:num('x'),y:num('y')+.003*h*drift(t*1.4,n+2),z:num('z'),focus:num('focus',2)};
  const p=(a,b)=>{const q=put(a,t);if(!b)return q;const r=put(b,t);return q.map((c,i)=>mix(c,r[i],k))};
  const eye=p(s.eye,to.eye).map((c,i)=>c+.010*h*drift(t*(1.1+.2*i),n*3+i)),at=p(s.at,to.at).map((c,i)=>c+.012*h*drift(t*(.9+.25*i),n*5+i+7));
  return {...base,eye,at,focus:s.focus!=null||to.focus!=null?num('focus',2):Math.hypot(...eye.map((c,i)=>c-at[i]))};
 }
 const cues=[...(spec.cues||[]).map(([t,clip,gain=.7,at])=>({t,clip,gain,at})),...Object.entries(people).filter(([,q])=>!q.p.sit&&!q.p.quiet).flatMap(([who,q])=>q.lands.filter(t=>t>.1&&t<length-.1&&on(q.p.show,t)).map((t,i)=>({t:Math.max(0,t-.06),clip:'solis'+(1+i%4),gain:.4,at:who})))].sort((a,b)=>a.t-b.t);
 const clips=Object.fromEntries([...new Set([...speech.map(l=>l.clip),...cues.map(c=>c.clip)])].map(k=>[k,every[k]]));
 for(const c of cues)if(!clips[c.clip])throw Error(id+': nav skaņas '+c.clip);
 const where=Object.fromEntries([...new Set([...Object.keys(cast),...Object.keys(cars),...speech.map(l=>l.who),'dash'])].map((n,i)=>[n,spec.where?.[n]??(n==='dash'?0:[0,-25,30,-45,45][i%5])]));
 const dir=place.dir||0,S=Math.sin(-dir),C=Math.cos(-dir);
 /** A place of the scene in the town, for the player's car. */
 const town=([x,z,yaw])=>({x:place.x+x*C+z*S,z:place.z-x*S+z*C,dir:dir-yaw});

 async function build(host){
  const set=new T.Group(),actors={},rigs={},autos={};set.name='Aina · '+title;set.matrixAutoUpdate=false;
  await Promise.all(Object.values(cars).map(c=>loadCar(c.kind)));
  const names=[...Object.keys(cast)],hold=spec.me?'eduards':null;
  await Promise.all([...names.map(async n=>{actors[n]=await castActor(n)}),...(hold?[castActor(hold).then(a=>{actors.me=a})]:[])]);
  for(const [n,a] of Object.entries(actors)){
   rigs[n]=puppet(a);set.add(a.group);
   a.group.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;o.userData.moves=true;if(/skin|hair|beard|brow|wig/.test(o.name))o.receiveShadow=false;if(n==='me'){o.castShadow=false;if(/hair|lash|mouth/.test(o.name))o.visible=false;if(/clothes/.test(o.name)){o.material=o.material.clone();o.material.color.setRGB(.42,.40,.46)}}});
   if(n==='me')for(const e of a.bones.Head.children)if(e.userData.turn)e.visible=false;
  }
  for(const [n,c] of Object.entries(cars)){const a=autos[n]=makeCar(c.kind,{remote:true,...(c.color?{color:c.color}:{}),...(c.kit?{kit:c.kit}:{}),...(c.livery?{livery:c.livery}:{}),...(c.plate?{plate:c.plate}:{})});a.group.rotation.order='YXZ';set.add(a.group)}
  const crowd=[];if(spec.fans?.length){
   const kinds=onlookers(),stuff=plainMaterial();
   spec.fans.forEach(([x,z,yaw,kind],i)=>{const g=new T.Group(),m=new T.Mesh(kinds[kind%kinds.length].near,stuff);m.castShadow=m.receiveShadow=m.userData.moves=true;g.add(m);g.position.set(x,0,z);g.scale.setScalar(.95+.09*((i*.618)%1));g.rotation.y=yaw;if(kind===2||kind===6){const d=phone('',{lying:false});d.position.set(-.22,kind===2?1.54:1.50,kind===2?.394:.33);d.rotation.y=PI;g.add(d)}set.add(g);crowd.push({g,x,z,yaw,seed:i*1.7})});
  }
  const inv=new T.Matrix4(),p=v(0,0,0);let over=false;
  const stage={set,host,actors,rigs,cars:autos,crowd,star:(spec.star||names.slice(0,1)).map(n=>actors[n]?.group||autos[n]?.group),town,people,roads,eyesOf,
   /** A place given in the metres of the player's car, in the metres of the scene. */
   aboard(x,y,z){return v(x,y,z).applyMatrix4(host.seat().group.matrixWorld).applyMatrix4(inv)},
   fix(){
    const y=host.floor(place.x,place.z);set.matrix.makeRotationY(-dir).setPosition(place.x,y,place.z);set.matrixWorldNeedsUpdate=true;set.updateMatrixWorld(true);inv.copy(set.matrixWorld).invert();ground=stage.floor;
    for(const c of crowd)c.g.position.y=stage.floor(c.x,c.z);
   },
   /** Puts a thing into a hand: `f` metres along the fingers, `p` out of the palm, turned by `turn` from how the hand is turned. */
   hold(who,side,o,f=.085,p=.03,turn=null,up=0){const r=rigs[who];if(!(o.visible=actors[who].group.visible))return;o.position.copy(r.grip(side,f,p,up));o.quaternion.copy(r.turn(side));if(turn)o.quaternion.multiply(turn)},
   floor(x,z){return host.floor(place.x+x*C+z*S,place.z-x*S+z*C)-set.matrix.elements[13]},
   leave(){stage.dispose()},
   dispose(){if(over)return;over=true;spec.end?.(stage);for(const a of Object.values(actors))a.dispose?.();for(const c of Object.values(autos))c.dispose?.();set.removeFromParent()}
  };
  stage.fix();await spec.props?.(stage,T);return stage;
 }
 function on(show,t){return !show||show.some(([a,b])=>t>=a-1e-6&&t<b-1e-6)}
 const hand=(list,t,m,q,soft)=>{const [a,b,k]=change(list,t,.42,soft),one=h=>{const g=h[2]&&typeof h[2]!=='number'?put(h[2],t):undefined;if(GESTURES[h[1]].length>2&&!g)throw Error(id+': '+h[1]+' bez mērķa');return GESTURES[h[1]](m,q,g)};return k>=1?one(b):blend(one(a),one(b),k)};
 const frame=(t,x,z,yaw,floor,extra)=>{const s=Math.sin(yaw),c=Math.cos(yaw);return {t,at:(l,u,a)=>[x+c*l+s*a,floor+u,z-s*l+c*a],to:(l,u,a)=>unit([c*l+s*a,u,-s*l+c*a]),way:g=>unit([g[0]-x,g[1]-floor-1.25,g[2]-z]),hits:[],lap:0,beat:0,pace:0,...extra}};
 function act(who,t,stage){
  const q=people[who],rig=stage.rigs[who],actor=stage.actors[who],{p:all}=q,p=all.sitting?{...all,sit:t>=all.sitting[0]&&t<all.sitting[1]?all.seat:null}:all;actor.group.visible=on(p.show,t);if(!actor.group.visible)return;
  const [x,z,yaw]=q.way(t),[fwd,side]=q.lean(t),walk=q.pace(t),beat=q.beat(t),B=2*PI*beat,seed=who.length*1.3,sy=Math.sin(yaw),cy=Math.cos(yaw),y=stage.floor(x,z),low=p.sit?y+(p.sit.floor??0):y,seat=p.sit?y+p.sit.y:0;
  // The eyes: at a place, at somebody, or into the lens.
  const goal=g=>{const a=g==='lens'?view(t).eye||[0,1.4,0]:g==='me'?stage.aboard(...(spec.head||[-.36,1.12,-.1])).toArray():put(g,t);return v(...a)};
  let look=v(x+sy*3,1.5,z+cy*3);if(p.gaze){const [a,b,k]=change(p.gaze,t,.36,cuts);look=goal(a[1]).lerp(goal(b[1]),k)}
  const e=eyesOf(who,t),d=look.clone().sub(v(e[0],e[1],e[2]));let a=Math.atan2(d.x,d.z)-yaw;a-=Math.round(a/(2*PI))*2*PI;a=clamp(a,-1.25,1.25);const up=clamp(-Math.atan2(d.y,Math.hypot(d.x,d.z)),-.5,.75);
  const line=speech.find(l=>l.who===who&&t>=l.t-.05&&t<l.end),said=line?during(t,line.t,line.t+.25,line.end-.3,line.end):0,breath=.010*Math.sin(t*1.7+seed),sway=p.sit?0:.012*drift(t*.45,seed)*(1-walk);
  const chest=turned(yaw+a*.22+.02*drift(t*.5,seed+2),fwd+breath+.02*said*Math.sin(t*3.1),side),hips=turned(yaw+.10*walk*Math.cos(B),p.sit?-.12:fwd*.45,side*.4+sway*1.2);
  const head=turned(yaw+a*.9+.02*drift(t*.8,seed),up*.85+.032*said*Math.sin(t*6.6+seed)+.012*drift(t,seed+4),side*.5+.03*drift(t*.55,seed+5)+.03*said*Math.sin(t*2.3));
  const lap=p.sit?p.sit.y-(p.sit.floor??0):0,m=frame(t,x,z,yaw,low,{beat,pace:walk,lap,hits:p.hits||[]});if(!p.sit){const k=TALL[who]/1.8+q.lift(t)[0]/1.8*.8,bend=fwd*.42;const {at}=m;m.at=(l,u,f)=>at(l,u*k-Math.max(0,u-.95)*fwd*.35,f+Math.max(0,u-.9)*bend*1.6)}
  const feet=p.sit?[1,-1].map(s=>({x:x+cy*.13*s+sy*(p.sit.out||.55),z:z-sy*.13*s+cy*(p.sit.out||.55),yaw,lift:p.sit.feet||0,roll:-.25})):[q.feet(1,t),q.feet(-1,t)];
  rig.pose({chest,hips,head,at:v(x-sy*fwd*.22+cy*(.02*walk*Math.cos(B)+sway),p.sit?seat:y+rig.hipHeight-.015-.03*Math.abs(fwd)-.02*walk*Math.cos(B*2-.5)+q.lift(t)[0],z-cy*fwd*.22-sy*sway),held:0,feet,floor:p.sit?()=>low:stage.floor,knees:p.sit?.16:.12,
   left:hand(p.hands?.left||[[0,'hang']],t,m,1,cuts),right:hand(p.hands?.right||[[0,'hang']],t,m,-1,cuts)});
  const [ex,ey]=rig.towards(look);actor.look(clamp(ex+.02*Math.sin(Math.floor(t*1.3+seed)*7.7),-.55,.55),clamp(ey,-.35,.35));
  const face={};if(p.face){const [f,g,k]=change(p.face,t,.35,cuts);for(const n of new Set([...Object.keys(f[1]),...Object.keys(g[1])]))face[n]=mix(f[1][n]||0,g[1][n]||0,k)}
  const w=mouth(who,t),span=2.9+.5*Math.sin(seed*3),b=(t+seed)%span,nod=said*Math.max(0,Math.sin(t*2.7+seed));
  actor.face({squint:.12,...face,...w,jaw:Math.max(w.jaw||0,face.jaw||0),press:(face.press||0)*(1-said),smile:(face.smile||0)*(1-.5*(w.round||0)),browUp:(face.browUp||0)+.16*nod,blink:Math.max(face.blink||0,1-Math.abs(b-.12)/.085)});
 }
 function myself(t,stage){
  const a=stage.actors.me;if(!a)return;a.group.visible=on(spec.me.show,t);if(!a.group.visible)return;
  const w=view(t);let eye,yaw;
  if(w.eye){eye=v(...w.eye);yaw=Math.atan2(w.at[0]-w.eye[0],w.at[2]-w.eye[2])}
  else{const c=stage.host.seat().cockpit;eye=stage.aboard(c.x+w.x,c.y+w.y,c.z+w.z);const f=stage.aboard(0,0,-1).sub(stage.aboard(0,0,0));yaw=Math.atan2(f.x,f.z)}
  const low=eye.y-1.66,x=eye.x-Math.sin(yaw)*.10,z=eye.z-Math.cos(yaw)*.10,m=frame(t,x,z,yaw,low,{lap:.4}),rig=stage.rigs.me,up=turned(yaw,0,0);
  rig.pose({chest:up,hips:up,head:up,at:v(x,low+.95,z),held:1,eyes:{x:x,y:eye.y+.03,z:z},feet:[1,-1].map(s=>({x:x+Math.cos(yaw)*.1*s,z:z-Math.sin(yaw)*.1*s,yaw,lift:0,roll:0})),floor:()=>low,left:hand(spec.me.left||[[0,'hang']],t,m,1,cuts),right:hand(spec.me.right||[[0,'hang']],t,m,-1,cuts)});
 }
 /** A recording that is stopped: its people hold still, the voices go on. */
 const still=t=>{for(const [a,b] of spec.still||[])if(t>=a&&t<b)return a;return t};
 function pose(now,stage){
  const t=still(now);
  for(const [n,c] of Object.entries(cars)){
   const a=stage.cars[n],[x,z,yaw]=roads[n](t),g=a.group;g.visible=on(c.show,t);if(!g.visible)continue;
   const s=Math.sin(yaw),k=Math.cos(yaw),f=stage.floor(x-s*1.3,z-k*1.3),r=stage.floor(x+s*1.3,z+k*1.3),dive=clamp((roads[n].speed(t+.12)-roads[n].speed(t-.12))/.24,-9,5)*.0026;
   g.position.set(x,(f+r)/2+.02,z);g.rotation.set(Math.atan2(f-r,2.6)+dive,yaw,0);for(const w of a.wheels||[])w.rolling.rotation.x=-roads[n].rolled(t)/.31;
  }
  spec.before?.(t,stage);
  for(const who of Object.keys(cast))act(who,t,stage);
  myself(t,stage);
  for(const {g,yaw,seed} of stage.crowd){g.rotation.y=yaw+.10*drift(t*.4,seed);g.rotation.z=.018*drift(t*.8,seed);g.rotation.x=.012*drift(t*1.1,seed+1)}
  spec.act?.(t,stage);
 }
 return {id,length,title,clouds:spec.clouds??4,hour:spec.hour,...(spec.stamp?{stamp:spec.stamp}:{}),...(spec.sign?{sign:spec.sign}:{}),clips,cues,speech,where,crowd:spec.crowd||(()=>0),mouth,cuts,view,pose,build,pedal:spec.pedal||(()=>0),
  LANDS:[],roads,own,feet:people[Object.keys(people)[0]]?.feet||(()=>({x:0,z:0,lift:0})),people,
  /** Where the player's car is, in the town. */
  car:t=>({...town(own(t)),speed:own.speed(t)})};
}
