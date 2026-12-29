// Extra resolution where five roads, the stone apron and the pedestrian
// islands meet. Red holds the dry road value, green the amount of paving,
// blue the road paint. Alpha feathers into the normal terrain at the exits.
import {BufferGeometry,CanvasTexture,Float32BufferAttribute,Mesh} from 'three';
import {handOver} from './memory.js';
export {aggregate} from './road-relief.js';
import {ultra,light,medium,part} from './device.js';
const {pick}=part('teksturas');
import {island} from './roundabout.js';
import {roadHeight} from './height.js';
import {keep,patch} from './clear.js';
import {betweenLanes,gateAsphalt} from './paving.js';

const span=64;
const {x:cx,z:cz,apron}=island;
export const arms=[
  [-285,76.26,.553,3.8],[-299.2,88.43,Math.PI/2,3.65],
  [-313.4,67.39,-3.09,3.4],[-290.94,59.57,-1.61,4.35]
];
// The kerb follows the surveyed railing of the footway 62 cm towards the road, just clear of the signpost. At one end it
// runs out along the lane of Aizputes iela, at the other it meets the kerb of the footway of Vaiņodes iela.
const join=[[-271.15,80.1],[-270.2,80.46],[-269.2,80.8],[-268.3,81.08],[-267.345,81.38]];
const verge=[[-288.85,55.6],[-288.72,58],[-288.46,60.5],[-286.67,64.51],[-283.45,70.18],[-280.88,73.64],[-276.9,76.71],[-273.17,78.96],...join];
// Asphalt up to the kerb on one side, and no lawn between it and the footway on the other.
patch([[-290.3,60.5],[-288.4,65],[-285.3,70.7],[-282,74.8],[-277.6,78],[-274,80.2],[-270.9,81.6],[-268,82.6],[-265.5,83.3],[-265.6,82.5],...verge.slice(2).reverse()],'#898782',null,0,true);
patch([...verge.slice(-8),[-266.6,79.9],[-272.98,77.02],[-276.56,74.52],[-279.01,71.95]],'#c5bca4',null,0,true);
const grassEdge=[[-295.35,97.3],[-295.14,95.3],[-294.54,93.72],[-293.64,92.45],[-292,91.13],
  [-289.6,89.83],[-286.8,88.6],[-284.7,87.85],[-282.2,87.35],[-279,87.19],[-276.6,87.23],[-274.2,87.4]];
const corner=[-295.35,93.1,-293.32,85.05,-286.94,83.67,-277.45,86.03];
// Local metres along and across the road. Use the same centre line for
// the dark contact strip, its inset pavers and the rounded concrete rim.
const median=f=>[3.78+7.13*f,1.93-1.6*f,.66-.548*f];

patch(betweenLanes,'#898782',null,0,true); // over the shoulders of the two lanes
// The long traffic island between the lanes of Aizputes iela: the middle of its kerb, closed on a straight stretch so that no joint shows.
export const longIsland=[[-293.8,54.8],[-293.7,57.6],[-293.78,58.1],[-294.12,58.48],[-294.6,58.59],[-295,58.49],[-296,58.28],[-297.3,58.11],
  [-297.86,57.97],[-298.27,57.6],[-298.41,57],[-295.96,46.34],[-294.27,39.4],[-291.96,31.4],[-291.78,31.2],[-291.62,31.4],[-292.71,39.4],[-294.1,47.37],[-293.9,52],[-293.8,54.8]];
// Level with the road where the pedestrian crossing goes over it.
const stepFree=z=>{const t=(Math.abs(z-41)-1.75)/1.5;return t<0?0:t>1?1:t};

// Zviedru vārtu iela, on the side of the gate: the footway reaches the asphalt and turns into the way to the car park.
// Behind it, on the other side of that way, a strip of footway between the street and the bays.
export const gateFootway=[[-338,72.45],[-334.5,71.02],[-333.21,70.86],[-331.35,70.56],[-330.75,72],[-333.17,73.06],[-335.63,74.12],[-337.18,74.94],[-338.85,75.99],
  [-339.75,76.5],[-340.3,76.65],[-340.75,76.3],[-341.75,74.45],[-341.7,74.05],[-341.2,73.7],[-338,72.45]];
