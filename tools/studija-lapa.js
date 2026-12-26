// The page of tools/studija.mjs. Bundled with src/ as its folder, also an older one, so it takes little for granted.
import * as T from 'three';
import {castActor} from './film/actors.js';
import * as P from './film/puppet.js';
import * as kit from './film/kit.js';
import * as grade from './film/grade.js';
import {lights,skyTime} from './light.js';
import {setHour} from './night.js';
import {postEffects} from './post.js';
import {H} from './height.js';

/** Faces to look at. An actor that knows feelings by name (kit.js) gets those of the same name instead. */
const FACES={miers:{},smaids:{smile:.8,squint:.25,cheek:.4,browUp:.12},smīns:{smileLeft:.8,cheek:.15,browRight:.25,squint:.2},dusmas:{browDown:1,squint:.45,sneer:.5,press:.5},bailes:{browUp:.75,browInner:.8,eyeWide:1,jaw:.28,wide:.45},
 skumjas:{browInner:1,frown:.85,chin:.35,squint:.12,blink:.12},'šaubas':{browRight:1,browDown:.35,chin:.6,lipIn:.25,smileLeft:.12},brīnums:{browUp:1,eyeWide:.9,jaw:.4,round:.2},riebums:{sneer:1,browDown:.5,frown:.6,squint:.5,chin:.3},
 runa:{jaw:.42,wide:.35,tongue:.2},pūš:{puff:1,round:.35},ciet:{blink:1},smejas:{smile:1,jaw:.45,squint:.45,cheek:.7,wide:.3,browUp:.2}};
