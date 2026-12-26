// Rooks in small groups. One moving mesh, including the ones pecking by the kerb.
// Coordinates belong to the street, so a change of camera cannot move a flock.
import * as T from 'three';
import {H,roadHeight} from './height.js';
import {near} from './corners.js';
import {pick} from './device.js';
import {sky} from './night.js';
import {seeded} from './tree-shapes.js';

const TAU=Math.PI*2;
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const reach=pick(95,135,180),limit=pick(12,21,36);
function roosts(roads){
 const grid=near(80),random=seeded(9301),ground=roadHeight();
 for(const r of roads){
  if(r.dirt||r.bridge||r.circle||r.w<5||!['primary','secondary','residential','unclassified'].includes(r.k))continue;
  let next=18+random()*54;
  for(let i=1;i<r.p.length;i++){
   const [x,z]=r.p[i-1],[u,v]=r.p[i],length=Math.hypot(u-x,v-z);
   if(length<.1)continue;
   const f=(u-x)/length,g=(v-z)/length;
   for(;next<length;next+=105+random()*106){
    const side=(r.w*.5-.55)*(random()<.5?-1:1),a=x+f*next-g*side,b=z+g*next+f*side;
    const site={x:a,z:b,f,g,seed:random()*TAU,group:[],start:-Infinity};
    const count=2+Math.floor(random()*3);
    for(let k=0;k<count;k++){
     const side=.29*Math.sin(k*8+site.seed),X=a+k*.72*f-side*g,Z=b+k*.72*g+side*f;
     site.group.push({x:X,z:Z,y:ground(X,Z)});
    }
    grid.add([a,b],[a,b],85,site);
   }
   next-=length;
  }
 }
 return grid;
}

/** Start the escape a little before the car arrives, including when reversing. */
export function startled(site,car){
 const x=site.x-car.x,z=site.z-car.z,d=x*x+z*z;
 if(d<6*6)return true;
 const dir=car.dir+(car.slip||0),ahead=(x*Math.sin(dir)-z*Math.cos(dir))*Math.sign(car.speed);
 return ahead>0&&ahead<Math.min(49,6+Math.abs(car.speed)*1.25)&&d-ahead*ahead<42;
}

