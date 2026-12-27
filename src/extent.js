// Only the links between the three surveys are compressed.
export const photoEast=2500,vainodeWest=3800;
export const extent=[-4500,-4100,7800,3900];
const WEST=-1500,SOUTH=-200,DEEP=2600;
// Keep the original atlas coordinates independent of the larger driving area.
const x0=-3700,z0=-4100,townSouth=1350,wide=photoEast-x0,deep=townSouth-z0;
export const inPurmsati=(x,z)=>x<=-2500&&z>=1900;
export const localityAt=(x,z)=>inPurmsati(x,z)?'Purmsāti':x>=4428.7?'Vaiņode':'Priekule';
export const onLand=(x,z,pad=0)=>
 // The V1211 corridor overlaps both sheets so the padded edges leave no gap.
 x>=-4500+pad&&x<=-2500-pad&&z>=1900+pad&&z<=3900-pad
 ||x>=-2820+pad&&x<=-1200-pad&&z>=1100+pad&&z<=2150-pad
 ||x>=x0+pad&&x<=7800-pad&&z>=z0+pad&&z<=2200-pad
 &&(x>=WEST+pad||z<=SOUTH-pad)&&(x>=vainodeWest+pad||z<=townSouth-pad)
 &&(x<=photoEast-pad||z>=-600+pad||x>=vainodeWest+pad&&z>=-1800+pad);

// Blend the two map projections and terrain heights only on the shortened link.
export function purmsatiWeight(x,z){
 const t=Math.max(0,Math.min(1,(z-1350)/550,(-1500-x)/1000));
 return t*t*(3-2*t);
}

// Two halves of Vaiņode and the 2 m Purmsāti image fit in the same strip.
// Mirror the neighbouring fields on the link outside the surveyed rectangle.
const height=deep+1000;
export const onPhoto=(x,z)=>`((${x}>=3800.)?
 vec2((clamp(${x}-3800.,1.,3999.)*.5+step(200.,${z})*2000.)/6200.,
 (1000.-mod(clamp(${z}+1800.,1.,3999.),2000.)*.5)/6450.)
 :${x}<-2100.&&${z}>1550.?
 vec2((5000.-clamp(abs(${x}+2500.),2.,1998.)*.5)/6200.,
 (1000.-clamp(abs(${z}-1900.),2.,1998.)*.5)/6450.)
 :vec2((6200.-abs(2500.-${x}))/6200.,(1000.+max(1.,abs(1350.-${z})))/6450.))`;
export const photoStep=`gx/vec2(${wide}.,${height}.),gy/vec2(${wide}.,${height}.)`;
/** The pictures of the town, the north and the west as one, `scale` pixels a metre. They may come smaller than a pixel a metre. */
export function joinPhotos(town,north,west,east,purmsati,scale){
 const c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false}),at=v=>Math.round(v*scale);
 c.width=at(wide);c.height=at(height);
 g.imageSmoothingQuality='high';
 const draw=(image,x,z,X,Z)=>g.drawImage(image,at(x-x0),at(z-z0),at(X-x0)-at(x-x0),at(Z-z0)-at(z-z0));
 const end=-2500+DEEP;
 // Beyond the edge in the south-west the fields are the ones before it, seen in a mirror.
 for(let z=end,turn=true;z<townSouth;z+=DEEP,turn=!turn){
  g.save();g.translate(0,at(z-z0)+(turn?at(DEEP):0));if(turn)g.scale(1,-1);
  g.drawImage(west,0,0,at(WEST-x0),at(DEEP)+1);g.restore();
 }
 draw(west,x0,-2500,WEST,end);draw(north,x0,z0,photoEast,-2500);draw(town,WEST,-2500,photoEast,townSouth);
 for(let i=0;i<2;i++)g.drawImage(east,0,i*east.height/2,east.width,east.height/2,
   at(i*2000),at(deep),at(2000),at(1000));
 g.drawImage(purmsati,at(4000),at(deep),at(1000),at(1000));
 return c;
}
