// E36/5 conversion of Danik Semyvol's E36 (CC BY 4.0). Work on the cloned
// panels only. Keep both wheel arches, move the B pillar and rake the rear glass.
// Blend the two recesses for the back door handles into the surrounding
// crease. Use the same cross section for the new metal and its perimeter.
const section=[[.752,.834,.036],[.796,.835,.039],[.811,.835,.039],[.820,.832,.032],[.841,.825,.016],[.865,.815,.004],[.881,.807,.003]];
const flank=(y,z)=>{
 const k=section.findIndex(([h])=>h>=y),[a,x,u]=section[k-1],[b,w,v]=section[k];
 const l=x-u*(z-.95),r=w-v*(z-.95);
 return [l+(r-l)*(y-a)/(b-a),(l-r)/(b-a),u];
};
export function quarters(parts,paint){
 const row=(s,y)=>[.935,1.02,1.10,1.17,1.24].map(z=>[s*(flank(y,z)[0]-.0004),y,z]);
 const heights=[.769,.796,.811,.820,.841,.865,.873];
 for(const s of [-1,1])for(let i=1;i<heights.length;i++){
  const a=row(s,heights[i-1]),b=row(s,heights[i]);
  parts.strip(paint,s>0?a:b,s>0?b:a);
 }
}
const ramp=(x,a,b)=>Math.max(0,Math.min(1,(x-a)/(b-a)));
export const shorter=.235;
// The bottom of the glass is set forward of the short, nearly level hatch lip.
// Hold the lamp pockets, roundel and lower face of the hatch in place.
export function hatchEdge(y,z,x=0){
 const across=Math.min(1,x*x/.42),end=2.031-.046*across;
 const t=ramp(z,end-.185,end),top=ramp(y,.908,.976);
 // Carry the corner next to the window into the deck without a raised lip.
 const shoulder=ramp(z,1.52,1.74)*(1-t)*ramp(y,.96,1.018);
 const lift=(.047+.007*across)*t*top+.016*across*shoulder;
 const back=.066*ramp(z,1.52,1.855-.08*across)*(1-t)*ramp(y,.91,1.032);
 return [y+lift,z-back-.008*t*top];
}
export function*compactPanels(chassis,cabin){
 for(const {geometry:g,name} of [...chassis.children,...cabin.children]){
  if(!g||g.attributes.position.count===0)continue;
  const p=g.attributes.position,role=name.split(' ')[1];
  // Reset the baked shadows of both old door gaps.
  if(role==='paint')for(let i=0;i<p.count;i++){
   const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i);
   if(x>.77&&z>.25&&z<1.38&&y>.255&&y<.88)g.attributes.cavity.setX(i,0);
   if(x>.79&&z>.92&&z<1.26&&y>.765&&y<.874){
    const [w,a,b]=flank(y,z),s=Math.sign(p.getX(i)),r=Math.hypot(1,a,b);
    p.setX(i,s*w);g.attributes.normal.setXYZ(i,s/r,a/r,b/r);
   }
   if(i%4096===4095)yield;
  }
  // The sedan's second door, pull handle and sill gap go away.
  if(role==='seam'||role==='black'){
   const ix=g.index.array,keep=[];
   for(let i=0;i<ix.length;i+=3){
    const j=ix[i],z=p.getZ(j),y=p.getY(j),x=Math.abs(p.getX(j));
    if(role==='black'&&x>.81&&y>.79&&z>.96&&z<1.21)continue;
    if(role==='seam'&&x>.55&&((z>.38&&z<1.45)||(z>1.6&&z<1.82&&y>.7&&y<.88)))continue;
    keep.push(ix[i],ix[i+1],ix[i+2]);
   }
   g.setIndex(keep);yield;
  }
  for(let i=0;i<p.count;i++){
   const z=p.getZ(i);if(z<-.35)continue;
   const y=p.getY(i),x=Math.abs(p.getX(i));
   const upper=ramp(y,.88,1.03);
   const rear=shorter*ramp(z,1.67,2.065);
   // The glass runs almost to the tail. The roof ends ahead of the rear axle.
   const hatch=(.054-.172*ramp(y,1.04,1.33))*ramp(z,.87,1.29)*(1-ramp(z,1.76,1.89))-shorter*ramp(z,1.89,2.25);
   const door=.12*ramp(z,-.35,.04)*(1-ramp(z,.49,.95));
   const side=role==='seam'||role==='black'&&y>.73?1:ramp(y,.64,.76);
   const corner=ramp(z,1.1,1.28)*(1-ramp(z,1.33,1.54))*ramp(y,.9,.972)*(1-ramp(y,.985,1.065));
   p.setZ(i,z-rear*(1-upper)+hatch*upper+door*side+.032*corner);
   const waist=ramp(z,-.34,1.3)*(1-ramp(z,1.34,1.78))*ramp(y,.82,.91)*(1-ramp(y,.93,1.25));
   p.setY(i,y+.019*ramp(y,.90,1.32)+.047*waist);
   if(z>1.5&&y>.90){
    const [h,d]=hatchEdge(p.getY(i),p.getZ(i),x);
    p.setY(i,h);p.setZ(i,d);
   }
   if(i%4096===4095)yield;
  }
  yield;
 }
}
