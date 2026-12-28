// The old factory at Aizputes iela 7 and its north building. On the map both stand three to seven metres too far
// from the street. In the street views of 2024 their walls rise right behind the footway, and a wall
// of concrete slabs runs on from the north building to Miera iela.
const EAST={663984071:2.95,663984069:6.5}; // metres towards the street

/** Moves the outline of one of the two buildings, and its chimneys with it. */
export function toStreet(b){
 const d=EAST[b.i];if(!d)return;
 b.x+=d;b.p=b.p.map(([x,z])=>[x+d,z]);
 b.stacks=b.stacks?.map(([x,...rest])=>[x+d,...rest]);
}

// Their street walls. The paving of the footway runs right up to them, without a strip of grass.
const WALLS=[[[-216.69,-314.75],[-209.07,-362.16]],[[-209.07,-362.16],[-207.38,-377.82]],[[-205.52,-391.78],[-204.25,-401.52]]],EASE=1.2;
/** How wide the footway is at `a` on its kerb, where [nx,nz] points away from the street: `width`, or as far as the wall. */
export function upToWall([x,z],nx,nz,width){
 if(x<-222||x>-196||z<-406||z>-310)return width;
 let wide=width;
 for(const [[a,b],[c,d]] of WALLS){
  const ux=c-a,uz=d-b,det=nx*uz-nz*ux;if(Math.abs(det)<1e-6)continue;
  const far=((a-x)*uz-(b-z)*ux)/det,t=((a-x)*nz-(b-z)*nx)/det,past=Math.max(0,-t,t-1)*Math.hypot(ux,uz);
  // A little into the wall, and back to the ordinary width past its corner.
  if(far>width&&far<width+2&&past<EASE)wide=Math.max(wide,width+(far+.04-width)*(1-past/EASE));
 }
 return wide;
}

/** The middle of the concrete wall: from the corner of the north building to the bend of the footway at Miera iela. */
export const slabWall=[[-204.2,-401.7],[-201.38,-439.7]];

/** The wire fence between the two buildings. Its panels fall over when a car drives into them. */
export const wireFence=[[-207.32,-378],[-205.62,-391.6]];

/** The lamp that stood in front of the factory: across the street, on the lawn behind the other footway. */
export const lampAcross=[-198.95,-331.75];
export const beforeFactory=(x,z)=>x<-206&&x>-220&&z>-379&&z<-312;

/** The slabs lie between posts, three on top of each other. Here and there the uppermost is gone. */
export function drawSlabs({box,H,CONCRETE}){
 const [[x,z],[u,v]]=slabWall,len=Math.hypot(u-x,v-z),n=Math.round(len/2.3),w=len/n,yaw=Math.atan2(z-v,u-x);
 const greys=[0x9a978f,0x8d8b85,0xa5a199,0x93918d,0x9f9a8f],at=t=>[x+(u-x)*t,z+(v-z)*t],SLAB=.6;
 for(let i=0;i<=n;i++){
  const [a,b]=at(i/n),y=H(a,b);
  box(a,y+.82,b,.17,2.24,.19,0x87857f,yaw,CONCRETE);
  if(i===n)break;
  const [c,d]=at((i+.5)/n),base=Math.min(y,H(...at((i+1)/n)));
  box(c,base-.12,d,w-.1,.4,.13,0x74726c,yaw,CONCRETE);
  const rows=i%7===1?2:3;
  box(c,base+.05+SLAB*rows/2,d,w-.14,SLAB*rows,.05,0x5f5d58,yaw,CONCRETE); // no daylight through the joints
  for(let j=0;j<rows;j++)box(c,base+.08+SLAB*(j+.5),d,w-.14,SLAB-.022,.09,greys[(i*3+j*2)%5],yaw,CONCRETE);
 }
}
