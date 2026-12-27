// Keep all surveys at their original metre scale. Only the connecting road is shortened.
export const photoEast=2500,vainodeWest=3800;
export const townSouth=1350,gramzdaNorth=1950;
export const extent=[-6000,-7500,7800,5200];
const WEST=-1500,SOUTH=-200,DEEP=2600;
export const northEdge=-4100,bunkaSouth=-4500;
export const inBunka=(x,z)=>z<=bunkaSouth&&x<=-3000&&x>=extent[0]&&z>=extent[1];
// Retain the old envelope for saved runs and shared links, plus the northern sheet.
export const validPosition=(x,z)=>x>=-6000&&x<=7800&&Math.abs(z)<=6000||inBunka(x,z);
export const atGramzda=(x,z)=>x>=-1400&&x<=photoEast&&z>=gramzdaNorth;
export const locality=(x,z)=>atGramzda(x,z)?'Gramzda':inBunka(x,z)?'Bunka':x>=4428.7?'Vaiņode':'Priekule';
const x0=-3700,z0=northEdge,[,,x1,z1]=extent,wide=photoEast-x0,deep=townSouth-z0;
export const onLand=(x,z,pad=0)=>x>=extent[0]+pad&&x<=x1-pad&&z>=extent[1]+pad&&z<=z1-pad
 &&(x>=x0+pad||z<=bunkaSouth-pad)&&(x<=-3000-pad||z>=northEdge+pad)
 &&(x>=WEST+pad||z<=SOUTH-pad)
 &&(x>=vainodeWest+pad&&z<=2200-pad||z<=townSouth-pad||
    x>=-1400+pad&&x<=photoEast-pad&&(z>=gramzdaNorth+pad||x>=600+pad&&x<=1400-pad))
 &&(x<=photoEast-pad||z>=-600+pad||x>=vainodeWest+pad&&z>=-1800+pad);

// One texture for the ground, grass and tyre marks. Each 4 km survey fits in two
// half-width strips below the three Priekule sheets.
const height=deep+2000;
export const onPhoto=(x,z)=>`((${z}<-4100.)?
 vec2((4000.+clamp(${x}+6000.,3.,2997.)*.5)/6200.,(2000.-clamp(3000.-abs(${z}+4500.),3.,2997.)/3.)/7450.)
 :(${x}>=3800.)?
 vec2((clamp(${x}-3800.,1.,3999.)*.5+step(200.,${z})*2000.)/6200.,
 (2000.-mod(clamp(${z}+1800.,1.,3999.),2000.)*.5)/7450.)
 :(${z}>1350.)?
 vec2((clamp(${x}+1400.,1.,3999.)*.5+step(3200.,${z})*2000.)/6200.,
 (1000.-mod(clamp(${z}-1200.,1.,3999.),2000.)*.5)/7450.)
 :vec2((6200.-abs(2500.-${x}))/6200.,(3350.-min(1349.,${z}))/7450.))`;
export const photoStep=`gx/vec2(${wide}.,${height}.),gy/vec2(${wide}.,${height}.)`;
/** The pictures of the town, the north and the west as one, `scale` pixels a metre. They may come smaller than a pixel a metre. */
export function joinPhotos(town,north,west,east,south,bunka,scale){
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
 for(const [row,image] of [east,south].entries())for(let i=0;i<2;i++)g.drawImage(image,0,i*image.height/2,image.width,image.height/2,
   at(i*2000),at(deep+row*1000),at(2000),at(1000));
 g.drawImage(bunka,at(4000),at(deep),at(1500),at(1000));
 return c;
}
