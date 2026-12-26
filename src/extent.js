// Keep both surveys at their original metre scale. Only the connecting road is shortened.
export const photoEast=2500,vainodeWest=3800;
export const extent=[-3700,-4100,7800,2200];
const WEST=-1500,SOUTH=-200,DEEP=2600;
const [x0,z0,x1,z1]=extent,townSouth=1350,wide=photoEast-x0,deep=townSouth-z0;
export const onLand=(x,z,pad=0)=>x>=x0+pad&&x<=x1-pad&&z>=z0+pad&&z<=z1-pad
 &&(x>=WEST+pad||z<=SOUTH-pad)&&(x>=vainodeWest+pad||z<=townSouth-pad)
 &&(x<=photoEast-pad||z>=-600+pad||x>=vainodeWest+pad&&z>=-1800+pad);

// One texture for the ground, grass and tyre marks. Two halves of the 2 m
// orthophoto fit in one extra strip below the three Priekule sheets.
const height=deep+1000;
export const onPhoto=(x,z)=>`((${x}>=3800.)?
 vec2((clamp(${x}-3800.,1.,3999.)*.5+step(200.,${z})*2000.)/6200.,
 (1000.-mod(clamp(${z}+1800.,1.,3999.),2000.)*.5)/6450.)
 :vec2((6200.-abs(2500.-${x}))/6200.,(2350.-min(1349.,${z}))/6450.))`;
export const photoStep=`gx/vec2(${wide}.,${height}.),gy/vec2(${wide}.,${height}.)`;
/** The pictures of the town, the north and the west as one, `scale` pixels a metre. They may come smaller than a pixel a metre. */
export function joinPhotos(town,north,west,east,scale){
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
 return c;
}
