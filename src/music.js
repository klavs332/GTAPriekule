// The music in the background: original instrumentals made for this game with ElevenLabs Music, stereo MP3.
// No key and no request in the game. One media element plays them, because it decodes as it goes:
// a whole song unpacked in the memory would take 26 MB.
import asfalts from './music/asfalts.mp3';
import grants from './music/grants.mp3';
import kvartals from './music/kvartals.mp3';
import nakts from './music/nakts.mp3';
export const songs=[nakts,grants,asfalts,kvartals];

/** The songs in a random order, each once, and never the `last` one first. */
export function shuffled(count,last=-1,random=Math.random){
 const list=Array.from({length:count},(_,i)=>i);
 for(let i=count-1;i>0;i--){const k=Math.floor(random()*(i+1));[list[i],list[k]]=[list[k],list[i]]}
 if(count>1&&list[0]===last)list.push(list.shift());
 return list;
}

/** Plays on through panels and races, and rests while an acted scene is shown. `level` is 0 to 1, squared like the volume of the game. */
export class Music{
 constructor(list=songs,make=()=>new Audio()){Object.assign(this,{list,make,level:.5,muted:false,hidden:false,acted:false,queue:[],now:-1,el:null,urls:[]})}
 get wanted(){return !!this.el&&this.level>0&&!this.muted&&!this.hidden&&!this.acted}
 /** Called on every click and key: a browser lets music begin only then. `out` is the volume of the game. */
 unlock(ctx,out){
  if(this.failed||!ctx)return;
  if(!this.el)try{
   const el=this.make();
   this.gain=ctx.createGain();this.gain.gain.value=this.level**2;this.ctx=ctx;
   ctx.createMediaElementSource(el).connect(this.gain).connect(out);
   el.onended=()=>this.next();
   // A song that cannot be played is skipped. When none can, there is no music and the game goes on.
   el.onerror=()=>{if(++this.broken<this.list.length)this.next();else this.failed=true};
   el.onplaying=()=>{this.broken=0};
   this.broken=0;this.el=el;this.next();
  }catch{this.failed=true;this.el=null;return}
  this.follow();
 }
 next(){
  if(!this.queue.length)this.queue=shuffled(this.list.length,this.now);
  this.now=this.queue.shift();
  this.el.src=this.urls[this.now]||=URL.createObjectURL(new Blob([this.list[this.now]],{type:'audio/mpeg'}));
  this.follow();
 }
 /** Play or rest. A silent song rests, so that it costs nothing and goes on from the same place. */
 follow(){
  if(!this.el||this.failed)return;
  if(!this.wanted)this.el.pause();
  else if(this.el.paused)this.el.play()?.catch(()=>{}); // not allowed yet: the next click tries again
 }
 setLevel(level){
  this.level=Math.min(1,Math.max(0,level));
  this.gain?.gain.setTargetAtTime(this.level**2,this.ctx.currentTime,.03);
  this.follow();
 }
 setMuted(muted){this.muted=!!muted;this.follow()}
 /** An acted scene has a sound of its own. */
 setActed(acted){if(this.acted!==!!acted){this.acted=!!acted;this.follow()}}
 /** Another tab or a locked phone. */
 setHidden(hidden){this.hidden=!!hidden;this.follow()}
}
