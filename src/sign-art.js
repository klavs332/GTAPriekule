// The pictures of the traffic signs, drawn after the Latvian standard LVS 77. Every picture fills its
// whole field: the plate that carries it cuts the corners, see props.js.
const blue='#0b56a4',paper='#f7f7f2',red='#c8202b',ink='#15181b',TAU=Math.PI*2;
/** `region(name,x,y,w,h,paint)` is a field of the atlas in props.js. */
export function signArt(region,ctx){
 const poly=(color,points)=>{ctx.beginPath();for(const p of points)ctx.lineTo(...p);ctx.closePath();ctx.fillStyle=color;ctx.fill()};
 const limb=(width,points)=>{ctx.lineWidth=width;ctx.lineJoin=ctx.lineCap='round';ctx.strokeStyle=ink;ctx.beginPath();for(const p of points)ctx.lineTo(...p);ctx.stroke()};
 const disc=(x,y,r,color)=>{ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=color;ctx.fill()};
 const frame=(w,h,color,inset=5,width=4,r=12)=>{ctx.lineWidth=width;ctx.strokeStyle=color;ctx.beginPath();ctx.roundRect(inset,inset,w-2*inset,h-2*inset,r);ctx.stroke()};
 // Years outdoors: a little paler towards the top, a run of dirt from the clamps.
 const weather=(w,h)=>{
  const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ffffff1c');g.addColorStop(.45,'#ffffff00');g.addColorStop(1,'#241c1012');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  for(const [x,l] of [[.31,.5],[.68,.38],[.52,.24]]){const s=ctx.createLinearGradient(0,0,0,h*l);s.addColorStop(0,'#3a30201c');s.addColorStop(1,'#3a302000');ctx.fillStyle=s;ctx.fillRect(w*x,0,w*.022,h*l)}
 };
 region('crossing',0,0,248,248,()=>{
  ctx.fillStyle=blue;ctx.fillRect(0,0,248,248);frame(248,248,paper);
  poly(paper,[[124,28],[226,212],[22,212]]);
  // The stripes, wider towards the viewer.
  for(let i=0;i<5;i++)poly(ink,[[42+36*i,205],[57+29.5*i,186],[73+29.5*i,186],[62+36*i,205]]);
  // Somebody walking to the left.
  disc(129,76,11.5,ink);
  poly(ink,[[119,90],[134,88],[142,99],[139,133],[137,141],[116,141],[114,128],[116,104]]);
  limb(9.5,[[122,97],[105,113],[93,111]]);limb(9,[[137,97],[151,116],[150,129]]);
  limb(13.5,[[122,137],[114,157],[96,180]]);limb(12.5,[[131,137],[146,156],[156,182]]);limb(8,[[96,181],[87,179]]);limb(8,[[156,183],[147,184]]);
  weather(248,248);
 });
 region('yield',256,0,248,248,()=>{
  ctx.fillStyle=red;ctx.fillRect(0,0,248,248);
  // The white field keeps the same width of red on all three sides.
  ctx.lineJoin='round';ctx.lineWidth=10;ctx.strokeStyle=paper;poly(paper,[[46,33],[202,33],[124,190]]);ctx.stroke();
  weather(248,248);
 });
 region('round',512,0,248,248,()=>{
  ctx.fillStyle=blue;ctx.fillRect(0,0,248,248);
  ctx.lineWidth=4;ctx.strokeStyle=paper;ctx.beginPath();ctx.arc(124,124,117,0,TAU);ctx.stroke();
  ctx.save();ctx.translate(124,124);
  for(let j=0;j<3;j++){
   ctx.rotate(TAU/3);ctx.lineCap='butt';
   ctx.beginPath();ctx.arc(0,0,70,-.72,-2.18,true);ctx.strokeStyle=paper;ctx.lineWidth=22;ctx.stroke();
   ctx.save();ctx.rotate(-2.14);poly(paper,[[45,6],[96,6],[68,-37]]);ctx.restore();
  }
  ctx.restore();weather(248,248);
 });
 region('bus',768,0,200,248,()=>{
  ctx.fillStyle=blue;ctx.fillRect(0,0,200,248);frame(200,260,paper,4,3.5,9);
  ctx.fillStyle=paper;ctx.beginPath();ctx.roundRect(21,24,158,172,6);ctx.fill();
  // A bus from the side.
  ctx.fillStyle=ink;ctx.beginPath();ctx.roundRect(33,74,134,66,[9,13,4,4]);ctx.fill();
  ctx.fillStyle=paper;for(let j=0;j<4;j++)ctx.fillRect(41+j*24,82,19.5,24);ctx.fillRect(139,82,20,38);
  ctx.fillRect(33,112,103,2.4);
  for(const x of [61,136]){disc(x,140,15.5,paper);disc(x,140,12.5,ink);disc(x,140,5,paper)}
  weather(200,248);
 });
 region('parking',1454,168,76,80,()=>{
  ctx.fillStyle=blue;ctx.fillRect(0,0,76,80);frame(76,80,paper,2,1.4,5);
  ctx.fillStyle=paper;ctx.font='bold 62px Arial,"Liberation Sans",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('P',39,43);
 });
 region('chevrons',1024,0,506,160,()=>{
  ctx.fillStyle=paper;ctx.fillRect(0,0,506,160);
  for(let j=0;j<4;j++){const x=j*126.5-14;poly(red,[[x+4,0],[x+66,0],[x+131,80],[x+66,160],[x+4,160],[x+69,80]])}
  weather(506,160);
 });
}
