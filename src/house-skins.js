// The surfaces that houses are built of, worked out as heights in metres: courses of brick,
// weatherboards, clay tiles, waves of asbestos cement. Every layer of the picture holds the
// slope (red, green), the brightness (blue) and a mask (alpha) of what is not painted in the
// colour of the house: mortar, bare wood, rust, lichen. No picture is downloaded.
import * as T from 'three';
import {pick,ultra} from './device.js';
import {fine} from './fine.js';
import plasterV from '../data/materials/sk_apmetums_v.jpg';
import plasterR from '../data/materials/sk_apmetums_r.jpg';
import boardsV from '../data/materials/sk_deli_v.jpg';
import boardsR from '../data/materials/sk_deli_r.jpg';
import brickV from '../data/materials/sk_kiegelis_v.jpg';
import brickR from '../data/materials/sk_kiegelis_r.jpg';
import tilesV from '../data/materials/sk_dakstins_v.jpg';
import tilesR from '../data/materials/sk_dakstins_r.jpg';
import planksV from '../data/materials/sk_stavdeli_v.jpg';
import planksR from '../data/materials/sk_stavdeli_r.jpg';

/** Width and height in metres of one repeat, in the order of the layers. */
export const skins=[
 ['plaster',3,3],['boards',2.4,2.4],['brick',2.08,2.08],['tiles',2.4,2.4],['seams',2.4,4.8],
 ['planks',2.4,2.4],['waves',2.1,3.2],['panels',4,4],['blocks',2.4,2.4],['siding',2.4,2.4],
 // No surface: large and small patches, wide and narrow streaks for the weather on all the others.
 ['weather',1,1]
];
/** With ultra graphics these layers are scans of real walls and roofs (tools/house_scans.py): layer, metres, the pictures of
 * how the colour varies and of the relief. The first pictures become layers of their own behind all the others. */
export const scans=ultra?[[0,2,plasterV,plasterR],[1,1.57,boardsV,boardsR],[2,1.4,brickV,brickR],[3,3.5,tilesV,tilesR],[5,2,planksV,planksR]]:[];
for(const [k,size] of scans)skins[k].splice(1,2,size,size);
export const LAYERS=skins.length+scans.length;

