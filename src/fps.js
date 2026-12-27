// Frames per second and the graphics level beside the clock, for those who switch it on.
const EVERY=500;
export const levelName={basic:'vienkārša',poor:'ātra',light:'viegla',medium:'vidēja',hd:'HD',full:'pilna',ultra:'Ultra',ultraplus:'Ultra+'};
/** `show` gets the text about twice a second and only when it has changed. Between that a frame costs one addition. */
export function frameMeter(level,show){
 const tail=' FPS · '+(levelName[level]||level)+' grafika';
 let since=0,frames=-1,shown=-1;
 return {
  /** Call for every picture drawn. */
  frame(now){
   if(frames<0){since=now;frames=0;return}
   frames++;
   if(now-since<EVERY)return;
   const rate=Math.round(frames*1000/(now-since));
   since=now;frames=0;
   if(rate!==shown){shown=rate;show(rate+tail)}
  },
  /** The game draws less on purpose, in a menu or while the car stands still: that is not counted, the last number stays. */
  rest(){frames=-1}
 };
}
const LONG=30000,ROOM=8192; // milliseconds of driving that the lows look back on, and the most frames kept of it
/** The lengths of the last frames, in milliseconds. */
export function frameStats(){
 const times=new Float32Array(ROOM),sorted=new Float32Array(ROOM);let first=0,count=0,total=0,last=null;
 const at=i=>times[(first+i)%ROOM];
 return {
  get count(){return count},at,
  frame(now){
   if(last!==null){
    if(count===ROOM){total-=at(0);first=(first+1)%ROOM;count--}
    const ms=now-last;times[(first+count)%ROOM]=ms;count++;total+=ms;
    while(count>1&&total>LONG){total-=at(0);first=(first+1)%ROOM;count--}
   }
   last=now;
  },
  rest(){last=null},
  /** The mean rate of the slowest tenth and hundredth of the frames, and the longest of all in milliseconds. Null before the first. */
  read(){
   if(!count)return null;
   for(let i=0;i<count;i++)sorted[i]=at(i);
   const list=sorted.subarray(0,count).sort(),low=share=>{const n=Math.max(1,Math.round(count*share));let sum=0;for(let i=count-n;i<count;i++)sum+=list[i];return Math.round(1000*n/sum)};
   return {low10:low(.1),low1:low(.01),longest:list[count-1]};
  }
 };
}
const BARS=180,TALL=50,DRAW=33; // frames in the graph, milliseconds from its foot to its top, and between two drawings of it
/** The panel with everything: rate, lows and a graph of the last frames. `find` gives its elements by their id. */
export function framePanel(level,find){
 const meter=frameMeter(level,text=>{find('fpsNow').textContent=text}),stats=frameStats(),canvas=find('fpsGraph'),c=canvas.getContext('2d'),{width:w,height:h}=canvas;
 const says=new Map(),say=(id,text)=>{if(says.get(id)!==text){says.set(id,text);find(id).textContent=text}};
 let read=-Infinity,drawn=-Infinity;
 function graph(){
  c.clearRect(0,0,w,h);
  c.fillStyle='#ffffff30';for(const ms of [1000/60,1000/30])c.fillRect(0,Math.round(h-ms/TALL*h),w,1);
  const n=Math.min(BARS,stats.count),wide=w/BARS;
  // One path for each colour: frames that anybody would feel are orange.
  for(const slow of [false,true]){
   c.beginPath();
   for(let i=0;i<n;i++){const ms=stats.at(stats.count-n+i);if(ms>25===slow){const y=Math.min(h,Math.max(1,ms/TALL*h));c.rect(w-(n-i)*wide,h-y,wide,y)}}
   c.fillStyle=slow?'#ff7a45':'#dbdbdd';c.fill();
  }
 }
 return {
  frame(now){
   meter.frame(now);stats.frame(now);
   if(!stats.count)return;
   if(now-drawn>=DRAW){drawn=now;graph()}
   if(now-read<EVERY)return;
   read=now;const {low10,low1,longest}=stats.read();
   say('fpsLow10',String(low10));say('fpsLow1',String(low1));say('fpsTime',stats.at(stats.count-1).toFixed(1).replace('.',',')+' ms');say('fpsLongest',Math.round(longest)+' ms');
  },
  rest(){meter.rest();stats.rest()}
 };
}
