import {MathUtils} from 'three';

const fade=MathUtils.smoothstep;
const beard=[83,59,45],goatee=[153,113,77],corners=[0,1,2,4];
// sRGB at the tips. The grayer, finer brows only catch the light in profile.
const brows=[
 [82,59,46,.52],[126,96,72,.33],[74,52,43,.56],
 [132,100,75,.36],[77,54,46,.43],[137,99,69,.31]
];

// Select whole two-triangle cards, before sculpting. Each of the four
// vertices keeps its own UV, rig weights and facial displacements.
export function groom(index,row,p,st,tris,color){
 const keep=[],brow=brows[index],dark=index===0;
 let seed=43+index;
 const random=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let i=0;i<tris.length;i+=6){
  const v=tris[i],w=tris[i+1];
  // The face uses the bottom row of the atlas only. The last two
  // columns of that row carry the finer, almost straight brow hairs.
  if(st[v*2+1]>32767)continue;
  const eyebrow=(st[v*2]+st[w*2])*.5/65535*row.uv[2]+row.uv[0]>.375;
  const x=(p[v*3]+p[w*3])*500,y=(p[v*3+1]+p[w*3+1])*500,z=(p[v*3+2]+p[w*3+2])*500;
  const a=Math.abs(x);
  let density,length,opacity,tone;
  if(eyebrow){
   if(y<1758||y>1779)continue;
   density=brow[3]*fade(a,7,14)*(1-fade(a,54,66));
   tone=brow;length=.91;opacity=.51;
  }else{
   if(y>1743||(!dark&&index!==5))continue;
   // Follow the painted moustache down at the corners, keeping the lips
   // clear. Tomass has a narrow part in the middle.
   const arch=y+.0064*a*a;
   const lip=fade(arch,1686,1692)*(1-fade(arch,1699,1704))*(1-fade(a,33,43))*(dark?1:fade(a,1,6));
   const tuft=(1-fade(a,4,10))*fade(y,1651,1661)*(1-fade(y,1670,1674));
   if(dark){
    const jaw=1-fade(y-.0051*a*a,1637,1650);
    const side=fade(a,65,75)*(1-fade(z,71,97))*(1-fade(y,1715,1740));
    density=Math.max(.92*jaw,.86*lip,.82*tuft,.76*side);
    tone=beard;length=.53+.13*jaw;opacity=.34;
   }else{
    const chin=fade(y,1620,1634)*(1-fade(y,1645,1657))*(1-fade(a,13,24));
    density=Math.max(.58*chin,.61*lip,.5*tuft);
    tone=goatee;length=.58;opacity=.28;
   }
  }
  if(random()>=density)continue;
  const shade=.78+.49*random(),scale=length*(.83+.28*random());
  // Roots in the source start 0.6 mm under the skin. A close trim
  // brings the ends up slightly to keep the fine tips above the surface.
  const nx=MathUtils.clamp(x/86,-.94,.94),nz=Math.sqrt(1-nx*nx);
  const centre=[x*.001,y*.001,z*.001],width=eyebrow?.77:.54;
  for(let k=3;k>=0;k--){
   const j=tris[i+corners[k]],tip=k>=2,base=k%2?w:v;
   const rise=tip?(eyebrow?.00077:.00051):.00024;
   // Narrow each ribbon about the midpoint of the roots, retaining
   // its lean. Process the two tips while both roots are untouched.
   for(let d=0;d<3;d++){
    const root=p[base*3+d];
    p[j*3+d]=MathUtils.lerp(centre[d],root,width)+(tip?(p[j*3+d]-root)*scale:0);
   }
   p[j*3]+=rise*nx;p[j*3+2]+=rise*nz;
   const tint=shade*(tip?1:.76);
   for(let d=0;d<3;d++)color[j*4+d]=Math.round(tone[d]*tint);
   color[j*4+3]=Math.round(color[j*4+3]*opacity*(tip?.93:1));
  }
  for(let k=0;k<6;k++)keep.push(tris[i+k]);
 }
 return new Uint16Array(keep);
}
