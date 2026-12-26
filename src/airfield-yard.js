// What stands about on the old airfield: the windsock, painted tyres along the edges of the runway,
// boards with the distance left, and between the hangar and the runway the things nobody has taken away.
// The hangar gets rusty corrugated doors, and through the gap between them one can look inside.
import * as T from 'three';
import {runway,runwayLength,runwayPoint,runwayWidth} from './airfield.js';
import {trackOf} from './drift-tracks.js';
import {onAirfield,town} from './town.js';
import {roadHeight} from './height.js';
import {instances,kit} from './instances.js';
import {nightDeclare,nightUniforms} from './night.js';
import {calm,light,medium,pick} from './device.js';
import {winter} from './season.js';

const TAU=Math.PI*2,rust=0x7a4528,old=0x8d4f2c,steel=0x7d807c,concrete=0xa5a096,wood=0x857058;
const dice=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
/** Angle of a thing whose +Z looks along the runway. */
const [[ax,az],[bx,bz]]=runway,ALONG=Math.atan2(bx-ax,bz-az);

/** Half a tyre in the ground, white once. */
function edgeTyre(){
 const k=kit(),n=pick(8,10,14,20);
 const ring=[[.19,-.10],[.27,-.125],[.355,-.12],[.405,-.085],[.42,0],[.405,.085],[.355,.12],[.27,.125],[.19,.10]].map(p=>new T.Vector2(...p));
 return k.add(new T.LatheGeometry(ring,n).rotateX(Math.PI/2),0xffffff,[0,.05,0],[0,0,0],.35).done();
}
function board(){
 const k=kit();
 for(const s of [-1,1])k.box(.06,1.25,.06,steel,[s*.52,.5,-.03],[0,0,0],.7).box(.07,.05,.55,steel,[s*.52,.05,-.2]);
 return k.box(1.36,.82,.035,0x2b2c2a,[0,.88,-.022]).done();
}
function tank(){
 // A fuel tank on two saddles of concrete, with a ladder and a tap.
 const k=kit(),random=dice(12),r=.95,L=4.6;
 const p=[],c=[],tint=new T.Color(),n=pick(12,16,24,32),rows=pick(6,8,14,22);
 const skin=(i,j)=>{const a=TAU*j/n,z=-L/2+L*i/rows;return [Math.sin(a)*r,1.35+Math.cos(a)*r,z]};
 const tone=(i,j)=>{const a=TAU*j/n,low=.5-.5*Math.cos(a),streak=Math.sin(i*2.7+3*Math.sin(j*.7))*.5+.5;tint.set(0x8f9a93).lerp(new T.Color(rust),Math.min(1,.12+low*.75*streak+(random()<.13?.35:0)));return tint};
 for(let i=0;i<rows;i++)for(let j=0;j<n;j++)for(const [a,b] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){p.push(...skin(i+a,j+b));const q=tone(i+a,(j+b)%n);c.push(q.r,q.g,q.b)}
 for(const s of [-1,1])k.add(new T.SphereGeometry(r,n,6,0,TAU,0,Math.PI/2).scale(1,.28,1).rotateX(s*Math.PI/2),0x7e8279,[0,1.35,s*L/2],[0,0,0],.7);
 for(const z of [-1.4,1.4])k.box(1.7,.72,.35,concrete,[0,.30,z],[0,0,0],.7).box(.35,.35,.36,concrete,[-.78,.7,z],[0,0,.5]).box(.35,.35,.36,concrete,[.78,.7,z],[0,0,-.5]);
 for(const z of [-1.7,0,1.7])k.add(new T.TorusGeometry(r+.012,.018,4,n),0x6d5a45,[0,1.35,z]);
 k.add(new T.CylinderGeometry(.26,.26,.22,14),0x77756a,[0,2.38,.4]).add(new T.CylinderGeometry(.31,.31,.05,14),rust,[0,2.51,.4]);
 for(const s of [-.18,.18])k.rod(.02,[1.05,.05,s-.6],[.72,2.35,s-.6],rust,5);
 for(let i=0;i<7;i++)k.rod(.014,[1.02-i*.045,.35+i*.3,-.78],[1.02-i*.045,.35+i*.3,-.42],rust,5);
 k.rod(.05,[0,.42,2.2],[0,.42,2.75],rust,7).rod(.014,[-.12,.58,2.62],[.12,.58,2.62],0xa3322a,5).rod(.012,[0,.42,2.62],[0,.58,2.62],steel,5);
 const rest=k.done(),all=new T.BufferGeometry();
 const join=(name,extra)=>{const a=rest.attributes[name].array,o=new Float32Array(a.length+extra.length);o.set(a);o.set(extra,a.length);all.setAttribute(name,new T.BufferAttribute(o,3))};
 // The skin of the tank is round, not faceted.
 const nn=[];for(let i=0;i<p.length;i+=3){const y=p[i+1]-1.35,l=Math.hypot(p[i],y)||1;nn.push(p[i]/l,y/l,0)}
 join('position',p);join('normal',nn);join('color',c);return all;
}
function slabs(){
 // Slabs of the runway, lifted once and stacked, with laths between them.
 const k=kit(),random=dice(9);
 for(let i=0;i<5;i++){
  const w=2+random()*.02,x=(random()-.5)*.16,z=(random()-.5)*.2,t=(random()-.5)*.05;
  k.box(w,.16,3.0,[0xa9a498,0x9d988c,0xb0aa9d][i%3],[x,.12+i*.235,z],[0,t,0],.82);
  for(const s of [-1,1]){k.box(w*1.01,.07,.09,wood,[x,.035+i*.235,z+s*1.0],[0,t,0]);k.add(new T.TorusGeometry(.07,.011,4,8,Math.PI),rust,[x+s*.7,.20+i*.235,z+1.2],[0,t+.4,0])}
 }
 for(let i=0;i<4;i++){const a=random()*.5-.25;k.box(.28+random()*.3,.14,.3+random()*.3,0x9b968a,[-1.45+random()*.25,.05,-1.2+i*.75],[a,random()*3,a],.7)}
 return k.done();
}
function harrow(){
 const k=kit();
 // Two rows of discs under a frame, drawn by a bar.
 for(const s of [-1,1]){
  k.rod(.028,[-1.5,.27,s*.45-.12],[1.5,.27,s*.45+.12],0x4e4a45,6).box(3.1,.09,.09,old,[0,.62,s*.45],[0,.08*s,0]);
  for(let i=0;i<13;i++){const x=-1.44+i*.24;k.add(new T.SphereGeometry(.42,14,3,0,TAU,0,.72).rotateZ(Math.PI/2).translate(.32,0,0),i%3?rust:0x5d4a3c,[x,.27,s*.45+x*.08],[0,.3*s,0])}
  for(const x of [-1.1,0,1.1])k.box(.05,.40,.07,old,[x,.45,s*.45+x*.08]);
 }
 for(const x of [-1.1,0,1.1])k.box(.08,.08,1.05,old,[x,.64,0]);
 for(const s of [-1,1])k.rod(.04,[s*.9,.62,.5],[0,.42,2.1],old,6);
 return k.rod(.05,[0,.42,2.05],[0,.40,2.45],rust,6).box(.12,.42,.12,wood,[0,.2,2.2]).done();
}
function cart(){
 // A tank on two wheels, last used for spraying the fields.
 const k=kit();
 k.add(new T.CapsuleGeometry(.72,1.5,6,pick(10,14,18,26)).rotateX(Math.PI/2),0x9fa56f,[0,1.38,0],[0,0,0],.55);
 for(const z of [-.75,.75])k.add(new T.TorusGeometry(.735,.022,4,24),rust,[0,1.38,z]).box(1.2,.10,.12,rust,[0,.72,z]);
 for(const s of [-1,1]){
  k.box(.09,.13,2.9,rust,[s*.48,.70,.1]).add(new T.CylinderGeometry(.52,.52,.24,pick(12,14,20,26)).rotateZ(Math.PI/2),0x25241f,[s*.92,.50,-.1],[0,0,0],.8).add(new T.CylinderGeometry(.29,.29,.25,12).rotateZ(Math.PI/2),0x8c5a3a,[s*.925,.50,-.1]);
  k.rod(.045,[s*.48,.70,1.5],[0,.52,2.9],rust,6);
 }
 k.rod(.045,[-.95,.5,-.1],[.95,.5,-.1],0x4a453f,6).add(new T.CylinderGeometry(.21,.21,.14,14),0x7c8058,[0,2.12,.1]).rod(.03,[0,.02,2.6],[0,.55,2.6],steel,6);
 k.rod(.03,[-1.9,.95,-1.75],[1.9,.95,-1.75],0x6c706b,5);for(let i=0;i<9;i++)k.box(.03,.13,.03,0x3b3d39,[-1.8+i*.45,.88,-1.75]);
 return k.rod(.03,[0,.72,-1.4],[0,.97,-1.75],rust,5).done();
}
function drums(){
 const k=kit(),n=pick(8,10,14,20);
 for(const [x,z,c,lying] of [[0,0,0x3f5a72],[.62,.08,rust],[.28,.58,0x74432b],[-.72,.62,0x4a6b4d,true]]){
  const at=(y)=>lying?[x+y-.44,.29,z]:[x,y,z],turn=lying?[0,0,-Math.PI/2]:[0,0,0];
  k.add(new T.CylinderGeometry(.285,.285,.86,n),c,at(.44),turn,lying?1:.62);
  for(const y of [.02,.30,.58,.86])k.add(new T.TorusGeometry(.288,.013,4,n).rotateX(Math.PI/2),c,at(y),turn);
  k.add(new T.CylinderGeometry(.262,.262,.02,n),0x5c4a3b,at(.845),turn).add(new T.CylinderGeometry(.03,.03,.03,7),0x2d2c2a,lying?[x+.43,.29,z+.17]:[x+.17,.875,z],turn);
 }
 return k.done();
}
function pallets(){
 const k=kit(),random=dice(33);
 for(let p=0;p<6;p++){const y=p*.147,t=(random()-.5)*.14,c=Math.cos(t),s=Math.sin(t),x0=(random()-.5)*.08;
  const put=(w,h,d,color,x,yy,z)=>k.box(w,h,d,color,[x*c+z*s+x0,y+yy,-x*s+z*c],[0,t,0]);
  for(const z of [-.35,0,.35])put(1.2,.022,.10,0x7b6a53,0,.011,z);for(const x of [-.53,0,.53])for(const z of [-.35,0,.35])put(.12,.078,.10,0x6f5e49,x,.061,z);
  for(let i=0;i<7;i++)put(.10,.022,.8,[0x8d7a60,0x7f6d55,0x97856a][Math.floor(random()*3)],-.55+i*.183,.123,0);
 }
 return k.done();
}

