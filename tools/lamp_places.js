// Where the lamps of every car really are, for src/lamp-places.js. Each lamp is found by what lights up on the model.
//   node tools/shot.mjs tools/lamp_places.js .work/lukturi "car=golf&name=golf" "car=e36&name=e36"
// The log has [distance from the centre line, height, distance from the origin] of the headlamps, tail and brake lamps.
// In the picture a green ring is the place in src/lamp-places.js, a yellow cross the one measured now.
import * as T from 'three';
import {lights} from '../src/light.js';
import {makeCar} from '../src/cars.js';
import {texturesReady} from '../src/imported.js';
import {lampPlaces} from '../src/lamp-places.js';
// Fog lamps and reflectors lie below `low`. Of twin headlamps the outer one is the dipped beam, it begins at `outer`.
const low={t5:.4},outer={e36:.5,e39:.52,cls500:.62};
const S=700,SPAN=1.1;
let renderer,scene;
const where=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:'varying vec3 p;void main(){gl_FragColor=vec4(p,1.);}'});
export async function render(q){
 const id=q.get('car')||'golf';
 if(!renderer){
  renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(S,S);
  scene=new T.Scene();lights(scene,renderer)(0,0);
  scene.traverse(o=>{if(o.isDirectionalLight){o.position.set(71,86,-90);o.target.position.set(0,0,0)}if(o.isLight)o.intensity*=.12});
 }
 const car=makeCar(id,{});await texturesReady(id==='e46t'?'bmw':id);scene.add(car.group);
 const sheet=Object.assign(document.createElement('canvas'),{width:S*3,height:S*2}),g=sheet.getContext('2d',{willReadFrequently:true});
 const eye=(x,y,z)=>{const c=new T.OrthographicCamera(-SPAN,SPAN,SPAN,-SPAN,.05,40);c.position.set(x*9,.85+y*9,z*9);c.lookAt(0,.85,0);c.updateMatrixWorld();return c};
 const shot=(camera,braking,lamps)=>{car.update(0,0,0,braking,false,0,lamps);renderer.render(scene,camera);const c=Object.assign(document.createElement('canvas'),{width:S,height:S}),d=c.getContext('2d',{willReadFrequently:true});d.drawImage(renderer.domElement,0,0);return {c,data:d.getImageData(0,0,S,S).data}};
 const depth=new T.WebGLRenderTarget(S,S,{type:T.FloatType}),map=new Float32Array(S*S*4);
 function find(camera,a,b,top,floor=.62,inner=.35){
  const hidden=[];car.group.traverse(o=>{if(o.visible&&(o.userData.contactShadow||o.userData.underglow)){o.visible=false;hidden.push(o)}});
  const sky=scene.children.filter(o=>o!==car.group&&o.visible);for(const o of sky)o.visible=false;
  scene.overrideMaterial=where;renderer.setRenderTarget(depth);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera);renderer.readRenderTargetPixels(depth,0,0,S,S,map);renderer.setRenderTarget(null);scene.overrideMaterial=null;
  for(const o of [...hidden,...sky])o.visible=true;
  let sum=0,x=0,y=0,z=0;
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){
   const k=(j*S+i)*4,m=((S-1-j)*S+i)*4,w=Math.max(0,a.data[k]+a.data[k+1]+a.data[k+2]-b.data[k]-b.data[k+1]-b.data[k+2]-40)**2;
   if(!w||!map[m+3]||Math.abs(map[m])<inner||map[m+1]>top||map[m+1]<floor)continue;
   sum+=w;x+=w*Math.abs(map[m]);y+=w*map[m+1];z+=w*Math.abs(map[m+2]);
  }
  return sum?[x/sum,y/sum,z/sum].map(v=>+v.toFixed(3)):null;
 }
 const front=eye(0,0,-1),back=eye(0,0,1);
 const dark=shot(front,false,.1),head=shot(front,false,1.7),off=shot(back,false,.1),tail=shot(back,false,1.7),stop=shot(back,true,1.7);
 const under=low[id]??.62,found={head:find(front,head,dark,1.3,.5,outer[id]),tail:find(back,tail,off,1.6,under),stop:find(back,stop,tail,1.6,under)};
 const known=lampPlaces(id);
 
 fetch('/log',{method:'POST',body:id+' '+JSON.stringify(found)});
 const side=(sx,sz)=>{const c=new T.OrthographicCamera(-SPAN*.5,SPAN*.5,SPAN*.5,-SPAN*.5,.05,40);c.position.set(9,.8,sz*2);c.lookAt(0,.8,sz*2);c.updateMatrixWorld();return c};
 const mark=(camera,places,sign,x0,y0,style)=>{if(!places)return;for(const s of [-1,1]){const v=new T.Vector3(places[0]*s,places[1],places[2]*sign).project(camera),x=x0+(v.x+1)*S/2,y=y0+(1-v.y)*S/2;g.lineWidth=4;g.strokeStyle=style;g.beginPath();if(style==='#ff0'){g.moveTo(x-9,y);g.lineTo(x+9,y);g.moveTo(x,y-9);g.lineTo(x,y+9)}else g.arc(x,y,16,0,7);g.stroke()}};
 const ring='#3f6';
 [[front,head,'head',-1,0,0],[back,tail,'tail',1,1,0],[back,stop,'stop',1,2,0]].forEach(([c,p,k,s,i,j])=>{g.drawImage(p.c,i*S,j*S);mark(c,known[k],s,i*S,j*S,ring);mark(c,found[k],s,i*S,j*S,'#ff0')});
 [['head',-1],['tail',1],['stop',1]].forEach(([k,s],i)=>{const c=side(1,s),p=shot(c,k==='stop',1.7);g.drawImage(p.c,i*S,S);mark(c,known[k],s,i*S,S,ring);mark(c,found[k],s,i*S,S,'#ff0')});
 g.fillStyle='#fff';g.font='bold 40px Arial';g.fillText(id,16,44);
 scene.remove(car.group);car.dispose();return sheet;
}
