import {perf} from './perf-log.js';
import {available,loadCar} from './car-assets.js';
import {within} from './own-error.js';
import * as T from 'three';
import {H,clamp,roadHeight} from './height.js';
import {schoolRoof,overSchool} from './school-roof.js';
import {aloft,mound} from './jump.js';
import {sinking} from './sink.js';
import {splashes} from './splash.js';
import {rollOver} from './roundabout.js';
import {terrainShadow} from './car.js';
import {stance} from './cushion.js';
import {scenicView} from './scenic.js';
import {car,specs,town,wrap,wheelGround,blocked,registerFences,trunks,wreck as wreckSolid} from './town.js';
import {ligoScene} from './ligo-scene.js';
import {airfieldYard} from './airfield-yard.js';
import {ground,ready} from './ground.js';
import {groundSheets} from './ground-painter.js';
import {garageStudio} from './garage-studio.js';
import {lights,skyTexture} from './light.js';
import {packNormals,slimTown,packSky,standStill} from './memory.js';
import {hazeEnd,sight} from './haze.js';
import {paging} from './paging.js';
import {bladeView} from './in-view.js';
import {isLandmark} from './landmarks.js';
import {landmarkOf} from './ahead.js';
import {carSteps} from './cars.js';
import {phoneFinish} from './car-finish.js';
import {atOnce,gradual,left} from './steps.js';
import {scuffPaint} from './scuffs.js';
import {cabinWork,later} from './cabin-finish.js';
import {quietShaders,shaderWork,compileParts,handedCount,handedWhose} from './shader-work.js';
import {samples} from './plain-car.js';
import {carDamage} from './car-damage.js';
import {breakableGlass} from './broken-glass.js';
import {sizeOf,wade} from './contact.js';
import {dimensions} from './vehicle-dimensions.js';
import {texturesReady} from './imported.js';
import {fineReady} from './fine.js';
import {winter} from './season.js';
import {xbox} from './xbox.js';
import {ios17} from './graphics-choice.js';
import {basicRenderer,simpleTree} from './basic-renderer.js';
import {gameContext,ownDepth} from './webgl.js';
import {basic,level,light,medium,pick,poor,thrifty,rememberSlow,slowWatch,unevenWatch,touch,ultra,plus,hd,apple,crisp,clear,climb,part} from './device.js';
const sharp=part('asums'),effected=!thrifty&&!part('efekti').own; // how fine the picture is, and whether it has contact shadows and glow
import {fade,haunt,peers} from './peers.js';
import {everyOutfit} from './outfits.js';
import {beamHaze} from './beam-haze.js';
import {lampGlass,nightDrive,setHour,sky} from './night.js';
import {markers} from './marker.js';
import {seatTray} from './egg-tray.js';
import {raceRings} from './race-rings.js';
import {PART,picturesIn} from './strips.js';
import {firstCount,firstDraws,firstLast,firstWatch,firstWhose} from './first-draws.js';
import {farCar} from './far-car.js';
import {streetFigure} from './street-folk.js';
import {workshops} from './workshops.js';
import {blockId} from './pulvera-yard.js';
import {kings} from './places.js';
import {tracks,spray,snowfall} from './snow.js';
import {drifts} from './drifts.js';
import {rainfall} from './rain.js';
import {storm} from './storm.js';
import {schoolyard} from './schoolyard.js';
import {decorations} from './holiday.js';
import {vegetation,treesAhead} from './trees.js';
import {props} from './props.js';
import {architecture,nearbyBuildings} from './buildings.js';
import {blocks,flats} from './flats.js';
import {centreBlocks,designs} from './centre-blocks.js';
import {shops} from './shops.js';
import {verges} from './verges.js';
import {parking} from './parking.js';
import {parked,strandedPose} from './parked.js';
import {yardE46} from './e46-yard.js';
import {fragments} from './debris.js';
import {towerFall} from './tower-fall.js';
import {crashView} from './crash-view.js';
import {leapView} from './leap-view.js';
import {attachPhotos,photoWalls} from './wall-photos.js';
import {exhaust} from './smoke.js';
import {flames} from './flames.js';
import {tyreSmoke} from './tyre-smoke.js';
import {marks as tyreMarks} from './marks.js';
import {policeLights} from './police-lights.js';
import {guide} from './guide.js';
import {yards as gardens} from './yards.js';
import {liepajasYards} from './liepajas-yards.js';
import {streetLife} from './street-life.js';
import {greenery} from './greenery.js';
import {braluKapi} from './bralu-kapi.js';
import {juduKapi} from './judu-kapi.js';
import {CALM,CLEAR,CRISP,effectSwitch,pictureFor,pictureQuality,viewShare} from './quality.js';
import {postEffects} from './post.js';
import {soften} from './post-fine.js';
import {passersBy} from './life-models.js';
import {outdoors} from './outdoors.js';
import {driftWalls} from './drift-walls.js';
import {driftCrowd} from './drift-crowd.js';
import {speedEnvelope,speedView} from './speed-view.js';
import {looker} from './look.js';
import {frameBudget,gpuFence,gpuSample} from './frame-budget.js';
import {streetMirror} from './street-mirror.js';
import {cabinMask} from './cabin-mask.js';
import {CABIN,LENS,ROAD,headMovement,lensAt,lookDown,onScreen,sharper,wideShare,HIGH} from './view-fit.js';
import {water} from './water.js';
import {gates} from './gates.js';
import {capField} from './cap.js';
import {caps} from './caps.js';

