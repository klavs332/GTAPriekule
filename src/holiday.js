// December street decorations. Local metres, drawn from the two walks and the roundabout photo.
// Needles and cables share one mesh per installation. The bulbs form one
// second batch so moving the decoration also moves its light points.
import * as T from 'three';
import {H} from './height.js';
import {festive} from './season.js';
import {addObstacle} from './impacts.js';
import {addLamp} from './night.js';
import {ultra} from './device.js';
import {islandDecorations} from './island-holiday.js';

const tau=2*Math.PI,gold=0xffc246,red=0xff3514;
const needles=[0x213f30,0x354b30,0x203729,0x335439,0x142f26];
const colours=[0xffad29,0x4272ff,0xfb3b2b,0xffdb79,0x52e787,0xe268dd];
const around=(a,r,y,x=0,z=0)=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r];

function lights(){
  return new T.ShaderMaterial({
    uniforms:{scale:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 tint;
      attribute float diameter;
      varying vec3 vTint;
      uniform float scale;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        float px=diameter*scale*projectionMatrix[1][1]/max(.1,-p.z);
        gl_PointSize=clamp(px,2.4,86.);
        vTint=tint*smoothstep(.35,2.8,px);
      }`,
    fragmentShader:`
      varying vec3 vTint;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float halo=.45*exp(-r*r*5.)*(1.-smoothstep(.72,1.,r));
        float core=1.-smoothstep(.055,.24,r);
        gl_FragColor=vec4(vTint*(halo+core),1.);
      }`
  });
}

function installation(scene,bulbs,x,z,name,radius,height,draw,site){
  let seed=2178;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const positions=[],tints=[],bulbPoints=[],colours=[],sizes=[],color=new T.Color();
  function light(p,c=gold,d=.21){
    bulbPoints.push(...p);
    color.setHex(c,T.SRGBColorSpace).convertLinearToSRGB();
    colours.push(color.r,color.g,color.b);sizes.push(d);
  }
  function triangle(a,b,c,tint){
    positions.push(...a,...b,...c);color.setHex(tint);
    for(let i=0;i<3;i++)tints.push(color.r,color.g,color.b);
  }
  // Tapered stems, candle cages and the fine metal framework.
  function rod(a,b,r,tint,end=r,sides=5){
    const axis=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a)).normalize();
    const u=new T.Vector3(Math.abs(axis.x)<.85?1:0,1,0).cross(axis).normalize();
    const v=new T.Vector3().crossVectors(axis,u);
    const at=(p,h,i)=>new T.Vector3(...p).addScaledVector(u,h*Math.cos(tau*i/sides))
      .addScaledVector(v,h*Math.sin(tau*i/sides)).toArray();
    for(let i=0;i<sides;i++){
      const A=at(a,r,i),B=at(a,r,i+1),C=at(b,end,i+1),D=at(b,end,i);
      triangle(A,B,C,tint);triangle(A,C,D,tint);
    }
  }
  // A drooping spray with overlapping pointed side shoots, seen from any heading.
  function spray(x,y,z,a,r,fall,w){
    const u=Math.cos(a),v=Math.sin(a);
    const pt=(t,s,h)=>[x+u*r*t-v*w*s,y-fall*t-.07*Math.sin(Math.PI*t)+w*h,z+v*r*t+u*w*s];
    const c=needles[Math.floor(rand()*needles.length)];
    triangle(pt(0,-.55,0),pt(0,.55,0),pt(1,0,-.16),c);
    triangle(pt(.02,0,-.64),pt(.05,0,.53),pt(1,0,0),c);
    for(let i=0;i<8;i++){
      const t=i*.105,side=i%2?1:-1;
      const tip=pt(t+.31,side*(.8+rand()*.52)*(1.-t*.62),rand()-.88);
      triangle(pt(t,0,.24),pt(t+.25,0,-.36),tip,needles[Math.floor(rand()*needles.length)]);
    }
  }
  // Keep the smooth normals of the snow and baubles in the same batch as the metalwork.
  const smooth=[],spheres=new Map();
  function ball([x,y,z],r,tint){
    const n=r>.3?24:r>.1?12:8;
    if(!spheres.has(n))spheres.set(n,new T.SphereGeometry(1,n,n/2).toNonIndexed().attributes.position.array);
    const unit=spheres.get(n);
    smooth.push([positions.length,unit]);color.setHex(tint);
    for(let i=0;i<unit.length;i+=3){
      positions.push(x+r*unit[i],y+r*unit[i+1],z+r*unit[i+2]);
      tints.push(color.r,color.g,color.b);
    }
  }
  draw({rod,spray,light,rand,ball});
  const group=new T.Group(),geo=new T.BufferGeometry(),dots=new T.BufferGeometry();
  const attr=(a,n=3)=>new T.Float32BufferAttribute(a,n);
  geo.setAttribute('position',attr(positions));geo.setAttribute('color',attr(tints));
  geo.computeVertexNormals();
  for(const [offset,unit] of smooth)geo.attributes.normal.array.set(unit,offset);
  const body=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  body.castShadow=body.receiveShadow=true;group.add(body);
  dots.setAttribute('position',attr(bulbPoints));dots.setAttribute('tint',attr(colours));
  dots.setAttribute('diameter',attr(sizes,1));
  const points=new T.Points(dots,bulbs),vp=new T.Vector4();
  points.onBeforeRender=renderer=>{bulbs.uniforms.scale.value=renderer.getCurrentViewport(vp).w*.5};
  group.add(points);group.name=name;
  if(site?.yaw){geo.rotateY(site.yaw);dots.rotateY(site.yaw)}
  const y=site?site.ground(x,z):H(x,z);
  group.position.set(x,y,z);scene.add(group);
  const axis=new T.Vector3();
  // A jumping car's height is measured from the road, including the mound.
  const stands=addObstacle({kind:'hedge',x,z,radius,height:height+(y-H(x,z)),pose(angle,dx,dz,shift,lift){
    if(site&&angle)return site.fall(group,x+dx*shift,z+dz*shift,angle,dx,dz,lift);
    group.quaternion.setFromAxisAngle(axis.set(dz,0,-dx),angle);
    group.position.set(x+dx*shift,y+lift,z+dz*shift);
  }});
  // After dark all its bulbs together throw a warm light on the walls and the ground around.
  if(ultra)addLamp(x,y+height*.6,z,stands);
  return group;
}

function wreath({rod,spray,light,rand}){
  for(let i=0;i<330;i++){
    const a=i*2.4,[x,y,z]=around(a,.84+rand()*.44,.39+rand()*.23);
    spray(x,y,z,a+.98*rand(),.32+rand()*.36,.18+rand()*.32,.23);
    if(i%2===0)light(around(a,1.39+.08*Math.sin(5*a),.57+.07*Math.sin(9*a)),gold,.114);
    if(i%12===0){
      rod([x,.51,z],[x,.68,z],.085,i%24?0xc12d22:0xd9a038,.034,8);
      light([x,.67,z],i%24?red:gold,.088);
    }
  }
  for(let i=0;i<4;i++){
    const [x,,z]=around(.34+i*tau/4,1.08,0),h=1.73+.085*i;
    rod([x,.21,z],[x,h,z],.17,0xe89c27,.17,12);
    for(let j=0;j<196;j++){
      const a=j*.49;
      light(around(a,.187,.56+(h-.56)*j/196,x,z),j%3?gold:0xffe5a1,.147);
    }
    rod([x,h-.02,z],[x+.062,h+.32,z],.124,0xe93b13,.003,8);
    for(let j=0;j<54;j++){
      const t=j/54;
      light(around(1.6*j,.134*(1-t*t),h+.31*t,x+.062*t,z),red,.122);
    }
  }
}

function spruce({rod,spray,light,rand}){
  rod([0,-.11,0],[0,4.22,0],.093,0x473e2b,.012);
  for(let i=0;i<390;i++){
    const t=i/390,a=2.4*i,r=(1.04-.985*t)*(.81+.22*rand()),y=.61+t*3.65;
    spray(0,y,0,a,r,.43*r,.14+.105*r);
    const [x,h,z]=around(a,r*.44,y-.14*r);
    spray(x,h,z,a+.68,r*.61,.32*r,.144);
    spray(x,h,z,a-.58,r*.59,.37*r,.139);
  }
  for(let i=0;i<422;i++){
    const t=i/422,a=57*t;
    light(around(a,1.035-.98*t+.042*rand(),.52+3.69*t+.078*Math.sin(3*a)+rand()*.05),colours[i%6],.154);
  }
  for(let k=0;k<10;k++){
    const pt=n=>[Math.sin(n*tau/10)*(n%2?.081:.18),4.39+Math.cos(n*tau/10)*(n%2?.081:.18),0];
    rod(pt(k),pt(k+1),.012,0xe5b957);light(pt(k),0xffdb87,.169);
  }
  // Low arched garlands on the fence beside the outside stair.
  for(let i=-2;i<=2;i++){
    const x=i*1.35,z=1.09+.29*x;
    rod([x,-.06,z],[x,1.12,z],.032,0x473f3e);
    rod([x,1.1,z],[x,1.26,z],.095,0xf5c1bf,.06);
    if(i===2)break;
    for(let j=0;j<21;j++){
      const t=j/21,u=x+1.35*t,y=1-.33*Math.sin(t*Math.PI),v=1.09+.29*u;
      spray(u,y,v,1.15,.151,.133,.079);
      if(j%2===0)light([u,y,v+.087],gold,.11);
      if(j%3===0)rod([u,-.02,v],[u,y,v],.013,0x323336);
    }
  }
}

// Wire-frame deer on the island between Liepājas and Aizputes streets.
function reindeer(scale,headDown){
  return ({rod,light})=>{
    const point=([x,y,z])=>[scale*(.78*x+.63*z),y*scale,scale*(.78*z-.63*x)];
    function path(...nodes){
      for(let i=1;i<nodes.length;i++){
        const a=point(nodes[i-1]),b=point(nodes[i]);
        rod(a,b,.012,0xddb878);
        const n=Math.ceil(Math.hypot(...a.map((v,k)=>v-b[k]))/.043);
        for(let j=0;j<n;j++)light(a.map((v,k)=>v+(b[k]-v)*j/n),0xffdd85,.156);
      }
    }
    for(let i=0;i<9;i++){
      const a=i*tau/9,c=Math.cos(a),s=Math.sin(a);
      path([-.68,1.03,0],[-.44,1.01+.235*c,.19*s],[.25,1.02+.24*c,.19*s],[.47,1.11+.15*c,.13*s]);
      if(headDown)path([.36,1.04+.14*c,.12*s],[.71,.56+.093*c,.094*s],[.76,.21+.101*c,.081*s],[.98,.12,.02*s]);
      else path([.33,1.09+.13*c,.135*s],[.54+.088*c,1.48,.088*s],[.61,1.61+.106*c,.1*s],[.88,1.54+.053*c,.04*s]);
    }
    path([-.52,1.14,0],[-.75,1.31,0]);
    for(const s of [-1,1]){
      const z=s*.111;
      path([-.44,1,z],[-.34,.71,z],[-.55,.47,z],[-.54+s*.08,.03,z],[-.47+s*.08,.03,z]);
      path([.32,1,z],[.34,.55,z],[.36+s*.121,.03,z],[.43+s*.121,.03,z]);
      if(headDown)continue;
      path([.59,1.62,0],[.433,1.78,z],[.535,1.635,.5*z]);
      path([.63,1.66,0],[.53,1.91,z],[.28,2.1,2*z],[.22,2.26,2.2*z]);
      path([.53,1.91,z],[.58,2.13,1.6*z]);path([.36,2.044,1.74*z],[.37,2.23,1.9*z]);
    }
  };
}

export function decorations(scene){
  if(!festive)return ()=>{};
  const mat=lights();
  const items=[
    installation(scene,mat,-174.73,-837.82,'Adventes vainags',1.62,2.3,wreath),
    installation(scene,mat,64.9,-633.78,'Egle pie kāpnēm',.84,4.55,spruce),
    installation(scene,mat,-197.2,-874.5,'Briedis',.53,2.27,reindeer(1,false)),
    installation(scene,mat,-194.55,-876.7,'Briedis',.44,1.15,reindeer(.82,true)),
    installation(scene,mat,-193.42,-877.7,'Briedēns',.33,1.45,reindeer(.62,false)),
    ...islandDecorations(installation.bind(null,scene,mat))
  ];
  return (x,z)=>{
    for(const group of items)group.visible=(x-group.position.x)**2+(z-group.position.z)**2<135**2;
  };
}
