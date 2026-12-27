import test from 'node:test';
import assert from 'node:assert/strict';
import {TILT,WHEEL,cards,lean,lock,touchButtons,touchSteer,ways} from '../src/touch-steer.js';
const near=(a,b,by=1)=>assert.ok(Math.abs(a-b)<by,a+' is not '+b);
function buttons(){
 const on={},keys=new Set(),button=key=>({dataset:{key},classList:new Set(),setPointerCapture(){}});
 const left=button('left'),right=button('right'),gas=button('gas'),all=[left,right,gas];
 for(const b of all)b.classList.remove=b.classList.delete;
 const reset=touchButtons(all,keys,{addEventListener:(type,f)=>{on[type]=f},document:{elementFromPoint:x=>all[x]||null}});
 const down=(b,pointerId)=>b.onpointerdown({pointerId,pointerType:'touch'});
 function check(...held){
  assert.deepEqual(keys,new Set(held.map(b=>b.dataset.key)));
  for(const b of all)assert.equal(b.classList.has('on'),held.includes(b),b.dataset.key);
 }
 return {left,right,gas,on,down,reset,check};
}
test('lifting or cancelling steering without lost capture leaves the throttle alone',()=>{
 const {left,right,gas,on,down,check}=buttons();
 down(gas,1);down(left,2);check(gas,left);
 on.pointerup({pointerId:2});check(gas);
 right.setPointerCapture=()=>{throw Error('capture unavailable')};
 down(right,3);check(gas,right);on.pointercancel({pointerId:3});check(gas);
 gas.onlostpointercapture({pointerId:1});check();
});
test('a thumb can slide between arrows, leave them and lift with only a touch event',()=>{
 const {left,right,gas,down,check}=buttons();
 down(gas,1);down(left,2);
 left.onpointermove({pointerId:2,clientX:-1});check(gas);
 left.onpointermove({pointerId:2,clientX:1});check(gas,right);
 left.ontouchend({targetTouches:[]});check(gas);
 gas.ontouchcancel({targetTouches:[]});check();
});
test('the last finger releases a button and old events cannot restart steering after pause',()=>{
 const {left,down,on,reset,check}=buttons();
 down(left,1);down(left,2);on.pointerup({pointerId:1});
 left.ontouchend({targetTouches:[{}]});left.onlostpointercapture({pointerId:1});check(left);
 reset();left.onpointermove({pointerId:2,clientX:1});check();
 down(left,3);on.pointerup({pointerId:2});check(left);on.pointerup({pointerId:3});check();
});
/** A drawn wheel 200 pixels wide with its middle at 100,100, and a phone whose sensor answers when told. */
function phone(saved,{asks}={}){
 const on={},kept=[],host={screen:{orientation:{angle:0}},addEventListener:(name,f)=>{on[name]=f},...(asks?{DeviceOrientationEvent:{requestPermission:asks}}:{})};
 const rim={style:{},setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0,width:200,height:200})};
 const steer=touchSteer({rim,saved,save:id=>kept.push(id),host});let now=0;
 return {steer,kept,host,rim,tilt:(beta,gamma)=>on.deviceorientation?.({beta,gamma}),listens:()=>!!on.deviceorientation,
  run(s){let v;for(const end=now+s*1000;now<end;)v=steer.turn(now+=10);return v},
  finger:(type,deg,id=1,r=80)=>rim['onpointer'+type]({pointerId:id,clientX:100+r*Math.sin(deg/57.2958),clientY:100-r*Math.cos(deg/57.2958)})};
}
test('small angles stay small, the whole angle is the whole lock, and both sides are alike',()=>{
 for(const k of [WHEEL,TILT]){
  assert.equal(lock(0,k),0);assert.equal(lock(k.full*k.dead*.9,k),0);assert.equal(lock(NaN,k),0);
  assert.equal(lock(k.full,k),1);assert.equal(lock(k.full*3,k),1);assert.ok(lock(k.full/2,k)<.5&&lock(k.full/2,k)>.3);
  for(let a=1,last=0;a<=k.full;a++){const v=lock(a,k);assert.ok(v>=last);assert.equal(lock(-a,k),v?-v:0);last=v}
 }});
test('leaning right is right, upright and lying on either side',()=>{
 assert.ok(lean(50,20)>10);assert.ok(lean(50,-20)<-10);near(lean(50,0),0);near(lean(0,20),20);
 // Lying down turned to the left (90) its top is under the left hand. The right hand down lifts the top, and beta grows.
 // Turned to the other side (270) the top is under the right hand and goes down.
 for(const [gamma,turned,sign] of [[-50,90,1],[50,270,-1],[50,-90,-1]]){
  near(lean(0,gamma,turned),0);
  assert.ok(lean(15*sign,gamma,turned)>8,turned+' right');assert.ok(lean(-15*sign,gamma,turned)<-8,turned+' left');
 }});
test('the drawn wheel follows the thumb, stops at the end and turns back when it is let go',()=>{
 const p=phone('sture');p.finger('down',0);p.finger('move',30);near(p.run(.02),lock(30,WHEEL),.01);
 p.finger('move',90);p.finger('move',170);assert.equal(p.run(.02),1);
 p.finger('move',150);assert.ok(p.run(.02)<1,'the way back counts at once');
 p.finger('move',-90,2);assert.ok(p.run(.02)>.7,'a second finger does not matter');
 p.finger('up',0,2);assert.ok(p.run(.02)>.7);
 p.finger('up',150);assert.equal(p.run(.3),0)});
test('across the bottom of the wheel and its very middle nothing jumps',()=>{
 const p=phone('sture');p.finger('down',170);p.finger('move',190);near(p.run(.02),lock(20,WHEEL),.01);
 p.finger('move',10,1,5);near(p.run(.02),lock(20,WHEEL),.01)});
test('tilting steers from the way the phone is held',async()=>{
 const p=phone('');p.steer.listen();p.tilt(50,12);assert.equal(await p.steer.allow(),true);
 p.steer.level();p.steer.choose('svere');assert.deepEqual(p.kept,['svere']);assert.equal(p.run(.5),0);
 p.tilt(50,40);assert.ok(p.run(.5)>.3);p.tilt(50,-20);assert.ok(p.run(.5)<-.3)});
test('a phone without a sensor, or whose owner says no, is told apart',async()=>{
 assert.equal(await phone('').steer.allow(),false);
 const no=phone('',{asks:async()=>'denied'});assert.equal(await no.steer.allow(),false);assert.ok(!no.listens());
 const p=phone('',{asks:async()=>'granted'}),answer=p.steer.allow();setTimeout(()=>p.tilt(40,0),150);assert.equal(await answer,true);
 assert.equal(phone('svere').run(.2),0,'silent until the sensor speaks')});
test('two buttons and unknown choices leave the car to the buttons',()=>{
 assert.equal(phone('kaut kas').steer.way,'');const p=phone('pogas');p.finger('down',0);p.finger('move',90);assert.equal(p.run(.1),0)});
test('three cards, the chosen one is marked and a silent sensor is said',()=>{
 assert.equal(ways.length,3);assert.equal(cards('sture',false).match(/aria-pressed="true"/g).length,1);
 assert.ok(!cards('',false).includes('nav pieejams'));assert.ok(cards('',true).includes('nav pieejams'))});
