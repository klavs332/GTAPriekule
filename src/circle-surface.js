// Extra resolution where five roads, the stone apron and the pedestrian
// islands meet. Red holds the dry road value, green the amount of paving,
// blue the road paint. Alpha feathers into the normal terrain at the exits.
import {CanvasTexture,Color,DataTexture,RedFormat,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter} from 'three';
import {light} from './device.js';
import {island} from './roundabout.js';
import {roadHeight} from './height.js';

const span=64,shadeSpan=128;
const {x:cx,z:cz,apron}=island;
export const arms=[
  [-285,76.26,.553,3.8],[-299.2,88.43,Math.PI/2,3.65],
  [-313.4,67.39,-3.09,3.4],[-290.94,59.57,-1.61,4.35]
];
// Surveyed railing along the inside edge of the footway. Offset the kerb
// towards the road, leaving room for the signpost and lamp foundations.
const bend=[[-289.16,53.35],[-288.91,55.58],[-287.21,60.57],[-285.5,64.45],
  [-282.36,69.96],[-280.17,73],[-276.42,75.92],[-272.65,78.1],[-267.86,80.8]];
const verge=bend.map(([x,z])=>[x-.97,z+.97]);
const grassEdge=[[-295.35,97.3],[-295.14,95.3],[-294.54,93.72],[-293.64,92.45],[-292,91.13],
  [-289.6,89.83],[-286.8,88.6],[-284.7,87.85],[-282.2,87.35],[-279,87.19],[-276.6,87.23],[-274.2,87.4]];
const corner=[-295.35,93.1,-293.32,85.05,-286.94,83.67,-277.45,86.03];
// Local metres along and across the road. Use the same centre line for
// the dark contact strip, its inset pavers and the rounded concrete rim.
const median=f=>[3.78+7.13*f,1.93-1.6*f,.66-.548*f];

// Diffuse sky visibility at ground level. Prepaint once in world metres,
// so the broad shade at the feet of trees and walls survives both shadow
// map updates and the shorter draw distance on phones.
export function shelterTexture(town){
  const c=document.createElement('canvas'),res=light?512:1024;
  c.width=c.height=res;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,res,res);
  ctx.scale(res/shadeSpan,res/shadeSpan);
  ctx.translate(shadeSpan/2-cx,shadeSpan/2-cz);
  ctx.lineJoin=ctx.lineCap='round';
  const nearby=(x,z)=>Math.abs(x-cx)<77&&Math.abs(z-cz)<77;
  function shade(x,z,r,alpha){
    const grad=ctx.createRadialGradient(x,z,0,x,z,r);
    grad.addColorStop(0,'rgba(0,0,0,'+alpha+')');
    grad.addColorStop(.55,'rgba(0,0,0,'+alpha*.53+')');
    grad.addColorStop(1,'#0000');
    ctx.fillStyle=grad;ctx.fillRect(x-r,z-r,r*2,r*2);
  }
  function edge(path,width,closed=false){
    ctx.beginPath();
    for(const [x,z] of path)ctx.lineTo(x,z);
    if(closed)ctx.closePath();
    for(const [scale,color] of [[4,'#0000001a'],[2.4,'#00000026'],[1.2,'#00000036'],[.6,'#00000052']]){
      ctx.lineWidth=scale*width;ctx.strokeStyle=color;ctx.stroke();
    }
  }
  for(const [x,z,h] of town.trees)if(nearby(x,z)){
    shade(x,z,h*.51,.58);shade(x,z,1.27,.85);
  }
  for(const [x,z,,r] of town.streetYards.shrubs)if(nearby(x,z))shade(x,z,1.55*r,.77);
  for(const b of town.buildings)if(b.p.some(([x,z])=>nearby(x,z)))edge(b.p,2.4,true);
  for(const fence of town.fences)if(fence.some(([x,z])=>nearby(x,z)))edge(fence,.39);
  for(const curb of [verge,grassEdge])edge(curb,.23);
  return new CanvasTexture(c);
}

// Two scales of mip-filtered stone chips. Red only, 64 KiB before mipmaps.
export function aggregate(){
  const data=new Uint8Array(256*256);
  let seed=3814;
  for(let i=0;i<data.length;i++){
    seed=Math.imul(seed,1664525)+1013904223>>>0;
    data[i]=seed>>>24;
  }
  const map=new DataTexture(data,256,256,RedFormat);
  map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;
  map.wrapS=map.wrapT=RepeatWrapping;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

export function junctionTexture(roads){
  const c=document.createElement('canvas'),res=light?1024:1536;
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
    [[-304,89],[-309,83],[-304,82],[-302,87]]
  ]){
    line(p);ctx.closePath();ctx.fillStyle='#840000';ctx.fill();
  }
  line([...verge,[-269.9,76.97],[-277.32,71.95],[-281.4,67.2],[-284.81,61.55],[-286.77,55.94],[-287.59,50.59]]);
  ctx.closePath();ctx.fillStyle='#7ed400';ctx.fill();
  line(verge);stroke('#350000a1',.48);stroke('#3b1200',.18);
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
  const map=new CanvasTexture(c);
  map.anisotropy=light?2:6;
  return map;
}

