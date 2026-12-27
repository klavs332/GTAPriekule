// Original rock songs made for this game with ElevenLabs Music and Sound, stereo MP3.
// No key in the game. One media element plays them, because it decodes as it goes:
// a whole song unpacked in the memory would take 40 MB.
// The songs are no part of loading the game: each is fetched shortly before its turn, see tools/build.mjs.
import dubli from './music/dubli.mp3';
import dzelzs from './music/dzelzs.mp3';
import grants from './music/grants.mp3';
import pedeja from './music/pedeja.mp3';
import pusnakts from './music/pusnakts.mp3';
import sarkana from './music/sarkana.mp3';
import strava from './music/strava.mp3';
import talas from './music/talas.mp3';
/** `file` is the bytes, or a function that promises them. */
export const songs=[
 {name:'Sarkanā zona',style:'vokals',file:sarkana},{name:'Pēdējais aplis',style:'vokals',file:pedeja},
 {name:'Strāva',style:'vokals',file:strava},{name:'Dubļi un kronis',style:'vokals',file:dubli},
 {name:'Dzelzs',style:'bezvokala',file:dzelzs},{name:'Pusnakts',style:'bezvokala',file:pusnakts},
 {name:'Grants putekļi',style:'bezvokala',file:grants},{name:'Tālās gaismas',style:'bezvokala',file:talas}
];
export const styles=[['visi','Viss'],['vokals','Ar vokālu'],['bezvokala','Bez vokāla']];

/** The songs of `list` in a random order, each once, and never the `last` one first. */
export function shuffled(list,last,random=Math.random){
 list=[...list];
 for(let i=list.length-1;i>0;i--){const k=Math.floor(random()*(i+1));[list[i],list[k]]=[list[k],list[i]]}
 if(list.length>1&&list[0]===last)list.push(list.shift());
 return list;
}

/** Plays on through panels and races, and rests while an acted scene is shown. `level` is 0 to 1, squared like the volume of the game. */
export class Music{
 constructor(list=songs,make=()=>new Audio()){Object.assign(this,{list,make,level:.5,muted:false,hidden:false,acted:false,style:'visi',queue:[],now:null,el:null,urls:new Map(),broken:0,turn:0,onsong:()=>{}})}
 get wanted(){return !!this.el&&this.level>0&&!this.muted&&!this.hidden&&!this.acted}
 /** The song after this one, without taking it. */
 get coming(){
  if(!this.queue.length)this.queue=shuffled(this.list.filter(s=>this.style==='visi'||s.style===this.style),this.now);
  return this.queue[0];
 }
 /** The address of a song in the memory. A string when it is there already, else a promise. A server song has a `url` and needs no blob. */
 fetch(song){
  if(song.url)return song.url;
  const known=this.urls.get(song);if(known)return known;
  const keep=bytes=>{const url=URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}));this.urls.set(song,url);return url};
  if(typeof song.file!=='function')return keep(song.file);
  const coming=song.file().then(keep);this.urls.set(song,coming);
  coming.catch(()=>this.urls.delete(song));
  return coming;
 }
 /** Add songs from the server. Called once when the game starts. */
 addServerSongs(list){
  for(const s of list)this.list.push({name:s.name,style:s.style==='bezvokala'?'bezvokala':'vokals',url:'/muzika/'+encodeURIComponent(s.file)});
  this.queue=[];
 }
 /** Fetch the next song early, unless the music is off. A failure is met again when its turn comes. */
 prepare(){if(this.wanted&&this.coming)Promise.resolve(this.fetch(this.coming)).catch(()=>{})}
 /** Called on every click and key: a browser lets music begin only then. `out` is the volume of the game. */
 unlock(ctx,out){
  if(this.failed||!ctx)return;
  if(!this.el)try{
   const el=this.make();
   this.gain=ctx.createGain();this.gain.gain.value=this.level**2;this.ctx=ctx;
   ctx.createMediaElementSource(el).connect(this.gain).connect(out);
   el.onended=()=>this.next();
   // A song that cannot be played is skipped. When none can, there is no music and the game goes on.
   el.onerror=()=>{if(++this.broken<this.list.length)this.next();else{this.failed=true;this.onsong('')}};
   el.onplaying=()=>{this.broken=0;this.prepare()};
   this.el=el;
  }catch{this.failed=true;this.el=null;return}
  this.follow();
 }
 next(){
  const song=this.coming,turn=++this.turn;if(!song)return;
  this.queue.shift();this.now=song;this.ready=false;this.el.pause();
  const begin=url=>{if(turn!==this.turn)return;this.el.src=url;this.ready=true;this.onsong(song.name);this.follow()};
  const url=this.fetch(song);
  if(typeof url==='string')return begin(url);
  // No connection: another song in a while.
  url.then(begin,()=>setTimeout(()=>{if(turn===this.turn)this.next()},10000));
 }
 /** The next song at once, by the button. */
 skip(){if(this.el&&!this.failed)this.next()}
 /** Only songs of one style, or 'visi'. A song of another style ends at once. */
 setStyle(style){
  this.style=styles.some(([id])=>id===style)?style:'visi';this.queue=[];
  if(this.now&&this.style!=='visi'&&this.now.style!==this.style)this.skip();else this.prepare();
 }
 /** Play or rest. A silent song rests, so that it costs nothing and goes on from the same place. */
 follow(){
  if(!this.el||this.failed)return;
  if(!this.wanted)this.el.pause();
  else if(!this.now)this.next(); // the first song is fetched only when it can be heard
  else if(this.ready&&this.el.paused)this.el.play()?.catch(()=>{}); // not allowed yet: the next click tries again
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