/** Corrugated leaf of a sliding door, `w` wide and 5.9 m high; rust climbs from the lower edge and runs from the bolts. */
function leaf(w,seed){
 const pos=[],rgb=[],index=[],random=dice(seed),ribs=Math.round(w/.20),rows=pick(6,8,14,24),H=5.88,paint=new T.Color(0xb9c1be),worn=new T.Color(0x8f9793),bad=new T.Color(0x7d4526),dark=new T.Color(0x4d2d1d),q=new T.Color();
 const wave=Array.from({length:ribs*4+1},(_,i)=>[(i>>2)*.2+[0,.035,.10,.135][i%4],[0,.034,.034,0][i%4]]);
 const streaks=Array.from({length:ribs*4+1},()=>random()),cols=wave.length;
 for(let j=0;j<=rows;j++)for(let i=0;i<cols;i++){
  const [x,z]=wave[i],y=H*j/rows,s=streaks[i],low=Math.max(0,1-y/(.45+.9*s*s)),n=.5+.5*Math.sin(x*1.7+seed+y*.9)*Math.sin(y*1.3+x*.6);
  const seam=Math.max(0,1-Math.abs(y-2.96)/.10),run=s>.72&&y<2.96?Math.max(0,1-(2.96-y)/(.6+2*(s-.7)*6)):0;
  pos.push(Math.min(x,w)-w/2,y,z);
  q.copy(paint).lerp(worn,n*.8).lerp(bad,Math.min(1,low*1.05+seam*.45+run*.6+(random()<.03?.4:0))).lerp(dark,low>.72?.5:0).multiplyScalar(z?1:.86);rgb.push(q.r,q.g,q.b);
  if(j&&i){const k=pos.length/3-1;index.push(k-cols-1,k-cols,k,k-cols-1,k,k-1)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(index);
 const flat=g.toNonIndexed();flat.computeVertexNormals();g.dispose();return flat;
}
/** What one sees through the gap: boards with daylight between them, posts, rolls of hay, dust on the floor. One flat pane. */
function inside(){
 const m=new T.ShaderMaterial({fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),...nightUniforms},
  vertexShader:'#include <fog_pars_vertex>\nvarying vec3 at,ray;void main(){at=position;ray=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
  fragmentShader:nightDeclare+`varying vec3 at,ray;
  #include <common>
  #include <fog_pars_fragment>
  float dot_(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}
  float soft(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);return mix(mix(dot_(i),dot_(i+vec2(1.,0.)),f.x),mix(dot_(i+vec2(0.,1.)),dot_(i+1.),f.x),f.y);}
  void main(){
   vec3 d=normalize(ray);d.z=min(d.z,-1e-3);
   // The box behind the pane: 16 m wide, 6.4 high and 66 deep.
   float tx=((d.x>0.?8.:-8.)-at.x)/d.x,ty=((d.y>0.?6.4:0.)-at.y)/d.y,tz=(-66.-at.z)/d.z,t=min(abs(tx),min(abs(ty),tz));
   vec3 p=at+d*t;float deep=-p.z,px=max(.004,t*.0012);
   float door=exp(-deep*.085)*.9;vec3 c;
   if(t==tz)c=vec3(.10,.085,.07);
   else if(t==abs(ty)){
    if(d.y<0.){float n=soft(p.xz*1.3)*.6+soft(p.xz*5.)*.4,joint=min(abs(fract(p.x/3.)-.5),abs(fract(p.z/3.)-.5));c=mix(vec3(.34,.31,.26),vec3(.20,.17,.13),n)*(.55+.45*smoothstep(.0,.012,joint));c*=.35+1.5*door*smoothstep(8.,1.,abs(p.x));}
    else{float beam=smoothstep(.12+px,.12,abs(fract(deep/6.06)-.5)*6.06-.0);c=mix(vec3(.085,.075,.06),vec3(.17,.14,.105),beam)*(.5+door);}
   }else{
    float post=smoothstep(.16+px,.16,abs(fract(deep/6.06+.5)-.5)*6.06),board=fract(deep/.53),id=floor(deep/.53),gap=smoothstep(.012+px,.008,min(board,1.-board)*.53)*step(.35,dot_(vec2(id,d.x>0.?3.:9.)));
    c=mix(vec3(.21,.18,.145),vec3(.15,.13,.105),dot_(vec2(id,1.)))*(.8+.4*soft(vec2(id*3.,p.y*1.7)));
    c*=.45+door+.10*p.y;
    // Daylight between the boards, less of it where the picture gets too small to show it.
    c+=vec3(.95,.93,.86)*gap*(1.-post)*step(.3,p.y)*step(p.y,3.3)*min(1.,.02/px)*(.35+.65*dot_(vec2(id,floor(p.y*.8))));
    c=mix(c,vec3(.105,.09,.075)*(.7+door),post);
   }
   // Rolls of last year's hay stand in three rows, seen from their round ends.
   for(int i=0;i<9;i++){
    float row=float(i/3),z=-5.4-row*4.3;if(d.z*t>z-at.z)continue;
    float s=(z-at.z)/d.z;vec2 q=at.xy+d.xy*s-vec2((float(i%3)-1.)*1.52-3.4+row*3.1,.72+(i==4?1.32:0.));float r=length(q),a=atan(q.y,q.x);
    float edge=.72+.012*sin(a*9.+row);if(r<edge){float turns=.5+.5*sin(r*62.+a+soft(q*9.)*5.);c=mix(vec3(.33,.285,.195),vec3(.19,.158,.105),turns*.6+.4*soft(vec2(a*14.,r*9.)))*(.45+exp(z*.085)*1.05)*(1.-.45*smoothstep(.55,edge,r))*(.75+.35*q.y);}
   }
   c*=${winter?'.72':'.62'}*nightState[0].w;
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
   #include <fog_fragment>
  }`});
 return m;
}

