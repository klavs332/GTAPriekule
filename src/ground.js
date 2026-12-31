import {xbox} from './xbox.js';
import {perf} from './perf-log.js';
import {handOver} from './memory.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {H,roadHeight} from './height.js';
import {getz} from './ditch.js';
import {obstacles} from './impacts.js';
import {iceLoop,iceWidth} from './gramzda-ice.js';
import {town,quarry,aabb,inside,airfieldBox,overlaps} from './town.js';
import {paved,pavedOver} from './paving.js';
import {standing} from './fence-parts.js';
import {lanes as vecpils} from './vecpils.js';
import {paintLigo,gravelStones,gravelColour,gravelLight} from './ligo-surface.js';
import {paintAirfield} from './airfield-surface.js';
import {yardWalls,drives,paintTracks} from './pulvera-yard.js';
import {parking} from './parking.js';
import {island} from './roundabout.js';
import {sample} from './shader-work.js';
import {arms,asphaltDetail,junctionTexture,onJunction,aggregate,gateEdges,gateKerbs} from './circle-surface.js';
import {kerbed,roadWear,paintWear} from './road-wear.js';
import {streetStyle} from './neighbourhoods.js';
import {paintBaznicas} from './baznicas.js';
import {roadDetails} from './road-details.js';
import {groundPatches} from './clear.js';
import {paintYards,yardPlan} from './liepajas-ground.js';
import {gradual,left} from './steps.js';
import {strip,kindOf,WALK} from './soil.js';
import {paintStadium,trackBox} from './stadium.js';
import {squares,asphaltLots,gravelYards} from './forecourts.js';
import {crossings,roadMarkings} from './road-markings.js';
import {visualRoads,walks,sidewalks,footway} from './sidewalks.js';
import {reeds} from './reeds.js';
import {water,withWater,digAhead,iceMaps,iceDeclare,iceShine} from './water.js';
import {hollow} from './water-bed.js';
import {shores} from './shores.js';
import {damWall} from './dambja-dam-draw.js';
import {SLUICE} from './dambja-dam.js';
import {shops as lots,kings,spot} from './places.js';
import {RAIN} from './night.js';
import {winter,december} from './season.js';
import {groundSnow,groundSnowDeclare,groundSnowNormal,iceGloss} from './frost.js';
import {light,medium,frugal,ultra,plus,pick,touch,part} from './device.js';
import {chippings,blocks,glint,CHIPPINGS} from './road-relief.js';
import {soak,groundWater} from './rain.js';
import {grass as blades,ditchGrass,lawnColour,lawnBare,clumps} from './grass.js';
import {asset} from './stream.js';
import {groundPainter} from './ground-painter.js';
import asphalt from '../data/materials/asphalt_01.jpg';
import lawn from '../data/materials/lawn.jpg';
import cobble from '../data/materials/concrete_pavers.jpg';
import cobbleHeight from '../data/materials/concrete_pavers_height.jpg';
import dirt from '../data/materials/gravel_road.jpg';
import photo from '../data/materials/priekule_2016_2018.jpg';
import north from '../data/materials/priekule_ziemeli.jpg';
import purmsati from '../data/materials/purmsati.jpg';
import bunka from '../data/materials/bunka.jpg';
import south from '../data/materials/gramzda.jpg';
import east from '../data/materials/vainode.jpg';
import west from '../data/materials/priekule_rietumi.jpg';
import {onPhoto,photoStep,photoWide,photoSheet} from './extent.js';
const fine=part('teksturas'),blade=part('zale'); // the pictures and the grass may have a step of their own
const W=160,kingsBounds=aabb(kings.lot),pulveraBounds=aabb([...drives.flat(),...yardWalls.flat()]);
const hasDitch=(x,z)=>getz.x>=x&&getz.x<x+W&&getz.z>=z&&getz.z<z+W;
const key=(x,z)=>1000*x+z;
// Bucket static vector work once. Include adjacent tiles when a stroke or
// shadow reaches beyond its source geometry so edges agree on both tiles.
const paintCells=new Map();
const bucket=()=>({areas:[],streams:[],roads:[],buildings:[],trees:[],shrubs:[],walks:[],fences:[],wear:[],corners:[]});
const empty=bucket();
function enter(kind,item,x,z,X,Z,padding){
 for(let i=Math.floor((x-padding)/W);i<=Math.floor((X+padding)/W);i++)
   for(let j=Math.floor((z-padding)/W);j<=Math.floor((Z+padding)/W);j++){
     const id=key(i,j);let cell=paintCells.get(id);
     if(!cell)paintCells.set(id,cell=bucket());
     cell[kind].push(item);
   }
}
function index(kind,items,bounds,padding){for(const item of items){const b=bounds(item);enter(kind,item,b[0],b[1],b[2],b[3],padding)}}
const points=(kind,items,padding)=>{for(const p of items)enter(kind,p,p[0],p[1],p[0],p[1],padding)};
const worn=gravelYards.map(rings=>({rings,box:aabb(rings[0])}));
const above=k=>k==='water'?2:+(k==='parking'); // a car park on the lawn of a housing estate stays in sight
index('areas',town.zones.map(([k,p])=>({k,p})).sort((a,b)=>above(a.k)-above(b.k)),a=>aabb(a.p),1);
index('streams',town.streams.map(([p,w])=>({p,w})),r=>aabb(r.p),6);
// Surface observations apply only to the paint layer. Retain the original
// road network for driving, including the out-of-town namesakes.
// The address register also has axes without a drivable OSM way. Pļavu
// has a pair of wheel ruts visible from both ends. At Kanālu only the
// entrance is visible, bending around the trees on Brīvības iela.
const paths=[
 [-100364068,'Pļavu iela',[[673.25,-1067.28],[670.63,-1069.05],[642.68,-1091.63],
   [617.8,-1111.5],[601.94,-1123.3],[590.8,-1129.4],[574.55,-1144.05]]],
 [-100363941,'Kanālu iela',[[127.09,-1416.6],[131.3,-1421.7],[137.74,-1427.6],[152.9,-1452.65]]]
].map(([i,name,p])=>({i,name,p,box:aabb(p),w:2.55,track:true,dirt:true}));
for(const {p,w} of paths)strip(p,w,1,WALK);
// Dambja iela is paved with grey blocks up to the sluice, with a red walk on
// its north side. Over the dam the walk lies on the street, see dambja-dam.js.
function damPath(r){
 const walk=r.p.map(([x,z],i)=>{
   const [a,b]=r.p[Math.max(0,i-1)],[u,v]=r.p[Math.min(i+1,r.p.length-1)];
   const k=(i<10?3.1:i===10?2.4:r.w/2-.775)/Math.hypot(u-a,v-b);
   return [x+(v-b)*k,z-(u-a)*k];
 });
 // A small R/G difference selects block paving. The blue channel
 // separates the red and grey blocks without a second texture.
 const paved={...r,dirt:false,edge:'grass',paving:true},red={...paved,w:1.55,shade:'#b6ae7e'};
 return [{...paved,shade:'#bdb59c'},{...red,p:walk.slice(0,10)},{...red,p:walk.slice(9),flat:true,top:1}];
}
function roadPaint(r,{road,roadWidth,gravel,edge,track=r.track},dirt){
 let shade=dirt?gravel:road;
 if(dirt&&shade){
   // The ground shader identifies gravel by the red-green difference.
   // Keep pale grey gravel in that range even below the tyre marks.
   const red=parseInt(shade.slice(1,3),16),green=parseInt(shade.slice(3,5),16);
   shade=shade.slice(0,3)+Math.min(green,red-34).toString(16).padStart(2,'0')+shade.slice(5);
 }
 return {...r,dirt,edge,shade,track,real:!dirt&&roadWidth||r.real,
   w:track?2.55:!dirt&&roadWidth?roadWidth+r.w-(r.real||r.w):r.w};
}
const dressed=new Map();
const paintedRoads=visualRoads.concat(paths).flatMap(r=>{const out=[dress(r)].flat();dressed.set(r,out);return out});
function dress(r){
 // Both station lanes share one continuous paved surface.
 if(kings.drives.includes(r.i))return [];
 if(!r.name||r.outside||r.w<3.4&&!r.track)return r;
 const street=streetStyle(r.name),section=street.sections?.[r.i];
 const style=section?{...street,...section}:street;
 // Its blocks and walk are laid along the whole line, also when the road comes in pieces.
 if(r.i===170649656&&style.paving)return !r.whole?damPath(r):r.p[0]===r.whole[0]?damPath({...r,p:r.whole,w:r.real,box:aabb(r.whole)}):[];
 if(r.i===SLUICE)return {...r,w:r.w+.02,dirt:false,edge:'grass',shade:'#aaa69c',flat:true}; // concrete, painted over the ends of both neighbours
 // These northbound ways change material between mapped junctions.
 // Share the interpolated endpoint so the halves meet at every zoom.
 const {gravelNorth,gravelSouth}=style,z=gravelNorth??gravelSouth;
 if(z!==undefined){
   const j=r.p.findIndex(q=>q[1]<=z);
   if(j>0){
     const [a,b]=r.p[j-1],[u,v]=r.p[j],cut=[a+(u-a)*(z-b)/(v-b),z];
     const south=[...r.p.slice(0,j),cut],north=[cut,...r.p.slice(v===z?j+1:j)];
     if(north.length>1)return [roadPaint({...r,p:south},style,z===gravelSouth),
       roadPaint({...r,p:north},style,z===gravelNorth)];
   }
   // A piece wholly on one side of the change.
   if(r.whole?.findIndex(q=>q[1]<=z)>0){
     const above=(r.p[0][1]+r.p.at(-1)[1])/2<=z;
     return roadPaint(r,style,above?z===gravelNorth:z===gravelSouth);
   }
 }
 return roadPaint(r,style,style.dirt??r.dirt);
}
// A rounded corner takes the look of the smaller of its two streets, or of the gravel one.
const corners=town.corners.flatMap(o=>{
 const [r,s]=o.roads.map(r=>{const parts=dressed.get(r)||[];return parts.find(q=>q.p.some(p=>p[0]===o.node[0]&&p[1]===o.node[1]))||parts[0]});
 if(!r||!s||r.track||s.track)return [];
 return {...o,look:r.dirt!==s.dirt?r.dirt?r:s:r.real<s.real||r.real===s.real&&!kerbed(r)?r:s,kerb:!r.dirt&&!s.dirt&&(kerbed(r)||kerbed(s))};
});
index('corners',corners,o=>o.box,1);dressed.clear();
index('roads',paintedRoads.filter(r=>winter||!r.track).sort((a,b)=>(a.top||0)-(b.top||0)||a.w-b.w),r=>r.box,12);
index('roads',vecpils,r=>r.box,12);
index('walks',walks,a=>a.box,1);
const {marks,seams}=winter?{marks:[],seams:[]}:roadWear(paintedRoads);
index('wear',marks,m=>m.box,1);marks.length=0; // from here on each tile has its own
index('fences',town.fences.map(standing).filter(p=>p.length).concat(town.streetYards.fences.map(([,p])=>p)),aabb,1);
index('buildings',town.buildings,b=>b.box,5);
points('trees',town.trees,18);points('shrubs',town.streetYards.shrubs,3);
const grass={water:'#5a969e',forest:'#69853d',wood:'#77924a',park:'#96b958',grass:'#9abd59',residential:'#a4b86a',pitch:'#74a858',industrial:'#a2b266',parking:'#8c8a83',farmland:'#cdbc6a'};
/** Ground materials by name, once `ready`. The earth walls of the Līgo track use them too. */
export const groundMaps={};
const uniforms=winter?ultra?{grit:{value:chippings()},clumps:{value:clumps()}}:{}:{grit:{value:ultra?chippings():aggregate()},clumps:{value:clumps()},stones:{value:gravelStones()}};
const load=async url=>new T.TextureLoader().loadAsync(await asset(url));
async function aerial(){
 const parts=Object.entries({west,north,town:photo,east,south,bunka,purmsati});
 if(!touch||fine.own){
  const pictures=await Promise.all(parts.map(([,url])=>load(url)));
  const sheet=photoSheet(fine.ultra?1:fine.pick(fine.poor?.3:.42,.6,.66));
  parts.forEach(([name],i)=>sheet[name](pictures[i].image));
  const tex=new T.Texture(sheet.canvas);tex.needsUpdate=true;return tex;
 }
 // Only the broad colour of the land comes from the survey. Avoid keeping seven decoded photos at once.
 const sheet=photoSheet(fine.poor?.2:fine.hd?.32:.24);
 for(const [name,url] of parts){
  const {image}=await load(url);
  sheet[name](image);
  image.removeAttribute('src');
 }
 return new T.CanvasTexture(sheet.canvas);
}
let maps;
export const ready=()=>maps??=Promise.all(Object.entries({asphalt,lawn,cobble,dirt,photo}).map(async ([name,url])=>{
  const tex=name==='photo'?await aerial():await load(url);
  // The repeated square surfaces have no lettering. Leave the HD detail and the road markings alone.
  if(touch&&fine.light&&!fine.hd&&!fine.own&&name!=='photo'&&tex.image.width>512){
   const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*tex.image.height/tex.image.width);
   const g=c.getContext('2d',{alpha:false});g.imageSmoothingQuality='high';
   g.drawImage(tex.image,0,0,c.width,c.height);tex.image=c;
  }
  tex.wrapS=tex.wrapT=name==='photo'?T.ClampToEdgeWrapping:T.RepeatWrapping;
  // A point of the photograph is over two metres of lawn there: seen from the side it is no sharper with more looks at it.
  tex.anisotropy=name==='photo'?fine.pick(fine.poor?1:2,fine.frugal?1:2,4):fine.pick(fine.poor?2:4,fine.frugal?2:4,4,8);
  uniforms[name]=groundMaps[name]={value:handOver(tex)};
  // The blocks get their edges from a second picture. Both go into one texture.
  if(name==='cobble'&&ultra&&!winter)uniforms.cobble.value=blocks(tex.image,(await load(cobbleHeight)).image);
}));
if(!xbox)ready(); // Xbox waits until the game has a WebGL 2 context.
// Trodden and ploughed snow is full of small lumps, and where nobody has been the wind has left soft waves.
const SNOWFIELD=`
    vec2 lumps=texture2D(grit,world*.19).gb-.5,lumps2=texture2D(grit,world.yx*.071).bg-.5,waves=texture2D(clumps,world*.083).rg-.5,waves2=texture2D(clumps,world.yx*.29).gr-.5;
    vec2 slope=(1.-grass)*(1.-wet)*(lumps*.42+lumps2*.30)+lumps2*.12+waves2*.10+waves*.05*grass;
`;
// The low-frequency paint layer locates the road and verge. Sample the high
// frequency material in metres so it stays sharp even in the driver's view.
const FROZEN=winter&&!light&&!medium; // cracked ice on the ponds, see water.js
// The colour of the snow, the ruts and the ice in them are in frost.js.
const SNOW=(ultra?SNOWFIELD:'')+groundSnow(W,FROZEN?'if(wet>.004){vec3 around=texture2DGradEXT(map,vMapUv,vec2(.025,0.),vec2(0.,.025)).rgb;vec4 sheet=pondIce(world,fresh,crust,smoothstep(.078,.145,around.b-around.r),cleared);ice=sheet.rgb;icy=sheet.a*wet*(1.-lane);}':'');
// Strong computers see the stones themselves. `slope` is the rise of the surface to the east and to the
// south, which turns the normal before any light falls on it. All of it comes out of textures with
// mipmaps, so that it lies down flat in the distance instead of flickering.
const STONE=1/CHIPPINGS;
// The same paint, but the mean of almost two metres: what is darker or lighter than that is a wheel track.
const WIDE='vec3 wide=texture2DGradEXT(map,vMapUv,vec2(.011,0.),vec2(0.,.011)).rgb;';
// A darker strip in the road paint than in its surroundings is a wheel path.
// On phones estimate the wear from the paint alone. Ultra already measures it.
const TRACKS=light||medium?'float trodden=smoothstep(.0,.08,.56-paint.r);':`
    float trodden=0.;
    if(road>.004){
      ${WIDE}
      trodden=smoothstep(.004,.045,wide.r-paint.r);
    }
`;
// The ordinary 3–14 mm chips disappear beneath a pixel quite close to the car.
// In older patches a coarser cut still catches light. Reuse the same tile at
// 5 m, across the two finer layers, and fade it by the footprint on the road.
const EXPOSED=`
      float surface=asphaltMask*(1.-rubber);
      float bare=smoothstep(.16,.88,coarse+(fine.r-.5)*.8+(tufts.g-.5)*.4-.42*trodden);
      float tar=clamp(trodden*.76+(1.-bare)*.26+(fine.g-.5)*.28,0.,1.);
      color*=1.+surface*((bare-.5)*.082-tar*.092);
      float detail=surface*(1.-smoothstep(.045,.15,sqrt(longest)));
      if(seen&&detail>.001){
        const mat2 turn=mat2(.8,-.6,.6,.8);
        vec4 cut=texture2DGradEXT(grit,turn*world*.2,turn*gx*.2,turn*gy*.2);
        float raised=detail*(.30+.70*bare)*(1.-.50*tar);
        // Pale, warmer faces stand above the dark binder.
        color+=raised*((cut.r-.5)*vec3(.30,.28,.25)-.050*(1.-smoothstep(.12,.33,cut.a)));
        slope+=raised*((cut.gb-.5)*turn)*.54;
      }
      // The polished strips catch a narrower reflection from lamps and low sun.
      burnish=surface*(.34*tar-.08*bare);
`;
// The higher stones bleach in the sun. Smooth tar in the wheel paths stays
// darker and finer. Use the same grain in the streets and at the roundabout.
const ASPHALT=`
    float asphaltMask=road*(1.-smoothstep(.64,.79,max(paint.g,color.g)));
    ${plus?'float burnish=0.;':''}
    if(asphaltMask>.004){
      float dryLight=(1.-nightState[0].x)*(1.-.6*nightState[${RAIN}].y);
      float gritTone=grain*.34+mottling*.23+patina*.085+granules*.41;
      float exposed=1.-.42*trodden;
      color+=asphaltMask*((gritTone+chips*${ultra?'.025':'.12'})*exposed
             -color*(vec3(.135,.152,.170)+trodden*.062)*dryLight);
      ${plus?EXPOSED:''}
    }
`;
const FINE_ROAD=`
    vec2 slope=vec2(0.);
    ${plus?'':WIDE}
    float trodden=0.,damp=0.,coarse=0.;
`,STONES=`
      ${plus?WIDE:''}
      const mat2 spin=mat2(.336,.253,-.253,.336); // turned by 37 degrees and a quarter larger
      float swap=smoothstep(.42,.58,texture2D(clumps,world*.083).r),stony=seen?1.-smoothstep(.9,1.8,sqrt(longest)):0.;
      vec4 chip=textureLod(grit,vec2(.5),20.),chip2=chip; // the mean of all the stones, for the distance
      if(stony>0.&&swap<1.)chip=mix(chip,texture2DGradEXT(grit,world*${STONE.toFixed(4)},gx*${STONE.toFixed(4)},gy*${STONE.toFixed(4)}),stony);
      if(stony>0.&&swap>0.)chip2=mix(chip2,texture2DGradEXT(grit,spin*world,spin*gx,spin*gy),stony);
      vec2 lie=chip.gb-.5,lie2=(chip2.gb-.5)*mat2(.8,.6,-.6,.8);
      chip=mix(chip,chip2,swap);lie=mix(lie,lie2,swap)*1.2;
      chips=(chip.r-.5)*1.5;
      color+=granules*.22;
`,WORN=`
      trodden=clamp((wide.r-paint.r)*24.,0.,1.)*road;
      // Streets of the same town, but not of the same year: here the stones lie bare, there the binder still covers them.
      coarse=smoothstep(-.10,.12,batch+(paint.r-.54)*.9);
      float hollow=1.-smoothstep(.02,.42,chip.a);
      color*=mix(1.,(1.+chips*(.33+.33*coarse))*(1.03-.18*hollow),road);
      // Rubber and oil where the wheels run, dry pale dust between them.
      color*=1.-.05*trodden;
      // Here and there the damp stays longer.
      damp=road*smoothstep(.70,.92,texture2D(clumps,world*.071).r*.68+texture2D(clumps,world.yx*.37).g*.42+granules*.5);
      color*=1.-.11*damp;
      slope+=road*(lie*(.56+.44*coarse)*(1.-.45*trodden)+(texture2D(clumps,world*.33).rg-.5)*.030);
`,PAVERS=`
        vec2 set;
        color=mix(color,pavers(world,gx,gy,smoothstep(.148,.185,min(paint.r-paint.b,wide.r-wide.b)),chips,mottling,set),stone);
        slope=mix(slope,set+lie*.34,stone);
`,GRAVEL=`
        if(track<.99){
          ${ultra?'':WIDE}
          vec2 lean;vec4 pebble=pebbles(world,gx,gy,lean);
          // Wheels press the stones in and polish the dust. Loose ones roll to the middle and to the edges.
          float packed=smoothstep(-.006,.030,paint.r-wide.r)*smoothstep(.075,.11,wide.r-wide.g)*(.45+.55*smoothstep(.30,.62,texture2D(clumps,world*.061).r+mottling));
          float loose=clamp(.52-.46*packed+mottling*.9+(texture2D(clumps,world*.19).r-.5)*.62,0.,1.);
          float shown=smoothstep(.56-.42*loose,.80-.42*loose,pebble.z);
          vec3 stone1=mix(vec3(.43,.415,.39),vec3(.79,.755,.695),pebble.w);
          vec3 road1=mix(dust*mix(.96,1.03,packed),stone1,shown*.64);
          road1*=.86+.14*smoothstep(0.,.34,pebble.z+(1.-loose)*.3);
          dust=mix(road1,dust,track);
          ${ultra?`const float ASIDE=.24;
          vec2 rut=paint.r-vec2(texture2D(map,vMapUv+vec2(ASIDE/${W}.,0.)).r,texture2D(map,vMapUv-vec2(0.,ASIDE/${W}.)).r);
          slope+=(1.-track)*sand*(clamp(rut/ASIDE*.5,-.22,.22)+lean*(.30+.85*shown)+(texture2D(clumps,world*.27).rg-.5)*.07);`
          :'tilt+=(1.-track)*sand*lean*(.25+.75*shown);'}
        }
        ${ultra?'slope+=tilt;':''}
`,VERGE=`
      vec2 lean1;vec4 heap=pebbles(world,gx,gy,lean1);
      float shown1=smoothstep(.22,.52,heap.z+ragged*.35);
      bed=mix(bed,mix(vec3(.37,.355,.33),vec3(.76,.725,.66),heap.w),shown1*.66)*(.80+.20*smoothstep(0.,.3,heap.z));
      // The broken edge of the asphalt stands over it and throws a thin shade.
      color*=1.-.30*smoothstep(.05,.45,bank)*(1.-smoothstep(.45,.95,bank));
      slope=mix(slope,lean1*(.35+.8*shown1),bank);
`,CRUMBS=`
      vec4 crumb=texture2DGradEXT(grit,world*.23,gx*.23,gy*.23);
      earth*=1.+(crumb.r-.5)*.62;
      slope+=grass*smoothstep(.3,.8,worn)*((crumb.gb-.5)*.75+(texture2D(clumps,world*.41).rg-.5)*.10);
`,PAVING=winter?'':`
 // Seven interlocking blocks across the photo. Keep the same pitch and
 // mip level through the transition to the detailed roundabout surface.
 vec4 pavingSample(vec2 p,vec2 gx,vec2 gy){
  const float scale=.56;
  vec4 slab=texture2DGradEXT(cobble,p*scale,gx*scale,gy*scale);
  ${ultra?'':'slab.rgb*=.55+.45*smoothstep(.20,.36,slab.g);'}
  return slab;
 }
`,PAVING_RELIEF=winter?'':`
 // Block paving, see blocks(). One block is browner than the next. Sand lies in the joints, and moss where few people walk.
 vec3 pavers(vec2 p,vec2 gx,vec2 gy,float clay,float chips,float mottling,out vec2 lean){
  vec4 slab=pavingSample(p,gx,gy);
  float joint=1.-smoothstep(.08,.38,slab.a);
  vec3 c=slab.r*mix(vec3(1.585,1.55,1.475),vec3(1.60,1.12,.96),clay)+(slab.a-.62)*vec3(.075,.010,-.055)*(1.-joint);
  c*=.95+chips*.42+mottling*.45;
  float moss=smoothstep(.52,.86,texture2D(clumps,p*.053).g+(texture2D(clumps,p.yx*.9).r-.5)*.25);
  vec3 seam=mix(vec3(.27,.25,.22),vec3(.20,.22,.15),moss)*(.86+chips*.9);
  lean=(slab.gb-.5)*1.15+(texture2D(clumps,p*.21).rg-.5)*.028;
  return mix(c,seam,joint*.86);
 }
`,PEBBLES=winter?'':`
 // Stones of the gravel, see gravelStones: slope, height and shade. A turned, larger copy hides the repeat.
 vec4 pebbles(vec2 p,vec2 gx,vec2 gy,out vec2 lean){
  const float K=.52;const mat2 spin=mat2(.305,.230,-.230,.305); // finer than on the track of Līgo
  float swap=smoothstep(.44,.56,texture2D(clumps,p*.057).g);
  // Outside the blend only one layer contributes. Both use explicit gradients.
  ${plus?`vec4 a=vec4(0.),b=vec4(0.);
  if(swap<1.)a=texture2DGradEXT(stones,p*K,gx*K,gy*K);
  if(swap>0.)b=texture2DGradEXT(stones,spin*p,spin*gx,spin*gy);`:
  'vec4 a=texture2DGradEXT(stones,p*K,gx*K,gy*K),b=texture2DGradEXT(stones,spin*p,spin*gx,spin*gy);'}
  lean=mix(a.rg-.5,(b.rg-.5)*mat2(.8,.6,-.6,.8),swap);
  return mix(a,b,swap);
 }
`;
// How long a pixel is on the ground, and what follows from it. Most of a frame goes into the pictures of this shader, and seen from
// the side every look at one of them costs up to four, with ultra sixteen. Chips and blades are worth that only while they can
// be told apart. Farther away their picture is one even colour, the very number that is taken off it here, so it is not read at all.
const FOOTPRINT=`
    vec2 stepX=dFdx(world),stepY=dFdy(world);
    float stepA=dot(stepX,stepX),stepB=dot(stepY,stepY),longest=max(stepA,stepB);
    float chipped=1.-smoothstep(.15,.35,sqrt(longest)),bladed=1.-smoothstep(.7,1.4,sqrt(longest));
    // In the paint of a car nobody can tell one stone from the next either: there everything is as in the distance.
    bool seen=inPaint<.5;if(!seen)chipped=bladed=0.;
    // Broad patches need no more than one look, at this level: log2 of metres.
    float coarser=.5*log2(max(max(min(stepA,stepB),longest*.25),1e-12));
`;
/** Lets the broad patches of `code` take the cheap look: every picture that lies larger than two metres. */
const broadly=code=>code.replace(/texture2D\((asphalt|dirt),(world(?:\.yx)?)\*(\.\d+)\)/g,(all,name,at,k)=>+k>.5?all:
 `textureLod(${name},${at}*${k},coarser+log2(float(textureSize(${name},0).x))+${Math.log2(k).toFixed(3)})`);
