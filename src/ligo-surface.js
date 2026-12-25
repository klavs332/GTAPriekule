import {tracks,beside,edges,grid,route,ligoStart} from './ligo.js';

// Streaks follow the bends instead of repeating in a square. Compute once,
// including at low detail so that the grass mask sees the same bare ground.
const lanes=tracks.map(({p,w})=>{
 let metres=0;
 const samples=p.map(([x,z],i)=>{
  if(i)metres+=Math.hypot(x-p[i-1][0],z-p[i-1][1]);
  return metres;
 });
 const lines=[];
 for(let j=0;j<29;j++){
  const t=(j-14)/14,offset=t*w*.385;
  const line=p.map((_,i)=>{
   const m=samples[i],fade=Math.min(1,m/15,(metres-m)/15);
   const shift=(.86*Math.sin(m*.047)+.59*Math.sin(m*.095+j*.24)+.135*Math.cos(m*.31+j*.6)+.19*Math.sin(m*.72+j*13.4))*fade;
   return beside(p,i,offset+shift);
  });
  lines.push(line);
 }
 return {p,w,lines};
});
export function paintLigo(c,path,stroke,high,winter){
 c.save();c.lineJoin=c.lineCap='round';
 for(const [color,pad] of [[winter?'#c4cbd0':'#91785b',2.2],[winter?'#d8dcdd':'#c49266',.45],[winter?'#bdc5cc':'#b77748',-.9]]){
  for(const {p,w} of lanes){path(p);stroke(color,w+pad)}
 }
 for(const {lines} of lanes){
  for(const [j,line] of lines.entries()){
   if(!high&&j%3)continue;
   path(line);
   stroke(winter?'#66768424':j%4===0?'#fed49720':'#55230d1e',high?1.27:1.75);
   if(high){
    c.lineDashOffset=j*4.762;c.setLineDash([6+j%7,3.8+j%4,1.8,9.23]);
    stroke(winter?'#81899544':j%3?'#3f160b44':'#f1be843b',.09+j%5*.045);
    c.setLineDash([]);c.lineDashOffset=0;
   }
  }
 }
 for(const {line,bank} of edges){
  path(line);stroke(winter?'#747e8955':'#44240f6e',bank?2:1.36);
  stroke(winter?'#5a626b6b':'#261b1396',bank?.55:.85);
 }
 function mark([x,z],angle,width,finish){
  c.save();c.translate(x,z);c.rotate(angle);
  if(finish){
   for(let i=0;i<24;i++)for(let j=0;j<2;j++){
    c.fillStyle=(i+j)%2?'#30251eee':'#fff5d9ee';c.fillRect((i-12)*.5,j*.5-.5,.51,.51);
   }
  }else{
   c.fillStyle='#ffefd8c9';c.fillRect(-width/2,-.12,width,.24);
   for(let i=-1;i<=1;i++)for(let j=0;j<3;j++){
    const u=i*4.4-1.42,v=j*6.4+1;
    c.fillRect(u,v,2.84,.16);
    c.fillRect(u,v,.16,1.4);c.fillRect(u+2.68,v,.16,1.4);
   }
  }
  c.restore();
 }
 mark(grid[7],ligoStart.dir,16,false);
 mark(route[0],Math.atan2(route[1][0]-route[0][0],route[0][1]-route[1][1]),12,true);
 c.restore();
}
