import * as T from 'three';
import {town,closest} from './town.js';
import {roadHeight} from './height.js';
import {roadQuad,roadMeshes} from './road-quad.js';
import {island} from './roundabout.js';
import {pick,ultra} from './device.js';
import {CHIPPINGS} from './road-relief.js';
import {gateBays} from './stops-gates.js';
import {streetStyle} from './neighbourhoods.js';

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
    const wide=w>5;
    for(let i=0;i<n;i++){
      const d=(i-(n-1)/2)*.92;
      // Tyres always cross at the same places and rub those bars away first.
      const track=Math.min(...(wide?[-w/4,w/4]:[0]).flatMap(l=>[l-.76,l+.76]).map(t=>Math.abs(d-t)));
      const wear=.12+.36*Math.exp(-((track/.3)**2))+.12*Math.abs(Math.sin(i*2.3+x));
      stripes.push({x:x+d*dx,z:z+d*dz,dx:-dz,dz:dx,length:3.4,width:.48,wear});
    }
  }
  function solid(a,b,width){
    const length=Math.hypot(b.x-a.x,b.z-a.z);
    stripes.push({x:(a.x+b.x)/2,z:(a.z+b.z)/2,dx:(b.x-a.x)/length,dz:(b.z-a.z)/length,length,width});
  }
  // Both Uzvaras stops share one straight stretch of road. Project the
  // tapers onto the lane edge and leave a dashed opening beside the kerb.
  let north,south;
  for(const [entry,a,b,exit] of gateBays){
    function project([x,z]){
      const q=closest(x,z,false,r=>r.name==='Uzvaras iela'||r.name==='Zviedru vārtu iela');
      const t=(q.s.r.w/2-.23)/q.d;
      return {x:q.x+t*(x-q.x),z:q.z+t*(z-q.z),axis:q};
    }
    const p=project(a),q=project(b);
    const len=Math.hypot(q.x-p.x,q.z-p.z);
    const dx=(q.x-p.x)/len,dz=(q.z-p.z)/len;
    if(p.axis.s.r.name==='Uzvaras iela'){
      const start=project(entry),end=project(exit);
      solid(start,p,.16);solid(q,end,.16);
      for(const {axis} of [start,end]){
        if(!north||axis.z<north.z)north=axis;
        if(!south||axis.z>south.z)south=axis;
      }
      const count=Math.round(len/2.05);
      for(let j=0;j<count;j++){
        const d=(j+.5)*len/count;
        stripes.push({x:p.x+dx*d,z:p.z+dz*d,dx,dz,length:1,width:.16});
      }
    }else for(let d=-1.24;d<len+1.6;d+=2.05){
      stripes.push({x:p.x+dx*d,z:p.z+dz*d,dx,dz,length:1,width:.16});
    }
  }
  if(north)solid(north,south,.135);
  // Keep the 2.8 m dash / 5.5 m space cadence through vertices of each
  // polyline. Suppress paint on junctions and the hand-drawn roundabout.
  let line=null,d=0;
  for(const r of town.roads){
    const mill=r.i===251816382;
    if(r.circle||r.one||r.dirt||r.name==='Galvenā iela'||r.real<6&&!mill)continue;
    // A street that changes its width comes in pieces. The dashes run on through them.
    if(!r.whole||r.whole!==line)d=1.4;
    line=r.whole;
    for(let i=1;i<r.p.length;i++){
      const [a,b]=r.p[i-1],[u,v]=r.p[i],len=Math.hypot(u-a,v-b);
      if(!len)continue;
      const dx=(u-a)/len,dz=(v-b)/len;
      if(mill&&b>15){
        solid({x:a,z:b},{x:u,z:v},.116);
        continue;
      }
      for(;d<len;d+=mill?4.8:8.3){
        const x=a+d*dx,z=b+d*dz;
        // The narrow side streets just beyond the bays interrupt the
        // broken line on the approaches, too.
        const byStops=r.name==='Uzvaras iela'&&north&&z>north.z-12&&z<south.z+12;
        if(byStops&&z>=north.z-1.4&&z<=south.z+1.4)continue;
        // Galvenā has an asphalt seam. The paint on Dzirnavu starts past
        // the houses and becomes continuous through the bend at the mill.
        if(r.name==='Aizputes iela'&&z>=-858&&z< -475||mill&&x<74)continue;
        if((x-island.x)**2+(z-island.z)**2<25**2||
           crossings.some(([a,b])=>(x-a)**2+(z-b)**2<4.2**2))continue;
        const q=closest(x,z,false,o=>o!==r&&o.w>=(byStops?3.5:5)&&(!r.name||o.name!==r.name));
        if(q.s&&q.d<q.s.r.w/2+1.6)continue;
        // Repainted every few years on the state roads, forgotten elsewhere, and
        // cut across by everybody where the street bends.
        const turn=i>1?Math.abs(dx*(b-r.p[i-2][1])-dz*(a-r.p[i-2][0]))/(Math.hypot(a-r.p[i-2][0],b-r.p[i-2][1])||1):0;
        const care=r.k==='primary'?.14:r.k==='secondary'?.24:r.k==='unclassified'?.42:.6;
        const wear=Math.max(0,Math.min(1,care+.2*Math.sin(x*.041+z*.029)+.13*Math.sin(x*.61-z*.83)+Math.min(.3,turn)));
        stripes.push({x,z,dx,dz,length:2.8,width:.135,wear});
      }
      d-=len;
    }
  }
  giveWay(stripes);
  return stripes;
}
// A row of blocks across the mouth of each paved side street of the main roads,
// only on the half that has to give way. Cars roll over it where they wait.
function giveWay(stripes){
  for(const main of town.roads){
    if(main.k!=='primary'||!main.name.endsWith(' iela')||main.circle||main.one)continue;
    for(const r of town.roads){
      if(r===main||r.name===main.name||r.dirt||r.circle||r.one||r.bridge||r.w<5||r.k==='primary'||!r.name.endsWith(' iela')||streetStyle(r.name)?.dirt)continue;
      for(const p of [r.p,r.p.slice().reverse()]){
        const [a,b]=p[0],q=closest(a,b,false,o=>o===main);
        if(!q.s||q.d>.6)continue;
        const [u,v]=p[1],len=Math.hypot(u-a,v-b);
        if(!len)continue;
        // Coming out of the street the driver keeps to the right.
        const dx=(a-u)/len,dz=(b-v)/len,cross=Math.abs(dx*q.s.dz-dz*q.s.dx)/Math.hypot(q.s.dx,q.s.dz);
        const back=(main.w/2+r.w*.5*Math.sqrt(1-Math.min(1,cross*cross)))/Math.max(.5,cross)+1.5;
        if(cross<.6||back>len-1)continue;
        const x=a-dx*back,z=b-dz*back,lane=r.w/2;
        if((x-island.x)**2+(z-island.z)**2<40**2||crossings.some(([a,b])=>(x-a)**2+(z-b)**2<7**2))continue;
        const n=Math.floor((lane-.5)/.75);
        for(let i=0;i<n;i++){
          const s=.42+i*.75,wear=.35+.5*Math.exp(-(((Math.abs(s-lane/2)-.76)/.36)**2));
          stripes.push({x:x-dz*s,z:z+dx*s,dx:-dz,dz:dx,length:.5,width:.25,wear});
        }
      }
    }
  }
}