export const lotFootway=[[-350.4,78.27],[-348.85,77.37],[-347.3,76.3],[-346.4,75.86],[-345.95,75.75],[-345.62,76],[-344.72,77.85],[-344.95,78.2],
  [-354.09,82.3],[-354.6,81.9],[-354.75,81.1],[-354.4,80.6],[-353.57,80.12],[-351.99,79.2],[-350.4,78.27]];
for(const p of gateAsphalt){patch(p,'#898782',null,0,true);keep(p)} // and no weeds come up there

export const gateEdges=[verge,grassEdge,longIsland,gateFootway,lotFootway];

export function junctionTexture(roads){
  const c=document.createElement('canvas'),res=pick(1024,1280,1536);
  c.width=c.height=res;
  const ctx=c.getContext('2d');
  ctx.scale(res/span,res/span);
  ctx.translate(span/2-cx,span/2-cz);
  let seed=174;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const circle=r=>{ctx.beginPath();ctx.arc(cx,cz,r,0,Math.PI*2)};
  function line(points){
    ctx.beginPath();
    for(const [x,z] of points)ctx.lineTo(x,z);
  }
  function stroke(col,w){
    ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();
  }
  const roadsNear=roads.filter(r=>!r.circle&&!r.dirt&&r.w>4&&
    r.box[0]<cx+32&&r.box[2]>cx-32&&r.box[1]<cz+32&&r.box[3]>cz-32);
  ctx.lineJoin=ctx.lineCap='round';
  // Lay down all shoulders before laying any asphalt. The inside of a
  // junction then has no painted-over kerbs between adjoining sections.
  for(const [w,col] of [[.42,'#71f400'],[.18,'#3b0b00'],[0,'#840000']]){
    for(const r of roadsNear){line(r.p);stroke(col,r.w+w)}
    circle(11.04);stroke(col,7.36+w);
  }
  // Bell mouths at the four intersections. Keep the two northern lanes
  // separate on either side of the strip leading to the park.
  const [a,b,u,v,d,e,X,Z]=corner;
  ctx.beginPath();ctx.moveTo(a,b);ctx.bezierCurveTo(u,v,d,e,X,Z);
  ctx.lineTo(-274.2,87.4);ctx.lineTo(-273.11,83.47);
  ctx.lineTo(-287.66,74.49);ctx.lineTo(-298,85);
  ctx.closePath();ctx.fillStyle='#840000';ctx.fill();
  for(const p of [
    [...verge,[-271.1,84.32],[-287.66,74.49],[-290.75,65.59]],
    [[-311,75],[-310,69],[-317,70.5],[-314,72]],
    [[-312,64.3],[-308.6,61],[-304,58.4],[-304,65]],
    [[-304,89],[-309,83],[-304,82],[-302,87]],
    betweenLanes // no old shoulders round the corners of the long island
  ]){
    line(p);ctx.closePath();ctx.fillStyle='#840000';ctx.fill();
  }
  line([...verge,[-269.9,76.97],[-277.32,71.95],[-281.4,67.2],[-284.81,61.55],[-286.77,55.94],[-287.59,50.59]]);
  ctx.closePath();ctx.fillStyle='#7ed400';ctx.fill();
  line(verge);stroke('#48000078',.48);stroke('#421200',.18);
  ctx.globalCompositeOperation='source-atop';
  // Rubber darkens a broad, wandering band. The two wheel paths diverge
  // towards the approach and leave bare ground between them.
  for(const [x,z,yaw,w] of arms){
    ctx.save();ctx.translate(x,z);ctx.rotate(yaw);
    for(const s of [-1,1])for(const offset of [-.79,.79]){
      const y=s*w*.49+offset;
      ctx.beginPath();ctx.moveTo(20,y);
      ctx.bezierCurveTo(8,y,1,y+.14,-1,y+s*1.1);
      ctx.quadraticCurveTo(-3.2,y+s*3.1,-3.6,y+s*6.4);
      for(const width of [1.32,.82,.39])stroke('#24160009',width);
    }
    ctx.restore();
  }
  for(let i=0;i<19;i++){
    const r=9.18+(i%3)*1.69+random()*.83;
    const a=6.28*random(),length=1.2+random()*3.15;
    ctx.beginPath();
    for(let j=0;j<=65;j++){
      const t=a+length*j/65,d=r+.37*Math.sin(t*2+i)+.1*Math.sin(t*4);
      ctx.lineTo(cx+Math.cos(t)*d,cz+Math.sin(t)*d);
    }
    stroke('#1f000006',.52+random()*.83);
    stroke('#24000006',.2+random()*.42);
  }
  // Occasional fine tar seams and aggregate at the outside of turns.
  for(let i=0;i<26;i++){
    const angle=random()*6.28,r=9.5+random()*5;
    let a=angle;
    const points=[];
    for(let j=0;j<20;j++){
      const d=r+.07*random()+Math.sin(j*.37)*.09;
      points.push([cx+d*Math.cos(a),cz+d*Math.sin(a)]);a+=.005+random()*.009;
    }
    line(points);
    stroke('#3a000035',.064);
    stroke('#1600004c',.026);
  }
  circle(apron+.055);stroke('#28000042',.24);stroke('#300000c2',.055);
  // Drainage strip and cobbles along the rounded corner on the left.
  ctx.globalCompositeOperation='source-over';
  line(grassEdge);ctx.lineTo(X,Z);ctx.bezierCurveTo(d,e,u,v,a,b);
  ctx.closePath();ctx.fillStyle='#85ff00';ctx.fill();
  ctx.beginPath();ctx.moveTo(a,b);ctx.bezierCurveTo(u,v,d,e,X,Z);
  stroke('#33140035',.54);stroke('#492300',.16);stroke('#9b2500',.09);
  const chalk='#a500da';
  ctx.lineJoin='round';ctx.lineCap='butt';
  for(const [index,[x,z,yaw,w]] of arms.entries()){
    ctx.save();ctx.translate(x,z);ctx.rotate(yaw);
    ctx.fillStyle=chalk;
    for(let j=0;j<4;j++)ctx.fillRect(-.032,-w+(j+.1)*w/4,index?.28:.18,w/6);
    if(index===0){
      for(let j=0;j<6;j++)ctx.fillRect(.01,.29+j*1.03,.115,.54);
      line([[12.9,-.08],[2.12,.62],[2.12,3.54],[12.9,-.08]]);
      stroke(chalk,.128);
      ctx.lineCap='round';
      for(let j=0;j<13;j++){
        const [s,t,r]=median(j/12);
        ctx.beginPath();ctx.arc(s,t,r+.29,0,Math.PI*2);
        ctx.fillStyle='#13000039';ctx.fill();
      }
      ctx.lineCap='butt';
      ctx.beginPath();ctx.moveTo(1,-3.35);
      ctx.quadraticCurveTo(-3.1,-3.95,-7.95,-7.63);
      ctx.setLineDash([.82,.66]);stroke(chalk,.125);
      ctx.setLineDash([]);
    }else if(index!==3)ctx.fillRect(.94,-.069,13,.138);
    ctx.restore();
  }
  ctx.globalCompositeOperation='source-atop';
  for(let i=0;i<3700;i++){
    const a=random()*6.28,r=(i%2?13.9:8.28)+random()**3*(i%2?-1:1);
    ctx.fillStyle=i%3?'#3c000077':'#f000005e';
    if(i<2200)ctx.fillRect(cx+Math.sin(a)*r,cz+Math.cos(a)*r,random()*.086,.02+random()*.047);
    else {
      const [x,z,yaw]=arms[0],s=random()*10,n=1.73+(random()-.5)*5;
      ctx.fillRect(x+Math.cos(yaw)*s-Math.sin(yaw)*n,z+Math.sin(yaw)*s+Math.cos(yaw)*n,.017+random()*.054,.012+random()*.058);
    }
  }
  const map=handOver(new CanvasTexture(c));
  map.anisotropy=pick(2,4,6);
  return map;
}

