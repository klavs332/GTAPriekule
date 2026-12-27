// LĢIA 3141-21_3, 0.25 m/pixel. In the frame of the two straights,
// u runs towards the school and v towards the sports hall.
export const trackAngle=Math.atan2(1,5);
const cos=Math.cos(trackAngle),sin=Math.sin(trackAngle);
export const stadiumPoint=(u,v)=>[-568+u*cos-v*sin,7.5+u*sin+v*cos];
const half=45,radius=25.6,lane=1.4;
export const trackWidth=3*lane,trackBox=[-643,-33,-492,53];
const points=p=>p.map(([u,v])=>stadiumPoint(u,v));
function arc(u,v,r,start,end,n){
 return Array.from({length:n+1},(_,i)=>{
  const t=start+(end-start)*i/n;
  return stadiumPoint(u+r*Math.cos(t),v+r*Math.sin(t));
 });
}
export function schoolOval(offset=0){
 const r=radius+offset,h=Math.PI/2;
 const p=[...arc(half,0,r,-h,h,48),...arc(-half,0,r,h,3*h,48)];
 return [...p,p[0]];
}
export const schoolTrack=schoolOval();
const inner=radius-trackWidth/2,outer=inner+lane*4;
const sprint=points([[-65,inner],[45,inner],[45,outer],[-65,outer]]);
const jump=points([[48,-23.5],[53,-22],[59,-19],[59,19],[53,22],[48,23.5]]);
const pit=points([[48,-23],[52,-22],[52,-15],[48,-15]]);
const sector=[stadiumPoint(-56,16),...arc(-56,16,13,-2.14,-1.02,16)];
export const stadiumPads=[
 {p:sprint,color:'#b04941',type:0},{p:jump,color:'#ac5149',type:0},
 {p:pit,color:'#c6a68a',type:1},{p:sector,color:'#c6a68a',type:1}
];
export function nearSchoolTrack(x,z,pad=0){
 if(x<trackBox[0]-pad||x>trackBox[2]+pad||z<trackBox[1]-pad||z>trackBox[3]+pad)return false;
 const a=x+568,b=z-7.5,u=a*cos+b*sin,v=b*cos-a*sin;
 // Keep the infield, the extended sprint start and the stands clear too.
 return Math.hypot(Math.max(0,Math.abs(u)-half),v)<radius+trackWidth/2+pad||
  u>=-65-pad&&u<=56+pad&&v>=inner-pad&&v<=34+pad;
}
const lanes=Array.from({length:4},(_,i)=>schoolOval((i-1.5)*lane));
export function paintStadium(c,path,stroke,winter,high){
 const red=winter?'#c9ced3':stadiumPads[0].color,white=winter?'#f4f4f2':'#eee9d9';
 const fill=(p,color)=>{path(p);c.fillStyle=winter?'#c9ced3':color;c.fill()};
 const line=(...p)=>{path(points(p));stroke(white,high?.13:.18)};
 c.save();c.lineCap='butt';
 path(schoolTrack);stroke(red,trackWidth);
 for(const {p,color} of stadiumPads)fill(p,color);
 path(arc(-56,16,1.08,0,Math.PI*2,36));stroke(white,.2);
 line([48.3,-13],[51.7,-13]);
 line([51.7,-15],[51.7,21]);
 for(const p of lanes){path(p);stroke(white,high?.115:.17)}
 for(let i=0;i<5;i++){
  const v=inner+i*lane;
  line([-65,v],[i===4?45:-45,v]);
  if(i<4)line([-63,v+.33],[-63,v+lane-.33]);
 }
 for(const u of [-62,-52,-12,18,38])line([u,inner],[u,outer]);
 for(let i=0;i<3;i++)line([-24+i*7,-inner-i*lane],[-24+i*7,-inner-(i+1)*lane]);
 c.restore();
}
