// The land of the game in metres, and the picture of it from the air (LĢIA, one pixel a metre) in three files:
// the town, the country north of it with Knīveri, and the country west of it with Judu kapi and the road to Paplaka.
export const extent=[-3700,-4100,2500,1350];
/** South-west of the town there is nothing to drive on: the land ends where both of these are passed. */
const WEST=-1500,SOUTH=-200;
const DEEP=2600; // metres from north to south in the picture of the west
const [x0,z0,x1,z1]=extent,wide=x1-x0,deep=z1-z0;
/** Whether the point is `pad` metres or more inside the land. */
export const onLand=(x,z,pad=0)=>x>=x0+pad&&x<=x1-pad&&z>=z0+pad&&z<=z1-pad&&(x>=WEST+pad||z<=SOUTH-pad);
/** Where the point `x`,`z` of a shader lies in the picture from the air. */
export const onPhoto=(x,z)=>`vec2((${x}+${-x0}.)/${wide}.,(${z1}.-${z})/${deep}.)`;
/** How far one pixel of the screen reaches in the picture, from the same distances `gx` and `gy` on the ground. */
export const photoStep=`gx/vec2(${wide}.,${deep}.),gy/vec2(${wide}.,${deep}.)`;
/** The pictures of the town, the north and the west as one, `scale` pixels a metre. They may come smaller than a pixel a metre. */
export function joinPhotos(town,north,west,scale){
 const c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false}),at=v=>Math.round(v*scale);
 c.width=at(wide);c.height=at(deep);
 g.imageSmoothingQuality='high';
 const draw=(image,x,z,X,Z)=>g.drawImage(image,at(x-x0),at(z-z0),at(X-x0)-at(x-x0),at(Z-z0)-at(z-z0));
 const end=-2500+DEEP;
 // Beyond the edge in the south-west the fields are the ones before it, seen in a mirror.
 for(let z=end,turn=true;z<z1;z+=DEEP,turn=!turn){
  g.save();g.translate(0,at(z-z0)+(turn?at(DEEP):0));if(turn)g.scale(1,-1);
  g.drawImage(west,0,0,at(WEST-x0),at(DEEP)+1);g.restore();
 }
 draw(west,x0,-2500,WEST,end);draw(north,x0,z0,x1,-2500);draw(town,WEST,-2500,x1,z1);
 return c;
}