const smooth=(a,b,x)=>{const t=x<=a?0:x>=b?1:(x-a)/(b-a);return t*t*(3-2*t)};
const {floor,abs,min,max,cos,sin,PI,sqrt}=Math;
/** A number 0..1 for a pair of whole numbers. */
const hash=(a,b=0)=>{let h=Math.imul(a+1013|0,374761393)+Math.imul(b+77|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296};

/** Seamless soft noise in 0..1, `nx` by `ny` cells over the picture. */
function noise(S,nx,ny,seed){
 const out=new Float32Array(S*S),line=new Float32Array(nx*S);
 const ease=t=>t*t*(3-2*t);
 // Along the rows of the grid first, then between them.
 const X=new Int32Array(S),F=new Float32Array(S);
 for(let i=0;i<S;i++){const u=i*nx/S;X[i]=u|0;F[i]=ease(u-X[i])}
 const rows=new Float32Array(ny*S);
 for(let j=0;j<ny;j++)for(let i=0;i<S;i++){
  const a=hash(X[i]+j*nx,seed),b=hash((X[i]+1)%nx+j*nx,seed);rows[j*S+i]=a+(b-a)*F[i];
 }
 for(let y=0;y<S;y++){
  const v=y*ny/S,j=v|0,f=ease(v-j),a=j*S,b=(j+1)%ny*S;
  for(let i=0;i<S;i++)out[y*S+i]=rows[a+i]+(rows[b+i]-rows[a+i])*f;
 }
 return out;
}
/** Draws all layers. `S` is the size of the square picture of one layer. */
export function drawSkins(S){
 const data=new Uint8Array(S*S*4*LAYERS),n=S*S,h=new Float32Array(n),lum=new Float32Array(n),mask=new Float32Array(n);
 // A few sheets of noise serve every layer.
 const grit=noise(S,S>>1,S>>1,1),sand=noise(S,S>>2,S>>2,2),lump=noise(S,64,64,3),patch=noise(S,24,24,4),broad=noise(S,7,7,5),wide=noise(S,3,3,6);
 const grainX=noise(S,24,S>>1,7),grainY=noise(S,S>>1,24,8),longX=noise(S,9,S>>3,9),longY=noise(S,S>>3,9,10),drip=noise(S,96,5,11);
 // The same sheet moved, so that layers and boards do not repeat each other.
 const M=S-1,at=(sheet,x,y)=>sheet[(y&M)*S+(x&M)];
 function finish(k){
  const [,W,H]=skins[k],px=S/W*.5,py=S/H*.5,start=k*n*4;
  for(let y=0,i=0;y<S;y++){
   const up=(y-1&M)*S,down=(y+1&M)*S;
   for(let x=0;x<S;x++,i++){
    const dx=(h[y*S+(x+1&M)]-h[y*S+(x-1&M)])*px,dy=(h[down+x]-h[up+x])*py,r=1/sqrt(1+dx*dx+dy*dy),o=start+i*4;
    data[o]=127.5-dx*r*127;data[o+1]=127.5-dy*r*127;
    data[o+2]=max(0,min(1,lum[i]))*255;data[o+3]=max(0,min(1,mask[i]))*255;
   }
  }
 }
 const each=(k,f)=>{const [,W,H]=skins[k];for(let y=0,i=0;y<S;y++)for(let x=0;x<S;x++,i++)f(i,x,y,x/S*W,y/S*H,W,H);finish(k)};
 // Lime and cement render, floated by hand: sand, faint sweeps of the trowel, worn spots.
 each(0,(i,x,y)=>{
  const g=grit[i]*.45+sand[i]*.55,worn=smooth(.70,.80,patch[i]*.45+broad[i]*.35+lump[i]*.2);
  h[i]=.0011*g+.0016*lump[i]+.0026*patch[i]-.0022*worn;
  lum[i]=.90+.07*(g-.5)+.05*(lump[i]-.5)+.06*(patch[i]-.5)-.05*worn;mask[i]=worn;
 });
 // Weatherboards. The lower edge of each stands proud of the next.
 each(1,(i,x,y,u,v,W)=>{
  const row=floor(v/.15),t=v/.15-row,off=floor(hash(row,1)*S),joint=(hash(row,2)*W);
  let d=abs(u-joint);d=min(d,W-d);
  const edge=smooth(.93,.985,t),lip=1-smooth(.0,.05,t),butt=1-smooth(.0012,.003,d);
  const grain=at(grainX,x+off,y)*.6+at(longX,x+off,y+off)*.4,nail=(()=>{const q=((u+hash(row,3)*.05)%.6)-.3,w=(t-.78)*.15;return q*q+w*w<.00002?1:0})();
  h[i]=.011*t*(1-edge)-.005*butt+.0007*grain+.0016*at(patch,x+off,y)-.001*nail;
  const peel=smooth(.60,.70,at(patch,x+off,y+off)*.38+at(longX,x,y+off)*.34+grain*.18+.12*t);
  lum[i]=(.86+.10*(hash(row,4)-.5)+.09*(grain-.5)-.02*peel)*(1-.52*max(edge,.62*lip*lip))*(1-.5*butt)*(1-.25*nail);
  mask[i]=peel*(1-edge);
 });
 // Bricks of 250 by 65 to 88 mm in stretcher bond, joints struck a few millimetres back.
 each(2,(i,x,y,u,v,W,H)=>{
  const ch=H/24,cw=W/8,row=floor(v/ch),s=u/cw+(row&1?.5:0),col=floor(s)%8;
  const wob=(lump[i]-.5)*.0032,a=(s-floor(s))*cw+wob,b=v-row*ch+(sand[i]-.5)*.0016+wob;
  const inX=min(a,cw-a),inY=min(b,ch-b),r=hash(col,row),r2=hash(col+40,row);
  const face=smooth(.0042,.0082,min(inX,inY)-.0025*smooth(.72,.9,at(patch,x*2,y*2))),g=at(grit,x+r*S,y)*.5+at(sand,x,y+r2*S)*.5;
  h[i]=face*(.0050+.0022*(r-.5)+(a/cw-.5)*.003*(r2-.5))+.0011*g+(1-face)*.0010*lump[i]-.0016*face*smooth(.74,.80,at(lump,x+r*S,y));
  const fired=r2>.93?-.16:0;
  lum[i]=face*(.80+.15*(r-.5)+.09*(g-.5)+.06*(at(lump,x+r*S,y+r2*S)-.5)+fired)+(1-face)*(.74+.12*(g-.5));
  mask[i]=1-face;
 });
 // Clay pantiles, 200 by 300 mm on the roof, each course over the one below it.
 each(3,(i,x,y,u,v)=>{
  const row=floor(v/.3),col=floor(u/.2),a=u/.2-col,b=v/.3-row,r=hash(col,row+90),r2=hash(col+31,row+90);
  // The bend: a wide trough and a round roll at the right.
  const roll=a<.62?-.010*sin(a/.62*PI):.019*sin((a-.62)/.38*PI),lip=1-smooth(.0,.035,1-b),slip=(r2-.5)*.012;
  h[i]=roll+.016*b*(1-lip)+.0032*(r-.5)+slip*(a-.5)*.4+.0008*sand[i]+.0015*lump[i];
  const moss=smooth(.64,.74,at(patch,x+99,y)*.4+at(broad,x,y+99)*.3+lump[i]*.18+.12*(b>.8?1:0));
  lum[i]=(.76+.12*(r-.5)+.07*(sand[i]-.5)+.08*(lump[i]-.5))*(1-.50*(1-smooth(.0,.085,b)))*(1-.22*(1-smooth(.0,.18,abs(a-.31))))*(1-.4*lip);
  mask[i]=moss;
 });
 // Folded steel: a standing seam every 60 cm, cross folds and sheets that are never quite flat.
 each(4,(i,x,y,u,v,W,H)=>{
  const col=floor(u/.6),a=u-col*.6,seam=1-smooth(.006,.011,abs(a-.3));
  const cross=(v+H-col*1.31+(col&1)*.7)%2.4,fold=1-smooth(.004,.009,abs(cross-1.2));
  h[i]=.022*seam+.0035*fold+.0052*at(broad,x*2+col*311,y)+.0020*at(patch,x,y>>1);
  const rust=smooth(.62,.78,at(longY,x,y)*.32+patch[i]*.26+broad[i]*.28+.16*(1-smooth(.0,.22,abs(cross-1.28))));
  lum[i]=(.84+.05*(hash(col,floor((v+H-col*1.31+(col&1)*.7)/2.4))-.5)+.07*(at(drip,x,y)-.5)+.04*(sand[i]-.5))*(1-.30*(1-smooth(.009,.022,abs(a-.3-.006)))*(1-seam))*(1-.25*fold);
  mask[i]=rust;
 });
 // Unplaned upright planks with gaps, knots and a few nails, grey where the rain reaches them.
 each(5,(i,x,y,u,v,W)=>{
  const col=floor(u/.15),t=u-col*.15,off=floor(hash(col,51)*S),r=hash(col,52),gap=.0022+.004*hash(col,53);
  const body=smooth(gap*.4,gap+.0022,min(t,.15-t)),kn=(hash(col,54)*2.4),kx=.04+.07*hash(col,55),ky=v-kn,knot=max(0,1-((t-kx)*(t-kx)*3200+ky*ky*1400));
  const grain=at(grainY,x+(knot*14|0),y+off)*.55+at(longY,x+(knot*20|0),y+off)*.45;
  h[i]=body*(.017+.006*(r-.5))+.0016*grain+.0012*knot;
  const nail=((t-.03)**2+((v+.1*r)%1.2-.6)**2<.000014||(t-.12)**2+((v+.1*r)%1.2-.6)**2<.000014)?1:0;
  lum[i]=body*(.77+.22*(r-.5)+.24*(grain-.5)-.24*knot-.3*nail)+(1-body)*.16;
  mask[i]=body*smooth(.40,.68,at(patch,x+off,y)*.25+at(longY,x+off,y)*.35+at(broad,x,y+off)*.4);
 });
 // Asbestos cement, "šīferis": waves of 150 mm in sheets a good metre wide, lichen in round spots.
 const colony=new Float32Array(n);
 for(let k=0;k<520;k++){
  const X=hash(k,61)*S,Y=hash(k,62)*S,r=(.005+.026*hash(k,63)**3)*S/2.1,q=2.1/3.2,e=.45+.55*hash(k,64);
  for(let y=-floor(r*q)-1;y<=r*q+1;y++)for(let x=-floor(r)-1;x<=r+1;x++){
   const d=sqrt(x*x+y*y/(q*q))/r+.42*(at(sand,X+x,Y+y)-.5);if(d<1){const j=(floor(Y+y)&M)*S+(floor(X+x)&M);colony[j]=max(colony[j],e*(1-smooth(.55,1,d)))}
  }
 }
 each(6,(i,x,y,u,v)=>{
  const row=floor(v/1.6),sheet=floor(u/1.05),b=v/1.6-row,a=u/1.05-sheet,r=hash(sheet,row+70);
  const wave=cos(u/.15*2*PI),lip=1-smooth(.0,.006,1-b),side=1-smooth(.0,.004,a);
  h[i]=.0165*wave+.0075*b*(1-lip)+.0035*(1-smooth(.02,.10,a))-.002*side+.0010*sand[i]+.0010*lump[i];
  const nail=1-smooth(.007,.010,sqrt((((u+.075)%.45)-.225)**2+(b*1.6-1.45)**2));
  lum[i]=(.74+.10*(r-.5)+.07*wave+.07*(sand[i]-.5)+.12*(patch[i]-.5)+.08*(at(drip,x,y)-.5))*(1-.5*(1-smooth(.0,.012,b)))*(1-.35*side)*(1-.4*nail);
  mask[i]=max(colony[i],.35*smooth(.55,.8,broad[i]*.6+patch[i]*.4));
 });
 // Large concrete panels with washed gravel in the face and sealed joints.
 each(7,(i,x,y,u,v)=>{
  const a=u%2,b=v%2,d=min(min(a,2-a),min(b,2-b)),joint=1-smooth(.009,.014,d),peb=smooth(.45,.75,grit[i]*.5+sand[i]*.5);
  h[i]=(.0032*peb+.0016*lump[i])*(1-joint)-.007*joint+.003*smooth(.014,.03,d);
  lum[i]=(.80+.16*(sand[i]-.5)+.08*(patch[i]-.5)+.06*(at(drip,x,y)-.5))*(1-.42*joint)*(.95+.07*hash(floor(u/2),floor(v/2)+80));
  mask[i]=smooth(.60,.80,at(drip,x,y)*.5+broad[i]*.5);
 });
 // Light concrete blocks of 390 by 190 mm, mortar pressed out of the joints and never tidied.
 each(8,(i,x,y,u,v)=>{
  const row=floor(v/.2),s=u/.4+(row&1?.5:0),col=floor(s)%6,wob=(patch[i]-.5)*.010+(lump[i]-.5)*.006,a=(s-floor(s))*.4,b=v-row*.2;
  const d=min(min(a,.4-a),min(b,.2-b))+wob,face=smooth(.004,.011,d),r=hash(col,row+30),smear=(1-smooth(.012,.034,d))*face*smooth(.4,.6,at(patch,x*2,y*2));
  h[i]=face*(.005+.004*(r-.5))+.0032*sand[i]*face+.0014*grit[i]+.0035*smear+(1-face)*.0028*lump[i];
  lum[i]=face*(.78+.14*(r-.5)+.16*(sand[i]-.5)+.08*(lump[i]-.5))*(1-smear)+(.80+.08*(lump[i]-.5))*max(1-face,smear*face);
  mask[i]=max(1-face,smear*.8);
 });
 // Smooth siding of sheet or plastic, two narrow laps to a length.
 each(9,(i,x,y,u,v,W)=>{
  const row=floor(v/.1),t=v/.1-row;let d=abs(u-hash(row>>1,21)*W);d=min(d,W-d);
  const edge=smooth(.90,.97,t),butt=1-smooth(.0008,.002,d);
  h[i]=.0075*t*(1-edge)+.0009*at(longX,x,y);
  lum[i]=(.90+.03*(hash(row>>1,22)-.5)+.02*(sand[i]-.5))*(1-.42*max(edge,.7*(1-smooth(.0,.07,t))))*(1-.3*butt);mask[i]=0;
 });
 const few=noise(S,3,3,12),some=noise(S,8,8,13),rag=noise(S,24,4,14),thin=noise(S,96,6,15),o=10*n*4;
 for(let i=0;i<n;i++){data[o+i*4]=few[i]*255;data[o+i*4+1]=some[i]*255;data[o+i*4+2]=rag[i]*255;data[o+i*4+3]=thin[i]*255}
 return data;
}
/** Puts a scan into its layer as soon as the picture is there. Relief: slope, hollows and for bricks the mortar. */
function scanned(texture,S,layer,url,relief){
 fine(url,{ready(image){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=S;
  const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0,S,S);
  const {data}=c.getImageData(0,0,S,S),out=texture.image.data,start=layer*S*S*4;
  for(let i=0;i<S*S*4;i+=4){
   let light=data[i+2],mask=0;
   if(relief){
    if(layer===2){mask=light<128?255:0;light=mask?light*2.38:(light-148)*2.38}
    // Hollows are dark in the picture of the colours already.
    light=max(0,min(255,light))*.35+155;
   }else mask=255;
   out[start+i]=data[i];out[start+i+1]=data[i+1];out[start+i+2]=light;out[start+i+3]=mask;
  }
  texture.needsUpdate=true;
 }});
}
/** The layers as one texture, or null on phones: they keep the small drawn atlas. */
export function houseSkins(){
 const S=pick(0,0,512,1024);if(!S)return null;
 const texture=new T.DataArrayTexture(drawSkins(S),S,S,LAYERS);
 scans.forEach(([k,,v,r],i)=>{scanned(texture,S,k,r,true);scanned(texture,S,skins.length+i,v)});
 texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
 texture.generateMipmaps=true;texture.anisotropy=pick(1,1,8,16);texture.needsUpdate=true;
 return texture;
}