// Low, mountable kerbs. Build into the same opaque batch as the island,
// sampling both edges on the actual road triangles, including on the bend.
export function kerbStones({p,c}){
  const ground=roadHeight(),tint=new Color();
  function point(x,z,h){return [x,ground(x,z)+h,z]}
  function quad(a,b,d,e,color,scale=1){
    tint.setHex(color).multiplyScalar(scale);
    for(const v of e?[a,b,d,d,e,a]:[a,b,d]){
      p.push(...v);c.push(tint.r,tint.g,tint.b);
    }
  }
  function kerb(path,height){
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i];
      const dx=u-x,dz=v-z,len=Math.hypot(dx,dz),n=Math.ceil(len/.93);
      const at=(s,t,h)=>point(x+s*dx-dz*t/len,z+s*dz+dx*t/len,h);
      for(let j=0;j<n;j++){
        const a=(j+.004)/n,b=(j+.996)/n,shade=.87+.1*Math.sin(i*37+j*4);
        const h=height+.005*Math.cos(j+3*i);
        quad(at(a,-.08,h),at(b,-.08,h),at(b,.08,h),at(a,.08,h),0xaba7a0,shade);
        for(const s of [-1,1]){
          quad(at(a,s*.08,h),at(b,s*.08,h),at(b,s*.098,h-.02),at(a,s*.098,h-.02),0xbab5af,shade);
          quad(at(a,s*.098,h-.02),at(b,s*.098,h-.02),at(b,s*.098,-.009),at(a,s*.098,-.009),0x706e68,shade);
        }
      }
    }
  }
  const [x,z,yaw]=arms[0],cs=Math.cos(yaw),sn=Math.sin(yaw);
  const xy=(s,t)=>[x+cs*s-sn*t,z+sn*s+cs*t];
  const edge=[];
  for(let i=0;i<30;i++){
    const s=i/30,t=(i+1)/30;
    const sample=(f,side,h)=>{
      const [along,across,width]=median(f);
      return point(...xy(along,across+side*width),h);
    };
    const left=sample(s,-1,.081),right=sample(s,1,.081);
    edge.push([left[0],left[2]]);
    quad(left,right,sample(t,1,.081),sample(t,-1,.081),0x797771);
    for(let j=0;j<4;j++){
      const a=j*.5-.992,b=a+.482;
      quad(sample(s+.0006,a,.093),sample(s+.0006,b,.093),sample(t-.0006,b,.093),sample(t-.0006,a,.093),0x9f9991,.81+.12*Math.sin(i*437+j*7));
    }
  }
  const [a,b,r]=median(0),[u,v,w]=median(1);
  edge.push(xy(u,v-w),xy(u,v+w),xy(a,b+r));
  for(let j=0;j<12;j++){
    const theta=j*Math.PI/12,next=theta+Math.PI/12;
    const outer=angle=>xy(a-r*Math.sin(angle),b+r*Math.cos(angle));
    quad(point(...xy(a,b),.081),point(...outer(theta),.081),point(...outer(next),.081),null,0x85817d);
    edge.push(outer(next));
  }
  kerb(edge,.11);
  kerb(verge,.093);
  kerb(grassEdge,.114);
}

export function onJunction(x,z,width){
  const gap=shadeSpan/2;
  return x<=cx+gap&&x+width>=cx-gap&&z<=cz+gap&&z+width>=cz-gap;
}
export const shelterLight=`
  float cover=texture2D(shelter,q*vec2(1.,-1.)/float(${shadeSpan})+.5).r;
  cover=mix(cover,1.,smoothstep(54.,63.,radius));
  reflectedLight.indirectDiffuse*=mix(vec3(.21,.24,.31),vec3(1.),cover);
  reflectedLight.directDiffuse*=mix(.77,1.,cover);
`;

// Keep the coarse paint texture for distant tiles and grass placement.
// The fine layer is shared across both tiles on either side of the gate.
export const asphaltDetail=`
  vec2 q=world-vec2(${cx.toFixed(2)},${cz.toFixed(2)});
  vec2 coord=q/float(${span})*vec2(1.,-1.)+.5;
  float radius=length(q);
  float close=1.-smoothstep(42.,60.,radius);
  // Sun-browned verges on the exposed slope below the tower.
  vec3 turf=color*vec3(1.0,.90,.86)+vec3(.105,.068,.026)*smoothstep(-.067,.14,patina+mottling);
  color=mix(color,turf,grass*close);
  if(radius<30.){
    vec4 surf=texture2DGradEXT(junction,coord,gx*vec2(1.,-1.)/float(${span}),gy*vec2(1.,-1.)/float(${span}));
    float granules=texture2DGradEXT(asphalt,world*.88,gx*.88,gy*.88).g-.312;
    float fines=texture2DGradEXT(dirt,world*1.08,gx*1.08,gy*1.08).g-.345;
    float chips=texture2DGradEXT(grit,world*.22,gx*.22,gy*.22).r-.5;
    chips+=.52*(texture2DGradEXT(grit,world.yx*.104,gx.yx*.104,gy.yx*.104).r-.5);
    float chalk=surf.b*smoothstep(-.11,.009,grain+fines*.32+granules*.42+chips*.18);
    float coat=surf.r+grain*.2+mottling*.2+patina*.14+granules*.43+fines*.18+chips*.135;
    vec3 pavement=vec3(coat)*vec3(.995,1.,1.003);
    pavement=mix(pavement,vec3(.854,.85,.82)+grain+granules+chips*.09,clamp(chalk*.88,0.,1.));
    if(surf.g>.002){
      vec3 paving=texture2DGradEXT(cobble,world*.41,gx*.41,gy*.41).rgb;
      pavement=mix(pavement,paving*vec3(1.38,1.49,1.61)+granules+mottling*.41,surf.g);
    }
    float fade=(1.-smoothstep(20.,27.,radius))*smoothstep(${apron.toFixed(2)}-.1,${apron.toFixed(2)},radius);
    color=mix(color,pavement,surf.a*fade);
  }
`;
