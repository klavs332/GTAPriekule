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
const clips={call,seen,e91,bora,block,ram,lost,found,caught,escaped};
// The spoken part stays short. The receiver adds the vehicle or street to the caption.
const messages={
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
export function receiver(sound){
 let left=0,current='';
 return {
  step(dt){if(left>0)left-=dt},
  get text(){return left>0?current:''},
  send(key,detail=''){
   // An urgent warning may interrupt routine chatter. Don't queue obsolete calls.
   const urgent=['block','ram','caught','escaped'].includes(key);
   if(!urgent&&left>1)return;
   current=messages[key]+(detail?' · '+detail:'');
   left=key==='block'?4:3;
   sound.radio(clips[key]);
  }
 };
}
