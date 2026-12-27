// The view on wide and curved screens, the seat and the head of the driver: src/view-fit.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import {BACK,CABIN,CURVES,FIELD,LENS,ROAD,UP,degreesAcross,headMovement,lensAt,lookDown,onScreen,savedFit,sharper,wideShare} from '../src/view-fit.js';
const wide=3440/1440,wider=5120/1440,near=(a,b,by,what)=>assert.ok(Math.abs(a-b)<=by,`${what||''} ${a} nav ${b}`);
const cabin=aspect=>Math.tan(33*Math.PI/180)*wideShare(aspect,CABIN);

test('an ordinary screen and a phone see exactly what they always saw',()=>{
 for(const aspect of [16/9,1.6,4/3,.46]){assert.equal(wideShare(aspect,CABIN),1);assert.equal(wideShare(aspect,ROAD),1)}
 assert.equal(degreesAcross(16/9),98);
 const flat=onScreen(16/9,.5,0);assert.deepEqual([flat.across,flat.up,...flat.bend],[.5*16/9,.5,0,0,0,0]);
 assert.deepEqual(lensAt(flat.bend,.3,.8),[.3,.8]);
});
test('the road and the dials both stay in a lower view, and on an ordinary screen and a phone nothing changes',()=>{
 for(const tilt of [.07,.193]){
  for(const slope of [Math.tan(33*Math.PI/180),Math.tan(39.5*Math.PI/180)])near(lookDown(tilt,slope),tilt,2e-5);
  for(const aspect of [wide,wider])for(const field of [.7,1]){
   const slope=cabin(aspect)*field,down=lookDown(tilt,slope),horizon=.5-Math.tan(down)/slope/2;
   assert.ok(horizon>.26&&horizon<.45,'horizon '+[aspect,field,tilt,horizon].join());
   assert.ok(down+Math.atan(slope)>.36,'the dials are about .32 below the eyes');
  }
 }
});
test('a wide screen shows more at the sides, but is not pulled apart',()=>{
 near(degreesAcross(wide),104,1);near(degreesAcross(wider),112,1);
 assert.ok(degreesAcross(wide)>degreesAcross(16/9)&&degreesAcross(wider)>degreesAcross(wide));
 for(const field of FIELD)for(const curve of CURVES)for(const aspect of [16/9,wide,wider]){const d=degreesAcross(aspect,field,curve);assert.ok(d>=45&&d<=145,[aspect,field,curve,d].join())}
});
test('the bent picture fills the screen, goes through its corners and stays the right way round',()=>{
 for(const aspect of [16/9,wide,wider])for(const radius of CURVES.slice(1))for(const slope of [.2,.41,.54,.75,1.2]){
  const {across,up,middle,bend}=onScreen(aspect,slope,radius),name=[aspect,radius,slope].join();
  for(const u of [0,1])for(const v of [0,1]){const p=lensAt(bend,u,v);near(p[0],u,1e-9,name);near(p[1],v,1e-9,name)}
  const m=lensAt(bend,.5,.5);near(m[0],.5,1e-9);near(m[1],.5,1e-9);
  let last=-1;for(let u=0;u<=1.0001;u+=.05){const [x,y]=lensAt(bend,u,1);assert.ok(x>last&&x<1.0001&&y>.5&&y<=1.0001,name);last=x}
  assert.ok(up>=middle&&up/middle<=1.51,name+' the middle is drawn too coarse: '+up/middle);
  assert.ok(across>=slope*aspect-1e-9&&across<=slope*aspect*1.19,name);
 }
});
test('from the eye of the camera the picture on the curved screen lies exactly in front of the world',()=>{
 // A place on the screen is s along the arc. The ray through it must be the one that the shader reads there.
 const radius=1500,{across,up,bend}=onScreen(wide,cabin(wide),radius),[a,middle]=bend,r=170*wide/a;
 near(r,radius,1e-6);
 for(const u of [.03,.2,.5,.66,.97])for(const v of [.1,.5,.8]){
  const s=(u-.5)*340*wide,z=middle*r-r*(1-Math.cos(s/r)),[x,y]=lensAt(bend,u,v);
  near((2*x-1)*across,r*Math.sin(s/r)/z,1e-9);near((2*y-1)*up,(v-.5)*340/z,1e-9);
 }
});
test('things at the sides are pulled out clearly less on a curved screen',()=>{
 // How many times wider than high a small round thing looks in the picture, close to the edge.
 const pulled=(aspect,radius)=>{const {across,up,bend}=onScreen(aspect,cabin(aspect),radius);
  const ray=(u,v)=>{const [x,y]=lensAt(bend,u,v);return [(2*x-1)*across,(2*y-1)*up]},[x]=ray(.98,.5),[x2]=ray(.981,.5),[,y]=ray(.98,.501);
  return .001*aspect/(Math.atan(x2)-Math.atan(x))/(.001/Math.atan(y/Math.hypot(1,x)))};
 near(pulled(wide,0),1.6,.05);assert.ok(pulled(wide,1500)<1.42);assert.ok(pulled(wide,1000)<1.32);assert.ok(pulled(wider,1000)<pulled(wider,0)*.8);
});
test('the shader and the pointer use the same bend',()=>{
 // Run the shader text as if it were JavaScript.
 const body=/vec2 lensAt\(vec2 uv\)\{([\s\S]*)\}/.exec(LENS)[1];
 for(const part of ['sin(a)*lensBend.w','lensBend.z/(lensBend.y-1.+cos(a))','a=p.x*lensBend.x'])assert.ok(body.includes(part),part);
 assert.equal(sharper(wide,0),1);assert.ok(sharper(wide,1000)>1.2&&sharper(wide,1800)>1.1&&sharper(wider,1000)<=1.3);
});
test('odd settings are the ordinary ones',()=>{
 const from=o=>savedFit(k=>o[k]??null),usual={field:100,up:0,back:0,curve:0};
 assert.deepEqual(from({}),usual);assert.deepEqual(from({redzeslauks:'x',sedeklis:'',attalums:'NaN',liekums:'77'}),usual);
 assert.deepEqual(from({redzeslauks:'900',sedeklis:'-40',attalums:'3',liekums:'1500'}),{field:FIELD[1],up:UP[0],back:3,curve:1500});
 assert.ok(BACK[0]<0&&BACK[1]>0);
});
test('suspension movement leaves the driver in the same place relative to the cabin',()=>{
 const neck=headMovement(),car={speed:18,turn:0,steer:0,slip:0};
 const level={...neck.step(1/60,car)};
 for(const sign of [1,-1,0]){
  car.body={roll:sign*.075,pitch:-sign*.045,heave:sign*.015};
  assert.deepEqual(neck.step(1/60,car),level);
 }
});
test('the head moves a little, quickly and always comes back',()=>{
 const drive=(car,acc=0,seconds=2,neck=headMovement(),dt=1/60)=>{for(let t=0;t<seconds;t+=dt)neck.step(dt,car,acc);return neck};
 const corner={speed:14,turn:.46,steer:.12,slip:0,body:{roll:-.03,pitch:.01}};
 const n=drive(corner);assert.ok(n.head.turn>.08&&n.head.turn<.131,'looks into the corner '+n.head.turn);assert.ok(n.head.x<-.01&&n.head.x>-.033);
 assert.equal(Math.sign(drive({...corner,turn:-.46,steer:-.12}).head.turn),-1);
 assert.ok(drive({speed:20,turn:0,steer:0,slip:0},-9).head.z<-.025,'forward under the brakes');
 const still={speed:0,turn:0,steer:.6,slip:0};drive(still,0,2,n);
 for(const [k,v] of Object.entries(n.head))near(v,0,1e-3,k);
 assert.ok(drive(corner,0,.25).head.turn>.05,'and it does so within a quarter of a second');
 // The same at 60 and 144 frames.
 near(drive(corner,0,.5).head.turn,drive(corner,0,.5,headMovement(),1/144).head.turn,.004);
});
