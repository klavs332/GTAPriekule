// The parts of fences that are seen from close by: the diamond wire of props.js, and for strong
// computers every picket and board of the front gardens in verges.js as a piece of wood of its own.
import * as T from 'three';
import {pick,ultra} from './device.js';
import {dice} from './clear.js';

let net;
/** Diamond wire of 55 mm. Far away its alpha becomes an even veil, so it neither shimmers nor disappears. */
export function netMaterial(){
 if(net)return net;
 const c=document.createElement('canvas'),S=256,n=4;c.width=c.height=S;const g=c.getContext('2d');
 g.fillStyle='#8d9592';g.globalAlpha=.004;g.fillRect(0,0,S,S);g.globalAlpha=1; // the colour under the holes
 g.lineCap='round';
 for(const [color,width,shift] of [['#4d5452',4.6,.6],['#a9b0ad',3,-.5]]){
  g.strokeStyle=color;g.lineWidth=width;
  for(let i=-n;i<=2*n;i++)for(const s of [-1,1]){g.beginPath();g.moveTo(i*S/n+shift,-2+shift);g.lineTo(i*S/n+s*S/2+shift,S/2+shift);g.moveTo(i*S/n+shift,S/2+shift);g.lineTo(i*S/n+s*S/2+shift,S+2+shift);g.stroke()}
 }
 const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=pick(1,4,8,16);
 return net=new T.MeshLambertMaterial({map,transparent:true,alphaTest:.02,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
}

// Where one picket lies in the picture of verges.js: fifteen of them side by side, 512 by 249 dots.
const SLAT=512/15,W=1024,H=512;
/**
 * One bay of a picket (style 0) or board (style 1) fence from `s` to `t` along the fence. Draws with the `quad` of
 * verges.js, which takes [u0,v0,u1,v1] as its tile. Returns false when the flat picture has to do.
 */
export function woodenBay({s,t,height,style,tint,point,quad}){
 if(!ultra||style>1)return false;
 const [px,,pz]=point(s,0,0),rand=dice(Math.round(px*97+pz*1931));
 const span=t-s,dir=Math.sign(span),long=Math.abs(span);
 const slat=(from,to,y,top,tip,dark)=>{
  const i=Math.floor(rand()*15),u0=(i*SLAT+4)/W,u1=((i+1)*SLAT-7)/W,v0=1-247/H,v1=1-8/H,uv=[u0,v0,u1,v1],F=-.034,B=-.012,m=(from+to)/2;
  const f=(a,h,v)=>point(a,h,v);
  for(const v of [F,B])quad(f(from,y,v),f(to,y,v),f(to,top,v),f(from,top,v),tint,uv,.52*dark,dark);
  quad(f(from,top,F),f(to,top,F),f(m+.0001,top+tip,F),f(m-.0001,top+tip,F),tint,uv,dark,dark);quad(f(from,top,B),f(to,top,B),f(m+.0001,top+tip,B),f(m-.0001,top+tip,B),tint,uv,dark,dark);
  quad(f(from,y,F),f(from,y,B),f(from,top,B),f(from,top,F),tint,3,.42*dark,.8*dark);quad(f(to,y,B),f(to,y,F),f(to,top,F),f(to,top,B),tint,3,.42*dark,.8*dark);
  quad(f(from,top,F),f(m,top+tip,F),f(m,top+tip,B),f(from,top,B),tint,3,dark,dark);quad(f(m,top+tip,F),f(to,top,F),f(to,top,B),f(m,top+tip,B),tint,3,dark,dark);
 };
 if(style===0){
  const n=Math.max(2,Math.round(long/.148)),w=long/n;
  for(let i=0;i<n;i++){const a=s+dir*(i*w+w*.15+rand()*.006),b=a+dir*w*(.66+rand()*.05);slat(a,b,.055+rand()*.02,height-.055+rand()*.018,.05,.86+rand()*.28)}
 }else{
  // Boards lie across, one over the other, with a hand's width between two.
  const n=Math.max(3,Math.round(height/.155)),w=(height-.09)/n;
  for(let i=0;i<n;i++){
   const y=.09+i*w,h=w*.84,sag=rand()*.012,dark=.84+rand()*.28,k=Math.floor(rand()*7),v0=1-(k*36.5+4)/H,v1=1-(k*36.5+31)/H,uv=[.505,v1,.995,v0],F=-.036,B=-.012;
   for(const v of [F,B])quad(point(s,y,v),point(t,y+sag,v),point(t,y+h+sag,v),point(s,y+h,v),tint,uv,.8*dark,dark);
   quad(point(s,y+h,F),point(t,y+h+sag,F),point(t,y+h+sag,B),point(s,y+h,B),tint,3,dark,dark);quad(point(s,y,B),point(t,y+sag,B),point(t,y+sag,F),point(s,y,F),tint,3,.4*dark,.4*dark);
  }
 }
 return true;
}

/** The mapped railing round the square at Zviedru vārti lies on the asphalt for most of its way. Only its end at the crossing
 *  of Uzvaras iela has room to stand, so the rest is neither built nor shaded. The short railing at the corner of Vaiņodes iela,
 *  where the footway to the roundabout begins, is left out altogether. `i` is the place in town.fences. */
export const standing=(p,i)=>i===11?p.slice(-3):i===13?[]:p;
