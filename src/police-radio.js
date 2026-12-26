import call from './police-radio/call.mp3';
import seen from './police-radio/seen.mp3';
import e91 from './police-radio/e91.mp3';
import bora from './police-radio/bora.mp3';
import block from './police-radio/block.mp3';
import ram from './police-radio/ram.mp3';
import lost from './police-radio/lost.mp3';
import found from './police-radio/found.mp3';
import caught from './police-radio/caught.mp3';
import escaped from './police-radio/escaped.mp3';
import left from './police-radio/left.mp3';
import right from './police-radio/right.mp3';
import cut from './police-radio/cut.mp3';
import passed from './police-radio/passed.mp3';
import pin from './police-radio/pin.mp3';
import close from './police-radio/close.mp3';
import block2 from './police-radio/block2.mp3';
import ram2 from './police-radio/ram2.mp3';
import seen2 from './police-radio/seen2.mp3';
import turn from './police-radio/turn.mp3';
import backup from './police-radio/backup.mp3';
import pursue from './police-radio/pursue.mp3';
import fast from './police-radio/fast.mp3';
import slow from './police-radio/slow.mp3';
import caught2 from './police-radio/caught2.mp3';
const clips={call,seen,e91,bora,block,ram,lost,found,caught,escaped,
 left,right,cut,passed,pin,close,block2,ram2,seen2,turn,backup,pursue,fast,slow,caught2};
// The spoken part stays short. The receiver adds the vehicle or street to the caption.
const messages={
 left:'Apdzenu pa kreisi!',
 right:'Apdzenu pa labi!',
 cut:'Griežu priekšā!',
 passed:'Tika garām blokādei!',
 pin:'Turiet viņu uz vietas!',
 close:'Esam viņam astē.',
 block2:'Slēdzam joslu!',
 ram2:'Mēģināšu viņu sagriezt!',
 seen2:'Ir! Mēs viņu redzam.',
 turn:'Maina virzienu!',
 backup:'Vajag papildspēkus!',
 pursue:'Turpinām vajāšanu.',
 fast:'Uzņem ātrumu!',
 slow:'Viņš bremzē!',
 caught2:'Viss, noķērām!',
 call:'Saņemts izsaukums. Braucam!',
 seen:'Redzam auto!',
 e91:'Otra ekipāža ceļā.',
 bora:'Trešā ekipāža ceļā.',
 block:'Ceļš bloķēts!',
 ram:'Ejam uz tarānu!',
 lost:'Pazuda no redzesloka.',
 found:'Atkal redzam!',
 caught:'Auto apturēts.',
 escaped:'Meklēšanu pārtraucam.'
};
const variants={seen:'seen2',ram:'ram2',block:'block2',caught:'caught2'};
const urgent=new Set(['block','ram','left','right','cut','caught','escaped']);
export function receiver(sound){
 const alternate=new Set();
 let left=0,current='',report=0,speed=0,dir=0,last='',pinned=false;
 function send(key,detail=''){
  // Do not queue stale calls. A manoeuvre takes precedence over routine chatter.
  if(!urgent.has(key)&&left>1)return;
  if(variants[key]){
   if(alternate.delete(key))key=variants[key];else alternate.add(key);
  }
  current=messages[key]+(detail?' · '+detail:'');
  left=key==='block'||key==='block2'?4:3;
  sound.radio(clips[key]);
 }
 return {
  step(dt,patrol,player){
   if(left>0)left-=dt;
   if(!patrol?.seen){report=0;pinned=false;return}
   if(!report){speed=player.speed;dir=player.dir;report=patrol.time+3}
   if(!patrol.held)pinned=false;
   if(!pinned&&patrol.held>.4&&left<=1){send('pin');pinned=true;return}
   if(patrol.time<report)return;
   const change=player.speed-speed,turn=Math.cos(player.dir-dir)<.25;
   speed=player.speed;dir=player.dir;report=patrol.time+2;
   if(left>0||!patrol.visible||patrol.held)return;
   const key=turn?'turn':change< -6?'slow':change>5?'fast':
    patrol.cars.length===1&&patrol.heat>=180?'backup':patrol.distance<18?'close':'pursue';
   if(key===last)return;
   send(key);last=key;report=patrol.time+5;
  },
  get text(){return left>0?current:''},
  send
 };
}
