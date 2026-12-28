import * as T from 'three';
import {roadHeight} from './height.js';
import {roadQuad} from './road-quad.js';
import {kinds,SHUT,drawSign,drawGlyph,drawShape} from './race-kinds.js';
import {RING} from './race-spots.js';
import {winter} from './season.js';
import {light,medium,calm} from './device.js';
// The starts of the races in the free drive: a thin ring of light round the place, and in its middle the sign of the race
// in worn paint. By night the ring lights the asphalt round it. Snow and gravel hold no paint, there the sign is light, too.
const SEEN=170,AHEAD=80,REACH=11,INNER=7.5,PAINT=4.6; // metres: how far it shows, half the pool of light, half the pattern, half the sign. AHEAD: so much earlier it is made
/** Red: the pattern just inside the ring. Green: the picture. Blue: the outline of the sign. A generator that hands over the canvas after every part. */
function*drawing(kind,size,sign){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const c=canvas.getContext('2d'),q=Math.PI*2;c.fillStyle='#000';c.fillRect(0,0,size,size);
 c.translate(size/2,size/2);
 if(sign){
  // Worn by tyres: chips and flecks, the same ones every time.
  c.save();c.scale(size/108,size/108);drawShape(c,kind,'#00f',6);drawGlyph(c,kind,'#0f0','#000');c.restore();
  let seed=7;const random=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let n=0;n<9000;n++){if(n%450===0)yield canvas;c.fillStyle='rgba(0,0,0,'+(.25+random()*.6).toFixed(2)+')';c.beginPath();c.ellipse((random()-.5)*size,(random()-.5)*size,size*(.0008+random()*.0028),size*(.0008+random()*.0028),random()*3,0,7);c.fill()}
  return canvas;
 }
 c.scale(size/2/INNER,size/2/INNER);c.strokeStyle='#f00';c.fillStyle='#f00';
 const arc=(r,R,a,b)=>{c.lineWidth=R-r;c.beginPath();c.arc(0,0,(r+R)/2,a-q/4,b-q/4);c.stroke()};
 if(kind==='sprints')for(let i=0;i<40;i++)arc(5.3+i%2*.45,5.75+i%2*.45,i*q/40,(i+1)*q/40);
 // Two laps, and the line where they begin and end.
 if(kind==='aplis'){for(const r of [5.3,5.85])arc(r,r+.2,.34,q-.34);for(let i=0;i<6;i++)for(let j=0;j<2;j++)if((i+j)%2)arc(5.25+j*.42,5.67+j*.42,-.24+i*.08,-.16+i*.08)}
 if(kind==='drags')for(let i=0;i<4;i++)arc(5.3,6.1,i*q/4+.5,i*q/4+1.07);
 if(kind==='drifts')for(let s=0;s<4;s++)for(const w of [0,.45])for(let i=0;i<14;i++){const r=6.15-w-i*.03;arc(r-.24,r,s*q/4+i*.08,s*q/4+i*.08+.07)}
 if(kind==='radars')for(const [r,n] of [[6.05,20],[5.6,14]])for(let i=0;i<n;i++)arc(r-.2,r,i*q/n+.05,(i+.62)*q/n);
 if(kind==='ligo')for(let i=0;i<26;i++){const a=i*q/26;c.beginPath();for(const [r,b] of [[5.5,0],[6.1,.08],[5.9,.24],[5.3,.1]])c.lineTo(Math.sin(a+b)*r,-Math.cos(a+b)*r);c.fill()}
 // Three go on, the fourth is dropping out.
 if(kind==='izkrisana'){for(let i=0;i<3;i++)arc(5.5,6,(i-1.5)*q/4+.1,(i-.5)*q/4-.1);for(let i=0;i<7;i++)arc(5.5,6,q*3/8+.14+i*.19,q*3/8+.22+i*.19)}
 // Two in turn, each with a tail behind him.
 if(kind==='lideris')for(let s=0;s<2;s++)for(let i=0;i<16;i++)arc(5.8-.022*i,5.82+.022*i,s*q/2+i*.17,s*q/2+i*.17+.13);
 // Two face to face, and the lights between them.
 if(kind==='ielas')for(let s=0;s<2;s++){arc(5.4,5.95,s*q/2+.42,(s+1)*q/2-.42);for(let i=-1;i<2;i++)arc(5.4,5.95,s*q/2+i*.2-.05,s*q/2+i*.2+.05)}
 // Everybody in his own piece of the ring, side by side.
 if(kind==='kopa')for(let i=0;i<8;i++){arc(5.3,5.7,i*q/8+.06,(i+1)*q/8-.06);arc(5.9,6.1,i*q/8+.22,(i+1)*q/8-.22)}
 // Five laps, and one of them takes the long way round.
 if(kind==='gonka')for(let i=0;i<5;i++){const a=(i-.5)*q/5+.1,b=(i+.5)*q/5-.1;arc(5.2,5.5,a,b);if(i)continue;arc(5.85,6.15,a,b);for(const e of [a,b-.05])arc(5.2,6.15,e,e+.05)}
 // Crates in a row, and the straps between them.
 if(kind==='piegades')for(let i=0;i<14;i++){arc(5.25,6.1,i*q/14+.04,i*q/14+.24);arc(5.6,5.75,i*q/14+.24,(i+1)*q/14+.04)}
 return canvas;
}
/** `glance(canvas)` has the graphics card carry out what was drawn so far. */
export function raceRings(scene,glance,allocate){
 const ground=roadHeight(),size=light?256:512,fine=light?256:medium?512:1024,sheets=new Map(),shown=new Map(),colour=new T.Color();
 /** Both pictures of a kind. They are painted when the first one of it comes near. */
 const sheet=(kind,sign)=>{
  const key=kind+(sign?'+':'');
  if(!sheets.has(key)){const work=painted(kind,sign);while(!work.next().done);}
  return sheets.get(key);
 };
 function*painted(kind,sign){
  const key=kind+(sign?'+':'');if(sheets.has(key))return;
  if(!allocate){
   if(sign)return;
   // Without shaders the ring and its sign are one transparent decal.
   const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
   const pen=canvas.getContext('2d');
   pen.beginPath();pen.arc(128,128,128*RING/REACH,0,Math.PI*2);
   pen.strokeStyle=kinds[kind].line;pen.lineWidth=4;pen.stroke();
   drawSign(pen,128,128,42,kind);
   const map=new T.CanvasTexture(canvas);map.offset.set(.5,.5);map.repeat.set(.5,.5);
   sheets.set(key,map);return;
  }
  const work=drawing(kind,sign?fine:size,sign);let step;
  while(!(step=work.next()).done){glance(step.value);yield}
  // Finish the upload on the approach. Otherwise both canvases go to the card on the first visible frame.
  const canvas=step.value,width=canvas.width,rows=Math.min(width,262144/width);
  const texture=allocate(width,light?2:8);
  for(let from=0;from<width;from+=rows){
   yield;
   texture.put({canvas,from,rows,last:from+rows===width});
  }
  sheets.set(key,texture.map);
 }
 /** The next ring on the way is made a little in every frame, one at a time. */
 let job=null;
 function*making(s){yield* painted(s.kind,false);yield;yield* painted(s.kind,true);yield;if(!shown.has(s.id))shown.set(s.id,make(s))}
 /** A piece of the road under the drawing. Beyond `road`, half its width in shares of `half`, it is marked as the side. */
 const flat=(s,half,long,lift,road=1)=>{
  const f=[Math.sin(s.dir),-Math.cos(s.dir)],pt=(a,b)=>[s.x-f[1]*a*half+f[0]*b*long,s.z+f[0]*a*half+f[1]*b*long,a,b],out={xyz:[],uv:[],index:[]},side=[],g=new T.BufferGeometry();
  for(const [a,b,mark] of road<1?[[-1,-road,1],[-road,road,0],[road,1,1]]:[[-1,1,0]]){
   roadQuad(ground,out,pt(a,-1),pt(b,-1),pt(b,1),pt(a,1),lift);while(side.length<out.xyz.length/3)side.push(mark);
  }
  g.setAttribute('side',new T.Float32BufferAttribute(side,1));
  g.setAttribute('position',new T.Float32BufferAttribute(out.xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(out.uv,2));
  g.setIndex(out.index);g.computeVertexNormals();return g;
 };
 const mesh=(g,material,order,name)=>{const m=new T.Mesh(g,material);m.name='Priekule · sacīkstes '+name;m.renderOrder=order;m.matrixAutoUpdate=false;m.visible=false;scene.add(m);return m};
 function make(s){
  const own={level:{value:0},night:{value:0},sign:{value:0},ring:{value:1},map:sheet(s.kind),glyph:sheet(s.kind,true)},long=PAINT,half=Math.min(PAINT*.81,s.wide*.5);
  // --- the light. It ignores the haze and the dusk, see night.js.
  const beam=new T.MeshBasicMaterial({transparent:true,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-12,premultipliedAlpha:true});
  if(!allocate){
   beam.map=own.map;
   own.light=mesh(flat(s,REACH,REACH,.05),beam,1,'gaisma');own.beam=beam;
   return own;
  }
  beam.customProgramCacheKey=()=>'race-ring';
  beam.onBeforeCompile=p=>{
   Object.assign(p.uniforms,{level:own.level,night:own.night,sign:own.sign,ring:own.ring,sheet:{value:own.map},glyph:{value:own.glyph},halfs:{value:new T.Vector2(REACH/half,REACH/long)}});
   p.vertexShader='attribute float side;varying vec3 spot;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n spot=vec3(uv,length((modelViewMatrix*vec4(position,1.)).xyz));')
   // Beside the road it also lies over the pavement, and over the banks of snow: there it is tested as if it were nearer.
   .replace('#include <project_vertex>',`#include <project_vertex>
    if(side>.5){vec4 near=projectionMatrix*vec4(mvPosition.xyz*(1.-min(.4,${winter?'2.6':'.9'}/max(.1,length(mvPosition.xyz)))),1.);gl_Position.z=near.z/near.w*gl_Position.w;}`);
   p.fragmentShader='varying vec3 spot;uniform float level,night,sign,ring;uniform vec2 halfs;uniform sampler2D sheet,glyph;\n'+p.fragmentShader.replace('#include <map_fragment>',`
    float r=length(spot.xy)*${REACH.toFixed(1)},px=fwidth(r),off=r-${(RING-.09).toFixed(2)};
    // A line of eighteen centimetres. Far away it stays a pixel wide and grows fainter instead of breaking up.
    float width=max(.09,px*.6),line=(1.-smoothstep(width*.65,width*1.35,abs(off)))*min(1.,.16/width);
    float soft=off<0.?.30*pow(clamp(1.+off/2.3,0.,1.),2.):.26*pow(clamp(1.-off/.8,0.,1.),2.);
    // By night the light spills on over the road and fades there. The stones of the asphalt break it up.
    float grain=fract(sin(dot(floor(spot.xy*${(REACH*18).toFixed(1)}),vec2(12.9898,78.233)))*43758.5453);
    grain=mix(grain,.5,smoothstep(8.,30.,spot.z));
    float pool=night*(off<0.?.035+.055*smoothstep(-6.4,0.,off):.09*pow(clamp(1.-off/${(REACH-RING).toFixed(1)},0.,1.),2.2))*(.62+.76*grain);
    vec2 at=spot.xy*${(REACH/INNER/2).toFixed(5)}+.5;
    float within=step(max(abs(at.x-.5),abs(at.y-.5)),.5),print=texture2D(sheet,at).r*within*mix(.27,.20,night);
    vec2 on=spot.xy*halfs*.5+.5;
    vec4 drawn=texture2D(glyph,on)*step(max(abs(on.x-.5),abs(on.y-.5)),.5)*sign;
    vec3 tint=diffuseColor.rgb;
    float white=line*mix(.45,.25,night)+print*.7+drawn.g;
    float solid=min(1.,(line*.85+soft+print)*ring+(drawn.g+drawn.b)*.8);
    diffuseColor.rgb=mix(tint,vec3(1.,.93,.86),clamp(white/max(.001,solid),0.,.75));
    diffuseColor.a=solid;
    diffuseColor.rgb=diffuseColor.rgb*solid+tint*pool*ring;`)
    .replace('#include <premultiplied_alpha_fragment>',`
    // By day the light lies over the road, by night it is added to it.
    gl_FragColor.rgb*=level;gl_FragColor.a=diffuseColor.a*level*mix(1.,.25,night);`);
  };
  const paint=winter||s.loose?null:new T.MeshLambertMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  if(paint){
   const seen=own.seen={value:1},ink=own.ink={value:new T.Color()};paint.customProgramCacheKey=()=>'race-paint';
   paint.onBeforeCompile=p=>{
    Object.assign(p.uniforms,{glyph:{value:own.glyph},seen,ink});
    p.vertexShader='varying vec2 spot;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n spot=uv;');
    p.fragmentShader='varying vec2 spot;uniform sampler2D glyph;uniform float seen;uniform vec3 ink;\n'+p.fragmentShader.replace('#include <map_fragment>',`
     vec4 worn=texture2D(glyph,spot*.5+.5);
     diffuseColor.rgb=mix(ink,vec3(.80,.77,.70),clamp(worn.g/max(.001,worn.g+worn.b),0.,1.));
     diffuseColor.a=max(worn.g,worn.b)*seen;`)
    // The paint sends the headlights back, as the lines of the road do.
    .replace('#include <aomap_fragment>',`#include <aomap_fragment>
     if(nightState[0].y>0.)reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.95,.84)*min(.35,headlight(cameraPosition-vViewPosition*mat3(viewMatrix),0)*.35);`);
   };
  }
  own.light=mesh(flat(s,REACH,REACH,.05,s.wide/2/REACH),beam,1,'gaisma');own.beam=beam;
  if(paint){own.paint=mesh(flat(s,half,long,.004),paint,-1,'krāsa');own.paint.receiveShadow=true}
  return own;
 }
 // Over the race he is on his way to stands a faint column, to be seen above the roofs.
 const column=new T.Mesh(new T.CylinderGeometry(1.1,1.1,70,16,1,true),new T.MeshBasicMaterial({transparent:true,opacity:.1,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,fog:false}));
 column.name='Priekule · sacīkstes stabs';column.renderOrder=3;column.visible=false;scene.add(column);
 // One that nobody sees, so that the shaders are built while the game loads and not on the way to the first race.
 make({x:0,z:0,dir:0,wide:6,kind:'sprints',loose:false});
 let clock=0;
 function hide(){for(const o of shown.values()){o.light.visible=false;if(o.paint)o.paint.visible=false}column.visible=false}
 return {hide,
  /** `list` are the spots of race-spots.js with {shut}, or null while there is something else to do. `active` is the race at the car, `goal` the one marked on the map. */
  update(dt,x,z,night,list,active='',goal=''){
   if(!list)return hide();
   clock+=dt;column.visible=false;
   if(job?.next().done)job=null;
   for(const s of list){
    const d=Math.sqrt((s.x-x)**2+(s.z-z)**2);let o=shown.get(s.id);
    if(s.id===goal){
     column.visible=d>12;column.position.set(s.x,ground(s.x,s.z)+35,s.z);
     column.material.color.set(kinds[s.kind].line);column.material.opacity=(.07+.06*night)*Math.min(1,(d-12)/25)*(calm?1:.88+.12*Math.sin(clock*2));
    }
    if(!o&&!job&&dt>0&&d<SEEN+AHEAD)job=making(s);
    if(d>=SEEN){if(o){o.light.visible=false;if(o.paint)o.paint.visible=false}continue}
    if(!o){
     if(dt>0)continue; // it fades in as soon as it is ready
     shown.set(s.id,o=make(s)); // behind the loading screen
    }
    const far=Math.min(1,(SEEN-d)/40),here=s.id===active;
    // A night race sleeps by day. One that is still shut has no light, and on snow only a trace of its sign.
    const awake=s.shut?0:s.night?.3+.7*night:1;
    colour.set(s.shut?SHUT.line:kinds[s.kind].line);o.beam.color.copy(colour);
    o.level.value=far*(calm||here?1:.93+.07*Math.sin(clock*2))*(here?1.25:1)*(s.shut?.3:awake)*(1-.5*night);
    if(!allocate){o.beam.opacity=Math.min(1,o.level.value);o.beam.color.set(0xffffff)}
    o.night.value=night;o.ring.value=s.shut?0:1;o.sign.value=o.paint?0:.62;
    o.light.visible=!s.shut||!o.paint;
    if(o.paint){o.paint.visible=true;o.ink.value.copy(colour);o.seen.value=far*(s.shut?.34:.72)}
   }
  }};
}