// Low, mountable kerbs of the same concrete as along the streets, and the paving of the median between
// them. They lie on the actual road triangles, including on the bend. `material` is that of the footways.
export function gateKerbs(scene,material){
  const ground=roadHeight(),xyz=[],uv=[],rgb=[],index=[];
  // A strip over the rows of points. Neighbouring rows share their vertices, so the bend is smooth.
  function strip(rows){
    for(const [n,row] of rows.entries())for(const [i,[x,z,h,u,v,t]] of row.entries()){
      const k=xyz.length/3,back=k-row.length;
      if(n&&i)index.push(back-1,k,k-1,back-1,back,k);
      xyz.push(x,ground(x,z)+h,z);uv.push(u,v);rgb.push(t,t,t);
    }
  }
  function kerb(path,height,low=()=>0){
    // Stones of one metre, and a point on every corner of the line.
    const at=[0];
    for(let i=1;i<path.length;i++)at.push(at[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
    const stops=[...new Set([...at,...Array.from({length:Math.floor(at.at(-1))},(_,i)=>i+1)])].sort((a,b)=>a-b);
    const line=stops.map(d=>{
      let i=1;while(i<path.length-1&&at[i]<=d)i++;
      const dir=k=>{const [a,b]=path[k-1],[u,v]=path[k],l=Math.hypot(u-a,v-b);return [(u-a)/l,(v-b)/l]};
      let [dx,dz]=dir(i);
      const [a,b]=path[i-1],x=a+dx*(d-at[i-1]),z=b+dz*(d-at[i-1]);
      if(d===at[i-1]&&i>1){const [ex,ez]=dir(i-1),l=Math.hypot(dx+ex,dz+ez);dx=(dx+ex)/l;dz=(dz+ez)/l}
      return {d,x,z,dx,dz};
    });
    for(let i=1;i<line.length;i++){
      const n=Math.floor((line[i-1].d+line[i].d)/2),tone=.93+.07*Math.sin(n*37)+.05*Math.sin(n*5.3),h=height+.004*Math.cos(n*2.7);
      const row=({d,x,z,dx,dz},list)=>list.map(([s,y,v,t])=>[x-dz*s,z+dx*s,y>0?y-low(x,z):y,d/4,v,t*tone]);
      for(const list of [[[-.10,-.01,.99,.62],[-.10,h-.02,.91,.86]],[[-.10,h-.02,.91,1.02],[-.082,h,.895,1.05]],
        [[-.082,h,.895,1],[.082,h,.82,1]],[[.082,h,.895,1.05],[.10,h-.02,.91,1.02]],[[.10,h-.02,.91,.86],[.10,-.01,.99,.62]]])
        strip([row(line[i-1],list),row(line[i],list)]);
    }
  }
  const [x,z,yaw]=arms[0],cs=Math.cos(yaw),sn=Math.sin(yaw);
  const xy=(s,t)=>[x+cs*s-sn*t,z+sn*s+cs*t],edge=[],blocks=[];
  // Rows of blocks across the median, down in the picture of the footways.
  const row=(f,side)=>{const [along,across,width]=median(f),q=xy(along,across+side*width);return [...q,.085,along/4,.40-(side*width+1)*.169,.94]};
  for(let i=0;i<=30;i++){edge.push(xy(median(i/30)[0],median(i/30)[1]-median(i/30)[2]));blocks.push([-1,0,1].map(side=>row(i/30,side)))}
  strip(blocks);
  const [a,b,r]=median(0),[u,v,w]=median(1),centre=xy(a,b);
  edge.push(xy(u,v+w),xy(a,b+r));
  const round=[];
  for(let j=0;j<=12;j++){
    const t=j*Math.PI/12,s=a-r*Math.sin(t),n=b+r*Math.cos(t),q=xy(s,n);
    if(j)edge.push(q);
    round.push([[...centre,.085,a/4,.40-.169,.94],[...q,.085,s/4,.40-(n-b+1)*.169,.94]]);
  }
  strip(round);
  // A raised piece of footway inside a closed kerb: rows across it, on both sides of a middle line. `yaw` is the way it runs,
  // `level` tells how high it stands from 0 to 1, and `course` picks the pattern of the footways along that street.
  function raised(outline,yaw,level,course){
    const c=Math.cos(yaw),n=Math.sin(yaw),turned=outline.map(([x,z])=>[x*c+z*n,z*c-x*n]);
    const across=s=>{
      const at=[];
      for(let i=1;i<turned.length;i++){
        const [a,b]=turned[i-1],[u,v]=turned[i];
        if(a!==u&&s>=Math.min(a,u)&&s<=Math.max(a,u))at.push(b+(v-b)*(s-a)/(u-a));
      }
      return [Math.min(...at),Math.max(...at)];
    };
    const ends=turned.map(p=>p[0]),end=Math.max(...ends),stops=new Set(ends);
    for(let s=Math.ceil(Math.min(...ends)*2)/2;s<end;s+=.5)stops.add(s);
    strip([...stops].sort((a,b)=>a-b).map(s=>{
      const [l,r]=across(s),tone=.94+.05*Math.sin(s*.63)+.03*Math.cos(s*1.7);
      return [0,.5,1].map(t=>{const w=l+(r-l)*t,x=s*c-w*n,z=s*n+w*c;return [x,z,.03+.055*level(x,z),s/4,course+(r-l)*Math.abs(t-.5)*.155,tone]});
    }));
    kerb(outline,.11,(x,z)=>.06*(1-level(x,z)));
  }
  raised(longIsland,Math.PI/2,(x,z)=>stepFree(z),.41);
  raised(gateFootway,-.374,x=>Math.min(1,Math.max(0,(-331.2-x)/1.8)),.005);
  raised(lotFootway,-.42,()=>1,.005);
  kerb(edge,.11);
  // The raised footway of Vaiņodes iela goes on beside the kerb and comes down just before the railing.
  strip(Array.from({length:7},(_,i)=>{
    const f=i/6,h=f<.4?.108:.108-.096*(f-.4)/.6,back=[-266.38-2.61*f,79.46-1.28*f],w=f*(join.length-2),k=Math.min(join.length-3,Math.floor(w)),t=w-k;
    const from=join.at(-1-k),to=join.at(-2-k),front=[from[0]+(to[0]-from[0])*t,from[1]+(to[1]-from[1])*t],wide=Math.hypot(front[0]-back[0],front[1]-back[1]);
    return [0,.5,1].map(q=>[front[0]+(back[0]-front[0])*q,front[1]+(back[1]-front[1])*q,h,f*.76,.404-wide*q*.145,.96]);
  }));
  kerb(verge,.11,x=>.017*Math.min(1,Math.max(0,(-269-x)/2)));
  kerb(grassEdge,.114);
  const geometry=new BufferGeometry();
  for(const [name,list,size] of [['position',xyz,3],['uv',uv,2],['color',rgb,3]])geometry.setAttribute(name,new Float32BufferAttribute(list,size));
  // The rounded end is walked the other way round. Everything flat faces the sky.
  for(let i=0;i<index.length;i+=3){
    const [p,q,o]=[index[i],index[i+1],index[i+2]].map(k=>xyz.slice(k*3,k*3+3)),up=(q[2]-p[2])*(o[0]-p[0])-(q[0]-p[0])*(o[2]-p[2]);
    if(up<-1e-7)[index[i+1],index[i+2]]=[index[i+2],index[i+1]];
  }
  geometry.setIndex(index);geometry.computeVertexNormals();
  const mesh=new Mesh(geometry,material);
  mesh.name='Priekule · apmales pie apļa';mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
  scene.add(mesh);
  return mesh;
}

export function onJunction(x,z,width){
  const gap=60;
  return x<=cx+gap&&x+width>=cx-gap&&z<=cz+gap&&z+width>=cz-gap;
}

const lean=light||medium;
// Keep the coarse paint texture for distant tiles and grass placement.
// The fine layer is shared across both tiles on either side of the gate.
export const asphaltDetail=`
  vec2 q=world-vec2(${cx.toFixed(2)},${cz.toFixed(2)});
  vec2 coord=q/float(${span})*vec2(1.,-1.)+.5;
  float radius=length(q);
  float close=1.-smoothstep(42.,60.,radius);
  // The exposed slope below the tower dries out first: a paler, strawy green in patches.
  vec3 turf=mix(color,vec3(dot(color,vec3(.34,.5,.16)))*vec3(1.10,1.05,.76),.40*smoothstep(-.10,.16,patina+mottling));
  color=mix(color,turf,grass*close);
  // The finer outline replaces the old road edge for wear and sheen too. Most of what lies round the island is lawn or fades
  // into the ordinary ground: there nothing of this layer shows, so none of its pictures is read. Below the ordinary
  // graphics one look at the drawing is enough, as in onceOver() of ground.js, and the grain is the one already read.
  float laid=(1.-smoothstep(20.,27.,radius))*smoothstep(${apron.toFixed(2)}-.1,${apron.toFixed(2)},radius);
  vec4 surf=vec4(0.);
  if(laid>0.){
    surf=${lean?`textureLod(junction,coord,coarser+.5+log2(float(textureSize(junction,0).x)/float(${span})))`
      :`texture2DGradEXT(junction,coord,gx*vec2(1.,-1.)/float(${span}),gy*vec2(1.,-1.)/float(${span}))`};
    laid*=surf.a;
  }
  if(laid>0.){
    ${lean?'float fines=granules;':`float fines=0.;
    if(chipped>0.)fines=(texture2DGradEXT(dirt,world*1.08,gx*1.08,gy*1.08).g-.345)*chipped;`}
    float chalk=surf.b*smoothstep(-.11,.009,grain+fines*.32+granules*.42+chips*.18);
    float coat=surf.r+grain*.2+mottling*.2+patina*.14+granules*.43+fines*.18+chips*.135;
    vec3 pavement=vec3(coat)*vec3(${ultra?'.985,.98,.968':'.995,1.,1.003'});
    pavement=mix(pavement,vec3(.854,.85,.82)+grain+granules+chips*.09,clamp(chalk*.88,0.,1.));
    ${ultra?`// The same worn stones as on every other street, darker where everybody drives round.
    pavement*=(1.+chips*.75*(1.-chalk*.6))*(1.03-.18*(1.-smoothstep(.02,.42,texture2DGradEXT(grit,world*.5263,gx*.5263,gy*.5263).a)))*.95;
    `:''}
    if(surf.g>.002){
      ${ultra?`vec2 set;
      pavement=mix(pavement,pavers(world,gx,gy,0.,chips,mottling,set),surf.g);
      slope=mix(slope,set,surf.g*surf.a);`
      :`vec3 paving=pavingSample(world,gx,gy).rgb;
      pavement=mix(pavement,paving*vec3(1.38,1.49,1.61)+granules+mottling*.41,surf.g);`}
    }
    color=mix(color,pavement,laid);
    road=mix(road,(1.-surf.g)*(1.-surf.b),laid);
    stone=mix(stone,surf.g,laid);
    paint=mix(paint,vec3(surf.r),laid);
    trodden=mix(trodden,clamp((.5-surf.r)*7.,0.,1.),laid);
  }
`;