// Every layer is read only where it is visible. Explicit gradients keep the
// mipmaps right inside the branches.
const SUMMER=`
    float patina=0.;
    #ifndef AT_GATE
    if(!lawnOnly) // round the gate the slope of the grass wants it, see asphaltDetail
    #endif
    patina=(texture2D(dirt,world*.064).g-.345)*2.;
    vec2 gx=dFdx(world),gy=dFdy(world);
    // Stone chips in the binder are much smaller than the broad bands
    // left by tyres. Filter both in world space even at a grazing angle.
    float road=(1.-grass)*(1.-field)*(1.-wet)*(1.-stone)*(1.-sand);
    float granules=0.,chips=0.,relief=0.;
    vec2 tilt=vec2(0.);
    color=paint+grain*.21+mottling*.30+patina*.13;
    ${ultra?FINE_ROAD:''}
    if(road>.004||sand>.004||stone>.004){
      if(chipped>0.)granules=(texture2DGradEXT(asphalt,world*.88,gx*.88,gy*.88).g-.312)*chipped;
      ${ultra?STONES:`if(chipped>0.){
      chips=(texture2DGradEXT(grit,world*1.12,gx*1.12,gy*1.12).r-.5)*1.65;
      ${light||medium?'':`// A coarser cut turned across the first, so that their repeats never line up.
      const mat2 turn=mat2(.48,.34,-.34,.48);
      chips+=.88*(texture2DGradEXT(grit,turn*world,turn*gx,turn*gy).r-.5);`}
      chips*=chipped;}
      color+=granules*.29+chips*.149;`}
      // Dust clings to the low spots. Newer, darker repairs retain a
      // cooler tint than the sun-bleached aggregate on older streets.
      color+=vec3(.011,.005,-.004)*smoothstep(.38,.57,paint.r+patina*.45);
      // Each stretch was laid in another year: cooler and darker, or bleached.
      float batch=(texture2D(clumps,world*.0093).g-.5)*.15+(texture2D(clumps,world.yx*.0217).r-.5)*.10;
      float tone=dot(color,vec3(.34,.5,.16));
      color=mix(color,vec3(tone)*${ultra?'vec3(.953,.950,.943),.78':'vec3(1.004,1.,.988),.62'}*road)*(1.+batch*road);
      ${ultra?WORN:'relief=granules*2.1+chips*.8;'}
      if(stone>.004){
        ${ultra?PAVERS:`vec3 blocks=pavingSample(world,gx,gy).rgb;
        float clay=smoothstep(.148,.185,paint.r-paint.b);
        blocks*=mix(vec3(1.45,1.55,1.67),vec3(1.46,1.12,1.09),clay);
        color=mix(color,blocks+mottling*.31+granules*.51,stone);
        relief=mix(relief,blocks.g*1.6,stone);`}
      }
      if(sand>.004){
        vec3 gravel=texture2DGradEXT(dirt,world*.245,gx*.245,gy*.245).rgb;
        vec3 dust=vec3(.565,.537,.49)+(gravel.g-.345)*.95+mottling*.42+grain*.45;
        dust+=.78*(paint.r-.72)+chips*.19;
        // The Līgo track is painted redder than any other gravel.
        float track=smoothstep(.167,.202,paint.r-paint.g);
        dust=mix(dust,gravel*vec3(1.17,1.49,1.86),.25);
        if(track>.004){
          ${gravelColour(W)}
          dust=mix(dust,clay,track);
        }
        ${light||medium?'':GRAVEL}
        color=mix(color,dust,sand);
      }
    }
    // Between the asphalt and the lawn lie loose chips, sand and dust. The
    // tufts and the broken asphalt both end where the noise lets them.
    float pale=smoothstep(.57,.62,paint.r)*(1.-smoothstep(0.,.03,paint.g-paint.r))*(1.-smoothstep(.045,.075,paint.r-paint.g))*(1.-ocher); // the joint with paving stays clean
    float bank=(1.-pale)*smoothstep(.052,.088,chroma+ragged*.05+1.6*max(0.,paint.r-paint.g-.035))*(1.-grass)*(1.-field)*(1.-sand)*(1.-stone)*(1.-wet);
    if(bank>.004){
      vec3 loose=texture2DGradEXT(dirt,world*.37,gx*.37,gy*.37).rgb;
      vec3 bed=mix(vec3(.455,.437,.405),vec3(.54,.515,.458),smoothstep(-.2,.24,ragged+patina));
      bed+=(loose.g-.345)*1.05+chips*.26+granules*.3+mottling*.2;
      ${ultra?VERGE:''}
      color=mix(color,bed,bank);
      road*=1.-bank;
    }
    if(grass>.004||field>.004){
     // LĢIA sixth flight cycle. Preserve mapped surfaces and the close-up
     // grass blades while taking the variation between plots from the air.
     vec2 uv=${onPhoto('world.x','world.y')};
     vec3 aerial=texture2DGradEXT(photo,uv,${photoStep}).rgb;
     vec3 local=clamp((aerial-vec3(.18,.20,.25))*1.28+vec3(.24,.34,.12),.10,.83);
     if(grass>.004){
      // Blades seen from above, as a share of their average colour. A second,
      // turned and larger copy takes over in patches and hides the repeat.
      vec3 sward=vec3(.36,.42,.20);
      if(bladed>0.){
       ${light?'vec3 blades=texture2DGradEXT(lawn,world*.417,gx*.417,gy*.417).rgb;':`float other=smoothstep(.42,.58,texture2DGradEXT(clumps,world*.031,gx*.031,gy*.031).r);vec3 blades=vec3(0.);
       if(other<1.)blades=texture2DGradEXT(lawn,world*.417,gx*.417,gy*.417).rgb*(1.-other);
       if(other>0.){const mat2 turned=mat2(.186,.127,-.127,.186);blades+=texture2DGradEXT(lawn,turned*world,turned*gx,turned*gy).rgb*other;}`}
       sward=mix(sward,blades,bladed);
      }
      sward/=vec3(.36,.42,.20);
      float height=dot(sward,vec3(.3,.6,.1))-1.;
      vec3 meadow=lawnColour(world,aerial)+.30*(paint-vec3(.62,.72,.36));
      meadow*=mix(vec3(1.),sward,.9);
      meadow+=grain*.10;
      // Earth shows between the tufts first: where it is worn thin, seen from
      // the air, and along hard edges, so the lawn ends in tufts, not in a blur.
      float worn=max(lawnBare(aerial)*.55,1.-smoothstep(.022,.082,paint.g-paint.r));
      // On a whole lawn even the greatest noise lets none of it through.
      float open_=worn-.5-height*.5;
      if(open_>-.385${ultra?'||worn>.3':''}){
       if(lawnOnly)patina=(texture2D(dirt,world*.064).g-.345)*2.;
       vec3 earth=vec3(.435,.41,.335)+patina*.4+grain*.6+height*.10;
       ${ultra?CRUMBS:''}
       meadow=mix(meadow,earth,smoothstep(-.16,.16,open_+(texture2D(clumps,world*.063).g-.5)*.45)*.78);
      }
      color=mix(color,meadow,grass);
     }
     // Ocher fields have a different hue than pale paving, even when their
     // red values match. Water uses the same grain in world units on all tiles.
     color=mix(color,mix(paint,local,.63)+patina*.58+grain*.36,field);
    }
    // Short, wind-stretched ripples. Use the same derivatives at the
    // waterline as out on the pond to avoid glitter at grazing angles.
    float ripple=0.;
    if(wet>.004){
      vec2 scale=vec2(.036,.265);
      ripple=texture2DGradEXT(asphalt,world*scale,gx*scale,gy*scale).g-.312;
      vec3 water=vec3(.205,.27,.217)+mottling*.46+ripple*.56;
      ${hollow?`// The water itself lies in water.js. Here is its bank: sod, then mud with stones, darker where it is wet.
      vec3 loose=texture2DGradEXT(dirt,world*.31,gx*.31,gy*.31).rgb,sod=texture2DGradEXT(lawn,world*.417,gx*.417,gy*.417).rgb/vec3(.36,.42,.20);
      float above=vBank-1.+(texture2D(clumps,world*.19).r-.5)*.13+(loose.g-.345)*.22;
      water=mix(vec3(.300,.262,.196),vec3(.455,.405,.315),smoothstep(.0,.20,above))+(loose.g-.345)*.95+mottling*.22;
      water=mix(water,grassTint(vec3(${december?'.345,.325,.215':'.338,.385,.186'}))*sod+mottling*.10,smoothstep(.10,.24,above));`:''}
      color=mix(color,water,wet);
    }
`;
// The same ground for the weakest phones: every material is one picture, and what a pixel does not show is not read.
// The broad patches of light and dark come from one look at the noise instead of eight.
const PLAIN=`
    float road=(1.-grass)*(1.-field)*(1.-wet)*(1.-stone)*(1.-sand);
    float granules=0.,chips=0.,patina=mottling*.5,bank=0.;
    vec2 gx=dFdx(world),gy=dFdy(world);
    color=paint+mottling*.30+grain*.21;
    if(road>.004||sand>.004||stone>.004){
      if(chipped>0.)granules=(texture2DGradEXT(asphalt,world*.88,gx*.88,gy*.88).g-.312)*chipped;
      color+=granules*.42;
      color=mix(color,vec3(dot(color,vec3(.34,.5,.16)))*vec3(1.004,1.,.988),.62*road)*(1.+grain*.35*road);
      if(stone>.004){
        vec3 blocks=pavingSample(world,gx,gy).rgb*mix(vec3(1.45,1.55,1.67),vec3(1.46,1.12,1.09),smoothstep(.148,.185,paint.r-paint.b));
        color=mix(color,blocks+mottling*.31+granules*.3,stone);
      }
      if(sand>.004){
        vec3 gravel=texture2DGradEXT(dirt,world*.245,gx*.245,gy*.245).rgb;
        vec3 dust=mix(vec3(.565,.537,.49)+(gravel.g-.345)*.95+mottling*.42+.78*(paint.r-.72),gravel*vec3(1.17,1.49,1.86),.25);
        float track=smoothstep(.167,.202,paint.r-paint.g);
        if(track>.004){
          ${gravelColour(W,true)}
          dust=mix(dust,clay,track);
        }
        color=mix(color,dust,sand);
      }
    }
    // Dust and sand between the asphalt and the lawn.
    float pale=smoothstep(.57,.62,paint.r)*(1.-smoothstep(0.,.03,paint.g-paint.r))*(1.-smoothstep(.045,.075,paint.r-paint.g))*(1.-ocher);
    bank=(1.-pale)*smoothstep(.052,.088,paint.g-paint.b+(tufts.g-.5)*.03+1.6*max(0.,paint.r-paint.g-.035))*(1.-grass)*(1.-field)*(1.-sand)*(1.-stone)*(1.-wet);
    color=mix(color,vec3(.495,.475,.43)+mottling*.4+granules*.6,bank);
    if(grass>.004||field>.004){
     vec3 aerial=texture2DGradEXT(photo,${onPhoto('world.x','world.y')},${photoStep}).rgb;
     vec3 local=clamp((aerial-vec3(.18,.20,.25))*1.28+vec3(.24,.34,.12),.10,.83);
     if(grass>.004){
      vec3 sward=vec3(1.);
      if(bladed>0.)sward=mix(sward,texture2DGradEXT(lawn,world*.417,gx*.417,gy*.417).rgb/vec3(.36,.42,.20),bladed);
      vec3 meadow=mix(vec3(.372,.408,.232),local*vec3(.95,.90,.89),.45);
      meadow=mix(meadow,vec3(.545,.505,.345),clamp(tufts.r*1.4-.72,0.,.38));
      meadow=mix(meadow,vec3(.272,.338,.188),clamp(.62-tufts.r*1.5,0.,.38));
      meadow=(grassTint(meadow)*.87+.30*(paint-vec3(.62,.72,.36)))*mix(vec3(1.),sward,.9);
      float worn=max(lawnBare(aerial)*.55,1.-smoothstep(.022,.082,paint.g-paint.r));
      meadow=mix(meadow,vec3(.435,.41,.335),smoothstep(-.16,.16,worn-.5)*.78);
      color=mix(color,meadow,grass);
     }
     color=mix(color,mix(paint,local,.63)+patina*.58,field);
    }
    float ripple=0.;
    if(wet>.004){
      vec2 scale=vec2(.036,.265);
      ripple=texture2DGradEXT(asphalt,world*scale,gx*scale,gy*scale).g-.312;
      color=mix(color,vec3(.205,.27,.217)+mottling*.46+ripple*.56,wet);
    }
`;
/** Every picture of `code` gets one look at the level its pixel needs, not one along each half of it, see picture-level.js.
 * The bricks and the water keep theirs: they lie in lines and would blur or glitter. */
