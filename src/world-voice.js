// 32 ms of mono PCM per frame. Never send silent frames or queue stale speech.
const processor=`
registerProcessor('world-mic',class extends AudioWorkletProcessor{
 constructor(){super();this.samples=new Int16Array(512);this.i=0;this.tail=0}
 process([input]){
  if(input[0])for(const x of input[0]){
   if(Math.abs(x)>.012)this.tail=12;
   this.samples[this.i++]=Math.max(-1,Math.min(x,1))*32767;
   if(this.i===512){
    if(this.tail>0){this.port.postMessage(this.samples);this.tail--}
    this.i=0;
   }
  }
  return true;
 }
})`;

export function worldVoice($,connection,notify){
 const listen=$('voiceListen'),talk=$('voiceTalk'),mute=$('voiceMute');
 let ctx,stream,recorder,generation=0;
 const next=new Map();
 function show(){
  listen.textContent=ctx?'Atvienoties':'Klausīties';
  talk.textContent=stream?'Izslēgt mikrofonu':'Runāt';
  talk.setAttribute('aria-pressed',String(!!stream));
  mute.hidden=!ctx;
  mute.title=stream?'Izslēgt mikrofonu':'Ieslēgt mikrofonu visam serverim';
  mute.setAttribute('aria-label',mute.title);
  mute.setAttribute('aria-pressed',String(!!stream));
  $('voiceState').textContent=stream?'Tevi dzird viss serveris':ctx?'Tu klausies • Mikrofons izslēgts':'Balss čats visam serverim';
 }
 function silence(){
  generation++;
  if(recorder){recorder.port.onmessage=null;recorder.disconnect();recorder=null}
  stream?.getTracks().forEach(track=>track.stop());
  stream=null;talk.disabled=false;show();
 }
 function stop(){
  if(ctx){
   if(connection()?.readyState===1)connection().send(JSON.stringify({t:'voice',on:false}));
   ctx.close();ctx=null;
  }
  next.clear();silence();
 }
 function start(){
  if(ctx)return true;
  const s=connection();
  if(s?.readyState!==1){notify('Čats nav savienots');return false}
  try{
   ctx=new AudioContext({sampleRate:16000});
   ctx.resume();
   s.send(JSON.stringify({t:'voice',on:true}));
   show();return true;
  }catch{stop();notify('Balss čats šajā pārlūkā nav pieejams');return false}
 }
 listen.onclick=()=>ctx?stop():start();
 mute.onclick=()=>talk.click();
 talk.onclick=async()=>{
  if(stream)return silence();
  if(!start())return;
  const id=++generation,audio=ctx;
  talk.disabled=true;
  talk.textContent='Gaida atļauju…';
  try{
   if(!audio.micReady){
    const url=URL.createObjectURL(new Blob([processor],{type:'text/javascript'}));
    try{await audio.audioWorklet.addModule(url);audio.micReady=true}
    finally{URL.revokeObjectURL(url)}
   }
   if(id!==generation)return;
   const media=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
   if(id!==generation){media.getTracks().forEach(track=>track.stop());return}
   stream=media;
   media.getAudioTracks()[0].onended=()=>{if(media===stream)silence()};
   recorder=new AudioWorkletNode(audio,'world-mic');
   recorder.port.onmessage=({data})=>{
    const s=connection();
    if(id===generation&&s?.readyState===1&&s.bufferedAmount<4096)s.send(data);
   };
   audio.createMediaStreamSource(stream).connect(recorder).connect(audio.destination);
   talk.disabled=false;show();
  }catch{
   if(id===generation){silence();notify('Mikrofons nav pieejams. Pārbaudi pārlūka atļaujas')}
  }
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 addEventListener('pagehide',stop);
 show();
 function play(packet){
  if(ctx?.state!=='running'||packet.byteLength!==1028)return;
  const id=new DataView(packet).getUint32(0),now=ctx.currentTime;
  const pcm=new Int16Array(packet,4),buffer=ctx.createBuffer(1,512,16000);
  const channel=buffer.getChannelData(0);
  for(let i=0;i<512;i++)channel[i]=pcm[i]/32768;
  let at=next.get(id);
  if(!at||at<now)at=now+.06;
  if(at>now+.25)return;
  const source=ctx.createBufferSource();
  source.buffer=buffer;source.connect(ctx.destination);source.start(at);
  next.set(id,at+buffer.duration);
  if(next.size>64)for(const [key,end] of next)if(end<now)next.delete(key);
 }
 return {play,stop};
}
