import * as T from 'three';

const {smoothstep}=T.MathUtils;

// Fit the stock hatch to the wide rectangular cut-outs of the custom shell.
// Work on the decoded model before it is cached. Both LODs share packed
// normals, so keep the changed normals private to this geometry.
export function fitGolfHatch(g,role,group){
 const paint=role==='paint';
 if(!paint&&role!=='black'&&role!=='alloy')return;
 const p=g.attributes.position;
 const n=paint&&group==='body'?g.attributes.normal.clone():null;
 if(n)g.setAttribute('normal',n);
 // Clear the baked shadow of the old badge on both sides of the cabin cut.
 const shade=paint?g.attributes.cavity.clone():null;
 if(shade)g.setAttribute('cavity',shade);
 for(let i=0;i<p.count;i++){
  const z=p.getZ(i),y=p.getY(i);
  const x=Math.abs(p.getX(i)),s=Math.sign(p.getX(i));
  // The cut end of the original front valance passes through the tyre.
  // Stop it just ahead of the wheel and tuck it under the black trim.
  if(n&&y<.262&&x>.74&&z< -1.51&&z> -1.74){
   const f=(1-smoothstep(y,.20,.262))*smoothstep(z,-1.74,-1.55);
   p.setXYZ(i,s*(x-.027*f),y,z-.094*f);
  }
  if(z<1.46||y<.625||y>1)continue;
  if(!paint){
   // The roundel and its black inlay straddle two material groups.
   if(z>1.86&&x<.061&&y>.87)
    p.setXYZ(i,s*x*.93,.906+(y-.931)*.93,z+.009+(y-.931)*.045);
   continue;
  }
  if(z>1.85&&x<.14&&y>.79){
   const radius=Math.hypot(x,y-.906);
   const contact=.44*(1-smoothstep(radius,.047,.085));
   shade.setX(i,T.MathUtils.lerp(contact,shade.getX(i),smoothstep(radius,.083,.119)));
  }
  if(!n)continue;
  // Bring the break between the arch and the lamp nearer the tail.
  if(x>.72&&z<1.74){
   const shoulder=smoothstep(y,.627,.69)*(1-smoothstep(y,.69,.914));
   const dz=.029*shoulder*smoothstep(x,.72,.799)*smoothstep(z,1.46,1.54);
   p.setXYZ(i,s*(x-.25*dz),y,z+dz);
  }
  if(x<.38||x>.73||z<1.74||y>.936)continue;
  // Spread the metal most at the shoulder. Continue the curvature of
  // the original pressing, leaving a rolled lip behind the lamp seal.
  const taper=smoothstep(y,.665,.726)*(1-smoothstep(y,.861,.936));
  const across=smoothstep(x,.38,.515)*(1-smoothstep(x,.515,.73));
  const dx=(.012+.031*smoothstep(y,.695,.882))*across*taper;
  if(dx===0)continue;
  const slope=.19+1.48*(x+dx*.5-.50)+.3*(y-.76);
  p.setXYZ(i,s*(x+dx),y,z-slope*dx);
  const nx=n.getX(i)+s*dx*1.48*n.getZ(i),ny=n.getY(i),nz=n.getZ(i);
  const norm=Math.hypot(nx,ny,nz)||1;
  n.setXYZ(i,nx/norm,ny/norm,nz/norm);
 }
}