// How far the springs tremble on asphalt, gravel, grass and ice, in metres.
const SHAKE=[.003,.006,.015,.003];
export async function makeWorld(canvas,previewPaint,step,{reducedMotion=false,look:dressed=()=>({}),onHeavy=()=>{},onGlass}={}){
 // Whoever shows no loading bar only wants pictures, see tools/scenes.js: he never calls warm(), and the whole town stays in the memory.
 const lean=(light||touch)&&!!step;step??=()=>{};
 const bare=apple&&light,context=xbox||ios17||bare?gameContext(canvas,{antialias:!light&&!thrifty,xbox,depth:!bare}):null,shownBy=bare?ownDepth(context):null; // see ownDepth()
 const basicView=xbox&&!context;
 const renderer=basicView?basicRenderer(canvas):new T.WebGLRenderer({canvas,context,antialias:!light&&!thrifty,powerPreference:'high-performance'});
 if(shownBy){const draw=renderer.render;renderer.render=(scene,camera)=>{const last=!renderer.getRenderTarget();if(last)shownBy.fit();draw.call(renderer,scene,camera);if(last)shownBy.show()}}
 if(basicView)canvas=renderer.domElement;
 else{
  quietShaders(renderer.getContext());
  perf.attach(renderer,{count:firstCount,last:firstLast,whose:firstWhose,handed:handedCount,owner:handedWhose});
  renderer.debug.onShaderError=(gl,p,v,f)=>{throw Error('WebGLShader: '+gl.getShaderInfoLog(v)+' '+gl.getShaderInfoLog(f))};
 }
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.05,705);
 if(basicView)scene.fog=new T.Fog(0xc8d7dc,55,135);
 scene.matrixAutoUpdate=false; // it never moves, and otherwise every matrix below it is multiplied again in every frame
 // Of the 4000 things in the town a few hundred are shown, the rest is hidden or away (paging.js). Every picture and every shadow map went through
 // all of them. Now it is done once at the start of a picture, and three.js asks here for what is left (tools/three-caches.mjs). While somebody has
 // put other things into the scene, those count.
 const awake=[],standing=[],whole=scene.children;let turned=true,drawing=false;
 const turn=()=>{turned=true};scene.addEventListener('childadded',turn);scene.addEventListener('childremoved',turn);
 // The car reflection follows the main picture without a matrix update. Visibility may have
 // changed, but the list of loaded roots is valid until an object comes or goes.
 scene.awake=()=>scene.children!==whole?scene.children:drawing?standing:turned?whole:awake;
 scene.onAfterRender=()=>{drawing=false};
 // What is hidden finds its place when it is shown again. Hundreds of parts wait like that: workshops, other cars, people.
 scene.updateMatrixWorld=force=>{
  if(force||scene.children!==whole){drawing=false;const {children}=scene;for(let i=0;i<children.length;i++)if(children[i].visible||force)children[i].updateMatrixWorld(force);return}
  if(turned){turned=false;awake.length=0;for(const o of whole)if(o.layers.mask||o.children.length)awake.push(o)}
  let n=0;for(let i=0;i<awake.length;i++){const o=awake[i];if(o.visible){standing[n++]=o;o.updateMatrixWorld()}}
  standing.length=n;drawing=true;
 };
 if(!basicView){await ready();packSky(skyTexture())}
 const blind=basicView||!renderer.extensions.has('KHR_parallel_shader_compile'); // see fleet()
 // The hangar has lamps of its own, so a car needs its shaders twice. In Firefox errands() stopped the picture for each of them when he first stood still.
 const halls=blind&&!light&&!touch&&!xbox;
 // Where fleet() needs every model before the drive, let two arrive at a time while the town is built.
 if(blind&&!light&&!touch&&!xbox&&!navigator.connection?.saveData){
  const queue=Object.keys(specs).filter(kind=>!available(kind));
  async function fetchCars(){
   while(queue.length)try{await loadCar(queue.shift())}catch{} // fleet() can try again
  }
  void fetchCars();void fetchCars();
 }
 await step(.40);
 const woodland=basicView?undefined:treesAhead(town.trees,trunks);
 if(woodland)await step(.41);
 if(!basicView)attachPhotos(town);
 const inStrips=picturesIn(renderer);
 /** Sends every picture of these materials to the graphics card, one at a time, and large ones in strips while he drives. Most are only known to the shader: tyres, leaves, the light in a cabin. */
 function*upload(materials){
  const pictures=new Set(materials.flatMap(m=>[m.map,...Object.values(renderer.properties.get(m).uniforms||{}).map(u=>u?.value)]));
  for(const t of pictures)if(t?.isTexture&&t.image&&t.image.complete!==false&&!t.isRenderTargetTexture&&!t.isDepthTexture)yield* inStrips(t,easy()?PART:Infinity);
 }
 // False behind the loading screen, true once somebody is driving.
 let gentle=false,hidden=null;
 /** Behind the loading screen before a scene nobody sees the town, so it is not drawn and that time goes to the scene. `pictures`: the last ones before it begins are drawn again, see rehearse(). */
 let veiled=()=>false,pictures=false;
 /** One piece of work in a frame, except while the loading screen covers the change of his car, see hasten(). */
 const easy=()=>gentle&&!(change&&hidden?.());
 /** Cars for sale and those in his garages do not get their shaders now where each of them stops the picture, see rest(). */
 const postpone=({userData})=>!!userData?.sale&&firsts.slow&&!freely&&userData.sale!==atShop;
 const {all:drawAll,parts:drawParts,meet}=firstDraws({renderer,scene,camera,samples:light||thrifty?0:4,wait:postpone}),prepare=basicView?()=>()=>true:shaderWork({renderer,scene,camera,upload,meet,wait:postpone,driving:easy});
 prepare.slow=()=>firsts.slow;
 // Under the lamps of another scene the same car needs other shaders, and a picture of its own to draw first with them.
 if(!basicView)prepare.within=(scene,camera)=>shaderWork({renderer,scene,camera,upload,meet:firstDraws({renderer,scene,camera,samples:light||thrifty?0:4}).meet,driving:()=>gentle});
 const sites=[],excluded=new Set([kings.store,kings.canopy,blockId]);
 // Most of the town is merged into nameless meshes. Remember which module made each, for look().
 let tagged=0;const madeBy=new Map();
 const from=(file,made)=>{const first=tagged;for(;tagged<scene.children.length;tagged++)scene.children[tagged].userData.source='src/'+file+'.js';if(typeof made==='function')madeBy.set(made,file+'.js');early(scene.children.slice(first));return made};
 /** The browser builds the shaders of what already stands in the background, while the rest of the town is made. warm() only waits for what is left. */
 function early(things){
  if(basicView)return;
  const all={traverse:f=>{for(const o of things)o.traverse(f)},traverseVisible(){}}; // not a group: the lights would count twice
  if(ultra&&renderer.extensions.has('EXT_color_buffer_float'))all.traverse(o=>{for(const m of [].concat(o.material||[]))soften(m)});
  prepare.compile(all);
 }
 // The lights and the haze come first, every shader depends on them.
 const updates=basicView?[]:[from('light',lights(scene,renderer))];
 const paged=()=>paging(scene,{late:()=>updates[0].anew(),turn,shader:m=>renderer.properties.get(m).currentProgram?.id??'m'+m.id});
 /**
  * A phone finishes every part of the town as soon as it stands: packed, saved outside the page and, if it is far from him, let go. Done at the end, the old and the new numbers
  * of the whole town were there together. So from here to warm() nobody may bend or read these shapes. The rest is packed at the end: the yards make their own cars from those of parked.js.
  */
 let pages=lean&&!basicView?paged():null;const stood=new WeakSet();
 async function stands(part){
  if(pages){
   const tops=scene.children.filter(o=>pages.owns(o)&&!stood.has(o)),made={children:tops,traverse:f=>{for(const o of tops)o.traverse(f)}};for(const o of tops)stood.add(o);
   await pages.reunite(tops);packNormals(made);slimTown(made);await pages.settle(tops,car.x,car.z,()=>step(part));
  }
  await step(part);
 }
 /** The car he looks at in his garages, finished before he takes it. `null` lets go of it. The first one is that of the start: its pictures unpack in the meantime. */
 let photoRoom=null,studio=null,posed=false,trial=null;const lookOf=kind=>trial??dressed(kind);
 let spare={...build(car.kind),key:keyOf(car.kind)};early([spare.auto.group]);
 const nearby=basicView?nearbyBuildings(scene):null;
 for(const b of town.buildings){
  if(!isLandmark(b.i))continue;
  excluded.add(b.i);
  const make=()=>{
   const m=landmarkOf(b);
   m.position.y=H(m.position.x,m.position.z);
   m.userData.building=b.i;
   return m;
  };
  // The tower has its own persistent collapse simulation, even out of sight.
  if(nearby&&b.i!==627762239){nearby.add([b],make);continue}
  const m=make();scene.add(m);sites.push(m);
 }
 await step(.45);
 from('landmarks');if(pages)await stands(.45);
 const businesses=from('shops',shops(scene,town,excluded));if(pages)await stands(.46);
 // The basic renderer uses the same nearby building generator for apartment blocks.
 // Keep their yards reserved even though the detailed models are not built.
 const yardExclusions=basicView?new Set([...excluded,...blocks.keys(),...designs.keys()]):excluded;
 const apartments=basicView?null:from('flats',flats(scene,town,excluded));if(pages)await stands(.47);
 const centre=basicView?null:from('centre-blocks',centreBlocks(scene,town,excluded));
 await stands(.48);
 const yards=from('verges',verges(scene,town,yardExclusions,basicView));
 await stands(.51);
 registerFences(parking.filter(b=>b.used).map(b=>b.fence));
 if(light&&!basicView)scene.add(...samples());
 const land=from('ground',ground(scene,basicView));
 if(!basicView){
  // One corner pixel of a canvas goes to the graphics card, so that what was drawn on it is carried out now, see step() in ground.js.
  const gl=renderer.getContext(),speck=gl.createTexture();let ready=false;
  land.sheet=groundSheets(renderer,pick(2,6,6));
  land.glance=canvas=>{
   renderer.state.activeTexture(gl.TEXTURE0);renderer.state.bindTexture(gl.TEXTURE_2D,speck);
   if(!ready){ready=true;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null)}
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
  };
 }
 if(pages)await stands(.53);
 const track=from('ligo-scene',ligoScene(scene));updates.push(land,track);
 let bays,heaps,saloons;
 const extra=(name,make)=>basic?null:from(name,make()); // nobody needs it to drive
 // In parts, so that the loading bar moves and the page keeps answering.
 for(const [part,make] of [[.54,()=>from('trees',vegetation(scene,town.trees,trunks,renderer,basicView?simpleTree:null,woodland))],[.55,()=>businesses],[.55,()=>apartments],[.55,()=>centre],[.55,()=>yards],
    [.56,()=>bays=from('parked',parked(scene))],[.62,()=>from('buildings',architecture(scene,town,excluded,nearby))],[.63,()=>from('wall-photos',photoWalls(scene,town))],[.65,()=>from('props',props(scene,town,basicView))],[.66,()=>from('schoolyard',schoolyard(scene))],
    [.66,()=>extra('holiday',()=>decorations(scene))],
    // Each books its room before the next one looks for some, so the order matters.
    [.66,()=>saloons=from('e46-yard',yardE46(scene,prepare))],[.66,()=>extra('liepajas-yards',()=>liepajasYards(scene))],[.66,()=>extra('yards',()=>gardens(scene,town,yardExclusions))],[.67,()=>extra('street-life',()=>streetLife(scene,town))],[.67,()=>from('bralu-kapi',braluKapi(scene))],[.67,()=>extra('greenery',()=>greenery(scene,town))],[.67,()=>from('judu-kapi',juduKapi(scene))],[.67,()=>from('airfield-yard',airfieldYard(scene))],[.67,()=>heaps=from('drifts',drifts(scene))]]){
  const update=make();if(update)updates.push(update);await stands(part);
 }
 packNormals(scene);standStill(scene);const thin=hazeEnd(scene),lawn=bladeView(scene);
 const checkpoint=gates(scene,car),debris=fragments(scene),accident=crashView(scene,{reducedMotion}),leap=leapView(),scenery=scenicView({still:reducedMotion}),splash=splashes(scene);
 const tornitis=towerFall(scene,sites.find(m=>m.name==='Pils tornītis'));
 slimTown(scene);
 if(!basicView)pages??=paged();await pages?.save(()=>step(.67));
 const radar=document.getElementById('mini');
 const rear=new T.PerspectiveCamera(29,4.0,.22,697);
 // On a strong computer the mirrors are as sharp as the screen shows them, and bright lamps and dark nights keep their shades.
 const fine=(canvas.clientHeight||innerHeight)*devicePixelRatio>1500?1024:768;
 const reflected=new T.WebGLRenderTarget(pick(576,576,768,fine),pick(144,144,192,fine/4),{colorSpace:T.SRGBColorSpace,...ultra?{samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:4}:{}});
 // As in post.js: every material keeps the very program it has on the screen. Otherwise the whole town is
 // compiled again when the driver's place is shown for the first time, and the game stands still for seconds.
 reflected.isXRRenderTarget=true;reflected.texture.internalFormat='RGBA8';
 const asphaltHeight=roadHeight(),surfaceAt=(x,z)=>asphaltHeight(x,z)+mound(x,z);
 const post=basicView?{enable(){},render:camera=>renderer.render(scene,camera)}:postEffects(renderer,scene,level==='full'),speedFx=speedView(scene,post),envelope=speedEnvelope();
 let auto,body,settleShadow,size,damage,mask=()=>{};
 // The screen and the seat, see view-fit.js. `shape` is the width of the picture by its height; the camera itself
 // has another one while the picture is bent for a curved screen. `tall` is the height for things drawn as points.
 const seat={field:1,up:0,back:0,curve:0},shown=onScreen(1,1),lens={uniforms:{lensBend:{value:shown.bend}},glsl:LENS},neck=headMovement();
 let shape=1,tall=0,page=1080; // page: the height in CSS pixels
 const airLife=outdoors(scene,town,trunks,reducedMotion);
 const company=peers(scene,prepare),errand=markers(scene),tray=seatTray(),services=workshops(scene,prepare,camera),starts=raceRings(scene,land.glance,basicView?null:groundSheets(renderer,0)),waiting=streetFigure(scene,prepare),marks=winter?tracks(scene):tyreMarks(scene,land),powder=spray(scene),flakes=snowfall(scene),rain=rainfall(scene,post),lightning=storm(scene);
 const dark=nightDrive(scene,H,o=>o===car?auto.chassis:company.shape(o.id)?.chassis,ultra?beamHaze(scene):null);
 const smoke=exhaust(scene),fire=flames(scene),burn=tyreSmoke(scene),patrol=policeLights(scene),arrows=guide(scene),barriers=driftWalls(scene),crowd=driftCrowd(scene),passers=passersBy(scene,prepare),tins=capField(scene,caps,surfaceAt);
 const stock=new Map();let colour,dress=null;
 function studioCar(kind){
  studio?.clear();studio=null;posed=false;
  if(kind)(studio=photoRoom??=garageStudio(renderer,prepare.within)).show(kind,dressed(kind));
 }
 /** Until the car stands in the studio with all its shaders the picture before it goes on. */
 const posing=()=>!!studio&&(posed||=studio.ready(shows>70?3:6));
 function keyOf(kind){return kind+JSON.stringify(lookOf(kind)??0)}
 /** True once setCar can take the model without building the rest in one frame. Shaders may still be pending. */
 function ahead(kind){
  if(spare&&(!kind||spare.key!==keyOf(kind))){if(spare.auto)spare.auto.dispose();else spare.cancel();spare=null}
  if(!kind||spare)return !!spare?.auto;
  spare=Object.assign(growing(kind),{key:keyOf(kind)}); // the same object: ready() replaces itself on it
  return false;
 }
 /** A car whose shaders are begun in the next frame and not all at once: ready() works on them until it says true. */
 function built(kind,made=build(kind)){
  speedFx.protect(made.auto.group);made.auto.connectMirrors(reflected.texture);made.auto.group.userData.whose='savs';
  made.ready=()=>{made.ready=prepare(made.auto.group)};return made;
 }
 /**
  * The same, but the car itself is built a few milliseconds a frame as well: at once it takes up to a quarter of a second, and a phone stood still for
  * more than a second. Only as much as leaves room for the frame itself: at 144 a second it has 7 ms. whole() builds the rest at once, for whoever takes it sooner.
  */
 function growing(kind){
  // A cabin can already have a lighting job when the rest of the car has no dispose() yet.
  const pending=[],work=gradual(parts(kind)),go=ms=>later(()=>work.work(ms),pending),made={
   cancel(){for(const drop of pending)drop();pending.length=0},
   whole(){if(!made.auto){go(Infinity);pending.length=0;built(kind,Object.assign(made,work.made))}return made},
   ready(){if(go(shows>70?3:6))made.whole()}};
  return made;
 }
 /** Is the car asked for with ahead() finished? Works on it for a few milliseconds. Also true when there is nothing to wait for. */
 function finished(kind){
  if(spare?.key!==keyOf(kind))return true;
  if(spare.ready?.())spare.ready=null;
  return !spare.ready;
 }
 /** The glass that can break and the scratches are part of the shaders, so they come with the car. */
 function build(kind){return later(()=>atOnce(parts(kind)))}
 function*parts(kind,look=lookOf(kind)){
  const auto=yield*carSteps(kind,look);yield;
  if(touch&&!basic&&!ultra)phoneFinish(auto.group);
  scuffPaint(auto.chassis);
  return {auto,glass:breakableGlass(auto,sizeOf({kind}),kind)};
 }
 /**
  * The new car is his at once. During play the old one is still seen in its place until the shaders of the new one are there:
  * drawn without them the picture stood still, up to five seconds. `change` is null or {old,made}.
  */
 let change=null;
 function setCar(kind){
  accident.stop();tray.off();if(auto)fade(auto,false);
  let old=null;
  if(body){const from=auto,hurt=damage,plain=slim;old={group:body,drop(){scene.remove(from.group);plain?.far.dispose();hurt.dispose();from.dispose()}}}
  if(change){old.drop();old=change.old;change=null} // chosen again before the last one was ever seen
  const made=spare?.key===keyOf(kind)?spare.whole?.()||spare:gentle?built(kind):build(kind),{glass}=made;if(made===spare)spare=null;
  auto=made.auto;body=auto.group;car.kind=kind;size=dimensions[kind];
  damage=carDamage({car:auto,kind,size:sizeOf(car),scene,ground:surfaceAt,blocked,glass,onGlass,shatter:debris.shatter});
  if(car.blows)car.blows.length=0;
  settleShadow=terrainShadow(body,surfaceAt);settleNeon();
  if(kind==='bmw'&&previewPaint)auto.paint.set(previewPaint);
  dress=lookOf(kind)?.kit||null;colour=lookOf(kind)?.color;if(!colour&&auto.paint)stock.set(kind,auto.paint.clone());
  speedFx.protect(body);
  if(level==='full')mask=cabinMask(auto.cabinGroup);
  auto.connectMirrors(reflected.texture);
  body.rotation.order='YXZ';
  if(old&&gentle&&made.ready)change={old,made};else{old?.drop();scene.add(body)}
  slim=poor&&kind!=='getz'?{far:farCar(auto,true),ready:null}:null;if(slim?.far.saves<4)slim=null; // made of few parts already
  marks.reset();mirrorTime=Infinity;
 }
 /** With the two simplest graphics his own car is a plain one, too, as long as he looks at it from behind: a third of all draw calls were his, many of them behind dark glass or at its front. */
 let slim=null;
 function slimmer(whole){
  if(!slim)return;const {far}=slim;
  if(!far.mesh){if(far.work(2))slim.ready=prepare(far.mesh);return}
  if(slim.ready?.())slim.ready=null;
  far.show(!whole&&!slim.ready&&(basic||!damage.torn)); // the one mesh would keep the bumper that has just come off
 }
 /** Is the old car still shown? Its place is that of the new one. */
 function changing(){
  if(!change)return void(hidden=null);
  const {old,made}=change;
  if(made.ready?.()){old.drop();change=null;scene.add(body);mirrorTime=Infinity;return}
  old.group.position.copy(body.position);old.group.rotation.copy(body.rotation);old.group.visible=body.visible;
 }
 /** The light under his car lies on the road like its shadow. */
 let neonLight=null,layNeon=null;
 function settleNeon(){
  const plane=body.children.find(o=>o.userData.underglow);
  if(plane!==neonLight){neonLight=plane;layNeon=plane?terrainShadow(body,surfaceAt,plane,.024):null}
 }
 function neon(color){auto.neon(color);settleNeon();speedFx.protect(body)}
 /**
  * Puts a look on the car at once, before it is paid for: its colour, body kit, neon and wheels. Three cars have their
  * colour drawn into their pictures and are built again, and so is any car with another kit or on its way back to a factory colour not seen yet.
  */
 function tryOn(look){
  if(auto.snow)auto.snow.value=0;
  const again=()=>{trial=look;try{setCar(car.kind)}finally{trial=null}};
  if((look.kit||null)!==dress||look.livery!==auto.livery||look.stickers&&!auto.stickers)return again();
  if(look.color!==colour){
   const paint=look.color||stock.get(car.kind);
   // The E46 has a second paint, for its small parts.
   if(auto.paint&&paint){auto.group.traverse(o=>{for(const m of [].concat(o.material||[]))if(m.userData.body==='paint')m.color.set(paint)});colour=look.color}
   else return again();
  }
  auto.stickers?.set(look.stickers||'');
  neon(look.neon);auto.rims(look.rims,look.rimStyle,look.rimColor,look.offset,look.rearOffset);
 }
 let mirrorTime=Infinity;
 let unveiled=false; // the first picture from the driver's place, behind the loading screen, does not wait for the daylight in there
 early(scene.children.slice(tagged));
 setCar(car.kind);
 await texturesReady(car.kind);await fineReady();
 await step(.68);
 let yaw=0,orbit=0,lift=0,mode=0,acc=0,impact=0,drag=null;
 let backward=false,wasBehind=false,seated=false; // the player holds the key that shows the car from the front and the road behind it
 let inspecting=false,showing=false,zoom=1,peeked=null,reel=null; // reel: an acted scene has the camera, see film/player.js
 // Capture the neighbourhood once when parked, reusing the normal shadow
 // maps. Driving, remote cars and light mode use just the shared panorama.
 // With ultra graphics street-mirror.js does it all the time.
 const mirrored=ultra&&!basicView?streetMirror(renderer,scene):null;
 let neighbourhood;
 function reflectStreet(){
  const {street}=auto;
  if(!street||street.useTownView.value)return;
  if(!neighbourhood){
   const cube=new T.WebGLCubeRenderTarget(192,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,colorSpace:T.SRGBColorSpace});
   // As in street-mirror.js: the very programs of the screen. Otherwise the whole town was built once more for this one picture, and the game stood still for seconds.
   cube.isXRRenderTarget=true;cube.texture.internalFormat='RGBA8';
   neighbourhood=new T.CubeCamera(.32,695,cube);
  }
  neighbourhood.position.copy(body.position);
  neighbourhood.position.y+=1.04;
  const wasUpdating=renderer.shadowMap.autoUpdate;
  try{
   body.visible=false;
   renderer.shadowMap.autoUpdate=false;lawn(null,car.x,car.z);
   neighbourhood.update(renderer,scene);
   street.townView.value=neighbourhood.renderTarget.texture;
   street.useTownView.value=true;
  }finally{
   renderer.shadowMap.autoUpdate=wasUpdating;
   body.visible=true;
  }
 }
 let sag=0,sagRate=0; // how far the body is pressed into its springs after a jump
 let intro=false,distance=8.8,bob=0,slant=0;
 let sway=0;
 const heavy=()=>{if(!hd)rememberSlow();onHeavy()},watch=ultra?slowWatch(heavy,.024):poor&&touch&&!basic?slowWatch(onHeavy):poor||light&&xbox?()=>{}:slowWatch(heavy);
 const trembles=touch||poor||light&&xbox?()=>{}:unevenWatch(()=>{rememberSlow();onHeavy(true)});
 let spared=false; // the player has asked for fewer pictures, so they do not mean a slow computer
 const timer=!touch&&!basicView?gpuSample(renderer.getContext(),plus?4:90):null; // Ultra+ goes by it, the counter of long frames is told by all
 const fence=touch&&!apple?gpuFence(renderer.getContext(),ms=>perf.gpu(ms)):null; // Safari might have to wait for the answer
 let budget;
 let sizeKey,quality,effects,farther,shows=0; // shows: how many frames a second the screen is known to show
 let roomy=clear; // the cheapest graphics with time for a clear picture: a good chip, or only 30 frames to show
 let half=1;const paces=new Map(); // half: the share of 60 frames that a phone means to show, paces: what the device has found out about each pace of its screen
 /** `screen` is how many frames a second the screen shows, when the player wants them all, or CALM for few. Otherwise 0. `every`: see pictureFor(). */
 function aim(screen=0,every=1){
  const known=pictureFor(hd?'hd':poor?'poor':level,screen,ultra,!touch,plus,every,thrifty),{rate}=known;roomy=clear||touch&&poor&&rate<=36;
  if(plus){budget=frameBudget(rate);timer?.rest()}
  const key=known.key+(crisp||clear?'.asais':''),lowest=known.lowest*(crisp?1.5/CRISP:roomy?.75:1);spared=screen===CALM||!touch&&every>1;
  let own=paces.get(key);
  if(!own){
   let known;try{known=Number(localStorage.getItem(key))||1}catch{}
   // A computer below 60 has the mean alone decide: some frames there stay late whatever the size, and the picture went down to its coarsest for them.
   paces.set(key,own={quality:pictureQuality(lowest,known,rate,plus,touch||poor&&every===1,apple),farther:viewShare(Math.min(rate,60))});
  }
  own.quality.ticks=spared?Math.max(2,every):every;
  sizeKey=key;({quality,farther}=own);sight.goal=farther.value;half=touch?Math.min(1,rate/60):1;
  if(!touch||!effects)effects=effectSwitch(ultra?.68:.9);
  post.enable(effected&&effects(quality.value));
 }
 aim();
 /**
  * For the loading: a coarse picture goes without its effects, but they come back in the middle of a drive once it is sharp again. Their shaders,
  * five or with ultra ten, were all built in that very frame. So they are made and drawn with while nobody sees it, whatever the picture is like now.
  */
 const withEffects=act=>{const was=post.active;post.enable(effected);try{act()}finally{if(!was)post.enable(false)}};
 let ticks=0,every=1;
 /** For a phone: how many frames its screen shows just now, and whether it draws every one of them or every second. */
 function pace(screen,step){
  if(screen===ticks&&step===every)return;
  const size=quality.value,was=roomy;ticks=screen;every=step;aim(screen,step);perf.event('kadru solis',screen+' / '+step);
  if(size!==quality.value||was!==roomy)resize();
 }
 // Inside a garage, and while a car rolls out of one, the camera stands on the forecourt instead.
 let room=0;const stand=new T.Vector3(),gaze=new T.Vector3(),middle=new T.Vector3();
 const cockpit=()=>mode===1&&!services.boxes.filming;
 // The canvas itself tells its size. An iPhone web app can report the window size
 // from before a turn, which stretched the picture. Test tools pass a fixed size.
 let fixed=null;
 function resize(...size){
  if(size.length)fixed=size;
  const [width,height,scale=devicePixelRatio]=fixed||[canvas.clientWidth||innerWidth,canvas.clientHeight||innerHeight];
  shape=width/height;page=height;
  // The middle of a bent picture is spread out, so a strong card draws it finer.
  const finer=sharp.ultra?sharper(shape,seat.curve):1;
  const own=sharp.own,most=own?touch&&sharp.step==='augsta':hd; // a phone's highest step is that of HD
  const density=most?2.5:sharp.pick(own?1.5:poor?roomy?CLEAR:1.25:crisp?CRISP:1.5,2,1.65,2);
  const pixels=most?2000000:sharp.pick(touch?own?900000:poor?basic?600000:roomy?850000:480000:crisp?1100000:900000:!own&&poor?700000:1200000,touch?1200000:sharp.thrifty?900000:1700000,2350000,finer>1?10400000:8400000);
  const ratio=Math.min(scale*finer,density,Math.sqrt(pixels/(width*height)));
  post.scale=post.reconstruct?quality.value:1;
  // An internal scale change with TAA leaves the display buffer intact.
  if(!post.reconstruct||renderer.getPixelRatio()!==ratio||canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio))
   renderer.setDrawingBufferSize(width,height,post.reconstruct?ratio:ratio*quality.value);
  tall=post.scale*renderer.domElement.height;
  camera.aspect=shape;camera.updateProjectionMatrix();
 }
 /** Phones are wide as well, but small: there the view stays as tall as it was. */
 const share=strength=>level==='full'||!touch?wideShare(shape,strength):1;
 /** Half the height of the driver's view at a distance of 1, before any speed. */
 const seen=()=>Math.tan((shape<1?39.5:33)*Math.PI/180)*share(CABIN)*seat.field;
 /** Fits the view, `slope` high and `shape` wide, to the screen. `usual` is the height it would have on an ordinary one. */
 function fit(slope,usual=slope){
  const {across,up}=onScreen(shape,slope,post.bends?seat.curve:0,shown);
  camera.fov=Math.atan(up)*360/Math.PI;camera.aspect=across/up;
  camera.updateProjectionMatrix();
  tall=post.scale*renderer.domElement.height*usual/up;
 }
 resize();
 /** A fresh start: the car is whole again and the camera behind it. */
 function reset(start=false){straighten();recentre(start);room=0}
 function straighten(){damage.repair();if(car.blows)car.blows.length=0}
 function recentre(start=false){
  accident.stop();
  envelope.reset(car.speed);
  inspecting=showing=false;
  if(auto.street)auto.street.useTownView.value=false;
  const church=Math.hypot(car.x+258.4,car.z+304.64)<2;
  intro=start||church;distance=8.8;mirrorTime=Infinity;slant=church?1:0;
  neck.rest();
  yaw=car.dir+(start?-.34:church?.083:0);orbit=lift=impact=bob=acc=0;drag=null;marks.reset();
  if(staged)Object.assign(staged.back,{inspecting:false,showing:false,orbit:0,lift:0});
 }
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,h:orbit,v:lift};
 };
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const spin=drag.h+(drag.x-e.clientX)*.0065;
  orbit=inspecting?wrap(spin):clamp(spin,cockpit()?-1.35:-Math.PI,cockpit()?1.35:Math.PI);
  lift=clamp(drag.v+(e.clientY-drag.y)*.004,-.18,cockpit()?.21:.62);
 };
 /** The direction of a place on the screen, 0..1 from the top left corner, as three.js wants it. */
 function aimed(u,v){const [x,y]=lensAt(shown.bend,u,1-v);return new T.Vector2(2*x-1,2*y-1)}
 // A tap on the navigation screen changes pages. Dragging still looks around.
 canvas.onpointerup=e=>{
  if(!cockpit()||!auto.monitor||drag?.id!==e.pointerId||e.button!==0||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)return;
  const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();
  ray.setFromCamera(aimed((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height),camera);
  if(ray.intersectObject(auto.monitor.screen,false).length)auto.monitor.toggle();
 };
 canvas.onlostpointercapture=()=>drag=null;
 canvas.onwheel=e=>{
  if(!inspecting||e.ctrlKey)return;
  e.preventDefault();
  zoom=clamp(zoom*Math.exp(-e.deltaY*(e.deltaMode?.04:.001)),.72,2.4);
 };
 function inspect(){
  if(Math.abs(car.speed)>.15||accident.progress!==null)return 'Vispirms apstājies';
  const enter=!inspecting;
  mode=0;recentre();
  if(!enter)return 'Skats aiz auto';
  inspecting=true;orbit=-.8;zoom=1;
  return 'Velc, lai apskatītu auto. Tuvini ar peles ritenīti.';
 }
 /** Shows a new car from all sides, slowly turning, or goes back behind it. */
 function show(on){mode=0;recentre();if(on){inspecting=showing=true;orbit=-2.4;zoom=.82}}
 /**
  * The backdrop of the pause menu: the car stands beside the panel and the camera goes slowly to and fro. `at` is the free part of the
  * screen, {x,y} its middle from -1 to 1 and {w,h} its share of the picture; null gives the player his own view back.
  * With `round`, in a workshop, the camera goes all the way round, and turns back where a wall is in the way.
  */
 let staged=null,rims=false; // rims: he is choosing wheels
 function stage(at,round=false){
  if(!at){
   if(!staged)return;
   ({mode,inspecting,showing,orbit,lift,zoom}=staged.back);staged=null;rims=false;drag=null;mirrorTime=Infinity;return;
  }
  if(staged&&inspecting){staged.to=at;return} // an acted scene that ends meanwhile gives the camera back to the driver
  const back={mode,inspecting,showing,orbit,lift,zoom};
  // The first of the good angles with nothing in the way, or the one with the most room.
  const room=o=>{const a=car.dir+o;let i=2.7;while(i<8&&!blocked(car.x+Math.sin(a)*i,car.z-Math.cos(a)*i,.25,true))i+=.4;return i};
  const middle=[-.75,.75,-2.4,2.4].reduce((a,b)=>room(b)>room(a)+.2?b:a);
  staged={back,to:at,at:{...at},middle,time:0,round,room,way:1,pace:0,wait:0,left:0,held:false};mode=0;inspecting=true;showing=false;drag=null;orbit=middle;lift=round?.1:.05;zoom=1;
  if(round&&rims)turnTo(1);
 }
 /** Shows the car on the stage from the front (0), the side (1) or the back (2), then it stands still for a while. */
 function turnTo(way){
  if(!staged)return;
  // For the stickers: 3 and 4 are one side only, the left and the right, 5 and 6 the bonnet and the roof from above, 7 the boot.
  const {room}=staged,only=way===3?-1:way===4?1:0,above=way>4;
  if(staged.high!==above){staged.high=above;lift=above?.5:.1}
  way=only?1:way===7?2:above?0:way;
  const side=only||(orbit<0?-1:1),middle=[0,1.45,Math.PI][way];
  // The first good angle with nothing in the way, on this side of the car if it can be, else the one with the most room.
  const angles=(way===1?[0,-.25,.25,-.5]:[.62,.78,.95,1.1]).flatMap(a=>(only?[side]:[side,-side]).map(k=>k*(middle+(way===2?-a:a))));
  const to=angles.find(a=>room(a)>6.5)??angles.reduce((a,b)=>room(b)>room(a)+.2?b:a);
  // It goes round the way that does not lead through a wall.
  const near=wrap(to-orbit),far=near-Math.sign(near||1)*Math.PI*2,least=turn=>Math.min(...Array.from({length:12},(_,i)=>room(orbit+turn*(i+1)/12)));
  staged.left=least(near)<5&&least(far)>least(near)+1?far:near;staged.pace=0;staged.wait=7;drag=null;
 }
 /** Whether the player chooses wheels: then the camera shows the whole car from the side and does not go round by itself. */
 function wheels(on){
  if(on===rims)return;
  rims=on;if(!staged)return;
  if(on)turnTo(1);else{staged.wait=2.5;staged.left=0}
 }
 /**
  * Which way of the car lies nearest to `x` right and `y` up on the screen: `ways` are directions of the car, x to its right, y up and z to its tail.
  * Returns the index of the best one.
  */
 function screenWay(ways,x,y){
  const e=camera.matrixWorld.elements,aim=new T.Vector3(e[0]*x+e[4]*y,e[1]*x+e[5]*y,e[2]*x+e[6]*y),v=new T.Vector3();
  const near=ways.map(w=>v.set(...w).applyQuaternion(body.quaternion).dot(aim));return near.indexOf(Math.max(...near));
 }
 /** The right stick in the paint shop: `x` goes round the car, `y` up and down, in radians. From then on the camera stays where it is put. */
 function orbitBy(x,y){
  if(!staged?.round||drag)return;
  staged.held=true;staged.pace=0;staged.left=0;
  orbit=wrap(orbit+x);lift=clamp(lift+y,-.18,.62);
 }
 /** Seconds pass on that stage. Without any the car is at its place at once. */
 function turnStage(dt){
  if(!staged)return;
  const {at,to}=staged,k=dt?1-Math.exp(-dt*6):1;for(const n in to)at[n]+=(to[n]-at[n])*k;
  if(staged.round){
   // Whoever turns the car by hand gets a moment to look.
   if(drag){staged.wait=2.5;staged.pace=0;staged.left=0;return}
   if(staged.left){const go=dt?staged.left*(1-Math.exp(-dt*4)):staged.left;orbit=wrap(orbit+go);staged.left=Math.abs(staged.left-go)<.004?0:staged.left-go}
   if(rims||staged.held||(staged.wait-=dt)>0)return;
   const {room,way}=staged,free=room(orbit+way*.45);
   if(free<7&&room(orbit-way*.45)>free)staged.way=-way;
   staged.pace+=(staged.way*.3-staged.pace)*(1-Math.exp(-dt*2.5));orbit=wrap(orbit+staged.pace*dt);return;
  }
  staged.time+=dt;if(!drag)orbit+=(wrap(staged.middle+Math.sin(staged.time*.17)*.4-orbit))*(1-Math.exp(-dt*2));
 }
 /** The scenic camera, see scenic.js. Afterwards the player has the view from before. */
 function tour(on){
  if(on===scenery.on)return;
  if(on){if(inspecting)recentre();scenery.start()}else{scenery.stop();mirrorTime=Infinity}
 }
 let beside=false; // he rides along: the view from inside is that of the seat next to the driver
 function cycle(){
  mode=(mode+1)%3;if(accident.progress===null)recentre(); // the accident goes on
  return ['Skats aiz auto',beside?'Pasažiera vieta':'Vadītāja vieta','Skats no augšas'][mode];
 }
 /**
  * The yellow Getz loses it from where it is now and rolls into the ditch, to the very pose of the wreck.
  * draw() plays it and moves `car` along, so nothing else may drive the car until reset() or setCar().
  */
 function crash(){
  if(car.kind!=='getz')return false;
  const {y,pitch,bank}=stance(car.x,car.z,car.dir,...auto.axles);
  inspecting=showing=false;drag=null;orbit=lift=0;
  accident.begin({x:car.x,y:y+.027,z:car.z,dir:car.dir,pitch,roll:bank,speed:car.speed,way:car.dir+(car.slip||0)});
  return true;
 }
 /** The same Getz at the end of that way, for a scene that is shown again. */
 function overturn(){
  if(car.kind!=='getz')return;
  const p=strandedPose();accident.rest({x:p.x+12*Math.cos(p.dir),y:H(p.x+12*Math.cos(p.dir),p.z+12*Math.sin(p.dir)),z:p.z+12*Math.sin(p.dir),dir:p.dir,pitch:0,roll:0,speed:14,way:p.dir-Math.PI/2},body);
 }
 // Smoke, snow and the halos of lamps are points, their size belongs to the big picture.
 let dots=null;
 function mirrors(){
  if(basicView)return;
  rear.position.set(0,auto.cockpit.y-.025,auto.rearView).applyQuaternion(body.quaternion).add(body.position);
  rear.quaternion.copy(body.quaternion);rear.rotateY(Math.PI);rear.rotateX(-.067);
  dots??=scene.children.filter(o=>o.isPoints&&o.material.uniforms?.scale).map(o=>o.material.uniforms.scale);
  const smaller=reflected.height/Math.tan(rear.fov*Math.PI/360)/(tall/Math.tan(51*Math.PI/360));
  for(const s of dots)s.value*=smaller;
  body.visible=false;
  renderer.shadowMap.autoUpdate=false;
  // Single blades are finer than a point of the mirror.
  if(ultra)lawn.hide(true);else lawn(rear,car.x,car.z);
  renderer.setRenderTarget(reflected);
  renderer.render(scene,rear);
  renderer.setRenderTarget(null);
  renderer.shadowMap.autoUpdate=true;
  if(ultra)lawn.hide(false);
  body.visible=true;
  for(const s of dots)s.value/=smaller;
 }
 const chassisOf=id=>id==='me'?auto.chassis:company.shape(id)?.chassis;
 const pipesOf=id=>(id==='me'?auto:company.shape(id))?.pipes;
 const sources=[];
 function draw(dt,type,next,hit,change,others=[],task={i:-1,act:'',mood:0},smoking=[],course=null,drift=null,life=null,walls=null){
  // The town is behind the garage menu. Only advance the selected models.
  if(services.boxes.indoors){
   perf.to('angārs, auto maiņa');changing();
   // The shaders for the street stop the picture there: they wait until he takes this car, see changing().
   if(!(firsts.slow&&spare?.auto)&&spare?.ready?.())spare.ready=null;
   if(posing()){perf.to('angārs, studija');return studio.draw(shape)}
   services.boxes.update(dt,car.x,car.z);
   perf.to('angārs, zīmēšana');services.boxes.interior(renderer,shape,dt);return;
  }
  perf.to('kamera un auto');
  const fall=accident.progress===null?null:accident.step(dt);
  if(fall)Object.assign(car,{x:fall.x,z:fall.z,dir:wrap(fall.dir),speed:fall.v*Math.cos(fall.way-fall.dir),slip:0,steer:fall.steer,
   turn:0,spin:0,spinRear:0,gas:0,braking:fall.v>.5,locked:false});
  const {x,z,dir,steer,speed,braking}=car,real=dt/leap.rate; // seconds on the screen, also in slow motion
  const leaping=leap.step(real,car,!!fall||reducedMotion||!!reel||inspecting||services.boxes.filming),under=fall?null:sinking(car),touring=scenery.on&&!fall&&!leaping&&!under&&!reel&&!inspecting&&!services.boxes.filming,behind=backward&&!touring&&!fall&&!leaping&&!under&&!reel&&!inspecting&&!services.boxes.filming,inside=!!reel||(cockpit()&&!touring&&!fall||!!fall&&accident.within)&&!leaping&&!under&&!behind; // it is seen from outside as it goes down
  // Keep the text sharp on slower GPUs. Only the WebGL canvas is scaled.
  camera.aspect=shape;
  if(Math.abs(speed)>1&&!spared){
   const own=apple&&quality.capped?1/60:0; // an iPhone that is hot or saves its battery shows 30 or less, whatever is drawn
   if(poor)watch(own||real); // even 30 are as good as it gets there, only less than that is worth a word
   else{watch(own||real*half,shows);trembles(real,shows)}
  }
  if(Math.abs(speed)>1)climb(real,half===1&&quality.value>.98&&farther.value===1);
  const driving=real>0&&real<.25&&Math.abs(speed)>1&&!reel&&!inspecting&&!staged;
  const measure=driving&&timer&&!perf.on,took=measure?timer.read():0;
  if(!measure)timer?.rest();if(took)perf.gpu(took*1000);
  if(budget){
   if(driving)budget.frame(real,took,quality.value===1);
   else budget.rest();
   post.shadowSlices=budget.slices;
  }
  if(dt>0&&Math.abs(speed)>1&&farther.frame(real,quality.spent))sight.goal=farther.value;
  if(dt>0&&Math.abs(speed)>1&&quality.frame(real)){
   perf.to('asuma maiņa');perf.event('izšķirtspēja',quality.value.toFixed(2));post.enable(effected&&effects(quality.value));resize();land.grass(quality.value);
   try{localStorage.setItem(sizeKey,quality.value.toFixed(2))}catch{}
   perf.to('kamera un auto');
  }
  if(perf.parts)for(let i=0;i<updates.length;i++){perf.to(sources[i]??=madeBy.get(updates[i])||'world.js '+i);updates[i](x,z)}
  else for(const f of updates)f(x,z);
  perf.to('kamera un auto');
  for(const obj of sites)obj.visible=Math.hypot(obj.position.x-x,obj.position.z-z)<495;
  thin(x,z);pages?.update(x,z);
  checkpoint(next);arrows.update(course,car);barriers(drift?.walls||walls,car);crowd(drift,car);
  const f=Math.sin(dir),g=-Math.cos(dir),v=Math.abs(speed);
  const [frontAxle,rearAxle]=size?auto.axles:[-1.35,1.35];
  const air=fall?null:aloft(car),up=air?.y||0;
  const {y,pitch:hill,bank}=air?.roof?{y:H(x,z),pitch:0,bank:air.bank}:stance(x,z,dir,frontAxle,rearAxle);
  const pitch=hill+(air?.pitch||0),aboveSchool=overSchool(car,air);
  if(!air?.crest&&car.thud>1)sagRate-=Math.min(1.5,car.thud*.22);
  for(let left=Math.min(dt,.1);left>1e-6;left-=.01){const s=Math.min(left,.01);sagRate-=s*(170*sag+11*sagRate);sag=clamp(sag+s*sagRate,-.085,.05)}
  acc+=(clamp(change,-14,10)-acc)*(1-Math.exp(-dt*5));
  impact=Math.max(impact*Math.exp(-dt*9),Math.min(1,hit*.074));
  bob+=dt*(2+Math.min(v,10));
  // A tremble, not a hop: the springs swallow most of the gravel.
  const soil=wheelGround(car,true),spring=under||air?.flying?0:(SHAKE[soil[0]]+SHAKE[soil[1]]+SHAKE[soil[2]]+SHAKE[soil[3]])/4*Math.min(1,v/8);
  const bump=spring*(Math.sin(bob*2.7)+.42*Math.cos(bob*4.5))+impact*.052*Math.sin(48*bob);
  body.position.set(x,y+up+.027+bump,z);rollOver(x,y+up,z,dir,pitch);
  const shade=body.children.find(o=>o.userData.contactShadow);
  if(shade){shade.visible=!under&&(!fall||fall.upright);shade.material.opacity=air?.roof?1:clamp(1-(up-mound(x,z))*.8,0,1)}
  if(neonLight){neonLight.userData.rise=shade.visible?shade.material.opacity:0}
  if(fall){
    body.position.y=fall.y;body.rotation.set(fall.pitch,-fall.dir,fall.roll,'YXZ');
    auto.lean(fall.lean,0,0);
  }else if(car.body){
    // The springs move only the body. The wheels stay on the road.
    body.rotation.set(pitch,-dir,bank,'YXZ');
    auto.lean(car.body.roll,car.body.pitch+(air?.lean||0),bump*.5+(air?.sag??sag),car.body.nose);
  }else body.rotation.set(pitch+acc*.0019,-dir,bank+clamp(steer*v*v*.00072,-.043,.043),'YXZ');
  if(under){body.position.y-=under.depth;body.rotation.x+=under.pitch;body.rotation.z+=under.roll}
  perf.to('auto un pēdas');damage.hit(dt,car.blows);
  if(!fall||fall.upright){settleShadow();layNeon?.()}
  changing();
  // The wheels keep the same clock as the tumble. Once airborne the Getz
  // stops throwing snow and casting a pair of upright beams on the road.
  const rolling=fall&&!fall.upright;
  auto.update(fall?.elapsed??dt,rolling?Math.abs(speed):speed,steer,braking&&!rolling,inside&&!reel?.outside,car.spin,rolling?0:lampGlass(),car.engine?.rpm,car.spinRear);
  const misty=fade(auto,!!car.spared&&!change&&!fall&&!reel&&!inside,prepare); // from the driver's place he sees his own cabin as ever
  slimmer(misty||inside||inspecting||touring||!!reel||!!fall||services.boxes.filming||!basic&&(behind||Math.abs(orbit)>.6));
  if(air||under)marks.reset();
  else if(!fall)marks.add(car,auto,type,dt);
  else if(fall.upright)marks.add({...car,slip:fall.slide*.24,phys:null},auto,type,dt); // four furrows in the gravel
  const ploughs=!(air?.flying||air?.roof||rolling),snow=ploughs?heaps.press(car,sizeOf(car)):null,heap=snow?.sunk>0?{sunk:snow.sunk,along:snow.along,side:snow.side}:null;
  if(ploughs&&!under)wade(car,snow);
  airLife(dt,car,others,life,tall);
  if(winter)for(const o of others)if(Math.abs(o.speed)>.5&&Math.hypot(o.x-x,o.z-z)<120){const snow=heaps.press(o,sizeOf(o));if(o.real)wade(o.real,snow)} // friends slow down on their own screens
  if(inspecting&&v>.15&&!staged)recentre();
  if(showing&&!drag)orbit=wrap(orbit+dt*.28);
  const look=task.look?.look; // the camera goes round the car to where the stick points: down behind it, up in front of it
  if(look&&!drag&&!staged&&!showing&&!behind&&!fall&&!under&&!leaping&&!reel&&!services.boxes.filming){
   const to=inside?look.x*1.35:Math.atan2(look.x,look.y),go=1-Math.exp(-real*7*look.far);
   orbit=inside?clamp(orbit+(to-orbit)*go,-1.35,1.35):wrap(orbit+wrap(to-orbit)*go);
  }else if(!drag&&!inspecting){
   const recenter=Math.exp(-dt*(v>.2?4:2.5));
   orbit*=recenter;lift*=recenter;
  }
  if(v>.08)intro=false;
  if(!intro){
    // In a slide look part of the way towards where the car is going.
    const heading=dir+((winter||car.body)&&speed>2?car.slip*.55:0);
    yaw+=wrap(heading-yaw)*(1-Math.exp(-dt*(winter?4.4:6.1)));
    slant*=Math.exp(-dt*2);
  }
  if(spare?.ready?.())spare.ready=null;
  seated=inside&&!reel?.outside;perf.to('salons');cabinWork(inside&&unveiled?Infinity:2);perf.to('citi auto un cilvēki');
  const folk=task.races?.folk,alone=!!staged?.round||!!task.alone; // in a workshop he sees only his own car
  // The models stay as they are, so that nothing has to be built again when he drives out.
  if(alone){company.hide(true);others=[]}else company.update(dt,folk?others.concat(folk.car):others,camera,page);
  waiting.update(dt,folk,camera.position);if(reel)company.film({x:Infinity,z:0}); // no names in a scene
  errand.update(dt,task.i,task.act,car,tall,task.cargo);tray.update(auto,task.cargo);services.update(dt,x,z,sky.night,atShop=task.shop||'');if(alone)services.clear();starts.update(dt,x,z,sky.night,task.races?.list,task.races?.active,task.races?.goal);
  perf.to('dūmi un pēdas');patrol(dt,others,sky.night);smoke(dt,smoking,camera,tall,pipesOf,chassisOf);fire(dt,smoking,camera,tall,sky.night,chassisOf,pipesOf);
  powder(dt,rolling||under||air?.flying||air?.roof?{...car,speed:0,slip:0,spin:0}:car,auto,tall,type,soil.includes(1)&&x>1890&&x<2250&&z< -1160&&z> -1460,heap,others,company.shape,camera);
  marks.others?.(dt,others,company.shape,camera,tall);
  burn(dt,car,auto,others,company.shape,camera,tall,sky.night);
  tornitis.paint(dt,tall);splash(dt,car,tall);envelope.update(dt,speed,inside,acc,car.engine?.throttle??(car.gas?1:0));
  perf.to('kamera un auto');
  let filmed=false,scenic=0;
  if(fall&&!inside){body.updateMatrixWorld(true);filmed=accident.film(dt,camera,renderer.domElement.height,body)}
  else if(leaping){body.updateMatrixWorld(true);filmed=leap.film(real,camera,body)}
  else if(touring){scenery.film(real,camera,{x,z,dir,size:size?Math.max(1,size.rear/2.35):1});filmed=true}
  if(filmed){
    company.film(camera.position);arrows.hide();
  }else if(inspecting){
    // Keep an orbit angle when the pointer is released. Use focal length for
    // zoom so close-ups never push the camera inside a fender.
    const angle=dir+orbit,dx=Math.sin(angle),dz=-Math.cos(angle);
    const centre=size?size.height*.48:.65,scale=size?Math.max(1,size.rear/2.35):1;
    const elevation=.075+lift,goal=6.9*scale*Math.cos(elevation);
    let d=goal;
    for(let i=2.7;i<=goal;i+=.4)if(blocked(x+dx*i,z+dz*i,.25,true)){d=Math.max(2.6,i-.36);break}
    const cx=x+dx*d,cz=z+dz*d;
    camera.position.set(cx,Math.max(H(cx,cz)+.32,y+up+centre+Math.sin(elevation)*6.9*scale),cz);
    camera.lookAt(x,y+up+centre,z);
    const {x:aside,y:above,w,h}=staged?.at||{x:0,y:0,w:1,h:1},slope=scale*Math.max(1.59/h,2.95/camera.aspect/w)/(d*zoom);
    camera.fov=2*Math.atan(slope)*180/Math.PI;
    if(staged){camera.rotateY(Math.atan(aside*slope*camera.aspect));camera.rotateX(-Math.atan(above*slope))}
  }else if(inside){
    auto.instruments?.(dt,car,sky,radar);
    camera.fov=shape<1?79:66;
    auto.chassis.updateWorldMatrix(true,false);
    const {head}=neck;
    if(!reducedMotion&&dt)neck.step(dt,car,acc);
    const down=lookDown(auto.tilt??.07,seen());
    camera.position.copy(auto.cockpit);if(beside)camera.position.x=-camera.position.x;
    camera.position.x+=head.x;camera.position.y+=seat.up;camera.position.z+=seat.back+head.z;
    camera.position.applyMatrix4(auto.chassis.matrixWorld);
    camera.quaternion.setFromRotationMatrix(auto.chassis.matrixWorld);
    camera.rotateY(-orbit-head.turn);camera.rotateX(-down-lift-(car.body?.nose||0)*.7); // on one wheel he keeps his eyes on the road
    if(reel){
      const usual=Math.tan(camera.fov*Math.PI/360)*share(CABIN)*seat.field;orbit=lift=0;
      scenic=reel.paint(camera,{shape,slope:usual,seat:{group:body,home:auto.cockpit,move:{x:head.x,y:seat.up,z:seat.back+head.z},down,matrix:auto.chassis.matrixWorld}});
    }
    if(reel)body.visible=!reel.away;
    // Both side mirrors use different parts of a wide, mirrored rear view.
    // Update at most 15 times a second and reuse the shadow pass, a strong card 30 times.
    mirrorTime+=dt;
    if(body.visible&&!reel?.outside&&mirrorTime>=(ultra?.03:1/15)&&(v>.01||ultra||reel||!Number.isFinite(mirrorTime))){
      mirrorTime=0;perf.to('spoguļi');mirrors();perf.to('kamera un auto');
    }
  }else{
    // Looking back it is the same camera on the other side of the car, a little lower. It is there at once, both ways.
    const angle=yaw+orbit+(behind?Math.PI:0),dx=Math.sin(angle),dz=-Math.cos(angle),slope=behind?-hill:hill;
    const high=mode===2&&!behind;
    const extra=Math.max(0,(size?.height??0)-1.6);
    const goal=((high?HIGH.back:8.8)+extra)*Math.cos(lift)*(reducedMotion||behind||inspecting?1:1+envelope.trail);
    let r=goal;
    // Keep the chase camera out of houses when reversing into a courtyard.
    for(let d=2.4;d<=goal;d+=.6)if(blocked(x-dx*d,z-dz*d,.25,true)){r=Math.max(2.4,d-.46);break}
    if(behind!==wasBehind)distance=goal;
    distance=Math.min(r,distance+dt*6);
    const near=clamp(1-distance/goal,0,1);
    const rise=(high?HIGH.up:(behind?2.6:3.47)+extra)+Math.sin(lift)*7+near*2.7;
    const cx=x-dx*distance,cz=z-dz*distance;
    camera.position.set(cx,Math.max(H(cx,cz)+1.2,aboveSchool?schoolRoof(cx,cz)+1.4:-Infinity,y+up*(aboveSchool?1:.55)+rise-slope*distance*.61)+bump*.36,cz);
    camera.fov=(high?57:51)+Math.max(0,1.47-camera.aspect)*17+near*15+slant*10;
    const far=(high?HIGH.ahead:12)*(1-near)**2.4;
    gaze.set(x+dx*far,y+up*(aboveSchool?1:.85)+.06+slope*far*.52+(high?.5:extra*.35)+slant*1.35,z+dz*far);
    const view=services.boxes.view(car);
    room=services.boxes.filming&&!room?1:clamp(room+(view?dt:-dt)/.8,0,1);
    if(view)stand.copy(view.from);
    if(room>0){
      const k=room*room*(3-2*room);
      camera.position.lerp(stand,k);gaze.lerp(view?view.to:middle.set(x,y+.8,z),k);camera.fov+=((camera.aspect<1?68:47)-camera.fov)*k;
    }
    camera.lookAt(gaze);
  }
  wasBehind=behind;
  if(!reducedMotion&&!inspecting&&!filmed)camera.fov+=envelope.fov;
  if(task.mood){
    // A slow, gentle sway. The car itself drives as always.
    sway+=dt;camera.rotateZ(Math.sin(sway*.9)*.045*task.mood);camera.fov+=Math.sin(sway*.62)*4.5*task.mood;
  }
  const usual=Math.tan(camera.fov*Math.PI/360);
  if(scenic){fit(scenic,scenic);reel.frozen()}
  else fit(usual*(inside?share(CABIN)*seat.field:filmed||inspecting?1:share(ROAD)),usual);
  perf.to('satiksmes auto un laiks');flakes(dt,camera,tall);tins.update(dt,x,z);passers.update(dt,life,camera.position);if(alone)passers.clear();dark(camera,tall,car,pitch,!alone&&life?.cars.length?others.concat(life.cars):others,!rolling);
  lightning(dt,camera);rain(dt,camera,tall,car,others);lawn(camera,x,z);
  if(!veiled())pictures=false;else if(!pictures)return;
  if(posing())return studio.draw(shape);
  if(basicView){renderer.render(scene,camera);if(driving)fence?.();return}
  if(measure)timer.begin();
  try{
   perf.to('ūdens spogulis');water.reflect(renderer,scene,camera,dt);perf.to('zīmēšana');
   mask(inside&&post.masks);
   // From the driver's seat a phone goes without the blur: little of it is seen there, and the car can be drawn first.
   const windless=filmed||staged||inspecting||inside||reel||fall||under||air?.roof;
   speedFx.render(renderer,camera,filmed||staged||inside&&level!=='full'?0:envelope.blur,dir+car.slip+(behind?Math.PI:0),behind?-pitch:pitch,body,auto.cabinGroup,
    windless?null:{lines:envelope.lines,flow:envelope.flow,light:1-.5*sky.night,slip:car.slip,size});
   mask(false);
   perf.to('slapja iela');if(mirrored)mirrored(body,dt,inside,budget?.reflectionDelay);else if(inspecting&&!staged&&!change)reflectStreet();
  }finally{if(measure)timer.end();else if(driving)fence?.()}
  // A shader built on the way stays too: thrown away with a piece of the ground, it would stop him again at the next visit.
  const {length}=renderer.info.programs;if(length!==held){prepare.keep();held=length}
 }
 let held=0;
 function picture(target,x,z,dir,pitch=0,zoom=1,hour=13,life=null,lift=2.45){
   const now=sky.hour;setHour(hour); // compared with photographs taken by day
   // A second view of our own geometry.
   const w=Math.max(1,target.clientWidth||target.width),h=Math.max(1,target.clientHeight||target.height);
   resize(w,h,Math.min(1.5,devicePixelRatio));
   land.gently(false);saloons.finish(x,z);for(const f of updates)f(x,z);land.gently(gentle);
   for(const obj of sites)obj.visible=Math.hypot(obj.position.x-x,obj.position.z-z)<495;
   thin(x,z);
   body.visible=false;if(change)change.old.group.visible=false;company.hide(true);if(life)passers.update(0,life,{x,z});else passers.hide();errand.hide();arrows.hide();barriers(null);crowd(null);starts.hide();waiting.hide();checkpoint(0);
   airLife(0,{x,z,dir,speed:0},[],life,h);
   camera.position.set(x,H(x,z)+lift,z);
   camera.rotation.set(pitch,-dir,0,'YXZ');
   camera.fov=clamp(2*Math.atan(.94/camera.aspect/zoom)*180/Math.PI,21,106);
   services.update(0,x,z,0);services.hide(); // it asks how far the camera is from its cars
   shown.bend.fill(0);
   camera.updateProjectionMatrix();flakes(0,camera,h);
   dark(camera,renderer.domElement.height,life?.cars.length?camera.position:null,0,life?.cars,false);
   rain(0,camera,h,car,[],false);lawn(camera,x,z);if(!basicView)water.reflect(renderer,scene,camera,0);post.render(camera);
   target.width=canvas.width;target.height=canvas.height;
   target.getContext('2d').drawImage(canvas,0,0);
   body.visible=true;setHour(now);
 }
 /** Where the camera of the last frame is and looks. */
 function view(){
  const {x,y,z}=camera.position,d=camera.getWorldDirection(new T.Vector3());
  return {mode,inspecting,x,y,z,dir:Math.atan2(d.x,-d.z),pitch:Math.asin(clamp(d.y,-1,1)),fov:shown.bend[0]?Math.atan(shown.middle)*360/Math.PI:camera.fov};
 }
 /**
  * The last frame as a picture, without motion blur. Copied at once, the drawing buffer is not kept.
  * `part` {x,y,w}, all 0..1 of the frame, is drawn anew as large as the whole, so it shows more.
  */
 function snapshot(part){
  const copy=document.createElement('canvas'),{aspect}=camera,g=copy.getContext('2d');
  // On a curved screen the parts are bent too: there it is cut out of the whole picture.
  const {width:w,height:h}=canvas,cut=part&&shown.bend[0]&&part;if(cut)part=null;
  if(part)camera.setViewOffset(canvas.width,canvas.height,part.x*canvas.width,part.y*canvas.height,part.w*canvas.width,part.w*canvas.height);
  try{
   post.render(camera);
   copy.width=w;copy.height=h;
   if(cut)g.drawImage(canvas,cut.x*w,cut.y*h,cut.w*w,cut.w*h,0,0,w,h);else g.drawImage(canvas,0,0);
  }finally{
   // The street behind the panel stays as it was.
   if(part){camera.clearViewOffset();camera.aspect=aspect;camera.updateProjectionMatrix();post.render(camera)}
  }
  return copy;
 }
 const look=looker(scene,camera,()=>body,aimed);
 /** Draws the driver's place and its mirrors once behind the loading screen: the graphics card needs seconds for the first time. */
 async function sitInside(){
  const before=[mode,inspecting],gl=renderer.getContext();
  [mode,inspecting]=[1,false];mirrorTime=Infinity;
  try{withEffects(()=>draw(0,0,0,0,0))}finally{[mode,inspecting]=before;mirrorTime=Infinity}
  // The card works on by itself. The bar stays until it is done, but never for long.
  const done=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),from=performance.now();gl.flush();
  do await step(.98,true);while(gl.getSyncParameter(done,gl.SYNC_STATUS)!==gl.SIGNALED&&!gl.isContextLost()&&performance.now()-from<15000);
  gl.deleteSync(done);
 }
 /**
  * What would only make him wait before the first drive, a car at each step. `true` after a small step, the next may follow in the next frame.
  * A weak phone has no memory for cars nobody sees, except for those whose model it has already.
  */
 let chores=null,quiet=0,last=0,freely=false,atShop='';
 // The cars for sale beside the road are not worth that he stands still for each of their shaders. They get them behind a menu or when he stands at them.
 // Known for DAYS after the last long one: most visits have only a few of them.
 let slowly=false;const SLOW='priekule-leni-seideri',DAYS=3*864e5;try{slowly=Date.now()-localStorage.getItem(SLOW)<DAYS}catch{}
 const shadersSoFar=()=>firstCount()+handedCount(),firsts=firstWatch(shadersSoFar,slowly,()=>{try{localStorage.setItem(SLOW,Date.now())}catch{}});
 function*errands(){
  if(poor)return;
  // His own, so that the garages open at once.
  if(!light)for(const small of services.boxes.ahead())if(small)yield true;else{yield;while(!services.boxes.finish())yield true}
  // The shaders of the others: they stay, the cars themselves have then done their part. On a computer the models still come from the server while he drives.
  const waiting=new Set(blind?[]:outfits.filter(o=>!known.has(o)&&(!(touch||xbox)||available(o.kind))));
  while(waiting.size){
   let next;for(const o of waiting)if(available(o.kind)){next=o;break}
   if(!next){yield;continue}
   waiting.delete(next);
   const work=gradual(stranger(next));while(!work.work(left()))yield true;
   const auto=work.made;auto.group.userData.whose='fonā';const ready=prepare(auto.group,false);
   yield;while(!ready())yield true;
   known.add(next);auto.dispose();yield;
  }
 }
 /**
  * Call it in every frame: a car takes a part of a second to build, in small steps. `behind` a menu one follows the other,
  * while he only stands (`resting`) it is done seldom, and never while he looks round. Where each new shader stops the picture
  * for long, he would see it stand still ten times in a row: there it waits for a menu, and then for a while after each long one.
  * `covered`: the loading screen is over this frame.
  */
 function rest(resting,behind=false,covered=false){
  const now=performance.now();if(covered)firsts.skip();else firsts.frame(now);
  if(behind&&firsts.slow&&firsts.busy)return;
  if(behind&&services.waits){const before=shadersSoFar();freely=true;services.finish();freely=false;if(shadersSoFar()>before){last=now;return}}
  if(!chores||(touch||xbox)&&light&&!behind)return;
  if(!resting||drag||firsts.slow&&!behind){quiet=now+4000;return}
  if(behind)quiet=Math.min(quiet,last+400);
  if(now<quiet)return;
  const {done,value}=chores.next();
  if(done)chores=null;else if(!value){last=performance.now();quiet=last+4000}
 }
 /** Prepares the streets around the car and every shader, so that the first frame does not freeze the page. */
 /**
  * Where the browser cannot build shaders beside the game (Firefox), each one that is new while driving stops the picture for a third of a second.
  * So there every model that can come along is made once before the drive, and its shaders stay. One at a time, on the start page if there is time.
  */
 const cars=[],known=new Set(),missed=new Set(),outfits=everyOutfit(Object.keys(specs),touch||xbox||light);
 function*stranger({kind,ghost,...look}){const auto=yield*carSteps(kind,{remote:true,plate:'BEMBIS',...look});if(ghost)haunt(auto.group);return auto}
 async function fleet(enough,step){
  if(!blind||touch||light)return;
  for(const [i,outfit] of outfits.entries()){
   const {kind}=outfit;
   if(enough())return;
   if(known.has(outfit))continue;
   if(!available(kind)){
    if(missed.has(kind))continue;
    await within(loadCar(kind).catch(()=>{}),10000);
    if(!available(kind)){missed.add(kind);continue}
   }
   const auto=atOnce(stranger(outfit)),before=renderer.info.programs.length;known.add(outfit);
   prepare.compile(auto.group);
   // Kept until everything has been drawn once. A car without a shader of its own has nothing to show there.
   if(renderer.info.programs.length>before)cars.push(auto);else auto.dispose();
   await step((i+1)/outfits.length);
  }
 }
 /**
  * Any other browser builds them beside the game, but the card still stops for each, and the first car of another kind has a dozen. So a computer
  * makes them after the town while the start page is open, one car after the other. Whatever is left then comes in errands().
  */
 let meeting=null,greeted=false; // greeted: the cars of the others are done
 const AROUND=10000,CLICKED=6000; // ms for them on the start page and on the loading screen
 async function learn(group,fresh,enough,pause){
  while(!enough()&&!fresh.every(p=>p.isReady()))await pause(true);
  if(!enough()){for(const p of fresh)p.getUniforms();for(const _ of meet(group,false)){await pause();if(enough())break}}
 }
 /**
  * The very cars that drive in the town now. All of them are built in his first seconds, wherever they are, so without this the card stopped for
  * each of their shaders right after the start. All are handed over first, as it makes several beside each other. `most` ms, the rest comes while he drives.
  */
 async function around(others,most,enough,step){
  const until=performance.now()+most,over=()=>enough()||performance.now()>until,{programs}=renderer.info,made=[];
  let list=null; // he who has clicked waits neither for the answer of the server nor for the models
  (async()=>{const all=await others();await Promise.allSettled(all.map(o=>loadCar(o.kind)));list=all})().catch(()=>{list=[]});
  while(!list&&!over())await step(true);
  if(!list)return;
  try{
   for(const o of list){
    if(over())break;if(!available(o.kind))continue;
    const work=gradual(stranger(o));while(!work.work(over()?Infinity:8))await step();
    const auto=work.made,old=new Set(programs);prepare.compile(auto.group);prepare.keep();made.push({auto,fresh:programs.filter(p=>!old.has(p))});await step();
   }
   for(const {auto,fresh} of made)await learn(auto.group,fresh,over,step);
   greeted=!over();
  }catch(e){console.warn(e)} // nobody's car may keep him from the start
  finally{for(const {auto} of made)auto.dispose()}
 }
 async function strangers(enough,step){
  const list=outfits.filter(({kind})=>!navigator.connection?.saveData||available(kind)),{programs}=renderer.info;
  for(const [i,outfit] of list.entries()){
   const {kind}=outfit,pause=wait=>step((i+1)/list.length,wait);
   // It may take long to come, and he who has clicked does not wait for it.
   let came=false;loadCar(kind).catch(()=>{}).finally(()=>{came=true});
   for(const from=performance.now();!came&&!enough()&&performance.now()-from<10000;)await pause(true);
   if(enough())return;
   if(!available(kind))continue;
   const work=gradual(stranger(outfit));while(!work.work(enough()?Infinity:8))await pause();
   const auto=work.made,old=new Set(programs);prepare.compile(auto.group);prepare.keep();known.add(outfit);
   const fresh=programs.filter(p=>!old.has(p));
   await learn(auto.group,fresh,enough,pause);auto.dispose();
  }
 }
 /**
  * While the start page is open: hands the shaders of the town to the graphics card, a part at a time, and waits for them. On a
  * computer that is most of the whole loading, and the card does it by itself. `at` is where he will begin. `step` as for makeWorld, 0..1; true from `enough()` ends it.
  */
 async function shadersAhead(at,step,enough,others=()=>[]){
  land.grass(quality.value);if(lean)pages?.move(at.x,at.z);
  // What warm() makes for the place where he will stand has shaders of its own.
  track.build();track(2100,-1300);await step(.02);
  for(const [i,f] of updates.entries()){if(enough())return;f(at.x,at.z);await step(.02+.13*(i+1)/updates.length)}
  scene.updateMatrixWorld(true);
  await compileParts(renderer,scene,camera,part=>step(.15+.2*part),enough);
  if(enough())return;
  withEffects(post.compile);await fleet(enough,part=>step(.35+.45*part));
  if(halls)for(const _ of services.boxes.early([{kind:'golf'},{kind:'bmw'}])){if(enough())return;await step(.8)}
  const {programs}=renderer.info;
  while(!enough()){
   const done=programs.filter(p=>p.isReady()).length;if(done===programs.length)break;
   await step(.35+.45*done/programs.length,true);
  }
  // Drivers finish a program on its first draw. Use the same small target and record of drawn programs as warm().
  if(enough())return;
  for(const part of drawParts(cars,4)){
   await step(.8+.15*part);
   if(enough())return;
  }
  if(!light)for(const bytes of townPictures()){
   if(bytes)await step(.95);
   if(enough())return;
  }
  if(!blind)await around(others,AROUND,enough,wait=>step(.96,wait));
  if(enough())return;
  // Nobody waits for these, and the page says that all is ready.
  if(!blind&&!touch&&!xbox&&!enough())meeting=(async()=>{
   // The lamps of the hangar differ from those of the town, so his first look into it took over forty new shaders at once.
   for(const _ of services.boxes.early([...new Set([car.kind,'golf','bmw'])].map(kind=>({kind})))){if(enough())return;await step(1)}
   // With light graphics the cars of others have none of the shaders of the three in the yard of Baznīcas iela 16: sixteen at once for whoever drives past.
   if(light){
    const cars=saloons.early(),{programs}=renderer.info;let next;while(!(next=cars.next()).done){if(enough())return;await step(1,next.value)}
    const yard=next.value,old=new Set(programs);
    if(yard){prepare.compile(yard);prepare.keep();await learn(yard,programs.filter(p=>!old.has(p)),enough,wait=>step(1,wait))}
   }
   await strangers(enough,(part,wait)=>step(1,wait));
  })().catch(e=>console.warn(e));
 }
 function* townPictures(){
  const all=new Set();
  scene.traverse(o=>{for(const m of [].concat(o.material||[],o.customDepthMaterial||[]))all.add(m)});
  yield* upload([...all]);
 }
 /** Gets everything ready for the first drive. Tells how long its parts took, in milliseconds: the wait for the shaders and the first drawing with each. */
 async function warm(others){
  const took={began:performance.now(),shaders:0,first:0,ready:0,all:0};
  await meeting;const asked=!greeted&&!blind&&!touch&&!xbox&&!basicView&&others?.();
  land.grass(quality.value);
  // The town was built before anybody knew where he begins. The houses there come back now.
  if(lean&&pages)for(const from=performance.now();pages.move(car.x,car.z),!pages.ready&&performance.now()-from<10000;)await step(.68,true);
  scene.updateMatrixWorld(true);
  // The things beside the Līgo track, whole and near enough to make all their lists: otherwise the first visit freezes the picture.
  track.build();track(2100,-1300);await step(.68);
  // Cars in garages and lots are not needed for the first picture: they come when he is near, or in rest().
  chores=errands();quiet=performance.now()+4000;
  saloons.finish(car.x,car.z);
  for(const [i,f] of updates.entries()){f(car.x,car.z);await step(.68+.08*(i+1)/updates.length)}
  if(basicView){unveiled=true;land.gently(gentle=true);await step(.98);return took}
  const handing=performance.now(); // the shaders begin here
  if(touch||xbox)await compileParts(renderer,scene,camera,part=>step(.76+.02*part));
  else{renderer.compile(scene,camera);services.boxes.room()}
  await fleet(()=>false,part=>step(.76+.02*part));
  if(halls)for(const _ of services.boxes.early())await step(.78);
  // All cars far away share one shader. A box is enough of a car for it, otherwise the first player far down the street stops the picture.
  const box=new T.Group(),far=farCar({group:box,chassis:box.add(new T.Mesh(new T.BoxGeometry(),new T.MeshPhongMaterial())),wheels:[]});
  far.work(Infinity);prepare.compile(far.mesh);cars.push({group:far.mesh,dispose:far.dispose});
  withEffects(post.compile);updates[0].prime(scene);
  // The browser builds the shaders in the background. Where it cannot, all of them count as ready at once.
  const from=performance.now(),{programs}=renderer.info;let most=-1,moved=from;
  for(;;){
   if((touch||xbox)&&renderer.getContext().isContextLost())throw Error('WebGL context lost');
   const done=programs.filter(p=>p.isReady()).length;
   await step(.78+.2*done/programs.length,true);
   took.ready=done;took.all=programs.length;const now=performance.now();if(done>most){most=done;moved=now}
   // A phone that tells nothing new for long will not: the rest is built when it is drawn.
   if(done===programs.length||now-from>60000||(touch||xbox)&&now-moved>20000)break;
  }
  took.shaders=performance.now()-handing;const drawing=performance.now();
  // What three asks about each of them at first use, also for those that are not in sight yet.
  for(const [i,p] of [...programs].entries()){if(p.isReady())p.getUniforms();if(i%20===19)await step(.98)}
  // A phone gets a few at a time: it must go on answering.
  if(light)for(const _ of drawParts(cars,6))await step(.98);else drawAll(cars);
  // three.js measures a thing when it first looks for it, and the fences of the town alone have 120 000 corners.
  scene.traverse(o=>{const g=o.geometry;if(g&&!o.isInstancedMesh&&!g.boundingSphere&&g.attributes.position)g.computeBoundingSphere()});
  took.first=performance.now()-drawing;prepare.keep();for(const auto of cars)auto.dispose();cars.length=0;
  // The first look at a wood or a workshop would otherwise wait for its pictures.
  if(!light)for(const bytes of townPictures())if(bytes)await step(.98);
  if(asked)await around(()=>asked,CLICKED,()=>false,wait=>step(.98,wait));
  await sitInside();unveiled=true;pages?.begin(car.x,car.z);
  // From here on somebody is driving: a jump to the start of a race must not stop the picture.
  land.gently(gentle=true);return took;
 }
 /** Whether the yellow Getz lies in the ditch, to be seen and to be hit. */
 function wreck(on){
  bays.wreck(on);wreckSolid(on);
  // Its shadow is in the big map of the standing things, which is not redrawn by itself.
  scene.traverse(o=>{if(o.isDirectionalLight)o.shadow.needsUpdate=true});
 }
 /**
  * Gets the things of an acted scene ready behind its loading screen, while they are still hidden. Shown any earlier, the next frame would wait for
  * all their shaders at once, and that screen would stand still for seconds.
  */
 /** Milliseconds of a frame for a scene, while nobody drives: more behind the loading screen than behind the menu of a workshop, which must go on answering. */
 const sceneTime=()=>veiled()?30:8;
 const curtain=basicView?null:shaderWork({renderer,scene,camera,upload,shadows:set=>updates[0].shades(set,camera),driving:()=>false,slice:sceneTime});
 async function rehearse(set){
  if(basicView)return;
  const frame=()=>new Promise(ok=>requestAnimationFrame(ok));
  try{
   const ready=curtain(set);while(!ready())await frame();
   let since=performance.now();
   for(const _ of meet(set))if(performance.now()-since>sceneTime()){await frame();since=performance.now()}
   updates[0].prime(set);pictures=true;await frame();await frame(); // the shadows are drawn with the next picture
  }catch(e){console.warn('Ainas sagatavošana: '+e.message)}
 }
 /** An acted scene takes the camera and the colours. Afterwards the driver sits where the scene has left him, or `null` twice: as before. */
 function film(next){
  if(next&&!reel)before=mode;body.visible=true;
  reel=next;orbit=lift=0;drag=null;inspecting=showing=false;mirrorTime=Infinity;post.lens=next?next.lens:seat.curve?lens:null;
 }
 let before=0;
 return {basicView,/** In the car of another player, on the seat beside him. */passenger(on){beside=on},/** Whether the houses he may see from here are back in memory, see paging.js. */get near(){return !pages||pages.ready},pages,/** The player looks at his car from all sides. */get looking(){return inspecting||scenery.on},/** The last picture was from the driver's seat. */get seated(){return seated},/** On a computer: he drives before the shaders of all the other cars are there. */get early(){return !touch&&!xbox&&!light&&known.size<outfits.length},/** Below 1 a leap is shown in slow motion. */get rate(){return leap.rate},film,bend:shown.bend,seat:()=>auto,peer:id=>company.shape(id),
  /** Into the driver's seat for the race after a scene, and out of it again to the view the player had. */
  sit(on){if(on)mode=1;else if(before!==null)mode=before;if(!on)before=null},
  rehearse,crash,overturn,crashHits:accident.hits,crashRunUp:accident.runUp,get crashing(){return accident.progress},wreck,
  /** The seat and the screen: per cent, centimetres and the radius of the screen in millimetres. */
  setFit({field,up,back,curve}){
   Object.assign(seat,{field:field/100,up:up/100,back:back/100,curve});
   post.lens=reel?.lens??(curve?lens:null);post.enable(effected&&effects(quality.value));resize();
  },
  /** Shows the driver's place while its settings are open, and afterwards the view from before. */
  peek(on){
   if(on&&!peeked)peeked=[mode,inspecting];
   if(peeked)[mode,inspecting]=on?[1,false]:peeked;
   if(!on)peeked=null;
  },
  studioCar,get posed(){return posed},beginFrame:prepare.beginFrame,
  /** The cars of a race that may start soon, see peers.js. */
  caps:tins,expect:company.expect,/** Whether the cars he will meet are not all ready yet. */get awaits(){return company.awaits()},ahead,finished,get changing(){return !!change},/** While `covered()`, the car he is changing to gets all of its shaders at once and not one in a frame. */hasten(covered){hidden=covered},/** `covered()` tells whether the loading screen lies over the town while a scene is being built. */behind(covered){veiled=covered},visit:land.visit,warm,shadersAhead,resize,reset,rest,straighten,cycle,lookBack(on){backward=on},tour,inspect,show,stage,turnStage,turnTo,screenWay,/** Another colour is only another number, without building the car again. */get sprays(){return !!auto.paint},wheels,orbitBy,setCar,neon,tryOn,screen(rate){shows=rate},pace,get spent(){return quality.spent},get sharp(){return quality.value},/** The screen shows 30 whatever is drawn, see quality.js. */get capped(){return quality.capped},get far(){return farther.value},raise:(level,now)=>auto.raise(level,now),rideOf:level=>auto.rideOf(level),rust(value){auto.rust.value=value},setMotionBlur:speedFx.setIntensity,aim(screen,every){aim(screen,every);resize();land.grass(quality.value)},clearMarks:marks.clear,draw,picture,snapshot,look,view,fragments:debris.update,clearFragments:debris.reset,services,lookDirection:()=>car.dir+orbit+(inspecting||wasBehind?Math.PI:0),debug:{renderer,scene,camera,post}};
}