function sock(){
 const p=[],c=[],n=pick(8,10,16,24),L=3.2,rings=pick(5,10,20,30),orange=new T.Color(0xe2591c),white=new T.Color(0xe9e4d8);
 const at=(i,j)=>{const t=i/rings,r=.46-.25*t,a=TAU*j/n;return [t*L,Math.cos(a)*r,Math.sin(a)*r]};
 for(let i=0;i<rings;i++)for(let j=0;j<n;j++){const q=Math.floor(i*5/rings)%2?white:orange;for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){p.push(...at(i+a,j+b));c.push(q.r*.92,q.g*.92,q.b*.92)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g;
}

/** Numbers of the boards, one picture. */
function numbers(list){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=160*Math.ceil(list.length/2);const c=canvas.getContext('2d'),random=dice(3);
 list.forEach((text,i)=>{
  const x=i%2*256,y=Math.floor(i/2)*160;c.save();c.beginPath();c.rect(x,y,256,160);c.clip();
  c.fillStyle='#d9b63a';c.fillRect(x,y,256,160);c.strokeStyle='#1d1d1b';c.lineWidth=7;c.strokeRect(x+9,y+9,238,142);
  c.fillStyle='#1b1b1a';c.textAlign='center';c.textBaseline='middle';c.font='900 104px Arial,sans-serif';c.fillText(text,x+128,y+86,214);
  for(let k=0;k<110;k++){c.fillStyle=['#7a452830','#d9b63a90','#6d624a38'][k%3];c.beginPath();c.ellipse(x+random()*256,y+random()*160,1+random()*9,1+random()*5,random()*3,0,7);c.fill()}
  const g=c.createLinearGradient(0,y+160,0,y+70);g.addColorStop(0,'#5c4a348c');g.addColorStop(1,'#5c4a3400');c.fillStyle=g;c.fillRect(x,y+70,256,90);c.restore();
 });
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=pick(2,4,8,16);return map;
}

export function airfieldYard(scene){
 if(light||medium)return ()=>{};
 const y=roadHeight(),random=dice(1961),updates=[],half=runwayWidth/2;
 const many=(name,near,o)=>{const k=instances(scene,{name:'lidlauks '+name,near,...o});updates.push(k.update);return k};
 const tracks=['eduards2','dubults2','klavs2'].map(trackOf);
 const close=(a,b,d)=>a<d&&a>-d&&b<d&&b>-d&&Math.hypot(a,b)<d;
 /** Is this spot off the tarmac and well away from every drift track? */
 const free=(x,z,r)=>!onAirfield(x,z,r)&&!tracks.some(t=>t.track.some(([u,v])=>close(u-x,v-z,6.5+r)))&&!town.trees.some(([u,v])=>close(u-x,v-z,1.5+r));

 const edge=many('malas riepas',edgeTyre(),{reach:pick(0,0,170,260),shadow:pick(0,0,24,40)});
 for(let d=8;d<runwayLength;d+=16)for(const s of [-1,1]){
  const [x,z]=runwayPoint(d,s*(half+1.25));if(random()<.12||!free(x,z,.45))continue;
  // Faded paint, green with moss, and some have sunk or fallen over.
  edge.put({x,z,y:y(x,z)-random()*.07,yaw:ALONG+Math.PI/2+(random()-.5)*.35,pitch:(random()-.5)*.2,roll:0,scale:.95+random()*.12,color:random()<.2?0x6b6a62:[0xd9d5c6,0xc9c6b6,0xb9bba6][Math.floor(random()*3)],
   solid:{kind:'sign',radius:.3,height:.45}});
 }
 // Metres left, for whoever comes from either end.
 const marks=[1,2,3].flatMap(i=>[-1,1].flatMap(s=>[1,-1].map(way=>({d:i*100,s,way,text:String(way>0?400-i*100:i*100)})))),names=[...new Set(marks.map(m=>m.text))];
 const plate=board(),boards=many('attāluma zīmes',plate,{reach:pick(0,0,220,330),shadow:pick(0,0,40,70)}),cloth={p:[],uv:[],index:[]};
 const tall=160*Math.ceil(names.length/2);
 for(const {d,s,way,text} of marks){
  const [x,z]=runwayPoint(d+way*1.2,s*(half+2.6));if(!free(x,z,.9))continue;
  const yaw=ALONG+(way>0?Math.PI:0),h=y(x,z),c=Math.cos(yaw),n=Math.sin(yaw),i=names.indexOf(text),u=i%2*.5,v=1-(Math.floor(i/2)+1)*160/tall,k=cloth.p.length/3;
  boards.put({x,z,y:h,yaw});
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){cloth.p.push(x+c*a*.67+n*.001,h+.88+b*.40,z-n*a*.67+c*.001);cloth.uv.push(u+(a+1)*.25,v+(b+1)/2*160/tall)}
  cloth.index.push(k,k+1,k+2,k,k+2,k+3);
 }
 const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(cloth.p,3));cg.setAttribute('uv',new T.Float32BufferAttribute(cloth.uv,2));cg.setIndex(cloth.index);cg.computeVertexNormals();
 const faces=new T.Mesh(cg,new T.MeshLambertMaterial({map:numbers(names)}));faces.name='lidlauks · skaitļi';faces.receiveShadow=true;scene.add(faces);

 // Left behind on the grass between the hangar and the runway.
 const lay=(name,shape,places,radius,height)=>{const k=many(name,shape,{reach:pick(0,0,200,300),shadow:pick(0,0,40,80)});
  for(const [d,t,turn] of places){const [x,z]=runwayPoint(d,t);if(free(x,z,radius*.4))k.put({x,z,y:y(x,z)-.03,yaw:ALONG+turn,...radius&&{solid:{kind:'fence',radius,height}}})}return k};
 lay('cisterna',tank(),[[58,58.6,Math.PI/2-.06]],1.3,2.2);
 lay('miglotājs',cart(),[[69.6,59.4,1.2]],1.0,2);
 lay('ecēšas',harrow(),[[78.5,60.6,-.3]],1.1,.7);
 lay('plātnes',slabs(),[[99.2,61,.1],[102.6,60.6,-.12]],1.2,1.1);
 lay('mucas',drums(),[[89.4,62.7,.4],[119.6,64.2,2.4]],.75,.9);
 lay('paletes',pallets(),[[92.4,62.6,.2]],.75,.9);

 // --- the hangar: way-aligned like its model in local-buildings.js
 const shed=new T.Group(),X=-632.67,Z=967.44;shed.position.set(X,y(X,Z),Z);shed.rotation.y=2.43034;scene.add(shed);shed.name='Angāra durvis';
 const iron=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 for(const s of [-1,1]){
  const front=new T.Group();front.position.set(s*33.6,0,0);front.rotation.y=s*Math.PI/2;shed.add(front);
  for(const k of [-1,1]){const w=s<0?4.11:6.48,m=new T.Mesh(leaf(w-.03,s*5+k*3+20),iron);m.position.set(k*(s<0?4.26:3.26),.0,.447);m.castShadow=m.receiveShadow=true;front.add(m)}
  if(s<0){const pane=new T.Mesh(new T.PlaneGeometry(4.5,6.0).translate(0,3.0,0),inside());pane.position.set(0,0,.305);front.add(pane)}
 }
 shed.updateMatrixWorld();

 // --- the windsock
 const flap={value:0},[wx,wz]=runwayPoint(216,46),mast=kit();
 mast.rod(.055,[0,0,0],[0,6.1,0],0xd8d6cc,9).rod(.02,[0,6.02,0],[.5,6.02,0],steel,5).box(.7,.18,.7,concrete,[0,.05,0],[0,0,0],.7);
 for(const [i,c] of [[0,0xb5402f],[2,0xb5402f],[4,0xb5402f]])mast.add(new T.CylinderGeometry(.06,.06,1.02,9),c,[0,.6+i*1.02,0]);
 for(let i=0;i<3;i++){const a=i*TAU/3+.4;mast.rod(.006,[0,4.2,0],[Math.cos(a)*2.2,.02,Math.sin(a)*2.2],0x55595a,3)}
 mast.add(new T.TorusGeometry(.46,.014,5,20).rotateY(Math.PI/2),steel,[.5,6.02,0]);
 const pole=many('vējrādis',mast.done(),{reach:pick(0,0,260,400),shadow:pick(0,0,60,90)});
 const h=y(wx,wz),WIND=.55;pole.put({x:wx,z:wz,y:h,yaw:WIND,solid:{kind:'lamp',radius:.16,height:6}});
 const cloth_=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 cloth_.onBeforeCompile=s=>{s.uniforms.flap=flap;s.vertexShader='uniform float flap;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  float far_=position.x/3.2;
  // The far end hangs, lifts in a gust and swings from side to side.
  transformed.y-=far_*far_*(1.15+.55*sin(flap*.7)+.12*sin(flap*2.3))-.05*far_*sin(flap*7.-far_*9.);
  transformed.z+=far_*(.22*sin(flap*1.1)+.07*sin(flap*6.1-far_*7.));
  transformed.x*=1.-.10*far_;`)};
 const bag=new T.Mesh(sock(),cloth_);bag.position.set(wx+Math.cos(WIND)*.5,h+6.02,wz-Math.sin(WIND)*.5);bag.rotation.y=WIND;bag.name='Vējrādis';bag.castShadow=false;bag.frustumCulled=true;bag.geometry.computeBoundingSphere();bag.geometry.boundingSphere.radius+=1.5;scene.add(bag);

 const SHED=pick(0,0,260,380),[mx,mz]=runwayPoint(runwayLength/2);
 return (x,z)=>{
  const near=Math.hypot(x-mx,z-mz)<700;
  shed.visible=near&&Math.hypot(x-X,z-Z)<SHED;bag.visible=near&&Math.hypot(x-wx,z-wz)<400;faces.visible=near&&Math.hypot(x-mx,z-mz)<430;
  if(bag.visible&&!calm)flap.value=performance.now()/1000%600;
  for(const f of updates)f(x,z);
 };
}