// Painted stripes are narrower than two texels on a terrain tile. Clip
// them directly to its triangles and let chips of asphalt show through.
export function roadMarkings(scene,{asphalt,grit}){
  const range=pick(145,175,205,280);
  const material=new T.MeshLambertMaterial({
    color:0xe1dfd4,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  });
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{asphalt,grit});
    s.vertexShader='varying vec4 stripe;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n stripe=vec4(position.xz,uv);');
    s.fragmentShader='varying vec4 stripe;uniform sampler2D asphalt,grit;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=stripe.xy;
      ${ultra?`// The stones of the asphalt show through. Tyres wear the paint off their tops first.
      vec4 stone=texture2D(grit,p*${(1/CHIPPINGS).toFixed(4)});
      float chip=(.40-stone.a)*.9+(stone.r-.5)*.5;`:'float chip=texture2D(grit,p*.32).r-.5;'}
      float wear=texture2D(asphalt,p*.24).g-.312;
      // The first texture coordinate also carries how worn the stripe is, in eighths.
      float use=floor((stripe.z+2.)*.25)/8.,s=mod(stripe.z+2.,4.)-2.;
      float edge=smoothstep(.76,1.,max(abs(s),abs(stripe.w)));
      // Paint goes in patches as wide as a tyre, then stone by stone.
      wear+=(texture2D(asphalt,p.yx*.071).g-.312)*.55;
      diffuseColor.rgb*=.93+wear*1.7+chip*.23;
      // Older paint near the two shops and along the park has worn
      // through in broad patches, as well as right at the edges.
      float worn=step(-225.,p.x)*step(p.x,-160.)*step(-865.,p.y)*step(p.y,-280.);
      use=min(1.,use+.12*worn);
${ultra?`      // Rubber and dust have dulled it, most where the tyres cross it. Nothing on a road stays white for long.
      use=min(1.,use+.03);
      diffuseColor.rgb*=mix(vec3(.86,.845,.815),vec3(.96,.955,.93),smoothstep(-.10,.12,wear+.2*chip));
`:''}      float limit=mix(-.095,.028,use);
      float fleck=smoothstep(limit,limit+.085,wear+.16*chip-.055*edge);
      float opacity=mix(.42,.05,use)+mix(.48,.66,use)*fleck;
      diffuseColor.a=opacity*(1.-smoothstep(${range-70}.,${range}.,length(cameraPosition.xz-p)));
    `);
    if(ultra)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      normal=normalize(normal-(viewMatrix*vec4(stone.g-.5,0.,stone.b-.5,0.)).xyz*.75);`);
    // Glass beads in the paint send the headlights back to the driver.
    s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
      if(nightState[0].y>0.)reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.95,.84)*min(1.1,headlight(cameraPosition-vViewPosition*mat3(viewMatrix),0)*1.1);`);
  };
  const cells=new Map(),ground=roadHeight();
  for(const {x,z,dx,dz,length,width,wear=.4} of roadStripes()){
    const id=Math.floor(x/192)*512+Math.floor(z/192);
    if(!cells.has(id))cells.set(id,{xyz:[],uv:[],index:[]});
    const pt=(s,t)=>[x+(s*dx*length-t*dz*width)/2,z+(s*dz*length+t*dx*width)/2,s+4*Math.round(wear*8),t];
    roadQuad(ground,cells.get(id),pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1));
  }
  return roadMeshes(scene,cells,material,'Priekule · ceļa marķējums',range+15);
}
