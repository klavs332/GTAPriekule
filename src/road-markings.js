import * as T from 'three';
import {town,closest} from './town.js';
import {roadHeight} from './height.js';
import {roadQuad,roadMeshes} from './road-quad.js';
import {island} from './roundabout.js';
import {pick} from './device.js';
import {gateBays} from './stops-gates.js';

// Centre, angle across the road, width and any paved approaches on
// either side. The two one-way approaches on Aizputes iela have
// separate crossings, with grass between.
export const crossings=[
  [-298.9,104,0,7],[-265,86.5,.4+Math.PI/2,7],[-319,67.1,Math.PI/2+.05,6.6],
  [-298,41,.16,4.3],[-290,41,.1,4.3],[-174,-856.65,1.65,5.6,4.1,3.1],
  [-184.55,-845.04,.04,7.4]
];
export function roadStripes(){
  const stripes=[];
  for(const [x,z,angle,w] of crossings){
    const dx=Math.cos(angle),dz=Math.sin(angle),n=Math.floor(w/.92);
    for(let i=0;i<n;i++){
      const d=(i-(n-1)/2)*.92;
      stripes.push({x:x+d*dx,z:z+d*dz,dx:-dz,dz:dx,length:3.4,width:.48});
    }
  }
  // The straight part of each lay-by is separated from through traffic
  // by short white dashes. Project the kerb ends onto the road edge.
  for(const [,a,b] of gateBays){
    const [left,right]=[a,b].map(([x,z])=>{
      const q=closest(x,z,false,r=>r.name==='Uzvaras iela'||r.name==='Zviedru vārtu iela');
      const t=(q.s.r.w/2-.23)/q.d;
      return [q.x+t*(x-q.x),q.z+t*(z-q.z)];
    });
    const len=Math.hypot(right[0]-left[0],right[1]-left[1]);
    const dx=(right[0]-left[0])/len,dz=(right[1]-left[1])/len;
    for(let d=-1.24;d<len+1.6;d+=2.05){
      stripes.push({x:left[0]+dx*d,z:left[1]+dz*d,dx,dz,length:1,width:.16});
    }
  }
  // Keep the 2.8 m dash / 5.5 m space cadence through vertices of each
  // polyline. Suppress paint on junctions and the hand-drawn roundabout.
  for(const r of town.roads){
    if(r.circle||r.one||r.dirt||!(r.w>=6||r.name==='Galvenā iela'))continue;
    let d=1.4;
    for(let i=1;i<r.p.length;i++){
      const [a,b]=r.p[i-1],[u,v]=r.p[i],len=Math.hypot(u-a,v-b);
      if(!len)continue;
      const dx=(u-a)/len,dz=(v-b)/len;
      for(;d<len;d+=8.3){
        const x=a+d*dx,z=b+d*dz;
        // The faded centre dashes end before the ponds. Galvenā by
        // the shops and the fire station has no painted division.
        if(r.name==='Aizputes iela'&&z>=-858&&z< -475||
           r.name==='Galvenā iela'&&x<=62)continue;
        if((x-island.x)**2+(z-island.z)**2<25**2||
           crossings.some(([a,b])=>(x-a)**2+(z-b)**2<4.2**2))continue;
        const q=closest(x,z,false,o=>o!==r&&o.w>=5&&(!r.name||o.name!==r.name));
        if(q.s&&q.d<q.s.r.w/2+1.6)continue;
        stripes.push({x,z,dx,dz,length:2.8,width:.135});
      }
      d-=len;
    }
  }
  return stripes;
}

// Painted stripes are narrower than two texels on a terrain tile. Clip
// them directly to its triangles and let chips of asphalt show through.
export function roadMarkings(scene,{asphalt,grit}){
  const range=pick(145,175,205);
  const material=new T.MeshLambertMaterial({
    color:0xe1dfd4,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  });
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{asphalt,grit});
    s.vertexShader='varying vec4 stripe;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n stripe=vec4(position.xz,uv);');
    s.fragmentShader='varying vec4 stripe;uniform sampler2D asphalt,grit;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=stripe.xy;
      float chip=texture2D(grit,p*.32).r-.5;
      float wear=texture2D(asphalt,p*.24).g-.312;
      float edge=smoothstep(.76,1.,max(abs(stripe.z),abs(stripe.w)));
      float fleck=smoothstep(-.075,.012,wear+.18*chip-.05*edge);
      diffuseColor.rgb*=.93+wear*1.7+chip*.23;
      // Older paint near the two shops and along the park has worn
      // through in broad patches, as well as right at the edges.
      float worn=step(-225.,p.x)*step(p.x,-160.)*step(-865.,p.y)*step(p.y,-280.);
      float opacity=mix(.40+.48*fleck,.11+.64*smoothstep(-.05,.05,wear+.13*chip-.065*edge),worn);
      diffuseColor.a=opacity*(1.-smoothstep(${range-70}.,${range}.,length(cameraPosition.xz-p)));
    `);
  };
  const cells=new Map(),ground=roadHeight();
  for(const {x,z,dx,dz,length,width} of roadStripes()){
    const id=Math.floor(x/192)*512+Math.floor(z/192);
    if(!cells.has(id))cells.set(id,{xyz:[],uv:[],index:[]});
    const pt=(s,t)=>[x+(s*dx*length-t*dz*width)/2,z+(s*dz*length+t*dx*width)/2,s,t];
    roadQuad(ground,cells.get(id),pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1));
  }
  return roadMeshes(scene,cells,material,'Priekule · ceļa marķējums',range+15);
}
