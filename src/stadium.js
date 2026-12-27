// The two semicircles follow the ends of the school pitch in town.zones.
// Distances here are metres along and across the touchline.
const angle=Math.atan2(17.6,88),cos=Math.cos(angle),sin=Math.sin(angle);
const at=(u,v)=>[-567.5+u*cos-v*sin,7.4+u*sin+v*cos];
const radius=27;
export const trackWidth=6,trackBox=[-643,-33,-492,48];
function arc(u,v,r,start,end,n){
 return Array.from({length:n+1},(_,i)=>{
  const t=start+(end-start)*i/n;
  return at(u+r*Math.cos(t),v+r*Math.sin(t));
 });
}
export function nearSchoolTrack(x,z,pad=0){
 if(x<-643-pad||x>-492+pad||z<-33-pad||z>48+pad)return false;
 const a=x+567.5,b=z-7.4,u=Math.abs(a*cos+b*sin),v=b*cos-a*sin;
 return Math.abs(Math.hypot(Math.max(0,u-44),v)-radius)<trackWidth/2+pad;
}
export function schoolOval(offset=0){
 const r=radius+offset,h=Math.PI/2;
 const p=[...arc(44,0,r,-h,h,48),...arc(-44,0,r,h,3*h,48)];
 return [...p,p[0]];
}
export const schoolTrack=schoolOval();
const lanes=Array.from({length:6},(_,i)=>schoolOval((i-2.5)*1.16));
export function paintStadium(path,stroke,winter,high){
 path(schoolTrack);stroke(winter?'#c9ced3':'#907c77',trackWidth);
 const white=winter?'#f4f4f2':'#eee9d9';
 for(const [i,p] of lanes.entries()){
  const edge=i===0||i===lanes.length-1;
  path(p);stroke(white,edge?.22:high?.13:.18)
 }
 const line=(...p)=>{path(p.map(([u,v])=>at(u,v)));stroke(white,.21)};
 line([-42,-20],[42,-20],[42,20],[-42,20],[-42,-20]);
 line([0,-20],[0,20]);
 path(arc(0,0,6.5,0,Math.PI*2,48));stroke(white,.21);
 for(const d of [-1,1]){
  for(const [u,v] of [[30,13],[37,7]])line([42*d,-v],[u*d,-v],[u*d,v],[42*d,v]);
 }
 line([39,24],[39,30]);
}