const onceOver=code=>{
 let found=0;const look=(name,at,scale)=>(found++,`textureLod(${name},${at},coarser+log2(float(textureSize(${name},0).x))+${Math.log2(scale).toFixed(3)})`);
 code=code.replace(/texture2DGradEXT\((asphalt|lawn|dirt),world\*(\.\d+),gx\*\2,gy\*\2\)/g,(all,name,k)=>look(name,'world*'+k,+k));
 const place=onPhoto('world.x','world.y');code=code.replace(`texture2DGradEXT(photo,${place},${photoStep})`,()=>look('photo',place,1/photoWide));
 if(found!==4)console.error('ground.js: the plain ground has changed, onceOver() no longer finds its pictures');
 return code;
};
const EDGED=`
    vec4 tufts=texture2D(clumps,world*.047);
    float grass=smoothstep(.022,.050,paint.g-paint.r+(tufts.g-.5)*.03*smoothstep(.04,.12,paint.g-paint.b));
    bool lawnOnly=grass>=1.&&paint.b-paint.r<.078;
`;
const plain=frugal&&!winter;
// The painted edges are as straight as the map. Look a hand's width aside for
// dust and grass and let them creep over the asphalt, never the other way, so
// that kerbs, gutters and painted lines keep their shape.
// Most of the ground is lawn, where nothing of this shows. `lawnOnly` is grass and nothing else, whatever the noise says: what
// belongs to the hard surfaces would be covered by the grass in the end, so it is not even read there.
const RAGGED=`
    vec4 tufts=texture2D(clumps,world*.137),fine=vec4(.5);
    float edgy=smoothstep(.04,.12,paint.g-paint.b)*(1.-smoothstep(.66,.70,paint.r)*step(paint.g,paint.r));
    bool lawnOnly=paint.g-paint.b>=.045&&paint.b-paint.r<.078&&paint.g-paint.r+((tufts.g-.5)*.55-.375)*.085*edgy>.050;
    if(seen&&!lawnOnly)fine=textureLod(clumps,world.yx*.71,.5*log2(max(longest,1e-12))+${Math.log2(128*.71).toFixed(3)});
    if(seen&&paint.g-paint.b<.045){
      vec2 aside=(tufts.rg-.5)*.95+(fine.gr-.5)*.55;
      aside*=min(1.,.27/max(length(aside),1e-4)); // less than a gutter
      vec3 beside=textureLod(map,vMapUv+aside/${W}.,coarser+log2(float(textureSize(map,0).x)/${W}.)).rgb;
      paint=mix(paint,beside,smoothstep(.06,.10,beside.g-beside.b)*(1.-smoothstep(.022,.045,paint.g-paint.b))
        *(1.-smoothstep(.57,.62,beside.r)*(1.-smoothstep(0.,.03,beside.g-beside.r))*(1.-smoothstep(.09,.12,beside.r-beside.g))));
    }
    float chroma=paint.g-paint.b,ragged=(tufts.g-.5)*.55+(fine.r-.5)*.75;
    float grass=smoothstep(.022,.050,paint.g-paint.r+ragged*.085*smoothstep(.04,.12,chroma)
      *(1.-smoothstep(.66,.70,paint.r)*step(paint.g,paint.r)));
`;
// Asphalt is not equally matt everywhere. Binder shines through in the wheel
// tracks and in fresh repairs, both of which are painted darker. Low light from
// the far side glances off it, and so do headlights and street lamps.
const GLANCE=`
    float glossy=road*(1.-bank)*(1.-nightState[${RAIN}].y); // a wet road mirrors instead, see rain.js
    if(glossy>.004)glossy*=clamp(${ultra?'.30+(.545-paint.r)*2.6+.42*trodden+.45*damp-.16*coarse':'.42+(.545-paint.r)*5.'}${plus?'+burnish':''}+mottling*.9+(textureLod(clumps,world*.043,coarser+${Math.log2(128*.043).toFixed(3)}).r-.5)*.7,.08,1.);
    float pavers=stone*.30*(1.-nightState[${RAIN}].y);
    #if NUM_DIR_LIGHTS > 0
    if(glossy+pavers>.02){
      float polish=glossy+pavers,sharp=mix(9.,34.,polish);
      vec3 sun=directionalLights[0].direction,midway=normalize(sun+geometryViewDir),rough=geometryNormal;
      ${light||ultra?'':`// The stones stand a little proud of the binder. Mipmaps flatten them with distance.
      vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
      vec2 rise=vec2(dFdx(relief),dFdy(relief));
      vec3 u=cross(py,geometryNormal),v=cross(geometryNormal,px);float area=dot(px,u);
      rough=normalize(abs(area)*geometryNormal-sign(area)*(rise.x*u+rise.y*v)*.011*smoothstep(30.,6.,length(vViewPosition)));
      float level=max(.05,dot(geometryNormal,sun));
      reflectedLight.directDiffuse*=clamp(1.+(dot(rough,sun)-dot(geometryNormal,sun))/level*.55,.62,1.38);`}
      // How much of the sun reached this point is read back from the light it left.
      vec3 full=directionalLights[0].color*max(0.,dot(geometryNormal,sun))*BRDF_Lambert(material.diffuseColor);
      float lit=clamp(dot(reflectedLight.directDiffuse,vec3(1.))/max(1e-4,dot(full,vec3(1.))),0.,1.);
      ${ultra?`// Smoother where it is polished. In the distance the stones lie flat, but the surface stays as rough as it is.
      float dull=mix(.84,.63,polish)+.06*smoothstep(8.,60.,length(vViewPosition));
      vec3 shine=directionalLights[0].color;
      reflectedLight.directDiffuse+=glint(rough,geometryViewDir,sun,dull,mix(shine,vec3(dot(shine,vec3(.3,.6,.1))),.45))*lit*(.24+.36*polish);`
      :`float graze=pow(1.-max(0.,dot(geometryViewDir,midway)),5.);
      reflectedLight.directDiffuse+=directionalLights[0].color*lit*polish*(.04+.96*graze)
        *(sharp+8.)*.04*pow(max(0.,dot(rough,midway)),sharp)*max(0.,dot(geometryNormal,sun));`}
      if(nightState[0].x>0.){
        vec3 spot=vec3(world.x,(cameraPosition-vViewPosition*mat3(viewMatrix)).y,world.y),from=normalize(cameraPosition-spot);
        ${ultra?'reflectedLight.directDiffuse+=nightGloss(spot,from,normalize(rough*mat3(viewMatrix)),polish);':`float flat_=pow(1.-clamp(from.y,0.,1.),4.);
        // The lamp map brightens towards the nearest lamp: seen against it the road gleams.
        float here=lampsAt(spot);
        if(here>.002){
          vec2 way=vec2(lampsAt(spot+vec3(1.6,0.,0.)),lampsAt(spot+vec3(0.,0.,1.6)))-here;
          float against=max(0.,-dot(normalize(from.xz),way/max(length(way),1e-4)));
          reflectedLight.directDiffuse+=vec3(1.,.64,.32)*here*polish*flat_*against*against*1.1;
        }
        // Oncoming headlights draw a streak towards the eye.
        int cars=int(nightState[0].y);
        for(int i=1;i<${pick(2,2,3)};i++){
          if(i>=cars)break;
          float e=headlight(spot,i);
          if(e>.002){
            vec3 h=normalize(normalize(nightState[3+i*2].xyz-spot)+from);
            reflectedLight.directDiffuse+=vec3(1.,.94,.82)*e*polish*(.05+flat_)*2.4*pow(max(0.,h.y),60.);
          }
        }`}
      }
    }
    #endif
    #ifdef USE_FOG
      reflectedLight.indirectDiffuse+=fogColor*cover*(glossy+pavers)*sheen*angle*.17;
    #endif
`;
// Cool grazing highlights on the damp asphalt. Each broken streak of
// colour points back to its shop entrance as the camera moves.
const DAMP=`
    float dampRoad=road+.13*stone;
    color=mix(color,mix(color,vec3(dot(color,vec3(.31,.52,.17))),.31)*vec3(.91,.89,.73),field);
    float gloss=smoothstep(-.17,.23,patina+mottling*.87+grain*.58);
    vec2 sight=cameraPosition.xz-world;
    float along=length(sight);
    vec2 ray=sight/max(.01,along);
    vec3 shine=vec3(.655,.65,.645)*smoothstep(0.,14.,along);
    color=mix(color,((.48*color+.37*paint)+shine*(.14+.15*gloss)*nightState[0].w)*mix(vec3(1.),vec3(1.04,1.,.945),nightState[0].w),dampRoad); // grey under the bluish light of the sky
    if(dampRoad>.02&&along<52.){
      for(int i=0;i<3;i++){
        vec2 d=world-(i==0?vec2(-148.7,-878.7):i==1?vec2(-174.8,-821.7):vec2(90.,-625.));
        float u=dot(d,ray);
        float off=dot(d,vec2(-ray.y,ray.x))+grain*2.7;
        float streak=(1.-smoothstep(.0,max(.1,1.4+.047*u),abs(off)))*smoothstep(.0,2.,u)*(1.-smoothstep(7.,23.,u));
        color+=dampRoad*streak*(.054+.255*gloss)*vec3(1.,i==0?.58:.095,.06);
      }
    }
`;
// Every tile has its own map and uniforms. The shader text is identical except at the Swedish gate.
const tileShaders=[];
// 1 while the ground is drawn for the mirror of the car, see street-mirror.js. Six more views of it cost as much as the picture itself.
const inPaint={value:0},forWhom=(renderer,scene,camera)=>{inPaint.value=camera.parent?.type==='CubeCamera'?1:0};
function surfaceShader(shader){
 Object.assign(shader.uniforms,uniforms,{inPaint},FROZEN&&iceMaps());
 const detail=!!this.defines.AT_GATE;
 if(detail)Object.assign(shader.uniforms,roadOverlay);
 const slot=detail?1:0,cached=tileShaders[slot],{vertexShader,fragmentShader}=shader;
 if(cached&&cached.vertexShader===vertexShader&&cached.fragmentShader===fragmentShader){
  shader.vertexShader=cached.vertex;shader.fragmentShader=cached.fragment;return;
 }
 shader.vertexShader='varying vec2 world;\n'+(hollow?'attribute float bank;varying float vBank;\n':'')+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n world=(modelMatrix*vec4(position,1.)).xz;'+(hollow?'vBank=bank;':''));
 shader.fragmentShader=(hollow?'varying float vBank;\n':'')+(detail?'uniform sampler2D junction;\n':'')+(winter?'':'uniform sampler2D grit,stones;\n')+'uniform float inPaint;uniform sampler2D asphalt,lawn,cobble,dirt,photo; varying vec2 world;\n'+(winter?(ultra?'uniform sampler2D grit,clumps;\n':'')+(FROZEN?iceDeclare:'')+groundSnowDeclare:lawnColour+lawnBare)+(light||medium?'':PEBBLES)+PAVING+(ultra?PAVING_RELIEF+glint:'')+shader.fragmentShader.replace('#include <map_fragment>',broadly(`${FOOTPRINT}
    vec4 terrain=texture2D(map,vMapUv);
    vec3 paint=terrain.rgb;
    ${winter?'float grass=smoothstep(.008,.064,paint.g-paint.r);':plain?EDGED:RAGGED}
    // Rubber is redder than the clay roads. Keep its pigment and the
    // fine grain of the hard surface, without the gravel or asphalt tint.
    float rubber=smoothstep(.30,.35,paint.r-paint.g);
    float sand=smoothstep(.094,.119,paint.r-paint.g)*(1.-rubber);
    // Warm light paving and neutral parking/forecourt asphalt have
    // similar luminance. Separate them by chroma before tiling pavers.
    // Where gravel blends into lawn the red and green cross, but blue stays low.
    float ocher=smoothstep(.225,.25,paint.r-paint.b);
    float stone=(1.-ocher)*smoothstep(.594,.695,paint.r)*(1.-smoothstep(.82,.9,paint.r))*smoothstep(.088,.125,paint.r-paint.b)*(1.-smoothstep(.04,.065,paint.r-paint.g));
    ${winter?'':`// The green of some lawns is as pale as paving. The grass hides those pavers, so they are neither read nor polished.
    if(grass>.9)stone=0.;`}
    float mottling=0.;
    ${winter?'if(grass<1.)':detail?'':'if(!lawnOnly)'}mottling=(texture2D(asphalt,world*.041).g-.312)*1.6;
    float grain=${plain?'(tufts.g-.5)*.16':'(texture2D(asphalt,world*.29).g-.312)*1.45'};
    float field=smoothstep(.22,.29,paint.g-paint.b)*smoothstep(.028,.052,paint.r-paint.g);
    float wet=smoothstep(.078,.145,paint.b-paint.r);
    ${hollow?`paint=mix(paint,vec3(${december?'.62,.66,.42':'.60,.73,.35'}),smoothstep(.09,.15,paint.g-paint.r)*smoothstep(-.15,-.03,paint.b-paint.r)); // no blue in the grass along the banks`:''}
    vec3 color=paint;
    ${winter?SNOW:plain?onceOver(PLAIN):SUMMER}
    ${winter||ultra?'':TRACKS}
    ${detail?asphaltDetail:''}
    ${winter?'':ASPHALT}
    ${december?DAMP:winter?'':`// Cool the sunlit asphalt without darkening chalk, kerbs or the night road.
    float binder=road*(1.-smoothstep(.56,.74,color.g))*(1.-nightState[0].x);
    color*=1.-vec3(.105,.078,.050)*binder;`}
    ${winter?'':'color=mix(color,paint+grain*.32+granules*.38+mottling*.21,rubber);'}
    diffuseColor.rgb*=pow(max(color,vec3(.02)),vec3(2.2));
 `));
 if(winter&&groundSnowNormal)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n'+groundSnowNormal);
 if(ultra)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=normalize(normal-(viewMatrix*vec4(slope.x,0.,slope.y,0.)).xyz);
 `);
 shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
    #include <aomap_fragment>
    // The alpha of each tile stores sky visibility independently of the
    // ground material, so a tree shadow cannot turn the road into lawn.
    float cover=terrain.a;
    reflectedLight.indirectDiffuse*=mix(vec3(.21,.24,.31),vec3(1.),cover);
    reflectedLight.directDiffuse*=mix(.72,1.,cover);
    ${winter?iceGloss+(FROZEN?iceShine:''):`
    float angle=1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.);
    float sheen=angle*angle*angle;
    reflectedLight.indirectDiffuse*=1.+sheen*road*vec3(.14,.20,.27);
    #ifdef USE_FOG
      ${hollow?'':'reflectedLight.indirectDiffuse+=fogColor*wet*cover*sheen*clamp(.17+1.6*ripple,.01,.46);'}
    #endif
    ${ultra||plain?'':gravelLight}
    ${plain?'':GLANCE}
    `}
 `);
 tileShaders[slot]={vertexShader,fragmentShader,vertex:shader.vertexShader,fragment:shader.fragmentShader};
}
function makeShade(){
 const stamp=document.createElement('canvas');
 stamp.width=stamp.height=128;
 const c=stamp.getContext('2d');
 const g=c.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'#000');g.addColorStop(.52,'#0008');g.addColorStop(1,'#0000');
 c.fillStyle=g;c.fillRect(0,0,128,128);
 return stamp;
}
// Small things on the ground, by tile. The town adds them after the first call for the lawns.
const standings=new Map();
let sorted=0;
function standingIn(X,Z){
 for(;sorted<obstacles.length;sorted++){
   const o=obstacles[sorted],{x,z,x2=x,z2=z}=o;
   if(!['hedge','fence','rail','lamp','sign'].includes(o.kind))continue;
   for(let i=Math.floor((Math.min(x,x2)-2)/W);i<=Math.floor((Math.max(x,x2)+2)/W);i++)
     for(let j=Math.floor((Math.min(z,z2)-2)/W);j<=Math.floor((Math.max(z,z2)+2)/W);j++){
       const id=key(i,j);
       if(!standings.has(id))standings.set(id,[]);
       standings.get(id).push(o);
     }
 }
 return standings.get(key(X,Z))||[];
}
// Plain tiles also tell where the lawns are: one pixel is half a metre. They are painted in
// ordinary memory, because reading from the graphics card makes the whole picture wait.
const MASK=320,lawns=!blade.light&&!blade.medium&&!winter;
/** Paints a tile at once. */
export const surface=(...a)=>whole(painting(...a));
function whole(work){for(;;){const {done,value}=work.next();if(done)return value}}
const detailSize=touch&&!fine.hd&&!fine.own?fine.pick(fine.poor?512:576,768,1536):fine.pick(768,1024,1536,2048);
const sizeOf=high=>high?detailSize:lawns?MASK:fine.pick(192,256,320);
/** The same a part at a time, so that no single frame waits for all of it. With a `pen` it is only written down, see ground-painter.js. */
function*painting(X,Z,high,stamp,pen=null,res=sizeOf(high)){
 const x=X*W,z=Z*W,canvas=pen?null:document.createElement('canvas');
 if(canvas)canvas.width=canvas.height=res;
 const c=pen||canvas.getContext('2d',{alpha:true,willReadFrequently:!high&&lawns});
 c.scale(res/W,res/W);c.translate(-x,-z);
 yield canvas; // see step()
 const {areas,streams,roads,buildings,trees,shrubs,walks,fences,wear,corners}=paintCells.get(key(X,Z))||empty;
 const path=pen?.path||(p=>{c.beginPath();for(let i=0;i<p.length;i++)c.lineTo(p[i][0],p[i][1])});
 const stroke=(color,width)=>{c.lineWidth=width;c.strokeStyle=color;c.stroke()};
 c.fillStyle='#a5ba64';c.fillRect(x,z,W,W);c.lineJoin=c.lineCap='round';
 for(const a of areas){
   if(winter&&a.p===quarry){
     // Green in the winter mask is undisturbed snow. A strong blue channel marks scraped ice.
     path(a.p);c.fillStyle=grass.grass;c.fill();
     path(iceLoop);c.closePath();stroke('#699abf',iceWidth);stroke('#467ead',iceWidth-1.6);
     continue;
   }
   path(a.p);c.fillStyle=grass[a.k]||'#98ae5d';c.fill();
   if(a.k==='water'&&!winter){
     c.closePath();stroke('#69794c',.76);stroke('#55736d',.29);
   }
 }
 yield;
 // Yards of the workshops, worn bare.
 for(const {rings,box} of worn)if(overlaps(box,x-1,z-1,x+W+1,z+W+1)){
   c.beginPath();for(const ring of rings){ring.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v));c.closePath()}
   // Blended straight into grass the edge would have the colour of red pavers.
   if(!winter)stroke('#8c8069',.42);c.fillStyle=winter?'#c9ced3':'#c6a68a';c.fill('evenodd');
   if(winter)continue;
   // Packed dark where lorries turn, pale and loose where nobody drives.
   const bare=(u,v)=>{for(let k=0;k<rings.length;k++)if(inside(u,v,rings[k])===!!k)return false;return true};
   for(let i=Math.max(Math.floor(x/7)-1,Math.floor((box[0]-9)/7));i<=Math.min((x+W)/7+1,box[2]/7);i++){
     for(let j=Math.max(Math.floor(z/7)-1,Math.floor((box[1]-4)/7));j<=Math.min((z+W)/7+1,(box[3]+4)/7);j++){
       const k=Math.sin(i*127.1+j*311.7)*43758.5,t=k-Math.floor(k),u=i*7+9*t,v=j*7+4*Math.sin(k),R=2+4.5*t;
       if(t<.3||!bare(u,v)||!bare(u+R,v)||!bare(u-R,v)||!bare(u,v+R)||!bare(u,v-R))continue;
       for(const r of [1,.7,.45]){c.beginPath();c.ellipse(u,v,R*r,(1+2.4*t)*r,k%3,0,Math.PI*2);c.fillStyle=t<.62?'#6e533a14':'#f3dcc418';c.fill()}
     }
     if(i%4===0)yield;
   }
 }
 function forecourt(p,fill){
   if(p.every(q=>q[0]<x-95||q[0]>x+W+95||q[1]<z-95||q[1]>z+W+95))return;
   path(p);c.closePath();c.fillStyle=fill;c.fill();
 }
 // Short furrows and the grass strip around a kitchen garden beside the
 // Smilšu iela stop. Paint both sides of the tile boundary in world metres.
 if(!winter&&x<1298&&x+W>1279&&z< -270&&z+W> -302){
   const row=(s,d)=>[1280.74+s+.176*d,-276.44+.158*s-d];
   forecourt([row(-.2,.3),row(8.7,0),row(8.9,20),row(-.1,19.7)],'#a58b73');
   for(let i=0;i<13;i++){
     const s=.68*i,begin=.2+.19*Math.sin(i*2.7),end=19.7+.28*Math.sin(i*1.6);
     path([row(s,begin),row(s+.04,10),row(s,end)]);stroke('#65523e94',.18);
     if(i%4===0)continue;
     path([row(s+.25,begin+.19),row(s+.21,end-.18)]);stroke(i%3?'#7b8b45':'#88914f',.21);
   }
 }
 // The winter shader lays snow on green by itself. Paving is trodden snow like the streets.
 for(const [p,fill,snow] of squares)forecourt(p,winter&&(snow||kindOf(fill)!==2&&'#c9ced3')||fill);
 yield;
 const junction=x<=-252&&x+W>=-350&&z<=112&&z+W>=37;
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
   path(r.p);
   if(r.w){
     stroke('#708d54',r.w+2.3);stroke('#64999d',r.w);
   }else{
     // Disused rail through the lawn at Aizputes 12. Grass has grown
     // back between the two rails, leaving a few exposed sleeper ends.
     if(!r.p.some(([u,v])=>Math.abs(u+190)<14&&Math.abs(v+609)<5)){
       // The rails were lifted long ago. Rusty ballast, with grass creeping in from both sides.
       stroke(winter?'#d3d8dc':'#8c8069',2.5);stroke(winter?'#c3c9ce':'#b08c74',2.1);
       if(!winter){for(const [w,dash] of [[.36,[.6,5.3,1.9,3.7,.1,4.3]],[.95,[.4,12.3,1.7,21.1,.1,8.3]]]){c.setLineDash(dash);stroke('#8c8069',w+.3);stroke('#8f9a58',w)}c.setLineDash([])}
       continue;
     }
     if(winter||!high)continue;
     c.lineCap='butt';
     for(let i=1;i<r.p.length;i++){
       const [start,b]=r.p[i-1],[u,v]=r.p[i];
       if(start===-189.91||u===-189.91)continue;
       const a=start===-185.28?-183.85:start,len=Math.hypot(u-a,v-b);
       if(len<.1||Math.max(a,u)<x-2||Math.min(a,u)>x+W+2||Math.max(b,v)<z-2||Math.min(b,v)>z+W+2)continue;
       c.save();c.translate(a,b);c.rotate(Math.atan2(v-b,u-a));
       c.fillStyle='#59493977';
       for(let d=.4;d<len;d+=.73)if(Math.sin(d*3.1)+Math.sin(d*.79)>.56)c.fillRect(d,-1.13,.19,2.26);
       c.fillStyle='#694e41';for(const side of [-1,1])c.fillRect(0,.76*side-.06,len,.12);
       c.restore();
     }
     c.lineCap='round';
   }
 }
 if(x<272&&x+W> -107&&z< -320&&z+W> -470)paintBaznicas(c,path,stroke,forecourt,high,winter);
 yield;
 // Workshop yards lie over the ditches, which pass below in pipes.
 for(const s of lots)forecourt(s.lot,winter?'#c9ced3':s===kings?'#c3b9a2':'#8b8984');
 for(const {p,w,kind,i} of town.frontPaths){
   // Baznīcas 4 has a short earthen path across the lawn in paintBaznicas.
   if(i===659613555)continue;
   const [[a,d]]=p;
   if(a<x-42||a>x+W+42||d<z-42||d>z+W+42)continue;
   c.lineCap='butt';path(p);if(!winter)stroke('#837d70',w+.19);
   if(kind==='drive'){
     stroke(i%2?'#92918a':'#ab8968',w);
     stroke('#c0b6925e',w*.45);
   }else stroke('#bab29d',w);
 }
 // Driveways and flower beds of yards.js, found after the town is built.
 const patches=top=>{for(const {p,box,fill,rim,over} of groundPatches)if(over===top&&overlaps(box,x-1,z-1,x+W+1,z+W+1)){
   path(p);c.closePath();if(rim&&!winter)stroke(rim,.22);c.fillStyle=winter?'#c9ced3':fill;c.fill();
 }};
 patches(false);
 c.lineCap='round';
 for(const b of town.buildings)if(b.path&&!b.approach){
   const [[a,d]]=b.path;
   if(a<x-42||a>x+W+42||d<z-42||d>z+W+42)continue;
   path(b.path);if(!winter)stroke('#847f6a',1.31);
   stroke(b.i%3?'#b4ab96':'#d7cdb5',1.15);
   if(!winter){path(b.path.slice(0,2));stroke('#aa9982',2.94)}
 }
 // At Galvenā iela the two verges have different widths. Carry the
 // paving across both up to the lowered sections of the footways.
 for(const [a,b,angle,w,left,right] of crossings){
   if(!left||a<x-10||a>x+W+10||b<z-10||b>z+W+10)continue;
   c.save();c.translate(a,b);c.rotate(angle);
   c.fillStyle='#857f73';c.fillRect(-w/2-left,-1.78,w+left+right,3.56);
   c.fillStyle='#bcb49f';c.fillRect(-w/2-left,-1.66,w+left+right,3.32);
   c.restore();
 }
 if(overlaps(airfieldBox,x-2,z-2,x+W+2,z+W+2))paintAirfield(c,path,stroke,high,winter);
 yield;
 // Underlay the raised paths at the same width, including where the
 // mapped footway had to be moved out of the carriageway.
 for(const {p} of walks){
   path(p);c.closePath();c.fillStyle='#c2baa4';c.fill();
 }
 // The edge of the asphalt round a corner, in the colours of the straight one.
 if(!winter)for(const {fill,look,kerb} of corners){
   path(fill());c.closePath();
   for(const [color,width] of kerb?[['#948d82',.48],['#a39b90',.31],['#77746e',.14]]
     :look.edge==='grass'?[['#776c5478',.26],['#8c8069c2',.085]]:[['#8278667e',.53],['#928376de',.28],['#746e63',.13]])stroke(color,width);
   if(kerb){c.fillStyle='#8f8b83';c.fill()}
 }
 if(!winter)for(const r of roads){
   path(r.p);
   if(r.w<2){stroke('#746e60',r.w+.17);continue}
   if(r.bridge&&r.name==='Aizputes iela')stroke('#a5a298',r.w+5.25);
   if(kerbed(r)){
     // Under all roads, so a side street always covers the gutter.
     stroke('#948d82',r.w+.48);stroke('#a39b90',r.w+.31);
     stroke('#77746e',r.w+.14);stroke('#8f8b83',r.w-.15);
   }else if(r.edge==='grass'){
     stroke('#776c5478',r.w+.26);stroke('#8c8069c2',r.w+.085);
   }else{
     stroke('#8278667e',r.w+.53);stroke('#928376de',r.w+.28);stroke('#746e63',r.w+.13);
   }
 }
 yield;
 paintWear(c,wear,path,stroke,true,high);
 for(const [p,fill] of squares)if(asphaltLots.includes(p))forecourt(p,winter?'#c9ced3':fill);
 yield;
 const asphalt=r=>winter?'#c9ced3':r.shade||(r.dirt?'#b9946e':r.name==='Galvenā iela'?'#96938e':r.name==='Aizputes iela'?'#989692':
   r.name==='Baznīcas iela'?'#a29e99':r.k==='residential'?'#898782':r.w<4?'#85837e':'#7a7a78');
 const round=()=>{for(const {fill,R,look,kerb} of corners){path(fill(kerb&&!winter?R+.18:R));c.closePath();c.fillStyle=asphalt(look);c.fill()}};
 // The owner's paving meets the asphalt without a kerb, so it covers the edges drawn above.
 const pave=list=>{for(const {rings,box} of list)if(overlaps(box,x-1,z-1,x+W+1,z+W+1)){
   c.beginPath();for(const ring of rings){ring.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v));c.closePath()}
   c.fillStyle=winter?'#c9ced3':'#898782';c.fill('evenodd');
 }};
 let rounded=false;
 for(const [n,r] of roads.entries()){
   // Over the footpaths, under the roads.
   if(!rounded&&r.w>=2){pave(paved);patches(true);round();rounded=true}
   path(r.p);
   if(r.w<2&&!r.paving){stroke(!winter&&r.dirt?'#ba9871':'#c5bca4',r.w);continue}
   if(r.flat)c.lineCap='butt'; // the red walk and the concrete end in a straight line
   stroke(asphalt(r),!winter&&kerbed(r)?r.w-.36:r.w);c.lineCap='round';
   const real=r.real||r.w;
   if(winter&&real>=3.4){
     // Two pressed wheel paths in each lane. A road in pieces gets them once, along its full line.
     if(r.whole){if(roads[n+1]?.whole===r.whole)continue;path(r.whole)}
     const lane=real>=5?real/4:0;
     // Keep green close to red (no lawn). The dip in green gives frost.js
     // the cross section of the many overlapping tracks in a lane.
     for(const span of lane?[2*lane+1.5,2*lane-1.5]:[1.5]){
       if(high&&!light&&!medium){
         stroke('#afb1b6',span+.94);stroke('#8c8e94',span+.44);
         stroke('#afb1b6',span-.44);
       }else stroke('#aaacb2',span+.94);
       stroke('#c8cacf',span-.94);
     }
     continue;
   }
 }
 if(!rounded)pave(paved);patches(true);
 yield;
 paintWear(c,wear,path,stroke,false,high);yield;
 if(roads.some(r=>r.clay))yield* paintLigo(c,path,stroke,high,winter,true);
 if(roads.some(r=>r.k==='raceway'))yield* paintLigo(c,path,stroke,high,winter);
 yield;
 pave(pavedOver);
 yield* paintYards(c,x,z,W,high,winter);
 const pulveris=overlaps(pulveraBounds,x-3,z-3,x+W+3,z+W+3);
 if(pulveris&&!winter)paintTracks(c,path,stroke,high);
 if(!winter&&x<=-160&&x+W>=-182&&z<=-706&&z+W>=-716){
   c.save();c.lineCap='butt';
   path([[-180,-706.8],[-161.5,-710.2],[-178.4,-712.9]]);
   stroke('#dedbd1b8',.17);
   for(let j=0;j<5;j++){
     const a=-176.8+j*2.35;
     path([[a,-707.88-j*.37],[a+1.83,-710.1],[a+.15,-712.02+j*.364]]);
     stroke('#e7e2d983',.31);
   }
   c.restore();
 }
 // Worn lines of the bays along the hedge at Peldu iela 3.
 if(!winter&&x<=-184&&x+W>=-188&&z<=-399&&z+W>=-418){
   c.save();c.lineCap='butt';
   for(let j=0;j<7;j++){path([[-187.1+.1*j,-399.6-3*j],[-184.4+.1*j,-399.6-3*j]]);stroke('#e6e2d6e0',.11)}
   c.restore();
 }
 if(!winter&&x<=-185&&x+W>=-191&&z<=-390&&z+W>=-401){
   c.save();c.translate(-190.13,-395.2);c.rotate(.057);c.lineCap='butt';
   for(let j=-2;j<=2;j++){
     path([[0,j*2.52],[5,j*2.52]]);stroke('#e0dbca',.095);
   }
   c.restore();
 }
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
 if(overlaps(trackBox,x-1,z-1,x+W+1,z+W+1))paintStadium(c,path,stroke,winter,high);
 if(hasDitch(x,z)){
   c.save();c.translate(getz.x,getz.z);c.rotate(getz.dir);
   // Damp grass in the bottom of the ditch and two short ruts.
   const g=c.createLinearGradient(-10,0,10,0);
   for(const [t,a] of [[0,0],[.24,.43],[.76,.43],[1,0]])g.addColorStop(t,'rgba(49,59,26,'+a+')');
   c.fillStyle=g;c.fillRect(-10,-2.16,20,1.08);
   c.strokeStyle=winter?'#616b7b88':'#59422b8c';c.lineWidth=.19;
   for(const side of [-.7,.7]){
     c.beginPath();c.moveTo(side,0);c.bezierCurveTo(side,1.3,side-.15,2.1,side-1.6,3.8);c.stroke();
   }
   c.restore();
 }
 yield;
 // Destination-out only reduces coverage. WebGL samples the straight
 // RGB values as before, and the spare alpha channel carries occlusion.
 c.globalCompositeOperation='destination-out';c.lineJoin=c.lineCap='round';
 function shade(p,width,closed=false){
   path(p);if(closed)c.closePath();
   stroke('#0002',4*width);stroke('#0003',2*width);stroke('#0005',.86*width);
 }
 for(const b of buildings)if(b.i!==kings.canopy)shade(b.p,2.2,true);
 if(pulveris)for(const p of yardWalls){
  shade(p,.62,true);path(p);c.fillStyle='#0009';c.fill();
 }
 if(overlaps(kingsBounds,x,z,x+W,z+W)){
   for(const p of kings.walls)shade(p,.64,true);
   // Reduced sky light under the canopy and the picnic shelter. The sun
   // shadow is cast separately, as on the rest of the town.
   for(const [u,v,r,opacity] of [[3,0,7,.54],[7,0,6,.47],[16.5,-22.6,4,.63]]){
     const [a,b]=spot(kings,u,v);
     c.globalAlpha=opacity;c.drawImage(stamp,a-r,b-r,2*r,2*r);
   }
   c.globalAlpha=1;
 }
 yield;
 for(const p of fences)shade(p,.38);
 // Whatever stands on the ground by itself: hedges, railings, signs and lamps.
 const standing=standingIn(X,Z);
 for(const [kind,width,color] of [['hedge',1.7,'#0002'],['hedge',1.05,'#0005'],['fence',.5,'#0002'],['fence',.2,'#0003'],['rail',.42,'#0002'],['rail',.18,'#0003']]){
   if(!high&&kind!=='hedge')break;
   c.beginPath();
   for(const o of standing)if(o.kind===kind&&o.x2!==undefined){c.moveTo(o.x,o.z);c.lineTo(o.x2,o.z2)}
   stroke(color,width);
 }
 for(const {p} of walks)shade(p,.25,true);
 yield;
 // Contact shade below the long seats and rear walls of the shelters.
 // Projected tree shadows still move across the paved boarding areas.
 for(const [a,b,u,v,w] of [
   [-302.23,153,-302.68,149.7,.64],[-281.6,173.7,-281.1,177,.64],
   [-217.6,-306.7,-216.9,-310.2,.79],[-198,-531.4,-198,-529.5,.4],
   [-198.6,-763.1,-198.6,-760.1,1.25],[465.5,-440.4,469,-441.1,.9],
   [1272,-273.5,1274.8,-270.9,1.19]
 ]){
   if(a>x-10&&a<x+W+10&&b>z-10&&b<z+W+10)shade([[a,b],[u,v]],w);
 }
 if(junction)for(const p of gateEdges)shade(p,.23);
 const shadow=pen?.shadow||((u,v,r,opacity)=>{
   c.globalAlpha=opacity;c.drawImage(stamp,u-r,v-r,2*r,2*r);
 });
 let n=0;
 for(const tree of trees){
    if(++n%40===0)yield;
    const [u,v,h]=tree,r=tree.crown?tree.crown[0]*.78:h*.52;
    shadow(u,v,r,.58);
    if(high)shadow(u,v,Math.min(1.7,h*.15),.88);
 }
 if(high)for(const o of standing)if((o.kind==='lamp'||o.kind==='sign')&&o.x2===undefined)shadow(o.x,o.z,(o.radius||.1)+.34,.72);
 for(const [u,v,,radius] of shrubs)shadow(u,v,radius*1.61,.84);
 if(hasDitch(x,z)){
   c.save();c.translate(getz.x,getz.z);c.rotate(getz.dir);
   c.scale(1.35,2.3);shadow(0,.06,1,.95);
   c.restore();
 }
 if(pen)return null;
 const tex=new T.CanvasTexture(canvas);tex.anisotropy=fine.pick(2,4,6,8);
 // The graphics card has it then, and the canvas of a detailed tile takes as much room again.
 if(high||touch&&!lawns)tex.onUpdate=()=>{tex.onUpdate=null;canvas.width=canvas.height=0};
 return tex;
}
let roadOverlay;
// Replace only the cells around the ditch. Sampling the same triangles on
// their borders keeps the road and the neighbouring terrain continuous.
function refineDitch(geo,x,z){
 const a=Math.round(getz.x/4)*4,b=Math.round(getz.z/4)*4,r=12;
 const p=geo.attributes.position,keep=[],indices=geo.index.array;
 for(let i=0;i<Math.min(indices.length,geo.drawRange.count);i+=6){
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
 if(geo.attributes.bank)patch.setAttribute('bank',new T.Float32BufferAttribute(new Float32Array(position.count).fill(3),1));
 return mergeGeometries([geo,patch]);
}
/** The ball around a mesh. three.js would ask for it in the very frame that shows the tile, one point after the other through its own vectors. */
function round(geo){
 const p=geo.attributes.position.array;let x=1/0,y=1/0,z=1/0,X=-1/0,Y=-1/0,Z=-1/0,far=0;
 for(let i=0;i<p.length;i+=3){x=Math.min(x,p[i]);X=Math.max(X,p[i]);y=Math.min(y,p[i+1]);Y=Math.max(Y,p[i+1]);z=Math.min(z,p[i+2]);Z=Math.max(Z,p[i+2])}
 x=(x+X)/2;y=(y+Y)/2;z=(z+Z)/2;
 for(let i=0;i<p.length;i+=3){const a=p[i]-x,b=p[i+1]-y,c=p[i+2]-z;far=Math.max(far,a*a+b*b+c*c)}
 geo.boundingSphere=new T.Sphere(new T.Vector3(x,y,z),Math.sqrt(far));
}
let flat; // the grid of every tile, before the heights
const FINE=9600,ROUGH=600; // corners of its triangles, 4 m and 16 m wide
/** Behind the 3200 triangles of the grid stand the 200 of a wider one, which `rough()` below shows in the haze. */
function grid(){
 const geo=new T.PlaneGeometry(W,W,40,40).rotateX(-Math.PI/2),list=[...geo.index.array];
 for(let j=0;j<40;j+=4)for(let i=0;i<40;i+=4){const a=j*41+i,b=a+164;list.push(a,b,a+4,b,b+4,a+4)}
 geo.setIndex(list);geo.setDrawRange(0,FINE);return geo;
}
// The noise of the puddles is the dearest part of a wet ground: only gravel asks it for its film, and a lawn, which has none, not at all.
const puddles={...groundWater,film:groundWater.film.replace(/sand\*mix\([^)]*\([^)]*\)\)/,all=>`(sand>.004?${all}:0.)`),pool:`(wetFilm>0.?${groundWater.pool}:0.)`};
/** The material of a tile. Those round the Swedish gate have a shader of their own. */
function surfaceOf(tex,gate){
 const mat=new T.MeshLambertMaterial({map:tex});mat.onBeforeCompile=surfaceShader;mat.customProgramCacheKey=()=>'ground-tile';mat.defines={NO_SNOW:1};
 mat.name=gate?'zeme pie vārtiem':'zeme'; // for hitch-count.js
 if(gate)mat.defines.AT_GATE=1;
 // The banks of a pond are wet, but nothing stands on them: the water itself lies in water.js.
 soak(mat,hollow?{...puddles,film:puddles.film.replace('+wet','+wet*.6'),pool:puddles.pool.replace('max(wet,','max(0.,')}:puddles);
 return mat;
}
/** The mesh of a tile, also a part at a time. */
function*tile(X,Z,high,tex){
 const x=X*W,z=Z*W,gate=!winter&&onJunction(x,z,W);
 if(gate)roadOverlay??={junction:{value:junctionTexture(town.roads)}};
 const mat=surfaceOf(tex,gate);
 const wet=yield* withWater(x,z,W),pool=wet?.water;let land=wet?.geo;
 if(!land){
   land=(flat??=grid()).clone();
   const {position:pos,normal}=land.attributes;
   // A ring of extra samples gives matching normals across shared edges.
   const h=new Float32Array(43*43);
   for(let j=0;j<43;j++){for(let i=0;i<43;i++)h[j*43+i]=H(x+(i-1)*4,z+(j-1)*4);if(j%6===5)yield}
   for(let j=0;j<41;j++)for(let i=0;i<41;i++){
     const k=(j+1)*43+i+1;
     pos.setY(j*41+i,h[k]);
     normal.setXYZ(j*41+i,h[k-1]-h[k+1],8,h[k-43]-h[k+43]);
   }
   land.normalizeNormals();
   yield;
 }
 if(hasDitch(x,z))land=refineDitch(land,x,z);
 round(land);const m=new T.Mesh(land,mat);
 if(pool){round(pool.geometry);pool.matrixAutoUpdate=false;m.add(pool)}
 m.position.set(x+W/2,0,z+W/2);m.updateMatrix();m.matrixAutoUpdate=false;m.receiveShadow=true;m.userData.high=high;m.onBeforeRender=forWhom;
 // No surface costs the card more. After the other solid things (0) and before the sky (1) it is worked out only where they leave it visible.
 m.renderOrder=.5;return m
}
export function ground(scene,compact=false){
 const tiles=new Map(),stamp=makeShade(),queue=[];
 // The largest shader of the game. He who begins far from the gate would otherwise wait for it on the way there.
 if(!winter&&!compact)scene.add(sample(surfaceOf(new T.DataTexture(new Uint8Array(4),1,1),true),'zeme pie vārtiem'));
 if(hollow&&!compact)scene.add(water.sample());
 let centerX,centerZ,px=Infinity,pz=Infinity;
 let soft=false,visiting=false;
 const NEAR=60**2; // around the garages: all that is seen from their forecourt
 let plans=winter?null:gradual(yardPlan());
 let job=null,rest=0; // a tile takes several frames: find the lawns, paint, show
 // The ground he sees, and the one the last jump has led to. A race that is begun again jumps back there, so it stays in memory:
 // painting it anew stopped the first frame and sent up to 90 megabytes to the graphics card at every start.
 let area=new Set(),home=area;
 // A 3 by 3 square of 160 m tiles covers the 135 m fallback view.
 const reach=compact?2:13,detail=compact?1:2;
 const resolution=high=>compact&&high?512:sizeOf(high);
 const painter=compact?null:groundPainter([stamp]),WAIT={}; // WAIT: nothing more to do in this frame
 function plan(a,b,x,z,jump){
   centerX=a;centerZ=b;
   queue.length=0;
   const needed=new Set();
   for(let i=a-3;i<=a+3;i++)for(let j=b-3;j<=b+3;j++){
     const d=(i-a)**2+(j-b)**2;
     if(d>reach)continue;
     const id=key(i,j),high=d<=detail;
     needed.add(id);
     const existing=tiles.get(id);
     if(existing&&!existing.parent)scene.add(existing); // it waited while he was in his garages
     if(existing?.userData.high===high||existing?.userData.high&&!touch&&home.has(id))continue;
     const dx=Math.max(0,Math.abs((i+.5)*W-x)-W*.5);
     const dz=Math.max(0,Math.abs((j+.5)*W-z)-W*.5);
     // Keep previous resolution visible until the replacement is ready.
     // Aim upgrades at the closest ground, and leave all downgrades for last.
     const priority=existing&&!high?2e6:dx*dx+dz*dz;
     // A hole ahead of the car is worse than ground that is not sharp yet, and plain ground is quickly there.
     queue.push({i,j,id,high,priority,turn:existing&&high?1e6+priority:priority});
   }
   queue.sort((a,b)=>b.turn-a.turn);
   area=needed;if(jump)home=area;
   for(const [id,m] of tiles)if(!needed.has(id)){
     scene.remove(m);
     if(visiting)continue;
     if(home.has(id)){
       // A phone has little memory: there only the plain ones wait.
       if(!touch||!m.userData.high)continue;
       if(m.userData.low){m.material.map.dispose();m.material.map=m.userData.low;m.userData.low=null;m.userData.high=false;continue}
     }
     m.userData.low?.dispose();m.material.map.dispose();m.material.dispose();m.geometry.dispose();m.children[0]?.geometry.dispose();
     tiles.delete(id);
   }
 }
 /** 1 on a lawn kept short, 2 on any other grass, false elsewhere, null while the detailed tile is not there yet. */
 function lawnAt(here){
   const x=here[0],z=here[1],i=Math.floor(x/W),j=Math.floor(z/W),m=tiles.get(key(i,j)),data=m?.userData.high&&m.userData.lawn;
   if(!data)return null;
   // The neighbours count too, which keeps the blades off kerbs and paving.
   const u=Math.floor((x/W-i)*MASK),v=Math.floor((z/W-j)*MASK),last=MASK-1;
   for(let n=0;n<5;n++){
     const a=n===1?Math.max(0,u-1):n===2?Math.min(last,u+1):u,b=n===3?Math.max(0,v-1):n===4?Math.min(last,v+1):v,k=(b*MASK+a)*4;
     if(data[k+1]-data[k]<=11||data[k+1]-data[k+2]<=24)return false;
   }
   // Parks, pitches and greens on the map are painted a stronger green than the rest.
   const k=(v*MASK+u)*4;
   return data[k+1]-data[k]>=31?1:2;
 }
 const pavement=sidewalks(scene),banks=reeds(scene),shore=shores(scene),dam=damWall(scene);
 gateKerbs(scene,footway());
 const stripes=!winter&&roadMarkings(scene,uniforms);
 const details=!winter&&!compact&&roadDetails(scene,town,seams);
 seams.length=0; // they lie in the meshes now, and there is only one town
 const field=blades(scene,lawnAt,uniforms,W);
 const verge=ditchGrass();
 scene.add(verge);
 update.grass=field.show;update.press=field.press;update.look=uniforms; // for marks.js
 /** While driving, a jump across the map paints the plain ground at once and the details over the next frames. */
 update.gently=value=>{soft=value};
 /** He looks into his garages and will be back in a moment: the ground he came from stays, and there only the nearest is painted at once. */
 update.visit=value=>{visiting=value};
 return update;
 /** What lies wholly behind the haze has one even colour, so nobody sees how wide its triangles are. The 25 m are for the camera behind the car. */
 function rough(x,z){
   const end=(scene.fog.far+25)**2;
   for(const m of tiles.values()){
     const range=m.geometry.drawRange;if(range.count===Infinity)continue; // with a pond or the ditch: not the common grid
     const far=Math.max(0,Math.abs(m.position.x-x)-W/2)**2+Math.max(0,Math.abs(m.position.z-z)-W/2)**2>end;
     range.start=far?FINE:0;range.count=far?ROUGH:FINE;
   }
 }
 /** Its parts are told apart, as each is slow for another reason, see docs/fps.md. */
 function update(x,z){
   if(scene.fog)rough(x,z);
   verge.visible=(x-getz.x)**2+(z-getz.z)**2<72**2;
   pavement(x,z);water.tick();perf.to('zeme, dīķi');digAhead(x,z,W);perf.to('ground.js');
   banks(x,z);shore(x,z);dam(x,z);
   if(!winter){stripes(x,z);if(details)details(x,z)}
   perf.to('zeme, zāle');field.update(x,z);perf.to('zeme, krāsošana');
   const a=Math.floor(x/W),b=Math.floor(z/W);
   const jump=(px-x)**2+(pz-z)**2>40**2;
   px=x;pz=z;
   if(a!==centerX||b!==centerZ)plan(a,b,x,z,jump&&!visiting);else if(jump&&!visiting)home=area;
   if(jump){
     if(job){const {i,j,id,high,priority}=job;drop();if(area.has(id)&&!queue.some(q=>q.id===id))queue.push({i,j,id,high,priority})}
     const later=[];
     while(queue.length){
       const q=queue.pop();
       if(visiting&&q.priority>NEAR){later.unshift(q);continue}
       if(soft&&q.high){if(!tiles.has(q.id))show({...q,high:false},surface(q.i,q.j,false,stamp));later.unshift(q);continue}
       findLawn(q);show(q,paint(q));
     }
     // Around the garages the far lawns come last of all.
     if(visiting)later.sort((a,b)=>(b.high&&b.priority>NEAR)-(a.high&&a.priority>NEAR)||b.priority-a.priority);
     queue.push(...later);
     return;
   }
   if(job){
     // The plan may have changed since the painting began, or he has turned away from it.
     if((job.i-centerX)**2+(job.j-centerZ)**2>(job.high?detail:reach))return drop();
     if(job.ready){show(job,job.tex,job.mesh);job=null;rest=1;return}
     // Some milliseconds in each frame, more for ground that is missing close by.
     const end=performance.now()+(job.priority<100**2&&!tiles.has(job.id)?7:2.5);
     while(step()&&!job.ready&&performance.now()<end);
     return;
   }
   if(rest-->0)return;
   if(!queue.length)return yards(x,z);
   const q=queue.at(-1);
   if(visiting&&q.high&&q.priority>NEAR)return;
   // Asked for once more while it was being painted.
   if(tiles.get(q.id)?.userData.high===q.high){queue.pop();return}
   // The plain tile comes first where the detailed one needs to know its lawns.
   if(q.high&&lawns&&!tiles.has(q.id)){begin({...q,high:false});return}
   if(findLawn(q)){rest=1;return}
   queue.pop();
   if(!q.high&&tiles.get(q.id)?.userData.low)show(q,paint(q));else begin(q);
 }
 /** Nothing to paint: the yards of Liepājas iela are drawn up before he comes near enough to see them. */
 function yards(x,z){
   if(!plans||(x+400)**2+(z+950)**2>1100**2)return;
   const ms=Math.min(1,left());if(ms>0&&plans.work(ms))plans=null;
 }
 function begin(q){perf.event('zeme sāk',q.id+(q.high?' smalki':''));job={...q,tex:null,mesh:null,ready:false,canvas:null};job.work=making(job)}
 /** Paints a tile and, where there is none yet, makes its mesh. */
 function*making(o){
   if(painter?.ready&&update.sheet){
     const far=o.far=painter.begin(sizeOf(o.high),!o.high&&lawns);
     yield* painting(o.i,o.j,o.high,stamp,far.pen);far.finish();
     perf.to('zeme, jauna tekstūra');const sheet=update.sheet(sizeOf(o.high),fine.pick(2,4,6,8));o.tex=sheet.map;perf.to('zeme, krāsošana');
     // The worker draws while the mesh is made.
     if(!tiles.has(o.id))o.mesh=yield* tile(o.i,o.j,o.high,o.tex);
     for(let last=false;!last&&!far.failed;){const strip=far.strip();if(strip){perf.to('zeme, josla kartei');sheet.put(strip);perf.to('zeme, krāsošana');last=strip.last;if(last){o.tex.userData.pixels=far.pixels;far.drop();return}}yield WAIT}
     // No answer: as without a worker.
     o.mesh?.geometry.dispose();o.mesh?.material.dispose();o.mesh?.children[0]?.geometry.dispose();o.tex.dispose();o.far=o.tex=o.mesh=null;
   }
   o.tex=yield* painting(o.i,o.j,o.high,stamp,null,resolution(o.high));yield;
   if(!tiles.has(o.id))o.mesh=yield* tile(o.i,o.j,o.high,o.tex);
 }
 /** False when the rest has to wait for the next frame. */
 function step(){
   const {done,value}=job.work.next();
   if(job.far){if(!job.tex)job.far.flush();job.ready=!!done;return value!==WAIT}
   if(value&&value!==WAIT)job.canvas=value;
   // A canvas only writes down what to draw and does it when somebody looks. One look after every part,
   // otherwise all of it is drawn in the single frame that hands the tile to the graphics card.
   if(!job.tex||!job.seen){job.seen=!!job.tex;if(lawns&&!job.high)job.canvas.getContext('2d').getImageData(0,0,1,1);else update.glance?.(job.canvas)}
   job.ready=!!done;return true;
 }
 function drop(){
   if(!job)return;
   job.far?.drop();job.tex?.dispose();
   if(job.mesh){job.mesh.geometry.dispose();job.mesh.material.dispose();job.mesh.children[0]?.geometry.dispose()}
   job=null;
 }
 /** Before a detailed tile: reads the plain one, painting it first where there is none. True when that took work. */
 function findLawn(q){
   if(!q.high||!lawns||tiles.get(q.id)?.userData.lawn)return false;
   if(!tiles.has(q.id))show({...q,high:false},surface(q.i,q.j,false,stamp));
   const m=tiles.get(q.id);
   const {map}=m.material;m.userData.lawn=map.userData.pixels||map.image.getContext('2d').getImageData(0,0,MASK,MASK).data;map.userData.pixels=null;
   return true;
 }
 /** The plain version of a tile is kept while the detailed one is shown. */
 function paint({i,j,id,high}){return !high&&tiles.get(id)?.userData.low||surface(i,j,high,stamp,null,resolution(high))}
 function show({i,j,id,high},tex,made=null){
   perf.event('zeme gatava',id+(high?' smalki':''));
   const mesh=tiles.get(id);
   if(mesh){
     const old=mesh.material.map;
     mesh.material.map=tex;
     mesh.userData.high=high;
     if(high&&!mesh.userData.low)mesh.userData.low=old;
     else if(old!==tex)old.dispose();
     if(!high)mesh.userData.low=null;
   }else{
     const m=made||whole(tile(i,j,high,tex));
     tiles.set(id,m);
     scene.add(m);
   }
 }
}