/** [how far away, how far round to his left, height above the eyes, aim below the eyes, lens in degrees, and where he looks if not into the lens: left, up] */
const VIEWS={prieks:[1.1,0,0,.03,24],puse:[1.1,.62,.02,.03,24],tuvu:[.8,.35,0,.03,22],sans:[1.1,1.5,0,.03,24],acis:[.55,.25,0,0,14],mute:[.55,.2,-.03,.075,14],zobi:[.42,0,-.02,.078,11],acs:[.36,.2,0,0,9],lejup:[.55,.25,0,0,14,0,-.34],augsup:[.55,.25,0,0,14,0,.32],malas:[.55,.25,0,0,14,.5,0],pakausis:[1.2,2.7,.1,.03,24],krutis:[1.6,.45,0,.28,26],augums:[4.4,.5,-.5,.82,26],'augums-sans':[4.4,1.5,-.5,.82,26],'augums-mugura':[4.4,2.8,-.5,.82,26],rokas:[1.15,.35,-.35,.62,30],apkakle:[.75,.45,.05,.26,24],plaukstas:[.8,.2,-.3,.64,30],kājas:[1.7,.5,-.8,1.1,34],apavi:[1.1,.7,-1.1,1.6,24]};
const X=-182.4,Z=-799;const SHADOWS=new URLSearchParams(location.search).has('bezenam')?0:3;let renderer,scene,camera,post,light,actor,rig,set,floor,uniforms,spin=0;
const GRADE=grade.GRADE;
const v=(...a)=>new T.Vector3(...a);
/** Weights by hand: --seja=jaw:.4+smileLeft:1 */
const byHand=s=>s.includes(':')&&Object.fromEntries(s.split('+').map(p=>[p.split(':')[0],+p.split(':')[1]]));
async function open(who,w,h,sun){
 renderer=new T.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,preserveDrawingBuffer:true});renderer.setSize(w,h,false);
 renderer.debug.onShaderError=(gl,p,a,b)=>{throw Error(gl.getShaderInfoLog(a)+' '+gl.getShaderInfoLog(b))};
 scene=new T.Scene();camera=new T.PerspectiveCamera(24,w/h,.05,705);light=lights(scene,renderer);setHour(10);skyTime.hold(4);
 floor=H(X,Z);set=new T.Group();set.position.set(X,floor,Z);scene.add(set);
 // Asphalt below, a rendered wall far behind: what is around him in most scenes.
 const ground=new T.Mesh(new T.CircleGeometry(60,48).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0x6d6c69}));ground.receiveShadow=true;set.add(ground);
 post=postEffects(renderer,scene,true);uniforms={lensGrade:{value:1},lensTime:{value:0},lensStop:{value:0},lensLift:{value:0},lensFocus:{value:new T.Vector4(5,0,1,1)},lensSight:{value:new T.Vector4()},lensDepth:{value:null},lensCut:{value:null},lensMove:{value:new T.Matrix4()},lensShutter:{value:0},lensSun:{value:new T.Vector4()},lensPlate:{value:new T.Vector2(1,1)},lensBend:{value:new T.Vector4()}};
 post.enable(true);if(GRADE)post.lens={uniforms,glsl:GRADE};
 actor=await castActor(who);rig=P.puppet(actor);set.add(actor.group);actor.group.traverse(o=>{if(o.isMesh){o.userData.moves=true;if(/skin|hair|beard|brow|wig/.test(o.name))o.receiveShadow=false}});
 // The sun stands to the south west: he turns to it, away from it, or stands beside it.
 const at=v(-98,0,58);spin=Math.atan2(at.x,at.z)+({saule:-.55,ena:2.4,pretim:Math.PI})[sun];set.rotation.y=spin;scene.updateMatrixWorld(true);
}
const tall=()=>Math.min(1,actor.height/1.8); // the short ones hang their hands lower
const hang=q=>({at:[q*.27*tall(),.93*tall(),.06],pole:[q*.42,1.05,-.6],f:[-q*.1,-1,.12],palm:[-q,-.1,-.1],curl:.36});
const show=q=>({at:[q*.17,1.06,.36],pole:[q*.55,.7,-.2],f:[-q*.12,.5,.86],palm:[-q*.35,.8,-.45],curl:q>0?[.1,.12,.16,.2,.26]:[.7,.8,.85,.9,.9]});
function stand(o={}){
 const hand=o.poza==='rokas'?show:hang;
 rig.pose({chest:P.turned(0,.02),hips:P.turned(0),head:P.turned(0),at:v(0,rig.hipHeight-.012,0),held:0,feet:[{x:.12,z:.03,yaw:.16,lift:0,roll:0},{x:-.12,z:-.03,yaw:-.16,lift:0,roll:0}],floor:()=>0,left:hand(1),right:hand(-1)});
}
function draw(skats,follow=false){
 const [far,round,up,down,fov]=VIEWS[skats]||VIEWS.puse,eye=rig.eyes(),near=far<3?eye:follow?v(eye.x,eye.y,eye.z):v(0,eye.y,0);
 scene.updateMatrixWorld(true);const a=round,p=v(near.x+Math.sin(a)*far,near.y+up,near.z+Math.cos(a)*far),q=v(near.x,near.y-down,near.z);
 camera.position.copy(p).applyMatrix4(set.matrixWorld);camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(q.applyMatrix4(set.matrixWorld));camera.updateMatrixWorld(true);
 uniforms.lensFocus.value.set(far,far<2?.35:0,1,1);light(X,Z);const sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow);if(uniforms.lensSun)grade.sunlight?.(uniforms,camera,sun,SHADOWS);post.render(camera);return renderer.domElement.toDataURL('image/png');
}
window.studio={open,
 async shot({seja='miers',skats='puse',poza=''}){
  stand({poza});const look=VIEWS[skats]||VIEWS.puse,face=byHand(seja)||kit.feeling?.(seja)||FACES[seja]||{};
  actor.look(look[5]??Math.max(-.5,Math.min(.5,look[1])),look[6]||0,look[5]===undefined?look[0]:3);actor.face(face);draw(skats);return draw(skats); // the second time with the shadows of the first
 },
 motionLength(name){const m=kit.MOTIONS?.[name];if(!m)throw Error('Nav kustības '+name+'. Ir: '+Object.keys(kit.MOTIONS||{}).join(', '));return m.length||4},
 motion({name,t,skats,seko}){kit.MOTIONS[name].pose(t,{rig,actor,floor:()=>0});draw(skats,seko);return draw(skats,seko)}
};