export function birds(scene,roads){
 const grid=roosts(roads),geometry=new T.BufferGeometry();
 // A tapered body with a separate head and bill. The inner and outer wing
 // hinge independently. In a glide the primaries trail slightly below the wrist.
 const vertices=20,positions=new T.BufferAttribute(new Float32Array(limit*vertices*3),3).setUsage(T.DynamicDrawUsage);
 const indices=[],colours=[];
 for(let i=0;i<limit;i++){
  const base=i*vertices;
  for(const n of [0,1,2, 0,2,3, 0,3,4, 0,4,1, 5,2,1, 5,3,2, 5,4,3, 5,1,4, 0,6,7,
    5,8,9, 5,9,10, 5,10,8, 8,9,11, 9,10,11, 10,8,11,
    1,12,13, 1,13,0, 12,14,15, 12,15,13, 3,16,17, 3,17,0, 16,18,19, 16,19,17])indices.push(base+n);
  for(let j=0;j<vertices;j++){
   const c=j===11?.16:j===2||j===8?.064:j>=12&&j%4<2?.04:.015;
   colours.push(c*.92,c,c*1.14);
  }
 }
 geometry.setIndex(indices);geometry.setAttribute('position',positions);geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 mesh.name='Priekule · krauķi';mesh.frustumCulled=mesh.visible=false;mesh.userData.moves=mesh.castShadow=true;scene.add(mesh);
 const away=new Set();
 let time=0,count=0;
 function bird(x,y,z,f,g,size,phase,flight,beat,bank){
  if(size<.015||count>=limit)return;
  let n=count++*vertices;
  const point=(side,up,ahead)=>{
   positions.setXYZ(n++,x+size*(f*ahead-g*side),y+size*(up+bank*side),z+size*(g*ahead+f*side));
  };
  const peck=(1-flight)*Math.max(0,Math.sin(phase*.21))**6;
  point(0,0,-.16);point(-.067,0,0);point(0,.084,.025);point(.067,0,0);point(0,-.065,.01);
  point(0,.015,.145);point(-.067,.02,-.29);point(.067,.02,-.29);
  const h=.053+(1-flight)*.09-peck*.14;
  point(0,h+.053,.155);point(-.048,h-.018,.17);point(.048,h-.018,.17);point(0,h-.012-.071*peck,.254);
  for(const s of [-1,1]){
   const wrist=.12+beat*.88*Math.sin(phase),tips=wrist-.24-beat*.45*Math.cos(phase);
   const edge=.068+.21*Math.cos(wrist)*flight,high=.018+.21*Math.sin(wrist)*flight;
   const tip=edge+.23*Math.cos(tips)*flight,end=high+.23*Math.sin(tips)*flight;
   point(s*edge,high,.09*flight);point(s*edge,high-.014,-.085);
   point(s*tip,end,-.16+.13*flight);point(s*(tip-.04*flight),end,-.18);
  }
 }
 return (dt,car,others,life)=>{
  time+=dt;count=0;
  const daylight=(1-smooth(.4,.91,sky.night))*(1-smooth(.22,.88,sky.rain));
  if(daylight>0){
   // An empty verge stays empty until the player has left it behind.
   for(const site of away)if(time-site.start>10&&Math.hypot(site.x-car.x,site.z-car.z)>84){
    site.start=-Infinity;away.delete(site);
   }
   // Give nearby birds the first slots in the shared mesh.
   if(life)for(const site of grid.at(car.x,car.z)){
    const {x,z,seed,f,g,group}=site,d=Math.hypot(car.x-x,car.z-z);
    if(d>=84)continue;
    if(site.start===-Infinity&&(startled(site,car)||life.cars.some(c=>startled(site,c))||others.some(c=>!c.ghost&&startled(site,c)))){
     site.start=time;away.add(site);
    }
    const age=time-site.start;
    if(site.start!==-Infinity&&age>7)continue;
    for(let k=0;k<group.length;k++){
     const t=site.start===-Infinity?0:Math.max(0,age-.07*k),phase=seed+k*4+time*29,flight=smooth(0,.16,t);
     const spot=group[k],along=6*t*flight,side=.35*(k-1)*t;
     const rise=.10+4*t-.27*t*t+.043*Math.sin(phase)*flight;
     const size=daylight*(1-smooth(5,6.8,t))*(1-smooth(63,84,d));
     bird(spot.x+along*f-side*g,spot.y+rise,spot.z+along*g+side*f,f,g,size,phase,flight,1,0);
    }
   }
   // Loose circles over the roofs. Each flock banks into its own turn, then
   // coasts for a few wingbeats. The paths continue outside the view.
   const cell=145,I=Math.floor(car.x/cell),J=Math.floor(car.z/cell);
   for(let i=I-2;i<=I+2;i++)for(let j=J-2;j<=J+2;j++){
    const seed=Math.sin(13*i+37*j)*7,r=41+seed,a=seed+time*8/r;
    const x=(i+.5)*cell+r*Math.sin(a),z=(j+.5)*cell-r*Math.cos(a);
    const scale=daylight*(1-smooth(reach*.74,reach,Math.hypot(car.x-x,car.z-z)));
    if(scale<.02)continue;
    const y=H(x,z)+26+2.6*Math.sin(a*2)+seed*.48;
    for(let k=0;k<3+Math.floor(seed*.24);k++){
     const phase=time*(26+k*.32)+seed+k*2.7;
     const angle=a-.086*k,offset=r+2.7*Math.sin(k*4+seed);
     bird((i+.5)*cell+offset*Math.sin(angle),y+Math.sin(k*4+a*3)+.043*Math.sin(phase),
      (j+.5)*cell-offset*Math.cos(angle),Math.cos(angle),Math.sin(angle),scale,phase,1,smooth(-.3,.5,Math.sin(a*8+k*.7)),.18);
    }
   }
  }
  mesh.visible=count>0;
  geometry.setDrawRange(0,count*indices.length/limit);
  if(count)positions.needsUpdate=true;
 };
}
