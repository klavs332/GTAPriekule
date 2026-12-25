import * as T from 'three';
import {H} from './height.js';
import {town,aabb,schoolLot} from './town.js';
import {parking} from './parking.js';
import {winter,december} from './season.js';
import {light} from './device.js';
import {grass as blades} from './grass.js';
import asphalt from '../data/materials/asphalt_01.jpg';
import lawn from '../data/materials/grass_ground.jpg';
import cobble from '../data/materials/concrete_pavers.jpg';
import dirt from '../data/materials/gravel_road.jpg';
import photo from '../data/materials/priekule_2016_2018.jpg';
const W=160;
const key=(x,z)=>1000*x+z;
// Bucket static vector work once. Include adjacent tiles when a stroke or
// shadow reaches beyond its source geometry so edges agree on both tiles.
const paintCells=new Map(),extent=new Map();
function index(kind,items,bounds,padding){
 for(const item of items){
   const [x,z,X,Z]=bounds(item);
   extent.set(item,[x-padding,z-padding,X+padding,Z+padding]);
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
// Cool grazing highlights on the damp asphalt. Each broken streak of
// colour points back to its shop entrance as the camera moves.
const DAMP=`
    float pavement=(1.-grass)*(1.-field)*(1.-sand)*(1.-wet)*(1.-stone*.87);
    color=mix(color,mix(color,vec3(dot(color,vec3(.31,.52,.17))),.31)*vec3(.91,.89,.73),grass+field);
    float gloss=smoothstep(-.17,.23,patina+mottling*.87+grain*.58);
    vec2 sight=cameraPosition.xz-world;
    float along=length(sight);
    vec2 ray=sight/max(.01,along);
    vec3 shine=vec3(.59,.65,.73)*smoothstep(0.,14.,along);
    color=mix(color,(.48*color+.37*paint)+shine*(.14+.15*gloss),pavement);
    if(pavement>.02&&along<52.){
      for(int i=0;i<3;i++){
        vec2 d=world-(i==0?vec2(-148.7,-878.7):i==1?vec2(-174.8,-821.7):vec2(90.,-625.));
        float u=dot(d,ray);
        float off=dot(d,vec2(-ray.y,ray.x))+grain*2.7;
        float streak=(1.-smoothstep(.0,max(.1,1.4+.047*u),abs(off)))*smoothstep(.0,2.,u)*(1.-smoothstep(7.,23.,u));
        color+=pavement*streak*(.054+.255*gloss)*vec3(1.,i==0?.58:.095,.06);
      }
    }
`;
function surfaceShader(shader){
 Object.assign(shader.uniforms,uniforms);
 shader.vertexShader='varying vec2 world;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n world=(modelMatrix*vec4(position,1.)).xz;');
 shader.fragmentShader='uniform sampler2D asphalt,lawn,cobble,dirt,photo; varying vec2 world;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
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
    ${december?DAMP:''}
    diffuseColor.rgb*=pow(max(color,vec3(.02)),vec3(2.2));
 `);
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
// A detailed tile is painted in square parts, one in a frame. All of it at once
// took several frames' worth of time each time a fast car came to a new tile.
const MASK=320,PART=384,DETAIL=light?768:1536,PARTS=DETAIL/PART;
// These canvases stay in main memory, where they can be read without waiting for the GPU.
function sheet(res){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=res;
 return canvas.getContext('2d',{alpha:false,willReadFrequently:true});
}
/** Paints the square of S metres from x,z inside the tile X,Z over the whole canvas. */
function surface(c,X,Z,x,z,S,stamp){
 const res=c.canvas.width;
 c.setTransform(res/S,0,0,res/S,-x*res/S,-z*res/S);
 const cell=paintCells.get(key(X,Z))||empty;
 const [areas,streams,roads,buildings,trees,shrubs]=['areas','streams','roads','buildings','trees','shrubs'].map(kind=>S===W?cell[kind]:
   cell[kind].filter(item=>{const b=extent.get(item);return b[0]<=x+S&&b[2]>=x&&b[1]<=z+S&&b[3]>=z}));
 const path=p=>{c.beginPath();for(const [u,v] of p)c.lineTo(u,v)};
 const stroke=(color,width)=>{if(winter&&margins.has(color))return;c.lineWidth=width;c.strokeStyle=color;c.stroke()};
 c.fillStyle='#a5ba64';c.fillRect(x,z,S,S);c.lineJoin=c.lineCap='round';
 for(const a of areas){path(a.p);c.fillStyle=grass[a.k]||'#98ae5d';c.fill()}
 // Worn paved squares on the open aerial map. Keep the centre island
 // between the two Peldu iela accesses and the lawn by the station.
 function forecourt(p,fill){
   if(p.every(([a,b])=>a<x-95||a>x+S+95||b<z-95||b>z+S+95))return;
   path(p);c.closePath();c.fillStyle=fill;c.fill();
 }
 forecourt([[432,-468],[444,-493],[484,-474],[464,-437],[455,-434],[424,-450]],'#93928e');
 forecourt([[-71,-507],[-62,-522],[-49,-539],[-38,-534],[-19,-520],[-27,-500],[-56,-490],[-73,-489],[-67,-501]],'#9c9993');
 forecourt([[1175,-401],[1216,-440],[1222,-433],[1181,-394]],'#bb936d');
 forecourt([[1177,-398],[1219,-437],[1221,-435],[1179,-396]],'#9c9b95');
 // Galvenā / Aizputes: the lawn continues behind the crossing to the parcel locker.
 forecourt([[-180.6,-854],[-153,-853],[-153,-849.3],[-176,-849.3],[-178.4,-847],
   [-179,-823],[-180.9,-823]],'#b0aca5');
 forecourt([[-168,-850],[-164,-850],[-164,-823],[-169,-824]],'#b0aca5');
 forecourt([[-181,-826.8],[-165.5,-828],[-159,-822],[-159,-811],[-181,-809]],'#b0aca5');
 forecourt([[-162,-863],[-128,-860],[-122,-874],[-160,-877]],winter?'#c9ced3':'#908e89');
 forecourt([[-179,-862.4],[-165,-861.3],[-159,-861],[-158,-858.4],[-178,-859.8]],'#aeaa99');
 forecourt([[-191.4,-872.6],[-201.2,-879.9],[-201.2,-886.1],[-189,-884],[-189,-872.6]],winter?'#c9ced3':'#87827b');
 // Separate the side yard, the brick footway and the gravel pull-off on the rail side.
 forecourt([[0,-672],[8,-680],[31,-669],[44,-657],[48,-646],[53,-642],[46,-638],[-3,-665]],winter?'#c9ced3':'#898580');
 forecourt([[6,-640],[20,-649],[34,-642],[40,-638],[39,-634],[25,-633]],'#9ba55e');
 forecourt([[58,-631.6],[61,-643],[80,-640],[121,-624],[130,-616],[129,-612.7],
   [101,-619.6],[76,-625.1],[62,-628.1]],winter?'#c2c6c8':'#a39888');
 forecourt([[86.5,-625.9],[93.7,-623.9],[92.7,-621.2],[85.3,-622.98]],winter?'#bdbec1':'#97695a');
 forecourt([[52,-621],[65,-620.1],[91,-614],[127,-605],[150,-595],[142,-589],
   [109,-597],[78,-608],[62,-613]],winter?'#b7babc':'#a89784');
 // School car park beside the stadium, from the LĢIA orthophoto.
 forecourt(schoolLot,winter?'#c9ced3':'#8b8984');
 // Local yard access between the shop, warehouse and the main carriageway.
 forecourt([[213,-430],[220,-433],[248,-419],[244,-414],[232,-412],[224,-416],[215,-419]],'#95928a');
 for(const bay of parking){
   if(bay.x<x-4||bay.x>x+S+4||bay.z<z-4||bay.z>z+S+4)continue;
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
 for(const {p,w,kind,i} of town.frontPaths){
   const [[a,d]]=p;
   if(a<x-42||a>x+S+42||d<z-42||d>z+S+42)continue;
   c.lineCap='butt';path(p);stroke('#837d70',w+.19);
   if(kind==='drive'){
     stroke(i%2?'#92918a':'#ab8968',w);
     stroke('#c0b6925e',w*.45);
   }else stroke('#bab29d',w);
 }
 c.lineCap='round';
 for(const b of town.buildings)if(b.path&&!b.approach){
   const [[a,d]]=b.path;
   if(a<x-42||a>x+S+42||d<z-42||d>z+S+42)continue;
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
     if(!!mark.edge!==edge||a>x+S||b>z+S||u<x||v<z)continue;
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
 if(x<=56&&x+S>=-10&&z<=-766&&z+S>=-830){
   c.save();c.translate(15.25,-805.21);c.rotate(.19868);
   c.fillStyle='#b2b1ab';c.fillRect(8.9,-8,18.55,19.5);c.fillRect(13,-20.4,9,13);
   c.strokeStyle='#6d6f70';c.lineWidth=.11;c.beginPath();
   for(let j=0;j<5;j++){c.moveTo(9,-7+j*4);c.lineTo(27,-7+j*4)}
   for(const a of [12,16,20,24]){c.moveTo(a,-8);c.lineTo(a,11)}
   c.stroke();c.restore();
 }
 if(!winter)for(let i=0;i<7;i++)for(const p of [[[-478.4+2.6*i,33.2],[-477+2.6*i,38.1]],[[-498+2.6*i,48.2-.3*i],[-498.3+2.6*i,53-.3*i]]])if(p[0][0]>x-2&&p[0][0]<x+S+2){
    path(p);c.lineCap='butt';stroke('#e8e6de',.12);
 }
 if(!winter)for(const r of roads)if((r.w>=6&&['primary','secondary','tertiary'].includes(r.k)||r.name==='Galvenā iela')&&!r.dirt&&!r.circle){
    path(r.p);c.lineCap='butt';c.setLineDash([2.8,5.5]);stroke('#eeeadd',.145);c.setLineDash([]);
 }
 if(!winter)for(const [u,v,ang,w] of [[-298.9,104,0,7],[-265,86.5,.4+Math.PI/2,7],[-319,68,Math.PI/2,6.6],[-298,41,.16,4.3],[-290,41,.1,4.3],[-166.7,-856.03,1.65,5.6],[-184.55,-845.04,.04,7.4]]){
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
}
function overview(X,Z,stamp){
 const c=sheet(light?192:320);surface(c,X,Z,X*W,Z*W,W,stamp);
 const tex=new T.CanvasTexture(c.canvas);tex.anisotropy=light?2:6;return tex;
}
/** Paints detailed tiles part by part into textures that are used again and again. */
function detailer(renderer,stamp){
 const c=sheet(PART),part=new T.CanvasTexture(c.canvas),at=new T.Vector2(),spare=[],side=MASK/PARTS;
 const small=!light&&!winter&&sheet(side);
 if(small)small.imageSmoothingQuality='medium';
 function blank(){
   const tex=new T.DataTexture(null,DETAIL,DETAIL);
   tex.flipY=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=light?2:6;
   tex.generateMipmaps=true;tex.source.dataReady=false;tex.needsUpdate=true;
   renderer.initTexture(tex);return tex;
 }
 return {
   begin:(i,j,id)=>({i,j,id,n:0,tex:spare.pop()||blank(),lawn:small?new Uint8ClampedArray(MASK*MASK*4):null}),
   release(tex){spare.push(tex)},
   forget(){spare.length=0},
   /** Paints one more part. True once the tile is complete. */
   step(job){
     const u=job.n%PARTS,v=Math.floor(job.n/PARTS),S=W/PARTS,last=++job.n===PARTS*PARTS;
     surface(c,job.i,job.j,job.i*W+u*S,job.j*W+v*S,S,stamp);
     job.tex.generateMipmaps=last;
     renderer.copyTextureToTexture(part,job.tex,null,at.set(u*PART,DETAIL-(v+1)*PART));
     if(small){
       // Half a metre is enough to know where the lawns are.
       small.drawImage(c.canvas,0,0,side,side);
       const {data}=small.getImageData(0,0,side,side);
       for(let r=0;r<side;r++)job.lawn.set(data.subarray(r*side*4,(r+1)*side*4),((v*side+r)*MASK+u*side)*4);
     }
     return last;
   }
 };
}
function tile(X,Z,tex){
 const x=X*W,z=Z*W;
 const mat=new T.MeshLambertMaterial({map:tex});mat.onBeforeCompile=surfaceShader;mat.defines={NO_SNOW:1};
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
 const m=new T.Mesh(geo,mat);m.position.set(x+W/2,0,z+W/2);m.receiveShadow=true;m.userData.high=false;return m
}
export function ground(scene,renderer){
 const tiles=new Map(),stamp=makeShade(),queue=[],detail=detailer(renderer,stamp);
 let job=null,centerX,centerZ,px=Infinity,pz=Infinity;
 function plan(a,b,x,z){
   centerX=a;centerZ=b;
   queue.length=0;
   const needed=new Set();let wanted=false;
   for(let i=a-3;i<=a+3;i++)for(let j=b-3;j<=b+3;j++){
     const d=(i-a)**2+(j-b)**2;
     if(d>13)continue;
     const id=key(i,j),high=d<=2;
     needed.add(id);
     const existing=tiles.get(id);
     if(existing?.userData.high===high)continue;
     if(existing&&!high&&existing.userData.low){coarse(existing,existing.userData.low);continue}
     if(high&&job?.id===id){wanted=true;continue}
     const dx=Math.max(0,Math.abs((i+.5)*W-x)-W*.5);
     const dz=Math.max(0,Math.abs((j+.5)*W-z)-W*.5);
     // Keep previous resolution visible until the replacement is ready.
     // Gaps come first, then upgrades of the closest ground, and downgrades last.
     const priority=existing&&!high?2e6:dx*dx+dz*dz-(existing?0:1e7);
     queue.push({i,j,id,high,priority});
   }
   queue.sort((a,b)=>b.priority-a.priority);
   for(const [id,m] of tiles)if(!needed.has(id)){
     scene.remove(m);
     if(m.userData.high)detail.release(m.material.map);
     m.userData.low?.dispose();m.material.dispose();m.geometry.dispose();
     tiles.delete(id);
   }
   if(job&&!wanted){detail.release(job.tex);job=null}
 }
 function coarse(m,tex){
   if(m.userData.high)detail.release(m.material.map);
   m.material.map=m.userData.low=tex;m.userData.high=false;m.userData.lawn=null;
 }
 // The coarse picture stays in memory below the detailed one, so going back to it is free.
 function place(i,j,id){
   const tex=overview(i,j,stamp),old=tiles.get(id);
   if(old)return coarse(old,tex);
   const m=tile(i,j,tex);m.userData.low=tex;tiles.set(id,m);scene.add(m);
 }
 function work(){
   if(!job){
     const {i,j,id,high}=queue.pop();
     if(!high||!tiles.has(id))place(i,j,id);
     if(high)job=detail.begin(i,j,id);
     return;
   }
   if(!detail.step(job))return;
   const {tex,lawn,id}=job,m=tiles.get(id);job=null;
   m.material.map=tex;m.userData.lawn=lawn;m.userData.high=true;
 }
 /** Lawn at a point, or null while the detailed tile is not there yet. */
 function lawnAt(x,z){
   const i=Math.floor(x/W),j=Math.floor(z/W),data=tiles.get(key(i,j))?.userData.lawn;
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
 update.grass=field.show;
 // A GPU reset empties the detailed tiles. Show the coarse ones and paint again.
 renderer.domElement.addEventListener('webglcontextrestored',()=>{
   job=null;detail.forget();centerX=undefined;
   for(const m of tiles.values())if(m.userData.high){
     m.material.map=m.userData.low;m.userData.high=false;m.userData.lawn=null;
   }
 });
 return update;
 function update(x,z){
   field.update(x,z);
   const a=Math.floor(x/W),b=Math.floor(z/W);
   const jump=(px-x)**2+(pz-z)**2>40**2;
   px=x;pz=z;
   if(a!==centerX||b!==centerZ)plan(a,b,x,z);
   do{if(job||queue.length)work()}while(jump&&(job||queue.length));
 }
}
