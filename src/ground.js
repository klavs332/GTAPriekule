import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {H,roadHeight} from './height.js';
import {getz} from './ditch.js';
import {town,aabb,schoolLot} from './town.js';
import {parking} from './parking.js';
import {island} from './roundabout.js';
import {arms,asphaltDetail,junctionTexture,onJunction,aggregate,shelterTexture,shelterLight} from './circle-surface.js';
import {shops as lots,isFuel} from './places.js';
import {winter} from './season.js';
import {light,medium,pick} from './device.js';
import {grass as blades,ditchGrass} from './grass.js';
import asphalt from '../data/materials/asphalt_01.jpg';
import lawn from '../data/materials/grass_ground.jpg';
import cobble from '../data/materials/concrete_pavers.jpg';
import dirt from '../data/materials/gravel_road.jpg';
import photo from '../data/materials/priekule_2016_2018.jpg';
const W=160;
const hasDitch=(x,z)=>getz.x>=x&&getz.x<x+W&&getz.z>=z&&getz.z<z+W;
const key=(x,z)=>1000*x+z;
// Bucket static vector work once. Include adjacent tiles when a stroke or
// shadow reaches beyond its source geometry so edges agree on both tiles.
const paintCells=new Map();
function index(kind,items,bounds,padding){
 for(const item of items){
   const [x,z,X,Z]=bounds(item);
   for(let i=Math.floor((x-padding)/W);i<=Math.floor((X+padding)/W);i++)
     for(let j=Math.floor((z-padding)/W);j<=Math.floor((Z+padding)/W);j++){
       const id=key(i,j);
       if(!paintCells.has(id))paintCells.set(id,{areas:[],streams:[],roads:[],buildings:[],trees:[],shrubs:[]});
       paintCells.get(id)[kind].push(item);
     }
 }
}
index('areas',town.zones.map(([k,p])=>({k,p})).sort((a,b)=>(a.k==='water')-(b.k==='water')),a=>aabb(a.p),1);
index('streams',town.streams.map(([p,w])=>({p,w})),r=>aabb(r.p),6);
index('roads',[...town.roads].sort((a,b)=>a.w-b.w),r=>r.box,12);
index('buildings',town.buildings,b=>b.box,4);
index('trees',town.trees,([x,z])=>[x,z,x,z],18);
index('shrubs',town.streetYards.shrubs,([x,z])=>[x,z,x,z],3);
const empty={areas:[],streams:[],roads:[],buildings:[],trees:[],shrubs:[]};
const grass={water:'#5a969e',forest:'#69853d',wood:'#77924a',park:'#96b958',grass:'#9abd59',residential:'#a4b86a',pitch:'#74a858',industrial:'#b3ad90',parking:'#8c8a83',farmland:'#cdbc6a'};
const uniforms={};
export const ready=Promise.all(Object.entries({asphalt,lawn,cobble,dirt,photo}).map(async ([name,url])=>{
  const tex=await new T.TextureLoader().loadAsync(url);
  tex.wrapS=tex.wrapT=name==='photo'?T.ClampToEdgeWrapping:T.RepeatWrapping;
  tex.anisotropy=4;
  uniforms[name]={value:tex};
}));
// The low-frequency paint layer locates the road and verge. Sample the high
// frequency material in metres so it stays sharp even in the driver's view.
const SNOW=`
    float crust=texture2D(dirt,world*.11).g-.345,drift=texture2D(asphalt,world*.013).g-.312;
    vec3 fresh=vec3(.845,.875,.915)+crust*.16+drift*.34;
    // Ploughed roads keep a polished, greyer lane; grit shows through the ruts.
    float lane=(1.-grass)*(1.-field)*(1.-wet)*(1.-stone);
    vec3 packed=paint+crust*.55+grain*.30+mottling*.28;
    vec3 ice=mix(vec3(.60,.68,.74),fresh,.42+.5*smoothstep(-.05,.1,drift+crust*.5));
    color=mix(mix(fresh,packed,lane),ice,wet*(1.-lane));
    // Dead grass tips where the cover is thin.
    color=mix(color,vec3(.55,.52,.42),.30*grass*smoothstep(.10,.26,crust+grain*.6-drift*.6));
`;
// Every layer is read only where it is visible. Explicit gradients keep the
// mipmaps right inside the branches.
const SUMMER=`
    float patina=(texture2D(dirt,world*.064).g-.345)*2.;
    vec2 gx=dFdx(world),gy=dFdy(world);
    color=paint+grain*.95+mottling*.67+patina*.38;
    if(stone>.004&&grass<.996)color=mix(color,texture2DGradEXT(cobble,world*.35,gx*.35,gy*.35).rgb*vec3(1.47,1.58,1.66)+mottling*.35,stone);
    if(sand>.004&&grass<.996)color=mix(color,texture2DGradEXT(dirt,world*.235,gx*.235,gy*.235).rgb*1.21+mottling+grain*.62,sand);
    if(grass>.004||field>.004){
     // LĢIA sixth flight cycle. Preserve mapped surfaces and the close-up
     // grass blades while taking the variation between plots from the air.
     vec2 uv=vec2((world.x+1500.)/4000.,(1350.-world.y)/3850.);
     vec3 aerial=texture2DGradEXT(photo,uv,gx/4000.,gy/3850.).rgb;
     vec3 local=clamp((aerial-vec3(.18,.20,.25))*1.28+vec3(.24,.34,.12),.10,.83);
     if(grass>.004){
      vec3 meadow=texture2DGradEXT(lawn,world*.255,gx*.255,gy*.255).rgb*vec3(1.,1.29,1.06);
      meadow+=.55*(paint-vec3(.62,.72,.36))+patina*.88+mottling*.3;
      float aerialLuma=dot(aerial,vec3(.3,.5,.2));
      float mineral=(1.-smoothstep(.01,.075,aerial.g-aerial.b))*smoothstep(.365,.63,aerialLuma);
      meadow=mix(meadow,local,.50);
      meadow=mix(meadow,vec3(dot(meadow,vec3(.34,.48,.18))),.10)*vec3(.98,.95,.93);
      meadow=mix(meadow,vec3(.47,.46,.43)+grain+mottling*.7,mineral*.78);
      color=mix(color,meadow,grass);
     }
     // Ocher fields have a different hue than pale paving, even when their
     // red values match. Water uses the same grain in world units on all tiles.
     color=mix(color,mix(paint,local,.63)+patina*.58+grain*.36,field);
    }
    color=mix(color,paint+grain*.28+mottling*.21,wet);
`;
function surfaceShader(shader){
 Object.assign(shader.uniforms,uniforms);
 const detail=!!this.defines.AT_GATE;
 if(detail)Object.assign(shader.uniforms,roadOverlay);
 shader.vertexShader='varying vec2 world;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n world=(modelMatrix*vec4(position,1.)).xz;');
 shader.fragmentShader=(detail?'uniform sampler2D junction,grit,shelter;\n':'')+'uniform sampler2D asphalt,lawn,cobble,dirt,photo; varying vec2 world;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 paint=texture2D(map,vMapUv).rgb;
    float grass=smoothstep(.008,.045,paint.g-paint.r);
    float sand=smoothstep(.094,.119,paint.r-paint.g);
    // Warm light paving and neutral parking/forecourt asphalt have
    // similar luminance. Separate them by chroma before tiling pavers.
    float stone=smoothstep(.594,.695,paint.r)*(1.-smoothstep(.82,.9,paint.r))*smoothstep(.088,.125,paint.r-paint.b)*(1.-smoothstep(.04,.065,paint.r-paint.g));
    float mottling=(texture2D(asphalt,world*.041).g-.312)*1.6;
    float grain=(texture2D(asphalt,world*.29).g-.312)*1.45;
    float field=smoothstep(.22,.29,paint.g-paint.b)*smoothstep(.028,.052,paint.r-paint.g);
    float wet=smoothstep(.078,.145,paint.b-paint.r);
    vec3 color=paint;
    ${winter?SNOW:SUMMER}
    ${detail?asphaltDetail:''}
    diffuseColor.rgb*=pow(max(color,vec3(.02)),vec3(2.2));
 `);
 if(detail)shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+shelterLight);
}
function makeShade(){
 const stamp=document.createElement('canvas');
 stamp.width=stamp.height=128;
 const c=stamp.getContext('2d');
 const g=c.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'#1b2f1699');g.addColorStop(1,'#21351600');
 c.fillStyle=g;c.fillRect(0,0,128,128);
 return stamp;
}
// Small, repeatable changes in the shoulders, seams and asphalt patches.
// Generate in world coordinates once to avoid seams at streamed tile edges.
const wear=[];
for(const r of town.roads){
 const main=r.name==='Aizputes iela',local=r.k==='residential'||r.name==='Baznīcas iela';
 if(!r.name||!local&&!main&&!['primary','secondary'].includes(r.k)||r.bridge||r.dirt||r.w<5||r.name==='Galvenā iela')continue;
 let seed=r.i;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=1;i<r.p.length;i++){
   const [x,z]=r.p[i-1],[u,v]=r.p[i],len=Math.hypot(u-x,v-z);
   if(len<.2||Math.max(z,v)<-861)continue;
   const a=(u-x)/len,b=(v-z)/len,pt=(d,s)=>[x+a*d-b*s,z+b*d+a*s];
   if(local)for(const side of [-1,1]){
     const edge=r.w/2;
     const p=[],inside=[];
     for(let j=0,n=Math.ceil(len/.44);j<=n;j++){
       const d=j*len/n,e=.14*Math.sin(d*.79)+.095*Math.cos(d*.37)+.14*random();
       inside.push(pt(d,side*(edge+.01-.16*random())));
       p.push(pt(d,side*(edge+.24+e)));
     }
     wear.push({p:p.concat(inside.reverse()),color:'#928e81b0',edge:true});
   }
   for(let d=3+random()*7;d<len-2;d+=3+random()*(local?11:main?17:26)){
     const s=(random()-.5)*(r.w-2),w=.27+.54*random(),l=Math.min(len-d-.3,.86+random()*3.8);
     const p=[pt(d,s-w),pt(d+.12,s+w),pt(d+l-.21,s+w+.06),pt(d+l,s-w+.07)];
     wear.push({p,color:random()<.7?'#24221d26':'#c3c0b526'});
     const crack=[];
     for(let k=0;k<14;k++)crack.push(pt(d+l*k/13,s-w+.08*random()+.036*Math.sin(k*2)));
     wear.push({p:crack,color:'#24252277',line:true});
   }
 }
}
for(const mark of wear)mark.box=aabb(mark.p);
// Soil and kerb margins that lie under the snow.
const margins=new Set(['#878479','#a5a298','#89887e','#c7c3b9','#494947','#8a867c88','#928b7fda','#605f53','#837d70','#847f6a','#aa9982']);
// Plain tiles also tell where the lawns are: one pixel is half a metre. They are painted in
// ordinary memory, because reading from the graphics card makes the whole picture wait.
const MASK=320,lawns=!light&&!medium&&!winter;
function surface(X,Z,high,stamp){
 const x=X*W,z=Z*W,res=high?pick(768,1024,1536):pick(192,256,320),canvas=document.createElement('canvas');
 canvas.width=canvas.height=res;
 const c=canvas.getContext('2d',{alpha:false,willReadFrequently:!high&&lawns});
 c.scale(res/W,res/W);c.translate(-x,-z);
 const {areas,streams,roads,buildings,trees,shrubs}=paintCells.get(key(X,Z))||empty;
 const path=p=>{c.beginPath();for(const [u,v] of p)c.lineTo(u,v)};
 const stroke=(color,width)=>{if(winter&&margins.has(color))return;c.lineWidth=width;c.strokeStyle=color;c.stroke()};
 c.fillStyle='#a5ba64';c.fillRect(x,z,W,W);c.lineJoin=c.lineCap='round';
 for(const a of areas){path(a.p);c.fillStyle=grass[a.k]||'#98ae5d';c.fill()}
 // Worn paved squares on the open aerial map. Keep the centre island
 // between the two Peldu iela accesses and the lawn by the station.
 function forecourt(p,fill){
   if(p.every(([a,b])=>a<x-95||a>x+W+95||b<z-95||b>z+W+95))return;
   path(p);c.closePath();c.fillStyle=fill;c.fill();
 }
 forecourt([[432,-468],[444,-493],[484,-474],[464,-437],[455,-434],[424,-450]],'#93928e');
 forecourt([[-71,-507],[-62,-522],[-49,-539],[-38,-534],[-19,-520],[-27,-500],[-56,-490],[-73,-489],[-67,-501]],'#9c9993');
 forecourt([[1175,-401],[1216,-440],[1222,-433],[1181,-394]],'#bb936d');
 forecourt([[1177,-398],[1219,-437],[1221,-435],[1179,-396]],'#9c9b95');
 forecourt([[-183,-855],[-153,-853],[-148,-823],[-166,-825],[-169,-840],[-182,-844]],'#b0aca5');
 // School car park beside the stadium, from the LĢIA orthophoto.
 forecourt(schoolLot,winter?'#c9ced3':'#8b8984');
 // Follow the inside of the L-shaped school wing. The paved court
 // continues through the arch and joins the drive on the west side.
 const junction=x<=-252&&x+W>=-350&&z<=112&&z+W>=37;
 if(junction){
   const paving=winter?'#c9ced3':'#c3b9a2';
   forecourt([[-333,68],[-320,68],[-314,71],[-304,85],[-302,96],
     [-303,106],[-312,106],[-314,93],[-325,91],[-334,82]],paving);
   forecourt([[-348,73.6],[-343,75],[-312,80.8],[-311,86.2],[-344,79.8]],paving);
   forecourt([[-303,95],[-294,92],[-286,88],[-279,86.5],[-261,94],[-261,90],
     [-273,84],[-288,78],[-301,84]],paving);
   forecourt([[-329,61],[-317,59],[-312,56],[-305,48],[-301,42],
     [-299,43],[-303,57],[-309,63],[-323,64]],paving);
 }
 // Local yard access between the shop, warehouse and the main carriageway.
 forecourt([[213,-430],[220,-433],[248,-419],[244,-414],[232,-412],[224,-416],[215,-419]],'#95928a');
 for(const bay of parking){
   if(bay.x<x-4||bay.x>x+W+4||bay.z<z-4||bay.z>z+W+4)continue;
   c.save();c.translate(bay.x,bay.z);c.rotate(Math.atan2(bay.s,bay.c));
   c.fillStyle='#ded9c8';for(const s of [-1,1])c.fillRect(1.325*s-.056,-2.36,.112,4.72);
   if(bay.used){
     for(const r of [.22,.13,.06,0]){
       c.fillStyle='#060b1980';c.fillRect(-.9-r,-2.05-r,1.8+r*2,4.1+r*2);
     }
   }
   c.restore();
 }
 for(const r of streams){
   path(r.p);stroke(r.w?'#708d54':'#998371',r.w+2.3);stroke(r.w?'#64999d':'#4d4848',r.w||1.2);
 }
 // Workshop yards lie over the ditches, which pass below in pipes.
 for(const s of lots)forecourt(s.lot,winter?'#c9ced3':isFuel(s)?'#7d7c79':'#8b8984');
 for(const {p,w,kind,i} of town.frontPaths){
   const [[a,d]]=p;
   if(a<x-42||a>x+W+42||d<z-42||d>z+W+42)continue;
   c.lineCap='butt';path(p);stroke('#837d70',w+.19);
   if(kind==='drive'){
     stroke(i%2?'#92918a':'#ab8968',w);
     stroke('#c0b6925e',w*.45);
   }else stroke('#bab29d',w);
 }
 c.lineCap='round';
 for(const b of town.buildings)if(b.path&&!b.approach){
   const [[a,d]]=b.path;
   if(a<x-42||a>x+W+42||d<z-42||d>z+W+42)continue;
   path(b.path);stroke('#847f6a',1.31);
   stroke(b.i%3?'#b4ab96':'#d7cdb5',1.15);
   path(b.path.slice(0,2));stroke('#aa9982',2.94);
 }
 for(const r of roads){
   path(r.p);
   if(r.w<2){stroke('#878479',r.w+.14);continue}
   if(r.bridge&&r.name==='Aizputes iela')stroke('#a5a298',r.w+5.25);
   if((r.w>=6||r.one&&r.k==='primary')&&!r.dirt){
     stroke('#89887e',r.w+.68);stroke('#c7c3b9',r.w+.42);stroke('#494947',r.w+.17);
   }else{
     // Unkerbed shoulders. A broken dusty margin blends into the lawn.
     stroke('#8a867c88',r.w+.68);stroke('#928b7fda',r.w+.32);
     stroke('#605f53',r.w+.09);
   }
 }
 function weather(edge){
   for(const mark of wear){
     const [a,b,u,v]=mark.box;
     if(!!mark.edge!==edge||a>x+W||b>z+W||u<x||v<z)continue;
     path(mark.p);
     if(mark.line)stroke(mark.color,.072);
     else{c.closePath();c.fillStyle=mark.color;c.fill()}
   }
 }
 if(!winter)weather(true);
 for(const r of roads){
   path(r.p);stroke(r.w<2?'#c5bca4':winter?'#c9ced3':r.dirt?'#bd9368':r.name==='Galvenā iela'?'#656767':r.k==='residential'?'#8b8984':'#7d7c79',r.w);
   if(winter&&r.w>=3.4){
     // Two pressed wheel paths in each lane.
     const lane=r.w>=5?r.w/4:0;
     if(lane){stroke('#8f969dcc',2*lane+1.95);stroke('#c3c9ceff',2*lane+1.05);stroke('#8f969dcc',2*lane-1.05);stroke('#cfd4d8',Math.max(.5,2*lane-1.95))}
     else{stroke('#8f969dcc',2.0);stroke('#cfd4d8',1.1)}
     continue;
   }
   if(r.w>=5&&!r.dirt) {
     stroke('#28282d21',r.w-.5);stroke('#f3eee708',r.w-1.6);
     stroke('#10182016',r.w-2.7);stroke('#edeae818',r.w-3.85);
   }
 }
 if(!winter)weather(false);
 if(junction&&!winter){
   // Blend the road segments into one circular running lane. All distances
   // are in the same grid as the kerb mesh, including at the tile boundary.
   c.save();c.translate(island.x,island.z);
   function ring(r,color,width){
     c.beginPath();c.arc(0,0,r,0,Math.PI*2);stroke(color,width);
   }
   ring(10.43,'#898987',7.54);
   ring(10.8,'#39363421',5.73);
   for(const r of [9.44,11.06,12.58]){
     ring(r,'#3734340e',1.55);ring(r,'#24242309',.78);
   }
   ring(12.37,'#e1ddc91d',.136);
   ring(island.apron,'#4e4c4a',.106);
   c.beginPath();c.arc(0,0,island.apron,0,Math.PI*2);c.fillStyle='#675f59';c.fill();
   ring(island.kerb,'#34291975',.58);
   c.restore();
 }
 if(x<=56&&x+W>=-10&&z<=-766&&z+W>=-830){
   c.save();c.translate(15.25,-805.21);c.rotate(.19868);
   c.fillStyle='#b2b1ab';c.fillRect(8.9,-8,18.55,19.5);c.fillRect(13,-20.4,9,13);
   c.strokeStyle='#6d6f70';c.lineWidth=.11;c.beginPath();
   for(let j=0;j<5;j++){c.moveTo(9,-7+j*4);c.lineTo(27,-7+j*4)}
   for(const a of [12,16,20,24]){c.moveTo(a,-8);c.lineTo(a,11)}
   c.stroke();c.restore();
 }
 if(!winter)for(let i=0;i<7;i++)for(const p of [[[-478.4+2.6*i,33.2],[-477+2.6*i,38.1]],[[-498+2.6*i,48.2-.3*i],[-498.3+2.6*i,53-.3*i]]])if(p[0][0]>x-2&&p[0][0]<x+W+2){
    path(p);c.lineCap='butt';stroke('#e8e6de',.12);
 }
 if(!winter)for(const r of roads)if((r.w>=6&&['primary','secondary','tertiary'].includes(r.k)||r.name==='Galvenā iela')&&!r.dirt&&!r.circle){
    path(r.p);c.lineCap='butt';c.setLineDash([2.8,5.5]);stroke('#eeeadd',.145);c.setLineDash([]);
 }
 if(junction&&!winter){
   // The approaches have short give-way markings, not a centre line
   // continuing into the circulating lane.
   for(const [x0,z0,yaw,w] of arms){
     c.save();c.translate(x0,z0);c.rotate(yaw);
     c.fillStyle='#807f7b';c.fillRect(-4,-.199,10,.398);
     c.fillStyle='#e2e0d2df';
     for(let j=0;j<4;j++)c.fillRect(-.032,-w+(j+.1)*w/4,.367,w/6);
     if(x0===-285){
       c.beginPath();c.moveTo(9,-.17);c.lineTo(1.28,-.85);c.lineTo(1.28,.86);c.lineTo(9,.17);
       stroke('#e2e0d2cf',.156);
       c.beginPath();c.moveTo(8.9,0);c.lineTo(2.84,.47);
       c.arc(2.84,0,.47,Math.PI/2,Math.PI*1.5);
       c.closePath();c.fillStyle='#b9b19a';c.fill();stroke('#666158',.117);
     }else if(z0>60)c.fillRect(.85,-.073,7,.146);
     c.restore();
   }
 }
 if(!winter)for(const [u,v,ang,w] of [[-298.9,104,0,7],[-265,86.5,.4+Math.PI/2,7],[-319,68,Math.PI/2,6.6],[-298,41,.16,4.3],[-290,41,.1,4.3],[-174,-856.65,1.65,5.6]]){
    c.save();c.translate(u,v);c.rotate(ang);c.fillStyle='#efece3';
    for(let i=-w/2+.24;i<w/2-.4;i+=.92)c.fillRect(i,-1.7,.48,3.4);c.restore();
 }
 for(const b of buildings){
    path(b.p);c.closePath();stroke('#00000011',4);stroke('#00000022',2);stroke('#00000022',1);
 }
 for(const tree of trees){
    const [u,v,h]=tree,r=tree.crown?tree.crown[0]*.63:h*.43;
    c.drawImage(stamp,u-r,v-r,2*r,2*r);
 }
 for(const [u,v,,radius] of shrubs){
    const r=radius*1.61;
    c.drawImage(stamp,u-r,v-r,2*r,2*r);
 }
 if(hasDitch(x,z)){
   c.save();c.translate(getz.x,getz.z);c.rotate(getz.dir);
   // Damp grass in the bottom of the ditch, two short ruts and contact shade.
   const g=c.createLinearGradient(-10,0,10,0);
   for(const [t,a] of [[0,0],[.24,.43],[.76,.43],[1,0]])g.addColorStop(t,'rgba(49,59,26,'+a+')');
   c.fillStyle=g;c.fillRect(-10,-2.16,20,1.08);
   c.strokeStyle=winter?'#616b7b88':'#59422b8c';c.lineWidth=.19;
   for(const side of [-.7,.7]){
     c.beginPath();c.moveTo(side,0);c.bezierCurveTo(side,1.3,side-.15,2.1,side-1.6,3.8);c.stroke();
   }
   c.translate(0,.14);c.scale(1.26,2.25);
   const shadow=c.createRadialGradient(0,0,.24,0,0,1);
   shadow.addColorStop(0,'#141521a0');shadow.addColorStop(.7,'#14152167');shadow.addColorStop(1,'#14152100');
   c.fillStyle=shadow;c.fillRect(-1,-1,2,2);
   c.restore();
 }
 const tex=new T.CanvasTexture(canvas);tex.anisotropy=pick(2,4,6);
 return tex;
}
let roadOverlay;
// Replace only the cells around the ditch. Sampling the same triangles on
// their borders keeps the road and the neighbouring terrain continuous.
function refineDitch(geo,x,z){
 const a=Math.round(getz.x/4)*4,b=Math.round(getz.z/4)*4,r=12;
 const p=geo.attributes.position,keep=[],indices=geo.index.array;
 for(let i=0;i<indices.length;i+=6){
   const k=indices[i],dx=x+W/2+p.getX(k)+2-a,dz=z+W/2+p.getZ(k)+2-b;
   if(Math.abs(dx)>r||Math.abs(dz)>r)keep.push(...indices.subarray(i,i+6));
 }
 geo.setIndex(keep);
 const patch=new T.PlaneGeometry(2*r,2*r,72,72).rotateX(-Math.PI/2);
 const {position,uv}=patch.attributes,y=roadHeight();
 for(let i=0;i<position.count;i++){
   const X=a+position.getX(i),Z=b+position.getZ(i);
   position.setXYZ(i,X-x-W/2,y(X,Z),Z-z-W/2);
   uv.setXY(i,(X-x)/W,1-(Z-z)/W);
 }
 patch.computeVertexNormals();
 return mergeGeometries([geo,patch]);
}
function tile(X,Z,high,tex){
 const x=X*W,z=Z*W;
 const mat=new T.MeshLambertMaterial({map:tex});mat.onBeforeCompile=surfaceShader;mat.defines={NO_SNOW:1};
 if(!winter&&onJunction(x,z,W)){
   roadOverlay??={junction:{value:junctionTexture(town.roads)},grit:{value:aggregate()},shelter:{value:shelterTexture(town)}};
   mat.defines.AT_GATE=1;
 }
 const geo=new T.PlaneGeometry(W,W,40,40).rotateX(-Math.PI/2);
 const {position:pos,normal}=geo.attributes;
 // A ring of extra samples gives matching normals across shared edges.
 const h=new Float32Array(43*43);
 for(let j=0;j<43;j++)for(let i=0;i<43;i++)h[j*43+i]=H(x+(i-1)*4,z+(j-1)*4);
 for(let j=0;j<41;j++)for(let i=0;i<41;i++){
   const k=(j+1)*43+i+1;
   pos.setY(j*41+i,h[k]);
   normal.setXYZ(j*41+i,h[k-1]-h[k+1],8,h[k-43]-h[k+43]);
 }
 geo.normalizeNormals();
 const m=new T.Mesh(hasDitch(x,z)?refineDitch(geo,x,z):geo,mat);
 m.position.set(x+W/2,0,z+W/2);m.receiveShadow=true;m.userData.high=high;return m
}
export function ground(scene){
 const tiles=new Map(),stamp=makeShade(),queue=[];
 let centerX,centerZ,px=Infinity,pz=Infinity;
 let job=null,rest=0; // a detailed tile takes several frames: find the lawns, paint, show
 function plan(a,b,x,z){
   centerX=a;centerZ=b;
   queue.length=0;
   const needed=new Set();
   for(let i=a-3;i<=a+3;i++)for(let j=b-3;j<=b+3;j++){
     const d=(i-a)**2+(j-b)**2;
     if(d>13)continue;
     const id=key(i,j),high=d<=2;
     needed.add(id);
     const existing=tiles.get(id);
     if(existing?.userData.high===high)continue;
     const dx=Math.max(0,Math.abs((i+.5)*W-x)-W*.5);
     const dz=Math.max(0,Math.abs((j+.5)*W-z)-W*.5);
     // Keep previous resolution visible until the replacement is ready.
     // Aim upgrades at the closest ground, and leave all downgrades for last.
     const priority=existing&&!high?2e6:dx*dx+dz*dz;
     queue.push({i,j,id,high,priority});
   }
   queue.sort((a,b)=>b.priority-a.priority);
   for(const [id,m] of tiles)if(!needed.has(id)){
     scene.remove(m);
     m.userData.low?.dispose();m.material.map.dispose();m.material.dispose();m.geometry.dispose();
     tiles.delete(id);
   }
 }
 /** Lawn at a point, or null while the detailed tile is not there yet. */
 function lawnAt(x,z){
   const i=Math.floor(x/W),j=Math.floor(z/W),m=tiles.get(key(i,j)),data=m?.userData.high&&m.userData.lawn;
   if(!data)return null;
   // The neighbours count too, which keeps the blades off kerbs and paving.
   const u=Math.floor((x/W-i)*MASK),v=Math.floor((z/W-j)*MASK),last=MASK-1;
   for(const [a,b] of [[u,v],[Math.max(0,u-1),v],[Math.min(last,u+1),v],[u,Math.max(0,v-1)],[u,Math.min(last,v+1)]]){
     const k=(b*MASK+a)*4;
     if(data[k+1]-data[k]<=11||data[k+1]-data[k+2]<=24)return false;
   }
   return true;
 }
 const field=blades(scene,lawnAt,uniforms);
 const reeds=ditchGrass();
 scene.add(reeds);
 update.grass=field.show;
 return update;
 function update(x,z){
   reeds.visible=(x-getz.x)**2+(z-getz.z)**2<72**2;
   field.update(x,z);
   const a=Math.floor(x/W),b=Math.floor(z/W);
   const jump=(px-x)**2+(pz-z)**2>40**2;
   px=x;pz=z;
   if(a!==centerX||b!==centerZ)plan(a,b,x,z);
   if(jump){
     job?.tex.dispose();job=null;
     while(queue.length){const q=queue.pop();findLawn(q);show(q,paint(q))}
     return;
   }
   if(job){
     // The plan may have changed since the painting began.
     const wanted=(job.i-centerX)**2+(job.j-centerZ)**2<=2;
     if(wanted)show(job,job.tex);else job.tex.dispose();
     job=null;rest=1;return;
   }
   if(rest-->0||!queue.length)return;
   const q=queue.at(-1);
   if(findLawn(q)){rest=1;return}
   queue.pop();
   if(q.high){job={...q,tex:paint(q)};rest=1}else show(q,paint(q));
 }
 /** Before a detailed tile: reads the plain one, painting it first where there is none. True when that took work. */
 function findLawn(q){
   if(!q.high||!lawns||tiles.get(q.id)?.userData.lawn)return false;
   if(!tiles.has(q.id))show({...q,high:false},surface(q.i,q.j,false,stamp));
   const m=tiles.get(q.id);
   m.userData.lawn=m.material.map.image.getContext('2d').getImageData(0,0,MASK,MASK).data;
   return true;
 }
 /** The plain version of a tile is kept while the detailed one is shown. */
 function paint({i,j,id,high}){return !high&&tiles.get(id)?.userData.low||surface(i,j,high,stamp)}
 function show({i,j,id,high},tex){
   const mesh=tiles.get(id);
   if(mesh){
     const old=mesh.material.map;
     mesh.material.map=tex;
     mesh.userData.high=high;
     if(high&&!mesh.userData.low)mesh.userData.low=old;
     else if(old!==tex)old.dispose();
     if(!high)mesh.userData.low=null;
   }else{
     const m=tile(i,j,high,tex);
     tiles.set(id,m);
     scene.add(m);
   }
 }
}
